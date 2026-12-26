import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Every animal is one unit long, faces +z, and is bent and flapped by its shader. `aLimb` says which part a vertex belongs to.
const geometry = (position, normal, limb = 0) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute('aLimb', new THREE.Float32BufferAttribute(new Float32Array(position.length / 3).fill(limb), 1))
  return g
}
/** Flat fins, as triangles. */
const fins = (tris, normal, limb = 0) => geometry(tris.flat(2), tris.flat().flatMap(() => normal), limb)
/** A smooth body run through a list of [z, half height, half thickness, lift]. */
function body(rings, sides = 8, limb = 0) {
  const position = [], normal = []
  const at = ([z, h, t, y = 0], i) => { const a = i / sides * Math.PI * 2; return [Math.sin(a) * t, Math.cos(a) * h + y, z] }
  const out = ([, h, t], i) => { const a = i / sides * Math.PI * 2, x = Math.sin(a) / Math.max(t, 0.01), y = Math.cos(a) / Math.max(h, 0.01), l = Math.hypot(x, y); return [x / l, y / l, 0] }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < sides; i++) for (const [p, q] of [[k, i], [k + 1, i], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k, i + 1]]) { position.push(...at(rings[p], q)); normal.push(...out(rings[p], q)) }
  return geometry(position, normal, limb)
}
const solid = (g, limb, x, y, z, sx, sy, sz, turn = 0) => {
  const n = (g.index ? g.toNonIndexed() : g).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), new THREE.Vector3(sx, sy, sz)))
  n.deleteAttribute('uv')
  n.setAttribute('aLimb', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count).fill(limb), 1))
  return n
}

/** high: depth of the body; thick: width; fork: how far the tail splits; sail: height of the back fin. */
function fish({ high, thick, fork = 0.5, tail = 0.17, sail = 0.1, sides = 8 }) {
  const rings = [[0.5, 0.01, 0.01], [0.44, 0.38, 0.45], [0.32, 0.78, 0.85], [0.14, 1, 1], [-0.06, 0.88, 0.82], [-0.24, 0.5, 0.45], [-0.34, 0.24, 0.2]].map(([z, h, t]) => [z, h * high, t * thick])
  const s = high * 0.92
  return mergeGeometries([
    body(rings, sides),
    fins([ // tail, back and belly
      [[0, 0.02, -0.32], [0, tail, -0.5], [0, 0, -0.5 + fork * 0.16]], [[0, -0.02, -0.32], [0, 0, -0.5 + fork * 0.16], [0, -tail, -0.5]], [[0, 0.03, -0.31], [0, 0, -0.5 + fork * 0.16], [0, -0.03, -0.31]],
      [[0, s, 0.2], [0, s + sail, -0.02], [0, s * 0.8, -0.1]], [[0, s * 0.8, -0.1], [0, s + sail, -0.02], [0, high * 0.45 + sail * 0.4, -0.25]],
      [[0, -s, 0.04], [0, -s - sail * 0.7, -0.12], [0, -high * 0.55, -0.2]],
    ], [1, 0.2, 0]),
    ...[-1, 1].map((e) => fins([[[e * thick * 0.95, -high * 0.15, 0.2], [e * (thick + 0.11), -high * 0.5, 0.06], [e * thick * 0.9, -high * 0.35, 0.1]]], [e * 0.5, 0.8, 0], 1)),
  ])
}

function ray() {
  // one flat kite, its edges free to ripple, and a long tail
  const across = 8, along = 6, tris = [], half = (v) => 0.56 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5) * (v < 0.55 ? 1 : 1 - ((v - 0.55) / 0.45) ** 1.6 * 0.82)
  const p = (i, j) => { const v = j / along, u = i / across * 2 - 1; return [u * half(v), 0.075 * (1 - u * u) * Math.sin(Math.PI * Math.min(1, v + 0.12)), 0.36 - v * 0.62] }
  for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) tris.push([p(i, j), p(i, j + 1), p(i + 1, j + 1)], [p(i, j), p(i + 1, j + 1), p(i + 1, j)])
  return mergeGeometries([
    fins(tris, [0, 1, 0]), body([[-0.2, 0.025, 0.03, 0.02], [-0.5, 0.012, 0.012, 0.01], [-0.85, 0.002, 0.002, 0]], 4, 1),
    ...[-1, 1].map((e) => solid(new THREE.IcosahedronGeometry(1, 0), 2, e * 0.075, 0.085, 0.2, 0.03, 0.03, 0.035)),
  ])
}

