import * as THREE from 'three'
import { coralHues } from './coralShapes.js'
import { CLOTH, CORAL, Kit, PLAIN, PLANKS, PLASTER, SAND, STONE, STRIPES } from './kit.js'
import { album, family, PHOTO } from './memories.js'
import { brass, chair, dark, faded, iron, pale, pick, pieces, trades, wood } from './pieces.js'
import { leaf } from './buildings.js'
import { graveyard } from './graves.js'
import { cemetery, random } from './world.js'

const silt = '#8a7a55', weed = '#5d7a45', east = Math.PI / 2
const shuffle = (r, list) => list.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1])
const at = (x, y, z, text) => ({ at: new THREE.Vector3(x, y, z), text })

// ---- the plan of a house: a living room and kitchen in front, and the private rooms behind ----
const GAP = 1.2, HIGH = 2.3 // doorways between rooms
function layout(r, five) {
  const w = five ? 11 + r() * 1.2 : 9.3 + r() * 1.1, d = 8.7 + r() * 1.2, h = 2.95 + r() * 0.55, L = -w / 2, R = w / 2
  const mid = d / 2 - 4.5 - r() * 0.6, a = L + (five ? 5.9 : 5.3) + r() * 0.4, flip = r() < 0.5 ? -1 : 1, bath = 2.8 + r() * 0.3
  const cells = [{ use: 'living', x0: L, x1: a, z0: mid, z1: d / 2 }, { use: 'kitchen', x0: a, x1: R, z0: mid, z1: d / 2 }]
  const gaps = [{ a: 0, b: 1, axis: 'x', at: a, u: mid + 1 + r() * (d / 2 - mid - 2.6) }] // through the wall at x = a
  const back = (use, x0, x1) => cells.push({ use, x0, x1, z0: -d / 2, z1: mid }) - 1
  const way = (from, to) => { const lo = Math.max(cells[from].x0, cells[to].x0) + 0.8, hi = Math.min(cells[from].x1, cells[to].x1) - 0.8; gaps.push({ a: from, b: to, axis: 'z', at: mid, u: lo + r() * Math.max(0, hi - lo) }) }
  const side = (from, to) => gaps.push({ a: from, b: to, axis: 'x', at: Math.max(cells[from].x0, cells[to].x0), u: -d / 2 + 1 + r() * (mid + d / 2 - 2) })
  if (five) {
    const first = r() < 0.5, x1 = L + (first ? bath : 3.9), x2 = first ? x1 + 4 : x1 + bath
    way(0, back(first ? 'bathroom' : 'bedroom', L, x1)); const m = back(first ? 'bedroom' : 'bathroom', x1, x2)
    if (Math.min(a, x2) - x1 > 1.7) way(0, m); else side(2, m)
    way(1, back('workroom', x2, R))
  } else if (r() < 0.5) { way(0, back('bathroom', L, L + bath)); way(0, back('bedroom', L + bath, R)) }
  else { way(0, back('bedroom', L, R - bath)); side(2, back('bathroom', R - bath, R)) } // off the bedroom
  if (flip < 0) { // the same house, the other way round
    for (const c of cells) [c.x0, c.x1] = [-c.x1, -c.x0]
    for (const g of gaps) if (g.axis === 'x') g.at *= -1; else g.u *= -1
  }
  const front = r() < 0.5 ? -1 : 1
  for (const c of cells) {
    c.x = (c.x0 + c.x1) / 2; c.z = (c.z0 + c.z1) / 2; c.w = c.x1 - c.x0; c.d = c.z1 - c.z0
    c.street = c.z1 > d / 2 - 0.01 // whether its window is in the front wall
    c.win = c.use === 'living' ? c.x + front * (c.w / 2 - 1.35) : c.x + (r() - 0.5) * Math.max(0, c.w - 2.6)
    c.open = []
  }
  const door = cells[0].x - front * (cells[0].w / 2 - 1.1)
  // What each room must keep clear, by wall and distance along it, measured from the middle of the room.
  cells[0].open.push({ side: 'front', u: door - cells[0].x, way: true })
  for (const g of gaps) for (const i of [g.a, g.b]) { const c = cells[i]; c.open.push(g.axis === 'x' ? { side: g.at > c.x ? 'right' : 'left', u: g.u - c.z, inner: true } : { side: g.at > c.z ? 'front' : 'back', u: g.u - c.x, inner: true }) }
  return { w, d, h, cells, gaps, door }
}

