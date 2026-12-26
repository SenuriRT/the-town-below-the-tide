import * as THREE from 'three'

const c = (hex) => ({ value: new THREE.Color(hex) })

// Shared by every material, so changing one value repaints the whole world.
export const shared = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0.45, 0.8, 0.42).normalize() },
  uShallow: c('#86e3cf'),
  uMid: c('#2b9cc4'),
  uDeep: c('#1b5796'),
  uHorizon: c('#c4e8f0'),
  uSky: c('#2583da'),
  uSeaDark: c('#1c6fb0'),
  uSeaMid: c('#2e97c6'),
  uSeaLight: c('#74cfd2'),
}

export const common = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSun, uShallow, uMid, uDeep, uHorizon, uSky, uSeaDark, uSeaMid, uSeaLight;

  float hash3(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  // A net of light: bright along the borders between drifting cells.
  float cells(vec2 p, float t) {
    vec2 cell = floor(p), f = fract(p);
    float first = 8., second = 8.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 id = cell + g;
      vec2 seat = vec2(hash3(vec3(id, 3.)), hash3(vec3(id, 7.)));
      seat = .5 + .42 * sin(t + 6.283 * seat);
      float d = length(g + seat - f);
      if (d < first) { second = first; first = d; } else second = min(second, d);
    }
    return second - first;
  }
  // The same net as short, uneven brush strokes that never quite join up.
  float strokes(vec2 p) {
    p += (vec2(noise3(vec3(p * .8, uTime * .2)), noise3(vec3(p * .8 + 31., uTime * .2))) - .5) * 2.2;
    float gap = noise3(vec3(p * .75 + 5., uTime * .25));
    return step(cells(p, uTime * .6), (gap - .47) * .55);
  }
  // Colour of open water when looking in a direction.
  vec3 waterTone(vec3 dir) {
    vec3 col = mix(uDeep, uMid, smoothstep(-.65, .1, dir.y));
    return mix(col, uShallow, smoothstep(.05, .85, dir.y));
  }
  vec3 throughWater(vec3 col, vec3 world) {
    vec3 ray = world - cameraPosition;
    float d = length(ray);
    vec3 dir = ray / d;
    if (cameraPosition.y < 0.) return mix(waterTone(dir), col, exp(-pow(d * .0145, 1.5)));
    if (world.y < 0.) {
      float wet = d * -world.y / (cameraPosition.y - world.y);
      return mix(uMid, col, exp(-wet * .05));
    }
    return mix(uHorizon, col, exp(-d * .0013));
  }
`

/** A gouache-like material: soft two-tone light, brush noise, and light rippling underwater. */
export function paint({ color = '#ffffff', vertexColors = false, uniforms = {}, head = '', deform = '', tint = '', shade = '' } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors,
    uniforms: { ...shared, uColor: c(color), ...uniforms },
    vertexShader: /* glsl */ `
      ${common}
      ${head}
      varying vec3 vWorld, vNormalW, vTint, vLocal;
      void main() {
        vec3 pos = position;
        vec3 nor = normal;
        vLocal = position;
        ${deform}
        vec4 p = vec4(pos, 1.);
        vTint = vec3(1.);
        #ifdef USE_COLOR
          vTint *= color;
        #endif
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          nor = mat3(instanceMatrix) * nor;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTint *= instanceColor;
        #endif
        vec4 world = modelMatrix * p;
        vWorld = world.xyz;
        vNormalW = normalize(mat3(modelMatrix) * nor);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      ${common}
      ${head}
      uniform vec3 uColor;
      varying vec3 vWorld, vNormalW, vTint, vLocal;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 base = uColor * vTint;
        ${tint}
        float brush = (noise3(vWorld * .9) - .5) * .6 + (noise3(vWorld * vec3(4., 2.2, 4.)) - .5) * .4;
        float light = dot(N, uSun) + brush * .4;
        vec3 col = mix(base * vec3(.42, .52, .82), base * vec3(.84, .88, .98), smoothstep(-.12, -.06, light));
        col = mix(col, base * vec3(1.06, 1.02, .94), smoothstep(.3, .36, light));
        float dab = noise3(vWorld * vec3(2.6, 5., 2.6));
        col *= 1. + (step(.62, dab) - step(dab, .36)) * .1;
        ${shade}
        if (vWorld.y < 0.) {
          float ripple = strokes(vWorld.xz * .5 + vWorld.y * .2) * smoothstep(.1, .5, N.y);
          col = mix(col, base * vec3(1.25, 1.4, 1.2) + .06, ripple * .6 * exp(vWorld.y * .02));
        }
        gl_FragColor = vec4(throughWater(col, vWorld), 1.);
        #include <colorspace_fragment>
      }`,
  })
}
