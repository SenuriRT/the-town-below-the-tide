import { useEffect } from 'react'
import { live } from './world.js'

export const cursor = (c) => { const s = document.querySelector('.stage'); if (s) s.style.cursor = c }

const swimKeys = { KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1 }

/** Scroll travels, dragging looks around, W A S D swims away from the path (or around a room). */
export function useControls(stage) {
  useEffect(() => {
    const el = stage.current
    let drag = null, lastTop = window.scrollY
    const onScroll = () => {
      if (live.visit) return
      const room = document.documentElement.scrollHeight - window.innerHeight
      live.target = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0
      // Travelling on gently turns your head back to the road.
      const moved = Math.abs(window.scrollY - lastTop) / window.innerHeight
      lastTop = window.scrollY
      if (!drag) live.lookGoal.multiplyScalar(Math.exp(-moved * 2.2))
    }
    const down = (e) => { if (e.button === 0) drag = { id: e.pointerId, x: e.clientX, y: e.clientY } }
    const move = (e) => {
      if (e.pointerType === 'mouse') live.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
      if (!drag || e.pointerId !== drag.id) return
      const speed = 2.6 / Math.min(innerWidth, innerHeight)
      live.lookGoal.x += (e.clientX - drag.x) * speed
      live.lookGoal.y = Math.min(1.35, Math.max(-1.25, live.lookGoal.y + (e.clientY - drag.y) * speed))
      drag.x = e.clientX; drag.y = e.clientY
      el.classList.add('dragging')
    }
    const up = () => { drag = null; el.classList.remove('dragging') }
    const key = (e) => {
      if (!swimKeys[e.code] || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.type === 'keydown') live.keys.add(e.code); else live.keys.delete(e.code)
    }
    const blur = () => { live.keys.clear(); up() }
    onScroll()
    const all = [['scroll', onScroll], ['resize', onScroll], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['keydown', key], ['keyup', key], ['blur', blur]]
    all.forEach(([n, f]) => window.addEventListener(n, f, { passive: true }))
    el.addEventListener('pointerdown', down)
    return () => { all.forEach(([n, f]) => window.removeEventListener(n, f)); el.removeEventListener('pointerdown', down) }
  }, [stage])
}
