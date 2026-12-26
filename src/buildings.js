import * as THREE from 'three'
import { coralHues } from './coralShapes.js'
import { random } from './world.js'
import { CLOTH, CONE_TILES, CORAL, GLASS, PLAIN, PLANKS, PLASTER, SAND, STONE, STRIPES, TILES } from './kit.js'

const walls = ['#fbeed2', '#f5cfa8', '#efb596', '#d3e6da', '#f7de97', '#e3ebf0', '#ee9f86', '#f6e3dc']
const roofs = ['#e0603c', '#cf4a38', '#3c86a0', '#ea9148', '#5870b0', '#d9573f']
const paints = ['#24808a', '#d8513b', '#e6a830', '#4a68b8', '#559c58', '#a5507c']
const petals = coralHues, sand = '#a8946c', lumps = ['#8d8672', '#a39a7d', '#6f7a68', '#9a7d6a']
const growths = ['staghorn', 'fan', 'table', 'brain', 'tubes']
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const wood = '#a8703f', darkWood = '#74492e', cream = '#fff6e2', stone = '#bcb0a2', iron = '#3d4c5c'
const warm = '#ffcf6b', cold = '#3b83a0', empty = '#04151a', whole = '#527f8a' // how red the glass is tells the shader what is left of it

const pick = (r, list) => list[Math.floor(r() * list.length)]

export function plant(k, r, x, y, z, s = 1) {
  k.add('taper', pick(r, ['#c8694a', '#dd8a5a', '#5a89a8']), PLAIN, [x, y + 0.2 * s, z], [0.24 * s, 0.4 * s, 0.24 * s], [Math.PI, 0, 0])
  k.add(pick(r, growths), pick(r, coralHues), CORAL, [x, y + 0.38 * s, z], [0.6 * s, 0.6 * s, 0.6 * s], [0, r() * 6, 0]) // the flowers are long gone
}

export function lantern(k, x, y, z, s = 1) {
  k.add('ball', '#ffb648', PLAIN, [x, y, z], [0.24 * s, 0.3 * s, 0.24 * s])
  k.add('tube', darkWood, PLAIN, [x, y + 0.3 * s, z], [0.13 * s, 0.09 * s, 0.13 * s])
  k.add('tube', darkWood, PLAIN, [x, y - 0.3 * s, z], [0.13 * s, 0.09 * s, 0.13 * s])
}

/** Damage has its own numbers, taken from where a thing stands, so the town's own never change. */
const fate = (k, x, y, z) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(k.stack.at(-1)); return random(Math.round(p.x * 91.7 + p.y * 37.3 + p.z * 53.9)) }

function windowAt(k, r, x, y, z, trim, s = 1) {
  const q = fate(k, x, y, z), state = q() // empty, boarded up, still whole, or, mostly, smashed
  if (state < 0.26 && !k.mute && (!k.open || y < 2.4)) holes.push(k.stack.at(-1).clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)))
  k.box(cream, PLAIN, [x, y, z], [1.02 * s, 1.36 * s, 0.14])
  k.box(r() < 0.2 && state > 0.42 ? warm : state < 0.26 ? empty : state < 0.42 ? empty : state < 0.58 ? whole : cold, GLASS, [x, y, z + 0.02], [0.8 * s, 1.14 * s, 0.16])
  k.box(cream, PLAIN, [x, y - 0.74 * s, z + 0.12], [1.2 * s, 0.1, 0.36])
  if (r() < 0.7) for (const side of [-1, 1]) {
    const ajar = side * -(0.1 + r() * 0.5), knock = r() < 0.1 ? 0.14 : 0, luck = q(), drop = 0.16 + q() * 0.2
    if (luck < 0.3) continue // washed away
    if (luck < 0.55) k.box(trim, PLANKS, [x + side * (0.76 + drop * 0.2) * s, y - drop * 0.35, z + 0.1], [0.46 * s, 1.3 * s, 0.07], [0, ajar * 0.4, side * drop]) // hanging by one hinge
    else k.box(trim, PLANKS, [x + side * 0.76 * s, y, z + 0.1], [0.46 * s, 1.3 * s, 0.07], [0, ajar, knock])
  }
  if (state >= 0.26 && state < 0.42) for (let i = 0, n = 2 + Math.floor(q() * 3); i < n; i++) k.box(i % 2 ? '#8d7355' : '#7a6248', PLANKS, [x + (q() - 0.5) * 0.08, y + ((i + 0.5) / n - 0.5) * 1.05 * s, z + 0.13 + i * 0.012], [1.16 * s, 0.2, 0.05], [0, 0, (q() - 0.5) * 0.4]) // somebody tried
  if (r() < 0.45) {
    k.box(wood, PLANKS, [x, y - 0.6 * s, z + 0.3], [1.05 * s, 0.24, 0.3])
    for (let i = 0; i < 5; i++) k.add('blob', i % 2 ? pick(r, petals) : '#5f7a48', i % 2 ? CORAL : PLAIN, [x + (i - 2) * 0.22 * s, y - 0.42 * s + r() * 0.1, z + 0.34], [0.15, 0.16, 0.14])
  }
}

/** What seventy winters of current have left of a front door. The same outside and in. */
const state = (id) => { const v = random(id * 71 + 9)(); return v < 0.24 ? 'whole' : v < 0.46 ? 'crooked' : v < 0.74 ? 'broken' : 'gone' }
/** Every door that opens. Filled while the town is being built; the leaves are drawn in Interiors.jsx. */
export const doors = []
/** Windows with no glass left in them at all, big enough to swim through. */
export const holes = []

