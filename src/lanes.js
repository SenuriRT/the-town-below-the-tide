import { cemetery, ground, streetX, wide } from './world.js'

// Every way through the town for something that swims: how much room there is at each spot, and routes between spots.
const CELL = 0.8, X0 = -114, Z0 = -112, W = 218, H = 262, ROOM = 1.8 // more room than this is all the same
const N = W * H
export const TIGHT = 0.32 // the narrowest gap worth trying, measured from its middle

export function createLanes(solids) {
  const floor = new Float32Array(N), room = new Float32Array(N).fill(ROOM), top = new Float32Array(N).fill(-99)
  const X = (i) => X0 + (i % W + 0.5) * CELL, Z = (i) => Z0 + (Math.floor(i / W) + 0.5) * CELL
  const cell = (x, z) => { const a = Math.floor((x - X0) / CELL), b = Math.floor((z - Z0) / CELL); return a < 0 || b < 0 || a >= W || b >= H ? -1 : b * W + a }
  for (let i = 0; i < N; i++) { floor[i] = ground(X(i), Z(i)); if (floor[i] > -2.3) room[i] = 0 }
  for (const b of solids) {
    if (b.base > -90 || b.top - ground(b.x, b.z) < 0.8) continue // they pass under one and over the other
    const reach = Math.hypot(b.w, b.d) + ROOM
    for (let z = b.z - reach; z <= b.z + reach; z += CELL) for (let x = b.x - reach; x <= b.x + reach; x += CELL) {
      const i = cell(x, z)
      if (i < 0) continue
      const dx = X(i) - b.x, dz = Z(i) - b.z, ox = Math.abs(dx * b.c - dz * b.s) - b.w, oz = Math.abs(dx * b.s + dz * b.c) - b.d
      const gap = ox > 0 && oz > 0 ? Math.hypot(ox, oz) : Math.max(ox, oz, 0)
      if (gap < room[i]) room[i] = gap
      if (gap < 1.1 && b.top > top[i]) top[i] = b.top
    }
  }
  const roomAt = (x, z) => { const i = cell(x, z); return i < 0 ? 0 : room[i] }
  /** Can something needing `need` on either side be here, `up` above the sand? */
  const open = (i, need, up) => room[i] >= need || (floor[i] < -2.3 && top[i] + 0.7 < Math.min(-1.6, floor[i] + up))
  /** Is there nothing in the way between two points? */
  function clear(ax, az, bx, bz, need, y = -99) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4)
    for (let k = 1; k < n; k++) { const i = cell(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (i < 0 || (room[i] < need && y < top[i] + 0.4)) return false }
    return true
  }
  /** The closest spot with room, looking outwards. */
  function near(x, z, need, up = 0) {
    for (let q = 0; q < 6; q++) {
      let best = -1, score = Infinity
      for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== q) continue
        const i = cell(x + a * CELL, z + b * CELL)
        if (i < 0 || !open(i, need, up)) continue
        const d = Math.hypot(X(i) - x, Z(i) - z)
        if (d < score) { score = d; best = i }
      }
      if (best >= 0) return best
    }
    return -1
  }

  // Shortest way round, a little longer if that means not scraping along a wall.
  const cost = new Float32Array(N), from = new Int32Array(N), mark = new Int32Array(N), done = new Int32Array(N), heap = [], rank = []
  let run = 0
  const push = (i, v) => { let c = heap.length; heap.push(i); rank.push(v); while (c) { const p = (c - 1) >> 1; if (rank[p] <= v) break; heap[c] = heap[p]; rank[c] = rank[p]; c = p } heap[c] = i; rank[c] = v }
  const pop = () => {
    const out = heap[0], i = heap.pop(), v = rank.pop(), n = heap.length
    if (n) { let c = 0; for (;;) { let k = c * 2 + 1; if (k >= n) break; if (k + 1 < n && rank[k + 1] < rank[k]) k++; if (rank[k] >= v) break; heap[c] = heap[k]; rank[c] = rank[k]; c = k } heap[c] = i; rank[c] = v }
    return out
  }
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1]
  function way(ax, az, bx, bz, need = TIGHT, up = 0, most = 2500) {
    const a = near(ax, az, need, up), b = near(bx, bz, need, up)
    if (a < 0 || b < 0) return null
    run++; heap.length = rank.length = 0
    cost[a] = 0; from[a] = -1; mark[a] = run; push(a, 0)
    const gx = b % W, gz = Math.floor(b / W)
    let found = false
    for (let count = 0; heap.length && count < most; count++) {
      const i = pop()
      if (i === b) { found = true; break }
      if (done[i] === run) continue
      done[i] = run
      const x = i % W, z = Math.floor(i / W)
      for (let k = 0; k < 8; k++) {
        const dx = DX[k], dz = DZ[k], len = k < 4 ? 1 : 1.414
        if (x + dx < 0 || x + dx >= W || z + dz < 0 || z + dz >= H) continue
        const j = i + dx + dz * W
        if (done[j] === run || !open(j, need, up) || (len > 1 && (!open(i + dx, need, up) || !open(i + dz * W, need, up)))) continue
        const c = cost[i] + len * (1 + Math.max(0, 1.2 - room[j]) * 0.8)
        if (mark[j] === run && c >= cost[j]) continue
        mark[j] = run; cost[j] = c; from[j] = i
        const hx = x + dx - gx, hz = z + dz - gz
        push(j, c + Math.sqrt(hx * hx + hz * hz) * 1.25) // leaning towards the goal: a little less than perfect, much quicker
      }
    }
    if (!found) return null
    const path = []
    for (let i = b; i >= 0; i = from[i]) path.unshift({ x: X(i), z: Z(i) })
    // Round the corners off, as far as the walls allow.
    for (let pass = 0; pass < 4; pass++) for (let i = 1; i < path.length - 1; i++) {
      const p = path[i], x = (path[i - 1].x + p.x + path[i + 1].x) / 3, z = (path[i - 1].z + p.z + path[i + 1].z) / 3, c = cell(x, z)
      if (open(c, need, up)) { p.x = x; p.z = z }
    }
    return path
  }

  // Places worth going to: in the street, and in the alleys behind it.
  const spots = { street: [], alley: [] }
  for (let i = 0; i < N; i++) {
    if (room[i] < 0.45 || floor[i] < -36) continue
    const side = Math.abs(X(i) - streetX(Z(i))) - wide(Z(i)), hill = Math.hypot(X(i) - cemetery.x, Z(i) - cemetery.z) < 24
    if (side < 4 || hill) spots.street.push(i); else if (side < 32) spots.alley.push(i)
  }
  const bins = Object.fromEntries(Object.entries(spots).map(([name, list]) => { const m = new Map(); for (const i of list) { const k = Math.floor(X(i) / 8) * 1000 + Math.floor(Z(i) / 8); if (!m.has(k)) m.set(k, []); m.get(k).push(i) } return [name, m] }))
  /** Somewhere to go, between `lo` and `hi` away. */
  function spot(r, x, z, lo, hi, alley) {
    if (hi < 12) { // close to home, anywhere there is room
      for (let t = 0; t < 12; t++) { const a = r() * 6.3, d = lo + r() * (hi - lo), i = cell(x + Math.cos(a) * d, z + Math.sin(a) * d); if (i >= 0 && room[i] > 0.6) return { x: X(i), z: Z(i) } }
      return null
    }
    for (let t = 0; t < 14; t++) {
      const a = r() * 6.3, d = lo + r() * (hi - lo), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, list = bins[alley && t < 10 ? 'alley' : r() < 0.5 ? 'street' : 'alley'].get(Math.floor(px / 8) * 1000 + Math.floor(pz / 8))
      if (!list) continue
      const i = list[Math.floor(r() * list.length)]
      if (Math.hypot(X(i) - x, Z(i) - z) <= hi + 2) return { x: X(i), z: Z(i) }
    }
    return null
  }
  return { way, clear, near, roomAt, spot, X, Z }
}
