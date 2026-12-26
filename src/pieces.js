import * as THREE from 'three'
import { CLOTH, CORAL, GLASS, PLAIN, PLANKS, STONE, STRIPES } from './kit.js'

// Everything a home can hold. Each piece stands with its back at z = 0 and faces +z;
// w, d and h are the space it needs. `free` pieces stand out in the room instead of against a wall.
export const wood = '#9a6b42', dark = '#5f412b', pale = '#e9dcc0', iron = '#434a4c', brass = '#c79a45', ink = '#22282a', rope = '#a08a60'
export const faded = ['#b8604a', '#4d7f86', '#c59a4d', '#6a7f9c', '#7d8f5c', '#94647e', '#a77f5b', '#5f8a78']
const east = Math.PI / 2
export const pick = (r, list) => list[Math.floor(r() * list.length)]
const tone = (k, r) => pick(r, k.pal)

const spot = (k, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(k.stack.at(-1))
/** Something here worth a line of text. */
const note = (k, r, x, y, z, ...texts) => k.notes.push({ at: spot(k, x, y, z), text: pick(r, texts) })
/** Somewhere a photograph could stand. */
const rest = (k, x, y, z) => k.rests.push(k.stack.at(-1).clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)))
const legs = (k, w, d, h, color = dark, t = 0.09) => { for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(color, PLAIN, [a * (w / 2 - 0.1), h / 2, d / 2 + b * (d / 2 - 0.1)], [t, h, t]) }
const desk = (k, w, d, h = 0.8) => { k.box(wood, PLANKS, [0, h, d / 2], [w, 0.09, d]); legs(k, w, d, h) }
const cup = (k, x, y, z) => { k.add('taper', pale, PLAIN, [x, y + 0.06, z], [0.07, 0.12, 0.07], [Math.PI, 0, 0]); k.add('ring', pale, PLAIN, [x + 0.08, y + 0.06, z], [0.035, 0.035, 0.05]) }
const plate = (k, x, y, z) => k.add('tube', pale, PLAIN, [x, y + 0.02, z], [0.2, 0.025, 0.2])
const papers = (k, r, n, x, y, z, a, b) => { for (let i = 0; i < n; i++) k.box(pale, PLAIN, [x + (r() - 0.5) * a, y + i * 0.006, z + (r() - 0.5) * b], [0.22, 0.01, 0.3], [0, r() * 3, 0]) }
export function chair(k, x, z, turn, fallen) {
  k.group(x, 0, z, turn, () => {
    const parts = [[[0, 0.48, 0], [0.5, 0.07, 0.5]], [[0, 0.85, -0.23], [0.5, 0.5, 0.06]]]
    for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) if (!fallen || a + b < 0.3) parts.push([[a, 0.24, b], [0.06, 0.48, 0.06]])
    for (const [[px, py, pz], s] of parts) k.box(wood, PLANKS, fallen ? [px, pz + 0.27, 0.5 - py] : [px, py, pz], s, fallen ? [Math.PI / 2, 0, 0] : undefined)
  })
}
function row(k, r, w, y, z, fill) {
  if (fill === 'books') for (let at = 0; at < w;) {
    const t = 0.05 + r() * 0.06, h = 0.22 + r() * 0.13
    if (r() < 0.66) k.box(pick(r, faded), PLAIN, [at - w / 2, y + h / 2, z], [t * 0.9, h, 0.2], [0, 0, r() < 0.15 ? 0.3 : 0])
    at += t
  }
  else for (let x = -w / 2 + 0.14; x < w / 2; x += 0.28) {
    if (r() < 0.4) continue
    const c = pick(r, ['#8fa79a', '#b89a62', '#a5684e', '#6f8f96', pale]), h = 0.18 + r() * 0.14
    if (fill === 'pots') k.add('taper', c, PLAIN, [x, y + h / 2, z], [0.12, h, 0.12], [r() < 0.5 ? Math.PI : 0, 0, 0])
    else if (fill === 'loaves') k.add('ball', '#8d6a44', PLAIN, [x, y + 0.07, z], [0.13, 0.08, 0.1])
    else if (fill === 'shoes') for (const s of [-0.06, 0.06]) k.box(pick(r, ['#5a4032', '#6d4a36', ink]), PLAIN, [x + s, y + 0.06, z], [0.09, 0.1, 0.24])
    else k.add('tube', c, PLAIN, [x, y + h / 2, z], [0.09, h, 0.09])
  }
}
const shelves = (fill, w, tiers, ...texts) => ({
  w: w + 0.1, d: 0.42, h: tiers * 0.54 + 0.2,
  make(k, r) {
    k.group(0, 0, 0, 0, () => {
      const top = tiers * 0.54 + 0.1
      for (const s of [-1, 1]) k.box(dark, PLANKS, [s * w / 2, top / 2, 0.18], [0.08, top, 0.36])
      for (let i = 0; i <= tiers; i++) {
        const y = 0.1 + i * 0.54
        if (i && i < tiers && r() < 0.16) { k.box(wood, PLANKS, [w * 0.2, y - 0.2, 0.25], [w * 0.75, 0.06, 0.34], [0, 0, 0.42]); continue } // given way
        k.box(wood, PLANKS, [0, y, 0.18], [w, 0.06, 0.36], [0, 0, (r() - 0.5) * 0.06])
        if (i === tiers) { if (tiers < 4) rest(k, 0, y + 0.04, 0.2); continue }
        // Leave a gap on one shelf, for a photograph.
        if (i === Math.min(2, tiers - 1)) { k.group(-w / 4, 0, 0, 0, () => row(k, r, w * 0.42, y + 0.04, 0.2, fill)); rest(k, w * 0.24, y + 0.04, 0.24) }
        else row(k, r, w * 0.86, y + 0.04, 0.2, fill)
      }
    }, null, [0, (r() - 0.5) * 0.1])
    note(k, r, -w / 4, 0.1 + Math.min(2, tiers - 1) * 0.54 + 0.2, 0.3, ...texts)
  },
})
const bedOf = (s, two, ...texts) => ({
  w: 1.6 * s, d: 2.2 * s, h: two ? 2.2 : 1.45 * s,
  make(k, r) {
    k.group(0, 0, 0, 0, () => {
      const a = tone(k, r), b = pick(r, faded), pattern = Math.floor(r() * 3)
      for (const up of two ? [0, 1.05] : [0]) {
        k.box(dark, PLANKS, [0, up + 0.35 * s, 1.05 * s], [1.5 * s, (two ? 0.14 : 0.4) * s, 2.1 * s]); k.box(pale, PLAIN, [0, up + 0.62 * s, 1.05 * s], [1.4 * s, 0.2 * s, 2 * s])
        k.add('ball', pale, PLAIN, [0.1, up + 0.8 * s, 0.38 * s], [0.5 * s, 0.13 * s, 0.24 * s])
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.box(pattern === 0 ? pick(r, faded) : (pattern === 1 ? i : i + j) % 2 ? a : b, PLAIN, [(i - 1.5) * 0.37 * s, up + (0.75 + r() * 0.03) * s, (0.9 + j * 0.34) * s], [0.36 * s, 0.05, 0.33 * s])
      }
      if (two) { for (const x of [-0.75, 0.75]) for (const z of [0.05, 2.1]) k.box(dark, PLANKS, [x * s, 1.1, z * s], [0.09, 2.2, 0.09]); for (let i = 0; i < 4; i++) k.box(wood, PLAIN, [0.55 * s, 0.4 + i * 0.34, 2.16 * s], [0.4, 0.05, 0.05]) }
      else { k.box(dark, PLANKS, [0, 0.8 * s, 0.04], [1.6 * s, 1.3 * s, 0.1]); k.box(dark, PLANKS, [0, 0.5 * s, 2.12 * s], [1.6 * s, 0.75 * s, 0.1]) }
      k.box(a, CLOTH, [-0.78 * s, 0.5 * s, 1.5 * s], [0.03, 0.55 * s, 1.1 * s])
    }, null, [0.03 + r() * 0.04, (r() - 0.5) * 0.12])
    note(k, r, 0.1, 0.85 * s, 0.5 * s, ...texts)
  },
})