/** Walls, floors and ceilings, and what the sea did to them. `open` houses have lost their roof. */
function shell(k, r, { w, d, h, cells, gaps, door }, open, { state, id, paint, worn }) {
  const trim = pick(r, [dark, dark, '#4c5f5c', '#6d4a3c', '#7c7a5c', '#8d8468']), hues = shuffle(r, ['#cdbf98', '#b9c0a5', '#c9a98a', '#a9b3ae', '#c7b27c', '#b58f7a', '#8fa3a0', '#a7a07a', '#b7a0a0', '#93a07c'])
  const broken = (y) => 10.36 + (y - (h - 0.9)) / 3
  k.box('#a08c62', SAND, [0, -0.1, 0], [w, 0.2, d])
  if (!open) {
    k.decay = () => 0.2
    k.box('#a08a68', PLANKS, [0, h + 0.1, 0], [w, 0.2, d])
    k.decay = null
    for (let i = 0, n = 5; i < n; i++) k.box(dark, PLANKS, [((i + 0.5) / n - 0.5) * w, h - 0.12, 0], [0.18, 0.24, d])
  }
  cells.forEach((c, i) => k.group(c.x, 0, c.z, 0, () => {
    const wet = c.use === 'bathroom', cook = c.use === 'kitchen', wall = hues[i], finish = wet ? PLASTER : pick(r, c.use === 'workroom' ? [PLANKS, STONE, PLASTER] : cook ? [PLASTER, PLASTER, PLANKS] : [PLASTER, PLASTER, STRIPES, STRIPES, PLANKS])
    const rail = wet ? 1.3 : pick(r, [0, 0.9, 0.9, 0.2]), panel = wet ? pick(r, ['#c9cfc0', '#b7c6c2', '#cfc4a8']) : trim
    c.wall = wall
    // floors
    const fw = c.w - 0.3, fd = c.d - 0.3
    if (wet || cook) { const t = wet ? 0.45 : 0.6, tone = pick(r, faded); for (let x = -fw / 2 + t / 2; x < fw / 2; x += t) for (let z = -fd / 2 + t / 2; z < fd / 2; z += t) if (r() < 0.62) k.box(Math.round((x + z + 50) / t) % 2 ? tone : pale, PLAIN, [x, r() * 0.015, z], [t - 0.03, 0.04, t - 0.03]) }
    else for (let n = 0; n < c.w * c.d * 0.45; n++) k.box(wood, PLANKS, [(r() - 0.5) * (fw - 0.2), 0.005 + r() * 0.015, (r() - 0.5) * (fd - 1.6)], [0.2, 0.05, 1 + r() * 0.6], [0, (r() - 0.5) * 0.04, 0])
    // four walls, each built around its doorways
    for (const side of ['back', 'front', 'left', 'right']) {
      const along = side === 'back' || side === 'front', s = side === 'back' || side === 'left' ? -1 : 1, long = along ? c.w : c.d, off = s * ((along ? c.d : c.w) / 2 - 0.05)
      const slab = (color, kind, u, y, len, high, thick, out = 0) => k.box(color, kind, along ? [u, y, off - s * out] : [off - s * out, y, u], along ? [len, high, thick] : [thick, high, len])
      let from = -long / 2
      const holes = c.open.filter((o) => o.side === side && (o.inner || o.way)).sort((p, q) => p.u - q.u)
      for (const o of [...holes, { u: long / 2 + GAP / 2 }]) {
        const to = o.u - GAP / 2, len = to - from
        if (len > 0.02) {
          k.decay = open ? broken : () => 0.15
          slab(wall, finish, from + len / 2, h / 2, len, h, 0.1)
          k.decay = null
          if (rail) { slab(panel, wet ? PLAIN : PLANKS, from + len / 2, rail / 2, len, rail, 0.05, 0.06); slab(wet ? trim : wood, PLAIN, from + len / 2, rail, len, 0.07, 0.08, 0.07) }
        }
        from = o.u + GAP / 2
      }
      for (const o of holes) { // lintel and frame; they are the last thing to go
        if (!open) slab(wall, finish, o.u, (h + HIGH) / 2, GAP, h - HIGH, 0.1)
        for (const e of [-1, 1]) slab(trim, PLANKS, o.u + e * (GAP / 2 + 0.03), HIGH / 2, 0.14, HIGH, 0.16)
        slab(trim, PLANKS, o.u, HIGH + 0.05, GAP + 0.24, 0.14, 0.16)
      }
    }
    // the window; the view through it is drawn by Interiors.jsx
    const win = c.win - c.x, drape = pick(r, faded), dressing = pick(r, wet ? ['bare', 'one'] : ['curtains', 'curtains', 'one', 'shutters', 'bare'])
    k.group(win, 0, (c.street ? 1 : -1) * c.d / 2, c.street ? Math.PI : 0, () => {
      for (const s of [-1, 1]) { k.box(pale, PLAIN, [s * 0.78, 1.85, 0.12], [0.13, 1.56, 0.2]); k.box(pale, PLAIN, [0, 1.85 + s * 0.71, 0.12], [1.7, 0.13, 0.2]) }
      k.box(pale, PLAIN, [0, 1.95, 0.16], [1.44, 0.05, 0.06]); k.box(pale, PLAIN, [0, 1.62, 0.16], [0.05, 0.84, 0.06], [0, 0, 0.03]); k.box(pale, PLAIN, [0, 1.05, 0.2], [1.8, 0.09, 0.34])
      if (dressing === 'curtains' || dressing === 'one') { for (const s of dressing === 'one' ? [pick(r, [-1, 1])] : [-1, 1]) k.box(drape, CLOTH, [s * 0.96, 1.72, 0.27], [0.36, 1.85, 0.05]); k.box(dark, PLAIN, [0, 2.66, 0.25], [2.3, 0.06, 0.06]) }
      if (dressing === 'shutters') for (const s of [-1, 1]) k.box(drape, PLANKS, [s * 1.08, 1.85, 0.16], [0.46, 1.5, 0.06], [0, s * -0.2, 0])
      if (!wet) k.group(-0.55, 1.1, 0.22, 0, () => k.rests.push(k.stack.at(-1).clone())) // the sill
    })
    // silt in the corners, weed between the boards, plaster on the floor
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.add('ball', silt, PLAIN, [x * (c.w / 2 - 0.1), -0.06, z * (c.d / 2 - 0.1)], [0.5 + r() * 0.5, 0.1 + r() * 0.2, 0.5 + r() * 0.5])
    for (let n = 0; n < 12; n++) { const s = pick(r, [-1, 1]), high = 0.2 + r() * 0.45; k.add('cone', pick(r, [weed, '#7a7a42', '#4a6650']), PLAIN, [s * (c.w / 2 - 0.2 - r() * 0.25), high / 2, (r() - 0.5) * (c.d - 0.6)], [0.03, high, 0.03], [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4]) }
    for (let n = 0; n < (open ? 16 : 5); n++) { const s = 0.09 + r() * (open ? 0.2 : 0.08); k.box(pick(r, [wall, '#8d5a46', '#8d5a46']), STONE, [(r() - 0.5) * (c.w - 0.7), s * 0.35, (r() - 0.5) * (c.d - 0.7)], [s * 1.7, s, s * 1.1], [r() * 0.5, r() * 3, r() * 0.5]) }
  }))
  // some inner doors still hang, pushed back against the current
  for (const g of gaps) if (r() < 0.55) { const e = pick(r, [-1, 1]), c = pick(r, faded); k.box(c, PLANKS, g.axis === 'x' ? [g.at + e * 0.56, HIGH / 2, g.u - GAP / 2 + 0.05] : [g.u - GAP / 2 + 0.05, HIGH / 2, g.at + e * 0.56], g.axis === 'x' ? [0.98, HIGH - 0.1, 0.07] : [0.07, HIGH - 0.1, 0.98]) }
  if (open) for (let i = 0; i < 4; i++) { const c = cells[i % 2 ? 0 : cells.length - 1]; k.box(dark, PLANKS, [c.x + (r() - 0.5) * (c.w - 2.8), 0.12 + (i > 1 ? 0.12 : 0), c.z + (r() - 0.5) * (c.d - 2.8)], [0.17, 1.7 + r() * 0.6, 0.14], [east, r() * 6, 0]) } // rafters, on the floor
  // the way out
pick(r, faded)
  k.box(pale, STONE, [door, 0.06, d / 2 - 0.05], [1.3, 0.12, 0.3])
  if (state === 'gone') k.group(door - 0.2, 0.05, d / 2 - 0.02, 0, () => { for (let i = 0; i < 2; i++) k.box(iron, PLAIN, [-0.38, 0.75 + i, -0.08], [0.1, 0.12, 0.05]) }) // only the hinges
  else k.group(door + 0.57, state === 'crooked' ? 0 : -0.16, d / 2 - 0.12, Math.PI + (state === 'crooked' ? 0.35 : 0), () => k.group(0, 0, 0, 0, () => leaf(k, paint, state === 'broken' || (state === 'crooked' && id % 2 === 0) ? 11 + id % 3 : null, dark), null, state === 'crooked' ? [0, -0.08] : null))
  // what has come down since: more in some homes than others
  const q = random(id * 193 + 3)
  for (const c of cells) for (let i = 0; i < Math.round(worn * 9); i++) {
    const s = 0.08 + q() * 0.16, x = c.x + (q() < 0.5 ? -1 : 1) * (c.w / 2 - 0.25 - q() * 0.5), z = c.z + (q() - 0.5) * (c.d - 0.8)
    if (i % 3) k.box(c.wall, PLASTER, [x, s * 0.18, z], [s * 2, s * 0.4, s * 1.5], [(q() - 0.5) * 0.2, q() * 3, (q() - 0.5) * 0.2])
    else k.box(wood, PLANKS, [x, 0.04, z], [0.12, 0.05, 0.5 + q() * 0.6], [0, q() * 3, 0])
  }
}
function lamp(k, r, x, z, h) {
  const style = Math.floor(r() * 4), drop = 0.45 + r() * 0.35, y = h - drop, c = pick(r, faded)
  k.box(iron, PLAIN, [x, h - drop / 2, z], [0.03, drop, 0.03])
  if (style === 0) { k.add('cone', c, PLAIN, [x, y - 0.05, z], [0.34, 0.26, 0.34]); k.add('ball', '#d8c58c', PLAIN, [x, y - 0.2, z], [0.1, 0.12, 0.1]) }
  if (style === 1) { k.add('ring', brass, PLAIN, [x, y, z], [0.4, 0.4, 0.4], [east, 0, 0]); for (let i = 0; i < 5; i++) k.add('stick', pale, PLAIN, [x + Math.cos(i * 1.257) * 0.4, y + 0.1, z + Math.sin(i * 1.257) * 0.4], [0.03, 0.18, 0.03]) }
  if (style === 2) k.add('ball', pick(r, [pale, c]), PLAIN, [x, y - 0.12, z], [0.28, 0.24, 0.28])
  if (style === 3) { k.add('tube', iron, PLAIN, [x, y + 0.02, z], [0.16, 0.05, 0.16]); k.add('tube', '#d8c58c', PLAIN, [x, y - 0.15, z], [0.12, 0.28, 0.12]); k.add('tube', iron, PLAIN, [x, y - 0.32, z], [0.16, 0.05, 0.16]) }
}
function rug(k, r, x, z) {
  const w = 1.5 + r() * 1.6, d = 1.2 + r() * 1.1, a = pick(r, faded), b = pick(r, k.pal), round = r() < 0.35
  k.group(x, 0, z, (r() - 0.5) * 0.8, () => [[1, 0.02, a], [0.82, 0.03, pale], [0.66, 0.04, b], [0.3, 0.05, a]].forEach(([s, y, c]) => (round ? k.add('tube', c, PLAIN, [0, y, 0], [d * 0.6 * s, 0.03, d * 0.6 * s]) : k.box(c, PLAIN, [0, y, 0], [w * s, 0.03, d * s]))))
}

