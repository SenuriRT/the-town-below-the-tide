import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { cursor } from './controls.js'
import { GLASS, Kit, PLAIN, PLANKS } from './kit.js'
import { doors } from './buildings.js'
import { common, paint, shared } from './paint.js'
import { develop, PHOTO } from './memories.js'
import { furnish, roomAt, route } from './rooms.js'
import { Sparkles } from './Sparkles.jsx'
import { town } from './Town.jsx'
import { townMaterial } from './townMaterial.js'
import { cemetery, live, random, streetX, wide } from './world.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const { clamp, damp, smoothstep } = THREE.MathUtils
const UP = new THREE.Vector3(0, 1, 0)
const REACH = 15 // how close a door must be before the button offers it

let nearest = null
const outdoors = (door) => door.kind === 'tram' || door.kind === 'cemetery' // places that are part of the town, not a room behind a door
export const visitNearest = () => { if (nearest) enter(nearest) }
export const enter = (door) => {
  if (live.visit) return
  live.visit = { door, phase: 'in', t: 0 }
  document.documentElement.classList.add('visiting')
  cursor('')
}
export const leave = () => { if (live.visit?.phase === 'room') live.visit = { ...live.visit, phase: 'closing', t: 0 } }

/** Glides up to a point in the room and turns to face it. Everything here is in the room's own space. */
const place = { at: new THREE.Vector3(), goal: new THREE.Vector3(), room: null, path: [] }
const hold = (v, { x, y, z }) => v.set(clamp(v.x, ...x), clamp(v.y, ...y), clamp(v.z, ...z))
const within = (a, x, z, slack = 0) => x > a.x[0] - slack && x < a.x[1] + slack && z > a.z[0] - slack && z < a.z[1] + slack
/** Walls are solid: slide along them, and pass only through doorways. */
function steer(goal, from, { areas, ways, bounds }) {
  hold(goal, bounds)
  const free = (x, z) => areas.some((a) => within(a, x, z)) || ways.some((a) => within(a, x, z))
  if (!free(goal.x, goal.z)) {
    if (free(goal.x, from.z)) goal.z = from.z
    else if (free(from.x, goal.z)) goal.x = from.x
    else { goal.x = from.x; goal.z = from.z }
  }
  if (!areas.some((a) => within(a, goal.x, goal.z))) goal.y = Math.min(goal.y, 1.95) // mind the lintel
}
function approach(world, near = 0.95, low = 0) { // `low` looks a little below the point, leaving room for its note
  if (live.visit?.phase !== 'room') return
  const point = world.clone().applyMatrix4(place.room.frame.clone().invert())
  // Gravestones are read from the front, whichever side you came from.
  const back = low ? new THREE.Vector3(clamp((place.at.x - point.x) * 0.15, -0.3, 0.3), 0.3, 1) : place.at.clone().sub(point)
  place.goal.copy(point).addScaledVector(back.normalize(), low ? near : Math.min(near, place.at.distanceTo(point)))
  hold(place.goal, place.room.bounds)
  place.path = []
  if (place.room.areas) {
    // Stand in the same room as the thing itself, on the side it was seen from.
    const { areas } = place.room, target = areas[roomAt(areas, point.clone().addScaledVector(back, 0.25))]
    hold(place.goal, target)
    place.path = route(place.room, place.at, place.goal)
  }
  const to = point.sub(place.goal)
  if (to.length() < 0.15) return
  to.y -= low
  const yaw = Math.atan2(-to.x, -to.z), turn = Math.PI * 2
  live.lookGoal.set(yaw + Math.round((live.look.x - yaw) / turn) * turn, clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)), -1.3, 1.3))
}

/** The long swim between the town and the cemetery: up over the roofs, across open water, and down. */
function soar(camera, from, to, u) {
  const t = smoothstep(u, 0, 1), high = -7, rise = (p, k) => new THREE.Vector3().lerpVectors(from.at, to.at, k).setY(Math.max(high, p.y))
  camera.position.copy(new THREE.CubicBezierCurve3(from.at, rise(from.at, 0.06), rise(to.at, 0.8), to.at).getPoint(t))
  const ahead = to.at.clone().sub(from.at).setY(0).normalize().setY(-0.12)
  camera.quaternion.copy(from.turn).slerp(facing(ahead), smoothstep(u, 0, 0.3)).slerp(to.turn, smoothstep(u, 0.68, 1))
}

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
      if (outdoors(place)) swing.makeScale(0, 0, 0) // its door is long gone
      mesh.setMatrixAt(place.id, new THREE.Matrix4().multiplyMatrices(place.matrix, hinge).multiply(swing))
      mesh.instanceMatrix.needsUpdate = true
    }
    places.forEach((p) => setAngle(p, 0))
    mesh.computeBoundingSphere()
    return { mesh, places, setAngle }
  }, [])
}

