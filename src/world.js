import * as THREE from 'three'

// Values that change every frame live here, outside React.
export const live = { scroll: 0, target: 0, pointer: new THREE.Vector2() }

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// The street winds up the hill from the deep (z = 14) to the old shore (z = -34).
export const streetX = (z) => Math.sin(z * 0.12) * 3

// Height of the seabed. The surface of the sea is y = 0.
export function ground(x, z) {
  const hill = -30 + smooth(14, -34, z) * 24
  const away = smooth(3, 14, Math.abs(x - streetX(z)))
  const lumps = Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17) * 1.1 + Math.sin(x * 0.07 - z * 0.05) * 1.6
  const valley = smooth(28, 62, Math.abs(x)) * 9
  return hill + lumps * away - valley
}

const v = (x, y, z) => new THREE.Vector3(x, y, z)
const street = (z, up) => v(streetX(z), ground(streetX(z), z) + up, z)

// Each stop is where the camera is and what it looks at.
const stops = [
  [v(0, 4.6, 44), v(0, 8, -30)],
  [v(0, 2.2, 39), v(0, 3.5, -30)],
  [v(0, -3.6, 33), v(0, -14, -6)],
  [v(6, -16, 26), v(-2, -19, -6)],
  [street(9, 3.2), street(-12, 4)],
  [street(-10, 3.4), street(-32, 6)],
  [street(-9, 11), v(-2, -12, -30)],
  [v(12, -7, 6), v(-4, -15, -22)],
  [v(0, -11, 42), v(0, -13, -8)],
]
export const eyePath = new THREE.CatmullRomCurve3(stops.map((s) => s[0]), false, 'centripetal')
export const lookPath = new THREE.CatmullRomCurve3(stops.map((s) => s[1]), false, 'centripetal')
