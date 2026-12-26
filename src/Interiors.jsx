import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GLASS, Kit, PLAIN, PLANKS } from './kit.js'
import { doors } from './buildings.js'
import { common, shared } from './paint.js'
import { furnish, ROOM } from './rooms.js'
import { Sparkles } from './Sparkles.jsx'
import { town } from './Town.jsx'
import { townMaterial } from './townMaterial.js'
import { live, random, streetX, wide } from './world.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const { clamp, damp, smoothstep } = THREE.MathUtils
const UP = new THREE.Vector3(0, 1, 0)
const REACH = 15 // how close a door must be before the button offers it

let nearest = null
export const visitNearest = () => { if (nearest) enter(nearest) }
export const enter = (door) => {
  if (live.visit) return
  live.visit = { door, phase: 'in', t: 0 }
  document.documentElement.classList.add('visiting')
  document.body.style.cursor = ''
}
export const leave = () => { if (live.visit?.phase === 'room') live.visit = { ...live.visit, phase: 'closing', t: 0 } }

const facing = (direction) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), direction, UP))

/** The door leaves, hung on their hinges, in one instanced mesh. */
function useLeaves() {
  return useMemo(() => {
    town() // the doors are known once the town is built
    const k = new Kit()
    k.box('#ffffff', PLANKS, [0.57, 1.38, 0], [1.12, 2.1, 0.1])
    k.add('tube', '#ffffff', PLANKS, [0.57, 2.42, 0], [0.56, 0.1, 0.52], [Math.PI / 2, 0, 0])
    for (const y of [0.75, 1.75]) k.box('#8d8d8d', PLAIN, [0.57, y, 0.06], [1.05, 0.13, 0.05])
    k.box('#4c6a70', GLASS, [0.57, 2.12, 0.02], [0.4, 0.4, 0.12])
    k.add('blob', '#ffe9b0', PLAIN, [1, 1.25, 0.1], [0.07, 0.07, 0.07])
    const mesh = new THREE.InstancedMesh(k.geometry(), townMaterial(), doors.length)
    mesh.frustumCulled = false
    const places = doors.map((door, i) => {
      const at = new THREE.Vector3(0, 1.45, 0).applyMatrix4(door.matrix)
      const out = new THREE.Vector3(0, 0, 1).transformDirection(door.matrix).setY(0).normalize()
      mesh.setColorAt(i, new THREE.Color(door.paint))
      const onStreet = Math.abs(at.x - streetX(at.z)) < 6.5 + wide(at.z)
      return { ...door, at, out, onStreet, angle: -1 }
    })
    const swing = new THREE.Matrix4(), hinge = new THREE.Matrix4()
    const setAngle = (place, angle) => {
      if (Math.abs(place.angle - angle) < 0.0005) return
      place.angle = angle
      hinge.makeTranslation(-0.57, 0, 0.12)
      swing.makeRotationY(-angle)
      mesh.setMatrixAt(place.id, new THREE.Matrix4().multiplyMatrices(place.matrix, hinge).multiply(swing))
      mesh.instanceMatrix.needsUpdate = true
    }
    places.forEach((p) => setAngle(p, 0))
    mesh.computeBoundingSphere()
    return { mesh, places, setAngle }
  }, [])
}

// Murky daylight: bright by the window, a pool of it on the floor, gloom in the corners.
const daylight = `
  vec3 q = vWorld - uHome;
  vec3 toWindow = vec3(.9, 1.85, -${(ROOM.d / 2 - 0.3).toFixed(2)}) - q;
  float far = length(toWindow);
  float reach = (.35 + .65 * max(dot(N, toWindow / far), 0.)) / (1. + far * far * .085) + brush * .16;
  vec3 room = base * mix(vec3(.24, .30, .29), vec3(.62, .66, .52), smoothstep(.13, .17, reach));
  room = mix(room, base * vec3(1.12, 1.14, .84), smoothstep(.30, .35, reach));
  vec2 hit = q.xy + vec2(.26, .82) * (q.z + ${(ROOM.d / 2).toFixed(2)});
  float inside = step(abs(hit.x - .9), .72) * step(abs(hit.y - 1.85), .64) * step(.07, abs(hit.x - .9)) * step(.04, abs(hit.y - 1.9));
  room = mix(room, base * vec3(1.75, 1.7, 1.15), inside * smoothstep(.2, .5, max(N.y, N.z)) * .8);
  if (floor(vKind + .5) == 1. && vTint.g > .5) room = base * vec3(2.3, 2.5, 1.9);
  col = room;`