// Murky daylight: each room has its own window, a pool of light on the floor, and gloom in the corners.
// Where the roof is gone, the light comes straight down instead.
const daylight = `
  vec3 q = vWorld - uHome;
  vec3 room = base * vec3(.24, .30, .29);
  float glow = 0.;
  for (int i = 0; i < 5; i++) {
    vec4 cell = uCells[i];
    if (q.x < cell.x || q.x > cell.y || q.z < cell.z || q.z > cell.w) continue;
    vec4 pane = uPanes[i];
    vec3 toWindow = pane.xyz + vec3(0., 0., .25 * pane.w) - q;
    float far = length(toWindow);
    float reach = (.35 + .65 * max(dot(N, toWindow / far), 0.)) / (1. + far * far * .075) + brush * .16;
    room = base * mix(vec3(.27, .33, .31), vec3(.62, .66, .52), smoothstep(.13, .17, reach));
    room = mix(room, base * vec3(.98, 1., .78), smoothstep(.32, .37, reach));
    float deep = (q.z - pane.z) * pane.w;
    vec2 hit = q.xy + vec2(.26, .82) * deep;
    float inside = step(abs(hit.x - pane.x), .72) * step(abs(hit.y - 1.85), .64) * step(.07, abs(hit.x - pane.x)) * step(.04, abs(hit.y - 1.9));
    room = mix(room, base * vec3(1.45, 1.42, 1.02), inside * smoothstep(.2, .5, max(N.y, N.z * pane.w)) * .8);
  }
  float sky = uOpen * (.3 + .7 * max(N.y, 0.)) + brush * .2;
  room = max(room, base * mix(vec3(.5, .58, .5), vec3(.98, 1.06, .82), smoothstep(.42, .5, sky)) * step(.01, uOpen));
  col = room;`