export const pieces = {
  // ---- sleeping ----
  bed: bedOf(1, false, 'The quilt has a square from every coat the family ever wore out.', 'One side of the bed is worn. The other was kept made, just in case.', 'Under the pillow: a key, a button, a dried sprig of thyme.'),
  bunk: bedOf(0.85, true, 'The top bunk has a chart of the stars pinned an inch above it.', 'Initials are cut into the ladder. Lower down, smaller ones.'),
  cot: bedOf(0.62, false, 'A cot, with a knitted whale tucked in up to the chin.', 'Somebody sang here every night. The floorboard beside it is worn hollow.'),
  wardrobe: { w: 1.5, d: 0.75, h: 2.2, make(k, r) {
    k.box(dark, PLANKS, [0, 1.05, 0.35], [1.4, 2.1, 0.62]); k.box(ink, PLAIN, [0, 1.05, 0.67], [1.2, 1.85, 0.03]); k.box(wood, PLANKS, [-0.36, 1.05, 0.7], [0.68, 1.9, 0.05]); k.box(wood, PLANKS, [0.78, 1.05, 0.93], [0.05, 1.9, 0.6], [0, 0.3, 0.04])
    for (let i = 0; i < 3; i++) k.box(pick(r, faded), CLOTH, [0.12 + i * 0.17, 1.15, 0.72], [0.14, 1.1, 0.06])
    note(k, r, 0.3, 1.3, 0.75, 'Winter coats, in order of size. The smallest still has a mitten on a string.', 'Sunday best, never quite dry again.', 'A dress with sand in every pocket. That was true before the sea came, too.')
  } },
  trunk: { w: 1.1, d: 0.65, h: 0.65, make(k, r) {
    k.box(tone(k, r), PLANKS, [0, 0.26, 0.32], [1, 0.5, 0.58]); k.box(dark, PLANKS, [0, 0.56, 0.32], [1.04, 0.1, 0.62], [0, 0, 0.04]); for (const x of [-0.32, 0.32]) k.box(brass, PLAIN, [x, 0.3, 0.32], [0.07, 0.56, 0.63]); rest(k, 0.1, 0.62, 0.3)
    note(k, r, -0.3, 0.5, 0.6, 'A trunk, packed for a journey and never carried further than this.', 'Labels from three ports. All of them are under water now.')
  } },
  nightstand: { w: 0.6, d: 0.55, h: 0.75, make(k, r) { k.box(wood, PLANKS, [0, 0.35, 0.27], [0.55, 0.7, 0.5]); k.box(brass, PLAIN, [0, 0.45, 0.54], [0.1, 0.03, 0.03]); k.add('taper', brass, PLAIN, [-0.12, 0.78, 0.25], [0.08, 0.16, 0.08]); k.add('cone', pale, PLAIN, [-0.12, 1, 0.25], [0.2, 0.26, 0.2]); rest(k, 0.15, 0.71, 0.3) } },
  screen: { w: 1.5, d: 0.5, h: 1.8, make(k, r) { const c = tone(k, r); for (let i = 0; i < 3; i++) k.box(c, i % 2 ? STRIPES : PLAIN, [-0.48 + i * 0.48, 0.9, 0.24], [0.5, 1.7, 0.04], [0, i % 2 ? 0.5 : -0.5, 0]) } },
  // ---- cooking and eating ----
  stove: { w: 1.3, d: 0.85, h: 2.4, make(k, r) {
    k.box(iron, PLAIN, [0, 0.5, 0.4], [1.2, 1, 0.8]); k.box(ink, PLAIN, [0, 0.45, 0.81], [0.7, 0.45, 0.04]); k.add('tube', iron, PLAIN, [-0.4, 1.8, 0.2], [0.13, 1.7, 0.13]); k.add('taper', '#7e4f3c', PLAIN, [0.25, 1.16, 0.4], [0.24, 0.3, 0.24], [Math.PI, 0, 0]); k.box(wood, PLAIN, [0.45, 1.45, 0.4], [0.03, 0.6, 0.03], [0, 0, -0.5])
    note(k, r, 0.25, 1.35, 0.45, 'A pan of soup, set hard as slate. The spoon still stands up in it.', 'A kettle that whistled two notes. The whole street set its clocks by it.', 'The oven door is shut. Whatever was inside has long since dissolved.')
  } },
  sink: { w: 1.9, d: 0.75, h: 1, make(k, r) {
    k.box(tone(k, r), PLANKS, [0, 0.42, 0.35], [1.8, 0.85, 0.7]); k.box(pale, PLAIN, [0, 0.88, 0.35], [1.9, 0.08, 0.76]); k.box('#7d918c', PLAIN, [0.1, 0.93, 0.38], [0.8, 0.03, 0.45]); k.box(brass, PLAIN, [0.1, 1.08, 0.12], [0.04, 0.3, 0.04]); k.box(brass, PLAIN, [0.1, 1.22, 0.2], [0.04, 0.04, 0.2]); for (let i = 0; i < 4; i++) plate(k, -0.65, 0.92 + i * 0.03, 0.36); rest(k, 0.72, 0.93, 0.3)
    note(k, r, 0.1, 1.15, 0.25, 'The tap was left dripping. It hardly matters now.', 'Four plates washed, one left to soak.')
  } },
  dresser: { w: 1.7, d: 0.6, h: 2.2, make(k, r) {
    k.box(tone(k, r), PLANKS, [0, 0.45, 0.28], [1.6, 0.9, 0.54]); for (const s of [-0.4, 0.4]) k.box(brass, PLAIN, [s, 0.6, 0.57], [0.12, 0.04, 0.03]); k.box(dark, PLANKS, [0, 1.5, 0.06], [1.6, 1.3, 0.06])
    for (let i = 0; i < 2; i++) { const y = 1.25 + i * 0.45; k.box(wood, PLANKS, [0, y, 0.18], [1.6, 0.05, 0.26], [0, 0, (r() - 0.5) * 0.06]); for (let j = 0; j < 5; j++) if (r() < 0.65) k.add('tube', pick(r, [pale, pale, '#8fa3b0']), PLAIN, [-0.62 + j * 0.31, y + 0.18, 0.14], [0.14, 0.03, 0.14], [east - 0.15, 0, 0]) } rest(k, -0.35, 0.92, 0.36); cup(k, 0.3, 0.9, 0.35)
    note(k, r, 0.3, 1.05, 0.35, 'The good plates. They came out at weddings and once for a cat.', 'Every cup here has been mended at least once.')
  } },
  oven: { w: 1.9, d: 1.2, h: 2.6, make(k, r) {
    k.box('#a08470', STONE, [0, 0.75, 0.55], [1.8, 1.5, 1.1]); k.add('ball', '#a08470', STONE, [0, 1.5, 0.55], [0.85, 0.6, 0.5]); k.add('arch', '#6b5145', STONE, [0, 0.85, 1.1], [0.42, 0.42, 0.7]); k.add('tube', ink, PLAIN, [0, 0.9, 1.08], [0.4, 0.08, 0.4], [east, 0, 0]); k.box(iron, PLAIN, [0, 2.4, 0.3], [0.4, 0.9, 0.4]); k.box(wood, PLAIN, [0.8, 1, 1.18], [0.05, 2, 0.05], [0, 0, 0.1])
    note(k, r, 0, 1, 1.1, 'The oven was lit every morning at three. It went out only once.', 'A last loaf. A limpet has moved in and seems pleased.')
  } },
  counter: { w: 2.2, d: 0.75, h: 1.15, make(k, r) {
    k.box(tone(k, r), PLANKS, [0, 0.5, 0.35], [2.1, 1, 0.6]); k.box(wood, PLANKS, [0, 1.03, 0.35], [2.2, 0.08, 0.72]); k.box(brass, PLAIN, [-0.6, 1.12, 0.35], [0.4, 0.04, 0.06]); k.box(brass, PLAIN, [-0.6, 1.25, 0.35], [0.04, 0.3, 0.04]); for (const s of [-1, 1]) k.add('tube', brass, PLAIN, [-0.6 + s * 0.24, 1.22 + s * 0.04, 0.35], [0.13, 0.03, 0.13]); rest(k, 0.5, 1.07, 0.32)
    note(k, r, -0.6, 1.3, 0.4, 'A set of scales, perfectly level. Nothing weighs much down here.', 'A slate of what was owed. Every line is crossed out, in the same hand, on the same day.')
  } },
  dining: { free: true, w: 2.5, d: 2.1, make(k, r) {
    const long = r() < 0.5, n = 2 + Math.floor(r() * 3); k.group(0, 0, -0.5, 0, () => { if (long) desk(k, 1.9, 1); else { k.add('tube', wood, PLANKS, [0, 0.8, 0.5], [0.78, 0.08, 0.78]); k.add('taper', dark, PLAIN, [0, 0.4, 0.5], [0.16, 0.8, 0.16]) } })
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + 0.5; plate(k, Math.cos(a) * 0.5, 0.85, Math.sin(a) * 0.32); cup(k, Math.cos(a + 0.5) * 0.52, 0.85, Math.sin(a + 0.5) * 0.3); chair(k, Math.cos(a) * 0.95, Math.sin(a) * 0.85, -a - east, r() < 0.3) } rest(k, 0, 0.85, 0.05)
    const count = ['', '', 'Two places', 'Three places', 'Four places'][n]
    note(k, r, 0.4, 0.95, 0.2, `${count} laid. The last cup is chipped and turned so the chip faces away.`, `${count}, and a game of cards still being argued over.`, `${count} set for supper. It was going to be fish.`)
  } },
  // ---- sitting ----
  armchair: { w: 1, d: 1, h: 1.2, make(k, r) {
    const c = tone(k, r); k.box(c, PLAIN, [0, 0.36, 0.5], [0.9, 0.45, 0.9]); k.box(c, PLAIN, [0, 0.85, 0.12], [0.9, 0.85, 0.22]); for (const s of [-1, 1]) k.box(c, PLAIN, [s * 0.42, 0.65, 0.5], [0.16, 0.3, 0.9])
    note(k, r, 0, 0.7, 0.55, 'The arm of this chair is worn to the wood by one patient thumb.', 'Reading glasses, folded, on the seat. Do be careful.')
  } },
  sofa: { w: 2, d: 0.95, h: 1, make(k, r) { const c = tone(k, r); k.box(c, STRIPES, [0, 0.35, 0.45], [1.9, 0.4, 0.8]); k.box(c, STRIPES, [0, 0.75, 0.12], [1.9, 0.7, 0.2]); for (const s of [-1, 1]) k.add('tube', c, PLAIN, [s * 0.9, 0.6, 0.45], [0.15, 0.8, 0.15], [east, 0, 0]); k.box(pick(r, faded), PLAIN, [0.5, 0.72, 0.35], [0.42, 0.42, 0.14], [-0.4, 0.2, 0.2]); note(k, r, -0.4, 0.65, 0.5, 'Down the back of the sofa: four coins, a thimble and a small, indignant shrimp.', 'Room for three, though five always sat here.') } },
  rocker: { free: true, w: 0.9, d: 1.1, make(k, r) { k.group(0, 0.1, 0, 0, () => { chair(k, 0, 0, 0); k.box(tone(k, r), CLOTH, [0, 0.75, -0.16], [0.46, 0.7, 0.04]) }, null, [-0.12, 0]); for (const x of [-0.22, 0.22]) k.box(dark, PLAIN, [x, 0.07, 0], [0.05, 0.07, 1.1]); note(k, r, 0, 0.75, 0, 'It still rocks, a little, when the tide turns.', 'A shawl on a rocking chair. The knitting needles are still in it.') } },
  fireplace: { w: 1.9, d: 0.6, h: 2.8, make(k, r) {
    k.box('#97897a', STONE, [0, 0.65, 0.2], [1.8, 1.3, 0.4]); k.box(ink, PLAIN, [0, 0.5, 0.41], [0.9, 0.85, 0.03]); k.box(dark, PLANKS, [0, 1.33, 0.28], [2, 0.1, 0.56]); k.box('#97897a', STONE, [0, 2.1, 0.14], [1.2, 1.5, 0.28]); for (let i = 0; i < 4; i++) k.add('tube', '#4d3a2c', PLAIN, [0, 0.12 + (i % 2) * 0.1, 0.45], [0.06, 0.6, 0.06], [0, i, east]); rest(k, -0.55, 1.38, 0.34); rest(k, 0.5, 1.38, 0.34)
    note(k, r, 0, 0.35, 0.5, 'The fire is laid and ready. The matches are, optimistically, still dry-side up.', 'Anemones have opened in the grate. From the door, they pass for flames.')
  } },
  clock: { w: 0.7, d: 0.4, h: 2.2, make(k, r) {
    k.box(dark, PLANKS, [0, 1, 0.16], [0.55, 2, 0.32]); k.add('pyramid', dark, PLAIN, [0, 2.12, 0.16], [0.72, 0.3, 0.42]); k.add('tube', pale, PLAIN, [0, 1.65, 0.33], [0.2, 0.04, 0.2], [east, 0, 0]); const t = r() * 6; k.box(iron, PLAIN, [Math.sin(t) * 0.06, 1.65 + Math.cos(t) * 0.06, 0.36], [0.03, 0.15, 0.02], [0, 0, -t]); k.add('tube', brass, PLAIN, [0.05, 0.75, 0.34], [0.1, 0.03, 0.1], [east, 0, 0]); k.box(brass, PLAIN, [0.02, 1.05, 0.34], [0.02, 0.6, 0.02], [0, 0, 0.08])
    note(k, r, 0, 1.65, 0.4, 'It stopped when the water reached the pendulum, and has been right twice a day since.', 'Somebody stopped this clock on purpose. The key is on top.')
  } },
  plants: { w: 1.2, d: 0.6, h: 1.2, make(k, r) { k.box(wood, PLANKS, [0, 0.5, 0.28], [1.1, 0.06, 0.5]); legs(k, 1.1, 0.56, 0.5, iron, 0.04); for (let i = 0; i < 3; i++) { k.add('taper', '#a5684e', PLAIN, [-0.36 + i * 0.36, 0.64, 0.28], [0.13, 0.22, 0.13], [Math.PI, 0, 0]); k.add(pick(r, ['fan', 'staghorn', 'tubes']), pick(r, ['#8f6f8a', '#b07a58', '#5f8f86']), CORAL, [-0.36 + i * 0.36, 0.72, 0.28], [0.32, 0.4, 0.32], [0, r() * 6, 0]) } note(k, r, 0, 0.95, 0.35, 'The geraniums gave up. The coral took over the pots, and the watering.', 'Three flowerpots, still labelled: basil, thyme, “no idea”.') } },
  birdcage: { free: true, w: 0.7, d: 0.7, make(k, r) { k.add('stick', iron, PLAIN, [0, 0.7, 0], [0.04, 1.4, 0.04]); k.add('tube', dark, PLAIN, [0, 0.04, 0], [0.26, 0.08, 0.26]); k.add('tube', brass, PLAIN, [0, 1.4, 0], [0.26, 0.04, 0.26]); for (let i = 0; i < 9; i++) { const a = i * 0.7; k.box(brass, PLAIN, [Math.cos(a) * 0.24, 1.65, Math.sin(a) * 0.24], [0.015, 0.5, 0.015]) } k.add('cone', brass, PLAIN, [0, 2, 0], [0.27, 0.24, 0.27]); note(k, r, 0, 1.65, 0, 'The little door was opened from the outside. The canary, they say, went to live inland.', 'A birdcage. Some very small fish are using it as a front porch.') } },
  toilet: { w: 0.75, d: 0.85, h: 2.2, make(k, r) { k.add('taper', pale, PLAIN, [0, 0.2, 0.42], [0.18, 0.4, 0.22]); k.add('tube', pale, PLAIN, [0, 0.42, 0.45], [0.25, 0.12, 0.3]); k.add('ring', wood, PLAIN, [0, 0.5, 0.45], [0.23, 0.27, 0.3], [east, 0, 0]); k.box(wood, PLANKS, [0, 1.95, 0.13], [0.56, 0.36, 0.24]); k.box(iron, PLAIN, [0, 1.15, 0.05], [0.06, 1.3, 0.06]); k.box(brass, PLAIN, [0.24, 1.5, 0.2], [0.015, 0.7, 0.015]); k.add('ball', pale, PLAIN, [0.24, 1.12, 0.2], [0.04, 0.06, 0.04]); note(k, r, 0, 0.6, 0.45, 'The chain still pulls. Nothing happens, but it is a satisfying clunk.', 'A small framed notice: “Gentlemen will. Others must.”') } },
  washstand: { w: 0.95, d: 0.55, h: 1, make(k, r) { desk(k, 0.9, 0.5, 0.78); k.add('taper', pale, PLAIN, [-0.12, 0.9, 0.26], [0.24, 0.16, 0.2], [Math.PI, 0, 0]); k.add('tube', '#8fa7a0', PLAIN, [-0.12, 0.98, 0.26], [0.2, 0.02, 0.17]); k.add('taper', pale, PLAIN, [0.28, 0.98, 0.2], [0.09, 0.3, 0.09]); k.add('ring', pale, PLAIN, [0.38, 1, 0.2], [0.07, 0.09, 0.1]); note(k, r, -0.1, 1, 0.28, 'Four toothbrushes in a mug, in order of height.', 'A cake of soap, worn to the shape of somebody’s hand.') } },
  towels: { w: 0.9, d: 0.35, h: 1.1, make(k, r) { for (const x of [-0.38, 0.38]) k.box(wood, PLAIN, [x, 0.5, 0.17], [0.05, 1, 0.05]); for (const y of [0.55, 0.98]) k.box(wood, PLAIN, [0, y, 0.17], [0.8, 0.04, 0.04]); k.box(tone(k, r), CLOTH, [0, 0.7, 0.21], [0.55, 0.6, 0.03]); note(k, r, 0, 0.9, 0.25, 'Towels, hung up to dry. They are being patient about it.') } },
  bath: { w: 1.9, d: 0.95, h: 0.8, make(k, r) { k.add('hull', pale, PLAIN, [0, 0.68, 0.48], [0.45, 0.5, 0.9], [0, east, 0]); k.box(brass, PLAIN, [0.9, 0.85, 0.48], [0.05, 0.4, 0.05]); for (const x of [-0.5, 0.5]) for (const z of [0.25, 0.7]) k.add('blob', iron, PLAIN, [x, 0.08, z], [0.07, 0.09, 0.07]); note(k, r, 0, 0.75, 0.5, 'A bathtub, full to the brim at last.', 'A toy duck, sunk, looking up at where the surface used to be.') } },
  // ---- trades ----
  piano: { w: 2, d: 1.5, h: 1.45, make(k, r) {
    k.box(dark, PLANKS, [0, 0.7, 0.3], [1.9, 1.4, 0.55]); k.box(dark, PLANKS, [0, 0.78, 0.7], [1.9, 0.1, 0.4]); k.box(pale, PLAIN, [0, 0.85, 0.72], [1.7, 0.04, 0.28]); for (let i = 0; i < 16; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box(ink, PLAIN, [-0.78 + i * 0.105, 0.89, 0.66], [0.055, 0.05, 0.17]); k.add('tube', dark, PLAIN, [0.1, 0.5, 1.3], [0.27, 0.09, 0.27]); k.add('tube', dark, PLAIN, [0.1, 0.24, 1.3], [0.05, 0.48, 0.05]); rest(k, -0.6, 1.41, 0.3); rest(k, 0.55, 1.41, 0.3)
    note(k, r, 0.1, 1, 0.75, 'The middle C is worn into a shallow dish. The rest are barely touched.', 'Only the high notes still work. They sound like bubbles.')
  } },
  cello: { free: true, w: 0.9, d: 0.7, make(k, r) { const c = pick(r, ['#8a4f33', '#7a5a35']); k.group(0, 0, 0, 0, () => { k.add('ball', c, PLAIN, [0, 0.55, 0], [0.42, 0.45, 0.16]); k.add('ball', c, PLAIN, [0, 1.12, 0], [0.31, 0.32, 0.15]); k.box(dark, PLAIN, [0, 1.7, 0.06], [0.08, 1, 0.06]); k.box(ink, PLAIN, [0, 0.95, 0.17], [0.05, 1, 0.02]) }, null, [-0.18, 0.12]); note(k, r, 0, 1, 0.2, 'One string left. It hums when the current comes in under the door.', 'The cello was rescued from the ground floor twice. The third time, they let it swim.') } },
  gramophone: { w: 0.8, d: 0.75, h: 1.7, make(k, r) { k.group(0, 0, 0, 0, () => desk(k, 0.7, 0.7)); k.box(dark, PLANKS, [0, 0.95, 0.35], [0.5, 0.22, 0.5]); k.add('tube', ink, PLAIN, [0, 1.08, 0.35], [0.21, 0.03, 0.21]); k.add('cone', brass, PLAIN, [0.12, 1.45, 0.3], [0.32, 0.55, 0.32], [Math.PI - 0.4, 0, 0.5]); note(k, r, 0, 1.2, 0.45, 'The record is still on. If you hold very still, you can nearly hear the sea in it. It is the sea.', 'A stack of waltzes, and one record labelled “not when Grandmother is visiting”.') } },
  radio: { w: 0.9, d: 0.5, h: 1.2, make(k, r) { k.group(0, 0, 0, 0, () => desk(k, 0.85, 0.5, 0.65)); k.box(wood, PLANKS, [0, 0.9, 0.26], [0.7, 0.45, 0.32]); k.add('tube', '#a99468', PLAIN, [-0.15, 0.92, 0.43], [0.14, 0.03, 0.14], [east, 0, 0]); for (const y of [0.82, 1]) k.add('tube', brass, PLAIN, [0.2, y, 0.44], [0.04, 0.05, 0.04], [east, 0, 0]); note(k, r, 0, 0.95, 0.5, 'The dial is set to the shipping forecast. It was never wrong, they said. Not even at the end.', 'The radio was the first on the street. Eleven people used to fit in this room.') } },
  bookcase: shelves('books', 1.7, 4, 'A whole shelf of sea stories. The margins say “not quite” in pencil.', 'Between two books: a pressed flower and a tram ticket, keeping each other company.', 'Library books, very slightly overdue.'),
  lowbooks: shelves('books', 1.3, 2, 'An encyclopedia, A to S. Nobody here ever knew about tortoises.', 'Diaries, one for each year. The last is mostly about the weather.'),
  jars: shelves('jars', 1.5, 4, 'Jam, in rows, by summer. The best years are nearly gone.', 'Pickled lemons. They have outlasted everybody.'),
  potshelf: shelves('pots', 1.6, 3, 'Every pot has a thumbprint in the base, all the same thumb.', 'Seconds, chipped or crooked. These were the ones that got kept.'),
  remedies: shelves('jars', 1.8, 4, 'Bottles for coughs, for sleep, and for “being cross”.', 'The labels have floated off. It is all a bit of a gamble now.'),
  breadrack: shelves('loaves', 1.4, 3, 'The last batch. Hard as cobbles, and quite good for doorstops.', 'One loaf has a bite out of it. The bite is the size of a six-year-old.'),
  shoerack: shelves('shoes', 1.5, 3, 'Forty shoes, mended and ready. Nobody came to collect them.', 'One pair has been resoled nine times. The ticket says “no charge”.'),
  writing: { w: 1.6, d: 0.95, h: 1.05, make(k, r) { k.group(0, 0, 0, 0, () => desk(k, 1.5, 0.8)); papers(k, r, 6, 0, 0.86, 0.4, 0.9, 0.3); k.add('tube', ink, PLAIN, [0.6, 0.9, 0.25], [0.05, 0.1, 0.05]); if (r() < 0.6) { k.box('#4b5450', PLAIN, [-0.1, 0.95, 0.4], [0.42, 0.18, 0.36]); k.add('tube', ink, PLAIN, [-0.1, 1.08, 0.28], [0.04, 0.5, 0.04], [0, 0, east]); k.box(pale, PLAIN, [-0.1, 1.2, 0.27], [0.26, 0.26, 0.01], [-0.15, 0, 0]) } chair(k, 0.1, 1.05, Math.PI + 0.2, r() < 0.4); rest(k, -0.58, 0.85, 0.25); note(k, r, 0.3, 0.95, 0.45, 'Tide tables, copied out by hand. The last page only says “today, then.”', 'A letter, begun eleven times. Each one gets as far as “I hope”.', 'A novel, finished. The title page has six titles, all crossed out.') } },
  globe: { free: true, w: 1, d: 1, make(k, r) { k.add('tube', dark, PLAIN, [0, 0.35, 0], [0.28, 0.7, 0.28]); k.add('ball', pick(r, ['#7f9a90', '#8a8f72']), PLAIN, [0, 1.12, 0], [0.42, 0.42, 0.42]); k.add('ring', brass, PLAIN, [0, 1.12, 0], [0.48, 0.48, 0.3], [0, r() * 2, 0.4]); note(k, r, 0, 1.2, 0, 'A globe. Somebody has painted over a little of the land each year.', 'A pin marks this town. It has been pushed in so hard it goes right through.') } },
  telescope: { free: true, w: 1, d: 1, make(k, r) { for (let i = 0; i < 3; i++) { const a = i * 2.1; k.box(dark, PLAIN, [Math.cos(a) * 0.25, 0.6, Math.sin(a) * 0.25], [0.05, 1.25, 0.05], [Math.sin(a) * 0.38, 0, -Math.cos(a) * -0.38]) } k.add('tube', brass, PLAIN, [0, 1.4, 0], [0.1, 1.2, 0.1], [0.9, 0, 0]); k.add('tube', brass, PLAIN, [0, 1.75, 0.45], [0.13, 0.3, 0.13], [0.9, 0, 0]); note(k, r, 0, 1.4, 0, 'It was pointed at the moon. The moon, they decided, was to blame.', 'The eyepiece is set low, for someone who had to be lifted up.') } },
  starchart: { w: 1.6, d: 0.12, h: 2.3, make(k, r) { k.box('#33455a', PLAIN, [0, 1.65, 0.04], [1.5, 1.05, 0.03]); for (let i = 0; i < 22; i++) k.add('blob', pale, PLAIN, [(r() - 0.5) * 1.35, 1.65 + (r() - 0.5) * 0.9, 0.06], [0.018, 0.018, 0.01]); for (let i = 0; i < 5; i++) k.box(brass, PLAIN, [(r() - 0.5) * 0.9, 1.65 + (r() - 0.5) * 0.6, 0.06], [0.3, 0.008, 0.01], [0, 0, r() * 3]); note(k, r, 0, 1.65, 0.1, 'A chart of the sky with one extra star, added in ink and named after a dog.', 'Constellations: the Kettle, the Ladder, the Aunt.') } },
  seamap: { w: 1.7, d: 0.12, h: 2.3, make(k, r) { k.box('#c9b98c', PLAIN, [0, 1.6, 0.04], [1.6, 1.1, 0.03]); for (let i = 0; i < 6; i++) k.add('blob', '#8f8a5c', PLAIN, [(r() - 0.5) * 1.3, 1.6 + (r() - 0.5) * 0.8, 0.055], [0.1 + r() * 0.2, 0.07 + r() * 0.13, 0.012]); for (let i = 0; i < 5; i++) k.box('#a04a38', PLAIN, [-0.6 + i * 0.26, 1.35 + i * 0.1 + r() * 0.1, 0.07], [0.16, 0.014, 0.01], [0, 0, 0.4]); note(k, r, 0, 1.6, 0.1, 'A route in red ink, out past the lighthouse and home again by supper.', 'The coastline has been redrawn seven times, each a little further in.') } },
  workbench: { w: 2.3, d: 0.9, h: 2.5, make(k, r) {
    k.group(0, 0, 0, 0, () => desk(k, 2.2, 0.85, 0.9)); for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.36; k.box(wood, PLAIN, [x, 2, 0.05], [0.05, 0.42, 0.05]); k.box(iron, PLAIN, [x, 2.2 - (i % 2) * 0.42, 0.06], [0.17 - (i % 3) * 0.04, 0.1 + (i % 2) * 0.12, 0.05]) } k.add('hull', tone(k, r), PLANKS, [0.3, 1.3, 0.45], [0.17, 0.26, 0.55], [0, east, 0]); k.box(wood, PLAIN, [0.3, 1.6, 0.45], [0.03, 0.7, 0.03]); k.box(pale, CLOTH, [0.46, 1.62, 0.45], [0.3, 0.5, 0.02]); rest(k, -0.75, 0.95, 0.4)
    note(k, r, 0.3, 1.4, 0.5, 'A toy boat, finished but for the name. The brush is still on the bench.', 'A chair leg, half turned. The other three are already fitted.')
  } },
  clockbench: { w: 1.9, d: 0.8, h: 2.5, make(k, r) { k.group(0, 0, 0, 0, () => desk(k, 1.8, 0.75, 0.85)); for (let i = 0; i < 7; i++) { const x = -0.75 + (i % 4) * 0.5, y = 1.6 + Math.floor(i / 4) * 0.55, s = 0.13 + r() * 0.1; k.add('tube', pick(r, [dark, brass, wood]), PLAIN, [x, y, 0.06], [s * 1.2, 0.08, s * 1.2], [east, 0, 0]); k.add('tube', pale, PLAIN, [x, y, 0.11], [s, 0.03, s], [east, 0, 0]); k.box(ink, PLAIN, [x, y + s * 0.3, 0.13], [0.02, s * 0.7, 0.01], [0, 0, r() * 6]) } for (let i = 0; i < 8; i++) k.add('ring', brass, PLAIN, [(r() - 0.5) * 1.4, 0.92, 0.2 + r() * 0.4], [0.05 + r() * 0.05, 0.05 + r() * 0.05, 0.1], [east, 0, 0]); note(k, r, 0, 1.75, 0.15, 'Seven clocks. They disagree, and always did.', 'Every hand points to a different birthday. The clockmaker’s is missing.') } },
  sewing: { w: 1.3, d: 0.7, h: 1.2, make(k, r) { k.group(0, 0, 0, 0, () => desk(k, 1.2, 0.6)); k.box(ink, PLAIN, [0.1, 0.89, 0.3], [0.5, 0.06, 0.22]); k.box(ink, PLAIN, [0.3, 1.02, 0.3], [0.1, 0.26, 0.12]); k.box(ink, PLAIN, [0.1, 1.15, 0.3], [0.48, 0.09, 0.11]); k.add('ring', brass, PLAIN, [0.4, 1.08, 0.3], [0.12, 0.12, 0.2], [0, east, 0]); k.box(tone(k, r), CLOTH, [-0.3, 0.62, 0.62], [0.5, 0.6, 0.03]); note(k, r, 0.05, 1.05, 0.38, 'A sail and a wedding dress, being made from the same bolt of cloth.', 'The needle is threaded in blue. A small sleeve waits underneath.') } },
  mannequin: { free: true, w: 0.8, d: 0.8, make(k, r) { k.add('stick', dark, PLAIN, [0, 0.45, 0], [0.04, 0.9, 0.04]); k.add('tube', dark, PLAIN, [0, 0.04, 0], [0.24, 0.07, 0.24]); k.add('ball', '#c4ad86', PLAIN, [0, 1.38, 0], [0.24, 0.32, 0.17]); k.add('cone', tone(k, r), PLAIN, [0, 0.95, 0], [0.42, 0.85, 0.36]); k.add('blob', dark, PLAIN, [0, 1.74, 0], [0.06, 0.08, 0.06]); note(k, r, 0, 1.4, 0.15, 'Pinned at the waist: “let out again”. And, lower down: “and again”.', 'It gave everyone a fright, the first dark evening. It does still.') } },
  loom: { free: true, w: 1.7, d: 1.3, make(k, r) { for (const x of [-0.75, 0.75]) for (const z of [-0.5, 0.5]) k.box(dark, PLANKS, [x, 0.8, z], [0.1, 1.6, 0.1]); for (const z of [-0.5, 0.5]) k.box(dark, PLANKS, [0, 0.8, z], [1.6, 0.1, 0.1]); k.box(dark, PLANKS, [0, 1.6, 0], [1.6, 0.1, 0.12]); for (let i = 0; i < 6; i++) k.box(k.pal[i % 3], PLAIN, [0, 0.86, -0.42 + i * 0.1], [1.3, 0.03, 0.095]); for (let i = 0; i < 14; i++) k.box(pale, PLAIN, [-0.6 + i * 0.092, 0.86, 0.3], [0.012, 0.015, 0.45]); note(k, r, 0, 0.95, 0, 'A blanket, half woven. The pattern is the harbour, seen from this window.', 'The shuttle stopped mid-row. The colour it carried is no longer made.') } },
  spinning: { free: true, w: 1.2, d: 0.8, make(k, r) { k.add('ring', wood, PLAIN, [-0.2, 0.75, 0], [0.45, 0.45, 0.5]); for (let i = 0; i < 4; i++) k.box(wood, PLAIN, [-0.2, 0.75, 0], [0.04, 0.85, 0.03], [0, 0, i * 0.785]); k.box(dark, PLANKS, [0.05, 0.42, 0], [1, 0.08, 0.2], [0, 0, 0.12]); k.box(dark, PLAIN, [0.45, 0.7, 0], [0.05, 0.55, 0.05]); k.add('ball', pale, PLAIN, [0.45, 1.05, 0], [0.13, 0.18, 0.13]); note(k, r, 0.4, 1, 0.1, 'A cloud of wool, waiting. A sea slug has claimed the warmest part.', 'The wheel turns by itself some nights. It is only the current. Probably.') } },
  easel: { free: true, w: 1, d: 0.9, make(k, r) { for (const x of [-0.3, 0.3]) k.box(wood, PLAIN, [x, 0.85, 0], [0.05, 1.75, 0.05], [-0.15, 0, x * -0.25]); k.box(wood, PLAIN, [0, 0.8, -0.3], [0.05, 1.7, 0.05], [0.25, 0, 0]); k.box(pale, PLAIN, [0, 1.2, 0.06], [0.85, 0.65, 0.04], [-0.15, 0, 0]); for (let i = 0; i < 5; i++) k.box(pick(r, faded), PLAIN, [(r() - 0.5) * 0.4, 1.02 + i * 0.09, 0.1 - i * 0.012], [0.35 + r() * 0.3, 0.085, 0.02], [-0.15, 0, 0]); note(k, r, 0, 1.25, 0.12, 'A seascape. The painter kept having to move the waterline up.', 'A portrait of nobody yet. Only the smile is finished.') } },
  canvases: { w: 1.5, d: 0.45, h: 1.1, make(k, r) { for (let i = 0; i < 5; i++) { const h = 0.6 + r() * 0.5; k.box(pick(r, [pale, ...faded]), PLAIN, [-0.45 + i * 0.22, h / 2, 0.12 + i * 0.05], [0.6 + r() * 0.3, h, 0.035], [-0.14, 0, 0]) } note(k, r, 0.2, 0.6, 0.38, 'Twelve paintings of the same window, one for each month.', 'Face to the wall: a very good painting of the sea, and one word on the back. “Enough.”') } },
  wheel: { free: true, w: 1.1, d: 1.1, make(k, r) { k.add('tube', '#8d7a68', PLAIN, [0, 0.12, 0], [0.45, 0.1, 0.45]); k.add('stick', iron, PLAIN, [0, 0.45, 0], [0.05, 0.7, 0.05]); k.add('tube', '#8d7a68', PLAIN, [0, 0.8, 0], [0.26, 0.06, 0.26]); k.add('taper', '#a88468', PLAIN, [0, 0.97, 0], [0.15, 0.28, 0.15], [Math.PI, 0, 0]); k.add('ring', '#a88468', PLAIN, [0, 1.11, 0], [0.14, 0.14, 0.2], [east, 0, 0]); note(k, r, 0, 1, 0, 'A pot, still on the wheel. The groove of a finger runs all the way round and does not end.', 'Clay went soft again in the first week. You could start over, if you liked.') } },
  nets: { w: 2.1, d: 0.35, h: 2.3, make(k, r) { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(rope, PLAIN, [-0.9 + i * 0.22, 1.35, 0.06 + r() * 0.05], [0.02, 1.5, 0.02], [0, 0, s * 0.35]); for (let i = 0; i < 6; i++) k.add('ball', pick(r, ['#a5674f', '#7f9a90', '#b89a62']), PLAIN, [-0.85 + i * 0.34, 0.75 + r() * 0.3, 0.15], [0.12, 0.12, 0.12]); note(k, r, 0, 1.3, 0.15, 'A net, mended so often that none of the first one is left.', 'Glass floats. They finally sank, all together, out of tact.') } },
  helm: { w: 1.4, d: 0.3, h: 2.4, make(k, r) { k.add('ring', dark, PLAIN, [0, 1.6, 0.12], [0.45, 0.45, 0.6]); for (let i = 0; i < 4; i++) k.box(wood, PLAIN, [0, 1.6, 0.12], [0.06, 1.25, 0.05], [0, 0, i * 0.785]); k.add('tube', brass, PLAIN, [0, 1.6, 0.17], [0.09, 0.06, 0.09], [east, 0, 0]); note(k, r, 0, 1.6, 0.22, 'The wheel of the Patience. She went down in the bath of a gentle summer afternoon.', 'Children steered this house for years. It has always held its course.') } },
  barrels: { w: 1.6, d: 0.9, h: 1.7, make(k, r) { for (const [x, y] of [[-0.42, 0.42], [0.42, 0.42], [0, 1.15]]) { if (y > 1 && r() < 0.4) continue; k.add('tube', wood, PLANKS, [x, y, 0.45], [0.38, 0.8, 0.38], [east, 0, 0]); for (const z of [0.2, 0.7]) k.add('tube', iron, PLAIN, [x, y, z], [0.4, 0.05, 0.4], [east, 0, 0]) } note(k, r, -0.42, 0.45, 0.9, 'Barrel of salt herring. They have been set free, after a fashion.', 'Cider, once. The hermit crabs are still talking about it.') } },
  crates: { w: 1.4, d: 0.9, h: 1.3, make(k, r) { for (let i = 0; i < 4; i++) k.box(pick(r, [wood, '#8d7350']), PLANKS, [-0.35 + (i % 2) * 0.68, 0.28 + (i > 1) * 0.55, 0.4 + r() * 0.08], [0.6, 0.52, 0.6], [0, (r() - 0.5) * 0.4, 0]); rest(k, -0.35, 1.1, 0.45); note(k, r, 0.33, 0.9, 0.75, 'Crates marked “fragile”, “very fragile” and “Aunt’s”.', 'Oranges, going by the smell of the wood. They floated off one by one.') } },
  ropes: { w: 1, d: 0.35, h: 2.3, make(k, r) { for (const x of [-0.25, 0.25]) { k.box(iron, PLAIN, [x, 2.05, 0.08], [0.05, 0.05, 0.16]); for (let i = 0; i < 2; i++) k.add('ring', rope, PLAIN, [x, 1.68, 0.1 + i * 0.05], [0.22, 0.36, 0.5]) } note(k, r, 0, 1.6, 0.2, 'Every knot has a paper tag with its name. One says only “good luck”.') } },
  press: { free: true, w: 1.3, d: 1.2, make(k, r) { for (const x of [-0.45, 0.45]) k.box(iron, PLAIN, [x, 0.9, 0], [0.13, 1.8, 0.2]); k.box(iron, PLAIN, [0, 1.75, 0], [1.05, 0.16, 0.24]); k.add('tube', brass, PLAIN, [0, 1.45, 0], [0.08, 0.5, 0.08]); k.box(ink, PLAIN, [0, 1.15, 0], [0.7, 0.1, 0.5]); k.box(wood, PLANKS, [0, 0.8, 0.15], [0.75, 0.1, 1]); k.box(pale, PLAIN, [0, 0.87, 0.35], [0.42, 0.01, 0.5], [0, 0.06, 0]); k.box(iron, PLAIN, [0.45, 1.45, 0.3], [0.05, 0.05, 0.7]); note(k, r, 0, 0.95, 0.4, 'The last front page: WATER RISES, FÊTE TO GO AHEAD.', 'Tomorrow’s paper. The weather is given as “yes”.') } },
  blackboard: { w: 2, d: 0.2, h: 2.4, make(k, r) { k.box(dark, PLANKS, [0, 1.6, 0.04], [1.9, 1.15, 0.05]); k.box('#2c3b36', PLAIN, [0, 1.6, 0.08], [1.75, 1, 0.03]); for (let i = 0; i < 5; i++) k.box('#b9c2ae', PLAIN, [-0.3 + r() * 0.1, 1.9 - i * 0.15, 0.1], [0.5 + r() * 0.6, 0.02, 0.01], [0, 0, 0.02]); note(k, r, 0, 1.6, 0.15, 'Today’s lesson: “How to float.” It has been underlined twice.', 'Sums, all correct, and a drawing of the teacher as a haddock.') } },
  school: { free: true, w: 2.2, d: 1.6, make(k, r) { for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.55], [0.55, 0.55]]) if (r() < 0.9) k.group(x, 0, z, (r() - 0.5) * 0.4, () => { k.box(wood, PLANKS, [0, 0.6, 0], [0.75, 0.06, 0.4], [0.12, 0, 0]); for (const s of [-0.3, 0.3]) k.box(iron, PLAIN, [s, 0.3, 0], [0.04, 0.6, 0.3]); k.box(wood, PLANKS, [0, 0.35, 0.38], [0.7, 0.05, 0.22]) }); note(k, r, -0.5, 0.72, 0.5, 'Carved under the lid: “I was here”. And beneath it, neater: “So was I”.', 'Four small desks. The one by the window is the most scribbled on.') } },
  barber: { free: true, w: 1, d: 1.1, make(k, r) { const c = tone(k, r); k.add('tube', iron, PLAIN, [0, 0.05, 0], [0.32, 0.1, 0.32]); k.add('tube', brass, PLAIN, [0, 0.3, 0], [0.08, 0.5, 0.08]); k.box(c, PLAIN, [0, 0.6, 0], [0.62, 0.16, 0.6]); k.box(c, PLAIN, [0, 1.02, -0.28], [0.58, 0.75, 0.13], [-0.18, 0, 0]); k.add('ball', c, PLAIN, [0, 1.5, -0.38], [0.18, 0.1, 0.08]); k.box(iron, PLAIN, [0, 0.25, 0.5], [0.4, 0.05, 0.2]); note(k, r, 0, 0.8, 0.1, 'Best chair on the street for gossip. Haircuts were extra.', 'A booster box for small heads. It has teeth marks.') } },
  mirror: { w: 1, d: 0.15, h: 2.3, make(k, r) { k.box(brass, PLAIN, [0, 1.6, 0.03], [0.9, 1.2, 0.05]); k.box('#8fa9a2', PLAIN, [0, 1.6, 0.06], [0.76, 1.05, 0.03]); k.box('#bdd0c2', PLAIN, [-0.12, 1.7, 0.08], [0.1, 0.9, 0.01], [0, 0, -0.4]); note(k, r, 0.1, 1.6, 0.12, 'The silver has gone from the mirror. It shows you the wall, which is honest of it.', 'Written in the corner in soap: “you look fine, hurry up”.') } },
  easelboard: { w: 1.8, d: 0.6, h: 1.9, make(k, r) { k.box(tone(k, r), PLANKS, [0, 0.5, 0.28], [1.7, 1, 0.5]); k.box(ink, PLAIN, [0, 1.35, 0.1], [1.5, 0.85, 0.05]); k.box(tone(k, r), CLOTH, [-0.6, 1.4, 0.35], [0.35, 0.9, 0.04]); k.box(tone(k, r), CLOTH, [0.6, 1.4, 0.35], [0.35, 0.9, 0.04]); k.box(tone(k, r), STRIPES, [0, 1.88, 0.3], [1.7, 0.2, 0.5]); for (const x of [-0.2, 0.15]) { k.add('ball', '#c9a878', PLAIN, [x, 1.2, 0.3], [0.09, 0.1, 0.09]); k.add('cone', pick(r, faded), PLAIN, [x, 1.05, 0.3], [0.12, 0.24, 0.12]) } note(k, r, 0, 1.25, 0.4, 'A puppet theatre. The prince has lost his strings and is taking it well.', 'The final act was always the storm. The children knew all the thunder.') } },
  dollhouse: { w: 1.2, d: 0.6, h: 1.7, make(k, r) { k.box(pale, PLANKS, [0, 0.6, 0.28], [1.1, 1.1, 0.5]); k.add('gable', tone(k, r), PLANKS, [0, 1.15, 0.28], [1.25, 0.5, 0.55]); for (const [x, y] of [[-0.3, 0.35], [0.3, 0.35], [-0.3, 0.85], [0.3, 0.85]]) k.box('#28403e', GLASS, [x, y, 0.52], [0.34, 0.34, 0.06]); note(k, r, 0, 0.8, 0.6, 'A doll’s house, made to match this one, down to the crooked window.', 'Inside the doll’s house there is a smaller doll’s house. Inside that, a snail.') } },
  horse: { free: true, w: 0.8, d: 1.3, make(k, r) { k.box(tone(k, r), PLAIN, [0, 0.62, 0], [0.24, 0.32, 0.8]); k.box(wood, PLAIN, [0, 1, 0.42], [0.18, 0.55, 0.22], [0.4, 0, 0]); k.box(wood, PLAIN, [0, 1.2, 0.58], [0.16, 0.2, 0.36], [0.5, 0, 0]); for (const a of [-0.12, 0.12]) { for (const b of [-0.3, 0.3]) k.box(wood, PLAIN, [a, 0.32, b], [0.06, 0.5, 0.06]); k.box(dark, PLAIN, [a, 0.06, 0], [0.06, 0.07, 1.15]) } note(k, r, 0, 1.1, 0.4, 'A rocking horse named Admiral. Undefeated.', 'One ear is missing, chewed off by three children in turn.') } },
  blocks: { free: true, w: 1.3, d: 1.2, make(k, r) { for (let i = 0; i < 11; i++) k.box(pick(r, faded), PLAIN, i < 4 ? [(i % 2) * 0.03, 0.17 + i * 0.22, 0] : [(r() - 0.5) * 1.1, 0.13, (r() - 0.5) * 1], [0.22, 0.22, 0.22], [0, r() * 1.5, 0]); note(k, r, 0, 0.95, 0, 'A tower of bricks. Nothing has knocked it over, and nothing would dare.', 'The bricks spell H, O, M. The other one is under the wardrobe.') } },
  drum: { free: true, w: 1.1, d: 1, make(k, r) { k.add('tube', tone(k, r), PLAIN, [-0.15, 0.35, 0], [0.4, 0.5, 0.4]); k.add('tube', pale, PLAIN, [-0.15, 0.61, 0], [0.39, 0.03, 0.39]); for (const y of [0.13, 0.57]) k.add('tube', brass, PLAIN, [-0.15, y, 0], [0.42, 0.05, 0.42]); k.add('cone', brass, PLAIN, [0.38, 0.18, 0.2], [0.18, 0.5, 0.18], [1.4, 0, 0.4]); note(k, r, -0.15, 0.68, 0, 'The harbour band practised here. The neighbours were very brave.', 'A drum with a patch. Beneath the patch, another patch.') } },
  aquarium: { w: 1.2, d: 0.6, h: 1.3, make(k, r) { k.group(0, 0, 0, 0, () => desk(k, 1.1, 0.55, 0.7)); k.box('#7ea79b', PLAIN, [0, 0.8, 0.28], [1, 0.08, 0.45]); for (const x of [-0.5, 0.5]) for (const z of [0.06, 0.5]) k.box(brass, PLAIN, [x, 1, z], [0.03, 0.5, 0.03]); for (const z of [0.06, 0.5]) k.box(brass, PLAIN, [0, 1.25, z], [1.02, 0.03, 0.03]); k.add('fan', '#8f6f8a', CORAL, [0.2, 0.84, 0.28], [0.3, 0.35, 0.3]); note(k, r, 0, 1.05, 0.4, 'A fish tank. The goldfish left on the first day and comes back to visit.', 'The aquarium won, in the end.') } },
  bicycle: { w: 1.8, d: 0.4, h: 1.15, make(k, r) { const c = tone(k, r); k.group(0, 0, 0.2, 0, () => { for (const x of [-0.55, 0.55]) k.add('ring', ink, PLAIN, [x, 0.36, 0], [0.34, 0.34, 0.25]); for (const [x, y, l, a] of [[-0.25, 0.55, 0.7, -0.6], [0.22, 0.52, 0.72, 0.65], [0.05, 0.78, 0.75, 1.57], [0.5, 0.65, 0.65, 0.2]]) k.box(c, PLAIN, [x, y, 0], [0.04, l, 0.04], [0, 0, a]); k.box(ink, PLAIN, [-0.35, 0.95, 0], [0.26, 0.07, 0.13]); k.box(iron, PLAIN, [0.42, 1, 0], [0.05, 0.05, 0.5]) }, null, [-0.12, 0]); note(k, r, 0, 0.75, 0.3, 'A bicycle, kept indoors “so it wouldn’t rust”.', 'The basket still holds the morning post. It is addressed to everyone.') } },
  letters: { w: 1.6, d: 0.45, h: 2.2, make(k, r) { k.box(dark, PLANKS, [0, 1.35, 0.04], [1.5, 1.4, 0.06]); for (let i = 0; i <= 4; i++) k.box(wood, PLANKS, [0, 0.68 + i * 0.34, 0.18], [1.5, 0.04, 0.3]); for (let i = 0; i <= 5; i++) k.box(wood, PLANKS, [-0.75 + i * 0.3, 1.35, 0.18], [0.04, 1.4, 0.3]); for (let i = 0; i < 20; i++) if (r() < 0.6) k.box(pick(r, [pale, '#cdbb92']), PLAIN, [-0.6 + (i % 5) * 0.3, 0.8 + Math.floor(i / 5) * 0.34, 0.22], [0.2, 0.14, 0.12 + r() * 0.1], [0, 0, (r() - 0.5) * 0.4]); note(k, r, 0, 1.4, 0.35, 'Undelivered letters. The pigeonhole marked “too sad” is the only empty one.', 'Every street in town, in pigeonholes. A small eel is sorting.') } },
  tools: { w: 1.4, d: 0.4, h: 2.2, make(k, r) { for (let i = 0; i < 5; i++) { const x = -0.55 + i * 0.27; k.box(wood, PLAIN, [x, 0.9, 0.16], [0.045, 1.75, 0.045], [-0.08, 0, (r() - 0.5) * 0.12]); if (i % 2) k.box(iron, PLAIN, [x, 0.14, 0.27], [0.22, 0.28, 0.04]); else for (let j = -2; j <= 2; j++) k.box(iron, PLAIN, [x + j * 0.045, 0.1, 0.27], [0.02, 0.24, 0.02]) } note(k, r, 0, 1.1, 0.25, 'A spade with a new handle and, before that, a new blade. Grandfather’s spade.', 'Seed packets, tucked behind the rake. Sea holly, it turned out, did very well.') } },
  ladder: { w: 1.2, d: 0.9, h: 3, make(k, r) { for (const x of [-0.25, 0.25]) k.box(wood, PLANKS, [x, 1.35, 0.42], [0.07, 2.75, 0.07], [-0.25, 0, 0]); for (let i = 0; i < 7; i++) if (r() < 0.85) k.box(wood, PLAIN, [0, 0.3 + i * 0.36, 0.69 - i * 0.09], [0.5, 0.05, 0.06]); note(k, r, 0, 1.5, 0.45, 'A ladder to the attic, where they moved everything. Then everyone.', 'Marks on the ladder, one for every day the water climbed a rung.') } },
  coats: { w: 1.4, d: 0.3, h: 2.1, make(k, r) { k.box(dark, PLANKS, [0, 1.85, 0.05], [1.3, 0.12, 0.06]); for (let i = 0; i < 4; i++) { k.box(brass, PLAIN, [-0.48 + i * 0.32, 1.82, 0.12], [0.04, 0.06, 0.12]); if (r() < 0.75) k.box(pick(r, faded), CLOTH, [-0.48 + i * 0.32, 1.35, 0.14], [0.26, 0.85, 0.05]) } for (let i = 0; i < 2; i++) for (const s of [-0.08, 0.08]) k.box(ink, PLAIN, [-0.3 + i * 0.55 + s, 0.16, 0.18], [0.12, 0.3, 0.2]); note(k, r, -0.16, 1.4, 0.2, 'Yellow oilskins, for keeping the sea off. They did try.', 'Boots by the door, toes out, ready to go.') } },
}

