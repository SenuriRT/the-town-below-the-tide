import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { common, paint, shared } from './paint.js'
import { ground, random, streetGLSL, streetX, wide } from './world.js'

export function Sky() {
  const ref = useRef()
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: shared,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${common}
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir);
        float wash = (noise3(dir * vec3(4., 16., 4.)) - .5) * .12 + (noise3(dir * vec3(11., 42., 11.)) - .5) * .05;
        vec3 air = mix(uHorizon, uSky, smoothstep(-.02, .48, dir.y + wash));
        air = mix(air, uSky * vec3(.55, .72, .92), smoothstep(.45, 1., dir.y));
        air += vec3(.3, .24, .12) * pow(max(dot(dir, uSun), 0.), 12.);
        gl_FragColor = vec4(cameraPosition.y < 0. ? waterTone(dir) : air, 1.);
        #include <colorspace_fragment>
      }`,
  }), [])
  useFrame(({ camera }) => ref.current.position.copy(camera.position))
  return <mesh ref={ref} material={material} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[450, 32, 24]} /></mesh>
}

export function Clouds() {
  const ref = useRef()
  const mesh = useMemo(() => {
    const r = random(11)
    // x, base height, z, width, height of each cumulus bank
    const banks = [[-100, 10, -235, 66, 92], [74, 10, -255, 88, 128], [-14, 6, -300, 130, 30], [185, 8, -210, 66, 60], [-210, 8, -200, 78, 66]]
    const puffs = []
    for (const [x, y, z, w, h] of banks) {
      for (let i = 0; i < 120; i++) {
        const u = r() * 2 - 1
        const tall = Math.pow(1 - Math.abs(u), 0.8) * (0.7 + 0.3 * Math.sin(u * 9 + x))
        const up = Math.pow(r(), 1.35) * tall
        const size = w * (0.06 + 0.15 * r() * r()) * (1.3 - up * 0.2)
        puffs.push([x + u * w * (0.62 - up * 0.2), y - 6 + up * h * 0.86, z + (r() - 0.5) * w * 0.35, size])
      }
    }
    const material = paint({
      color: '#fffdf6',
      aged: false,
      deform: `
        vec3 seat = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        pos += normal * (noise3(position * 2.6 + seat * .3 + uTime * .03) - .5) * .3;`,
      shade: `
        float sun = dot(N, normalize(vec3(.55, .75, .3))) + (noise3(vWorld * .16) - .5) * .5;
        float high = smoothstep(-4., 60., vWorld.y);
        vec3 low = mix(vec3(.36, .60, .82), vec3(.44, .62, .86), high);
        col = mix(low, mix(vec3(.58, .79, .90), vec3(.70, .82, .95), high), step(.0, sun));
        col = mix(col, vec3(1., .97, .90), step(.36 - high * .12, sun));`,
    })
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), material, puffs.length)
    const o = new THREE.Object3D()
    puffs.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z)
      o.scale.set(s, s * 0.86, s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.frustumCulled = false
    return m
  }, [])
  useFrame(({ camera, clock }) => {
    ref.current.visible = camera.position.y > -1
    ref.current.position.x = Math.sin(clock.elapsedTime * 0.012) * 14
  })
  return <primitive ref={ref} object={mesh} />
}

const waves = `
  float swell(vec2 p) {
    float t = uTime;
    return (sin(p.x * .22 + t * .9) * .26 + sin(p.y * .35 - t * .7 + p.x * .12) * .32
      + sin((p.x * .7 + p.y) * .6 + t * 1.2) * .13) * (.35 + .65 * exp(-length(p) * .009)) * exp(-max(length(p) - 120., 0.) * .02);
  }`
// The same swell, so that floating things can ride it.
export const swellAt = (x, z, t) =>
  (Math.sin(x * 0.22 + t * 0.9) * 0.26 + Math.sin(z * 0.35 - t * 0.7 + x * 0.12) * 0.32 +
    Math.sin((x * 0.7 + z) * 0.6 + t * 1.2) * 0.13) * (0.35 + 0.65 * Math.exp(-Math.hypot(x, z) * 0.009))

export function Water() {
  const ref = useRef()
  const [geometry, material] = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 900, 220, 220)
    // Gather the grid near the centre, where the camera is.
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const bend = (n) => Math.sign(n) * Math.pow(Math.abs(n) / 450, 2.2) * 450
      p.setXY(i, bend(p.getX(i)), bend(p.getY(i)))
    }
    g.rotateX(-Math.PI / 2)
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: shared,
      vertexShader: `${common}${waves}
        varying vec3 vWorld;
        void main() {
          vWorld = (modelMatrix * vec4(position, 1.)).xyz;
          vWorld.y += swell(vWorld.xz);
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: `${common}${waves}
        varying vec3 vWorld;
        void main() {
          vec3 ray = vWorld - cameraPosition;
          float d = length(ray);
          vec3 dir = ray / d;
          vec3 col; float alpha;
          if (cameraPosition.y >= 0.) {
            // Three flat blues laid along the swell, then white crayon on the crests.
            vec2 p = vWorld.xz;
            float far = smoothstep(25., 130., d);
            float h = swell(p) * 1.5 + (noise3(vec3(p * vec2(.22, .5), uTime * .25)) - .5) * .9;
            float band = (noise3(vec3(p * vec2(.018, .075), uTime * .08)) - .5) * 1.9;
            h = mix(h, band, far);
            col = mix(uSeaDark, uSeaMid, smoothstep(-.17, -.12, h));
            col = mix(col, uSeaLight, smoothstep(.3, .34, h));
            float chalk = noise3(vec3(p * vec2(.55, 2.6), uTime * .4));
            float crest = step(.5, h) * step(.42, chalk) + step(.79, chalk) * (1. - far);
            col = mix(col, vec3(.93, 1., .96), clamp(crest, 0., 1.) * mix(.9, .45, far));
            float glint = step(.8, noise3(vec3(p * vec2(.09, .5), uTime * .5))) * far;
            col = mix(col, vec3(.95, 1., .97), glint * .7);
            col = mix(uHorizon, col, exp(-d * .0016));
            alpha = mix(.84, 1., smoothstep(8., 60., d));
          } else {
            vec2 p = vWorld.xz;
            float shape = noise3(vec3(p * vec2(.16, .3), uTime * .2)) + (noise3(vec3(p * .8, uTime * .3)) - .5) * .25;
            col = mix(uShallow * .62, uShallow * .86, step(.42, shape));
            col = mix(col, uShallow * 1.12, step(.62, shape));
            col = mix(col, vec3(.66, .78, .60), strokes(p * .3) * smoothstep(.1, .5, dir.y) * .7);
            col = mix(waterTone(dir), col, exp(-pow(d * .017, 1.5)));
            alpha = 1.;
          }
          gl_FragColor = vec4(col, alpha);
          #include <colorspace_fragment>
        }`,
    })
    return [g, m]
  }, [])
  // The surface is in front of the town from above, and behind it from below.
  useFrame(({ camera }) => { ref.current.renderOrder = camera.position.y > 0 ? 10 : -5 })
  return <mesh ref={ref} geometry={geometry} material={material} frustumCulled={false} />
}