/** A door leaf, hung at x = 0, in as many planks as it has kept. `k.box` colours are tinted later when `color` is white. */
export function leaf(k, color, seed = null, brace = '#8d8d8d') {
  const q = random(seed ?? 1), n = 5, w = 1.12 / n
  if (seed === null) { k.box(color, PLANKS, [0.57, 1.38, 0], [1.12, 2.1, 0.1]); k.add('tube', color, PLANKS, [0.57, 2.42, 0], [0.56, 0.1, 0.52], [Math.PI / 2, 0, 0]) }
  else {
    const lost = 1 + Math.floor(q() * 3) // the hinge side holds on longest
    for (let i = 0; i < n; i++) {
      const x = 0.01 + (i + 0.5) * w, full = 2.43 + Math.sqrt(Math.max(0, 0.27 - (x - 0.57) ** 2)) * 0.9
      const foot = 0.33 + (i ? q() * 0.45 : 0), top = i === lost ? 0.95 + q() * 0.3 : i === 4 ? full - q() * 0.8 : full
      k.box(color, PLANKS, [x, (foot + top) / 2, 0], [w - 0.02, top - foot, 0.1])
      if (i === lost) k.add('taper', color, PLANKS, [x - 0.03, top + 0.1, 0], [0.07, 0.24, 0.04]) // snapped, not sawn
    }
  }
  for (const y of [0.88, 1.75]) k.box(brace, PLAIN, [0.57, y, 0.06], [1.05, 0.13, 0.05])
  if (seed === null) k.box('#4c6a70', GLASS, [0.57, 2.12, 0.02], [0.4, 0.4, 0.12])
  k.add('blob', '#ffe9b0', PLAIN, [1, 1.32, 0.1], [0.07, 0.07, 0.07])
}

function doorAt(k, r, x, z, paint, kind) {
  const { decay } = k
  k.decay = null // doorways outlast their houses
  k.doorX = x
  doors.push({ id: doors.length, kind, paint, state: state(doors.length), open: !kind && !!k.open, matrix: k.stack.at(-1).clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, z)) })
  k.box(cream, STONE, [x, 1.42, z], [1.5, 2.3, 0.2])
  k.add('arch', cream, PLAIN, [x, 2.45, z + 0.03], [0.68, 0.62, 0.7])
  k.add('tube', '#10191a', PLAIN, [x, 2.42, z + 0.01], [0.6, 0.2, 0.55], [Math.PI / 2, 0, 0]) // the dark behind the door
  k.box('#10191a', PLAIN, [x, 1.38, z + 0.03], [1.14, 2.1, 0.16])
  k.box(stone, STONE, [x, 0.12, z + 0.5], [1.8, 0.5, 0.9])
  k.box(iron, PLAIN, [x - 1, 2.6, z + 0.25], [0.06, 0.06, 0.5])
  lantern(k, x - 1, 2.2, z + 0.5, 0.75)
  if (r() < 0.6) plant(k, r, x + 1.05, 0.1, z + 0.45, 0.9 + r() * 0.5)
  k.decay = decay
}

function shopFront(k, r, w, z, paint) {
  k.box(darkWood, PLANKS, [0, 1.45, z], [w * 0.88, 2.3, 0.16])
  for (let i = 0; i < 2; i++) k.box(i ? cold : warm, GLASS, [w * (0.06 + i * 0.25), 1.5, z + 0.04], [w * 0.22, 1.8, 0.16])
  doorAt(k, r, -w * 0.26, z + 0.06, paint)
  k.box(paint, STRIPES, [0, 2.75, z + 0.75], [w * 0.95, 0.09, 1.7], [0.42, 0, 0])
  k.box(wood, PLANKS, [0, 3.18, z + 0.12], [w * 0.7, 0.55, 0.16])
  for (let i = 0; i < 4; i++) k.box(cream, PLAIN, [(i - 1.5) * w * 0.14, 3.18, z + 0.22], [0.26, 0.09 + r() * 0.24, 0.05], [0, 0, r() * 1.5])
  // goods left out on the counter
  k.box(wood, PLANKS, [w * 0.22, 0.62, z + 0.65], [w * 0.44, 0.75, 0.7])
  for (let i = 0; i < 9; i++) k.add('blob', pick(r, lumps), PLAIN, [w * 0.22 + (r() - 0.5) * w * 0.38, 1.1 + r() * 0.12, z + 0.45 + r() * 0.4], [0.14, 0.14, 0.14])
}

function roofGable(k, r, w, d, y, color) {
  const rise = w * (0.4 + r() * 0.14), a = Math.atan(rise / (w / 2)), half = w / 2 + 0.5
  k.add('gable', k.wall, PLASTER, [0, y, 0], [w, rise, d])
  for (const s of [-1, 1]) k.box(color, TILES, [s * half / 2, y + rise - (half / 2) * Math.tan(a) + 0.1, 0], [half / Math.cos(a), 0.2, d + 1], [0, 0, -s * a])
  k.box(color, PLAIN, [0, y + rise + 0.2, 0], [0.32, 0.24, d + 1.1])
  const { decay } = k
  k.decay = null // rafters, for when the tiles go
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) if (r() < 0.8) k.box(darkWood, PLAIN, [s * half / 2, y + rise - (half / 2) * Math.tan(a) - 0.1, (i / 3 - 0.5) * d * 0.9], [half / Math.cos(a), 0.13, 0.13], [0, 0, -s * a + (r() < 0.2 ? 0.16 : 0)])
  k.decay = decay
  k.add('tube', cream, PLAIN, [0, y + rise * 0.45, d / 2 + 0.03], [0.42, 0.1, 0.42], [Math.PI / 2, 0, 0])
  k.add('tube', warm, GLASS, [0, y + rise * 0.45, d / 2 + 0.07], [0.32, 0.1, 0.32], [Math.PI / 2, 0, 0])
  return rise
}

