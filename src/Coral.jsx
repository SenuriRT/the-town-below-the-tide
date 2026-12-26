import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CONE_TILES, PLANKS, PLASTER, STONE, TILES } from './kit.js'
import { coralHues, corals } from './coralShapes.js'
import { noiseAt, paint } from './paint.js'
import { town } from './Town.jsx'
import { ruinAt } from './townMaterial.js'
import { ground, live, random, streetX, wide } from './world.js'

const ZONE = 22, MURK = 48, UP = new THREE.Vector3(0, 1, 0)
const holds = new Set([PLASTER, TILES, STONE, PLANKS, CONE_TILES])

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
        owed += 3.2 + r() * 4
        let u = r(), v = r()
        if (u + v > 1) { u = 1 - u; v = 1 - v }
        const at = a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v).add(centre)
        const ruin = aRuin.getX(i) * (1 - u - v) + aRuin.getX(i + 1) * u + aRuin.getX(i + 2) * v
        const edge = Math.abs(at.x - streetX(at.z)) - wide(at.z)
        if (at.y > -1.5 || at.y < ground(at.x, at.z) || edge > 21 || noiseAt(at.x * 0.31, at.y * 0.31, at.z * 0.31) < 0.44) continue
        if (ruinAt(at.x, at.y, at.z, ruin) > 0.96 || inTheWay(at)) continue
        add(at, new THREE.Vector3(normal.getX(i), normal.getY(i), normal.getZ(i)), 0.4 + r() * r() * 1.1)
      }
    }
  }
  for (let i = 0; i < 1500; i++) {
    const z = 86 - r() * 196, near = r() < 0.72, s = r() < 0.5 ? -1 : 1
    const edge = near ? 1.9 + r() * (2.8 + wide(z)) : 5 + r() * 34, x = streetX(z) + s * edge
    const y = ground(x, z), at = new THREE.Vector3(x, y, z)
    if (y > -2 || noiseAt(x * 0.2 + 3, 5, z * 0.2) < 0.46 || inTheWay(at)) continue
    add(at, UP, (edge < 3.4 ? 0.35 : 0.5) + r() * r() * (edge < 3.4 ? 0.5 : 1.7))
  }
  return spots
}

const patterns = {
  brain: 'base *= 1. - .3 * step(.5, fract(noise3(vLocal * 5.) * 5.));',
  tubes: 'base = mix(base, base * .22, step(.8, vNormalW.y) * step(.2, vLocal.y));',
  table: 'base *= .8 + .35 * step(.5, noise3(vLocal * 9.));',
}

export function Coral() {
  const groups = useMemo(() => {
    const materials = Object.fromEntries(Object.keys(corals).map((k) => [k, paint({ aged: false, tint: `base *= .74 + .4 * smoothstep(0., .8, vLocal.y);${patterns[k] ?? ''}` })]))
    for (const m of Object.values(materials)) m.side = THREE.DoubleSide
    const zones = new Map()
    for (const s of settle()) {
      const id = `${s.kind}/${Math.floor(s.at.z / ZONE)}`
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
    for (const m of groups) m.visible = y < 0.5 && live.eye.distanceTo(m.boundingSphere.center) - m.boundingSphere.radius < MURK
  })
  return <group>{groups.map((m, i) => <primitive key={i} object={m} />)}</group>
}
