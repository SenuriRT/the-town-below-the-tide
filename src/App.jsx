import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { shared } from './paint.js'
import { bridges, eyePath, ground, live, lookPath, wide } from './world.js'
import { useControls } from './controls.js'
import { finds } from './finds.js'
import { Drawing } from './Drawing.jsx'
import { Boat, Boulders, Bubbles, Clouds, Seabed, Sky, SunShafts, Water } from './Sea.jsx'
import { Meadow } from './Meadow.jsx'
import { Coral } from './Coral.jsx'
import { Creatures } from './Creatures.jsx'
import { Cemetery } from './Cemetery.jsx'
import { Finds, Town } from './Town.jsx'
import { develop } from './memories.js'
import { Interiors, leave, visitNearest } from './Interiors.jsx'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const UP = new THREE.Vector3(0, 1, 0)
const { clamp, damp } = THREE.MathUtils

function Diver({ splash, lines }) {
  const look = useRef(new THREE.Vector3())
  const lean = useRef(new THREE.Vector2())
  const right = useRef(new THREE.Vector3())
  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const fov = camera.aspect < 0.8 ? 68 : 50 // phones need a taller view to see both sides of the street
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
    shared.uTime.value = Math.floor(clock.elapsedTime * 12) / 12 // twelve drawings a second, like cel animation
    live.scroll = calm.matches ? live.target : damp(live.scroll, live.target, 2.6, dt)
    eyePath.getPoint(live.scroll, camera.position)
    lookPath.getPoint(live.scroll, look.current)
    camera.lookAt(look.current)
    right.current.setFromMatrixColumn(camera.matrix, 0)

    // Swimming off the path: as far as the walls, the paving, the bridges and the surface allow.
    const { x, y, z } = camera.position, under = y < -3 && z < 66
    const down = (code) => (live.keys.has(code) && !live.visit ? 1 : 0)
    live.swimGoal.x += (down('KeyD') - down('KeyA')) * dt * 5
    live.swimGoal.y += (down('KeyW') - down('KeyS')) * dt * 5
    const bridge = bridges.some((b) => Math.abs(z - b) < 7)
    const room = under ? 1.9 + wide(z) * 0.35 : 0
    live.swimGoal.x = clamp(live.swimGoal.x, -room, room)
    live.swimGoal.y = under ? clamp(live.swimGoal.y, ground(x, z) + 1.1 - y, bridge ? 0.7 : Math.max(0, Math.min(13, -2 - y))) : 0
    live.swim.x = damp(live.swim.x, live.swimGoal.x, 4, dt)
    live.swim.y = damp(live.swim.y, live.swimGoal.y, 4, dt)
    camera.position.addScaledVector(right.current, live.swim.x)
    camera.position.y += live.swim.y

    if (!calm.matches) {
      lean.current.lerp(live.pointer, 1 - Math.exp(-2 * dt))
      camera.position.y += Math.sin(clock.elapsedTime * 0.6) * 0.1
    }
    live.look.x = damp(live.look.x, live.lookGoal.x, 9, dt)
    live.look.y = damp(live.look.y, live.lookGoal.y, 9, dt)
    camera.rotateOnWorldAxis(UP, live.look.x - lean.current.x * 0.1)
    const tilt = Math.asin(clamp(camera.getWorldDirection(right.current).y, -1, 1))
    camera.rotateX(clamp(live.look.y + lean.current.y * 0.07, -1.4 - tilt, 1.4 - tilt))

    // A wash of foam hides the moment the camera crosses the surface.
    splash.current.style.opacity = Math.max(0, 1 - Math.abs(camera.position.y) / 1.1)
    for (const el of lines.current.children) {
      const from = +el.dataset.from, to = +el.dataset.to
      const edge = 0.012
      const fade = Math.min((live.scroll - from) / edge + 1, (to - live.scroll) / edge + 1, 1)
      el.style.opacity = Math.max(0, fade)
      el.style.visibility = fade > 0 ? 'visible' : 'hidden'
    }
  })
  return null
}

/** A photograph held up to look at. */
function Photograph({ shot }) {
  const ref = useRef()
  useEffect(() => { const c = ref.current.getContext('2d'); c.clearRect(0, 0, 1024, 768); c.drawImage(develop(shot), 0, 0) }, [shot])
  return <canvas ref={ref} width={1024} height={768} role="img" aria-label={`Old photograph dated ${shot.date}`} />
}

export default function App() {
  const stage = useRef(), splash = useRef(), lines = useRef()
  const [found, setFound] = useState([])
  const [note, setNote] = useState(null)
  const [near, setNear] = useState(null) // what kind of door is close enough to open, if any
  const [room, setRoom] = useState(null) // the room we are in, if any
  const outside = useRef(), veil = useRef()
  useControls(stage)
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(null), note.shot ? 14000 : 7000)
    return () => clearTimeout(t)
  }, [note])
  const onFind = useCallback((f) => {
    setFound((list) => (list.includes(f.id) ? list : [...list, f.id]))
    setNote(f.text)
  }, [])
  return (
    <>
      <div className="stage" ref={stage}>
        <Canvas flat dpr={[1, 1.25]} camera={{ fov: 50, near: 0.3, far: 900, position: [0, 4.6, 96] }}>
          <Diver splash={splash} lines={lines} />
          <group ref={outside}>
            <Sky /><Clouds /><Water /><Boat />
            <Seabed /><Boulders /><Meadow /><Town /><Coral /><Cemetery /><Creatures /><SunShafts /><Bubbles />
            {!room && <Finds found={found} onFind={onFind} />}
          </group>
          <Interiors outside={outside} veil={veil} room={room} setRoom={setRoom} setNear={setNear} onNote={setNote} />
          <Drawing />
        </Canvas>
      </div>
      <div className="splash" ref={splash} aria-hidden="true" />
      <div className="veil" ref={veil} aria-hidden="true" />
      <main className={room ? 'lines away' : 'lines'} ref={lines}>
        <header data-from="0" data-to="0.02">
          <h1>The Town Below the Tide</h1>
          <p>Scroll to dive</p>
        </header>
        <p data-from="0.15" data-to="0.2">The sea came in slowly, in the summer of 1957.</p>
        <p className="keys" data-from="0.24" data-to="0.31">Drag to look around<span className="mouse">. W, A, S and D to swim</span></p>
        <p data-from="0.345" data-to="0.4">The doors were never locked.</p>
        <p data-from="0.5" data-to="0.55">They left the lamps lit, and the lanterns up, in case of visitors.</p>
        <p data-from="0.95" data-to="1">Same town. Taller sky.</p>
      </main>
      <div aria-live="polite">{note && (
        <button className={note.shot ? 'note photo' : 'note'} key={note.text ?? note} onClick={() => setNote(null)}>
          {note.shot && <Photograph shot={note.shot} />}
          {note.text ?? note}
        </button>
      )}</div>
      {found.length > 0 && <p className="tally" role="status">{found.length} of {finds.length} found</p>}
      <nav className="doors">
        {room
          ? <><span className="hint">Click anything to look closer<span className="mouse">. W, A, S and D to move</span></span><button className="paper" onClick={leave}>{room.kind === 'cemetery' ? 'Back to town' : 'Back outside'}</button></>
          : near && <button className="paper" onClick={visitNearest}>{{ gap: 'Go inside', tram: 'Climb aboard', cemetery: 'Visit the cemetery' }[near] ?? 'Open the door'}</button>}
      </nav>
      <div className="depth" />
    </>
  )
}
