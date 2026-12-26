import * as THREE from 'three'

// Values that change every frame live here, outside React.
export const live = {
  scroll: 0, target: 0,
  pointer: new THREE.Vector2(),
  look: new THREE.Vector2(), lookGoal: new THREE.Vector2(), // yaw, pitch from dragging
  swim: new THREE.Vector2(), swimGoal: new THREE.Vector2(), // sideways, up from the keyboard
  keys: new Set(),
  eye: new THREE.Vector3(0, 4.6, 96), // where the town is being seen from, also through a window
  stir: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)), // what is pushing through the grass: x, z, reach, strength
  visit: null, // the door being used, while going in, inside, or coming out
}

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// The street climbs from the old harbour (z = 50) to the drowned shore (z = -110).
// [z, height] pairs; flat stretches are squares. The surface of the sea is y = 0.
const climb = [[60, -34], [28, -32.5], [-4, -25], [-26, -23.5], [-62, -12.5], [-88, -11], [-112, -5.5]]
export const streetY = (z) => climb.slice(1).reduce((y, [z1, y1], i) => y + smooth(climb[i][0], z1, z) * (y1 - climb[i][1]), climb[0][1])
export const streetX = (z) => Math.sin(z * 0.045) * 8
// Extra half-width of the paving at the three squares.
const squares = [37, -15, -78]
export const wide = (z) => 7 * squares.reduce((s, c) => s + Math.exp(-(((z - c) / 9) ** 2)), 0)

/** The same street for shaders. */
export const streetGLSL = `
  float streetX(float z) { return sin(z * .045) * 8.; }
  float streetY(float z) { return ${climb[0][1].toFixed(2)} ${climb.slice(1).map(([z, y], i) =>
    `+ smoothstep(0., 1., (z - (${climb[i][0].toFixed(1)})) / (${(z - climb[i][0]).toFixed(1)})) * (${(y - climb[i][1]).toFixed(2)})`).join(' ')}; }
  float wide(float z) { return 7. * (${squares.map((c) => `exp(-pow((z - (${c.toFixed(1)})) / 9., 2.))`).join(' + ')}); }`

// The cemetery has a flat-topped hill to itself, west of the harbour. In its own space the gate is at +z, facing the town.
const hill = { x: -84, z: 24, y: -20 }
export const cemetery = { ...hill, at: new THREE.Vector3(hill.x, hill.y, hill.z), frame: new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(hill.x, hill.y, hill.z) }

export function ground(x, z) {
  const land = seabed(x, z), far = Math.hypot(x - hill.x, z - hill.z)
  if (far > 46) return land
  return land + (hill.y + (Math.sin(x * 0.5) + Math.sin(z * 0.6 + x * 0.2)) * 0.12 - land) * smooth(46, 23, far)
}
function seabed(x, z) {
  const side = Math.abs(x - streetX(z))
  const edge = side - wide(z)
  const town = smooth(62, 46, z)
  const terraces = smooth(6, 30, edge) * 7 * town // houses stack up on both sides
  const lumps = (Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17) * 0.8 + Math.sin(x * 0.07 - z * 0.05) * 1.3) * smooth(4, 16, edge)
  const drifts = (Math.sin(x * 0.55 + z * 0.31) + Math.sin(z * 0.83 - x * 0.23)) * 0.13 + smooth(1.8, 4.4, edge) * 0.5
  return streetY(z) + terraces + lumps + drifts - smooth(38, 72, side) * 20
}

/** A spot beside the street: `side` steps to the right of its centre line, `up` above the ground. */
export function beside(z, side = 0, up = 0) {
  const turn = Math.atan(Math.cos(z * 0.045) * 0.36)
  const x = streetX(z) + Math.cos(turn) * side
  const zz = z - Math.sin(turn) * side
  return { at: new THREE.Vector3(x, ground(x, zz) + up, zz), turn }
}

// Where the street is roofed by a covered bridge.
export const bridges = [-1, -50]

const v = (x, y, z) => new THREE.Vector3(x, y, z)
const above = (z, up, side = 0) => beside(z, side, up).at
const lamp = v(streetX(-128) + 5, 0, -128)
export const lighthouse = lamp

// Each stop is where the camera is and what it looks at.
const stops = [
  [v(0, 4.6, 96), v(0, 9, -30)],
  [v(0, 2.2, 91), v(0, 4.5, -10)],
  [v(-1, -4.5, 84), v(-1, -18, 56)],
  [v(2, -19, 74), above(48, 7)],
  [above(61, 4.2), above(44, 5)],
  [above(49, 3.4), above(32, 3.6, 2)],
  [above(37, 4.2), above(20, 5)],
  [above(26, 3.2), above(12, 4.4)],
  [above(14, 3.1), above(-1, 5)],
  [above(3, 3), above(-13, 4)],
  [above(-9, 3.8), above(-22, 4.6, 4)],
  [above(-20, 3.6), above(-36, 4.5)],
  [above(-32, 3.2), above(-47, 4.6)],
  [above(-44, 3.2), above(-59, 4)],
  [above(-56, 3.2), above(-71, 4.2)],
  [above(-68, 3.6), above(-84, 6, -4)],
  [above(-80, 4.2), above(-96, 7)],
  [v(streetX(-93), -3.6, -93), v(lamp.x, 5, -128)],
  [v(streetX(-97), 3.2, -97), v(lamp.x, 10, -128)],
  [v(streetX(-96) - 2, 6.5, -96), v(lamp.x - 1, 11.5, -128)],
]
export const eyePath = new THREE.CatmullRomCurve3(stops.map((s) => s[0]), false, 'centripetal')
export const lookPath = new THREE.CatmullRomCurve3(stops.map((s) => s[1]), false, 'centripetal')
