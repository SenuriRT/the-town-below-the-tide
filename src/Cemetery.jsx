import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { doors } from './buildings.js'
import { carve, graveyard } from './graves.js'
import { paint } from './paint.js'
import { town } from './Town.jsx'
import { townMaterial } from './townMaterial.js'
import { cemetery, live } from './world.js'

/** The cemetery on its hill, and the lettering on its stones and on the signpost that points to it. */
export function Cemetery() {
  const ref = useRef(), hill = useRef()
  const [geometry, stone, letters, ink, sheet] = useMemo(() => {
    town() // the signpost is part of the town
    const { geometry, stones } = graveyard()
    const post = doors.find((d) => d.kind === 'cemetery').matrix
    const back = cemetery.frame.clone().invert().multiply(post)
    const signs = [0.13, -0.13].map((z) => ({ lines: ['CEMETERY'], w: 1.5, m: back.clone().multiply(new THREE.Matrix4().makeTranslation(-0.45, 2.05, z)).multiply(new THREE.Matrix4().makeRotationY(z < 0 ? Math.PI : 0)) }))
    const all = [...stones, ...signs], { canvas, cell } = carve(all)
    const position = [], normal = [], pic = [], p = new THREE.Vector3()
    all.forEach(({ m, w }, i) => {
      const n = new THREE.Vector3(0, 0, 1).transformDirection(m)
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        p.set((u - 0.5) * w, (v - 0.5) * w, 0.004).applyMatrix4(m)
        position.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); pic.push(...cell(i, u, v))
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('aPic', new THREE.Float32BufferAttribute(pic, 2))
    const sheet = new THREE.CanvasTexture(canvas)
    sheet.anisotropy = 8
    const ink = paint({
      color: '#2b2a22', aged: false, uniforms: { uText: { value: sheet } }, head: 'uniform sampler2D uText; varying vec2 vPic;', vertexHead: 'attribute vec2 aPic;', deform: 'vPic = aPic;',
      tint: 'if (texture2D(uText, vPic).a < .36 + .3 * step(.7, noise3(vWorld * 3.1))) discard;', // worn, but you can still read them
    })
    return [geometry, townMaterial(), g, ink, sheet]
  }, [])
  // Letters drawn before the hand-written font arrives would stay in the wrong one.
  useEffect(() => {
    let on = true
    document.fonts?.load('600 40px "Klee One"').then(() => {
      if (!on) return
      const { canvas } = carve([...graveyard().stones, { lines: ['CEMETERY'] }, { lines: ['CEMETERY'] }])
      sheet.image = canvas; sheet.needsUpdate = true
    })
    return () => { on = false }
  }, [sheet])
  useFrame(() => {
    const near = live.eye.y < 0
    ref.current.visible = near
    hill.current.visible = near && live.eye.distanceTo(cemetery.at) < 90
  })
  return (
    <group ref={ref} matrixAutoUpdate={false} matrix={cemetery.frame}>
      <mesh ref={hill} geometry={geometry} material={stone} />
      <mesh geometry={letters} material={ink} frustumCulled={false} />
    </group>
  )
}