const open = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: shared,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `${common} varying vec3 vDir; void main(){ vec3 dir = normalize(vDir); vec3 col = waterTone(dir); vec2 p = dir.xz / max(dir.y, .12) * 3.;
    col += vec3(.16, .18, .1) * strokes(p + uTime * .05) * smoothstep(.35, .8, dir.y); gl_FragColor = vec4(col, 1.); \n#include <colorspace_fragment>\n }`,
})
function Furnished({ room }) {
  const { geometry, pictures, panes, cells, size } = room
  const [material, prints, album] = useMemo(() => {
    const five = (make) => Array.from({ length: 5 }, (_, i) => (cells[i] ? make(i) : new THREE.Vector4(9, 9, 9, 9)))
    const uniforms = {
      uHome: { value: room.home }, uOpen: { value: room.open ? 1 : 0 },
      uPanes: { value: five((i) => new THREE.Vector4(...panes[i].at, panes[i].street ? -1 : 1)) },
      uCells: { value: five((i) => new THREE.Vector4(cells[i].x0 - (cells[i].x0 <= -size.w / 2 ? 1 : 0), cells[i].x1 + (cells[i].x1 >= size.w / 2 ? 1 : 0), cells[i].z0 - (cells[i].street ? 0 : 1), cells[i].z1 + (cells[i].street ? 1 : 0))) },
    }, head = 'uniform vec3 uHome; uniform vec4 uPanes[5], uCells[5]; uniform float uOpen;'
    // Every photograph in the room, one below the other in a single picture.
    const sheet = document.createElement('canvas')
    sheet.width = PHOTO.w; sheet.height = PHOTO.h * room.photos.length
    room.photos.forEach((p, i) => { p.print ??= develop(p.shot); sheet.getContext('2d').drawImage(p.print, 0, i * PHOTO.h) })
    const album = new THREE.CanvasTexture(sheet)
    album.colorSpace = THREE.SRGBColorSpace
    album.anisotropy = 4
    return [
      townMaterial({ shade: daylight, head, uniforms }),
      paint({ uniforms: { ...uniforms, uAlbum: { value: album } }, head: `${head} uniform sampler2D uAlbum; varying vec2 vPic;`, vertexHead: 'attribute vec2 aPic;', deform: 'vPic = aPic;', tint: 'base = texture2D(uAlbum, vPic).rgb * 1.15; wear = .12;', shade: daylight }),
      album,
    ]
  }, [room, panes, cells, size])
  const [beam, light, motes, dust] = useMemo(() => {
    // The beam is the window's outline, stretched down along the light.
    const long = 2.2, w = 0.72, h = 0.65, points = [], reach = []
    const edges = [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [0, -1, 0, 1], [-1, 0, 1, 0]]
    for (const { at, street } of panes) for (const [a, b, c, d] of edges) {
      const corner = (a, b, t) => { points.push(at.x + a * w - 0.26 * t, 1.85 + b * h - 0.82 * t, at.z + (t + 0.05) * (street ? -1 : 1)); reach.push(1 - t / long) }
      corner(a, b, 0); corner(c, d, 0); corner(c, d, long); corner(a, b, 0); corner(c, d, long); corner(a, b, long) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setAttribute('reach', new THREE.Float32BufferAttribute(reach, 1))
    const r = random(8), specks = new THREE.BufferGeometry()
    specks.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 320 * 3 }, (_, i) => (r() - 0.5) * [size.w, 0, size.d][i % 3] || r() * 3), 3))
    const look = { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared }
    return [g, new THREE.ShaderMaterial({
      ...look, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float reach; varying float vReach; varying vec3 vAt; void main(){ vReach = reach; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${common} varying float vReach; varying vec3 vAt; void main(){ float n = noise3(vec3(vAt.x * 3. + vAt.z * .8, vAt.y * 2. + vAt.z * 1.6, uTime * .3)); gl_FragColor = vec4(vec3(.62, .70, .42), .085 * vReach * (.5 + n)); #include <colorspace_fragment>\n }`.replace('#include', '\n#include'),
    }), specks, new THREE.ShaderMaterial({
      ...look,
      vertexShader: `${common} varying float vOn; void main(){ vec3 p = position; p.y = mod(p.y - uTime * .035, 3.); p.x += sin(uTime * .3 + position.z * 7.) * .15; vec4 view = modelViewMatrix * vec4(p, 1.); vOn = smoothstep(.25, .9, -view.z); gl_Position = projectionMatrix * view; gl_PointSize = clamp(9. / -view.z, 1.5, 7.); }`,
      fragmentShader: 'varying float vOn; void main(){ if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(.62, .64, .46, vOn * .55); \n#include <colorspace_fragment>\n }',
    })]
  }, [panes, size])
  useEffect(() => () => [geometry, pictures].forEach((x) => x.dispose()), [geometry, pictures])
  useEffect(() => () => [beam, light, motes, dust, material, prints, album].forEach((x) => x.dispose()), [beam, light, motes, dust, material, prints, album])
  return (
    <group position={room.home}>
      <mesh geometry={geometry} material={material} onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); approach(e.point) } }} />
      <mesh geometry={pictures} material={prints} />
      {/* open water, seen through whatever has fallen in */}
      <mesh position-y={3}><sphereGeometry args={[18, 24, 16]} /><primitive object={open} attach="material" /></mesh>
      <mesh geometry={beam} material={light} renderOrder={5} />
      <points geometry={motes} material={dust} renderOrder={6} />
    </group>
  )
}

