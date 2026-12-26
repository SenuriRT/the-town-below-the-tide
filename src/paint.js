import * as THREE from 'three'
import { random } from './world.js'

const c = (hex) => ({ value: new THREE.Color(hex) })

// Random values worked out once. Looking them up is far quicker than computing noise for every pixel.
const grain = (() => {
  const n = 32, data = new Uint8Array(n ** 3 * 4), r = random(404)
  for (let i = 0; i < data.length; i++) data[i] = r() * 256
  const t = new THREE.Data3DTexture(data, n, n, n)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
})()

/** The same noise the shaders see, for placing things on what is left of a wall. */
export function noiseAt(x, y, z) {
  const { data } = grain.image, at = (a, b, c) => data[(((c & 31) * 32 + (b & 31)) * 32 + (a & 31)) * 4] / 255
  const i = [x, y, z].map(Math.floor), [u, v, w] = [x, y, z].map((n, k) => { const f = n - i[k]; return f * f * (3 - 2 * f) })
  const mix = (a, b, t) => a + (b - a) * t, [a, b, c] = i
  return mix(
    mix(mix(at(a, b, c), at(a + 1, b, c), u), mix(at(a, b + 1, c), at(a + 1, b + 1, c), u), v),
    mix(mix(at(a, b, c + 1), at(a + 1, b, c + 1), u), mix(at(a, b + 1, c + 1), at(a + 1, b + 1, c + 1), u), v), w)
}

// Shared by every material, so changing one value repaints the whole world.
export const shared = {
  uTime: { value: 0 },
  uNoise: { value: grain },
  uSun: { value: new THREE.Vector3(0.45, 0.8, 0.42).normalize() },
  uShallow: c('#93b99a'),
  uMid: c('#4f8480'),
  uDeep: c('#223f42'),
  uHorizon: c('#c4e8f0'),
  uSky: c('#2583da'),
  uSeaDark: c('#1c6fb0'),
  uSeaMid: c('#2e97c6'),
  uSeaLight: c('#74cfd2'),
}

export const common = /* glsl */ `
  uniform float uTime;
  uniform sampler3D uNoise;
  uniform vec3 uSun, uShallow, uMid, uDeep, uHorizon, uSky, uSeaDark, uSeaMid, uSeaLight;

  // Four unrelated noises for the price of one lookup.
  vec4 noise4(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    return texture(uNoise, (i + f * f * (3. - 2. * f) + .5) / 32.);
  }
  float hash3(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    return texture(uNoise, (i + f * f * (3. - 2. * f) + .5) / 32.).r;
  }
  // A net of light: bright along the borders between drifting cells.
  float cells(vec2 p, float t) {
    vec2 cell = floor(p), f = fract(p);
    float first = 8., second = 8.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 id = cell + g;
      vec2 seat = texture(uNoise, (vec3(id, 3.) + .5) / 32.).xy;
      seat = .5 + .42 * sin(t + 6.283 * seat);
      float d = length(g + seat - f);
      if (d < first) { second = first; first = d; } else second = min(second, d);
    }
    return second - first;
  }
  // The same net as short, uneven brush strokes that never quite join up.
  float strokes(vec2 p) {
    p += (vec2(noise3(vec3(p * .8, uTime * .2)), noise3(vec3(p * .8 + 31., uTime * .2))) - .5) * 2.2;
    float gap = noise3(vec3(p * .75 + 5., uTime * .25));
    return step(cells(p, uTime * .6), (gap - .47) * .55);
  }
  // Colour of open water when looking in a direction.
  vec3 waterTone(vec3 dir) {
    vec3 col = mix(uDeep, uMid, smoothstep(-.65, .1, dir.y));
    return mix(col, uShallow, smoothstep(.05, .85, dir.y));
  }
  // Years under the sea: pigment fades, silt settles on ledges, algae runs down the walls.
  vec3 weather(vec3 col, vec3 p, vec3 n) {
    float age = mix(.4, 1., smoothstep(1.5, -1.5, p.y));
    float grey = dot(col, vec3(.3, .55, .15));
    vec3 old = mix(vec3(grey) * vec3(1.02, .97, .82), col, .36) * vec3(.74, .73, .63);
    vec4 broad = noise4(p * .8 + 3.), fine = noise4(p * vec3(4., .8, 4.));
    float blotch = broad.r * .7 + fine.g * .3;
    float run = noise3(vec3(p.x * 2.6, p.y * .28, p.z * 2.6)) * .7 + fine.r * .3;
    float wall = 1. - smoothstep(.35, .6, abs(n.y));
    old *= 1. - .34 * step(.52, run) * wall - .2 * step(.63, run) * wall;
    old = mix(old, old * vec3(.62, .72, .5), step(.58, blotch) * .8);
    vec3 silt = vec3(.29, .25, .155) * (.85 + .3 * broad.g);
    old = mix(old, silt, step(.70 - .34 * smoothstep(.35, .95, n.y), blotch + .06) * smoothstep(.2, .5, n.y) * .58);
    return mix(col, old, age);
  }
  vec3 throughWater(vec3 col, vec3 world) {
    vec3 ray = world - cameraPosition;
    float d = length(ray);
    vec3 dir = ray / d;
    if (cameraPosition.y < 0.) return mix(waterTone(dir), col, exp(-pow(d * .0195, 1.4)));
    if (world.y < 0.) {
      float wet = d * -world.y / (cameraPosition.y - world.y);
      return mix(uMid, col, exp(-wet * .05));
    }
    return mix(uHorizon, col, exp(-d * .0013));
  }
`

