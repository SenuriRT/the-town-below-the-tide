import * as THREE from 'three'
import { coralHues } from './coralShapes.js'
import { CLOTH, CORAL, GLASS, Kit, PLAIN, PLANKS, PLASTER, SAND, STONE } from './kit.js'
import { random } from './world.js'

export const ROOM = { w: 7, d: 6.4, h: 3.2 }

const wood = '#9a6b42', dark = '#5f412b', pale = '#e9dcc0', iron = '#434a4c', brass = '#c79a45', silt = '#8a7a55', weed = '#5d7a45'
const pick = (r, list) => list[Math.floor(r() * list.length)]
const faded = ['#b8604a', '#4d7f86', '#c59a4d', '#6a7f9c', '#7d8f5c', '#94647e']

// ---- furniture, each facing +z with its back at z = 0 ----
function table(k, x, z, w, d, h = 0.8, turn = 0) {
  k.group(x, -0.03, z, turn, () => {
    k.box(wood, PLANKS, [0, h, 0], [w, 0.09, d])
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(dark, PLAIN, [a * (w / 2 - 0.1), h / 2, b * (d / 2 - 0.1)], [0.09, h, 0.09])
  })
}
function chair(k, x, z, turn, fallen) {
  k.group(x, 0, z, turn, () => {
    const parts = [[[0, 0.48, 0], [0.5, 0.07, 0.5]], [[0, 0.85, -0.23], [0.5, 0.5, 0.06]]]
    for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) if (!fallen || a + b < 0.3) parts.push([[a, 0.24, b], [0.06, 0.48, 0.06]])
    for (const [[px, py, pz], s] of parts) {
      if (fallen) k.box(wood, PLANKS, [px, pz + 0.27, 0.5 - py], s, [Math.PI / 2, 0, 0])
      else k.box(wood, PLANKS, [px, py, pz], s)
    }
  })
}
function books(k, r, x, y, z, w) {
  for (let at = 0; at < w;) {
    const t = 0.05 + r() * 0.06, h = 0.22 + r() * 0.13
    if (r() < 0.68) k.box(pick(r, faded), PLAIN, [x - w / 2 + at, y + h / 2, z], [t * 0.9, h, 0.2], [0, 0, r() < 0.15 ? 0.3 : 0])
    at += t
  }
}
function shelf(k, r, x, z, turn, w, fill) {
  k.group(x, 0, z, turn, () => {
    for (const s of [-1, 1]) k.box(dark, PLANKS, [s * w / 2, 1.15, 0.18], [0.08, 2.3, 0.36])
    for (let i = 0; i < 5; i++) {
      const y = 0.1 + i * 0.54, slump = (r() - 0.5) * 0.1
      if (i > 0 && i < 4 && r() < 0.18) { k.box(wood, PLANKS, [w * 0.2, y - 0.2, 0.25], [w * 0.75, 0.06, 0.34], [0, 0, 0.42]); continue } // given way
      k.box(wood, PLANKS, [0, y, 0.18], [w, 0.06, 0.36], [0, 0, slump])
      if (i === 4) continue
      if (fill === 'books') books(k, r, 0, y + 0.04, 0.2, w * 0.86)
      else for (let j = 0; j < w * 3.2; j++) {
        const px = (j + 0.5) / (w * 3.2) * w * 0.9 - w * 0.45
        if (r() < 0.55) k.add('tube', pick(r, ['#8fa79a', '#b89a62', '#a5684e', '#6f8f96', pale]), PLAIN, [px, y + 0.17, 0.2], [0.09, 0.2 + r() * 0.12, 0.09])
      }
    }
  }, null, [0, (r() - 0.5) * 0.12])
}
function bed(k, r, x, z, turn, s = 1) {
  k.group(x, 0, z, turn, () => {
    k.box(dark, PLANKS, [0, 0.35 * s, 1.05 * s], [1.5 * s, 0.4 * s, 2.1 * s])
    k.box(dark, PLANKS, [0, 0.8 * s, 0.04], [1.6 * s, 1.3 * s, 0.1]); k.box(dark, PLANKS, [0, 0.5 * s, 2.12 * s], [1.6 * s, 0.75 * s, 0.1])
    k.box(pale, PLAIN, [0, 0.62 * s, 1.05 * s], [1.4 * s, 0.2 * s, 2 * s])
    k.add('ball', pale, PLAIN, [0.1, 0.8 * s, 0.38 * s], [0.5 * s, 0.13 * s, 0.24 * s])
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.box(pick(r, faded), PLAIN, [(i - 1.5) * 0.37 * s, (0.75 + r() * 0.03) * s, (0.9 + j * 0.34) * s], [0.36 * s, 0.05, 0.33 * s])
    k.box(faded[1], CLOTH, [-0.78 * s, 0.5 * s, 1.5 * s], [0.03, 0.55 * s, 1.1 * s])
  }, null, [0.05 + r() * 0.05, (r() - 0.5) * 0.16])
}
function picture(k, r, x, y, z, turn, w = 0.6, h = 0.75) {
  k.group(x, y, z, turn, () => {
    const tilt = (r() - 0.5) * 0.4
    k.box(brass, PLAIN, [0, 0, 0.03], [w, h, 0.05], [0, 0, tilt]); k.box('#cdbb92', PLAIN, [0, 0, 0.05], [w * 0.8, h * 0.82, 0.05], [0, 0, tilt])
    k.add('blob', '#6d5a48', PLAIN, [-0.08, 0.06, 0.08], [0.09, 0.11, 0.02]); k.add('blob', '#7d6b58', PLAIN, [0.1, 0.02, 0.08], [0.08, 0.1, 0.02]); k.box('#5b5348', PLAIN, [0, -h * 0.2, 0.075], [w * 0.55, h * 0.24, 0.02], [0, 0, tilt])
  })
}
function clock(k, x, y, z, turn) {
  k.group(x, y, z, turn, () => {
    k.box(dark, PLANKS, [0, 0, 0.12], [0.6, 1.2, 0.24]); k.add('pyramid', dark, PLAIN, [0, 0.75, 0.12], [0.75, 0.35, 0.35])
    k.add('tube', pale, PLAIN, [0, 0.25, 0.25], [0.22, 0.04, 0.22], [Math.PI / 2, 0, 0])
    k.box(iron, PLAIN, [0.05, 0.3, 0.29], [0.04, 0.16, 0.02], [0, 0, -0.7]); k.box(iron, PLAIN, [0, 0.16, 0.29], [0.03, 0.2, 0.02])
    k.add('tube', brass, PLAIN, [0.06, -0.38, 0.26], [0.09, 0.03, 0.09], [Math.PI / 2, 0, 0]); k.box(brass, PLAIN, [0.03, -0.2, 0.26], [0.02, 0.3, 0.02], [0, 0, 0.15])
  })
}
function rug(k, r, x, z, w, d, turn) {
  const a = pick(r, faded), b = pick(r, faded)
  k.group(x, 0, z, turn, () => { k.box(a, PLAIN, [0, 0.02, 0], [w, 0.03, d]); k.box(pale, PLAIN, [0, 0.03, 0], [w * 0.82, 0.03, d * 0.78]); k.box(b, PLAIN, [0, 0.04, 0], [w * 0.7, 0.03, d * 0.62]) })
}
const cup = (k, x, y, z) => { k.add('taper', pale, PLAIN, [x, y + 0.06, z], [0.07, 0.12, 0.07], [Math.PI, 0, 0]); k.add('ring', pale, PLAIN, [x + 0.08, y + 0.06, z], [0.035, 0.035, 0.05]) }
const plate = (k, x, y, z) => k.add('tube', pale, PLAIN, [x, y + 0.02, z], [0.2, 0.025, 0.2])