// Too heavy, or fixed to the wall or the floor.
const firm = new Set(['fireplace', 'bath', 'toilet', 'sink', 'stove', 'oven', 'seamap', 'starchart', 'nets', 'blackboard', 'tools', 'mirror', 'coats', 'aquarium', 'helm', 'press'])
/** Finds each thing a place of its own: against a wall that has room for it, or out on the floor. Doorways stay clear. */
function arrange(k, r, cell, h, wanted, worn, q) {
  const { w, d, open, street, use } = cell, win = cell.win - cell.x, tall = [], placed = [], glass = street ? 'front' : 'back'
  const taken = open.map(({ side, u, inner }) => (!inner ? { x: u, z: d / 2 - 1.35, w: 1.5, d: 2.7 } : side === 'front' || side === 'back' ? { x: u, z: (side === 'front' ? 1 : -1) * (d / 2 - 0.5), w: 1.3, d: 1.1 } : { x: (side === 'right' ? 1 : -1) * (w / 2 - 0.5), z: u, w: 1.1, d: 1.3 }))
  const clash = (a) => taken.some((b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 0.06 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + 0.06)
  for (const name of wanted) {
    const p = pieces[name]
    if (p.h > h) continue
    for (let tries = 0; tries < 160; tries++) {
      let spot, x, z, turn, side = 'floor'
      if (p.free) {
        x = (r() - 0.5) * (w - p.w - 0.5); z = (r() - 0.5) * (d - p.d - 0.5); turn = (r() - 0.5) * 1.2
        const c = Math.abs(Math.cos(turn)), s = Math.abs(Math.sin(turn))
        spot = { x, z, w: p.w * c + p.d * s, d: p.w * s + p.d * c }
        if (Math.abs(x) + spot.w / 2 > w / 2 - 0.1 || Math.abs(z) + spot.d / 2 > d / 2 - 0.1) continue
      } else {
        side = pick(r, ['back', 'left', 'right', 'left', 'right', 'front'])
        const along = side === 'back' || side === 'front', u = (r() - 0.5) * ((along ? w : d) - p.w - 0.25)
        if (side === glass && p.h > 1.05 && Math.abs(u - win) < p.w / 2 + 1) continue
        if (along) { const s = side === 'back' ? -1 : 1; x = u; z = s * (d / 2 - 0.13); turn = s < 0 ? 0 : Math.PI; spot = { x, z: s * (d / 2 - p.d / 2), w: p.w, d: p.d } }
        else { const s = side === 'left' ? -1 : 1; x = s * (w / 2 - 0.13); z = u; turn = -s * east; spot = { x: s * (w / 2 - p.d / 2), z, w: p.d, d: p.w } }
      }
      if (clash(spot)) continue
      taken.push(spot)
      if (side !== 'floor') tall.push({ side, u: side === 'back' || side === 'front' ? x : z, w: p.w, h: p.h })
      // A leg gives way and the whole thing settles into the silt on that side.
      const sunk = !firm.has(name) && q() < worn * 0.55 ? (q() < 0.5 ? -1 : 1) * (0.05 + q() * 0.07) : 0
      k.group(x, -Math.abs(Math.sin(sunk)) * p.w * 0.38, z, turn, () => { p.make(k, r); if (sunk) k.add('ball', silt, PLAIN, [-Math.sign(sunk) * p.w * 0.42, Math.abs(Math.sin(sunk)) * p.w * 0.3, p.free ? 0 : p.d / 2], [p.w * 0.3, 0.13, p.d * 0.45]) }, null, sunk ? [0, sunk] : null)
      placed.push({ name, use, x: cell.x + x, z: cell.z + z, turn })
      break
    }
  }
  return { taken, tall, placed }
}

/** Hangs, stands and drops a family's photographs around their room. */
function scatter(k, r, h, rooms, shots) {
  const photos = [], walls = shuffle(r, ['back', 'left', 'right', 'left', 'right', 'front'])
  const put = (m, wide, shot, how) => photos.push({ m, wide, how, shot })
  const rests = shuffle(r, k.rests)
  shots.forEach((shot, i) => {
    const { cell, taken, tall, hung } = rooms[i % rooms.length], { w, d } = cell, win = cell.win - cell.x
    let how = ['wall', 'stand', 'floor', 'wall', 'stand', 'floor', 'stand', 'floor'][i]
    if (how === 'stand' && !rests.length) how = 'floor'
    if (how === 'stand') {
      const m = rests.pop(), wide = 0.3 + r() * 0.08
      m.multiply(new THREE.Matrix4().makeTranslation(0, wide * 0.375 + 0.015, 0)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.16, (r() - 0.5) * 0.5, 0)))
      return put(m, wide, shot, how)
    }
    if (how === 'wall') for (let tries = 0; tries < 80; tries++) {
      const side = walls[tries % 6], along = side === 'back' || side === 'front', wide = 0.55 + r() * 0.3, y = 1.55 + r() * Math.min(0.5, h - 2.5), u = (r() - 0.5) * ((along ? w : d) - wide - 0.7)
      if (side === (cell.street ? 'front' : 'back') && Math.abs(u - win) < 1.2 + wide / 2) continue
      if (cell.open.some((o) => o.side === side && Math.abs(u - o.u) < 0.85 + wide / 2)) continue
      if (tall.some((t) => t.side === side && Math.abs(t.u - u) < (t.w + wide) / 2 + 0.05 && t.h > y - 0.35)) continue
      if (hung.some((o) => o.side === side && Math.abs(o.u - u) < 1)) continue
      hung.push({ side, u })
      const s = side === 'back' || side === 'left' ? -1 : 1
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, side === 'back' ? 0 : side === 'front' ? Math.PI : -s * east, (r() - 0.5) * 0.3, 'YXZ'))
      return put(m.setPosition(cell.x + (along ? u : s * (w / 2 - 0.19)), y, cell.z + (along ? s * (d / 2 - 0.19) : u)), wide, shot, how)
    }
    for (let tries = 0; tries < 200; tries++) { // on the floor, half in the sand
      const x = (r() - 0.5) * (w - 1.2), z = (r() - 0.5) * (d - 1.2)
      if (tries < 150 && taken.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.22 && Math.abs(z - b.z) < b.d / 2 + 0.22)) continue
      if (photos.some((p) => p.how === 'floor' && Math.hypot(p.m.elements[12] - cell.x - x, p.m.elements[14] - cell.z - z) < 0.6)) continue
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-east + 0.1 + r() * 0.08, (r() - 0.5) * 1.3, 0, 'YXZ'))
      return put(m.setPosition(cell.x + x, 0.11, cell.z + z), 0.42 + r() * 0.1, shot, 'floor')
    }
  })
  const position = [], normal = [], pic = [], cells = photos.length, p = new THREE.Vector3(), n = new THREE.Vector3()
  photos.forEach((photo, i) => {
    const { m, wide, how } = photo, tall = wide * PHOTO.h / PHOTO.w
    k.group(0, 0, 0, 0, () => {
      k.stack[k.stack.length - 1] = m
      if (how === 'floor') return void (r() < 0.4 && k.box(pick(r, [dark, brass]), PLAIN, [0, 0, -0.012], [wide + 0.07, tall + 0.07, 0.02]))
      const c = pick(r, [dark, brass, wood, iron, pale]), t = how === 'wall' ? 0.06 : 0.03
      for (const s of [-1, 1]) { k.box(c, PLAIN, [s * (wide + t) / 2, 0, 0.01], [t, tall + t * 2, 0.04]); k.box(c, PLAIN, [0, s * (tall + t) / 2, 0.01], [wide, t, 0.04]) }
    })
    n.set(0, 0, 1).transformDirection(m)
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      p.set((a - 0.5) * wide, (b - 0.5) * tall, 0.012).applyMatrix4(m)
      position.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); pic.push(a, 1 - (i + 1 - b) / cells)
    }
    photo.at = new THREE.Vector3().setFromMatrixPosition(m)
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); geometry.setAttribute('aPic', new THREE.Float32BufferAttribute(pic, 2))
  return { photos: photos.map(({ at, wide, how, shot }) => ({ at, wide, how, shot })), pictures: geometry }
}

