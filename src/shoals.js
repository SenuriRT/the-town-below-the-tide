import * as THREE from 'three'
import { reefs } from './Coral.jsx'
import { town } from './Town.jsx'
import { beside, cemetery, ground, random, streetX, wide } from './world.js'

// How the animals live: they wander near home, bolt when something large comes close, and hide until it has gone.
// Nothing in here draws anything; Creatures.jsx does that.

/**
 * size, n: how big, and how many together. shy: how near you can come. calm, dash: swimming speeds.
 * loose: how spread out they swim. up: height above the sand.
 * hide: reef = in among the coral, wall = round the back of a house, away = off down the street,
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
  const add = ({ at, turn, w, d, tall }) => {
    const b = { x: at.x, z: at.z, c: Math.cos(turn), s: Math.sin(turn), w: w / 2, d: d / 2, top: at.y + tall }
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = id(at.x + i * 8, at.z + j * 8); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b) }
    return b
  }
  const houses = town().footprints.map(add)
  for (const [z, side, w, d, tall] of [[35, 6.7, 3, 8.2, 4], [38, -6, 5, 10, 4.6], [-12, 6.3, 6.4, 6.4, 1.4], [-8.5, -7, 4.8, 4.8, 1], [-81, -7.2, 6.6, 6.6, 27], [-80, 7.4, 6.4, 6.4, 13], [49, 5.2, 3, 3, 11], [49, -5.2, 3, 3, 11], [-1, 6, 3, 4.2, 12], [-1, -6, 3, 4.2, 12], [-50, 6, 3, 4.2, 12], [-50, -6, 3, 4.2, 12]]) add({ ...beside(z, side), w, d, tall })
  const chapel = new THREE.Vector3(0, 0, -14).applyMatrix4(cemetery.frame)
  add({ at: chapel, turn: Math.PI / 2, w: 7.6, d: 5.6, tall: 9 })
  /** Moves a point out of anything it is inside, and returns whether it had to. */
  const push = (p, girth) => {
    let hit = false
    for (const b of grid.get(id(p.x, p.z)) ?? []) {
      if (p.y > b.top + girth) continue
      const dx = p.x - b.x, dz = p.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ox = b.w + girth - Math.abs(lx), oz = b.d + girth - Math.abs(lz)
      if (ox <= 0 || oz <= 0) continue
      hit = true
      // Out by the nearest side, then along it, so that nobody is left nosing at a wall.
      const sx = lx < 0 ? -1 : 1, sz = lz < 0 ? -1 : 1, vx = p.vx * b.c - p.vz * b.s, vz = p.vx * b.s + p.vz * b.c, go = Math.max(0.6, Math.hypot(vx, vz))
      let nx = lx, nz = lz, wx = vx, wz = vz
      if (ox < oz) { nx = sx * (b.w + girth); if (vx * sx < 0) { wx = 0; wz = (Math.abs(vz) > 0.15 * go ? Math.sign(vz) : p.lean) * go } }
      else { nz = sz * (b.d + girth); if (vz * sz < 0) { wz = 0; wx = (Math.abs(vx) > 0.15 * go ? Math.sign(vx) : p.lean) * go } }
      p.x = b.x + nx * b.c + nz * b.s; p.z = b.z - nx * b.s + nz * b.c
      p.vx = wx * b.c + wz * b.s; p.vz = -wx * b.s + wz * b.c
    }
    return hit
  }
  return { houses, push, blocked: (x, y, z, girth) => push({ x, y, z, vx: 0, vz: 0, lean: 1 }, girth) }
}

