import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bodies } from './creatureShapes.js'
import { paint } from './paint.js'
import { route } from './rooms.js'
import { createShoals, kinds } from './shoals.js'
import { ground, live, random } from './world.js'

// The animals, painted with the same brush as the town. shoals.js decides what they do.
const STEP = 1 / 24 // they move on every other frame of film

// aSwim: where in its stroke it is, how hard it is swimming, how far tucked away it is.
const swims = `
  vTuck = aSwim.z; vLimb = aLimb;
  float bend = smoothstep(.38, -.5, position.z);
  pos.x += sin(aSwim.x + position.z * 5.) * bend * .15 * aSwim.y;
  if (aLimb > .5) pos.y += sin(aSwim.x * .6) * .05 * (abs(position.x) - .05) * 6.;`
const eye = (z, y, size) => `
  if (vLimb < .5) {
    float look = length(vLocal.zy - vec2(${z}, ${y}));
    base = mix(base, vec3(.80, .77, .62), step(look, ${size}) * step(.012, abs(vLocal.x)));
    base = mix(base, vec3(.035, .04, .045), step(length(vLocal.zy - vec2(${z} + .006, ${y})), ${size} * .62) * step(.012, abs(vLocal.x)));
  }`
const pale = (from, to) => `base = mix(base, vec3(.70, .68, .56), smoothstep(${from}, ${to}, vLocal.y) * .75);` // light underneath, like real fish
const looks = {
  minnow: { hues: ['#d9dcc4', '#c9d0bd', '#dccfa0'], tint: `base = mix(base, vec3(.24, .32, .31), step(.05, vLocal.y)); ${eye('.36', '.015', '.045')}` },
  damsel: { hues: ['#c07b45', '#b9604a', '#b59c48', '#6f8f9a'], tint: `base = mix(base, base * .42, step(.27, -vLocal.z)); ${pale('.02', '-.2')} ${eye('.33', '.05', '.048')}` },
  butterfly: { hues: ['#c9b35c', '#cfc49b', '#b98f5b'], tint: `float bar = step(abs(vLocal.z - .30 + vLocal.y * .12), .035) + step(abs(vLocal.z + .02 - vLocal.y * .25), .05) + step(abs(vLocal.z + .24), .035); base = mix(base, vec3(.16, .15, .13), min(bar, 1.) * .85); ${eye('.31', '.06', '.05')}` },
  puffer: { hues: ['#b99f62', '#a99668'], swell: true, tint: `vec3 spot = floor(vLocal * 13.); base = mix(base, base * .45, step(.52, hash3(spot)) * step(length(fract(vLocal * 13.) - .5), .42) * step(-.04, vLocal.y)); ${pale('0.', '-.12')} ${eye('.32', '.08', '.06')}` },
  mackerel: { hues: ['#6d8a8b', '#78918b'], tint: `float wave = step(.45, sin(vLocal.z * 46. + sin(vLocal.y * 40.) * 1.4)); base = mix(base, base * .45, wave * step(.015, vLocal.y)); ${pale('.02', '-.05')} ${eye('.38', '.02', '.03')}` },
  bream: { hues: ['#a8806c', '#97907a', '#8d8f72'], tint: `base *= .84 + .3 * step(.5, noise3(vec3(vLocal.z * 26., vLocal.y * 30., 2.))); ${pale('.02', '-.16')} ${eye('.35', '.05', '.036')}` },
  grouper: { hues: ['#776a4c', '#66674f'], tint: `base = mix(base, base * .5, step(.56, noise3(vLocal * 11. + 4.))); base = mix(base, base * 1.4, step(.66, noise3(vLocal * 19.))); ${pale('-.04', '-.17')} ${eye('.36', '.07', '.026')}` },
  ray: {
    hues: ['#8d7c58', '#7f7657'], tint: `base = mix(base, vec3(.60, .56, .42), step(.6, noise3(vLocal * 17. + 2.)) * .6); base = mix(base, vec3(.42, .34, .21), vTuck * .75); if (vLimb > 1.5) base = vec3(.05, .05, .045);`,
    move: 'vTuck = aSwim.z; vLimb = aLimb; if (aLimb < .5) pos.y += sin(aSwim.x - abs(position.x) * 4.5 + position.z * 2.) * abs(position.x) * .5 * aSwim.y * (1. - aSwim.z); else if (aLimb < 1.5) pos.x += sin(aSwim.x * .5 + position.z * 5.) * (-position.z - .2) * .2; pos.y *= 1. - aSwim.z * .45;',
  },
  turtle: {
    hues: ['#6b7a49', '#7a7547', '#5d7559'],
    tint: `
      if (vLimb < .5) { // plates on the shell
        vec2 q = vLocal.xz * vec2(7., 6.2); q.x += .5 * mod(floor(q.y), 2.);
        vec2 f = abs(fract(q) - .5); float seam = step(.41, max(f.x, f.y));
        base = mix(base * (.8 + .45 * hash3(vec3(floor(q), 3.))), base * .36, seam);
      } else if (vLimb > 4.5) base = mix(vec3(.55, .50, .32), base, .35);
      else if (vLimb > 3.5) base = vec3(.03, .035, .03);
      else base = mix(vec3(.50, .50, .33), base * .55, step(.42, noise3(vLocal * 24.)));`,
    move: `
      vTuck = aSwim.z; vLimb = aLimb;
      float stroke = sin(aSwim.x), side = sign(position.x), reach = abs(position.x) - .27, in2 = aSwim.z;
      if (aLimb > .5 && aLimb < 1.5) { pos.y += (stroke * .62 + .08) * max(reach, 0.) * aSwim.y; pos.z += cos(aSwim.x) * max(reach, 0.) * .4 * aSwim.y; pos = mix(pos, vec3(side * .2, 0., .1), in2); }
      else if (aLimb > 1.5 && aLimb < 2.5) { pos.z += sin(aSwim.x + 1.5) * max(reach, 0.) * .5 * aSwim.y; pos = mix(pos, vec3(side * .2, 0., -.2), in2); }
      else if (aLimb > 2.5 && aLimb < 4.5) { pos.y += sin(aSwim.x * .5) * .015; pos.z -= .19 * in2; pos.xy *= 1. - .3 * in2; }`,
  },
  jelly: {
    hues: ['#cfa99a', '#b9a5bd', '#c9c3a0'], still: true,
    tint: 'if (vLimb < .5) { base = mix(base, base * .62, step(.72, sin(atan(vLocal.z, vLocal.x) * 7.)) * step(vLocal.y, .33)); base = mix(base, vec3(.62, .34, .32), step(length(vec2(abs(vLocal.x) - .11, abs(vLocal.z) - .11)), .07) * step(.2, vLocal.y)); } else base *= vLimb > 1.5 ? 1.05 : .72;',
    move: `
      vTuck = aSwim.z; vLimb = aLimb;
      float beat = pow(.5 + .5 * sin(aSwim.x), 2.) * min(aSwim.y, 1.);
      if (aLimb < .5) { float rim = 1. - smoothstep(0., .42, position.y); pos.xz *= 1. - .36 * beat * rim; pos.y += (.08 * beat) * (1. - rim) - .05 * beat * rim; }
      else { float hang = max(0., -position.y); pos.xz *= 1. - .3 * beat; pos.x += sin(aSwim.x * .5 + hang * 4.) * hang * .13; pos.z += cos(aSwim.x * .42 + hang * 3.4) * hang * .11; pos.y *= 1. + .16 * beat; }`,
    // The water shows through them.
    shade: 'vec3 through = normalize(vWorld - cameraPosition); col = mix(col, waterTone(through) * 1.25, vLimb < .5 ? .34 : .5); col += base * .16 * pow(1. - abs(dot(N, through)), 2.);',
  },
}