function Room({ room, walls, onNote }) {
  const { curios, frame, photos = [] } = room
  const spots = useMemo(() => curios.map((c) => c.at.clone().applyMatrix4(frame)), [curios, frame])
  const shining = useMemo(() => spots.filter((_, i) => !curios[i].quiet), [spots, curios])
  const solid = useMemo(() => {
    if (!room.solid) return walls
    const m = new THREE.Mesh(room.solid)
    m.applyMatrix4(frame); m.updateMatrixWorld()
    return [m]
  }, [room, walls, frame])
  // The tram is part of the town, so ask the town what was clicked.
  const lookCloser = (e) => {
    if (e.delta >= 8) return
    e.stopPropagation()
    const [hit] = new THREE.Raycaster(e.ray.origin, e.ray.direction, 0.1, room.reach ?? 7).intersectObjects(solid)
    if (hit) approach(hit.point, 1.25)
  }
  return (
    <>
      {room.inPlace
        ? <mesh position={place.at.clone().applyMatrix4(frame)} onClick={lookCloser}><sphereGeometry args={[(room.reach ?? 14) + 5, 12, 8]} /><meshBasicMaterial visible={false} side={THREE.BackSide} /></mesh>
        : <Furnished room={room} />}
      <Sparkles spots={shining} lift={0.12} />
      {curios.map((c, i) => (
        <mesh key={i} position={spots[i]}
          onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); approach(spots[i], c.quiet ? 1.9 : room.solid ? 1.6 : 0.9, c.quiet ? 0.5 : 0); onNote(c.text) } }}
          onPointerOver={() => cursor('pointer')} onPointerOut={() => cursor('')}>
          <sphereGeometry args={[room.solid ? 0.6 : room.inPlace ? 0.3 : 0.32, 8, 6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      ))}
      {photos.map((p, i) => (
        <mesh key={`photo${i}`} position={p.at.clone().applyMatrix4(frame)}
          onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); approach(e.object.position, p.wide * 1.25 + 0.12); onNote({ text: p.shot.text, date: p.shot.date, image: p.print.toDataURL('image/jpeg', 0.85) }) } }}
          onPointerOver={() => cursor('zoom-in')} onPointerOut={() => cursor('')}>
          <sphereGeometry args={[p.wide * 0.6, 8, 6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      ))}
    </>
  )
}

/**
 * The view from a home's windows is the real street, drawn from where the window would be: a second camera
 * stands outside, matching every move you make in here. All windows in one wall share a picture; only the
 * nearest wall you can see is drawn each frame, and any other shows plain green water.
 */
function Outlook({ room, door, outside, leaves, indoors }) {
  const { gl, scene, camera, size, viewport } = useThree()
  const kit = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    const eye = new THREE.PerspectiveCamera()
    eye.matrixAutoUpdate = false
    const spot = door.at.clone().addScaledVector(door.out, 0.55)
    spot.y += 1.9 // upstairs, looking down the street
    const inverse = room.frame.clone().invert()
    const walls = [false, true].map((street) => {
      const panes = room.panes.filter((p) => p.street === street), s = street ? 1 : -1
      if (!panes.length) return null
      const { at } = panes[0]
      const across = new THREE.Matrix4().makeRotationY(Math.atan2(s * door.out.x, s * door.out.z)).setPosition(spot)
        .multiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z)).multiply(inverse)
      const material = new THREE.ShaderMaterial({
        uniforms: { ...shared, uView: { value: target.texture }, uSize: { value: new THREE.Vector2() }, uLive: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `${common} uniform sampler2D uView; uniform vec2 uSize; uniform float uLive; varying vec2 vUv;
          void main() {
            vec3 far = waterTone(vec3(0., vUv.y * .5 - .1, 1.)) * 1.15;
            vec3 col = mix(far, texture2D(uView, gl_FragCoord.xy / uSize).rgb * 1.3 + .015, uLive);
            // most of the glass is gone; what is left has clouded over
            vec2 p = vUv * vec2(1.44, 1.3);
            float rim = min(min(vUv.x, 1. - vUv.x) * 1.44, min(vUv.y, 1. - vUv.y) * 1.3);
            float shard = step(rim, noise3(vec3(p * 4.5, 3.)) * .34 - .04);
            float cloud = noise3(vec3(p * 9., 8.));
            col = mix(col, col * .55 + vec3(.13, .17, .1) * (.6 + cloud * .7), shard);
            gl_FragColor = vec4(col, 1.);
            #include <colorspace_fragment>
          }`,
      })
      return { panes, across, material, s }
    }).filter(Boolean)
    return { target, eye, spot, walls, plane: new THREE.Plane(), clip: new THREE.Vector4(), q: new THREE.Vector4() }
  }, [room, door])
  useEffect(() => () => { kit.target.dispose(); kit.walls.forEach((w) => w.material.dispose()) }, [kit])

  useFrame(() => {
    const { target, eye, walls, spot, plane, clip, q } = kit
    // Which window matters most from here: one in this room, then the nearest in view.
    let best = null, score = Infinity
    const mine = room.areas ? roomAt(room.areas, place.at) : 0, seen = new THREE.Vector3(), ahead = camera.getWorldDirection(new THREE.Vector3())
    for (const wall of walls) for (const pane of wall.panes) {
      seen.copy(pane.at).applyMatrix4(room.frame).sub(camera.position)
      const d = seen.length()
      if (d > 1.5 && seen.dot(ahead) / d < 0.45) continue
      const s = d + (room.panes.indexOf(pane) === mine ? 0 : 6)
      if (s < score) { score = s; best = wall }
    }
    for (const wall of walls) wall.material.uniforms.uLive.value = wall === best ? 1 : 0
    live.eye.setFromMatrixPosition(eye.matrix.multiplyMatrices((best ?? walls[0]).across, camera.matrixWorld))
    if (!best) return
    const w = Math.round(size.width * viewport.dpr), h = Math.round(size.height * viewport.dpr)
    best.material.uniforms.uSize.value.set(w, h)
    target.setSize(Math.round(w * 0.6), Math.round(h * 0.6))
    eye.projectionMatrix.copy(camera.projectionMatrix)
    eye.updateMatrixWorld(true)
    // Start drawing at the window itself, so the house's own walls don't block the view.
    plane.setFromNormalAndCoplanarPoint(door.out, spot).applyMatrix4(eye.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const e = eye.projectionMatrix.elements
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
    clip.multiplyScalar(2 / clip.dot(q))
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    outside.current.visible = leaves.visible = true
    indoors.current.visible = false
    gl.setRenderTarget(target)
    gl.render(scene, eye)
    gl.setRenderTarget(null)
    outside.current.visible = leaves.visible = false
    indoors.current.visible = true
  }, 0.5)
  return kit.walls.flatMap(({ panes, material, s }) => panes.map(({ at }) => (
    <mesh key={`${at.x}/${at.z}`} position={at.clone().applyMatrix4(room.frame)} rotation-y={s > 0 ? Math.PI : 0} material={material}
      onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); approach(e.point, 0.5) } }}
      onPointerOver={() => cursor('zoom-in')} onPointerOut={() => cursor('')}>
      <planeGeometry args={[1.44, 1.3]} />
    </mesh>
  )))
}

