import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from './world.js'

const Y = new THREE.Vector3(0, 1, 0)
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n }
const limb = (from, dir, length, width, thin, sides) =>
  plain(new THREE.CylinderGeometry(width * thin, width, length, sides, 1, true)
    .translate(0, length / 2, 0)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, dir))
    .translate(from.x, from.y, from.z))

function staghorn() {
  const r = random(5), parts = []
  const grow = (at, dir, length, width, depth) => {
    parts.push(limb(at, dir, length, width, 0.75, 5))
    const end = at.clone().addScaledVector(dir, length)
    if (!depth) return parts.push(plain(new THREE.IcosahedronGeometry(width * 0.95, 0).translate(end.x, end.y, end.z)))
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + r() * 1.2
      grow(end, dir.clone().multiplyScalar(0.75).add(new THREE.Vector3(Math.cos(a), 0.45, Math.sin(a)).multiplyScalar(0.75)).normalize(), length * (0.7 + r() * 0.3), width * 0.74, depth - 1)
    }
  }
  grow(new THREE.Vector3(0, -0.1, 0), Y.clone(), 0.38, 0.12, 2)
  return mergeGeometries(parts)
}
function fan() {
  const r = random(9), parts = []
  const grow = (at, angle, length, width, depth) => {
    const dir = new THREE.Vector3(Math.sin(angle), Math.cos(angle), (r() - 0.5) * 0.15).normalize()
    parts.push(limb(at, dir, length, width, 0.7, 3))
    if (depth) for (const s of [-1, 1]) grow(at.clone().addScaledVector(dir, length), angle + s * (0.3 + r() * 0.2), length * (0.72 + r() * 0.18), width * 0.72, depth - 1)
  }
  grow(new THREE.Vector3(0, -0.1, 0), 0, 0.34, 0.06, 4)
  return mergeGeometries(parts)
}
const table = () => mergeGeometries([[0, 0.22, 0, 0.62], [0.2, 0.48, 0.1, 0.5], [-0.14, 0.72, -0.05, 0.36]].flatMap(([x, y, z, s]) => [
  plain(new THREE.CylinderGeometry(s, s * 0.7, 0.09, 9).rotateZ(x * 0.4).translate(x, y, z)),
  plain(new THREE.CylinderGeometry(0.09, 0.12, 0.32, 5, 1, true).translate(x * 0.6, y - 0.16, z * 0.6)),
]))
const brain = () => plain(new THREE.IcosahedronGeometry(0.55, 2).scale(1, 0.72, 1).translate(0, 0.16, 0))
const tubes = () => mergeGeometries([[0, 0, 0.85, 0.15], [0.26, 0.08, 0.6, 0.12], [-0.2, 0.16, 0.68, 0.12], [0.05, -0.26, 0.5, 0.13], [-0.24, -0.16, 0.36, 0.1]].map(([x, z, h, s]) =>
  plain(new THREE.CylinderGeometry(s * 1.15, s * 0.8, h, 7).rotateX(z * 0.6).rotateZ(-x * 0.6).translate(x, h / 2 - 0.06, z))))

export const corals = { staghorn: staghorn(), fan: fan(), table: table(), brain: brain(), tubes: tubes() }
// Living things keep a little more colour than what they grow on.
export const coralHues = ['#c4694f', '#cf9247', '#a65a72', '#8674a6', '#b9a650', '#5f8f86', '#c98c78', '#d8c7a0']
