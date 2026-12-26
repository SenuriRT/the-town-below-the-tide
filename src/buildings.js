import * as THREE from 'three'
import { CLOTH, CONE_TILES, GLASS, PLAIN, PLANKS, PLASTER, STONE, STRIPES, TILES } from './kit.js'

const walls = ['#fbeed2', '#f5cfa8', '#efb596', '#d3e6da', '#f7de97', '#e3ebf0', '#ee9f86', '#f6e3dc']
const roofs = ['#e0603c', '#cf4a38', '#3c86a0', '#ea9148', '#5870b0', '#d9573f']
const paints = ['#24808a', '#d8513b', '#e6a830', '#4a68b8', '#559c58', '#a5507c']
const petals = ['#ff7d6e', '#ffd35c', '#ff9fc0', '#fff4e0']
const wood = '#a8703f', darkWood = '#74492e', cream = '#fff6e2', stone = '#bcb0a2', iron = '#3d4c5c'
const warm = '#ffcf6b', cold = '#3b83a0'

const pick = (r, list) => list[Math.floor(r() * list.length)]

export function plant(k, r, x, y, z, s = 1) {
  k.add('taper', pick(r, ['#c8694a', '#dd8a5a', '#5a89a8']), PLAIN, [x, y + 0.2 * s, z], [0.24 * s, 0.4 * s, 0.24 * s], [Math.PI, 0, 0])
  for (let i = 0; i < 3; i++) k.add('blob', pick(r, ['#4fa35d', '#7cbc55', '#2f8a6a']), PLAIN, [x + (r() - 0.5) * 0.3 * s, y + (0.55 + r() * 0.3) * s, z + (r() - 0.5) * 0.3 * s], [0.24 * s, 0.3 * s, 0.24 * s])
}

export function lantern(k, x, y, z, s = 1) {
  k.add('ball', '#ffb648', PLAIN, [x, y, z], [0.24 * s, 0.3 * s, 0.24 * s])
  k.add('tube', darkWood, PLAIN, [x, y + 0.3 * s, z], [0.13 * s, 0.09 * s, 0.13 * s])
  k.add('tube', darkWood, PLAIN, [x, y - 0.3 * s, z], [0.13 * s, 0.09 * s, 0.13 * s])
}

function windowAt(k, r, x, y, z, trim, s = 1) {
  k.box(cream, PLAIN, [x, y, z], [1.02 * s, 1.36 * s, 0.14])
  k.box(r() < 0.2 ? warm : cold, GLASS, [x, y, z + 0.02], [0.8 * s, 1.14 * s, 0.16])
  k.box(cream, PLAIN, [x, y - 0.74 * s, z + 0.12], [1.2 * s, 0.1, 0.36])
  if (r() < 0.7) for (const side of [-1, 1]) {
    k.box(trim, PLANKS, [x + side * 0.76 * s, y, z + 0.1], [0.46 * s, 1.3 * s, 0.07], [0, side * -(0.1 + r() * 0.5), r() < 0.1 ? 0.14 : 0])
  }
  if (r() < 0.45) {
    k.box(wood, PLANKS, [x, y - 0.6 * s, z + 0.3], [1.05 * s, 0.24, 0.3])
    for (let i = 0; i < 5; i++) k.add('blob', i % 2 ? pick(r, petals) : '#4fa35d', PLAIN, [x + (i - 2) * 0.22 * s, y - 0.42 * s + r() * 0.1, z + 0.34], [0.15, 0.16, 0.14])
  }
}

/** Every door that opens. Filled while the town is being built; the leaves are drawn in Interiors.jsx. */
export const doors = []

function doorAt(k, r, x, z, paint, kind) {
  doors.push({ id: doors.length, kind, paint, matrix: k.stack.at(-1).clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, z)) })
  k.box(cream, STONE, [x, 1.42, z], [1.5, 2.3, 0.2])
  k.add('arch', cream, PLAIN, [x, 2.45, z + 0.03], [0.68, 0.62, 0.7])
  k.add('tube', '#10191a', PLAIN, [x, 2.42, z + 0.01], [0.6, 0.2, 0.55], [Math.PI / 2, 0, 0]) // the dark behind the door
  k.box('#10191a', PLAIN, [x, 1.38, z + 0.03], [1.14, 2.1, 0.16])
  k.box(stone, STONE, [x, 0.12, z + 0.5], [1.8, 0.5, 0.9])
  k.box(iron, PLAIN, [x - 1, 2.6, z + 0.25], [0.06, 0.06, 0.5])
  lantern(k, x - 1, 2.2, z + 0.5, 0.75)
  if (r() < 0.6) plant(k, r, x + 1.05, 0.1, z + 0.45, 0.9 + r() * 0.5)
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
  for (let i = 0; i < 9; i++) k.add('blob', pick(r, ['#ff8a4a', '#ffd35c', '#e4503f', '#8cc152']), PLAIN, [w * 0.22 + (r() - 0.5) * w * 0.38, 1.1 + r() * 0.12, z + 0.45 + r() * 0.4], [0.14, 0.14, 0.14])
}

