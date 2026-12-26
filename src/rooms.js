import * as THREE from 'three'
import { coralHues } from './coralShapes.js'
import { CLOTH, CORAL, Kit, PLAIN, PLANKS, PLASTER, SAND, STONE, STRIPES } from './kit.js'
import { album, family, PHOTO } from './memories.js'
import { brass, chair, dark, faded, iron, pale, pick, pieces, trades, wood } from './pieces.js'
import { graveyard } from './graves.js'
import { cemetery, random } from './world.js'

const silt = '#8a7a55', weed = '#5d7a45', east = Math.PI / 2
const shuffle = (r, list) => list.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1])
const at = (x, y, z, text) => ({ at: new THREE.Vector3(x, y, z), text })

// ---- the bare room, and what the sea did to it ----
function shell(k, r, { w, d, h, win }) {
  const wall = pick(r, ['#cdbf98', '#b9c0a5', '#c9a98a', '#a9b3ae', '#c7b27c', '#b58f7a', '#8fa3a0', '#a7a07a', '#b7a0a0', '#93a07c'])
  const trim = pick(r, [dark, dark, '#4c5f5c', '#6d4a3c', '#7c7a5c', '#8d8468']), finish = pick(r, [PLASTER, PLASTER, PLASTER, STRIPES, STONE, PLANKS])
  const rail = pick(r, [0, 0.9, 0.9, 1.25, 0.2]), ground = pick(r, ['boards', 'boards', 'checks', 'flags', 'bare']), corner = [pick(r, [-1, 1]), pick(r, [-1, 1])]
  // sand up to the skirting, with some of the old floor still showing
  k.box('#a08c62', SAND, [0, -0.1, 0], [w, 0.2, d])
  if (ground === 'boards') for (let i = 0; i < 11; i++) k.box(wood, PLANKS, [(r() - 0.5) * w * 0.85, 0.005 + r() * 0.02, (r() - 0.5) * d * 0.8], [0.2, 0.05, 1 + r() * 1.7], [(r() - 0.5) * 0.05, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12])
  if (ground === 'checks') { const c = pick(r, faded); for (let x = -w / 2 + 0.3; x < w / 2; x += 0.6) for (let z = -d / 2 + 0.3; z < d / 2; z += 0.6) if (r() < 0.55) k.box(Math.round((x + w / 2) / 0.6 + (z + d / 2) / 0.6) % 2 ? c : pale, PLAIN, [x, r() * 0.02, z], [0.57, 0.04, 0.57], [(r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.06]) }
  if (ground === 'flags') for (let i = 0; i < 20; i++) k.box(pick(r, ['#97897a', '#867d70', '#a59a86']), PLAIN, [(r() - 0.5) * w * 0.9, 0, (r() - 0.5) * d * 0.9], [0.6 + r() * 0.6, 0.05, 0.5 + r() * 0.5], [(r() - 0.5) * 0.05, r() * 0.3, 0])
  k.decay = () => 0.29
  k.box('#a08a68', PLANKS, [0, h + 0.1, 0], [w, 0.2, d])
  k.decay = () => 0.17
  k.box(wall, finish, [-w / 2 - 0.1, h / 2, 0], [0.2, h, d]); k.box(wall, finish, [w / 2 + 0.1, h / 2, 0], [0.2, h, d])
  k.box(wall, finish, [0, h / 2, -d / 2 - 0.1], [w, h, 0.2]); k.box(wall, finish, [0, h / 2, d / 2 + 0.1], [w, h, 0.2])
  if (rail) for (const [x, z, a, b] of [[-w / 2, 0, 0.1, d], [w / 2, 0, 0.1, d], [0, -d / 2, w, 0.1]]) { k.box(trim, PLANKS, [x, rail / 2, z], [a, rail, b]); k.box(wood, PLAIN, [x, rail + 0.02, z], [a + 0.07, 0.07, b + 0.07]) }
  const across = r() < 0.4, beams = 2 + Math.floor(r() * 3)
  for (let i = 0; i < beams; i++) { const t = (i + 0.5) / beams - 0.5; k.box(dark, PLANKS, across ? [0, h - 0.13, t * d] : [t * w, h - 0.13, 0], across ? [w, 0.24, 0.2] : [0.2, 0.26, d]) }
  if (r() < 0.35) for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(dark, PLANKS, [x * (w / 2 - 0.06), h / 2, z * (d / 2 - 0.06)], [0.2, h, 0.2])
  k.decay = null
  for (let i = 0, n = Math.floor(r() * 4); i < n; i++) {
    const x = (r() - 0.5) * w * 0.8
    if (Math.abs(x - win) > 1.35 && Math.abs(x) > 0.5) k.box(dark, PLANKS, [x, h * 0.42, -d * 0.28 + r() * d * 0.35], [0.17, h * 1.05, 0.14], [0.7 + r() * 0.4, pick(r, [0.6, -0.7, 2.4, -2.3]), 0.2]) // beams that came down, though not across the view
  }
  for (let i = 0, n = 8 + r() * 26; i < n; i++) { const s = 0.09 + r() * 0.17; k.box(pick(r, [wall, '#8d5a46', '#8d5a46']), STONE, [corner[0] * (w / 2 - 0.3 - r() * r() * 1.6), s * 0.4 + r() * 0.2, corner[1] * (d / 2 - 0.3 - r() * r() * 1.4)], [s * 1.8, s, s * 1.1], [r(), r() * 3, r()]) }
  // coral has moved in, in clumps
  for (let n = 1 + Math.floor(r() * 3); n--;) {
    const side = pick(r, [-1, 1]), z = (r() - 0.6) * d * 0.7, name = pick(r, ['staghorn', 'fan', 'table', 'brain', 'tubes']), hue = pick(r, coralHues), high = r() < 0.45 ? 0.8 + r() * (h - 1.7) : 0
    for (let i = 0; i < 6; i++) {
      const s = 0.25 + r() * 0.4, c = r() < 0.75 ? hue : pick(r, coralHues), form = r() < 0.7 ? name : pick(r, ['staghorn', 'brain', 'tubes'])
      if (high) k.add(form, c, CORAL, [side * (w / 2 - 0.02), high + (r() - 0.5) * 0.8, z + (r() - 0.5) * 1.1], [s * 0.75, s * 0.75, s * 0.75], [0, 0, side * 1.1])
      else k.add(form, c, CORAL, [side * (w / 2 - 0.2 - r() * 0.6), 0.02, z + (r() - 0.5) * 1.1], [s, s, s], [0, r() * 6, 0])
    }
  }
  // the window that lets the light in; the view is drawn by Interiors.jsx
  const drape = pick(r, faded), dressing = pick(r, ['curtains', 'curtains', 'one', 'shutters', 'bare'])
  for (const s of [-1, 1]) { k.box(pale, PLAIN, [win + s * 0.78, 1.85, -d / 2 + 0.06], [0.13, 1.56, 0.2]); k.box(pale, PLAIN, [win, 1.85 + s * 0.71, -d / 2 + 0.06], [1.7, 0.13, 0.2]) }
  k.box(pale, PLAIN, [win, 1.95, -d / 2 + 0.1], [1.44, 0.05, 0.06]); k.box(pale, PLAIN, [win, 1.62, -d / 2 + 0.1], [0.05, 0.84, 0.06], [0, 0, 0.03]); k.box(pale, PLAIN, [win, 1.05, -d / 2 + 0.15], [1.9, 0.09, 0.4])
  if (dressing === 'curtains' || dressing === 'one') { for (const s of dressing === 'one' ? [pick(r, [-1, 1])] : [-1, 1]) k.box(drape, CLOTH, [win + s * 1.02, 1.75 - r() * 0.15, -d / 2 + 0.2], [0.42, 1.85, 0.05]); k.box(dark, PLAIN, [win, 2.7, -d / 2 + 0.2], [2.6, 0.06, 0.06], [0, 0, (r() - 0.5) * 0.16]) }
  if (dressing === 'shutters') for (const s of [-1, 1]) k.box(drape, PLANKS, [win + s * 1.14, 1.85 - (s > 0 ? 0.05 : 0), -d / 2 + 0.12], [0.56, 1.5, 0.06], [0, s * -0.25, s > 0 ? 0.08 : 0])
  k.group(win - 0.7, 1.1, -d / 2 + 0.17, 0, () => k.rests.push(k.stack.at(-1).clone())) // the sill
  // the way out
  k.box(pale, STONE, [0, 1.25, d / 2 - 0.02], [1.6, 2.5, 0.1]); k.box(pick(r, faded), PLANKS, [0, 1.1, d / 2 - 0.08], [1.2, 2.2, 0.1]); k.add('ball', brass, PLAIN, [0.45, 1.1, d / 2 - 0.17], [0.06, 0.06, 0.06])
  // silt in the corners, weed between the boards, plaster on the floor
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [1, r() * 1.4 - 0.7]]) k.add('ball', silt, PLAIN, [x * w / 2, -0.05, z * d / 2], [0.6 + r() * 1.1, 0.12 + r() * 0.35, 0.6 + r() * 0.9])
  for (let i = 0; i < 30; i++) { const s = pick(r, [-1, 1]), side = r() < 0.5, x = side ? s * (w / 2 - 0.2 - r() * 0.4) : (r() - 0.5) * w, z = side ? (r() - 0.5) * d : -d / 2 + 0.2 + r() * 0.4; k.add('cone', pick(r, [weed, '#7a7a42', '#4a6650']), PLAIN, [x, 0.2, z], [0.035, 0.3 + r() * 0.7, 0.035], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5]) }
  for (let i = 0; i < 14; i++) k.box(pick(r, [wall, '#8d5a46']), PLAIN, [(r() - 0.5) * w * 0.9, 0.05, (r() - 0.5) * d * 0.9], [0.1 + r() * 0.16, 0.07, 0.08 + r() * 0.12], [0, r() * 3, 0])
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