function chimney(k, r, x, y, z) {
  const h = 1.3 + r()
  k.box('#c98468', STONE, [x, y + h / 2, z], [0.62, h, 0.62])
  k.box(stone, PLAIN, [x, y + h, z], [0.8, 0.16, 0.8])
  k.add('tube', '#c8694a', PLAIN, [x, y + h + 0.25, z], [0.16, 0.4, 0.16])
}

/** One crooked house. Its door faces +z; the ground is at y = 0. */
export function house(k, r, { w, d, floors, shop }) {
  const wall = pick(r, walls), roof = pick(r, roofs), trim = pick(r, paints), fh = 2.7, base = 0.4
  k.wall = wall
  // Some houses only lost tiles. Some lost everything above the first floor.
  const fate = r(), tall = base + floors * fh, wrecked = fate < 0.38
  // A wrecked house has lost its roof and floors, and its walls end wherever they broke.
  const low = Math.min(tall - 0.5, Math.max(2.7, tall * 0.5))
  k.open = wrecked
  k.decay = wrecked ? (y) => 10.32 + (y - low) / 3 : () => (fate < 0.72 ? 0.25 : 0.2)
  k.box(stone, STONE, [0, -2.6, 0], [w + 0.3, 6.3, d + 0.3])
  let W = w, D = d
  for (let f = 0; f < floors; f++) {
    const y = base + f * fh
    if (f && r() < 0.5) { W += 0.3; D += 0.3 } // upper floors lean out over the street
    k.box(wall, PLASTER, [0, y + fh / 2, 0], [W, fh, D])
    if (!wrecked || !f) k.box(f ? darkWood : stone, f ? PLANKS : STONE, [0, y + 0.06, 0], [W + 0.14, 0.2, D + 0.14])
    const faces = [[0, W, D / 2, 1], [Math.PI / 2, D, W / 2, 0], [-Math.PI / 2, D, W / 2, 0], [Math.PI, W, D / 2, 0]]
    for (const [turn, width, out, front] of faces) k.group(0, 0, 0, turn, () => {
      if (front && !f && shop) return shopFront(k, r, width, out, trim)
      const n = Math.max(1, Math.floor(width / 1.9)), door = front && !f ? Math.floor(r() * n) : -1
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (width / n)
        if (i === door) doorAt(k, r, x, out, trim)
        else if (front || r() < 0.6) windowAt(k, r, x, y + 1.45, out, trim, 0.85 + r() * 0.15)
      }
      if (front && f === 1 && r() < 0.45) { // balcony
        k.mute = wrecked
        k.box(wood, PLANKS, [0, y + 0.12, out + 0.6], [width * 0.8, 0.14, 1.2])
        k.box(trim, PLAIN, [0, y + 1, out + 1.15], [width * 0.8, 0.08, 0.08])
        for (let i = 0; i <= 7; i++) k.box(trim, PLAIN, [(i / 7 - 0.5) * width * 0.78, y + 0.55, out + 1.15], [0.05, 0.9, 0.05])
        plant(k, r, width * 0.3, y + 0.2, out + 0.85)
        k.mute = false
      }
    })
  }
  const top = base + floors * fh, style = r()
  k.mute = wrecked
  k.box(darkWood, PLAIN, [0, top - 0.12, 0], [W + 0.1, 0.24, D + 0.1])
  if (style < 0.5) {
    const rise = roofGable(k, r, W, D, top, roof)
    chimney(k, r, W * 0.26, top + rise * 0.3, -D * 0.2)
  } else if (style < 0.72) {
    k.group(0, 0, 0, Math.PI / 2, () => roofGable(k, r, D, W, top, roof))
    chimney(k, r, W * 0.3, top + 0.6, 0)
    if (r() < 0.6) { // dormer
      k.box(wall, PLASTER, [0, top + 0.8, D * 0.3], [1.3, 1.5, 1.4])
      windowAt(k, r, 0, top + 0.95, D * 0.3 + 0.7, trim, 0.65)
      k.add('pyramid', roof, CONE_TILES, [0, top + 1.95, D * 0.3], [1.9, 0.9, 2])
    }
  } else if (style < 0.86) {
    const h = W * 0.62
    k.add('pyramid', roof, CONE_TILES, [0, top + h / 2, 0], [W + 1, h, D + 1])
    k.box(iron, PLAIN, [0, top + h + 0.5, 0], [0.06, 1.3, 0.06])
    k.box('#ffd35c', PLAIN, [0.18, top + h + 0.9, 0], [0.6, 0.24, 0.05]) // weather vane
  } else { // flat roof with somebody's garden and washing
    for (const [x, z, a, b] of [[0, D / 2, W, 0.2], [0, -D / 2, W, 0.2], [W / 2, 0, 0.2, D], [-W / 2, 0, 0.2, D]]) k.box(wall, PLASTER, [x, top + 0.35, z], [a + 0.2, 0.8, b + 0.2])
    for (let i = 0; i < 4; i++) plant(k, r, (r() - 0.5) * W * 0.8, top, (r() - 0.5) * D * 0.8, 1 + r())
    k.add('tube', wood, PLANKS, [-W * 0.28, top + 1.4, -D * 0.25], [0.75, 1.3, 0.75])
    k.add('cone', roof, CONE_TILES, [-W * 0.28, top + 2.35, -D * 0.25], [0.95, 0.7, 0.95])
  }
  k.mute = false; k.decay = null
  // What fell, and the sand that has drifted over it.
  const heap = wrecked ? 26 : fate < 0.72 ? 7 : 2
  for (let i = 0; i < heap; i++) {
    const x = (r() - 0.5) * (W + 1.4), z = D / 2 + 0.25 + r() * r() * 1.7
    if (Math.abs(x - (k.doorX ?? 99)) < 1.25) continue
    const s = 0.18 + r() * 0.34
    k.box(pick(r, [wall, stone, '#8a5a47', '#8a5a47']), i % 3 ? STONE : PLASTER, [x, k.floor(x, z) + s * 0.2, z], [s * 1.7, s, s * 1.2], [r() * 1.2, r() * 3, r() * 1.2])
  }
  if (wrecked) {
    for (let i = 0; i < 5; i++) { // rafters, lying where they landed on the ground floor
      const x = (r() - 0.5) * W * 0.4, y = 0.62 + i * 0.1 + r() * 0.05, z = (r() - 0.4) * D * 0.3, long = Math.min(D, W) * (0.5 + r() * 0.25)
      k.box(darkWood, PLANKS, [x, y, z], [0.16, long, 0.16], [1.5, r() * 6, r() * 0.8 * 0])
    }
    for (let i = 0; i < 5; i++) k.box(roof, TILES, [(r() - 0.5) * W * 0.6, 0.62 + r() * 0.12, (r() - 0.5) * D * 0.55], [1 + r(), 0.14, 0.8 + r()], [(r() - 0.5) * 0.2, r() * 3, (r() - 0.5) * 0.2])
  }
  for (const s of [-1, 1]) k.add('blob', sand, SAND, [s * W * 0.5, k.floor(s * W * 0.5, D / 2 + 0.2) - 0.1, D / 2 + 0.2], [1 + r() * 0.8, 0.45 + r() * 0.6, 0.8 + r() * 0.5])
  if (Math.abs(k.doorX ?? 0) > 1) k.add('blob', sand, SAND, [0, k.floor(0, D / 2 + 0.3) - 0.12, D / 2 + 0.3], [1.1, 0.4 + r() * 0.35, 0.7])
}

