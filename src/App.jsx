import { useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { shared } from './paint.js'
import { eyePath, live, lookPath } from './world.js'
import { Drawing } from './Drawing.jsx'
import { Boat, Bubbles, Clouds, Reef, Seabed, Sky, SunShafts, Water, Weed } from './Sea.jsx'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

function Diver({ splash, lines }) {
  const look = useRef(new THREE.Vector3())
  const lean = useRef(new THREE.Vector2())
  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    shared.uTime.value = Math.floor(clock.elapsedTime * 12) / 12 // twelve drawings a second, like cel animation
    live.scroll = calm.matches ? live.target : THREE.MathUtils.damp(live.scroll, live.target, 2.6, dt)
    eyePath.getPoint(live.scroll, camera.position)
    lookPath.getPoint(live.scroll, look.current)
    if (!calm.matches) {
      lean.current.lerp(live.pointer, 1 - Math.exp(-2 * dt))
      camera.position.x += lean.current.x * 0.9
      camera.position.y += Math.sin(clock.elapsedTime * 0.6) * 0.12
      look.current.x += lean.current.x * 2.5
      look.current.y += lean.current.y * 1.6
    }
    camera.lookAt(look.current)
    // A wash of foam hides the moment the camera crosses the surface.
    splash.current.style.opacity = Math.max(0, 1 - Math.abs(camera.position.y) / 1.1)
    for (const el of lines.current.children) {
      const from = +el.dataset.from, to = +el.dataset.to
      const edge = 0.03
      const fade = Math.min((live.scroll - from) / edge + 1, (to - live.scroll) / edge + 1, 1)
      el.style.opacity = Math.max(0, fade)
      el.style.visibility = fade > 0 ? 'visible' : 'hidden'
    }
  })
  return null
}

export default function App() {
  const splash = useRef()
  const lines = useRef()
  useEffect(() => {
    const onScroll = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight
      live.target = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0
    }
    const onMove = (e) => live.pointer.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])
  return (
    <>
      <div className="stage" aria-hidden="true">
        <Canvas flat dpr={[1, 1.25]} camera={{ fov: 46, near: 0.3, far: 900, position: [0, 4.6, 44] }}>
          <Diver splash={splash} lines={lines} />
          <Sky /><Clouds /><Water /><Boat />
          <Seabed /><Reef /><Weed /><SunShafts /><Bubbles />
          <Drawing />
        </Canvas>
      </div>
      <div className="splash" ref={splash} aria-hidden="true" />
      <main className="lines" ref={lines}>
        <header data-from="0" data-to="0.05">
          <h1>The Town Below the Tide</h1>
          <p>Scroll to dive</p>
        </header>
        <p data-from="0.3" data-to="0.4">The sea came in slowly. Nobody minded.</p>
      </main>
      <div className="depth" />
    </>
  )
}