export function createShoals() {
  const gentle = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.5 : 1 // slower frights for those who asked for less movement
  const r = random(909), solid = obstacles(), coral = reefs().map((q) => ({ ...q }))
  for (const s of [-1, 1]) { const p = new THREE.Vector3(s * 10.6, 0, -1.2).applyMatrix4(cemetery.frame); coral.push({ x: p.x, z: p.z, size: 2 }) }
  const shoals = [], pick = (list) => list[Math.floor(r() * list.length)]
  const settle = (name, x, z, reach, lane = null) => {
    const k = kinds[name], n = k.n[0] + Math.floor(r() * (k.n[1] - k.n[0] + 1)), up = k.up[0] + r() * (k.up[1] - k.up[0])
    const s = { name, k, home: { x, z }, reach, lane, up, a: r() * 6.3, way: r() < 0.5 ? -1 : 1, at: { x, y: Math.min(ground(x, z) + up, -1.6), z }, scared: 0, hidden: 0, fish: [], seed: Math.floor(r() * 1e4) }
    for (let i = 0; i < n; i++) {
      const a = r() * 6.3, d = Math.sqrt(r()) * k.loose, slot = { x: Math.cos(a) * d, y: (r() - 0.5) * k.loose * 0.9, z: Math.sin(a) * d }
      const f = { slot, x: s.at.x + slot.x, y: s.at.y + slot.y, z: s.at.z + slot.z, vx: 0, vy: 0, vz: 0, yaw: r() * 6.3, pitch: 0, phase: r() * 6.3, beat: 0.5, tuck: 0, size: k.size * (0.75 + r() * 0.5), hue: Math.floor(r() * 1e4), lean: r() < 0.5 ? -1 : 1, mode: 'calm', wait: 0, tick: i % 3, floor: -99, goal: { x: 0, y: 0, z: 0 } }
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

  /** Finds this one somewhere to go, given where the danger is. */
  function shelter(f, s, eye) {
    const { k } = s, g = f.goal, dx = f.x - eye.x, dz = f.z - eye.z, flat = Math.hypot(dx, dz) || 1, ax = dx / flat, az = dz / flat
    let how = k.hide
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
        if (v < score && !solid.blocked(x, ground(x, z) + 1, z, f.size * 0.4)) { score = v; best = [x, z] }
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
    f.mode = 'jump'; f.wait = delay
    // Everyone bolts their own way, but mostly not towards you.
    const d = dist(f, eye) || 1, wild = s.k.hide === 'rise' ? 0.3 : 0.85
    f.bx = (f.x - eye.x) / d + (r() - 0.5) * 2 * wild; f.by = (f.y - eye.y) / d * 0.5 + (r() - 0.2) * wild * 0.8; f.bz = (f.z - eye.z) / d + (r() - 0.5) * 2 * wild
    f.burst = 0.35 + r() * 0.4
    shelter(f, s, eye)
  }

  /** One step of everybody near `eye`. `watched` is false when you are looking from indoors, where they cannot see you. */
  function step(dt, eye, watched = true) {
    if (last.set) { const v = Math.hypot(eye.x - last.x, eye.y - last.y, eye.z - last.z) / dt; speed += (Math.min(v, 6) - speed) * Math.min(1, dt * 4) }
    last.x = eye.x; last.y = eye.y; last.z = eye.z; last.set = true
    still = speed < 0.35 ? still + dt : 0
    // Hold still for a while and they grow used to you.
    const nerve = !watched ? 0 : still > 5 ? 0.4 : 0.6 + 0.4 * Math.min(1, speed / 1.5)
    for (const s of shoals) {
      const { k, at } = s
      s.near = dist(at, eye) < FAR + 8
      if (!s.near) continue
      const turn = (k.calm / Math.max(1, s.reach)) * dt * s.way
      if (!s.hidden) s.a += turn
      if (s.lane) { at.z = s.home.z + Math.sin(s.a) * s.reach; at.x = streetX(at.z) + Math.cos(s.a) * 1.8 }
      else { at.x = s.home.x + Math.cos(s.a) * s.reach; at.z = s.home.z + Math.sin(s.a * 1.0) * s.reach }
      at.y = Math.min(ground(at.x, at.z) + s.up + Math.sin(s.a * 2.3 + s.seed) * 0.25, k.hide === 'rise' ? -2.6 : -1.6)
      const limit = k.shy * nerve
      let first = null, close = Infinity
      for (const f of s.fish) if (f.mode === 'calm') { const d = dist(f, eye); if (d < limit && d < close) { close = d; first = f } }
      if (first) { // fright passes through a shoal like a wave
        s.scared++
        for (const f of s.fish) if (f.mode === 'calm') startle(f, s, eye, dist(f, first) / 16 + r() * 0.12)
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
          else { const v = Math.min(k.dash * 0.8, left * 3.2); tx = dx / left * v; ty = dy / left * v; tz = dz / left * v; grip = 6 }
          tx *= gentle; ty *= gentle; tz *= gentle; top = k.dash
          if (s.name === 'puffer') tuck = 1
          if (left < 0.25 || f.time > 9 / gentle) { f.mode = 'hide'; f.wait = 3 + r() * 4; f.time = 0 }
        } else if (f.mode === 'hide') {
          hiding++
          f.time += dt
          const g = f.goal
          tx = (g.x - f.x) * 3; ty = (g.y - f.y) * 3; tz = (g.z - f.z) * 3; top = 1.5; grip = 5
          tuck = k.hide === 'shell' || k.hide === 'sand' ? 1 : s.name === 'puffer' && f.time < 3 ? 1 : 0
          if (d > limit * 1.15 + 0.8) f.wait -= dt
          if (watched && k.hide !== 'shell' && d < 1.5 + f.size * 0.3 && f.time > 0.8) startle(f, s, eye, 0) // found! somewhere else, quickly
          else if (f.wait <= 0) f.mode = 'calm'
        } else {
          const w = Math.sin(f.phase * 0.13 + f.hue) * 0.25
          tx = (at.x + f.slot.x * (1 + w) - f.x) * 1.1; ty = (at.y + f.slot.y - f.y) * 1.1; tz = (at.z + f.slot.z * (1 - w) - f.z) * 1.1
          top = k.calm * 1.7
        }
        const v = Math.hypot(tx, ty, tz), hold = v > top ? top / v : 1, q = 1 - Math.exp(-grip * dt)
        f.vx += (tx * hold - f.vx) * q; f.vy += (ty * hold - f.vy) * q; f.vz += (tz * hold - f.vz) * q
        const { x: px, y: py, z: pz } = f
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
        const girth = f.size * (s.name === 'jelly' ? 0.6 : 0.4)
        if (solid.push(f, girth) && solid.push(f, girth) && solid.push(f, girth)) { // too narrow a gap: back out, and over the top
          f.x = px; f.z = pz; f.vx *= -0.5; f.vz *= -0.5; f.y = py + 1.6 * dt; f.vy = Math.max(0, f.vy); f.lean *= -1
        }
        if (!(f.tick = (f.tick + 1) % 3)) f.floor = ground(f.x, f.z) // the floor changes slowly; no need to feel for it every time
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
  return { shoals, step, solid, coral }
}