function roofGable(k, r, w, d, y, color) {
  const rise = w * (0.4 + r() * 0.14), a = Math.atan(rise / (w / 2)), half = w / 2 + 0.5
  k.add('gable', k.wall, PLASTER, [0, y, 0], [w, rise, d])
  for (const s of [-1, 1]) k.box(color, TILES, [s * half / 2, y + rise - (half / 2) * Math.tan(a) + 0.1, 0], [half / Math.cos(a), 0.2, d + 1], [0, 0, -s * a])
  k.box(color, PLAIN, [0, y + rise + 0.2, 0], [0.32, 0.24, d + 1.1])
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
  k.box(stone, STONE, [0, -2.6, 0], [w + 0.3, 6.3, d + 0.3])
  let W = w, D = d
  for (let f = 0; f < floors; f++) {
    const y = base + f * fh
    if (f && r() < 0.5) { W += 0.3; D += 0.3 } // upper floors lean out over the street
    k.box(wall, PLASTER, [0, y + fh / 2, 0], [W, fh, D])
    k.box(f ? darkWood : stone, f ? PLANKS : STONE, [0, y + 0.06, 0], [W + 0.14, 0.2, D + 0.14])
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
        k.box(wood, PLANKS, [0, y + 0.12, out + 0.6], [width * 0.8, 0.14, 1.2])
        k.box(trim, PLAIN, [0, y + 1, out + 1.15], [width * 0.8, 0.08, 0.08])
        for (let i = 0; i <= 7; i++) k.box(trim, PLAIN, [(i / 7 - 0.5) * width * 0.78, y + 0.55, out + 1.15], [0.05, 0.9, 0.05])
        plant(k, r, width * 0.3, y + 0.2, out + 0.85)
      }
    })
  }
  const top = base + floors * fh, style = r()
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
    washing(k, r, [-W * 0.1, top + 1.9, D * 0.2], [W * 0.45, top + 1.9, -D * 0.3])
  }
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
  k.box(c, STRIPES, [0, 2.75, 0], [1.9, 0.09, 2.8], [0, 0, 0.18])
  for (let i = 0; i < 16; i++) k.add('blob', pick(r, ['#ff8a4a', '#ffd35c', '#e4503f', '#8cc152', '#b887d8']), PLAIN, [(r() - 0.5) * 0.9, 1.2 + r() * 0.12, (r() - 0.5) * 2.1], [0.15, 0.15, 0.15])
}

export function gate(k) {
  for (const s of [-1, 1]) {
    k.box(stone, STONE, [s * 5.2, 3, 0], [2.4, 9, 2.4]); k.box(cream, STONE, [s * 5.2, 7.6, 0], [2.9, 0.5, 2.9])
    k.add('pyramid', '#3c86a0', CONE_TILES, [s * 5.2, 8.9, 0], [3.4, 2.2, 3.4]); lantern(k, s * 3.7, 4.6, 1.2, 1.5)
  }
  k.add('arch', stone, STONE, [0, 5.4, 0], [4.4, 3.6, 7])
  k.box(wood, PLANKS, [0, 6.6, 1.1], [4.6, 1.1, 0.2])
  for (let i = 0; i < 6; i++) k.box(cream, PLAIN, [(i - 2.5) * 0.62, 6.6, 1.22], [0.09, 0.55, 0.05], [0, 0, i * 1.3])
}

export function bridge(k, r, half) {
  k.wall = '#f7de97'
  k.box(stone, STONE, [0, 5.6, 0], [half * 2, 0.5, 3.4])
  k.add('arch', stone, STONE, [0, 1.9, 0], [half * 0.86, 3.5, 7.4])
  k.box('#f7de97', PLASTER, [0, 7.1, 0], [half * 2, 2.6, 3])
  for (const turn of [0, Math.PI]) k.group(0, 0, 0, turn, () => { for (let i = 0; i < 4; i++) windowAt(k, r, (i - 1.5) * half * 0.46, 7.1, 1.5, '#d8513b', 0.9) })
  k.group(0, 0, 0, Math.PI / 2, () => roofGable(k, r, 3, half * 2, 8.4, '#e0603c'))
}

