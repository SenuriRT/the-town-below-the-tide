import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CONE_TILES, PLANKS, PLASTER, STONE, TILES } from './kit.js'
import { coralHues, corals } from './coralShapes.js'
import { noiseAt, paint } from './paint.js'
import { town } from './Town.jsx'
import { ruinAt } from './townMaterial.js'
import { ground, live, random, streetX, wide } from './world.js'

const ZONE = 14, MURK = 38, UP = new THREE.Vector3(0, 1, 0)
const holds = new Set([PLASTER, TILES, STONE, PLANKS, CONE_TILES])

let found
/** Where the reefs are: low mounds on open sand, beside the street and out beyond the houses. */
export function reefs() {
  if (found) return found
  const r = random(63), { steps, spots, footprints } = town()
  found = []
  const free = (x, z, size) => footprints.every((f) => Math.hypot(f.at.x - x, f.at.z - z) > size * 0.8 + 2.9) && steps.every((d) => Math.hypot(d.x - x, d.z - z) > size + 1.3) && spots.every((h) => Math.hypot(h.x - x, h.z - z) > size + 0.9) && found.every((o) => Math.hypot(o.x - x, o.z - z) > o.size + size + 1)
  for (let i = 0; i < 2600 && found.length < 120; i++) {
    const z = 90 - r() * 200, side = (r() < 0.5 ? -1 : 1) * (r() < 0.5 ? 2.4 + wide(z) + r() * 3 : 5 + r() * 42), x = streetX(z) + side
    const size = (Math.abs(side) < 7 ? 0.8 + r() * 0.8 : 1.3 + r() * 2)
    if (ground(x, z) < -2.5 && Math.abs(side) > size + wide(z) * 0.5 + 1 && free(x, z, size)) found.push({ x, z, size, seed: Math.floor(r() * 1e6) })
  }
  return found
}

/** Finds places for coral on whatever is still standing, and on the sand. */
function settle() {
  const r = random(31), spots = [], { blocks, steps, spots: hidden } = town()
  const kinds = Object.keys(corals)
  const inTheWay = (p) => steps.some((d) => Math.hypot(d.x - p.x, d.z - p.z) < 1.9 && Math.abs(d.y - p.y) < 3) || hidden.some((h) => h.distanceTo(p) < 1.7) // keep doorsteps and hidden things clear
  const add = (at, normal, size) => {
    const lean = normal.clone().lerp(UP, 0.35).normalize()
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, lean).multiply(new THREE.Quaternion().setFromAxisAngle(UP, r() * 6.3))
    // Neighbours tend to be the same sort.
    const patch = noiseAt(at.x * 0.23, at.y * 0.23, at.z * 0.23)
    const kind = kinds[Math.floor((patch * 9 + r() * 1.6) % kinds.length)], hue = coralHues[Math.floor((patch * 17 + r() * 2) % coralHues.length)]
    spots.push({ at, turn, size, kind, hue })
  }

  const [a, b, c, ab, ac] = Array.from({ length: 5 }, () => new THREE.Vector3())
  for (const { geometry, centre } of blocks) {
    const { position, normal, aKind, aRuin } = geometry.attributes, count = position.count / 3
    // Walk the triangles with a running total of their area, dropping a coral every so often.
    let owed = r() * 7
    for (let t = 0; t < count; t++) {
      const i = t * 3
      if (!holds.has(aKind.getX(i)) || normal.getY(i) < -0.15) continue
      a.fromBufferAttribute(position, i); b.fromBufferAttribute(position, i + 1); c.fromBufferAttribute(position, i + 2)
      const ny = Math.max(0, normal.getY(i))
      owed -= ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() * 0.5 * (0.25 + ny)
      while (owed < 0) {
        owed += 9 + r() * 12
        let u = r(), v = r()
        if (u + v > 1) { u = 1 - u; v = 1 - v }
        const at = a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v).add(centre)
        const ruin = aRuin.getX(i) * (1 - u - v) + aRuin.getX(i + 1) * u + aRuin.getX(i + 2) * v
        const edge = Math.abs(at.x - streetX(at.z)) - wide(at.z)
        if (at.y > -1.5 || at.y < ground(at.x, at.z) || edge > 21 || noiseAt(at.x * 0.31, at.y * 0.31, at.z * 0.31) < 0.52) continue
        if (r() < (at.y - ground(at.x, at.z)) * 0.14) continue // thinner the higher up
        if (ruinAt(at.x, at.y, at.z, ruin) > 0.96 || inTheWay(at)) continue
        add(at, new THREE.Vector3(normal.getX(i), normal.getY(i), normal.getZ(i)), 0.22 + r() * r() * 0.4)
      }
    }
  }
  // The reefs: crowded and tall in the middle, small at the edges, in patches of one kind beside another.
  for (const reef of reefs()) {
    const q = random(reef.seed), patches = Array.from({ length: 3 + Math.floor(q() * 3) }, () => ({ a: q() * 6.3, d: q() * reef.size * 0.7, kind: kinds[Math.floor(q() * kinds.length)], hue: coralHues[Math.floor(q() * coralHues.length)] }))
    for (let i = 0, n = Math.round(22 + reef.size * reef.size * 17); i < n; i++) {
      const t = q() * 6.3, d = Math.sqrt(q()), x = reef.x + Math.cos(t) * d * reef.size, z = reef.z + Math.sin(t) * d * reef.size
      if (inTheWay(new THREE.Vector3(x, ground(x, z), z))) continue
      const patch = patches.reduce((p, o) => { const far = Math.hypot(reef.x + Math.cos(o.a) * o.d - x, reef.z + Math.sin(o.a) * o.d - z); return far < p.far ? { o, far } : p }, { far: Infinity }).o
      const own = q() < 0.82, rise = reef.size * 0.26 * (1 - d * d) // the mound of old coral they stand on
      const lean = new THREE.Vector3(Math.cos(t) * d * 0.5, 1, Math.sin(t) * d * 0.5).normalize()
      spots.push({
        at: new THREE.Vector3(x, ground(x, z) + rise - 0.03, z), size: (0.3 + (1 - d) * 0.42) * (0.75 + q() * 0.5), kind: own ? patch.kind : kinds[Math.floor(q() * kinds.length)], hue: own ? patch.hue : coralHues[Math.floor(q() * coralHues.length)],
        turn: new THREE.Quaternion().setFromUnitVectors(UP, lean).multiply(new THREE.Quaternion().setFromAxisAngle(UP, q() * 6.3)),
      })
    }
  }
  return spots
}