function rope(k, a, b, sag, color = '#6b5648') {
  const n = 8, pts = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t])
  }
  for (let i = 0; i < n; i++) {
    const [p, q] = [pts[i], pts[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], flat = Math.hypot(dx, dz)
    k.box(color, PLAIN, p.map((v, j) => (v + q[j]) / 2), [Math.hypot(flat, dy), 0.05, 0.05], [0, -Math.atan2(dz, dx), Math.atan2(dy, flat)])
  }
  return pts
}

export function washing(k, r, a, b) {
  const turn = -Math.atan2(b[2] - a[2], b[0] - a[0])
  for (const [x, y, z] of rope(k, a, b, 0.4).slice(1, -1)) if (r() < 0.8) {
    const h = 0.6 + r() * 0.7
    k.box(pick(r, ['#fff8ea', '#ff9d86', '#ffdc7a', '#9ed4e4', '#fff8ea', '#c5a3d8']), CLOTH, [x, y - h / 2, z], [0.45 + r() * 0.35, h, 0.03], [0, turn, 0])
  }
}

export function bunting(k, r, a, b) {
  const turn = -Math.atan2(b[2] - a[2], b[0] - a[0])
  rope(k, a, b, 0.9).slice(1, -1).forEach(([x, y, z], i) => {
    if (i % 2) lantern(k, x, y - 0.42, z, 1.05)
    else k.box(pick(r, paints.concat('#fff6e2')), CLOTH, [x, y - 0.35, z], [0.5, 0.62, 0.03], [0, turn, 0])
  })
}

export function lampPost(k) {
  k.add('taper', iron, PLAIN, [0, 0.2, 0], [0.24, 0.5, 0.24])
  k.add('tube', iron, PLAIN, [0, 1.7, 0], [0.07, 3.2, 0.07])
  k.box(iron, PLAIN, [0.3, 3.2, 0], [0.7, 0.07, 0.07])
  lantern(k, 0.6, 2.8, 0, 1.1)
}

export function barrel(k, x, z, s = 1, y = 0) {
  k.add('tube', wood, PLANKS, [x, y + 0.5 * s, z], [0.42 * s, 1 * s, 0.42 * s])
  for (const h of [0.2, 0.8]) k.add('tube', iron, PLAIN, [x, y + h * s, z], [0.45 * s, 0.08 * s, 0.45 * s])
}

export function crate(k, x, y, z, s, turn = 0) {
  k.box(wood, PLANKS, [x, y + s / 2, z], [s, s, s], [0, turn, 0])
  k.box(darkWood, PLAIN, [x, y + s * 0.95, z], [s * 1.06, s * 0.12, s * 1.06], [0, turn, 0])
  k.box(darkWood, PLAIN, [x, y + s * 0.06, z], [s * 1.06, s * 0.12, s * 1.06], [0, turn, 0])
}