function belfry(k, r) {
    for (let i = 0; i < 18; i++) { const a = 2.15 + i * 0.36; k.box(pick(r, ['#a99c86', '#998c78']), STONE, [Math.cos(a) * 2.5, 0.2 + i * 0.42, Math.sin(a) * 2.2], [1.5, 0.22, 0.75], [0, -a, 0]) }
    k.box(iron, PLAIN, [0.02, 5.6, 0], [0.06, 5.2, 0.06]); k.add('taper', brass, PLAIN, [0, 7.4, 0], [1, 1.5, 1]); k.add('ball', '#7b5c26', PLAIN, [0, 6.6, 0], [0.22, 0.26, 0.22]); k.box(dark, PLANKS, [0, 8.4, 0], [6.8, 0.4, 0.4])
    for (let i = 0; i < 5; i++) k.add('ring', '#a08a60', PLAIN, [0.02, 0.08 + i * 0.06, 0.1], [0.36 - i * 0.03, 0.36 - i * 0.03, 0.6], [east, 0, 0])
    k.box(iron, PLAIN, [0.02, 1.8, 0], [0.05, 3, 0.05]); k.group(-2.4, 0, 1.45, 0, () => { k.box(wood, PLANKS, [0, 0.8, 0.35], [0.9, 0.09, 0.7]); k.box(dark, PLAIN, [0, 0.4, 0.35], [0.12, 0.8, 0.12]) }); k.add('taper', brass, PLAIN, [-2.4, 0.95, 1.8], [0.12, 0.2, 0.12]); k.box('#7e4f3c', PLAIN, [-2.15, 0.88, 1.9], [0.24, 0.07, 0.32], [0, 0.4, 0]); chair(k, -1.5, 2, -1.7)
    return [at(0.02, 1.7, 0, 'The bell rope. The knot at the end has been retied for shorter and shorter arms.'), at(-2.25, 1, 1.85, 'The ringer’s book. Every hour ticked, including forty-one after the water came.')]
}

