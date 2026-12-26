import * as THREE from 'three'
import { corals } from './coralShapes.js'
import { ground } from './world.js'

// What a surface is made of. The town shader draws a pattern for each.
export const PLASTER = 0, GLASS = 1, TILES = 2, STONE = 3, PLANKS = 4, STRIPES = 5, CLOTH = 6, CONE_TILES = 7, PLAIN = 8, SAND = 9, CORAL = 10

const raw = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n }
const gable = new THREE.BufferGeometry()
gable.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5], 3))
gable.computeVertexNormals()
const hull = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
for (let p = hull.attributes.position, i = 0; i < p.count; i++) {
  const z = p.getZ(i)
  p.setX(i, p.getX(i) * (1 - 0.25 * z * z))
  p.setY(i, p.getY(i) + z * z * 0.3)
}
hull.computeVertexNormals()
export const shapes = {
  hull: raw(hull),
  ...corals,
  box: raw(new THREE.BoxGeometry(1, 1, 1)),
  stick: raw(new THREE.CylinderGeometry(1, 1, 1, 6)),
  tube: raw(new THREE.CylinderGeometry(1, 1, 1, 12)),
  taper: raw(new THREE.CylinderGeometry(0.72, 1, 1, 14)),
  cone: raw(new THREE.ConeGeometry(1, 1, 14)),
  ball: raw(new THREE.IcosahedronGeometry(1, 2)),
  blob: raw(new THREE.IcosahedronGeometry(1, 1)),
  pyramid: raw(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed()),
  arch: raw(new THREE.TorusGeometry(1, 0.2, 6, 14, Math.PI)),
  ring: raw(new THREE.TorusGeometry(1, 0.12, 6, 18)),
  gable,
}
shapes.pyramid.computeVertexNormals()

/** Collects simple shapes into one big mesh. */
export class Kit {
  position = []; normal = []; color = []; at = []; kind = []; ruin = []
  decay = null // (height) => how far gone things are: 0 is whole, 1 is nothing left
  mute = false // counts out the same random numbers but builds nothing
  stack = [new THREE.Matrix4()]

  group(x, y, z, turn, build, shear, tilt) {
    const m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)
    if (shear) m.multiply(new THREE.Matrix4().set(1, shear[0], 0, 0, 0, 1, 0, 0, 0, shear[1], 1, 0, 0, 0, 0, 1))
    if (tilt) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt[0], 0, tilt[1])))
    this.stack.push(this.stack.at(-1).clone().multiply(m))
    build()
    this.stack.pop()
  }

  add(shape, color, kind, [x, y, z], [w, h, d], [rx, ry, rz] = [0, 0, 0], unit = kind === GLASS || kind === CLOTH) {
    if (this.mute) return this
    // Small things don't need many sides.
    if (shape === 'ball' && Math.max(w, h, d) < 0.32) shape = 'blob'
    if (shape === 'tube' && w < 0.2) shape = 'stick'
    const g = shapes[shape].attributes, own = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(w, h, d))
    const m = this.stack.at(-1).clone().multiply(own)
    const nm = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Color(color), p = new THREE.Vector3()
    for (let i = 0; i < g.position.count; i++) {
      p.fromBufferAttribute(g.position, i)
      if (unit) this.at.push(p.x, p.y, p.z)
      else this.at.push(p.x * w, p.y * h, p.z * d)
      this.ruin.push(this.decay ? this.decay(p.x * own.elements[1] + p.y * own.elements[5] + p.z * own.elements[9] + y) : 0)
      p.applyMatrix4(m)
      this.position.push(p.x, p.y, p.z)
      p.fromBufferAttribute(g.normal, i).applyMatrix3(nm).normalize()
      this.normal.push(p.x, p.y, p.z)
      this.color.push(c.r, c.g, c.b)
      this.kind.push(kind)
    }
    return this
  }
  /** Height of the real seabed under a point, seen from the thing being built. */
  floor(x, z) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(this.stack.at(-1)); return ground(p.x, p.z) - p.y }
  box(color, kind, pos, size, rot) { return this.add('box', color, kind, pos, size, rot) }

  geometry() {
    const g = new THREE.BufferGeometry()
    const set = (name, list, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, n))
    set('position', this.position, 3); set('normal', this.normal, 3); set('color', this.color, 3)
    set('aAt', this.at, 3); set('aKind', this.kind, 1); set('aRuin', this.ruin, 1)
    g.computeBoundingSphere()
    return g
  }
}