export function clutter(k, r) {
  const kind = r()
  if (kind < 0.28) { barrel(k, 0, 0); if (r() < 0.6) barrel(k, 0.2, 0.95, 0.8) }
  else if (kind < 0.52) { crate(k, 0, 0, 0, 0.8, r()); crate(k, 0.1, 0.8, 0.05, 0.55, r() * 2); crate(k, 0.1, 0, 0.95, 0.6, r()) }
  else if (kind < 0.68) { // bench
    k.box(wood, PLANKS, [0, 0.5, 0], [0.6, 0.1, 1.9]); k.box(wood, PLANKS, [0.3, 0.9, 0], [0.08, 0.6, 1.9])
    for (const z of [-0.75, 0.75]) k.box(iron, PLAIN, [0, 0.25, z], [0.5, 0.5, 0.08])
  } else if (kind < 0.8) { // post box
    k.add('tube', '#e2452f', PLAIN, [0, 0.75, 0], [0.34, 1.5, 0.34]); k.add('ball', '#e2452f', PLAIN, [0, 1.5, 0], [0.4, 0.22, 0.4]); k.box(iron, PLAIN, [-0.3, 1.2, 0], [0.12, 0.08, 0.36])
  } else if (kind < 0.9) { // bicycle against the wall
    for (const z of [-0.55, 0.55]) k.add('ring', iron, PLAIN, [0, 0.42, z], [0.4, 0.4, 0.3], [0, Math.PI / 2, 0])
    k.box('#3fa0a0', PLAIN, [0, 0.72, 0.05], [0.06, 0.06, 0.95], [0.35, 0, 0]); k.box('#3fa0a0', PLAIN, [0, 0.6, -0.2], [0.06, 0.65, 0.06], [0.3, 0, 0])
    k.box('#3fa0a0', PLAIN, [0, 0.78, 0.5], [0.06, 0.75, 0.06]); k.box(iron, PLAIN, [0, 1.16, 0.5], [0.55, 0.05, 0.05]); k.box(wood, PLAIN, [0, 0.98, -0.3], [0.18, 0.08, 0.34])
  } else for (let i = 0; i < 3; i++) plant(k, r, (r() - 0.5) * 0.4, 0, (i - 1) * 0.75, 1.1 + r() * 0.8)
}

export function stall(k, r) {
  const c = pick(r, paints)
  k.box(wood, PLANKS, [0, 0.55, 0], [1.1, 1.1, 2.4])
  for (const [x, z] of [[-0.5, -1.1], [-0.5, 1.1], [0.5, -1.1], [0.5, 1.1]]) k.box(darkWood, PLAIN, [x, 1.4, z], [0.08, 2.8, 0.08])
  k.decay = () => 0.22
  k.box(c, STRIPES, [0, 2.75, 0], [1.9, 0.09, 2.8], [0, 0, 0.18])
  k.decay = null
  for (let i = 0; i < 8; i++) k.add('blob', pick(r, lumps), PLAIN, [(r() - 0.5) * 0.9, 1.2 + r() * 0.12, (r() - 0.5) * 2.1], [0.15, 0.15, 0.15])
  k.decay = null
}

export function gate(k) {
  k.decay = () => 0.22
  for (const s of [-1, 1]) {
    k.box(stone, STONE, [s * 5.2, 3, 0], [2.4, 9, 2.4]); k.box(cream, STONE, [s * 5.2, 7.6, 0], [2.9, 0.5, 2.9])
    k.add('pyramid', '#3c86a0', CONE_TILES, [s * 5.2, 8.9, 0], [3.4, 2.2, 3.4]); lantern(k, s * 3.7, 4.6, 1.2, 1.5)
  }
  k.add('arch', stone, STONE, [0, 5.4, 0], [4.4, 3.6, 7])
  k.box(wood, PLANKS, [0, 6.6, 1.1], [4.6, 1.1, 0.2])
  for (let i = 0; i < 6; i++) k.box(cream, PLAIN, [(i - 2.5) * 0.62, 6.6, 1.22], [0.09, 0.55, 0.05], [0, 0, i * 1.3])
  k.decay = null
}

export function bridge(k, r, half) {
  k.wall = '#f7de97'
  k.decay = () => 0.22
  k.box(stone, STONE, [0, 5.6, 0], [half * 2, 0.5, 3.4])
  k.add('arch', stone, STONE, [0, 1.9, 0], [half * 0.86, 3.5, 7.4])
  k.box('#f7de97', PLASTER, [0, 7.1, 0], [half * 2, 2.6, 3])
  for (const turn of [0, Math.PI]) k.group(0, 0, 0, turn, () => { for (let i = 0; i < 4; i++) windowAt(k, r, (i - 1.5) * half * 0.46, 7.1, 1.5, '#d8513b', 0.9) })
  k.group(0, 0, 0, Math.PI / 2, () => roofGable(k, r, 3, half * 2, 8.4, '#e0603c'))
  k.decay = null
}

export function signpost(k) { // the way to the cemetery
  doors.push({ id: doors.length, kind: 'cemetery', paint: wood, matrix: k.stack.at(-1).clone() })
  k.box(darkWood, PLANKS, [0, 1.3, 0], [0.18, 3, 0.18]); k.add('pyramid', darkWood, PLAIN, [0, 2.9, 0], [0.34, 0.24, 0.34])
  k.box('#cdb98e', PLANKS, [-0.45, 2.05, 0], [1.75, 0.5, 0.12]); k.add('gable', '#cdb98e', PLAIN, [-1.3, 2.05, 0], [0.5, 0.36, 0.12], [0, 0, Math.PI / 2])
  lantern(k, 0.32, 2.4, 0, 0.7)
  for (let i = 0; i < 6; i++) k.add('blob', lumps[i % 4], PLAIN, [Math.cos(i) * 0.4, 0.05, Math.sin(i) * 0.4], [0.24, 0.2, 0.22])
}