/** What lies behind a door: one family's home, never the same as another, always the same for that door. */
export function furnish(door) {
  if (door.kind === 'tram') return {
    kind: 'tram', inPlace: true, frame: door.frame, start: [-0.2, 2.2, 0.15], turn: -Math.PI / 2,
    bounds: { x: [-0.75, 0.75], y: [1.95, 2.7], z: [-2.7, 3] },
    curios: [at(0.05, 2.86, -3.45, 'The route board: Harbour, Market, Fountain, Bell. Somebody has chalked “Lighthouse” underneath.'), at(0.62, 1.52, 0.1, 'An umbrella, left on the seat. It must have seemed such a small thing to lose.')],
  }
  if (door.kind === 'cemetery') {
    const { geometry, curios } = graveyard()
    return {
      kind: 'cemetery', inPlace: true, solid: geometry, frame: cemetery.frame, start: [0, 2, 19.5], turn: 0, pace: 2.2, reach: 45, curios,
      bounds: { x: [-14, 14], y: [0.9, 7], z: [-13.2, 20] },
    }
  }
  const r = random(door.id * 977 + 13), k = new Kit(), tower = door.kind === 'bell'
  const f = family(door.id), [trade, own, spare] = trades[door.kind === 'workshop' ? 9 : (door.id * 8 + 3) % trades.length]
  f.trade = door.kind === 'bell' ? 'ringing the bell' : trade
  k.notes = []; k.rests = []; k.pal = shuffle(r, faded).slice(0, 3)
  const plan = tower ? tall() : layout(r, r() < 0.6), { w, d, h, cells } = plan
  // Some homes got off lightly. The ones without a roof never do.
  const q = random(door.id * 59 + 21), worn = door.open ? 0.8 + q() * 0.2 : 0.2 + q() * 0.7
  shell(k, r, plan, door.open, { ...door, worn })
  let curios, placed = []
  const laid = cells.map((cell) => ({ cell, taken: [], tall: [], hung: [] }))
  if (tower) curios = belfry(k, r)
  else {
    curios = []
    const wanted = share(r, door.id, own, spare, f, cells)
    laid.forEach((l) => k.group(l.cell.x, 0, l.cell.z, 0, () => {
      const { cell } = l, before = k.rests.length
      k.notes = []
      const got = arrange(k, r, cell, h, wanted[cell.use], worn, q)
      l.taken = got.taken; l.tall = got.tall; placed.push(...got.placed)
      if (cell.use === 'bathroom') k.rests.length = before // nobody keeps photographs by the bath
      if (k.notes.length) curios.push(pick(r, k.notes))
      if (cell.use === 'living' || cell.use === 'bedroom') rug(k, r, (r() - 0.5) * 0.8, (r() - 0.5) * 0.6)
      if (!door.open) lamp(k, r, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8, h)
      if (r() < 0.45) for (let tries = 0; tries < 40; tries++) { // a small reef in whichever corner was free
        const x = pick(r, [-1, 1]) * (cell.w / 2 - 0.6), z = (r() - 0.5) * (cell.d - 1.2)
        if (l.taken.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.5 && Math.abs(z - b.z) < b.d / 2 + 0.5)) continue
        const form = pick(r, ['staghorn', 'fan', 'brain', 'tubes']), hue = pick(r, coralHues)
        for (let i = 0; i < 9; i++) { const a = r() * 6.3, q = Math.sqrt(r()) * 0.42, s = 0.42 - q * 0.5 + r() * 0.1; k.add(r() < 0.7 ? form : 'brain', r() < 0.7 ? hue : pick(r, coralHues), CORAL, [x + Math.cos(a) * q, 0.01, z + Math.sin(a) * q], [s, s, s], [0, r() * 6, 0]) }
        l.taken.push({ x, z, w: 0.9, d: 0.9 })
        break
      }
    }))
  }
  const hang = tower ? laid : ['living', 'bedroom', 'living', 'kitchen', 'workroom'].map((use) => laid.find((l) => l.cell.use === use)).filter(Boolean)
  // The sea has been at all of them. A few came through it well; most have not.
  const shots = album(f, r, 6 + Math.floor(r() * 3)).map((s) => { const luck = q(); return { ...s, rot: luck < 0.16 ? 0.12 + q() * 0.15 : 0.36 + q() * 0.34 + worn * 0.2 } })
  const { photos, pictures } = scatter(k, r, h, hang, shots)
  // Rooms stand far from the town. Each has its own spot, so the damp and damage differ in every one.
  const home = new THREE.Vector3(400 + door.id * 23.7, -30, (door.id % 7) * 31.3), top = h - (h > 5 ? 2 : 0.4)
  // Where a swimmer can be: inside a room, or in the middle of a doorway.
  const areas = cells.map((c) => ({ x: [c.x0 + 0.38, c.x1 - 0.38], z: [c.z0 + 0.4, c.z1 - 0.4], y: [0.4, top] }))
  const ways = plan.gaps.map((g) => ({ rooms: [g.a, g.b], at: new THREE.Vector3(g.axis === 'x' ? g.at : g.u, 1.5, g.axis === 'x' ? g.u : g.at), x: g.axis === 'x' ? [g.at - 0.6, g.at + 0.6] : [g.u - 0.3, g.u + 0.3], z: g.axis === 'x' ? [g.u - 0.3, g.u + 0.3] : [g.at - 0.6, g.at + 0.6], y: [0.4, 1.95] }))
  return {
    kind: trade, family: f.name, open: !!door.open, worn, size: { w, d, h }, cells, areas, ways, placed, geometry: k.geometry(), pictures, photos, curios, home,
    gap: door.state === 'whole' ? null : { at: new THREE.Vector3(plan.door, 1.16, d / 2 - 0.02), street: true, gap: true }, // the street, seen through what is left of the front door
    panes: cells.map((c) => ({ at: new THREE.Vector3(c.win, 1.85, c.street ? d / 2 - 0.12 : -d / 2 + 0.12), street: c.street })),
    frame: new THREE.Matrix4().setPosition(home), start: [plan.door, 1.6, d / 2 - 0.85], turn: 0,
    bounds: { x: [-w / 2 + 0.38, w / 2 - 0.38], y: [0.4, top], z: [-d / 2 + 0.4, d / 2 - 0.4] },
  }
}