function Room({ room, onNote }) {
  const material = useMemo(() => townMaterial({ shade: daylight, head: 'uniform vec3 uHome;', uniforms: { uHome: { value: room.home } } }), [room])
  const { geometry, curios } = room
  const spots = useMemo(() => curios.map((c) => c.at.clone().add(room.home)), [curios, room]) // sparkles use world positions
  const [beam, light, motes, dust] = useMemo(() => {
    // The beam is the window's outline, stretched down along the light.
    const z = -ROOM.d / 2 + 0.1, long = 2.9, w = 0.72, h = 0.65, points = [], reach = []
    const corner = (a, b, t) => { points.push(0.9 + a * w - 0.26 * t, 1.85 + b * h - 0.82 * t, z + t); reach.push(1 - t / long) }
    const edges = [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [0, -1, 0, 1], [-1, 0, 1, 0]]
    for (const [a, b, c, d] of edges) { corner(a, b, 0); corner(c, d, 0); corner(c, d, long); corner(a, b, 0); corner(c, d, long); corner(a, b, long) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setAttribute('reach', new THREE.Float32BufferAttribute(reach, 1))
    const r = random(8), specks = new THREE.BufferGeometry()
    specks.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 170 * 3 }, (_, i) => (r() - 0.5) * [ROOM.w, 0, ROOM.d][i % 3] || r() * 3), 3))
    const look = { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared }
    return [g, new THREE.ShaderMaterial({
      ...look, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float reach; varying float vReach; varying vec3 vAt; void main(){ vReach = reach; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${common} varying float vReach; varying vec3 vAt; void main(){ float n = noise3(vec3(vAt.x * 3. + vAt.z * .8, vAt.y * 2. + vAt.z * 1.6, uTime * .3)); gl_FragColor = vec4(vec3(.62, .70, .42), .16 * vReach * (.5 + n)); #include <colorspace_fragment>\n }`.replace('#include', '\n#include'),
    }), specks, new THREE.ShaderMaterial({
      ...look,
      vertexShader: `${common} varying float vOn; void main(){ vec3 p = position; p.y = mod(p.y - uTime * .035, 3.); p.x += sin(uTime * .3 + position.z * 7.) * .15; vec4 view = modelViewMatrix * vec4(p, 1.); vOn = smoothstep(.25, .9, -view.z); gl_Position = projectionMatrix * view; gl_PointSize = clamp(9. / -view.z, 1.5, 7.); }`,
      fragmentShader: 'varying float vOn; void main(){ if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(.62, .64, .46, vOn * .55); \n#include <colorspace_fragment>\n }',
    })]
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => [beam, light, motes, dust, material].forEach((x) => x.dispose()), [beam, light, motes, dust, material])
  return (
    <group position={room.home}>
      <mesh geometry={geometry} material={material} />
      <mesh geometry={beam} material={light} renderOrder={5} />
      <points geometry={motes} material={dust} renderOrder={6} />
      <Sparkles spots={spots} lift={0.12} />
      {curios.map((c, i) => (
        <mesh key={i} position={c.at}
          onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); onNote(c.text) } }}
          onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
          <sphereGeometry args={[0.42, 8, 6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      ))}
    </group>
  )
}