/** Room on stage for `n` animals of one kind. */
function cast(name, n) {
  const { tint, move, shade = 'col = mix(col, base * vec3(1.06, 1.02, .84), .5);', swell } = looks[name], geometry = bodies[name]()
  const swim = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('aSwim', swim)
  const material = paint({
    aged: false, vertexHead: 'attribute float aLimb; attribute vec3 aSwim;', head: 'varying float vTuck, vLimb;', tint, shade,
    deform: (move ?? swims) + (swell ? 'if (aLimb < .5 && position.z > -.33) { float ball = sqrt(max(.0009, .15 - (position.z - .06) * (position.z - .06))); pos.xy = mix(pos.xy, normalize(position.xy + vec2(1e-5)) * ball, aSwim.z); }' : ''),
  })
  material.side = THREE.DoubleSide
  const mesh = new THREE.InstancedMesh(geometry, material, n)
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.setColorAt(0, new THREE.Color()) // makes room for the colours
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
  mesh.frustumCulled = false
  return { mesh, swim }
}

/**
 * A few fish that treat this house as part of the street: in by a window or the doorway, through the rooms, and out again.
 * They follow the same way from room to room that you do, and give you a wide berth.
 */
export function Guests({ room }) {
  const troop = useMemo(() => {
    const r = random(room.id * 311 + 7), openings = [...room.panes, ...(room.gap ? [room.gap] : [])], name = r() < 0.5 ? 'damsel' : 'minnow', n = name === 'minnow' ? 9 : 5, { mesh, swim } = cast(name, n), hue = new THREE.Color()
    const own = pick(r, looks[name].hues)
    const fish = Array.from({ length: n }, (_, i) => {
      mesh.setColorAt(i, hue.set(own).multiplyScalar(0.88 + r() * 0.24))
      return { at: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), lag: i * (0.2 + r() * 0.12), side: (r() - 0.5) * 0.5, up: (r() - 0.5) * 0.4, size: kinds[name].size * (0.6 + r() * 0.35), phase: r() * 6, yaw: 0, pitch: 0 }
    })
    return { r, openings, mesh, swim, fish, path: null, length: 0, u: 0, wait: 1.5, last: null, owed: 0 }
  }, [room])
  useEffect(() => () => { troop.mesh.geometry.dispose(); troop.mesh.material.dispose(); troop.mesh.dispose() }, [troop])
  useFrame(({ camera }, delta) => {
    const g = troop, inside = live.visit?.phase === 'room' || live.visit?.phase === 'closing'
    g.owed += Math.min(delta, 0.12)
    if (g.owed < STEP) return
    const dt = g.owed
    g.owed = 0
    if (!g.path && inside && (g.wait -= dt) < 0) {
      const from = g.last && g.r() < 0.5 ? g.last : pick(g.r, g.openings), to = pick(g.r, g.openings.filter((o) => o !== from)) ?? from
      const deep = (o, d) => new THREE.Vector3(o.at.x, o.gap ? 1.45 : 1.95, o.at.z + (o.street ? -d : d)), a = deep(from, 0.9), b = deep(to, 0.9)
      const stops = [deep(from, -1.6), a, ...route(room, a, b), b, deep(to, -1.6)].filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > 0.2)
      for (const p of stops.slice(2, -2)) p.y = 1.6
      g.path = new THREE.CatmullRomCurve3(stops, false, 'centripetal', 0.3); g.length = g.path.getLength(); g.u = 0; g.last = to
      const start = stops[0]
      for (const f of g.fish) { f.at.copy(start); f.v.set(0, 0, 0) }
    }
    if (g.path && (g.u += dt * 0.75) > g.length + 4) { g.path = null; g.wait = 3 + g.r() * 6 }
    you.copy(camera.position).applyMatrix4(back.copy(room.frame).invert())
    g.mesh.visible = !!g.path
    if (!g.path) return
    g.fish.forEach((f, i) => {
      const t = Math.max(0, Math.min(1, (g.u - f.lag) / g.length)), ends = Math.min(1, Math.min(t, 1 - t) * g.length / 2.4)
      g.path.getPointAt(t, goal); g.path.getTangentAt(t, ahead)
      goal.x -= ahead.z * f.side * ends * 0.8; goal.z += ahead.x * f.side * ends * 0.8; goal.y += f.up * ends
      // Round you, and quicker about it the closer you are.
      const near = off.copy(goal).sub(you).length()
      if (near < 1.3) goal.addScaledVector(off.setY(off.y * 0.4 + (goal.y > you.y ? 0.25 : -0.25)).normalize(), (1.3 - near) * 0.8)
      goal.y = Math.max(0.5, Math.min(2.35, goal.y))
      off.copy(goal).sub(f.at).multiplyScalar(2.6).clampLength(0, 2.8)
      f.v.lerp(off, 1 - Math.exp(-6 * dt)); f.at.addScaledVector(f.v, dt)
      if (ends > 0.9 && !room.areas.some((q) => f.at.x > q.x[0] - 0.2 && f.at.x < q.x[1] + 0.2 && f.at.z > q.z[0] - 0.2 && f.at.z < q.z[1] + 0.2) && !room.ways.some((q) => f.at.x > q.x[0] - 0.4 && f.at.x < q.x[1] + 0.4 && f.at.z > q.z[0] - 0.4 && f.at.z < q.z[1] + 0.4)) g.path.getPointAt(t, f.at) // never into a wall
      const flat = Math.hypot(f.v.x, f.v.z)
      if (flat > 0.06) { let turn = Math.atan2(f.v.x, f.v.z) - f.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; f.yaw += turn * (1 - Math.exp(-6 * dt)) }
      f.pitch += (Math.max(-0.6, Math.min(0.6, -Math.atan2(f.v.y, flat + 0.25))) - f.pitch) * 0.25
      f.phase += dt * (6 + flat / f.size * 4)
      pose.position.copy(f.at); pose.rotation.set(f.pitch, f.yaw, 0, 'YXZ'); pose.scale.setScalar(f.size); pose.updateMatrix()
      g.mesh.setMatrixAt(i, pose.matrix.premultiply(room.frame))
      g.swim.setXYZ(i, f.phase, Math.min(1.2, 0.5 + flat * 0.6), 0)
    })
    g.mesh.instanceMatrix.needsUpdate = true; g.swim.needsUpdate = true
  })
  return <primitive object={troop.mesh} />
}

