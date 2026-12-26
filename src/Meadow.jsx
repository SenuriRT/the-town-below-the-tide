import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { noiseAt, paint } from './paint.js'
import { reefs } from './Coral.jsx'
import { town } from './Town.jsx'
import { cemetery, ground, live, random, streetX, wide } from './world.js'

// Seagrass over the whole seabed. It is planted in square patches, and only the patches near you are drawn.
const PATCH = 11, SIGHT = 36

/** One tuft: a handful of ribbon leaves, each leaning its own way. */
function tuft() {
  const r = random(3), leaves = []
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + r() * 0.5, out = 0.04 + r() * 0.2, high = 0.6 + r() * 0.4, w = 0.028 + r() * 0.014, lean = 0.1 + r() * 0.22, p = []
    const at = (s, t) => [Math.cos(a) * (out + lean * t * t) - Math.sin(a) * s * w * (1 - t * t * 0.8), t * high, Math.sin(a) * (out + lean * t * t) + Math.cos(a) * s * w * (1 - t * t * 0.8)]
    for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) p.push(...at(-1, t0), ...at(1, t0), ...at(1, t1), ...at(-1, t0), ...at(1, t1), ...at(-1, t1))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, n) => [0, 1, 0.3][n % 3]), 3))
    leaves.push(g)
  }
  return mergeGeometries(leaves)
}

function sow() {
  const r = random(5), { steps, spots, footprints } = town(), patches = new Map()
  // Look things up by square, so each blade only checks its neighbours.
  const near = new Map(), cell = (x, z) => `${Math.floor(x / 6)}/${Math.floor(z / 6)}`
  const mark = (x, z, reach, blocked) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const id = cell(x + a * 6, z + b * 6); if (!near.has(id)) near.set(id, []); near.get(id).push({ x, z, reach, blocked }) } }
  for (const f of footprints) { const c = Math.cos(f.turn), s = Math.sin(f.turn); mark(f.at.x, f.at.z, 5, (x, z) => { const dx = x - f.at.x, dz = z - f.at.z; return Math.abs(dx * c - dz * s) < f.w / 2 && Math.abs(dx * s + dz * c) < f.d / 2 }) }
  for (const d of steps) mark(d.x, d.z, 1.3)
  for (const s of spots) mark(s.x, s.z, 0.9)
  for (const reef of reefs()) mark(reef.x, reef.z, reef.size * 0.6)
  const covered = (x, z) => (near.get(cell(x, z)) ?? []).some((o) => (o.blocked ? o.blocked(x, z) : Math.hypot(o.x - x, o.z - z) < o.reach))
  const greens = ['#5c7f45', '#6f8d49', '#4b7455', '#81904e', '#557a5e', '#8c8a4a'].map((h) => new THREE.Color(h))
  const plant = (x, z, tall) => {
    const y = ground(x, z)
    if (y > -1.6 || covered(x, z)) return
    const id = `${Math.floor(x / PATCH)}/${Math.floor(z / PATCH)}`
    if (!patches.has(id)) patches.set(id, [])
    const stand = noiseAt(x * 0.09 + 5, 2, z * 0.09)
    patches.get(id).push({ x, y, z, wide: 0.9 + r() * 0.7, high: Math.min(tall * (0.65 + r() * 0.7), -y - 0.8), turn: r() * 6.3, hue: greens[Math.floor((stand * 9 + r() * 1.8) % greens.length)] })
  }
  for (let x = -62; x < 62; x += 0.47) for (let z = -122; z < 96; z += 0.47) {
    const px = x + (r() - 0.5) * 0.6, pz = z + (r() - 0.5) * 0.6, gap = Math.abs(px - streetX(pz)), inTown = pz < 54 && pz > -108
    const bare = noiseAt(px * 0.13, 9, pz * 0.13) + (r() - 0.5) * 0.12 // the sand shows through in drifts
    const lane = inTown ? wide(pz) + 1.5 : 2.2, trodden = gap < 1.3 // a worn sandy line still runs up the middle
    if (trodden ? bare < 0.6 : gap < lane ? bare < 0.35 : bare < 0.28) continue
    const deep = noiseAt(px * 0.07 + 9, 4, pz * 0.07)
    plant(px, pz, trodden ? 0.24 : gap < lane ? 0.36 : gap < lane + 2.4 ? 0.46 : 0.5 + deep * 0.9)
  }
  // the cemetery hill, long around the outside and short between the graves
  for (let a = 0; a < 5200; a++) {
    const d = Math.sqrt(r()) * 40, t = r() * 6.3, lx = Math.cos(t) * d, lz = Math.sin(t) * d, inside = Math.abs(lx) < 15.5 && Math.abs(lz) < 18
    if (inside && (Math.abs(lx) < 1.6 || r() < 0.35)) continue
    const p = new THREE.Vector3(lx, 0, lz).applyMatrix4(cemetery.frame)
    if (p.x < -62) plant(p.x, p.z, inside ? 0.26 : 0.7)
  }
  return patches
}