export function Interiors({ outside, veil, room, setRoom, setNear, onNote }) {
  const { mesh, places, setAngle } = useLeaves()
  const { camera } = useThree()
  const start = useRef({ at: new THREE.Vector3(), turn: new THREE.Quaternion() })
  const place = useRef({ x: 0, y: 1.6, z: 2 }) // where we float inside the room
  const hovered = useRef(-1)
  const tick = useRef(0)
  const walls = useMemo(() => town().blocks.map(({ geometry, centre }) => {
    const m = new THREE.Mesh(geometry)
    m.position.copy(centre)
    m.updateMatrixWorld()
    return m
  }), [])

  useEffect(() => {
    const key = (e) => { if (e.code === 'Escape') leave() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const inSight = (door) => {
    const to = door.at.clone().addScaledVector(door.out, 0.5).sub(camera.position), far = to.length()
    return !new THREE.Raycaster(camera.position, to.normalize(), 0.3, far - 0.3).intersectObjects(walls).length
  }

  // Runs after the Diver has placed the camera on the path, and takes over while a door is in use.
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), v = live.visit
    const door = v && places[v.door.id]
    let dim = 0
    if (v) {
      v.t += dt
      if (v.phase === 'in') {
        if (!v.began) { v.began = true; nearest = null; setNear(false); start.current.at.copy(camera.position); start.current.turn.copy(camera.quaternion) }
        const long = calm.matches ? 0.4 : 1.5 + start.current.at.distanceTo(door.at) * 0.07, u = Math.min(1, v.t / long)
        if (!calm.matches) {
          const step = door.at.clone().addScaledVector(door.out, 2.3), over = door.at.clone().addScaledVector(door.out, 0.25)
          camera.position.lerpVectors(start.current.at, step, smoothstep(u, 0, 0.62)).lerp(over, smoothstep(u, 0.6, 1))
          camera.quaternion.copy(start.current.turn).slerp(facing(door.out.clone().negate()), smoothstep(u, 0, 0.55))
        }
        dim = smoothstep(u, 0.82, 1)
        if (u === 1) {
          const next = { ...furnish(v.door), id: v.door.id }
          setRoom(next)
          place.current = { x: 0, y: 1.6, z: ROOM.d / 2 - 0.75, home: next.home, top: next.high - (next.high > 5 ? 3 : 0.95) }
          live.look.set(0, 0); live.lookGoal.set(0, -0.08); live.swim.set(0, 0); live.swimGoal.set(0, 0)
          live.visit = { door: v.door, phase: 'room', t: 0 }
        }
      }
      if (live.visit.phase === 'room' || v.phase === 'closing') {
        const p = place.current, yaw = live.look.x, down = (c) => (live.keys.has(c) ? 1 : 0)
        const ahead = down('KeyW') - down('KeyS'), across = down('KeyD') - down('KeyA'), pace = dt * 2.3
        const level = Math.cos(live.look.y)
        p.y = clamp(p.y + Math.sin(live.look.y) * ahead * pace, 1.15, p.top)
        p.x = clamp(p.x + (-Math.sin(yaw) * ahead * level + Math.cos(yaw) * across) * pace, -ROOM.w / 2 + 1, ROOM.w / 2 - 1)
        p.z = clamp(p.z + (-Math.cos(yaw) * ahead * level - Math.sin(yaw) * across) * pace, -ROOM.d / 2 + 1.15, ROOM.d / 2 - 0.6)
        camera.position.set(p.x, p.y + (calm.matches ? 0 : Math.sin(v.t * 0.9) * 0.04), p.z).add(p.home)
        camera.rotation.set(clamp(live.look.y, -1.4, 1.4), yaw, 0, 'YXZ')
        dim = v.phase === 'closing' ? smoothstep(v.t, 0, 0.45) : live.visit === v ? 1 - smoothstep(v.t, 0.1, 0.9) : 1
        if (v.phase === 'closing' && v.t > 0.5) {
          setRoom(null)
          onNote(null)
          document.body.style.cursor = ''
          live.look.set(0, 0); live.lookGoal.set(0, 0)
          live.visit = { door: v.door, phase: 'out', t: 0 }
        }
      } else if (v.phase === 'out') {
        // The Diver has already put the camera back on the path; drift from the doorstep to there.
        const u = calm.matches ? 1 : Math.min(1, v.t / 1.9), ease = smoothstep(u, 0.1, 1)
        const home = camera.position.clone(), turn = camera.quaternion.clone()
        camera.position.lerpVectors(door.at.clone().addScaledVector(door.out, 0.9), home, ease)
        camera.quaternion.copy(facing(door.out)).slerp(turn, ease)
        dim = 1 - smoothstep(v.t, 0, 0.6)
        if (u === 1) { live.visit = null; document.documentElement.classList.remove('visiting') }
      }
    }
    veil.current.style.opacity = dim
    const indoors = live.visit?.phase === 'room' || live.visit?.phase === 'closing'
    outside.current.visible = mesh.visible = !indoors

    // Which door is within reach? It creaks ajar to invite you in.
    if (!live.visit && tick.current++ % 8 === 0) {
      let best = null, score = Infinity
      const view = new THREE.Vector3(), to = new THREE.Vector3()
      if (camera.position.y < -3) for (const p of places) {
        if (!p.onStreet) continue
        to.copy(camera.position).sub(p.at)
        const d = to.length()
        if (d > REACH + wide(p.at.z) || to.dot(p.out) / d < 0.2) continue
        view.copy(p.at).project(camera)
        if (view.z > 1 || Math.abs(view.x) > Math.max(0.9, 1.25 / camera.aspect) || Math.abs(view.y) > 0.9) continue
        const s = d + Math.abs(view.x) * 4
        if (s < score) { score = s; best = p }
      }
      nearest = best
      setNear(Boolean(best))
    }
    for (const p of places) {
      let goal = 0
      if (door?.id === p.id && !indoors) goal = v.phase === 'in' ? (v.t > 0.5 ? 1.9 : 0.3) : v.t < 1 ? 1.9 : 0
      else if (!v && (p.id === nearest?.id || p.id === hovered.current)) goal = 0.32
      if (Math.abs(p.angle - goal) > 0.001) setAngle(p, damp(p.angle, goal, 3.2, dt))
    }
  })

  const reachable = (e) => e.distance < 17 && !live.visit
  return (
    <>
      <primitive object={mesh}
        onClick={(e) => { const p = places[e.instanceId]; if (e.delta < 8 && reachable(e) && inSight(p)) { e.stopPropagation(); enter(p) } }}
        onPointerMove={(e) => { if (reachable(e)) { hovered.current = e.instanceId; document.body.style.cursor = 'pointer' } }}
        onPointerOut={() => { hovered.current = -1; document.body.style.cursor = '' }} />
      {room && <Room key={room.id} room={room} onNote={onNote} />}
    </>
  )
}