const patterns = {
  brain: 'base *= 1. - .3 * step(.5, fract(noise3(vLocal * 5.) * 5.));',
  tubes: 'base = mix(base, base * .22, step(.8, vNormalW.y) * step(.2, vLocal.y));',
  table: 'base *= .8 + .35 * step(.5, noise3(vLocal * 9.));',
}

/** Old, dead coral under each reef, so the living ones have something to stand on. */
function mounds() {
  const material = paint({ deform: 'pos += normal * (noise3(position * 2.2 + (instanceMatrix * vec4(0., 0., 0., 1.)).xyz) - .5) * .34;', tint: 'base = mix(base, vec3(.27, .33, .19), step(.6, noise3(vWorld * 2.1)));' })
  const list = reefs(), m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), material, list.length), o = new THREE.Object3D(), c = new THREE.Color()
  list.forEach(({ x, z, size, seed }, i) => {
    o.position.set(x, ground(x, z) - size * 0.05, z); o.rotation.y = seed % 6; o.scale.set(size * 1.02, size * 0.34, size * 1.02); o.updateMatrix()
    m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#8d8064', '#7c7a62', '#98876a'][seed % 3]))
  })
  m.frustumCulled = false
  return m
}

export function Coral() {
  const base = useMemo(mounds, [])
  const groups = useMemo(() => {
    const materials = Object.fromEntries(Object.keys(corals).map((k) => [k, paint({ aged: false, tint: `base *= .74 + .4 * smoothstep(0., .8, vLocal.y);${patterns[k] ?? ''}` })]))
    for (const m of Object.values(materials)) m.side = THREE.DoubleSide
    const zones = new Map()
    const mixed = random(4)
    for (const s of settle().map((c) => [mixed(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c)) {
      const id = `${s.kind}/${Math.floor(s.at.z / ZONE)}/${Math.floor(s.at.x / ZONE)}`
      if (!zones.has(id)) zones.set(id, [])
      zones.get(id).push(s)
    }
    const o = new THREE.Object3D(), hue = new THREE.Color()
    return [...zones.values()].map((list) => {
      const m = new THREE.InstancedMesh(corals[list[0].kind], materials[list[0].kind], list.length)
      list.forEach(({ at, turn, size, hue: h }, i) => {
        o.position.copy(at); o.quaternion.copy(turn); o.scale.setScalar(size); o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        m.setColorAt(i, hue.set(h))
      })
      m.computeBoundingSphere()
      return m
    })
  }, [])
  useFrame(() => {
    const { y } = live.eye
    base.visible = y < 0.5
    for (const m of groups) {
      const far = live.eye.distanceTo(m.boundingSphere.center) - m.boundingSphere.radius
      m.visible = y < 0.5 && far < MURK
      if (m.visible) m.count = Math.ceil(m.instanceMatrix.count * (1 - 0.6 * THREE.MathUtils.smoothstep(far, 8, 26))) // fewer where the water hides them
    }
  })
  return <group><primitive object={base} />{groups.map((m, i) => <primitive key={i} object={m} />)}</group>
}
