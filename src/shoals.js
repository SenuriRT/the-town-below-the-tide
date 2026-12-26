import * as THREE from 'three'
import { doors, holes } from './buildings.js'
import { reefs } from './Coral.jsx'
import { graveyard } from './graves.js'
import { thickets } from './Meadow.jsx'
import { createLanes, TIGHT } from './lanes.js'
import { boulders } from './Sea.jsx'
import { town } from './Town.jsx'
import { beside, bridges, cemetery, ground, random, streetX, wide } from './world.js'

// How the animals live: they follow the streets, alleys and open houses, bolt when something large comes close, and hide until it has gone.
// Nothing in here draws anything; Creatures.jsx does that.

/**
 * size, n: how big, and how many together. shy: how near you can come. calm, dash: swimming speeds.
 * loose: how spread out they swim. up: height above the sand.
 * hide: reef = in among the coral, down in the grass, or behind a barrel, wall = round the back of a house, away = off down the street,
 *       sand = under it, shell = inside it, rise = up and off.
 */
export const kinds = {
  minnow: { size: 0.3, n: [15, 28], shy: 6, calm: 0.9, dash: 6.5, loose: 1.3, up: [1.1, 2.1], hide: 'reef' },
  damsel: { size: 0.36, n: [7, 12], shy: 5.5, calm: 0.6, dash: 5.2, loose: 1.1, up: [0.9, 1.6], hide: 'reef' },
  butterfly: { size: 0.42, n: [2, 5], shy: 6, calm: 0.7, dash: 5, loose: 0.8, up: [0.7, 1.6], hide: 'reef' },
  puffer: { size: 0.46, n: [1, 2], shy: 4.5, calm: 0.35, dash: 2.4, loose: 0.6, up: [0.6, 1.4], hide: 'reef' },
  mackerel: { size: 0.62, n: [14, 22], shy: 8, calm: 1.9, dash: 8, loose: 1.5, up: [2.6, 4], hide: 'away' },
  bream: { size: 0.85, n: [3, 6], shy: 7.5, calm: 0.8, dash: 6, loose: 1.3, up: [1.1, 2.6], hide: 'wall' },
  grouper: { size: 1.7, n: [1, 1], shy: 7, calm: 0.5, dash: 4.6, loose: 0, up: [0.9, 1.5], hide: 'wall' },
  ray: { size: 1.4, n: [1, 2], shy: 6, calm: 0.8, dash: 4.2, loose: 1.4, up: [1, 1.6], hide: 'sand' },
  turtle: { size: 1.15, n: [1, 1], shy: 6.5, calm: 0.6, dash: 2.8, loose: 0, up: [1, 3], hide: 'shell' },
  jelly: { size: 0.95, n: [4, 7], shy: 5.5, calm: 0.2, dash: 1.7, loose: 3.2, up: [3.5, 7], hide: 'rise' },
}
const FAR = 38 // beyond this the water hides them, so they stand still