function turtle() {
  const ball = () => new THREE.IcosahedronGeometry(1, 2), flipper = (e, z, long, wide, limb) => {
    const x = e * 0.27, tip = [x + e * long, -0.02, z - long * 0.55]
    const top = [[[x, 0, z + wide], [x + e * long * 0.6, 0.012, z + wide * 0.35], [x, 0, z - wide]], [[x + e * long * 0.6, 0.012, z + wide * 0.35], tip, [x + e * long * 0.42, 0, z - wide * 0.95]], [[x, 0, z - wide], [x + e * long * 0.6, 0.012, z + wide * 0.35], [x + e * long * 0.42, 0, z - wide * 0.95]]]
    return fins([...top, ...top.map((t) => t.map(([a, b, c]) => [a, b - 0.025, c]))], [0, 1, 0], limb)
  }
  const shell = ball().toNonIndexed(), p = shell.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.32) // flat underneath
  return mergeGeometries([
    solid(shell, 0, 0, 0, -0.04, 0.33, 0.21, 0.4), solid(ball(), 5, 0, -0.015, -0.04, 0.365, 0.045, 0.435), // the rim
    solid(ball(), 3, 0, 0.02, 0.45, 0.085, 0.08, 0.12), ...[-1, 1].map((e) => solid(new THREE.IcosahedronGeometry(1, 1), 4, e * 0.062, 0.045, 0.5, 0.022, 0.026, 0.026)),
    flipper(1, 0.18, 0.4, 0.09, 1), flipper(-1, 0.18, 0.4, 0.09, 1), flipper(1, -0.27, 0.19, 0.065, 2), flipper(-1, -0.27, 0.19, 0.065, 2),
  ])
}

function jelly() {
  const position = [], normal = [], n = 14, rows = 6, curve = (v) => [Math.sin(v * Math.PI * 0.54) * 0.5, Math.cos(v * Math.PI * 0.54) * 0.42]
  const at = (i, j) => { const a = i / n * Math.PI * 2, [w, h] = curve(j / rows), frill = j === rows ? (i % 2 ? 0.035 : -0.03) : 0; return [Math.cos(a) * w, h + frill, Math.sin(a) * w] }
  const out = (i, j) => { const a = i / n * Math.PI * 2, t = j / rows * Math.PI * 0.54; return [Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)] }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) for (const [a, b] of [[i, j], [i + 1, j + 1], [i, j + 1], [i, j], [i + 1, j], [i + 1, j + 1]]) { position.push(...at(a, b)); normal.push(...out(a, b)) }
  const bell = geometry(position, normal), ribbons = []
  const ribbon = (x, z, w, long, limb) => { const l = Math.hypot(x, z) || 1, tx = -z / l * w, tz = x / l * w, tris = [], q = (t, e) => { const thin = 1 - t * 0.85; return [x + tx * e * thin, 0.02 - t * long, z + tz * e * thin] }; for (let k = 0; k < 5; k++) { const a = k / 5, b = (k + 1) / 5; tris.push([q(a, -1), q(b, -1), q(b, 1)], [q(a, -1), q(b, 1), q(a, 1)]) } ribbons.push(fins(tris, [x / l, 0.3, z / l], limb)) }
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ribbon(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.014, 0.8 + (i % 3) * 0.28, 1) }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; ribbon(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.07, 0.75 + (i % 2) * 0.2, 2) }
  return mergeGeometries([bell, ...ribbons])
}

export const bodies = {
  minnow: () => fish({ high: 0.14, thick: 0.075, tail: 0.17, sail: 0.06, sides: 5 }),
  damsel: () => fish({ high: 0.25, thick: 0.1, tail: 0.18, sail: 0.12, fork: 0.7 }),
  butterfly: () => fish({ high: 0.38, thick: 0.075, tail: 0.14, sail: 0.16, fork: 0.1 }),
  puffer: () => fish({ high: 0.2, thick: 0.19, tail: 0.12, sail: 0.07, fork: 0, sides: 10 }),
  mackerel: () => fish({ high: 0.12, thick: 0.085, tail: 0.17, sail: 0.06, fork: 1 }),
  bream: () => fish({ high: 0.22, thick: 0.1, tail: 0.17, sail: 0.09, fork: 0.7 }),
  grouper: () => fish({ high: 0.2, thick: 0.15, tail: 0.15, sail: 0.09, fork: 0, sides: 10 }),
  ray, turtle, jelly,
}