let sown, beds
const seeds = () => (sown ??= sow())
/** Patches of grass thick and tall enough to hide in. */
export function thickets() {
  if (beds) return beds
  const squares = new Map()
  for (const list of seeds().values()) for (const { x, z, high } of list) {
    const id = `${Math.floor(x / 1.5)}/${Math.floor(z / 1.5)}`, q = squares.get(id) ?? { x: 0, z: 0, high: 0, n: 0 }
    q.x += x; q.z += z; q.high += high; q.n++
    squares.set(id, q)
  }
  return (beds = [...squares.values()].filter((q) => q.n >= 5 && q.high / q.n > 0.48).map((q) => ({ x: q.x / q.n, z: q.z / q.n, high: q.high / q.n })))
}

export function Meadow() {
  const meshes = useMemo(() => {
    const blade = tuft()
    const material = paint({
      aged: false,
      uniforms: { uStir: { value: live.stir } }, vertexHead: 'uniform vec4 uStir[6];',
      deform: `
        vec3 seat = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        float gone = smoothstep(${(SIGHT - 11).toFixed(1)}, ${SIGHT.toFixed(1)}, distance(seat.xz, cameraPosition.xz)); // shrinks into the murk rather than vanishing
        pos.y *= 1. - gone;
        // one slow swell passes over the whole meadow
        float sway = sin(uTime * .9 + seat.x * .22 + seat.z * .16) + .4 * sin(uTime * 1.7 + seat.x * .9);
        pos.xz += vec2(.20, .11) * sway * position.y * position.y;
        // it parts around you, and shivers where something is hiding
        vec2 push = vec2(0.);
        for (int i = 0; i < 6; i++) {
          vec2 off = seat.xz - uStir[i].xy;
          float q = uStir[i].w * exp(-dot(off, off) / (uStir[i].z * uStir[i].z));
          push += normalize(off + .001) * q * (i == 0 ? .75 : .28 + .3 * sin(uTime * 15. + seat.x * 5. + seat.z * 3.));
        }
        vec3 lean = vec3(push.x, -dot(push, push) * .5, push.y) * position.y;
        pos += vec3(dot(lean, instanceMatrix[0].xyz) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), lean.y, dot(lean, instanceMatrix[2].xyz) / dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz));`,
      shade: 'col = base * mix(vec3(.40, .50, .52), vec3(1.22, 1.18, .86), step(.28, vLocal.y + brush * .4) * .45 + step(.62, vLocal.y + brush * .4) * .55);',
    })
    material.side = THREE.DoubleSide
    const o = new THREE.Object3D()
    const r = random(8)
    return [...seeds().values()].map((list) => {
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] } // so any first part is spread evenly
      const m = new THREE.InstancedMesh(blade, material, list.length)
      list.forEach(({ x, y, z, wide: w, high, turn, hue }, i) => {
        o.position.set(x, y - 0.04, z); o.rotation.y = turn; o.scale.set(w, high, w); o.updateMatrix()
        m.setMatrixAt(i, o.matrix); m.setColorAt(i, hue)
      })
      m.computeBoundingSphere()
      m.boundingSphere.radius += 0.5
      return m
    })
  }, [])
  useFrame(() => {
    const { eye } = live
    for (const m of meshes) {
      const far = eye.distanceTo(m.boundingSphere.center) - m.boundingSphere.radius
      m.visible = eye.y < 0.5 && far < SIGHT
      if (m.visible) m.count = Math.ceil(m.instanceMatrix.count * (1 - 0.62 * THREE.MathUtils.smoothstep(far, 7, 24))) // thinner where the water hides it
    }
  })
  return <group>{meshes.map((m, i) => <primitive key={i} object={m} />)}</group>
}