export function Seabed() {
  const [geometry, material] = useMemo(() => {
    const g = new THREE.PlaneGeometry(230, 280, 200, 250).rotateX(-Math.PI / 2)
    g.translate(0, 0, -30)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)))
    g.computeVertexNormals()
    return [g, paint({
      uniforms: Object.fromEntries(Object.entries({
        uSand: '#f3dca0', uSandDark: '#dcb77c', uMoss: '#5fae6e', uMossDark: '#2f8a6c', uStone: '#e9dcc6', uGap: '#a98f86',
      }).map(([k, hex]) => [k, { value: new THREE.Color(hex) }])),
      head: `uniform vec3 uSand, uSandDark, uMoss, uMossDark, uStone, uGap;${streetGLSL}`,
      tint: `
        vec2 q = vWorld.xz;
        float rough = (noise3(vec3(q * 1.7, 2.)) - .5) * .22;
        base = mix(uSand, uSandDark, step(.56, noise3(vec3(q * vec2(.22, .5), 4.)) + rough));
        float green = noise3(vec3(q * .11, 9.)) + rough;
        base = mix(base, uMoss, step(.5, green));
        base = mix(base, uMossDark, step(.6, green) * step(.45, noise3(vec3(q * 1.1, 6.))));
        float side = abs(q.x - streetX(q.y)) + rough * 4.;
        float road = step(side, 4.1 + wide(q.y)) * step(-96., q.y) * step(q.y, 57.);
        vec3 stone = uStone * (.86 + .2 * noise3(vec3(floor(q * .9), 1.)));
        base = mix(base, mix(uGap, stone, smoothstep(.08, .14, cells(q * .95, 0.))), road);`,
    })]
  }, [])
  return <mesh geometry={geometry} material={material} />
}