// ---- the bare room, and what the sea did to it ----
function shell(k, r, h = ROOM.h) {
  const { w, d } = ROOM, wall = pick(r, ['#cdbf98', '#b9c0a5', '#c9a98a', '#a9b3ae', '#c7b27c'])
  // sand up to the skirting, with some of the old boards still showing
  k.box('#a08c62', SAND, [0, -0.1, 0], [w, 0.2, d])
  for (let i = 0; i < 9; i++) k.box(wood, PLANKS, [(r() - 0.5) * w * 0.8, 0.005 + r() * 0.02, (r() - 0.5) * d * 0.8], [0.2, 0.05, 1 + r() * 1.7], [(r() - 0.5) * 0.05, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12])
  k.decay = () => 0.29
  k.box('#a08a68', PLANKS, [0, h + 0.1, 0], [w, 0.2, d])
  k.decay = () => 0.17
  k.box(wall, PLASTER, [-w / 2 - 0.1, h / 2, 0], [0.2, h, d]); k.box(wall, PLASTER, [w / 2 + 0.1, h / 2, 0], [0.2, h, d])
  k.box(wall, PLASTER, [0, h / 2, -d / 2 - 0.1], [w, h, 0.2]); k.box(wall, PLASTER, [0, h / 2, d / 2 + 0.1], [w, h, 0.2])
  for (const [x, z, a, b] of [[-w / 2, 0, 0.1, d], [w / 2, 0, 0.1, d], [0, -d / 2, w, 0.1]]) { k.box(dark, PLANKS, [x, 0.45, z], [a, 0.9, b]); k.box(wood, PLAIN, [x, 0.92, z], [a + 0.07, 0.07, b + 0.07]) }
  for (let i = -1; i <= 1; i++) k.box(dark, PLANKS, [i * 2.3, h - 0.13, 0], [0.2, 0.26, d])
  k.decay = null
  for (let i = 0; i < 3; i++) k.box(dark, PLANKS, [(r() - 0.5) * 5, h * 0.42, -1.8 + r() * 2.4], [0.17, h * 1.05, 0.14], [0.7 + r() * 0.4, pick(r, [0.6, -0.7, 2.4]), 0.2]) // beams that came down
  for (let i = 0; i < 26; i++) { const s = 0.09 + r() * 0.17; k.box(pick(r, [wall, '#8d5a46', '#8d5a46']), STONE, [w / 2 - 0.3 - r() * r() * 1.6, s * 0.4 + r() * 0.2, d / 2 - 0.3 - r() * r() * 1.8], [s * 1.8, s, s * 1.1], [r(), r() * 3, r()]) }
  // coral has moved in
  for (let i = 0; i < 15; i++) {
    const side = pick(r, [-1, 1]), onWall = i > 9, s = 0.3 + r() * 0.5, name = pick(r, ['staghorn', 'fan', 'table', 'brain', 'tubes']), hue = pick(r, coralHues)
    if (onWall) k.add(name, hue, CORAL, [side * (w / 2 - 0.02), 0.6 + r() * 1.9, (r() - 0.5) * d * 0.8], [s * 0.7, s * 0.7, s * 0.7], [0, 0, side * 1.1])
    else k.add(name, hue, CORAL, [side * (w / 2 - 0.35 - r() * 0.7), 0.03, (r() - 0.6) * d * 0.8], [s, s, s], [0, r() * 6, 0])
  }
  // the window that lets the light in; the view is drawn by Interiors.jsx
  for (const s of [-1, 1]) { k.box(pale, PLAIN, [0.9 + s * 0.78, 1.85, -d / 2 + 0.06], [0.13, 1.56, 0.2]); k.box(pale, PLAIN, [0.9, 1.85 + s * 0.71, -d / 2 + 0.06], [1.7, 0.13, 0.2]) }
  k.box(pale, PLAIN, [0.9, 1.95, -d / 2 + 0.1], [1.44, 0.05, 0.06]); k.box(pale, PLAIN, [0.9, 1.62, -d / 2 + 0.1], [0.05, 0.84, 0.06], [0, 0, 0.03]); k.box(pale, PLAIN, [0.9, 1.05, -d / 2 + 0.15], [1.9, 0.09, 0.4])
  for (const s of [-1, 1]) k.box('#a5674f', CLOTH, [0.9 + s * 1.02, 1.75 - (s > 0 ? 0.12 : 0), -d / 2 + 0.2], [0.42, 1.85, 0.05])
  k.box(dark, PLAIN, [0.9, 2.72, -d / 2 + 0.2], [2.7, 0.06, 0.06], [0, 0, -0.05])
  // the way out
  k.box(pale, STONE, [0, 1.25, d / 2 - 0.02], [1.6, 2.5, 0.1]); k.box('#4d7f86', PLANKS, [0, 1.1, d / 2 - 0.08], [1.2, 2.2, 0.1]); k.add('ball', brass, PLAIN, [0.45, 1.1, d / 2 - 0.17], [0.06, 0.06, 0.06])
  // silt in the corners, weed between the boards, plaster on the floor
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, r() * 2 - 1]]) k.add('ball', silt, PLAIN, [x, -0.05, z], [0.9 + r() * 0.8, 0.22 + r() * 0.25, 0.8 + r() * 0.7])
  for (let i = 0; i < 30; i++) { const s = pick(r, [-1, 1]), side = r() < 0.5, x = side ? s * (w / 2 - 0.2 - r() * 0.4) : (r() - 0.5) * w, z = side ? (r() - 0.5) * d : -d / 2 + 0.2 + r() * 0.4; k.add('cone', pick(r, [weed, '#7a7a42', '#4a6650']), PLAIN, [x, 0.2, z], [0.035, 0.3 + r() * 0.7, 0.035], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5]) }
  for (let i = 0; i < 16; i++) k.box(pick(r, [wall, '#8d5a46']), PLAIN, [(r() - 0.5) * w * 0.9, 0.05, (r() - 0.5) * d * 0.9], [0.1 + r() * 0.16, 0.07, 0.08 + r() * 0.12], [0, r() * 3, 0])
  k.box(dark, PLANKS, [-1.6 + r(), h * 0.93, 0.6], [0.24, 0.05, 1.7], [0.16, 0.3, 0.1]) // a board coming down
}
function hangingLamp(k, x, z, h) {
  k.box(iron, PLAIN, [x, h - 0.35, z], [0.03, 0.7, 0.03]); k.add('cone', '#5f7f78', PLAIN, [x, h - 0.75, z], [0.34, 0.26, 0.34]); k.add('ball', '#d8c58c', PLAIN, [x, h - 0.9, z], [0.1, 0.12, 0.1])
}