/** Finds each thing a place of its own: against a wall that has room for it, or out on the floor. */
function arrange(k, r, { w, d, h, win }, wanted) {
  const taken = [{ x: 0, z: d / 2 - 1, w: 1.5, d: 2.1 }], tall = [], placed = []
  const clash = (a) => taken.some((b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 0.06 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + 0.06)
  for (const name of wanted) {
    const p = pieces[name]
    if (p.h > h) continue
    for (let tries = 0; tries < 90; tries++) {
      let spot, x, z, turn, side = 'floor'
      if (p.free) {
        x = (r() - 0.5) * (w - p.w - 0.5); z = (r() - 0.5) * (d - p.d - 0.5); turn = (r() - 0.5) * 1.2
        const c = Math.abs(Math.cos(turn)), s = Math.abs(Math.sin(turn))
        spot = { x, z, w: p.w * c + p.d * s, d: p.w * s + p.d * c }
        if (Math.abs(x) + spot.w / 2 > w / 2 - 0.1 || Math.abs(z) + spot.d / 2 > d / 2 - 0.1) continue
      } else {
        side = pick(r, ['back', 'left', 'right', 'left', 'right', 'front'])
        const along = side === 'back' || side === 'front', u = (r() - 0.5) * ((along ? w : d) - p.w - 0.25)
        if (side === 'back' && p.h > 1.05 && Math.abs(u - win) < p.w / 2 + 1.25) continue
        if (along) { const s = side === 'back' ? -1 : 1; x = u; z = s * (d / 2 - 0.08); turn = s < 0 ? 0 : Math.PI; spot = { x, z: s * (d / 2 - p.d / 2), w: p.w, d: p.d } }
        else { const s = side === 'left' ? -1 : 1; x = s * (w / 2 - 0.08); z = u; turn = -s * east; spot = { x: s * (w / 2 - p.d / 2), z, w: p.d, d: p.w } }
      }
      if (clash(spot)) continue
      taken.push(spot)
      if (side !== 'floor') tall.push({ side, u: side === 'back' || side === 'front' ? x : z, w: p.w, h: p.h })
      k.group(x, 0, z, turn, () => p.make(k, r))
      placed.push({ name, x, z, turn })
      break
    }
  }
  return { taken, tall, placed }
}

/** Hangs, stands and drops a family's photographs around their room. */
function scatter(k, r, { w, d, h, win }, { taken, tall }, shots) {
  const photos = [], walls = shuffle(r, ['back', 'left', 'right', 'left', 'right', 'front'])
  const put = (m, wide, shot, how) => photos.push({ m, wide, how, shot })
  const rests = shuffle(r, k.rests), hung = []
  shots.forEach((shot, i) => {
    let how = ['wall', 'stand', 'floor', 'wall', 'stand', 'floor', 'stand', 'floor'][i]
    if (how === 'stand' && !rests.length) how = 'floor'
    if (how === 'stand') {
      const m = rests.pop(), wide = 0.3 + r() * 0.08
      m.multiply(new THREE.Matrix4().makeTranslation(0, wide * 0.375 + 0.015, 0)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.16, (r() - 0.5) * 0.5, 0)))
      return put(m, wide, shot, how)
    }
    if (how === 'wall') for (let tries = 0; tries < 80; tries++) {
      const side = walls[tries % 6], along = side === 'back' || side === 'front', wide = 0.55 + r() * 0.3, y = 1.55 + r() * Math.min(0.5, h - 2.5), u = (r() - 0.5) * ((along ? w : d) - wide - 0.7)
      if (side === 'back' && Math.abs(u - win) < 1.4 + wide / 2) continue
      if (side === 'front' && Math.abs(u) < 0.95 + wide / 2) continue
      if (tall.some((t) => t.side === side && Math.abs(t.u - u) < (t.w + wide) / 2 + 0.05 && t.h > y - 0.35)) continue
      if (hung.some((o) => o.side === side && Math.abs(o.u - u) < 1)) continue
      hung.push({ side, u })
      const s = side === 'back' || side === 'left' ? -1 : 1
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, side === 'back' ? 0 : side === 'front' ? Math.PI : -s * east, (r() - 0.5) * 0.3, 'YXZ'))
      return put(m.setPosition(along ? u : s * (w / 2 - 0.1), y, along ? s * (d / 2 - (side === 'front' ? 0.04 : 0.1)) : u), wide, shot, how)
    }
    for (let tries = 0; tries < 200; tries++) { // on the floor, half in the sand
      const x = (r() - 0.5) * (w - 1.2), z = (r() - 0.5) * (d - 1.2)
      if (tries < 150 && taken.slice(1).some((b) => Math.abs(x - b.x) < b.w / 2 + 0.22 && Math.abs(z - b.z) < b.d / 2 + 0.22)) continue
      if (photos.some((p) => p.how === 'floor' && Math.hypot(p.m.elements[12] - x, p.m.elements[14] - z) < 0.6)) continue
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-east + 0.1 + r() * 0.08, (r() - 0.5) * 1.3, 0, 'YXZ'))
      return put(m.setPosition(x, 0.11, z), 0.42 + r() * 0.1, shot, 'floor')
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
  f.trade = trade
  k.notes = []; k.rests = []; k.pal = shuffle(r, faded).slice(0, 3)
  const size = tower ? { w: 7, d: 6.4, h: 9, win: 0.9 } : { w: 5.9 + r() * 2.7, d: 5.5 + r() * 2.1, h: 2.85 + r() * 0.95 }
  size.win ??= (r() - 0.5) * (size.w - 3.4)
  shell(k, r, size)
  let laid = { taken: [], tall: [], placed: [] }, curios
  if (tower) curios = belfry(k, r)
  else {
    // Neighbours in the same trade take a different run of the spare pieces, and every home has an heirloom from some other life.
    const turn = Math.floor(door.id / trades.length), names = Object.keys(pieces)
    const extra = [0, 1, 2, 3].map((i) => spare[(turn + i) % spare.length]), heirloom = names[(door.id * 13 + 7) % names.length]
    laid = arrange(k, r, size, [...new Set([...own, heirloom, ...extra, ...(r() < 0.4 ? ['nightstand'] : [])])])
    const seen = new Set()
    curios = k.notes.filter((n) => !seen.has(n.text) && seen.add(n.text)).slice(0, 4)
    for (let n = 1 + Math.floor(r() * 2); n--;) rug(k, r, (r() - 0.5) * size.w * 0.4, (r() - 0.5) * size.d * 0.4)
    lamp(k, r, (r() - 0.5) * size.w * 0.4, (r() - 0.5) * size.d * 0.35, size.h)
  }
  const { photos, pictures } = scatter(k, r, size, laid, album(f, r, 6 + Math.floor(r() * 3)))
  // Rooms stand far from the town. Each has its own spot, so the damp and damage differ in every one.
  const home = new THREE.Vector3(400 + door.id * 23.7, -30, (door.id % 7) * 31.3), { w, d, h, win } = size
  return {
    kind: trade, family: f.name, size, placed: laid.placed, geometry: k.geometry(), pictures, photos, curios, home,
    frame: new THREE.Matrix4().setPosition(home), pane: new THREE.Vector3(win, 1.85, -d / 2 + 0.05), start: [0, 1.6, d / 2 - 0.75], turn: 0,
    bounds: { x: [-w / 2 + 0.35, w / 2 - 0.35], y: [0.4, h - (h > 5 ? 2 : 0.4)], z: [-d / 2 + 0.42, d / 2 - 0.4] },
  }
}