export function tram(k) {
  k.box('#2e8b83', PLAIN, [0, 1.15, 0], [2.3, 1.2, 7.4]); k.box('#fff0c9', PLAIN, [0, 2.4, 0], [2.24, 1.5, 7.2])
  k.box('#e6a830', PLAIN, [0, 1.78, 0], [2.4, 0.14, 7.5]); k.box('#2e8b83', PLAIN, [0, 3.3, 0], [2.5, 0.35, 7.7]); k.box('#26746f', PLAIN, [0, 3.6, 0], [1.4, 0.35, 5.4])
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) k.group(0, 0, 0, s * Math.PI / 2, () => k.box(i === 2 ? warm : cold, GLASS, [(i - 2) * 1.38, 2.42, 1.1], [1.12, 1.05, 0.1]))
    k.box(cold, GLASS, [0, 2.45, s * 3.6], [1.7, 1.1, 0.1]); k.add('ball', '#ffe39a', PLAIN, [0, 1.3, s * 3.72], [0.24, 0.24, 0.12])
    for (const z of [-2.3, -1.3, 1.3, 2.3]) k.add('tube', iron, PLAIN, [s * 0.95, 0.35, z], [0.42, 0.2, 0.42], [0, 0, Math.PI / 2])
  }
}

export function fountain(k) {
  k.add('tube', stone, STONE, [0, 0.1, 0], [3.1, 1.2, 3.1]); k.add('tube', '#5fc3c4', PLAIN, [0, 0.68, 0], [2.7, 0.1, 2.7])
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

export function oldTree(k, r) {
  let p = [0, 0, 0]
  for (let i = 0; i < 6; i++) { k.add('taper', '#8c6248', PLAIN, [p[0], i * 1.1 + 0.5, p[2]], [1.15 - i * 0.12, 1.5, 1.15 - i * 0.12], [0, i, (i % 2 ? 1 : -1) * 0.12]); p = [Math.sin(i * 1.3) * 0.35, 0, Math.cos(i * 1.7) * 0.3] }
  for (let i = 0; i < 6; i++) { const a = i * 1.05; k.box('#8c6248', PLAIN, [Math.cos(a) * 1.5, 6.2, Math.sin(a) * 1.5], [3.4, 0.36, 0.36], [0, -a, 0.55]); k.add('taper', '#8c6248', PLAIN, [Math.cos(a) * 1.2, 0.1, Math.sin(a) * 1.2], [0.35, 1.8, 0.35], [Math.sin(a) * 1, 0, -Math.cos(a) * -1]) }
  for (let i = 0; i < 34; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 4.2, s = 1 + r() * 0.8; k.add('blob', pick(r, ['#3f9d5d', '#63b356', '#2c8468', '#8cc152']), PLAIN, [Math.cos(a) * d, 8.3 + (1 - d / 4.6) * 2.6 * r() - d * 0.25, Math.sin(a) * d], [s, s * 0.72, s]) }
  for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 2.4 + (i % 3) * 0.7, y = 5 - (i % 4) * 0.55; k.box('#6b5648', PLAIN, [Math.cos(a) * d, y + 1.1, Math.sin(a) * d], [0.03, 2, 0.03]); lantern(k, Math.cos(a) * d, y, Math.sin(a) * d, 1.2) }
}