export function tram(k, r) {
  const green = '#2e8b83', cream2 = '#e9d8ae', gold = '#c98f2c'
  doors.push({ id: doors.length, kind: 'tram', paint: green, frame: k.stack.at(-1).clone(), matrix: k.stack.at(-1).clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-1.15, 0, 0)) })
  k.box('#5f5344', PLANKS, [0, 0.8, 0], [2.3, 0.14, 7.4])
  k.decay = () => 0.2
  for (const s of [-1, 1]) {
    const pieces = s < 0 ? [[-2.15, 3.1], [2.15, 3.1]] : [[0, 7.4]] // the doorway is on the street side
    for (const [z, long] of pieces) { k.box(green, PLANKS, [s * 1.12, 1.27, z], [0.1, 0.9, long]); k.box(gold, PLAIN, [s * 1.14, 1.76, z], [0.14, 0.1, long]) }
    k.box(cream2, PLAIN, [s * 1.12, 3.02, 0], [0.1, 0.26, 7.4])
    for (let i = 0; i <= 5; i++) k.box(cream2, PLAIN, [s * 1.12, 2.35, (i / 5 - 0.5) * 7.28], [0.11, 1.2, 0.13])
    k.box(green, PLANKS, [0, 1.27, s * 3.65], [2.24, 0.9, 0.1]); k.box(gold, PLAIN, [0, 1.76, s * 3.67], [2.3, 0.1, 0.14]); k.box(cream2, PLAIN, [0, 3.02, s * 3.65], [2.24, 0.26, 0.1])
    k.add('ball', '#cdbf95', PLAIN, [0, 1.3, s * 3.74], [0.24, 0.24, 0.12])
    for (const z of [-2.3, -1.3, 1.3, 2.3]) k.add('tube', iron, PLAIN, [s * 0.95, 0.35, z], [0.42, 0.2, 0.42], [0, 0, Math.PI / 2])
  }
  k.decay = () => 0.27
  k.box(cream2, PLANKS, [0, 3.2, 0], [2.4, 0.1, 7.6]); k.box(green, PLANKS, [0, 3.38, 0], [2.5, 0.24, 7.7])
  k.decay = null
  for (const x of [-1, 0, 1]) k.box(darkWood, PLAIN, [x, 3.1, 0], [0.08, 0.1, 7.3])
  for (let i = 0; i < 7; i++) k.box(darkWood, PLAIN, [0, 3.1, (i / 6 - 0.5) * 7.2], [2.2, 0.08, 0.08])
  // slatted benches, one or two of them down
  for (const [s, z] of [[1, -2.6], [1, -1.3], [1, 0], [1, 1.3], [1, 2.6], [-1, -2.5], [-1, 2.5], [-1, -1.35], [-1, 1.45]]) k.group(s * 0.72, 0.87, z, 0, () => {
    for (let i = 0; i < 4; i++) if (r() < 0.86) k.box(wood, PLAIN, [-0.24 + i * 0.16, 0.48, 0], [0.13, 0.05, 0.95])
    for (let i = 0; i < 3; i++) if (r() < 0.86) k.box(wood, PLAIN, [0, 0.62 + i * 0.16, 0.48], [0.64, 0.12, 0.05])
    for (const x of [-0.25, 0.25]) k.box(iron, PLAIN, [x, 0.23, 0], [0.05, 0.46, 0.8])
  }, null, r() < 0.25 ? [0.5, 0.2 * s] : [0, (r() - 0.5) * 0.1])
  for (const z of [-2, 0.75, -0.75, 2]) k.add('stick', '#a98a4a', PLAIN, [-0.36, 2, z], [0.03, 2.3, 0.03], [(r() - 0.5) * 0.1, 0, 0])
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) if (r() < 0.75) { const z = (i / 7 - 0.5) * 6; k.box('#6d5138', PLAIN, [s * 0.42, 2.95, z], [0.05, 0.3, 0.02], [0, 0, (r() - 0.5) * 0.5]); k.add('ring', '#8d7a58', PLAIN, [s * 0.42, 2.74, z], [0.08, 0.08, 0.1], [0, Math.PI / 2, 0]) }
  // the driver's end, and the route board above it
  k.box(iron, PLAIN, [0.1, 1.35, -3.35], [0.5, 1, 0.35]); k.add('tube', gold, PLAIN, [0.1, 1.9, -3.3], [0.2, 0.06, 0.2]); k.box(gold, PLAIN, [0.22, 1.97, -3.24], [0.34, 0.05, 0.06], [0, 0.6, 0]); k.add('stick', wood, PLAIN, [0.36, 2.04, -3.15], [0.035, 0.16, 0.035])
  k.box(darkWood, PLANKS, [0, 2.86, -3.55], [1.5, 0.42, 0.06], [0, 0, 0.05]); for (let i = 0; i < 4; i++) k.box(cream, PLAIN, [-0.5 + i * 0.33, 2.9 + i * 0.015, -3.5], [0.24, 0.05, 0.02], [0, 0, 0.05]); k.box('#d9d4c4', PLAIN, [0.1, 2.77, -3.5], [0.44, 0.03, 0.02], [0, 0, -0.04])
  // somebody's umbrella
  k.add('stick', '#33393c', PLAIN, [0.62, 1.5, 0.05], [0.025, 0.95, 0.025], [1.45, 0, 0]); k.add('cone', '#6d3b3b', PLAIN, [0.62, 1.47, -0.2], [0.075, 0.6, 0.075], [1.45 + Math.PI, 0, 0]); k.add('ring', wood, PLAIN, [0.62, 1.54, 0.55], [0.07, 0.07, 0.12], [0, Math.PI / 2, 0])
  for (const [x, z, a] of [[0.4, -1.9, 1], [-0.5, 1.8, 1.2], [0.1, 0.3, 0.8], [0.7, 3.1, 0.8]]) k.add('blob', sand, SAND, [x, 0.84, z], [0.75 * a, 0.2 * a, 1 * a])
}