// Boulders, branching coral and round sponges, scattered in little groups.
export function Reef() {
  const meshes = useMemo(() => {
    const r = random(21)
    const branches = []
    const grow = (at, dir, length, width, depth) => {
      const end = at.clone().addScaledVector(dir, length)
      const g = new THREE.CylinderGeometry(width * 0.72, width, length, 5, 1, true).translate(0, length / 2, 0)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)).translate(at.x, at.y, at.z)
      branches.push(g, new THREE.IcosahedronGeometry(width * 0.8, 0).translate(end.x, end.y, end.z).deleteAttribute('uv'))
      if (depth) for (let i = 0; i < 3; i++) {
        const next = dir.clone().add(new THREE.Vector3(r() - 0.5, r() * 0.35, r() - 0.5).multiplyScalar(2.3)).normalize()
        grow(end, next, length * 0.86, width * 0.76, depth - 1)
      }
    }
    grow(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 0.5, 0.14, 3)
    const coral = mergeGeometries(branches.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n }))
    const rock = new THREE.IcosahedronGeometry(1, 3)
    const bumpy = 'pos += normal * (noise3(position * 1.7 + (instanceMatrix * vec4(0., 0., 0., 1.)).xyz) - .5) * .7;'
    const mossy = 'base = mix(base, vec3(.13, .42, .22), step(.62, N.y + (noise3(vWorld * 2.4) - .5) * .7));'
    const kinds = [
      { geo: rock, mat: paint({ deform: bumpy, tint: mossy }), hues: ['#8f8fa8', '#a79a9c', '#7f93a6'], n: 210, size: [0.7, 3.1], squash: 0.75 },
      { geo: coral, mat: paint(), hues: ['#f0746a', '#f6a35c', '#e86a92', '#f5cf6a'], n: 170, size: [0.7, 1.9], squash: 1 },
      { geo: new THREE.SphereGeometry(1, 18, 12), mat: paint({ tint: 'base *= 1. - .22 * step(.6, noise3(vLocal * 7.));' }), hues: ['#f2b6a0', '#c79ad6', '#f4d684', '#ef8f86'], n: 190, size: [0.25, 0.75], squash: 0.8 },
    ]
    const groups = Array.from({ length: 95 }, () => [(r() - 0.5) * 110, 92 - r() * 210])
    const o = new THREE.Object3D()
    return kinds.map(({ geo, mat, hues, n, size, squash }) => {
      const m = new THREE.InstancedMesh(geo, mat, n)
      for (let i = 0; i < n; i++) {
        const [gx, gz] = groups[Math.floor(r() * groups.length)]
        const z = gz + (r() - 0.5) * 6
        let x = gx + (r() - 0.5) * 7
        let s = size[0] + (size[1] - size[0]) * r() * r()
        const gap = x - streetX(z), edge = 3.7 + wide(z)
        if (z < 54 && Math.abs(gap) < edge + 28) { // in town, only small things at the foot of the walls
          s = Math.min(s, 0.55)
          x = streetX(z) + Math.sign(gap || 1) * (edge + r() * 0.8)
        } else if (Math.abs(gap) < 4 + s) x = streetX(z) + Math.sign(gap || 1) * (4.2 + s)
        o.position.set(x, ground(x, z) + s * 0.1, z)
        o.rotation.set(0, r() * 6.3, 0)
        o.scale.set(s, s * squash, s)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        m.setColorAt(i, new THREE.Color(hues[Math.floor(r() * hues.length)]))
      }
      m.frustumCulled = false
      return m
    })
  }, [])
  const ref = useRef()
  useFrame(({ camera }) => { ref.current.visible = camera.position.y < 0.5 })
  return <group ref={ref}>{meshes.map((m, i) => <primitive key={i} object={m} />)}</group>
}