/** The bell tower is one tall room. */
function tall() {
  const cell = { use: 'tower', x0: -3.5, x1: 3.5, z0: -3.2, z1: 3.2, x: 0, z: 0, w: 7, d: 6.4, win: 0.9, street: false, open: [{ side: 'front', u: 0 }] }
  return { w: 7, d: 6.4, h: 9, cells: [cell], gaps: [], door: 0 }
}

// Some things only make sense in one room, whatever the family's trade.
const belongs = { bed: 'bedroom', bunk: 'bedroom', cot: 'bedroom', wardrobe: 'bedroom', nightstand: 'bedroom', stove: 'kitchen', oven: 'kitchen', sink: 'kitchen', dining: 'kitchen', dresser: 'kitchen', breadrack: 'kitchen', bath: 'bathroom', toilet: 'bathroom', washstand: 'bathroom', towels: 'bathroom' }
const cosy = ['armchair', 'sofa', 'rocker', 'fireplace', 'clock', 'bookcase', 'lowbooks', 'radio', 'gramophone', 'birdcage', 'aquarium', 'plants', 'globe', 'piano', 'seamap']
/** Decides which room everything goes in, most needed first. */
function share(r, id, own, spare, f, cells) {
  const lists = { living: [], kitchen: [own.includes('oven') ? 'oven' : 'stove', 'sink', 'dining'], bedroom: [f.kids.length > 2 ? 'bunk' : 'bed', 'wardrobe', 'nightstand'], bathroom: ['bath', 'toilet', 'washstand', 'towels'], workroom: [] }
  const shop = cells.some((c) => c.use === 'workroom') ? 'workroom' : 'living', turn = Math.floor(id / trades.length)
  lists.living.push(id % 2 ? 'sofa' : 'armchair', ['fireplace', 'bookcase', 'fireplace', 'clock', 'radio'][id % 5])
  for (const name of own) lists[belongs[name] ?? shop].push(name)
  for (let i = 0; i < 4; i++) { const name = spare[(turn + i) % spare.length]; lists[belongs[name] ?? (cosy.includes(name) ? 'living' : shop)].push(name) }
  for (const name of shuffle(r, cosy).slice(0, 3)) lists.living.push(name)
  lists.kitchen.push(...shuffle(r, ['dresser', 'jars', 'counter', 'clock', 'potshelf', 'coats']).slice(0, 3))
  lists.bedroom.push(...shuffle(r, ['trunk', 'mirror', 'screen', 'lowbooks', 'rocker', 'writing', ...(f.kids.length > 1 ? ['dollhouse', 'horse', 'blocks', 'cot'] : [])]).slice(0, 3))
  if (shop === 'workroom') lists.workroom.push(...shuffle(r, ['crates', 'tools', 'barrels', 'coats', 'ladder', 'bicycle', 'trunk']).slice(0, 2))
  for (const key in lists) lists[key] = [...new Set(lists[key])]
  return lists
}

