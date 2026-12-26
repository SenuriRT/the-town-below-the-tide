import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Box3, Matrix4, Vector3 } from 'three'
import { Kit, PLANKS, STONE } from './kit.js'
import * as build from './buildings.js'
import { townMaterial } from './townMaterial.js'
import { Sparkles } from './Sparkles.jsx'
import { beside, bridges, ground, lighthouse, live, random, streetX, wide } from './world.js'
import { finds } from './finds.js'
import { cursor } from './controls.js'

const NORTH = 48, SOUTH = -104, BLOCK = 11, MURK = 72 // beyond this, the water hides everything

/** Everything is grouped into small blocks, so those out of view cost nothing and near ones hide far ones. */
function plan() {
  const kits = new Map()
  const kitAt = (z, side = 0) => {
    const id = `${Math.floor(z / BLOCK)}/${Math.sign(side) * (Math.abs(side) > 11 + wide(z) ? 2 : 1)}`
    if (!kits.has(id)) kits.set(id, new Kit())
    return kits.get(id)
  }
  const put = (z, side, up, turn, make, shear, tilt) => {
    const { at, turn: a } = beside(z, side, up), k = kitAt(z, side)
    k.group(at.x, at.y, at.z, a + turn, () => make(k), shear, tilt)
  }
  const r = random(77), footprints = [], props = []
  /** The same, for things a fish has to swim around: their size is taken from what was built. */
  const stand = (z, side, up, turn, make, shear, tilt) => {
    const { at, turn: a } = beside(z, side, up), k = kitAt(z, side), from = k.position.length
    put(z, side, up, turn, make, shear, tilt)
    const back = new Matrix4().makeRotationY(a + turn).setPosition(at.x, at.y, at.z).invert(), low = new Box3(), all = new Box3(), p = new Vector3()
    for (let i = from; i < k.position.length; i += 3) { p.fromArray(k.position, i).applyMatrix4(back); all.expandByPoint(p); if (p.y < 1.9) low.expandByPoint(p) }
    if (low.isEmpty()) return
    const mid = low.getCenter(new Vector3()).setY(0).applyMatrix4(back.invert())
    props.push({ at: mid, turn: a + turn, w: low.max.x - low.min.x, d: low.max.z - low.min.z, tall: all.max.y })
  }
  build.doors.length = build.holes.length = 0

  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) {
    for (let z = NORTH - row * 2.4 - r() * 2; z > SOUTH;) {
      const w = 4.7 + r() * 1.6, d = 4.4 + r() * 1.2
      const side = s * (4.7 + wide(z) + d / 2 + row * 8.6 + r() * 0.5)
      const nearBridge = bridges.some((b) => Math.abs(z - b) < 3.2)
      if (!(row === 0 && nearBridge) && !(row === 0 && z < -93)) {
        const spec = { w, d, floors: 1 + Math.floor(r() * 2.2) + (row === 1 && r() < 0.5 ? 1 : 0), shop: row === 0 && z > -40 && r() < 0.5 }
        footprints.push({ ...beside(z, side), w: d + 0.4, d: w + 0.4, tall: 3.4 + spec.floors * 2.7 })
        put(z, side, 0, -s * Math.PI / 2 + (r() - 0.5) * 0.24, (k) => build.house(k, r, spec), [(r() - 0.5) * 0.19, (r() - 0.5) * 0.14])
      }
      z -= w + 0.9 + r() * 1.3
    }
  }
  for (const b of bridges) put(b, 0, 0, 0, (k) => {
    build.bridge(k, r, 5.4)
    for (const s of [-1, 1]) k.box('#bcb0a2', STONE, [s * 6, 2.6, 0], [2.6, 8, 3.8])
  })

  // Nothing may stand in front of a door.
  const doorsteps = build.doors.map((d) => new Vector3(0, 0, 1.6).applyMatrix4(d.matrix))
  const clear = (z, side, room) => {
    const { at } = beside(z, side)
    return doorsteps.every((d) => Math.hypot(d.x - at.x, d.z - at.z) > room)
  }

  // The street itself: lamps, odds and ends, washing and lanterns overhead.
  for (let z = 44, i = 0; z > -90; z -= 11, i++) stand(z, (i % 2 ? 1 : -1) * (3.5 + wide(z)), 0, i % 2 ? Math.PI : 0, (k) => build.lampPost(k), null, i % 3 === 1 ? [1.25, 0.5] : [(r() - 0.5) * 0.4, (r() - 0.5) * 0.4])
  for (let z = 45; z > -90; z -= 3.7) for (const s of [-1, 1]) if (r() < 0.75 && clear(z, s * (3.95 + wide(z)), 1.9)) stand(z, s * (3.95 + wide(z)), 0, s > 0 ? 0 : Math.PI, (k) => build.clutter(k, r), null, r() < 0.4 ? [r() * 0.3, (r() - 0.5) * 0.4] : [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3])
  for (const [z, s] of [[25, 1], [20, -1], [16, 1], [10, -1], [6, 1]]) for (const nudge of [0, 1.5, -1.5, 3, -3]) if (clear(z + nudge, s * 3.75, 2.5)) { stand(z + nudge, s * 3.75, 0, s > 0 ? Math.PI : 0, (k) => build.stall(k, r), null, [(r() - 0.5) * 0.3, s * (0.08 + r() * 0.3)]); break }
  for (let z = 27, i = 0; z > -90; z -= 6.5, i++) {
    if (bridges.some((b) => Math.abs(z - b) < 4)) continue
    const half = 3.9 + wide(z), high = 6.7 + r() * 0.9
    const posts = [-half, half].every((x) => clear(z, x, 1.6)) // each line hangs between two posts of its own
    if (posts) for (const x of [-half, half]) stand(z, x, 0, 0, (k) => k.add('taper', '#5f4a36', PLANKS, [0, 3.7, 0], [0.14, 8.4, 0.14]))
    put(z, 0, 0, 0, (k) => { k.mute = !posts; (i % 3 === 1 ? build.washing : build.bunting)(k, r, [-half, high, (r() * 2 - 1) * 0], i % 4 === 2 ? [-half * 0.72, 0.5, 3.4] : [half, high + (r() - 0.5) * 0.6, (r() * 2 - 1) * 0]); k.mute = false }) // a few have snapped
  }
  for (let z = -27; z > -62; z -= 0.95) { // the long stairway
    if (r() < 0.45) continue // most of it is under the sand now
    const x = streetX(z) + (r() - 0.5) * 1.6
    kitAt(z).box(r() < 0.5 ? '#cfc3ac' : '#b9ac96', STONE, [x, ground(x, z) - 0.12, z], [2.5 + r() * 3, 0.6, 1.02], [(r() - 0.5) * 0.24, beside(z).turn + (r() - 0.5) * 0.25, (r() - 0.5) * 0.16])
  }

  // Landmarks.
  put(49, 0, 0, 0, (k) => build.gate(k))
  put(38, -6, -0.85, 0.5, (k) => build.wreck(k), [0.2, 0.05])
  put(35, 6.7, 0, 0.1, (k) => build.tram(k, r))
  put(-12, 6.3, 0, 0, (k) => build.fountain(k))
  put(-8.5, -7, 0, 0, (k) => build.coralGarden(k, random(9)))
  put(-19.2, -5, 0, 0, (k) => build.cafe(k, r))
  { const { at, turn } = beside(-19.2, -5); for (const [x, z] of [[0, 0], [1.9, 1.5], [-1.5, 2]]) props.push({ at: new Vector3(x, 0, z).applyMatrix4(new Matrix4().makeRotationY(turn).setPosition(at.x, at.y, at.z)), turn, w: 1.4, d: 1.4, tall: 1.05 }) }
  put(-81, -7.2, 0, 0, (k) => build.bellTower(k, r))
  put(-80, 7.4, 0, -0.5, (k) => build.windmill(k, r))
  stand(51.6, -2.7, 0, 0.15, (k) => build.signpost(k), null, [0.04, 0.05])
  for (const [z, side] of [[42, 6.5], [30, -7.5], [28.5, 7.2]]) stand(z, side, 0, r() * 3, (k) => { build.crate(k, 0, 0, 0, 1); build.crate(k, 1.1, 0, 0.2, 0.8, 0.4); build.crate(k, 0.4, 1, 0, 0.7, 0.8); build.barrel(k, -0.9, 0.5) })
  kitAt(lighthouse.z).group(lighthouse.x, ground(lighthouse.x, lighthouse.z), lighthouse.z, 0, () => build.lightTower(kitAt(lighthouse.z)))

  const spots = finds.map((f) => {
    const { at, turn } = beside(f.z, f.side, f.up)
    if (f.id === 'turtle') at.y = beside(-50, 0, 0).at.y + 9.7
    const k = kitAt(f.z)
    k.group(at.x, at.y, at.z, turn, () => f.build(k))
    return at
  })
  const steps = doorsteps
  return { steps, footprints, props, blocks: [...kits.values()].map((k) => {
    // Centre each block on itself, so nearer blocks are drawn first and hide the rest.
    const geometry = k.geometry(), centre = geometry.boundingSphere.center.clone()
    geometry.translate(-centre.x, -centre.y, -centre.z)
    return { geometry, centre }
  }), spots }
}
let cache
export const town = () => (cache ??= plan())

export function Town() {
  const { blocks } = useMemo(town, [])
  const m = useMemo(() => townMaterial(), [])
  const ref = useRef()
  useFrame(() => {
    const murky = live.eye.y < 0
    ref.current.children.forEach((mesh, i) => {
      const { centre, geometry } = blocks[i]
      mesh.visible = !murky || live.eye.distanceTo(centre) - geometry.boundingSphere.radius < MURK
    })
  })
  return <group ref={ref}>{blocks.map(({ geometry, centre }, i) => <mesh key={i} geometry={geometry} position={centre} material={m} />)}</group>
}

export function Finds({ found, onFind }) {
  const { spots } = useMemo(town, [])
  const near = (e) => e.distance < 24
  return (
    <group>
      <Sparkles spots={spots} hidden={finds.map((f) => found.includes(f.id))} />
      {finds.map((f, i) => (
        <mesh key={f.id} position={spots[i]}
          onClick={(e) => { if (e.delta < 8 && near(e)) { e.stopPropagation(); onFind(f) } }}
          onPointerOver={(e) => near(e) && cursor('pointer')} onPointerOut={() => cursor('')}>
          <sphereGeometry args={[f.id === 'turtle' ? 1.7 : 0.95, 8, 6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      ))}
    </group>
  )
}
