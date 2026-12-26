import * as THREE from 'three'
import { coralHues } from './coralShapes.js'
import { CORAL, Kit, PLAIN, PLANKS, SAND, STONE, TILES } from './kit.js'
import { family } from './memories.js'
import { trades } from './pieces.js'
import { cemetery, ground, random } from './world.js'

// The cemetery stands on a hill of its own, out past the harbour. The people in it are the grandparents
// of the families in the town: the same names, and dates that fit the photographs on their walls.
const pick = (r, list) => list[Math.floor(r() * list.length)]
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const pale = ['#a9a293', '#b3aa96', '#989487', '#a39c8a', '#8f8f84'], iron = '#3a4342', wood = '#7a5638', dark = '#54402f', silt = '#a08c62'
const east = Math.PI / 2
const sayings = [
  'Home before dark.', 'Gone out with the tide.', 'The kettle is still on.', 'Never once late for supper.', 'Loved the sea. Loved us more.', 'Asleep in the sound of the harbour.', 'Knew every knot but goodbye.', 'Left the gate open for you.',
  'A good neighbour on a steep street.', 'Told the same story, better each time.', 'Rests here. Had meant to paint the fence first.', 'The light in the window was always theirs.', 'Kind to gulls.', 'Said it would rain. It did.', 'Danced at every wedding.', 'Still has the best view in town.',
]
const born = (r, year) => ({ year, text: `${1 + Math.floor(r() * 28)} ${pick(r, months)} ${year}` })

/** Who lies in a family's plot, and what was carved for them. */
export function epitaph(id) {
  const f = family(id), r = random(id * 331 + 19), [trade] = trades[(id * 8 + 3) % trades.length]
  const elder = { name: f.elder.name, from: born(r, f.elder.born), to: born(r, Math.min(1957, f.elder.born + 65 + Math.floor(r() * 22))) }
  if (elder.to.year === 1957) elder.to.text = `${1 + Math.floor(r() * 28)} ${pick(r, months.slice(0, 7))} 1957` // before the water
  const people = [elder]
  if (r() < 0.45) { // buried beside someone
    const year = f.elder.born + Math.floor(r() * 7) - 3
    const names = f.elder.skirt ? ['Walter', 'Magnus', 'Ansel', 'Bruno', 'Edgar'] : ['Agnes', 'Edith', 'Clara', 'Ida', 'Sofia'] // husband and wife
    people.push({ name: pick(r, names), from: born(r, year), to: born(r, Math.min(1956, year + 58 + Math.floor(r() * 26))) })
  }
  const life = { 'retiring from the sea': 'A life at sea.', 'raising a crowd of children': 'A house full of children.', 'taking in lodgers': 'There was always a spare bed.' }[trade] ?? `A life of ${trade}.`
  return { family: f.name, people, words: r() < 0.3 ? life : sayings[(id * 7 + 3) % sayings.length] }
}

const W = 256, H = 256
/** Carves every inscription into one sheet. */
export function carve(stones) {
  const across = 8, canvas = document.createElement('canvas')
  canvas.width = W * across; canvas.height = H * Math.ceil(stones.length / across)
  const c = canvas.getContext('2d')
  c.textAlign = 'center'; c.fillStyle = '#000'
  stones.forEach((s, i) => {
    const x = (i % across) * W + W / 2, top = Math.floor(i / across) * H
    const line = (text, y, size, weight = 600) => {
      c.font = `${weight} ${size}px "Klee One", serif`
      const wide = c.measureText(text).width
      if (wide > W - 14) c.font = `${weight} ${Math.floor(size * (W - 14) / wide)}px "Klee One", serif`
      c.fillText(text, x, top + y)
    }
    if (s.lines) return s.lines.forEach((l, j) => line(l, H / 2 + (j - (s.lines.length - 1) / 2) * 62 + 16, 54, 700))
    line(s.family.toUpperCase(), 48, 42, 700)
    if (s.people.length === 1) { const [p] = s.people; line(p.name, 98, 42); line(p.from.text, 146, 31); line('to', 172, 22); line(p.to.text, 206, 31) }
    else s.people.forEach((p, j) => { line(p.name, 90 + j * 86, 34); line(`${p.from.year} – ${p.to.year}`, 124 + j * 86, 34) })
  })
  return { canvas, cell: (i, u, v) => [((i % across) + u) / across, 1 - (Math.floor(i / across) + 1 - v) * H / canvas.height] }
}