export function Interiors({ outside, veil, room, setRoom, setNear, onNote }) {
  const { mesh, places, setAngle } = useLeaves()
  const { camera } = useThree()
  const start = useRef({ at: new THREE.Vector3(), turn: new THREE.Quaternion() })
  const indoorsRef = useRef()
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
        if (!v.began) { v.began = true; nearest = null; setNear(null); start.current.at.copy(camera.position); start.current.turn.copy(camera.quaternion) }
        const long = calm.matches ? 0.4 : 1.5 + start.current.at.distanceTo(door.at) * 0.07, u = Math.min(1, v.t / long)
        if (v.door.kind === 'cemetery' && !calm.matches) {
          const gate = new THREE.Vector3(...furnish(v.door).start).applyMatrix4(cemetery.frame)
          soar(camera, start.current, { at: gate, turn: facing(new THREE.Vector3(-1, 0, 0)) }, u)
        } else if (!calm.matches) {
          const open = outdoors(v.door)
          const step = door.at.clone().addScaledVector(door.out, 2.3), over = open ? new THREE.Vector3(...furnish(v.door).start).applyMatrix4(v.door.frame) : door.at.clone().addScaledVector(door.out, 0.25)
          camera.position.lerpVectors(start.current.at, step, smoothstep(u, 0, 0.62)).lerp(over, smoothstep(u, 0.6, 1))
          camera.quaternion.copy(start.current.turn).slerp(facing(door.out.clone().negate()), smoothstep(u, 0, 0.55))
        }
        dim = outdoors(v.door) ? 0 : smoothstep(u, 0.82, 1)
        if (u === 1) {
          const next = { ...furnish(v.door), id: v.door.id, door }
          place.room = next
          place.at.set(...next.start); place.goal.copy(place.at); place.path = []
          live.look.set(next.turn, 0); live.lookGoal.set(0, -0.08); live.swim.set(0, 0); live.swimGoal.set(0, 0)
          setRoom(next)
          live.visit = { door: v.door, phase: 'room', t: 0 }
        }
      }
      if (live.visit.phase === 'room' || v.phase === 'closing') {
        const { at, goal, room: here } = place, yaw = live.look.x, down = (c) => (live.keys.has(c) ? 1 : 0)
        const ahead = down('KeyW') - down('KeyS'), across = down('KeyD') - down('KeyA'), pace = dt * 2.3 * (here.pace ?? 1), level = Math.cos(live.look.y)
        const before = goal.clone()
        if (ahead || across) { if (place.path.length) { goal.copy(at); before.copy(at) } place.path = [] }
        goal.x += (-Math.sin(yaw) * ahead * level + Math.cos(yaw) * across) * pace
        goal.y += Math.sin(live.look.y) * ahead * pace
        goal.z += (-Math.cos(yaw) * ahead * level - Math.sin(yaw) * across) * pace
        if (here.areas && (ahead || across)) steer(goal, before, here)
        else hold(goal, here.bounds)
        const next = place.path[0] ?? goal
        for (const axis of ['x', 'y', 'z']) at[axis] = damp(at[axis], next[axis], ahead || across ? 9 : place.path.length ? 4 : 3.2, dt)
        if (place.path.length && at.distanceTo(next) < 0.3) place.path.shift()
        camera.position.copy(at)
        if (!calm.matches) camera.position.y += Math.sin(v.t * 0.9) * 0.025
        camera.position.applyMatrix4(here.frame)
        camera.rotation.set(clamp(live.look.y, -1.4, 1.4), yaw, 0, 'YXZ')
        camera.quaternion.premultiply(new THREE.Quaternion().setFromRotationMatrix(here.frame))
        const open = outdoors(v.door)
        dim = open ? 0 : v.phase === 'closing' ? smoothstep(v.t, 0, 0.45) : live.visit === v ? 1 - smoothstep(v.t, 0.1, 0.9) : 1
        if (v.phase === 'closing' && (open || v.t > 0.5)) {
          start.current.at.copy(camera.position); start.current.turn.copy(camera.quaternion)
          setRoom(null)
          onNote(null)
          cursor('')
          live.look.set(0, 0); live.lookGoal.set(0, 0)
          live.visit = { door: v.door, phase: 'out', t: 0 }
        }
      } else if (v.phase === 'out') {
        // The Diver has already put the camera back on the path; drift from the doorstep to there.
        const away = v.door.kind === 'cemetery'
        const u = calm.matches ? 1 : Math.min(1, v.t / (away ? 6 : 1.9)), ease = smoothstep(u, 0.1, 1)
        const home = camera.position.clone(), turn = camera.quaternion.clone()
        const doorstep = door.at.clone().addScaledVector(door.out, 0.9)
        if (away) soar(camera, start.current, { at: home, turn }, u)
        else if (outdoors(v.door)) {
          camera.position.lerpVectors(start.current.at, doorstep, smoothstep(u, 0, 0.5)).lerp(home, smoothstep(u, 0.4, 1))
          camera.quaternion.copy(start.current.turn).slerp(turn, ease)
        } else {
          camera.position.lerpVectors(doorstep, home, ease)
          camera.quaternion.copy(facing(door.out)).slerp(turn, ease)
          dim = 1 - smoothstep(v.t, 0, 0.6)
        }
        if (u === 1) { live.visit = null; document.documentElement.classList.remove('visiting') }
      }
    }
    veil.current.style.opacity = dim
    const inside = live.visit?.phase === 'room' || live.visit?.phase === 'closing'
    const indoors = inside && !outdoors(live.visit.door)
    if (!indoors) live.eye.copy(camera.position)
    const closest = inside ? 0.06 : 0.3 // let things come right up to the eye
    if (camera.near !== closest) { camera.near = closest; camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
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
        const s = d + Math.abs(view.x) * 4 - ({ cemetery: 9, tram: 4 }[p.kind] ?? 0) // rare places come first
        if (s < score) { score = s; best = p }
      }
      nearest = best
      setNear(best ? best.kind ?? 'door' : null)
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
        onPointerMove={(e) => { if (reachable(e)) { hovered.current = e.instanceId; cursor('pointer') } }}
        onPointerOut={() => { hovered.current = -1; cursor('') }} />
      <group ref={indoorsRef}>{room && <Room key={room.id} room={room} walls={walls} onNote={onNote} />}
        {room && !room.inPlace && <Outlook key={`view${room.id}`} room={room} door={room.door} outside={outside} leaves={mesh} indoors={indoorsRef} />}</group>
    </>
  )
}