export function Creatures() {
  const world = useMemo(() => {
    const { shoals, step } = createShoals(), hue = new THREE.Color()
    const casts = Object.keys(looks).map((name) => {
      const mine = shoals.filter((s) => s.name === name), { hues } = looks[name], { mesh, swim } = cast(name, mine.reduce((t, s) => t + s.fish.length, 0))
      for (const s of mine) { // a shoal is all one colour, give or take
        const own = hues[s.seed % hues.length]
        for (const f of s.fish) { hue.set(own).multiplyScalar(0.88 + (f.hue % 100) / 100 * 0.24); f.rgb = [hue.r, hue.g, hue.b] }
      }
      return { mesh, swim, mine, still: looks[name].still }
    })
    return { casts, step, shoals }
  }, [])
  const owed = useRef(STEP)
  useFrame((_, delta) => {
    const under = live.eye.y < 0.5
    for (const { mesh } of world.casts) mesh.visible = under && mesh.count > 0
    if (!under) return
    owed.current += Math.min(delta, 0.12)
    if (owed.current < STEP) return
    // Looking out of a window, you are hidden: they carry on as if nobody were there.
    const phase = live.visit?.phase, watched = !(phase === 'room' || phase === 'closing') || live.visit.door.kind === 'tram' || live.visit.door.kind === 'cemetery'
    while (owed.current >= STEP) { owed.current -= STEP; world.step(STEP, live.eye, watched) }
    // The grass parts around you and around the nearest few hiding in it.
    const { stir, eye } = live, near = []
    stir[0].set(eye.x, eye.z, 1.5, Math.max(0, 1 - Math.max(0, eye.y - ground(eye.x, eye.z) - 1.2) / 2.2))
    for (const s of world.shoals) if (s.near) for (const f of s.fish) if ((f.mode === 'hide' || f.mode === 'flee') && f.y - f.floor < 0.9) { const d = Math.hypot(f.x - eye.x, f.z - eye.z); if (d < 13) near.push([d, f]) }
    near.sort((a, b) => a[0] - b[0])
    for (let i = 1; i < 6; i++) { const f = near[i - 1]?.[1]; if (f) stir[i].set(f.x, f.z, 0.35 + f.size * 0.5, f.mode === 'flee' ? 1 : 0.35); else stir[i].w = 0 }
    for (const { mesh, swim, mine, still } of world.casts) {
      const m = mesh.instanceMatrix.array, c = mesh.instanceColor.array, w = swim.array
      let i = 0
      for (const s of mine) if (s.near) for (const f of s.fish) {
        pose.rotation.set(still ? f.pitch * -0.35 : f.pitch, still ? f.hue : f.yaw, 0, 'YXZ')
        // Small ones are drawn a touch larger far off, or the brush would paint them away.
        const away = Math.hypot(f.x - live.eye.x, f.y - live.eye.y, f.z - live.eye.z), grow = f.size < 0.6 ? 1 + 0.7 * Math.min(1, Math.max(0, away - 3) / 9) : 1
        pose.position.set(f.x, f.y, f.z); pose.scale.setScalar(f.size * grow); pose.updateMatrix()
        pose.matrix.toArray(m, i * 16)
        c.set(f.rgb, i * 3)
        w[i * 3] = f.phase; w[i * 3 + 1] = f.beat; w[i * 3 + 2] = f.tuck
        i++
      }
      mesh.count = i
      for (const a of [mesh.instanceMatrix, mesh.instanceColor, swim]) { a.clearUpdateRanges(); a.addUpdateRange(0, i * a.itemSize); a.needsUpdate = true }
    }
  })
  return <group>{world.casts.map(({ mesh }, i) => <primitive key={i} object={mesh} />)}</group>
}
const pose = new THREE.Object3D(), you = new THREE.Vector3(), goal = new THREE.Vector3(), ahead = new THREE.Vector3(), off = new THREE.Vector3(), back = new THREE.Matrix4()
const pick = (r, list) => list[Math.floor(r() * list.length)]