export function fountain(k) {
  k.add('tube', stone, STONE, [0, 0.1, 0], [3.1, 1.2, 3.1]); k.add('tube', sand, SAND, [0, 0.68, 0], [2.7, 0.1, 2.7])
  k.add('taper', cream, STONE, [0, 1.5, 0], [0.6, 2, 0.6]); k.add('taper', cream, PLAIN, [0, 2.6, 0], [1.5, 0.5, 1.5], [Math.PI, 0, 0])
  // a stone fish, standing on its nose
  const pale = '#dfe9e2'
  k.add('ball', pale, PLAIN, [0, 3.7, 0], [0.42, 1.05, 0.7]); k.add('cone', pale, PLAIN, [0, 4.85, 0], [0.2, 0.9, 0.42], [Math.PI, 0, 0])
  for (const s of [-1, 1]) {
    k.add('ball', pale, PLAIN, [0, 5.25, s * 0.42], [0.12, 0.62, 0.3], [s * 0.6, 0, 0])
    k.add('ball', pale, PLAIN, [s * 0.5, 3.6, 0], [0.32, 0.12, 0.28], [0, 0, s * 0.6]); k.add('ball', '#2c2f4a', PLAIN, [s * 0.35, 3.1, 0.15], [0.09, 0.11, 0.11])
  }
  k.add('ball', pale, PLAIN, [0, 3.8, -0.66], [0.1, 0.55, 0.4])
}

export function coralGarden(k, r) { // a stone planter whose tree rotted away long ago
  k.add('tube', stone, STONE, [0, 0.1, 0], [2.3, 1, 2.3]); k.add('tube', sand, SAND, [0, 0.58, 0], [2, 0.1, 2])
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * 3.1, on = d < 1.9, x = Math.cos(a) * d, z = Math.sin(a) * d, s = (on ? 0.85 - d * 0.2 : 0.45) * (0.7 + r() * 0.5)
    if (d > 1.9 && d < 2.35) continue
    k.add(growths[Math.floor(a * 0.95) % 5], coralHues[Math.floor(a * 1.2) % coralHues.length], CORAL, [x, on ? 0.6 : k.floor(x, z), z], [s, s, s], [0, r() * 6, 0])
  }
}

export function bellTower(k, r) {
  k.wall = cream
  k.decay = () => 0.22
  k.box(stone, STONE, [0, 0.7, 0], [6, 6.2, 6]); doorAt(k, r, 0, 3, '#24808a', 'bell'); k.box('#fbeed2', PLASTER, [0, 9, 0], [5, 14, 5])
  for (const t of [0, 1, 2, 3]) k.group(0, 0, 0, t * Math.PI / 2, () => {
    for (const y of [5, 8.4]) windowAt(k, r, 0, y, 2.5, '#24808a', 1.1)
    k.add('tube', darkWood, PLAIN, [0, 13, 2.5], [1.55, 0.2, 1.55], [Math.PI / 2, 0, 0]); k.add('tube', '#fff6e2', PLAIN, [0, 13, 2.56], [1.35, 0.2, 1.35], [Math.PI / 2, 0, 0])
    k.box(iron, PLAIN, [0.25, 13.2, 2.7], [0.8, 0.12, 0.05], [0, 0, 0.6]); k.box(iron, PLAIN, [-0.1, 13.45, 2.7], [0.1, 1, 0.05], [0, 0, 0.2])
    for (const s of [-1, 1]) k.box(cream, STONE, [s * 2.2, 18.2, 2.2], [0.7, 3.6, 0.7])
    k.add('arch', cream, PLAIN, [0, 18.6, 2.2], [1.9, 1.5, 1.6])
  })
  k.box(cream, STONE, [0, 16.2, 0], [5.6, 0.5, 5.6]); k.box(cream, STONE, [0, 20.2, 0], [5.8, 0.6, 5.8])
  k.box(iron, PLAIN, [0, 19.4, 0], [0.2, 1.3, 0.2]); k.add('taper', '#d9a236', PLAIN, [0, 18.1, 0], [1.1, 1.7, 1.1]); k.add('ball', '#a87420', PLAIN, [0, 17.2, 0], [0.26, 0.26, 0.26])
  k.add('pyramid', '#3c86a0', CONE_TILES, [0, 23, 0], [6.8, 5.2, 6.8]); k.add('ball', '#ffd35c', PLAIN, [0, 25.8, 0], [0.32, 0.32, 0.32])
  k.decay = null
}