export function Weed() {
  const mesh = useMemo(() => {
    const r = random(5)
    const count = 3400
    const blade = new THREE.PlaneGeometry(0.5, 1, 1, 7).translate(0, 0.5, 0)
    const p = blade.attributes.position
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - Math.pow(p.getY(i), 2) * 0.9))
    const material = paint({
      deform: `
        vec3 seat = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        float bend = position.y * position.y;
        pos.x += sin(uTime * .9 + seat.x * .5 + position.y * 3.) * bend * .7;
        pos.z += cos(uTime * .7 + seat.z * .4 + position.y * 2.) * bend * .5;
        nor = vec3(0., 1., .3);`,
      shade: 'col = base * mix(vec3(.45, .55, .75), vec3(1.15, 1.1, .85), step(.3, vLocal.y + brush * .4) * .5 + step(.68, vLocal.y + brush * .4) * .5);',
    })
    material.side = THREE.DoubleSide
    const m = new THREE.InstancedMesh(blade, material, count)
    const o = new THREE.Object3D()
    const greens = ['#4f9a6a', '#7fb858', '#3c8579', '#b5bf5a', '#c9705f'].map((h) => new THREE.Color(h))
    for (let i = 0; i < count;) {
      const cx = (r() - 0.5) * 110, cz = 92 - r() * 205
      const tint = greens[Math.floor(r() * greens.length)]
      const clump = 8 + Math.floor(r() * 22)
      const height = 0.6 + r() * r() * 1.9
      for (let k = 0; k < clump && i < count; k++, i++) {
        const z = cz + (r() - 0.5) * 2.4
        let x = cx + (r() - 0.5) * 2.4
        const gap = x - streetX(z), edge = 3.9 + wide(z)
        let tall = height
        if (z < 54 && Math.abs(gap) < edge + 27) { // in town it only grows along the walls
          x = streetX(z) + Math.sign(gap || 1) * (edge + r() * 1.1)
          tall = 0.25 + r() * 0.35
        } else if (Math.abs(gap) < 3.8) x += Math.sign(gap || 1) * 4
        o.position.set(x, ground(x, z) - 0.1, z)
        o.rotation.y = r() * Math.PI
        o.scale.set(0.6 + r() * 0.7, Math.max(0.01, Math.min((1 + r() * 2.6) * tall, -ground(x, z) - 1.2)), 1)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        m.setColorAt(i, tint)
      }
    }
    m.frustumCulled = false
    return m
  }, [])
  useFrame(({ camera }) => { mesh.visible = camera.position.y < 0.5 })
  return <primitive object={mesh} />
}

export function SunShafts() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: shared,
    vertexShader: `varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${common}${streetGLSL}
      varying vec2 vUv; varying vec3 vWorld;
      void main() {
        if (cameraPosition.y > 0.) discard;
        float beams = smoothstep(.45, .85, noise3(vec3(vUv.x * 9. + vWorld.z, uTime * .12, vWorld.z)));
        float edge = smoothstep(0., .25, vUv.x) * smoothstep(1., .75, vUv.x);
        float fall = pow(vUv.y, 1.6) * smoothstep(1., .8, vUv.y);
        float close = smoothstep(4., 16., distance(vWorld, cameraPosition));
        float landing = smoothstep(1., 9., vWorld.y - streetY(vWorld.z));
        gl_FragColor = vec4(vec3(.72, .80, .52), beams * edge * fall * close * landing * .22);
        #include <colorspace_fragment>
      }`,
  }), [])
  const shafts = Array.from({ length: 13 }, (_, i) => [streetX(74 - i * 13) + ((i * 37) % 23) - 11, 74 - i * 13])
  return shafts.map(([x, z], i) => (
    <mesh key={i} position={[x, -15.5, z]} rotation={[0, 0, -0.32]} material={material} renderOrder={5}>
      <planeGeometry args={[15, 34]} />
    </mesh>
  ))
}