/** Everything solid, looked up by square. */
function obstacles() {
  const grid = new Map(), id = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8)
  const all = [], add = ({ at, turn, w, d, tall, base = -99 }) => {
    const b = { x: at.x, z: at.z, c: Math.cos(turn), s: Math.sin(turn), w: w / 2, d: d / 2, top: at.y + tall, base }
    all.push(b)
    const reach = Math.hypot(b.w, b.d) + 1.1 // listed in every square it can be touched from
    for (let i = Math.floor((at.x - reach) / 8); i <= Math.floor((at.x + reach) / 8); i++) for (let j = Math.floor((at.z - reach) / 8); j <= Math.floor((at.z + reach) / 8); j++) { const k = i * 1000 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b) }
    return b
  }
  const houses = town().footprints.map(add)
  for (const [z, side, w, d, tall] of [[35, 6.7, 3, 8.2, 4], [38, -6, 5, 10, 4.6], [-12, 6.3, 6.4, 6.4, 1.4], [-8.5, -7, 4.8, 4.8, 1], [-81, -7.2, 6.6, 6.6, 27], [-80, 7.4, 6.4, 6.4, 13], [49, 5.2, 3, 3, 11], [49, -5.2, 3, 3, 11], [-1, 6, 3, 4.2, 12], [-1, -6, 3, 4.2, 12], [-50, 6, 3, 4.2, 12], [-50, -6, 3, 4.2, 12]]) add({ ...beside(z, side), w, d, tall })
  // Barrels, stalls, lamp posts, boulders and gravestones.
  const props = town().props.map(add)
  for (const [z, side] of [[26.5, -4.6], [-73.5, 5.6]]) props.push(add({ ...beside(z, side), w: 1.1, d: 1.1, tall: 1.4 }))
  for (const { x, y, z, s, turn } of boulders()) props.push(add({ at: { x, y, z }, turn, w: s * 1.8, d: s * 1.8, tall: s * 0.6 }))
  for (const { m } of graveyard().stones) { const p = new THREE.Vector3(), n = new THREE.Vector3(0, 0, 1), f = cemetery.frame.clone().multiply(m); p.setFromMatrixPosition(f); n.transformDirection(f); add({ at: { x: p.x, y: ground(p.x, p.z), z: p.z }, turn: Math.atan2(n.x, n.z), w: 1, d: 0.5, tall: 1.5 }) }
  const chapel = new THREE.Vector3(0, 0, -14).applyMatrix4(cemetery.frame)
  add({ at: chapel, turn: Math.PI / 2, w: 7.6, d: 5.6, tall: 9 })
  for (const z of bridges) { const { at, turn } = beside(z); add({ at, turn, w: 10.8, d: 3.8, tall: 11, base: at.y + 5.2 }) } // the decks; there is room underneath
  /** Moves a point out of anything it is inside, and returns whether it had to. */
  const push = (p, girth, ignore = null) => {
    let hit = false
    for (const b of grid.get(id(p.x, p.z)) ?? []) {
      if (b === ignore || p.y > b.top + girth || p.y < b.base - girth) continue
      const dx = p.x - b.x, dz = p.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ox = b.w + girth - Math.abs(lx), oz = b.d + girth - Math.abs(lz)
      if (ox <= 0 || oz <= 0) continue
      hit = true
      // Out by the nearest side. In a hurry they turn along it; the rest know where they are going, and only lose the speed that was taking them in.
      const sx = lx < 0 ? -1 : 1, sz = lz < 0 ? -1 : 1, vx = p.vx * b.c - p.vz * b.s, vz = p.vx * b.s + p.vz * b.c, go = Math.max(0.6, Math.hypot(vx, vz))
      let nx = lx, nz = lz, wx = vx, wz = vz
      if (ox < oz) { nx = sx * (b.w + girth); if (vx * sx < 0) { wx = 0; wz = p.mode === 'calm' ? vz : (Math.abs(vz) > 0.15 * go ? Math.sign(vz) : p.lean) * go } }
      else { nz = sz * (b.d + girth); if (vz * sz < 0) { wz = 0; wx = p.mode === 'calm' ? vx : (Math.abs(vx) > 0.15 * go ? Math.sign(vx) : p.lean) * go } }
      p.x = b.x + nx * b.c + nz * b.s; p.z = b.z - nx * b.s + nz * b.c
      p.vx = wx * b.c + wz * b.s; p.vz = -wx * b.s + wz * b.c
    }
    return hit
  }
  const self = { all, houses, props, moved: false, push: (p, girth, ignore) => { const hit = push(p, girth, ignore); if (hit) self.moved = true; return hit }, blocked: (x, y, z, girth, ignore) => push({ x, y, z, vx: 0, vz: 0, lean: 1 }, girth, ignore) }
  return self
}

/** Ways through a house: in by a doorway with no door, and out by an empty window or where the roof was. Or the other way about. */
function passages({ houses, blocked }, lanes) {
  const gaps = new Map(), point = new THREE.Vector3(), out = new THREE.Vector3(), zero = new THREE.Vector3()
  const add = (matrix, up, door) => {
    point.set(0, up, 0).applyMatrix4(matrix); out.set(0, 0, 1).applyMatrix4(matrix).sub(zero.set(0, 0, 0).applyMatrix4(matrix)).setY(0).normalize()
    const b = houses.find((h) => { const dx = point.x - h.x, dz = point.z - h.z; return Math.abs(dx * h.c - dz * h.s) < h.w + 0.5 && Math.abs(dx * h.s + dz * h.c) < h.d + 0.5 })
    if (!b) return
    if (!gaps.has(b)) gaps.set(b, [])
    gaps.get(b).push({ door, at: point.clone(), outside: point.clone().addScaledVector(out, 1), inside: point.clone().addScaledVector(out, -1.1) })
  }
  for (const d of doors) if (!d.kind && d.state === 'gone') add(d.matrix, 1.45, true)
  for (const m of holes) add(m, 0, false)
  const list = []
  for (const [box, all] of gaps) {
    const ruined = doors.some((d) => { const e = d.matrix.elements; return d.open && Math.hypot(e[12] - box.x, e[14] - box.z) < box.w + 1.2 })
    if (ruined) { const at = new THREE.Vector3(box.x, box.top, box.z); all.push({ at, inside: at.clone().setY(ground(box.x, box.z) + 1.9), outside: at.clone().setY(Math.min(-1.7, box.top + 0.7)), up: true }) }
    // Not into the house next door, or a barrel.
    const fair = all.filter((g) => !blocked(g.outside.x, g.outside.y, g.outside.z, 0.35) && (g.up || lanes.roomAt(g.outside.x, g.outside.z) > 0.4))
    for (const a of fair) for (const b of fair) if (a !== b && a.at.distanceTo(b.at) > 1.5) list.push({ box, a, b })
  }
  return list
}