export function bellTower(k, r) {
  k.wall = cream
  k.box(stone, STONE, [0, 0.7, 0], [6, 6.2, 6]); doorAt(k, r, 0, 3, '#24808a', 'bell'); k.box('#fbeed2', PLASTER, [0, 9, 0], [5, 14, 5])
  for (const t of [0, 1, 2, 3]) k.group(0, 0, 0, t * Math.PI / 2, () => {
    for (const y of [5, 8.4]) windowAt(k, r, 0, y, 2.5, '#24808a', 1.1)
    k.add('tube', darkWood, PLAIN, [0, 13, 2.5], [1.55, 0.2, 1.55], [Math.PI / 2, 0, 0]); k.add('tube', '#fff6e2', PLAIN, [0, 13, 2.56], [1.35, 0.2, 1.35], [Math.PI / 2, 0, 0])
    k.box(iron, PLAIN, [0.25, 13.2, 2.7], [0.8, 0.12, 0.05], [0, 0, 0.6]); k.box(iron, PLAIN, [-0.1, 13.45, 2.7], [0.1, 1, 0.05], [0, 0, 0.2])
    for (const s of [-1, 1]) k.box(cream, STONE, [s * 2.2, 18.2, 2.2], [0.7, 3.6, 0.7])
    k.add('arch', cream, PLAIN, [0, 18.6, 2.2], [1.9, 1.5, 1.6])
  })
  k.box(cream, STONE, [0, 16.2, 0], [5.6, 0.5, 5.6]); k.box(cream, STONE, [0, 20.2, 0], [5.8, 0.6, 5.8])
  k.add('taper', '#d9a236', PLAIN, [0, 18.1, 0], [1.1, 1.7, 1.1]); k.add('ball', '#a87420', PLAIN, [0, 17.2, 0], [0.26, 0.26, 0.26])
  k.add('pyramid', '#3c86a0', CONE_TILES, [0, 23, 0], [6.8, 5.2, 6.8]); k.add('ball', '#ffd35c', PLAIN, [0, 25.8, 0], [0.32, 0.32, 0.32])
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
  k.add('taper', '#fff6e2', STONE, [0, 4, 0], [3, 10, 3]); k.add('cone', '#d8513b', CONE_TILES, [0, 10.4, 0], [2.7, 3, 2.7]); doorAt(k, r, 0, 2.9, '#4a68b8', 'workshop')
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; k.box(darkWood, PLAIN, [Math.sin(a) * -2.8, 9 + Math.cos(a) * 2.8, 3], [0.16, 5.8, 0.12], [0, 0, a]); k.box('#fff0d0', STRIPES, [Math.sin(a) * -3.2 + Math.cos(a) * 0.5, 9 + Math.cos(a) * 3.2 + Math.sin(a) * 0.5, 3], [0.95, 4.4, 0.06], [0, 0, a]) }
  k.add('ball', '#ffd35c', PLAIN, [0, 9, 3.05], [0.36, 0.36, 0.3])
}

export function wreck(k) { // a fishing boat that came to rest in the square
  k.add('hull', '#d8513b', PLANKS, [0, 2, 0], [1.75, 2, 4.8]); k.add('hull', cream, PLAIN, [0, 2.12, 0], [1.72, 0.55, 4.75])
  k.add('ball', '#c08a55', PLANKS, [0, 2.05, 0], [1.6, 0.12, 4.2])
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t = (i - 4) / 4.4; k.box(cream, PLAIN, [s * 1.72 * Math.sqrt(1 - t * t) * (1 - 0.25 * t * t), 2.2 + t * t * 0.62, t * 4.75], [0.16, 0.3, 1.2], [-t * 0.26, -s * t * 0.75, 0]) }
  k.box('#fff0d0', PLANKS, [0, 3, -1.5], [1.6, 2, 2]); k.box('#3c86a0', PLAIN, [0, 4.1, -1.5], [2, 0.2, 2.5])
  for (const s of [-1, 1]) k.group(0, 0, -1.5, s * Math.PI / 2, () => k.box(warm, GLASS, [0, 3.2, 0.78], [1, 0.8, 0.1]))
  k.box(wood, PLAIN, [0, 4.4, 1.4], [0.16, 5.4, 0.16]); k.box(wood, PLAIN, [0, 5.4, 2.4], [0.1, 0.1, 2.6], [-0.5, 0, 0])
}

export function cafe(k, r) {
  for (const [x, z] of [[0, 0], [1.9, 1.5], [-1.5, 2]]) {
    k.add('tube', cream, PLAIN, [x, 0.95, z], [0.62, 0.08, 0.62]); k.box(iron, PLAIN, [x, 0.45, z], [0.08, 0.95, 0.08])
    for (const a of [0.6, 3.5]) { const cx = x + Math.cos(a) * 1, cz = z + Math.sin(a); k.add('tube', '#24808a', PLAIN, [cx, 0.55, cz], [0.3, 0.07, 0.3]); k.box('#24808a', PLAIN, [cx, 0.27, cz], [0.07, 0.55, 0.07]); k.box('#24808a', PLAIN, [cx + Math.cos(a) * 0.28, 0.95, cz + Math.sin(a) * 0.28], [0.08, 0.7, 0.45], [0, -a, 0]) }
  }
  k.box(darkWood, PLAIN, [1.9, 1.6, 1.5], [0.08, 2.6, 0.08]); k.add('cone', '#e6a830', STRIPES, [1.9, 3, 1.5], [1.7, 0.7, 1.7])
}
