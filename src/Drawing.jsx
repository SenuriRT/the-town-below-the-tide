import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const vertexShader = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`
const noise = `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }`

// Pass 1. Each pixel takes the calmest patch of colour around it, which leaves brush dabs with firm edges.
const brushShader = `
  uniform sampler2D tScene; uniform vec2 uSize; uniform float uUnit;
  varying vec2 vUv; ${noise}
  void main() {
    vec2 px = vUv * uSize / uUnit;
    vec2 wander = vec2(noise(px * .11), noise(px * .11 + 40.)) - .5;
    vec2 uv = vUv + wander * 4. * uUnit / uSize;
    float turn = noise(px * .02) * 3.14;
    vec3 mid = min(texture2D(tScene, uv).rgb, 1.);
    vec3 sum = vec3(0.); float total = 0.;
    for (int k = 0; k < 8; k++) {
      vec3 mean = mid, sq = mid * mid;
      for (int j = 0; j < 6; j++) {
        float ring = 1.5 + 1.7 * floor(float(j) / 2.);
        float a = turn + (float(k) + (mod(float(j), 2.) - .5) * .7) * .7854;
        vec3 s = min(texture2D(tScene, uv + vec2(cos(a), sin(a)) * ring * uUnit / uSize).rgb, 1.);
        mean += s; sq += s * s;
      }
      mean /= 7.; sq = abs(sq / 7. - mean * mean);
      float w = 1. / (1e-5 + pow(sqrt(sq.r + sq.g + sq.b) * 12., 6.));
      sum += mean * w; total += w;
    }
    gl_FragColor = vec4(sum / total, 1.);
  }`

// Pass 2. Coloured pencil outlines, crayon strokes and paper.
const pencilShader = `
  uniform sampler2D tPaint, tDepth; uniform vec2 uSize; uniform float uUnit, uFrame, uNear, uFar;
  uniform mat4 uToWorld; uniform float uEyeY;
  varying vec2 vUv; ${noise}
  float z(vec2 uv) { return texture2D(tDepth, uv).r; }
  float edge(vec2 uv, float w) {
    vec2 o = w * uUnit / uSize; float c = z(uv);
    float bend = abs(z(uv + vec2(o.x, 0.)) + z(uv - vec2(o.x, 0.)) - 2. * c)
               + abs(z(uv + vec2(0., o.y)) + z(uv - vec2(0., o.y)) - 2. * c);
    return bend / max(1. - c, 1e-5);
  }
  void main() {
    vec2 px = vUv * uSize / uUnit;
    vec3 col = texture2D(tPaint, vUv).rgb;
    vec2 shake = vec2(noise(px * .045 + uFrame * 7.3), noise(px * .045 + 90. + uFrame * 5.1)) - .5;
    vec2 uv = vUv + shake * 3.4 * uUnit / uSize;
    float press = noise(px * .03 + 12.);
    float line = smoothstep(.035, .12, edge(uv, .55 + press * .8));
    float c = z(uv);
    float dist = uNear * uFar / (uFar - c * (uFar - uNear));
    line *= exp(-dist * .013) * (.45 + press * .7);
    vec4 world = uToWorld * vec4(vec3(uv, c) * 2. - 1., 1.);
    // Nothing beyond the surface gets an outline, from either side.
    float height = world.y / world.w;
    if (uEyeY > 0. ? height < -.3 : height > .1) line = 0.;

    // Strokes change direction from patch to patch, the way a hand does.
    float hand = noise(px * .006 + 3.);
    vec2 across = mat2(.83, .56, -.56, .83) * px, along = mat2(.98, -.17, .17, .98) * px;
    float stroke = mix(noise(across * vec2(.03, .4)), noise(along * vec2(.022, .34) + 50.), smoothstep(.42, .58, hand));
    stroke = mix(.5, stroke, smoothstep(.2, .7, noise(px * .013 + 70.)));
    float tooth = noise(px * .95) * .6 + hash(floor(px * 1.4)) * .4;
    float grey = dot(col, vec3(.3, .6, .1));
    col = mix(vec3(grey), col, 1.12);
    col *= 1. + (stroke - .5) * .1 + (tooth - .5) * .13;
    // Pencil only catches the raised grain of the paper.
    float pencil = clamp(line * (.55 + tooth * .8), 0., .92);
    col = mix(col, col * vec3(.24, .22, .34), pencil);
    float rim = length((vUv - .5) * vec2(1., .85));
    col = mix(col, col * vec3(.90, .92, .97), smoothstep(.42, .72, rim));
    gl_FragColor = vec4(max(col, 0.), 1.);
    #include <colorspace_fragment>
  }`

/** Takes over rendering and redraws every frame by hand: brush first, then pencil. */
export function Drawing() {
  const { gl, size, viewport, setDpr } = useThree()
  const pace = useRef({ time: 0, frames: 0 })
  const kit = useMemo(() => {
    const options = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
    const raw = new THREE.WebGLRenderTarget(1, 1, { ...options, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) })
    const painted = new THREE.WebGLRenderTarget(1, 1, { ...options, depthBuffer: false })
    const uSize = { value: new THREE.Vector2() }, uUnit = { value: 1 }
    const flat = { depthTest: false, depthWrite: false, vertexShader }
    const brush = new THREE.ShaderMaterial({ ...flat, fragmentShader: brushShader, uniforms: { tScene: { value: raw.texture }, uSize, uUnit } })
    const pencil = new THREE.ShaderMaterial({
      ...flat, fragmentShader: pencilShader,
      uniforms: {
        tPaint: { value: painted.texture }, tDepth: { value: raw.depthTexture }, uSize, uUnit,
        uFrame: { value: 0 }, uNear: { value: 1 }, uFar: { value: 1 }, uToWorld: { value: new THREE.Matrix4() }, uEyeY: { value: 0 },
      },
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), brush)
    quad.frustumCulled = false
    return { raw, painted, brush, pencil, quad, scene: new THREE.Scene().add(quad), eye: new THREE.Camera(), uSize, uUnit }
  }, [])
  useEffect(() => {
    const w = Math.round(size.width * viewport.dpr), h = Math.round(size.height * viewport.dpr)
    kit.raw.setSize(w, h)
    kit.painted.setSize(w, h)
    kit.uSize.value.set(w, h)
    kit.uUnit.value = Math.max(0.8, Math.sqrt(w * h) / 960) // strokes keep their size relative to the picture
  }, [kit, size, viewport.dpr])
  useEffect(() => () => { kit.raw.dispose(); kit.painted.dispose(); kit.brush.dispose(); kit.pencil.dispose() }, [kit])
  useFrame(({ scene, camera, clock }, delta) => {
    // Slow computer? Draw on a smaller sheet. Long gaps (hidden tab, loading) don't count.
    const p = pace.current
    if (delta < 0.2 && clock.elapsedTime > 2) { p.time += delta; p.frames++ }
    if (p.time > 1.5) {
      if (p.frames / p.time < 45 && viewport.dpr > 0.7) setDpr(Math.max(0.7, viewport.dpr * 0.85))
      p.time = p.frames = 0
    }
    const u = kit.pencil.uniforms
    u.uFrame.value = calm.matches ? 0 : Math.floor(clock.elapsedTime * 5) % 4
    u.uNear.value = camera.near
    u.uFar.value = camera.far
    u.uEyeY.value = camera.position.y
    gl.setRenderTarget(kit.raw)
    gl.render(scene, camera)
    u.uToWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    kit.quad.material = kit.brush
    gl.setRenderTarget(kit.painted)
    gl.render(kit.scene, kit.eye)
    kit.quad.material = kit.pencil
    gl.setRenderTarget(null)
    gl.render(kit.scene, kit.eye)
  }, 1)
  return null
}