export function Bubbles() {
  const [geometry, material] = useMemo(() => {
    const r = random(3), n = 1100
    const seat = new Float32Array(n * 3), seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      seat.set([(r() - 0.5) * 50, r() * 34, 92 - r() * 195], i * 3)
      seed[i] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(seat, 3))
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1))
    return [g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: shared,
      vertexShader: `${common}
        attribute float seed; varying float vFade;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * (.5 + seed * 1.3), 34.) - 34.;
          p.x += sin(uTime * 1.4 + seed * 40.) * .35;
          vec4 view = viewMatrix * vec4(p, 1.);
          vFade = smoothstep(1., 4., -view.z) * exp(view.z * .03) * step(cameraPosition.y, 0.);
          gl_Position = projectionMatrix * view;
          gl_PointSize = min(46., (50. + seed * 130.) / -view.z);
        }`,
      fragmentShader: `
        varying float vFade;
        void main() {
          vec2 p = gl_PointCoord - .5; float d = length(p);
          float ring = smoothstep(.5, .44, d) * smoothstep(.3, .45, d);
          float shine = smoothstep(.13, .06, distance(p, vec2(-.17, -.17)));
          gl_FragColor = vec4(vec3(.93, 1., .97), (ring * .7 + shine * .9 + step(d, .46) * .08) * vFade);
          #include <colorspace_fragment>
        }`,
    })]
  }, [])
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={6} />
}

export function Boat() {
  const ref = useRef()
  const [hull, red, wood, cloth] = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i)
      p.setX(i, p.getX(i) * (1 - 0.25 * z * z))
      p.setY(i, p.getY(i) * 0.75 + z * z * 0.32) // bow and stern curve upwards
    }
    g.computeVertexNormals()
    const painted = paint({ color: '#e8604c', aged: false })
    painted.side = THREE.DoubleSide
    const sail = paint({ color: '#fff3d6', aged: false })
    sail.side = THREE.DoubleSide
    return [g, painted, paint({ color: '#b98350', aged: false }), sail]
  }, [])
  useFrame(({ size }) => {
    const t = shared.uTime.value
    const x = size.width < size.height * 0.8 ? 1.6 : 4.6 // keep it in view on phones
    const h = swellAt(x, 75, t)
    ref.current.position.set(x, 0.45 + h, 75)
    ref.current.rotation.set((swellAt(x, 76, t) - h) * -0.5, 0.9, (swellAt(x + 1, 75, t) - h) * 0.6 + Math.sin(t * 0.9) * 0.04)
  })
  return (
    <group ref={ref}>
      <mesh geometry={hull} material={red} scale={[1.02, 1, 2.35]} />
      <mesh material={wood} position={[0, -0.05, 0.6]}><boxGeometry args={[1.6, 0.1, 0.42]} /></mesh>
      <mesh material={wood} position={[0, -0.05, -0.8]}><boxGeometry args={[1.5, 0.1, 0.42]} /></mesh>
      <mesh material={wood} position={[0, 1.5, 0.1]}><cylinderGeometry args={[0.07, 0.1, 3.6, 8]} /></mesh>
      <mesh material={cloth} position={[0, 1.95, -0.75]} rotation={[0, Math.PI / 2, 0]}>
        <shapeGeometry args={[new THREE.Shape([new THREE.Vector2(-0.8, -1.2), new THREE.Vector2(0.9, -1.2), new THREE.Vector2(-0.8, 1.25)])]} />
      </mesh>
    </group>
  )
}