/** A gouache-like material: soft two-tone light, brush noise, and light rippling underwater. */
export function paint({ color = '#ffffff', vertexColors = false, uniforms = {}, head = '', vertexHead = '', deform = '', tint = '', shade = '', aged = true } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors,
    uniforms: { ...shared, uColor: c(color), ...uniforms },
    vertexShader: /* glsl */ `
      ${common}
      ${head}
      ${vertexHead}
      varying vec3 vWorld, vNormalW, vTint, vLocal;
      void main() {
        vec3 pos = position;
        vec3 nor = normal;
        vLocal = position;
        ${deform}
        vec4 p = vec4(pos, 1.);
        vTint = vec3(1.);
        #ifdef USE_COLOR
          vTint *= color;
        #endif
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          nor = mat3(instanceMatrix) * nor;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTint *= instanceColor;
        #endif
        vec4 world = modelMatrix * p;
        vWorld = world.xyz;
        vNormalW = normalize(mat3(modelMatrix) * nor);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      ${common}
      ${head}
      uniform vec3 uColor;
      varying vec3 vWorld, vNormalW, vTint, vLocal;
      void main() {
        vec3 N = normalize(vNormalW);
        if (!gl_FrontFacing) N = -N;
        vec3 base = uColor * vTint;
        float wear = 1.;
        ${tint}
        ${aged ? 'base = mix(base, weather(base, vWorld, N), wear);' : ''}
        vec4 bristle = noise4(vWorld * vec3(3.6, 3., 3.6));
        float brush = (noise3(vWorld * .9) - .5) * .6 + (bristle.r - .5) * .4;
        float light = dot(N, uSun) + brush * .4;
        vec3 col = mix(base * vec3(.42, .52, .82), base * vec3(.84, .88, .98), smoothstep(-.12, -.06, light));
        col = mix(col, base * vec3(1.06, 1.02, .94), smoothstep(.3, .36, light));
        float dab = bristle.g;
        col *= 1. + (step(.62, dab) - step(dab, .36)) * .1;
        ${shade}
        if (vWorld.y < 0.) {
          float ripple = strokes(vWorld.xz * .5 + vWorld.y * .2) * smoothstep(.1, .5, N.y);
          col = mix(col, base * vec3(1.2, 1.3, 1.08) + .025, ripple * .42 * exp(vWorld.y * .02));
        }
        gl_FragColor = vec4(throughWater(col, vWorld), 1.);
        #include <colorspace_fragment>
      }`,
  })
}