const L = -ROOM.w / 2 + 0.06, R = ROOM.w / 2 - 0.06, B = -ROOM.d / 2 + 0.06
const east = Math.PI / 2, west = -Math.PI / 2
const at = (x, y, z, text) => ({ at: new THREE.Vector3(x, y, z), text })

const kinds = {
  kitchen(k, r) {
    k.box(iron, PLAIN, [-2.3, 0.5, B + 0.4], [1.2, 1, 0.8]); k.box('#2a3030', PLAIN, [-2.3, 0.45, B + 0.81], [0.7, 0.45, 0.04]); k.add('tube', iron, PLAIN, [-2.7, 2.1, B + 0.2], [0.13, 2.3, 0.13])
    k.add('taper', '#7e4f3c', PLAIN, [-2.05, 1.16, B + 0.4], [0.24, 0.3, 0.24], [Math.PI, 0, 0]); k.box(wood, PLAIN, [-1.85, 1.45, B + 0.4], [0.03, 0.6, 0.03], [0, 0, -0.5])
    k.box(wood, PLANKS, [0.9, 0.42, B + 0.35], [1.9, 0.85, 0.7]); k.box(pale, PLAIN, [0.9, 0.88, B + 0.35], [2, 0.08, 0.78]); k.box('#7d918c', PLAIN, [0.9, 0.93, B + 0.38], [0.8, 0.03, 0.45]); k.box(brass, PLAIN, [0.9, 1.08, B + 0.12], [0.04, 0.3, 0.04])
    shelf(k, r, L, -0.6, east, 1.7, 'jars'); shelf(k, r, R, -0.9, west, 1.4, 'jars')
    rug(k, r, 0.1, 0.1, 2.9, 2.1, 0.08); table(k, 0, 0, 1.9, 1.1)
    for (const [x, z] of [[-0.6, 0.28], [0.05, -0.28], [0.65, 0.26]]) { plate(k, x, 0.85, z); cup(k, x + 0.25, 0.85, z - 0.12) }
    chair(k, -0.6, 1, Math.PI); chair(k, 0.2, -0.95, 0); chair(k, 1.75, 0.75, 0.9, true)
    for (let i = 0; i < 5; i++) { k.box(iron, PLAIN, [R - 0.06, 2.1, 0.5 + i * 0.32], [0.04, 0.3, 0.04]); k.add('tube', pick(r, ['#8a5a3f', iron]), PLAIN, [R - 0.08, 1.85, 0.5 + i * 0.32], [0.13 + (i % 2) * 0.05, 0.05, 0.13 + (i % 2) * 0.05], [0, 0, Math.PI / 2]) }
    hangingLamp(k, 0, 0, ROOM.h)
    return [at(0.65, 1, 0.26, 'Three places laid. The third cup is chipped and turned so the chip faces away.'), at(-2.05, 1.35, B + 0.4, 'A pan of soup, set hard as slate. The spoon still stands up in it.')]
  },
  bedroom(k, r) {
    bed(k, r, -2.2, B, 0); rug(k, r, -0.3, 0.3, 2, 1.5, -0.2)
    k.box(dark, PLANKS, [R - 0.35, 1.05, -0.9], [0.7, 2.1, 1.5]); k.box(wood, PLANKS, [R - 0.72, 1.05, -1.27], [0.05, 1.9, 0.7]); k.box(wood, PLANKS, [R - 0.95, 1.05, -0.2], [0.55, 1.9, 0.05], [0, 0.35, 0])
    for (let i = 0; i < 3; i++) k.box(faded[i], CLOTH, [R - 0.5, 1.15, -0.95 + i * 0.22], [0.5, 1.1, 0.04])
    k.box(wood, PLANKS, [-1.1, 0.35, B + 0.3], [0.55, 0.7, 0.5]); k.add('taper', brass, PLAIN, [-1.1, 0.78, B + 0.3], [0.1, 0.16, 0.1]); k.add('cone', pale, PLAIN, [-1.1, 1.02, B + 0.3], [0.22, 0.28, 0.22])
    k.box(dark, PLANKS, [L + 0.35, 0.28, 1.6], [0.7, 0.55, 1.2]); k.box(brass, PLAIN, [L + 0.71, 0.35, 1.6], [0.03, 0.16, 0.16])
    for (const s of [0, 0.26]) k.box('#6b4d38', PLAIN, [-1.2 + s, 0.09, -0.35 + s * 0.3], [0.13, 0.13, 0.32], [0, 0.1 - s, 0])
    picture(k, r, L, 1.85, 0.1, east); picture(k, r, L, 1.7, 1.6, east, 0.8, 0.6); clock(k, R, 1.9, 1.6, west); hangingLamp(k, 0.4, 0.6, ROOM.h)
    return [at(-1.07, 0.25, -0.3, 'Slippers, side by side, pointing at the door.'), at(L + 0.1, 1.85, 0.1, 'Two faces in a photograph. The water has kept the smiles and taken the rest.')]
  },
  study(k, r) {
    shelf(k, r, L, -1.9, east, 2, 'books'); shelf(k, r, L, 0.4, east, 2, 'books'); shelf(k, r, -2.2, B, 0, 1.7, 'books')
    table(k, 1, -1.95, 1.9, 0.9); chair(k, 0.9, -1.05, Math.PI)
    for (let i = 0; i < 7; i++) k.box(pale, PLAIN, [0.5 + r() * 1, 0.86 + i * 0.006, -2 + r() * 0.4], [0.24, 0.01, 0.32], [0, r() * 3, 0])
    k.box('#7e4f3c', PLAIN, [1.65, 0.92, -1.95], [0.26, 0.1, 0.34], [0, 0.3, 0]); k.add('tube', '#2a3030', PLAIN, [0.35, 0.9, -1.75], [0.05, 0.1, 0.05])
    k.add('tube', dark, PLAIN, [R - 0.7, 0.35, 0.9], [0.28, 0.7, 0.28]); k.add('ball', '#7f9a90', PLAIN, [R - 0.7, 1.12, 0.9], [0.42, 0.42, 0.42]); k.add('ring', brass, PLAIN, [R - 0.7, 1.12, 0.9], [0.48, 0.48, 0.3], [0, 0.5, 0.4])
    for (let i = 0; i < 9; i++) k.box(pick(r, faded), PLAIN, [-0.9 + r() * 1.3, 0.06 + (i % 3) * 0.07, 0.9 + r() * 0.8], [0.26, 0.07, 0.36], [0, r() * 3, 0])
    k.box(faded[0], PLAIN, [R - 0.6, 0.42, -0.9], [0.95, 0.5, 0.95]); k.box(faded[0], PLAIN, [R - 0.18, 0.95, -0.9], [0.24, 0.9, 0.95]); for (const s of [-1, 1]) k.box(faded[0], PLAIN, [R - 0.6, 0.72, -0.9 + s * 0.45], [0.95, 0.3, 0.16])
    rug(k, r, 0, 0.6, 2.7, 1.9, 0.1); picture(k, r, R, 2, -0.9, west, 1, 0.7); hangingLamp(k, 0, 0.4, ROOM.h)
    return [at(0.95, 1, -1.85, 'Tide tables, copied out by hand. The last page only says “today, then.”'), at(R - 0.7, 1.2, 0.9, 'A globe. Somebody has painted over a little of the land each year.')]
  },
  music(k, r) {
    k.group(-2.05, 0, B, 0, () => {
      k.box(dark, PLANKS, [0, 0.7, 0.3], [1.9, 1.4, 0.55]); k.box(dark, PLANKS, [0, 0.78, 0.7], [1.9, 0.1, 0.4]); k.box(pale, PLAIN, [0, 0.85, 0.72], [1.7, 0.04, 0.28])
      for (let i = 0; i < 16; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box('#22282a', PLAIN, [-0.78 + i * 0.105, 0.89, 0.66], [0.055, 0.05, 0.17])
      k.box(pale, PLAIN, [0.1, 1.15, 0.62], [0.5, 0.36, 0.02], [-0.2, 0, 0.06]); for (const s of [-1, 1]) k.box(dark, PLAIN, [s * 0.85, 0.35, 0.75], [0.1, 0.7, 0.1])
    })
    k.add('tube', dark, PLAIN, [-2.05, 0.5, B + 1.4], [0.27, 0.09, 0.27]); k.add('tube', dark, PLAIN, [-2.05, 0.24, B + 1.4], [0.05, 0.48, 0.05])
    k.group(R - 0.45, 0, -1.2, -0.7, () => { k.add('ball', '#8a4f33', PLAIN, [0, 0.55, 0], [0.42, 0.45, 0.16]); k.add('ball', '#8a4f33', PLAIN, [0, 1.12, 0], [0.31, 0.32, 0.15]); k.box(dark, PLAIN, [0, 1.75, 0.06], [0.08, 1.2, 0.06]); k.box('#22282a', PLAIN, [0, 0.95, 0.17], [0.05, 1, 0.02]) })
    table(k, R - 0.6, 1, 0.7, 0.7); k.box(dark, PLANKS, [R - 0.6, 0.95, 1], [0.5, 0.22, 0.5]); k.add('tube', '#22282a', PLAIN, [R - 0.6, 1.08, 1], [0.21, 0.03, 0.21]); k.add('cone', brass, PLAIN, [R - 0.45, 1.5, 1], [0.34, 0.6, 0.34], [Math.PI - 0.5, 0, 0.6])
    shelf(k, r, L, 0.6, east, 1.5, 'books'); rug(k, r, 0.3, 0.2, 3.1, 2.4, -0.1); chair(k, 1, -0.7, 2.4); chair(k, 0.3, 1.1, 2.9, true)
    for (let i = 0; i < 10; i++) k.box(pale, PLAIN, [-1.2 + r() * 2.6, 0.07, -0.8 + r() * 1.9], [0.26, 0.01, 0.34], [0, r() * 3, 0])
    picture(k, r, L, 1.9, -1.4, east); hangingLamp(k, 0, 0.3, ROOM.h)
    return [at(-1.95, 1.1, B + 0.72, 'The middle C is worn into a shallow dish. The rest are barely touched.'), at(R - 0.5, 1.4, 1, 'The record is still on. If you hold very still, you can nearly hear the sea in it. It is the sea.')]
  },
  workshop(k, r) {
    table(k, -1.9, B + 0.45, 2.4, 0.85, 0.9); table(k, L + 0.5, 0.5, 2.2, 0.8, 0.9, east)
    for (let i = 0; i < 7; i++) { const x = -2.9 + i * 0.34; k.box(wood, PLAIN, [x, 2, B + 0.05], [0.05, 0.42, 0.05]); k.box(iron, PLAIN, [x, 2.2 - (i % 2) * 0.42, B + 0.06], [0.17 - (i % 3) * 0.04, 0.1 + (i % 2) * 0.12, 0.05]) }
    // a toy boat, very nearly finished
    k.add('hull', '#b8604a', PLANKS, [-1.8, 1.3, B + 0.45], [0.17, 0.26, 0.55], [0, east, 0]); k.box(wood, PLAIN, [-1.8, 1.7, B + 0.45], [0.03, 0.9, 0.03]); k.box(pale, CLOTH, [-1.62, 1.72, B + 0.45], [0.32, 0.55, 0.02])
    for (let i = 0; i < 8; i++) k.add('tube', pick(r, faded), PLAIN, [L + 0.3 + (i % 2) * 0.22, 1.05, -0.35 + i * 0.22], [0.08, 0.2, 0.08])
    for (let i = 0; i < 6; i++) k.box(wood, PLANKS, [R - 0.2 - i * 0.05, 1.2, -1.7 + i * 0.16], [0.09, 2.5 - i * 0.12, 0.14], [0, 0, 0.1 + i * 0.012])
    k.add('tube', wood, PLANKS, [R - 0.6, 0.5, 1.3], [0.42, 1, 0.42]); for (const y of [0.2, 0.8]) k.add('tube', iron, PLAIN, [R - 0.6, y, 1.3], [0.45, 0.07, 0.45])
    k.add('ring', '#a08a60', PLAIN, [R - 0.12, 1.9, 0.6], [0.32, 0.4, 0.7], [0, east, 0]); k.add('ring', '#a08a60', PLAIN, [0.6, 0.08, 1.2], [0.4, 0.4, 0.7], [east, 0, 0])
    chair(k, -1.6, -1.4, Math.PI, true); hangingLamp(k, -1.2, -0.8, ROOM.h)
    for (let i = 0; i < 14; i++) k.add('ring', '#c9a878', PLAIN, [-2.6 + r() * 2.2, 0.05, -1.9 + r() * 1.4], [0.06, 0.06, 0.12], [r() * 3, r() * 3, 0])
    return [at(-1.8, 1.45, B + 0.45, 'A toy boat, finished but for the name. The brush is still on the bench.'), at(L + 0.4, 1.15, 0.5, 'Eight pots of paint, dried solid. All of them were once blue.')]
  },
  nursery(k, r) {
    bed(k, r, L + 0.55, B + 0.1, 0, 0.72); bed(k, r, -1.35, B + 0.1, 0, 0.72)
    rug(k, r, 0.4, 0.5, 2.4, 2.4, 0.3)
    for (let i = 0; i < 9; i++) k.box(pick(r, faded), PLAIN, i < 5 ? [0.5 + (i % 2) * 0.03, 0.17 + i * 0.22, 0.3] : [0.1 + r() * 1.3, 0.16, 0.6 + r() * 0.8], [0.22, 0.22, 0.22], [0, r() * 1.5, 0])
    k.group(1.9, 0, 0.2, -0.8, () => { k.box(wood, PLAIN, [0, 0.62, 0], [0.24, 0.32, 0.8]); k.box(wood, PLAIN, [0, 1, 0.42], [0.18, 0.55, 0.22], [0.4, 0, 0]); k.box(wood, PLAIN, [0, 1.2, 0.58], [0.16, 0.2, 0.36], [0.5, 0, 0]); for (const a of [-0.12, 0.12]) { for (const b of [-0.3, 0.3]) k.box(wood, PLAIN, [a, 0.32, b], [0.06, 0.5, 0.06]); k.box(dark, PLAIN, [a, 0.06, 0], [0.06, 0.07, 1.15]) } })
    k.group(R - 0.35, 0, -1.4, west, () => { k.box(pale, PLANKS, [0, 0.6, 0], [1.1, 1.1, 0.5]); k.add('gable', faded[0], PLANKS, [0, 1.15, 0], [1.25, 0.5, 0.55]); for (const [x, y] of [[-0.3, 0.35], [0.3, 0.35], [-0.3, 0.85], [0.3, 0.85]]) k.box('#28403e', GLASS, [x, y, 0.24], [0.34, 0.34, 0.06]) })
    for (let i = 0; i < 7; i++) { const a = i * 0.9; k.box(iron, PLAIN, [0.4 + Math.cos(a) * 0.4, 2.55, 0.5 + Math.sin(a) * 0.4], [0.015, 0.5 + (i % 3) * 0.15, 0.015]); k.add('ball', pick(r, faded), PLAIN, [0.4 + Math.cos(a) * 0.4, 2.25 - (i % 3) * 0.08, 0.5 + Math.sin(a) * 0.4], [0.13, 0.07, 0.05], [0, a, 0]) }
    k.add('ring', wood, PLAIN, [0.4, 2.8, 0.5], [0.42, 0.42, 0.3], [east, 0, 0]); k.box(iron, PLAIN, [0.4, 3, 0.5], [0.02, 0.4, 0.02])
    for (let i = 0; i < 8; i++) k.box(dark, PLAIN, [L + 0.03, 0.95 + i * 0.13, 1.7], [0.03, 0.02, 0.14 + (i % 2) * 0.08]); picture(k, r, L, 1.9, 0.5, east, 0.8, 0.6)
    return [at(L + 0.05, 1.5, 1.7, 'Pencil marks climbing the wall, one for each birthday. The highest is well above your head.'), at(0.4, 2.2, 0.5, 'Paper fish on strings. Real ones came in later and must have been confused.')]
  },
  bell(k, r) {
    for (let i = 0; i < 18; i++) { const a = 2.15 + i * 0.36; k.box(pick(r, ['#a99c86', '#998c78']), STONE, [Math.cos(a) * 2.5, 0.2 + i * 0.42, Math.sin(a) * 2.2], [1.5, 0.22, 0.75], [0, -a, 0]) }
    k.box(iron, PLAIN, [0.02, 5.6, 0], [0.06, 5.2, 0.06]); k.add('taper', brass, PLAIN, [0, 7.4, 0], [1, 1.5, 1]); k.add('ball', '#7b5c26', PLAIN, [0, 6.6, 0], [0.22, 0.26, 0.22]); k.box(dark, PLANKS, [0, 8.4, 0], [6.8, 0.4, 0.4])
    for (let i = 0; i < 5; i++) k.add('ring', '#a08a60', PLAIN, [0.02, 0.08 + i * 0.06, 0.1], [0.36 - i * 0.03, 0.36 - i * 0.03, 0.6], [east, 0, 0])
    k.box(iron, PLAIN, [0.02, 1.8, 0], [0.05, 3, 0.05]); table(k, -2.4, 1.8, 0.9, 0.7); k.add('taper', brass, PLAIN, [-2.4, 0.95, 1.8], [0.12, 0.2, 0.12]); k.box('#7e4f3c', PLAIN, [-2.15, 0.88, 1.9], [0.24, 0.07, 0.32], [0, 0.4, 0]); chair(k, -1.5, 2, -1.7)
    return [at(0.02, 1.7, 0, 'The bell rope. The knot at the end has been retied for shorter and shorter arms.'), at(-2.25, 1, 1.85, 'The ringer’s book. Every hour ticked, including forty-one after the water came.')]
  },
}
const homes = ['kitchen', 'bedroom', 'study', 'music', 'workshop', 'nursery']

/** Furnishes the room behind a door. The same door always opens onto the same room. */
export function furnish(door) {
  if (door.kind === 'tram') return {
    kind: 'tram', inPlace: true, frame: door.frame, start: [-0.2, 2.2, 0.15], turn: -Math.PI / 2,
    bounds: { x: [-0.75, 0.75], y: [1.95, 2.7], z: [-2.7, 3] },
    curios: [at(0.05, 2.86, -3.45, 'The route board: Harbour, Market, Fountain, Bell. Somebody has chalked “Lighthouse” underneath.'), at(0.62, 1.52, 0.1, 'An umbrella, left on the seat. It must have seemed such a small thing to lose.')],
  }
  const r = random(door.id * 977 + 13), kind = door.kind ?? homes[door.id % homes.length]
  const k = new Kit(), high = kind === 'bell' ? 9 : ROOM.h
  shell(k, r, high)
  const curios = kinds[kind](k, r)
  // Rooms stand far from the town. Each has its own spot, so the damp and damage differ in every one.
  const home = new THREE.Vector3(400 + door.id * 23.7, -30, (door.id % 7) * 31.3)
  return {
    kind, geometry: k.geometry(), curios, home, frame: new THREE.Matrix4().setPosition(home), start: [0, 1.6, ROOM.d / 2 - 0.75], turn: 0,
    bounds: { x: [-ROOM.w / 2 + 0.35, ROOM.w / 2 - 0.35], y: [0.4, high - (high > 5 ? 2 : 0.4)], z: [-ROOM.d / 2 + 0.42, ROOM.d / 2 - 0.4] },
  }
}