let cache
export const graveyard = () => (cache ??= build())
function build() {
  const k = new Kit(), r = random(404), stones = [], curios = []
  const level = (x, z) => { const p = new THREE.Vector3(x, 0, z).applyMatrix4(cemetery.frame); return ground(p.x, p.z) - cemetery.y }
  /** An inscription on the front of whatever is being built. */
  const inscribe = (who, x, y, z, w) => stones.push({ ...who, m: k.stack.at(-1).clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), w })
  const posy = (x, z, s = 1) => { // living flowers, of a sort
    const hue = pick(r, coralHues), kind = pick(r, ['staghorn', 'fan', 'tubes'])
    for (let i = 0; i < 4; i++) k.add(i ? kind : 'brain', i ? hue : pick(r, coralHues), CORAL, [x + (r() - 0.5) * 0.55 * s, 0, z + (r() - 0.5) * 0.35 * s], [0.3 * s, 0.34 * s, 0.3 * s], [0, r() * 6, 0])
  }
  const grass = (x, z, n, spread) => { for (let i = 0; i < n; i++) { const h = 0.2 + r() * 0.5; k.add('cone', pick(r, ['#5d7a45', '#7a7a42', '#4a6650']), PLAIN, [x + (r() - 0.5) * spread, h / 2 - 0.05, z + (r() - 0.5) * spread * 0.6], [0.03, h, 0.03], [(r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6]) } }

  // ---- the graves, in rows either side of the path ----
  const shape = {
    round(c, who) { k.box(c, PLAIN, [0, 0.45, 0], [0.86, 1.1, 0.17]); k.add('tube', c, PLAIN, [0, 1, 0], [0.43, 0.17, 0.43], [east, 0, 0]); inscribe(who, 0, 0.78, 0.09, 0.78) },
    pointed(c, who) { k.box(c, PLAIN, [0, 0.45, 0], [0.84, 1.2, 0.17]); k.add('gable', c, PLAIN, [0, 1.05, 0], [0.84, 0.46, 0.17]); inscribe(who, 0, 0.68, 0.09, 0.76) },
    cross(c, who) { k.box(c, PLAIN, [0, 0.35, 0], [0.86, 0.95, 0.4]); k.box(c, PLAIN, [0, 1.35, 0], [0.17, 1.2, 0.15]); k.box(c, PLAIN, [0, 1.5, 0], [0.68, 0.17, 0.15]); if (r() < 0.6) k.add('ring', c, PLAIN, [0, 1.5, 0], [0.26, 0.26, 0.5]); inscribe(who, 0, 0.42, 0.21, 0.76) },
    pillar(c, who) { k.box(c, PLAIN, [0, 0.42, 0], [0.9, 1.05, 0.6]); k.box(c, PLAIN, [0, 0.98, 0], [1, 0.1, 0.7]); k.add('taper', c, PLAIN, [0, 1.6, 0], [0.2, 1.2, 0.2]); k.add('ball', c, PLAIN, [0, 2.3, 0], [0.2, 0.2, 0.2]); inscribe(who, 0, 0.5, 0.31, 0.8) },
    tablet(c, who) { k.box(c, PLAIN, [0, 0.4, 0], [1, 0.95, 0.2]); k.box(c, PLAIN, [0, 0.92, 0], [1.12, 0.12, 0.28]); inscribe(who, 0, 0.46, 0.11, 0.82) },
  }
  let n = 0
  for (const z of [11.5, 8.3, 5.1, 1.9, -1.3, -4.5, -7.7]) for (const x of [-12.2, -9, -5.8, -2.7, 2.7, 5.8, 9, 12.2]) {
    if (Math.abs(x) > 8 && z === -1.3) continue // left open, for the reef
    const id = (n++ * 17 + 4) % 125, who = epitaph(id), c = pick(r, pale), fallen = r() < 0.1
    const px = x + (r() - 0.5) * 0.7, pz = z + (r() - 0.5) * 0.6, y = level(px, pz)
    k.group(px, y, pz, (r() - 0.5) * 0.3, () => {
      k.group(0, fallen ? 0.12 : -0.06 - r() * 0.2, fallen ? 0.5 : 0, 0, () => shape[fallen ? 'round' : pick(r, ['round', 'round', 'pointed', 'cross', 'pillar', 'tablet'])](c, who), null, fallen ? [-1.4, 0] : [(r() - 0.6) * 0.26, (r() - 0.5) * 0.24])
      if (!fallen && r() < 0.55) { k.add('ball', silt, SAND, [0, -0.06, 1.05], [0.55, 0.22, 0.95]); if (r() < 0.5) for (const s of [-1, 1]) k.box(c, PLAIN, [s * 0.56, 0.05, 1.05], [0.08, 0.2, 1.8], [0, (r() - 0.5) * 0.08, 0]) }
      if (r() < 0.6) posy(0.05, fallen ? 1.3 : 0.55, 0.7 + r() * 0.5)
      if (r() < 0.3) { k.add('taper', '#8b6a4c', PLAIN, [-0.38, 0.12, 0.42], [0.09, 0.2, 0.09], [Math.PI, 0, 0]); k.add('stick', '#d8cda8', PLAIN, [-0.38, 0.28, 0.42], [0.03, 0.18, 0.03]) }
      grass(0, 0.1, 5, 1.7)
    })
    const spoken = who.people.map((p) => `${p.name} ${who.family}, ${p.from.text} to ${p.to.text}.`).join(' ')
    curios.push({ at: new THREE.Vector3(px, y + (fallen ? 0.3 : 0.75), pz + (fallen ? -0.2 : 0.15)), text: `${spoken} “${who.words}”`, quiet: true })
  }

  // ---- the way in, the wall around, and flags along the path ----
  const wall = (x0, z0, x1, z1) => {
    const long = Math.hypot(x1 - x0, z1 - z0), steps = Math.round(long / 1.5), turn = Math.atan2(-(z1 - z0), x1 - x0)
    for (let i = 0; i < steps; i++) {
      if (r() < 0.13) continue // the sea has had some of it
      const t = (i + 0.5) / steps, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = 0.8 + r() * 0.5
      k.box(pick(r, ['#8d8778', '#9a917f', '#7f7c70']), STONE, [x, level(x, z) + h / 2 - 0.25, z], [long / steps + 0.06, h, 0.45], [0, turn, (r() - 0.5) * 0.08])
      if (r() < 0.3) k.box('#8d8778', STONE, [x + (r() - 0.5), level(x, z) + 0.1, z + 0.6 + r() * 0.4], [0.4, 0.26, 0.3], [r(), r() * 3, r()])
    }
  }
  wall(-15, 15, -2, 15); wall(2, 15, 15, 15); wall(-15, 15, -15, -17); wall(15, 15, 15, -17); wall(-15, -17, 15, -17)
  k.group(0, level(0, 15), 15, 0, () => {
    for (const s of [-1, 1]) { k.box('#9a917f', STONE, [s * 1.8, 1.25, 0], [0.7, 3, 0.7]); k.box('#a9a293', PLAIN, [s * 1.8, 2.8, 0], [0.9, 0.16, 0.9]); k.add('ball', '#a9a293', PLAIN, [s * 1.8, 3.1, 0], [0.3, 0.3, 0.3]) }
    k.add('arch', iron, PLAIN, [0, 2.75, 0], [1.75, 1.1, 0.5]); k.add('arch', iron, PLAIN, [0, 2.75, 0], [1.45, 0.75, 0.3]); for (let i = -3; i <= 3; i++) k.box(iron, PLAIN, [i * 0.42, 3.25 + 0.35 * Math.cos(i * 0.45), 0], [0.04, 0.6, 0.04])
    k.group(-1.4, 0, 0.1, 1.15, () => { for (let i = 0; i < 6; i++) k.box(iron, PLAIN, [0.1 + i * 0.24, 1, 0], [0.04, 1.9 - Math.abs(i - 2.5) * 0.06, 0.04]); for (const y of [0.35, 1.6]) k.box(iron, PLAIN, [0.7, y, 0], [1.3, 0.06, 0.05]) }, null, [0, -0.06]) // one gate stands open, one has come off
    k.group(1.9, 0.1, 1.1, 0.6, () => { for (let i = 0; i < 6; i++) k.box(iron, PLAIN, [i * 0.24, 0.05, 0], [0.04, 0.05, 1.8]); for (const z of [-0.6, 0.65]) k.box(iron, PLAIN, [0.6, 0.05, z], [1.3, 0.05, 0.06]) })
  })
  for (let z = 17; z > -10; z -= 1.15) if (r() < 0.72) { const x = (r() - 0.5) * 0.5; k.box(pick(r, ['#8d8778', '#a39a86']), PLAIN, [x, level(x, z) + 0.02, z], [1.3 + r() * 0.7, 0.1, 0.85], [(r() - 0.5) * 0.08, (r() - 0.5) * 0.3, (r() - 0.5) * 0.08]) }

  // ---- the chapel: a front wall, some of the sides, and not much sky kept out ----
  k.group(0, level(0, -14), -14, 0, () => {
    k.decay = (y) => 10.32 + (y - 1.7) / 3 // the sides and back, broken off unevenly
    for (const s of [-1, 1]) k.box('#978f7d', STONE, [s * 3.3, 1.7, 0], [0.45, 3.8, 4.8])
    k.box('#978f7d', STONE, [0, 2, -2.4], [7, 4.4, 0.45])
    k.decay = () => 0.16 // the front still stands
    for (const s of [-1, 1]) k.box('#a39a86', STONE, [s * 2.45, 2, 2.4], [2.1, 4.4, 0.5])
    k.box('#a39a86', STONE, [0, 3.65, 2.4], [2.9, 1.1, 0.5]); k.add('gable', '#a39a86', STONE, [0, 4.15, 2.4], [7.1, 2.8, 0.5]);
    k.decay = null
    k.add('arch', '#b3aa96', PLAIN, [0, 2.7, 2.62], [1.35, 1, 0.7]); k.add('ring', '#b3aa96', PLAIN, [0, 5.05, 2.66], [0.6, 0.6, 0.7]); k.add('tube', '#1b2524', PLAIN, [0, 5.05, 2.62], [0.52, 0.08, 0.52], [east, 0, 0]); for (let i = 0; i < 3; i++) k.box('#b3aa96', PLAIN, [0, 5.05, 2.7], [0.05, 1.05, 0.05], [0, 0, i * 1.047])
    for (const s of [-1, 1]) k.box('#a39a86', STONE, [s * 0.5, 7.2, 2.4], [0.24, 1.3, 0.4]); k.add('gable', '#6f5a4c', PLAIN, [0, 7.8, 2.4], [1.5, 0.5, 0.6]); k.add('taper', '#8a7440', PLAIN, [0, 7.2, 2.4], [0.24, 0.42, 0.24])
    for (let i = 0; i < 6; i++) k.box(dark, PLANKS, [(r() - 0.5) * 3, 0.1 + i * 0.05, (r() - 0.5) * 1.5], [0.16, 2.2 + r(), 0.16], [1.5, r() * 6, 0]) // the roof, on the floor
    for (let i = 0; i < 7; i++) k.box('#6f5a4c', TILES, [(r() - 0.5) * 5, 0.08, (r() - 0.5) * 3.4], [0.8 + r(), 0.12, 0.6 + r() * 0.6], [0.06, r() * 6, 0.05])
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { k.box(wood, PLANKS, [s * 1.6, 0.5, 0.9 - i * 1.4], [1.7, 0.08, 0.4], [0, 0, (r() - 0.5) * 0.15]); k.box(wood, PLANKS, [s * 1.6, 0.85, 0.68 - i * 1.4], [1.7, 0.4, 0.06]) }
    k.box('#b3aa96', PLAIN, [0, 0.5, -1.7], [1.5, 1, 0.6]); for (const x of [-0.5, -0.2, 0.35]) k.add('stick', '#e0d5b0', PLAIN, [x, 1.12, -1.7], [0.05, 0.26, 0.05])
    for (let i = 0; i < 24; i++) { const s = 0.15 + r() * 0.3; k.box('#978f7d', STONE, [(r() - 0.5) * 8, s * 0.3, 2.9 + r() * 1.6 * (Math.abs(i - 12) > 3 ? 1 : 0.2)], [s * 1.6, s, s], [r(), r() * 3, r()]) }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.add(pick(r, ['fan', 'staghorn', 'table', 'brain']), pick(r, coralHues), CORAL, [s * (3.4 + r() * 1), 0, 1.5 + r() * 2], [0.6 + r() * 0.7, 0.6 + r() * 0.7, 0.6 + r() * 0.7], [0, r() * 6, 0])
  })
  curios.push({ at: new THREE.Vector3(0, level(0, -14) + 1.2, -15.4), text: 'Three candles on the altar. The visitors’ book is open: the last entry only says “back soon.”' })

  // ---- in the middle, the stone put up for the town itself ----
  k.group(0, level(0, -9.4), -9.2, 0, () => {
    k.box('#a9a293', STONE, [0, 0.15, 0], [2.6, 0.4, 1.5]); k.box('#b3aa96', PLAIN, [0, 1.2, 0], [1.5, 1.8, 0.5]); k.box('#a9a293', PLAIN, [0, 2.15, 0], [1.75, 0.16, 0.7]); k.box(iron, PLAIN, [0, 2.75, 0], [0.09, 1.05, 0.09]); k.box(iron, PLAIN, [0, 2.95, 0], [0.7, 0.09, 0.09]); k.add('arch', iron, PLAIN, [0, 2.62, 0], [0.42, 0.42, 0.5], [Math.PI, 0, 0]); k.add('ring', iron, PLAIN, [0, 3.36, 0], [0.12, 0.12, 0.3])
    inscribe({ lines: ['THE TOWN', '1402', '1957'] }, 0, 1.25, 0.26, 1.35); posy(-0.9, 0.95, 1.3); posy(0.9, 0.95, 1.2)
  })
  curios.push({ at: new THREE.Vector3(0, level(0, -9.4) + 1.3, -8.9), text: 'The Town, 1402 to 1957. It was carved while the harbour was still dry. Nobody would say who ordered it.' })

  // ---- two reefs where the yews once stood, a bench by the path, a spade left standing ----
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * 1.9, x = s * 10.6 + Math.cos(a) * d * 1.3, z = -1.2 + Math.sin(a) * d, size = (0.75 - d * 0.22) * (0.7 + r() * 0.5)
    k.add(['staghorn', 'brain', 'fan', 'tubes', 'table'][Math.floor(a + s + 1) % 5], coralHues[Math.floor(a * 1.2 + s + 1) % coralHues.length], CORAL, [x, level(x, z), z], [size, size, size], [0, r() * 6, 0])
  }
  k.group(-3.4, level(-3.4, 13.3), 13.3, 0, () => { for (let i = 0; i < 3; i++) k.box(wood, PLANKS, [0, 0.48, -0.16 + i * 0.16], [1.7, 0.05, 0.13]); for (const y of [0.72, 0.92]) k.box(wood, PLANKS, [0, y, -0.27], [1.7, 0.14, 0.05]); for (const s of [-0.7, 0.7]) k.box(iron, PLAIN, [s, 0.35, -0.05], [0.07, 0.8, 0.5]) }, null, [0.03, 0.05])
  curios.push({ at: new THREE.Vector3(-3.4, level(-3.4, 13.3) + 0.75, 13.3), text: 'A bench, worn in two places, side by side.' })
  k.group(8.4, level(8.4, -11.6), -11.6, 0.4, () => { k.box(wood, PLAIN, [0, 0.95, 0], [0.05, 1.3, 0.05], [0.12, 0, 0.1]); k.box(wood, PLAIN, [-0.06, 1.6, 0.08], [0.26, 0.05, 0.05]); k.box(iron, PLAIN, [0.06, 0.2, -0.08], [0.25, 0.4, 0.04], [0.12, 0, 0.1]); k.add('ball', silt, SAND, [1.2, 0, 0], [0.9, 0.5, 0.7]) })
  curios.push({ at: new THREE.Vector3(8.4, level(8.4, -11.6) + 1, -11.6), text: 'A spade, a mound and no name. The gravedigger stopped here and went to help carry sandbags.' })
  // a small stone by the wall, for somebody smaller
  k.group(12.6, level(12.6, 13.2), 13.2, -0.2, () => { k.box('#b3aa96', PLAIN, [0, 0.25, 0], [0.56, 0.62, 0.13]); k.add('tube', '#b3aa96', PLAIN, [0, 0.56, 0], [0.28, 0.13, 0.28], [east, 0, 0]); inscribe({ lines: ['Biscuit', 'good dog'] }, 0, 0.42, 0.07, 0.5); k.add('ball', '#a5503e', PLAIN, [0.42, 0.06, 0.3], [0.1, 0.1, 0.1]) }, null, [-0.08, 0.05])
  curios.push({ at: new THREE.Vector3(12.6, level(12.6, 13.2) + 0.45, 13.3), text: 'Biscuit, a good dog. Someone has left a ball, and the tide keeps bringing it back.' })

  for (let i = 0; i < 26; i++) { // reef along the foot of the wall, growing in company
    const side = pick(r, [-1, 1]), z = -15 + Math.floor(r() * 5) * 6.5 + (r() - 0.5) * 3, x = side * (13.9 + (r() - 0.5) * 0.9), s = 0.4 + r() * 0.8, patch = Math.floor((z + 15) / 6.5 + (side + 1) * 3)
    k.add(['staghorn', 'fan', 'table', 'brain', 'tubes'][Math.abs(patch) % 5], coralHues[Math.abs(patch * 3) % coralHues.length], CORAL, [x, level(x, z), z], [s, s, s], [0, r() * 6, 0])
  }
  for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 28, z = (r() - 0.5) * 30; if (Math.abs(x) > 1.4) k.group(x, level(x, z), z, 0, () => grass(0, 0, 7, 1.1)) }
  return { geometry: k.geometry(), stones, curios }
}