export function lightTower(k) {
  k.add('taper', stone, STONE, [0, -1, 0], [6, 8, 6])
  for (let i = 0; i < 6; i++) { const s = 3.1 - i * 0.24; k.add('tube', i % 2 ? '#e2553c' : '#fff6e2', PLASTER, [0, 4.5 + i * 3, 0], [s, 3, s]); k.add('tube', i % 2 ? '#c94532' : '#e8dcc4', PLAIN, [0, 3.1 + i * 3, 0], [s + 0.12, 0.2, s + 0.12]) }
  for (let i = 0; i < 4; i++) k.group(0, 0, 0, i * 0.8 - 0.8, () => k.box(warm, GLASS, [0, 7 + i * 3, 2.75 - i * 0.24], [0.7, 1.1, 0.3]))
  k.add('tube', iron, PLAIN, [0, 21.3, 0], [2.8, 0.3, 2.8])
  for (let i = 0; i < 14; i++) k.box(iron, PLAIN, [Math.cos(i * 0.449) * 2.65, 21.9, Math.sin(i * 0.449) * 2.65], [0.07, 1.1, 0.07])
  k.add('ring', iron, PLAIN, [0, 22.4, 0], [2.65, 2.65, 0.6], [Math.PI / 2, 0, 0])
  k.add('tube', '#ffe08a', PLAIN, [0, 22.8, 0], [1.4, 2.7, 1.4])
  for (let i = 0; i < 8; i++) k.box(iron, PLAIN, [Math.cos(i * 0.785) * 1.45, 22.8, Math.sin(i * 0.785) * 1.45], [0.1, 2.7, 0.1])
  k.add('cone', '#e2553c', CONE_TILES, [0, 25.1, 0], [2.2, 2, 2.2]); k.add('ball', '#ffd35c', PLAIN, [0, 26.3, 0], [0.3, 0.3, 0.3])
}

export function windmill(k, r) {
  k.decay = () => 0.25; k.add('taper', '#fff6e2', STONE, [0, 4, 0], [3, 10, 3]); k.add('cone', '#d8513b', CONE_TILES, [0, 10.4, 0], [2.7, 3, 2.7]); doorAt(k, r, 0, 2.9, '#4a68b8', 'workshop'); k.decay = null
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; k.box(darkWood, PLAIN, [Math.sin(a) * -2.8, 9 + Math.cos(a) * 2.8, 3], [0.16, 5.8, 0.12], [0, 0, a]); k.box('#fff0d0', STRIPES, [Math.sin(a) * -3.2 + Math.cos(a) * 0.5, 9 + Math.cos(a) * 3.2 + Math.sin(a) * 0.5, 3], [0.95, 4.4, 0.06], [0, 0, a]) }
  k.add('ball', '#ffd35c', PLAIN, [0, 9, 3.05], [0.36, 0.36, 0.3]); k.decay = null
}

export function wreck(k) { // a fishing boat that came to rest in the square
  k.decay = () => 0.22
  k.add('hull', '#d8513b', PLANKS, [0, 2, 0], [1.75, 2, 4.8]); k.add('hull', cream, PLAIN, [0, 2.12, 0], [1.72, 0.55, 4.75])
  k.add('ball', '#c08a55', PLANKS, [0, 2.05, 0], [1.6, 0.12, 4.2])
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t = (i - 4) / 4.4; k.box(cream, PLAIN, [s * 1.72 * Math.sqrt(1 - t * t) * (1 - 0.25 * t * t), 2.2 + t * t * 0.62, t * 4.75], [0.16, 0.3, 1.2], [-t * 0.26, -s * t * 0.75, 0]) }
  k.box('#fff0d0', PLANKS, [0, 3, -1.5], [1.6, 2, 2]); k.box('#3c86a0', PLAIN, [0, 4.1, -1.5], [2, 0.2, 2.5])
  for (const s of [-1, 1]) k.group(0, 0, -1.5, s * Math.PI / 2, () => k.box(warm, GLASS, [0, 3.2, 0.78], [1, 0.8, 0.1]))
  k.decay = null
  k.box(wood, PLAIN, [0, 4.4, 1.4], [0.16, 5.4, 0.16]); k.box(wood, PLAIN, [0, 5.4, 2.4], [0.1, 0.1, 2.6], [-0.5, 0, 0])
  k.decay = null
}

export function cafe(k, r) {
  for (const [x, z] of [[0, 0], [1.9, 1.5], [-1.5, 2]]) {
    k.add('tube', cream, PLAIN, [x, 0.95, z], [0.62, 0.08, 0.62]); k.box(iron, PLAIN, [x, 0.45, z], [0.08, 0.95, 0.08])
    for (const a of [0.6, 3.5]) { const cx = x + Math.cos(a) * 1, cz = z + Math.sin(a); k.add('tube', '#24808a', PLAIN, [cx, 0.55, cz], [0.3, 0.07, 0.3]); k.box('#24808a', PLAIN, [cx, 0.27, cz], [0.07, 0.55, 0.07]); k.box('#24808a', PLAIN, [cx + Math.cos(a) * 0.28, 0.95, cz + Math.sin(a) * 0.28], [0.08, 0.7, 0.45], [0, -a, 0]) }
  }
  k.box(darkWood, PLAIN, [1.9, 1.6, 1.5], [0.08, 2.6, 0.08]); k.decay = () => 0.22; k.add('cone', '#e6a830', STRIPES, [1.9, 3, 1.5], [1.7, 0.7, 1.7]); k.decay = null
}