export function createShoals() {
  const gentle = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.5 : 1 // slower frights for those who asked for less movement
  const r = random(909), solid = obstacles(), lanes = createLanes(solid.all), through = passages(solid, lanes), coral = reefs().map((q) => ({ ...q }))
  for (const s of [-1, 1]) { const p = new THREE.Vector3(s * 10.6, 0, -1.2).applyMatrix4(cemetery.frame); coral.push({ x: p.x, z: p.z, size: 2 }) }
  const grass = new Map(), square = (x, z) => Math.floor(x / 6) * 1000 + Math.floor(z / 6)
  for (const q of thickets()) { const k = square(q.x, q.z); if (!grass.has(k)) grass.set(k, []); grass.get(k).push(q) }
  const need = (s) => Math.max(TIGHT, Math.min(0.75, s.k.size * 0.45))
  const shoals = [], pick = (list) => list[Math.floor(r() * list.length)]
  const settle = (name, x, z, reach, lane = null) => {
    const k = kinds[name], n = k.n[0] + Math.floor(r() * (k.n[1] - k.n[0] + 1)), up = k.up[0] + r() * (k.up[1] - k.up[0])
    const s = { name, k, home: { x, z }, reach, lane, up, a: r() * 6.3, side: r() < 0.5 ? -1 : 1, at: { x, y: Math.min(ground(x, z) + up, -1.6), z }, scared: 0, hidden: 0, fish: [], seed: Math.floor(r() * 1e4), path: null, u: 0, i: 0, over: 0, legs: [], rest: 0, near: false, odd: false, roams: false, range: 0 }
    const own = random(Math.round(x * 13 + z * 7)) // most travel; the rest keep to their reef
    s.roams = lane || !['minnow', 'damsel', 'butterfly', 'puffer', 'jelly'].includes(name) || own() < 0.5
    s.range = s.roams ? 30 : reach + 4
    if (name === 'mackerel' || (s.roams && own() < 0.3)) s.up = 4 + own() * 2.5 // some of them well above the street
    { const i = lanes.near(x, z, need(s), s.up); if (i >= 0) { s.at.x = lanes.X(i); s.at.z = lanes.Z(i); s.at.y = Math.min(-1.6, ground(s.at.x, s.at.z) + Math.min(s.up, 3)) } }
    for (let i = 0; i < n; i++) {
      const a = r() * 6.3, d = Math.sqrt(r()) * k.loose, slot = { x: Math.cos(a) * d, y: (r() - 0.5) * k.loose * 0.9, z: Math.sin(a) * d }
      const f = { slot, x: s.at.x + slot.x, y: s.at.y + slot.y, z: s.at.z + slot.z, vx: 0, vy: 0, vz: 0, yaw: r() * 6.3, pitch: 0, phase: r() * 6.3, beat: 0.5, tuck: 0, size: k.size * (0.75 + r() * 0.5), hue: Math.floor(r() * 1e4), lean: r() < 0.5 ? -1 : 1, mode: 'calm', wait: 0, way: null, box: null, leg: 0, took: null, lost: false, slip: 0, stuck: 0, time: 0, burst: 0, bx: 0, by: 0, bz: 0, rgb: null, jam: 0, was: { x: 0, y: 0, z: 0 }, look: i % 12, tick: i % 3, floor: -99, goal: { x: 0, y: 0, z: 0 } }
      // Nobody starts inside a wall: ease them out, and leave out any that have no room.
      const girth = f.size * (name === 'jelly' ? 0.6 : 0.4)
      for (let t = 0; t < 8 && solid.push(f, girth); t++);
      if (solid.blocked(f.x, f.y, f.z, girth)) continue
      f.y = Math.max(f.y, ground(f.x, f.z) + f.size * 0.4)
      f.floor = ground(f.x, f.z)
      s.fish.push(f)
    }
    if (s.fish.length) shoals.push(s)
  }
  // Reef fish: something different on nearly every reef.
  coral.forEach((q, i) => {
    const roll = r()
    if (roll < 0.34) settle('minnow', q.x, q.z, 1.2 + q.size * 0.6)
    else if (roll < 0.58) settle('damsel', q.x, q.z, 0.6 + q.size * 0.6)
    else if (roll < 0.76) settle('butterfly', q.x, q.z, 0.8 + q.size * 0.7)
    else if (roll < 0.86) settle('puffer', q.x, q.z, 1 + q.size * 0.6)
    if (q.size > 2 && i % 4 === 0) settle(pick(['damsel', 'minnow']), q.x, q.z, 1 + q.size)
  })
  const open = (z, lo, hi, girth) => { for (let i = 0; i < 60; i++) { const zz = z + (r() - 0.5) * 8, x = streetX(zz) + (r() < 0.5 ? -1 : 1) * (lo + r() * (hi - lo)); if (!solid.blocked(x, ground(x, zz) + 1, zz, girth)) return [x, zz] } return [streetX(z), z] }
  for (const z of [76, 64, 24, 15, -20, -33, -72, -90]) settle('mackerel', streetX(z), z, 8, true)
  for (const z of [80, 60, 30, 10, -14, -28, -64, -88]) settle('bream', ...open(z, 1, 3 + wide(z), 1.2), 2.4)
  for (const z of [70, 20, -24, -66, -98]) settle('grouper', ...open(z, 1.5, 3.6 + wide(z), 1.4), 1.6)
  for (const z of [84, 66, 28, 8, -10, -34, -76]) settle('ray', ...open(z, 1, 3 + wide(z), 1.2), 2.6)
  for (const z of [78, 62, 31, 12, -11, -26, -60, -86]) settle('turtle', ...open(z, 0.8, 2.6 + wide(z), 1.4), 2.8)
  for (const z of [82, 66, 40, 18, -13, -30, -62, -84]) settle('jelly', ...open(z, 0, 4, 1), 2)
  // and on the cemetery hill
  for (const [name, x, z, reach] of [['turtle', 4, 9, 3], ['jelly', -5, 2, 3], ['jelly', 9, -8, 3], ['minnow', -10.6, -1.2, 2.5], ['damsel', 10.6, -1.2, 2], ['bream', 0, 4, 4], ['ray', -7, 13, 3], ['butterfly', 10.6, -1.2, 2]]) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(cemetery.frame); settle(name, p.x, p.z, reach) }

  const last = { x: 0, y: 0, z: 0, set: false }
  let speed = 0, still = 0
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

  /** Adds to a shoal's route, at swimming height, and ducking under the bridges. */
  function extend(s, points, up) {
    const { path } = s
    let last = path[path.length - 1]
    const start = path.length
    for (const p of points) {
      const l = Math.hypot(p.x - last.x, p.z - last.z, p.y === undefined ? 0 : p.y - last.y)
      if (l < 0.05) continue
      const low = [...bridges, 49].some((z) => Math.abs(p.z - z) < 5.5) && Math.abs(p.x - streetX(p.z)) < 7, sand = ground(p.x, p.z)
      last = { x: p.x, z: p.z, y: p.y ?? Math.min(-1.6, sand + (low ? Math.min(up, 3) : up)), fixed: p.y !== undefined, sand, l: last.l + l }
      path.push(last)
    }
    // No sudden climbs or drops, unless it is the only way.
    for (let i = start; i < path.length; i++) if (!path[i].fixed) path[i].y = Math.max(path[i].y, Math.min(-1.6, path[i - 1].y - (path[i].l - path[i - 1].l) * 0.9))
    for (let i = path.length - 2; i > start; i--) if (!path[i].fixed) path[i].y = Math.max(path[i].sand + 0.7, Math.min(path[i].y, path[i + 1].y + (path[i + 1].l - path[i].l) * 0.9))
  }
  /** Decides where a shoal goes next. `over` sends it above somebody's head. */
  function plan(s, over = null) {
    if (!s.path) s.path = [{ ...s.at, l: 0, sand: ground(s.at.x, s.at.z) }]
    // forget what is well behind
    while (s.path.length > 3 && s.path[1].l < s.u - 14) { s.path.shift(); s.i = Math.max(0, (s.i ?? 0) - 1) }
    s.legs = s.legs.filter((g) => g.to > s.u - 14)
    const end = s.path[s.path.length - 1], n = need(s), up = s.up + (r() - 0.5) * 0.6
    if (over) {
      const dx = over.x - end.x, dz = over.z - end.z, d = Math.hypot(dx, dz) || 1, a = lanes.way(end.x, end.z, over.x, over.z, n, 5), go = (ax, az, bx, bz) => lanes.way(over.x + ax, over.z + az, over.x + bx, over.z + bz, n, 5) ?? []
      if (!a) return false
      // over, round, and back over again
      const ex = dx / d * 6, ez = dz / d * 6
      extend(s, [...a, ...go(0, 0, ex, ez), ...go(ex, ez, -ez, ex), ...go(-ez, ex, 0, 0), ...go(0, 0, ez, -ex)], Math.max(up, 4.6))
      return true
    }
    // Small ones like a house with no door in it.
    if (s.k.size < 0.9 && s.k.hide !== 'rise' && r() < (s.roams ? 0.45 : 0.2)) {
      const list = through.filter(({ a }) => Math.hypot(a.outside.x - end.x, a.outside.z - end.z) < (s.roams ? 22 : 11) && Math.hypot(a.outside.x - s.home.x, a.outside.z - s.home.z) < s.range)
      const p = list.length && pick(list), to = p && lanes.way(end.x, end.z, p.a.outside.x, p.a.outside.z, n, up)
      if (to) {
        extend(s, to, up)
        const from = s.path[s.path.length - 1].l, points = [p.a.outside, p.a.inside, p.b.inside, p.b.outside]
        extend(s, points, up)
        s.legs.push({ from, to: s.path[s.path.length - 1].l, box: p.box, points })
        return true
      }
    }
    for (let t = 0; t < 3; t++) {
      const q = s.roams ? lanes.spot(r, end.x, end.z, 7, 24, r() < 0.6) : lanes.spot(r, s.home.x, s.home.z, 0.5, s.range, false)
      if (!q || Math.hypot(q.x - s.home.x, q.z - s.home.z) > s.range) continue
      const to = lanes.way(end.x, end.z, q.x, q.z, n, up)
      if (to && to.length > 1) { extend(s, to, up); return true }
    }
    // Strayed too far: home again.
    const back = lanes.way(end.x, end.z, s.home.x, s.home.z, n, up)
    if (back && back.length > 1) { extend(s, back, up); return true }
    return false
  }
  /** Where along its route a shoal is after `u` metres. */
  function along(s, u, to) {
    const { path } = s
    let i = Math.min(s.i ?? 0, path.length - 1)
    if (u >= s.u) { while (i < path.length - 1 && path[i].l < u) i++; s.i = i } // the leader is asked for first
    while (i > 0 && path[i - 1].l > u) i--
    const b = path[i], a = path[Math.max(0, i - 1)], len = b.l - a.l, t = len > 0 ? Math.max(0, Math.min(1, (u - a.l) / len)) : 1
    to.x = a.x + (b.x - a.x) * t; to.y = a.y + (b.y - a.y) * t; to.z = a.z + (b.z - a.z) * t
    const flat = Math.hypot(b.x - a.x, b.z - a.z) || 1
    to.dx = (b.x - a.x) / flat; to.dz = (b.z - a.z) / flat
    return to
  }
  const spotAt = { x: 0, y: 0, z: 0, dx: 0, dz: 0 }
  let visitor = 1.5, beat = 0

  /** Down among the grass, if there is any tall enough close by. */
  function nestle(f, eye) {
    let best = null, score = Infinity
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grass.get(square(f.x + i * 6, f.z + j * 6)) ?? []) {
      const near = Math.hypot(q.x - f.x, q.z - f.z), risk = Math.hypot(q.x - eye.x, q.z - eye.z)
      if (near > 9 || risk < 3 || q.high < f.size * 0.75) continue
      const v = near - risk * 0.5 - q.high * 2 + r() * 3 // not all into the same tuft
      if (v < score) { score = v; best = q }
    }
    if (!best) return false
    const g = f.goal
    g.x = best.x + (r() - 0.5) * 0.9; g.z = best.z + (r() - 0.5) * 0.9
    if (ground(g.x, g.z) > -1.6 || solid.blocked(g.x, ground(g.x, g.z) + 0.3, g.z, f.size * 0.4)) return false
    g.y = ground(g.x, g.z) + Math.max(f.size * (f.size > 0.8 ? 0.13 : 0.32), Math.min(best.high * 0.4, best.high - f.size * 0.4))
    return true
  }
  /** Behind a barrel, a stall or a boulder, on the side you cannot see. */
  function crouch(f, eye) {
    let best = null, score = Infinity
    for (const b of solid.props) {
      const near = Math.hypot(b.x - f.x, b.z - f.z)
      if (near > 10 || b.w < 0.35 || b.top - ground(b.x, b.z) < 0.6) continue
      const hx = b.x - eye.x, hz = b.z - eye.z, far = Math.hypot(hx, hz) || 1, out = Math.hypot(b.w, b.d) + f.size * 0.45, x = b.x + hx / far * out, z = b.z + hz / far * out, v = near + (far < 3 ? 10 : 0)
      if (v < score && ground(x, z) < -1.6 && !solid.blocked(x, ground(x, z) + 0.4, z, f.size * 0.4)) { score = v; best = [x, z] }
    }
    if (!best) return false
    const g = f.goal
    ;[g.x, g.z] = best; g.y = ground(g.x, g.z) + f.size * 0.4 + 0.1 + r() * 0.35
    return true
  }

  /** Finds this one somewhere to go, given where the danger is. */
  function shelter(f, s, eye) {
    const { k } = s, g = f.goal, dx = f.x - eye.x, dz = f.z - eye.z, flat = Math.hypot(dx, dz) || 1, ax = dx / flat, az = dz / flat
    let how = k.hide
    if (how === 'reef' || how === 'shell') {
      const luck = r()
      if (luck < 0.45 && nestle(f, eye)) return
      if (how === 'reef' && luck > 0.8 && crouch(f, eye)) return
    }
    if (how === 'reef') {
      let best = null, score = Infinity
      for (const q of coral) {
        const near = Math.hypot(q.x - f.x, q.z - f.z)
        if (near > 16) continue
        const risk = Math.hypot(q.x - eye.x, q.z - eye.z), v = near + (risk < 3.5 ? 14 : 0) - risk * 0.4
        if (v < score) { score = v; best = q }
      }
      if (best) {
        const a = r() * 6.3, d = Math.sqrt(r()) * 0.72
        g.x = best.x + Math.cos(a) * d * best.size; g.z = best.z + Math.sin(a) * d * best.size
        g.y = ground(g.x, g.z) + best.size * 0.26 * (1 - d * d) + f.size * 0.45 + r() * 0.16
        return
      }
      how = 'wall'
    }
    if (how === 'wall') {
      let best = null, score = Infinity
      for (const h of solid.houses) {
        const near = Math.hypot(h.x - f.x, h.z - f.z)
        if (near > 24) continue
        const hx = h.x - eye.x, hz = h.z - eye.z, far = Math.hypot(hx, hz), out = Math.hypot(h.w, h.d) + f.size * 0.5 + 0.2, x = h.x + hx / far * out, z = h.z + hz / far * out // the far side of the house from you
        const v = near + (far < 4 ? 10 : 0)
        if (v < score && ground(x, z) < -1.6 && !solid.blocked(x, ground(x, z) + 1, z, f.size * 0.4)) { score = v; best = [x, z] }
      }
      if (best) { [g.x, g.z] = best; g.x += (r() - 0.5) * 0.5; g.z += (r() - 0.5) * 0.5; g.y = ground(g.x, g.z) + f.size * 0.5 + 0.3 + r() * 0.8; return }
      how = 'away'
    }
    if (how === 'away') {
      g.z = f.z + (dz < 0 ? -1 : 1) * (22 + r() * 8)
      g.x = streetX(g.z) + (r() - 0.5) * 3; g.y = ground(g.x, g.z) + 1.4 + r() * 1.6
      return
    }
    if (how === 'rise') { g.x = f.x + ax * 7 + (r() - 0.5) * 3; g.z = f.z + az * 7 + (r() - 0.5) * 3; g.y = Math.min(-2.4, f.y + 4 + r() * 3); return }
    // sand and shell: the nearest clear patch of floor on the far side
    for (let i = 0; i < 24; i++) {
      const a = Math.atan2(az, ax) + (r() - 0.5) * (0.8 + i * 0.12), d = (how === 'sand' ? 6 : 4) + r() * 4, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d, y = ground(x, z)
      if (y > -2 || solid.blocked(x, y + 0.4, z, f.size * 0.7) || coral.some((q) => Math.hypot(q.x - x, q.z - z) < q.size + f.size * 0.4)) continue
      g.x = x; g.z = z; g.y = y + (how === 'sand' ? 0.02 : f.size * 0.13)
      return
    }
    g.x = f.x; g.z = f.z; g.y = ground(f.x, f.z) + f.size * 0.13
  }
  const startle = (f, s, eye, delay) => {
    f.mode = 'jump'; f.wait = delay; f.way = null; f.box = null; f.jam = 0
    // Everyone bolts their own way, but mostly not towards you.
    const d = dist(f, eye) || 1, wild = s.k.hide === 'rise' ? 0.3 : 0.85
    f.bx = (f.x - eye.x) / d + (r() - 0.5) * 2 * wild; f.by = (f.y - eye.y) / d * 0.5 + (r() - 0.2) * wild * 0.8; f.bz = (f.z - eye.z) / d + (r() - 0.5) * 2 * wild
    f.burst = 0.35 + r() * 0.4
    shelter(f, s, eye)
  }

  /** One step of everybody near `eye`. `watched` is false when you are looking from indoors, where they cannot see you. */
  function step(tick, eye, watched = true) {
    let dt = tick
    if (last.set) { const v = Math.hypot(eye.x - last.x, eye.y - last.y, eye.z - last.z) / dt; speed += (Math.min(v, 6) - speed) * Math.min(1, dt * 4) }
    last.x = eye.x; last.y = eye.y; last.z = eye.z; last.set = true
    still = speed < 0.35 ? still + dt : 0
    // Hold still for a while and they grow used to you.
    const nerve = !watched ? 0 : still > 5 ? 0.4 : 0.6 + 0.4 * Math.min(1, speed / 1.5)
    beat = (beat + 1) % 4
    let plans = beat ? 0 : 1, searches = beat === 2 ? 1 : 0 // finding the way is slow work: one thing at a time
    // Now and then somebody passes right over your head.
    visitor -= watched ? dt : 0
    if (visitor < 0) {
      const near = shoals.filter((s) => s.near && s.path && !s.hidden && s.roams && s.k.hide !== 'sand' && s.over <= s.u && dist(s.at, eye) < 26 && ground(eye.x, eye.z) < -5)
      visitor = 0.7
      if (near.length) {
        const s = pick(near), cutoff = s.u + 1.5
        // turn off the route it was on, unless it is on its way through a house
        if (!s.legs.some((g) => g.to > s.u - 4)) {
          const keep = s.path.filter((p) => p.l <= cutoff)
          if (keep.length > 1) { s.path = keep; plans--; if (plan(s, eye)) { s.over = s.path[s.path.length - 1].l; visitor = 4 + r() * 5 } }
        }
      }
    }
    for (const s of shoals) {
      const { k, at } = s
      s.near = dist(at, eye) < FAR + 8
      if (!s.near) continue
      // Far off in the murk they are drawn half as often.
      dt = tick
      if (dist(at, eye) > 22) { s.odd = !s.odd; if (s.odd) continue; dt = tick * 2 }
      s.rest -= dt
      if (plans > 0 && s.rest < 0 && (!s.path || s.path[s.path.length - 1].l - s.u < 3)) {
        plans--
        if (!plan(s)) s.rest = 1.5 // nowhere to go just now; let the others look
        if (s.path.length < 2) s.path.push({ ...s.path[0], x: s.path[0].x + 0.1, l: 0.1 })
      }
      if (!s.path) continue
      const over = s.over > s.u, cruise = k.calm * (over ? 1.5 : s.roams ? 1 : 0.7)
      if (!s.hidden) s.u = Math.min(s.path[s.path.length - 1].l, s.u + cruise * dt)
      along(s, s.u, spotAt)
      at.x = spotAt.x; at.y = spotAt.y; at.z = spotAt.z
      const limit = k.shy * nerve
      let first = null, close = Infinity
      for (const f of s.fish) if (f.mode === 'calm') { const d = dist(f, eye); if (d < (f.y > eye.y + 1.5 ? limit * 0.25 : limit) && !(f.way && f.box && f.leg > 0) && d < close) { close = d; first = f } }
      if (first) { // fright passes through a shoal like a wave
        s.scared++
        for (const f of s.fish) if (f.mode === 'calm' && !(f.way && f.box && f.leg > 0)) startle(f, s, eye, dist(f, first) / 16 + r() * 0.12)
      }
      let hiding = 0
      for (const f of s.fish) {
        const d = dist(f, eye)
        let tx, ty, tz, top, grip = 3, tuck = 0
        if (f.mode === 'jump' || f.mode === 'flee') {
          f.wait -= dt
          if (f.mode === 'jump' && f.wait <= 0) { f.mode = 'flee'; f.wait = 0; f.time = 0 }
        }
        if (f.mode === 'flee') {
          f.time += dt
          const g = f.goal, dx = g.x - f.x, dy = g.y - f.y, dz = g.z - f.z, left = Math.hypot(dx, dy, dz) || 1
          if (f.time < f.burst) { tx = f.bx * k.dash; ty = f.by * k.dash; tz = f.bz * k.dash; grip = 14 }
          else if (f.way && f.leg < f.way.length) { // round the houses, not into them
            const w = f.way[f.leg], e = Math.hypot(w.x - f.x, w.z - f.z) || 1, v = k.dash * 0.8
            tx = (w.x - f.x) / e * v; tz = (w.z - f.z) / e * v; ty = (f.floor + 1.1 - f.y) * 2; grip = 8
            if (e < 0.8) f.leg++
          } else { const v = Math.min(k.dash * 0.8, left * 3.2); tx = dx / left * v; ty = dy / left * v; tz = dz / left * v; grip = 6 }
          tx *= gentle; ty *= gentle; tz *= gentle; top = k.dash
          if (s.name === 'puffer') tuck = 1
          if (left < 0.25 || f.time > 9 / gentle) { f.mode = 'hide'; f.wait = 3 + r() * 4; f.time = 0; f.way = null }
        } else if (f.mode === 'hide') {
          hiding++
          f.time += dt
          const g = f.goal
          tx = (g.x - f.x) * 3; ty = (g.y - f.y) * 3; tz = (g.z - f.z) * 3; top = 1.5; grip = 5
          tuck = k.hide === 'shell' || k.hide === 'sand' ? 1 : s.name === 'puffer' && f.time < 3 ? 1 : 0
          if (d > limit * 1.15 + 0.8) f.wait -= dt
          if (watched && k.hide !== 'shell' && d < 1.5 + f.size * 0.3 && f.time > 0.8) startle(f, s, eye, 0) // found! somewhere else, quickly
          else if (f.wait <= 0) { f.mode = 'calm'; f.way = null }
        } else {
          // In line behind the leader, spread as wide as the gap allows.
          const u = s.u - k.loose - f.slot.z, q = along(s, u, spotAt)
          let leg = null
          for (const g of s.legs) if (u > g.from && u < g.to) leg = g
          top = Math.max(k.calm * 1.8, cruise * 1.7)
          if (leg && !f.way && f.took !== leg && Math.hypot(f.x - leg.points[0].x, f.y - leg.points[0].y, f.z - leg.points[0].z) < 3) { f.way = leg.points; f.leg = 0; f.box = leg.box; f.took = leg }
          if (f.way) {
            // One point after another: through a doorway, or back round the houses to the others.
            const g = f.way[f.leg], left = Math.hypot(g.x - f.x, g.z - f.z), rise = (g.y ?? f.y) - f.y, inside = f.box && f.leg > 0
            const v = top * (f.box ? 0.8 : 1.3), full = Math.hypot(left, rise) || 1
            tx = (g.x - f.x) / full * v; tz = (g.z - f.z) / full * v; ty = g.y === undefined ? (f.floor + Math.min(s.up, 2.2) - f.y) * 1.1 : rise / full * v
            if (g.y === undefined) { const e = left || 1; tx = (g.x - f.x) / e * v; tz = (g.z - f.z) / e * v }
            grip = f.box ? 7 : 5; top = v
            if (left < (f.box ? 0.22 : 0.6) && (g.y === undefined || Math.abs(rise) < (inside ? 0.4 : 0.22)) && ++f.leg >= f.way.length) { f.way = null; f.box = null }
          } else {
            let gx = q.x, gy = q.y, gz = q.z
            if (leg) { const g = leg.points[f.took === leg ? 3 : 0]; gx = g.x; gy = g.y; gz = g.z } // waiting for a turn at the door
            else {
              const gap = Math.max(0.05, Math.min(1, (lanes.roomAt(q.x, q.z) - f.size * 0.4) / Math.max(0.5, k.loose))), sway = 1 + Math.sin(f.phase * 0.13 + f.hue) * 0.25
              gx -= q.dz * f.slot.x * gap * sway; gz += q.dx * f.slot.x * gap * sway; gy += f.slot.y * (0.4 + 0.6 * gap)
              // over your head, not through it
              const h = Math.hypot(gx - eye.x, gz - eye.z)
              if (over && watched && h < 8) gy = Math.min(-1.5, Math.max(gy, eye.y + 2.5 + f.slot.y * 0.5 - Math.max(0, h - 4) * 0.5))
            }
            const lead = s.hidden || leg || s.u >= s.path[s.path.length - 1].l ? 0 : cruise
            tx = (gx - f.x) * 1.6 + q.dx * lead; ty = (gy - f.y) * 1.6; tz = (gz - f.z) * 1.6 + q.dz * lead
            // Lost sight of the others? Find a way round.
            if ((f.look = f.look > 11 ? 12 : f.look + 1) > 11 && searches > 0 && Math.hypot(gx - f.x, gz - f.z) > 1.2) {
              f.look = 0
              if (f.lost || !lanes.clear(f.x, f.z, gx, gz, f.size * 0.3, f.y)) { searches--; f.lost = false; const to = lanes.way(f.x, f.z, gx, gz, TIGHT, 0, 1500); if (to) { f.way = to; f.leg = Math.min(1, to.length - 1) } }
            }
          }
        }
        if (f.mode === 'flee' && f.time > f.burst && (f.look = f.look > 11 ? 12 : f.look + 1) > 11 && !f.way && searches > 0 && !lanes.clear(f.x, f.z, f.goal.x, f.goal.z, f.size * 0.3, f.y)) { searches--; f.look = 0; f.way = lanes.way(f.x, f.z, f.goal.x, f.goal.z, TIGHT, 0, 1500); f.leg = 1 }
        const v = Math.hypot(tx, ty, tz), hold = v > top ? top / v : 1, q = 1 - Math.exp(-grip * dt)
        f.vx += (tx * hold - f.vx) * q; f.vy += (ty * hold - f.vy) * q; f.vz += (tz * hold - f.vz) * q
        const { x: px, y: py, z: pz } = f
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
        const girth = f.size * (s.name === 'jelly' ? 0.6 : 0.4)
        solid.moved = false
        const ignore = f.way && f.box && f.leg > 0 ? f.box : null
        if (f.slip > 0) f.slip -= dt
        else if (solid.push(f, girth, ignore) && solid.push(f, girth, ignore) && solid.push(f, girth, ignore)) { // too narrow a gap: back out, and over the top
          f.x = px; f.z = pz; f.vx *= -0.5; f.vz *= -0.5; f.y = py + 1.6 * dt; f.vy = Math.max(0, f.vy); f.lean *= -1
          // Wedged for good: slip through to the nearest open water.
          if (f.mode === 'calm' && (f.stuck += dt) > 0.6) { const i = lanes.near(f.x, f.z, TIGHT); f.stuck = 0; if (i >= 0) { f.slip = 0.8; f.way = [{ x: lanes.X(i), z: lanes.Z(i) }]; f.leg = 0; f.box = null } }
        } else f.stuck = 0
        if (!(f.tick = (f.tick + 1) % 3) || solid.moved || k.hide === 'sand' || f.mode === 'flee' || dt > tick) f.floor = ground(f.x, f.z) // it changes slowly under anyone not in a hurry
        // Getting nowhere? Give up on it, rather than nosing at a wall.
        if ((f.jam += dt) > 0.7) {
          if (v > 0.35 && Math.hypot(f.x - f.was.x, f.y - f.was.y, f.z - f.was.z) < 0.12) {
            if (f.way && f.box && f.leg > 0) { if (++f.leg >= f.way.length) { f.way = null; f.box = null } } else if (f.mode === 'calm') { f.way = null; f.box = null; f.lost = true; f.look = 12 } else if (f.mode !== 'jump') { f.goal.x = f.x; f.goal.y = f.y; f.goal.z = f.z; f.way = null }
          }
          f.jam = 0; f.was.x = f.x; f.was.y = f.y; f.was.z = f.z
        }
        if (f.floor + f.size * 0.3 > -0.95) { f.x = px; f.z = pz; f.vx *= -0.5; f.vz *= -0.5; f.floor = ground(px, pz) } // too shallow to swim: turn back
        const settled = f.mode === 'hide' && (k.hide === 'sand' || k.hide === 'shell'), low = f.floor + (settled ? (k.hide === 'sand' ? 0.01 : f.size * 0.12) : f.size * (k.hide === 'sand' ? 0.16 : 0.3))
        if (f.y < low) { f.y = low; f.vy = Math.max(0, f.vy) }
        if (f.y > -0.9) { f.y = -0.9; f.vy = Math.min(0, f.vy) }
        // face the way they swim, and beat harder the faster they go
        const flat = Math.hypot(f.vx, f.vz), pace = Math.hypot(flat, f.vy)
        if (flat > 0.08) { let t = Math.atan2(f.vx, f.vz) - f.yaw; t -= Math.round(t / (Math.PI * 2)) * Math.PI * 2; f.yaw += t * (1 - Math.exp(-(f.mode === 'flee' ? 14 : 5) * dt)) }
        const steep = k.hide === 'shell' || k.hide === 'sand' ? 0.4 : 0.9, nose = flat + pace > 0.1 ? -Math.atan2(f.vy, flat + 0.25) : 0
        f.pitch += (Math.max(-steep, Math.min(steep, nose)) * (settled ? 0 : 1) - f.pitch) * (1 - Math.exp(-6 * dt))
        f.tuck += (tuck - f.tuck) * (1 - Math.exp(-(tuck ? 7 : 1.6) * dt))
        const lazy = { ray: 2, turtle: 1.6, jelly: 1.7, grouper: 3 }[s.name] ?? 6
        f.phase += dt * Math.min(26, lazy + pace / f.size * (s.name === 'jelly' ? 2.5 : s.name === 'turtle' || s.name === 'ray' ? 1.6 : 4))
        f.beat = f.mode === 'hide' ? 0.3 : Math.min(1.25, 0.55 + pace / k.dash)
      }
      s.hidden = hiding > s.fish.length / 2 ? 1 : 0
    }
  }
  return { shoals, step, solid, coral, lanes, through }
}