/** The room a point is in, or the nearest one. */
export const roomAt = (areas, p) => {
  const off = (a) => Math.hypot(Math.max(a.x[0] - p.x, 0, p.x - a.x[1]), Math.max(a.z[0] - p.z, 0, p.z - a.z[1]))
  return areas.reduce((best, a, i) => (off(a) < off(areas[best]) ? i : best), 0)
}
/** The way from one room to another: line up in front of each doorway, then go straight through it. */
export function route({ areas, ways }, from, to) {
  const start = roomAt(areas, from), end = roomAt(areas, to), came = { [start]: null }, queue = [start], path = []
  while (queue.length && !(end in came)) {
    const here = queue.shift()
    for (const w of ways) if (w.rooms.includes(here)) { const next = w.rooms[0] === here ? w.rooms[1] : w.rooms[0]; if (!(next in came)) { came[next] = [here, w]; queue.push(next) } }
  }
  for (let i = end; came[i]; i = came[i][0]) {
    const { at, x, z } = came[i][1], axis = x[1] - x[0] > z[1] - z[0] ? 'x' : 'z', s = Math.sign((areas[i][axis][0] + areas[i][axis][1]) / 2 - at[axis])
    const before = at.clone(), after = at.clone()
    before[axis] -= s * 0.75; after[axis] += s * 0.75
    path.unshift(before, after)
  }
  return path
}
