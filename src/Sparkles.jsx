import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { common, shared } from './paint.js'

/** Small hand-drawn sparkles that show where there is something to find. */
export function Sparkles({ spots, hidden = [], lift = 0.75 }) {
  const [geometry, material] = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(spots)
    g.setAttribute('shown', new THREE.BufferAttribute(new Float32Array(spots.length).fill(1), 1))
    return [g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, uniforms: { ...shared, uLift: { value: lift } },
      vertexShader: `${common} uniform float uLift; attribute float shown; varying float vOn;
        void main() {
          vec4 view = viewMatrix * vec4(position + vec3(0., uLift, 0.), 1.);
          float blink = smoothstep(.35, 1., sin(uTime * 2.2 + position.x * 5.));
          vOn = shown * blink * smoothstep(22., 13., -view.z) * step(.5, -view.z);
          gl_Position = projectionMatrix * view;
          gl_PointSize = clamp(420. / -view.z, 14., 64.) * (.6 + .4 * blink);
        }`,
      fragmentShader: `varying float vOn;
        void main() {
          vec2 p = abs(gl_PointCoord - .5) * 2.;
          float star = step(sqrt(p.x) + sqrt(p.y), 1.);
          if (star * vOn < .05) discard;
          gl_FragColor = vec4(1., .95, .62, vOn);
          #include <colorspace_fragment>
        }`,
    })]
  }, [spots, lift])
  useFrame(() => {
    const { shown } = geometry.attributes
    for (let i = 0; i < shown.count; i++) shown.setX(i, hidden[i] ? 0 : 1)
    shown.needsUpdate = true
  })
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={8} />
}