/** Households: what they did, the things no other home would have, and the things they might. */
export const trades = [
  ['fishing', ['nets', 'barrels', 'coats'], ['bed', 'stove', 'dining', 'jars', 'crates', 'ropes', 'seamap']],
  ['baking', ['oven', 'breadrack', 'counter'], ['dining', 'crates', 'bed', 'dresser', 'coats', 'clock']],
  ['music teaching', ['piano', 'cello', 'gramophone'], ['bookcase', 'armchair', 'rocker', 'plants', 'fireplace', 'sofa']],
  ['clock mending', ['clockbench', 'clock', 'globe'], ['bed', 'lowbooks', 'armchair', 'trunk', 'radio', 'writing']],
  ['dressmaking', ['sewing', 'mannequin', 'screen'], ['wardrobe', 'mirror', 'sofa', 'dresser', 'plants', 'trunk']],
  ['stargazing', ['telescope', 'starchart', 'writing'], ['bookcase', 'bed', 'globe', 'ladder', 'armchair', 'clock']],
  ['pottery', ['wheel', 'potshelf', 'sink'], ['oven', 'dining', 'plants', 'crates', 'rocker', 'potshelf']],
  ['painting', ['easel', 'canvases', 'mirror'], ['sofa', 'plants', 'bed', 'sink', 'screen', 'jars', 'birdcage']],
  ['raising a crowd of children', ['bunk', 'horse', 'blocks'], ['cot', 'dollhouse', 'dining', 'coats', 'lowbooks', 'trunk']],
  ['boat building', ['workbench', 'ropes', 'helm'], ['barrels', 'stove', 'tools', 'seamap', 'crates', 'bed']],
  ['teaching', ['blackboard', 'school', 'globe'], ['bookcase', 'coats', 'lowbooks', 'writing', 'radio', 'plants']],
  ['printing the newspaper', ['press', 'writing', 'letters'], ['bookcase', 'crates', 'armchair', 'clock', 'stove', 'radio']],
  ['shoe mending', ['shoerack', 'workbench', 'coats'], ['bed', 'stove', 'rocker', 'clock', 'trunk', 'birdcage']],
  ['cutting hair', ['barber', 'mirror', 'counter'], ['sofa', 'radio', 'remedies', 'sink', 'plants', 'coats']],
  ['weaving', ['loom', 'spinning', 'trunk'], ['fireplace', 'rocker', 'jars', 'bed', 'wardrobe', 'dresser']],
  ['delivering the post', ['letters', 'bicycle', 'coats'], ['dining', 'stove', 'bed', 'radio', 'seamap', 'armchair']],
  ['mixing remedies', ['remedies', 'counter', 'plants'], ['bookcase', 'writing', 'clock', 'aquarium', 'jars', 'armchair']],
  ['puppet shows', ['easelboard', 'drum', 'trunk'], ['sewing', 'bed', 'mirror', 'sofa', 'dollhouse', 'mannequin']],
  ['gardening', ['tools', 'plants', 'jars'], ['stove', 'dining', 'coats', 'rocker', 'fireplace', 'crates', 'sink']],
  ['retiring from the sea', ['helm', 'seamap', 'rocker'], ['bed', 'telescope', 'fireplace', 'radio', 'aquarium', 'trunk', 'bath']],
  ['taking in lodgers', ['bath', 'wardrobe', 'bunk'], ['dining', 'stove', 'nightstand', 'trunk', 'mirror', 'coats', 'sofa']],
]
