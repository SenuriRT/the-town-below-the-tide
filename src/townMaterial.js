import * as THREE from 'three'
import { noiseAt, paint } from './paint.js'

/** Draws plaster, tiles, stone, planks and cloth by hand, all long past their best. */
export function townMaterial({ shade = '', tint = '', uniforms = {}, head = '' } = {}) {
  const material = paint({
    vertexColors: true,
    uniforms,
    head: `varying float vKind, vRuin; varying vec3 vAt;${head}`,
    vertexHead: 'attribute float aKind, aRuin; attribute vec3 aAt;',
    deform: `
      vRuin = aRuin; vKind = aKind; vAt = aAt;
      if (aKind > 5.5 && aKind < 6.5) {
        float loose = .5 - aAt.y;
        pos.z += sin(uTime * 1.3 + (modelMatrix * vec4(position, 1.)).x * .8) * loose * .34;
        pos.x += cos(uTime * 1.0 + pos.z * .9) * loose * .2;
      }`,
    tint: `
      float kind = floor(vKind + .5);
      // Whatever the sea has already taken. Kept in step with ruinAt() below.
      float gone = 0.;
      if (vRuin > .001) {
        // Above 5 a wall crumbles from the top down, so nothing is ever left hanging in the water.
        if (vRuin > 5.) gone = noise3(vec3(vWorld.x * .37 + 3., 11.5, vWorld.z * .37)) * .6 + noise3(vec3(floor(vWorld.x * 3.2) * .71, 4.5, floor(vWorld.z * 3.2) * .71)) * .25 + vRuin - 10.;
        else gone = noise3(vWorld * .42 + 11.) * .72 + noise3(vWorld * 1.9) * .2 + noise3(vWorld * 6.) * .08 + vRuin;
        if (gone > 1.) discard;
      }
      if (kind == 6. && noise3(vec3(vAt.x * 5., vAt.y * 2., floor(vWorld.z))) * .95 > vAt.y + .82) discard; // tatters
      float scuff = noise3(vWorld * vec3(1.1, .8, 1.1)) + (noise3(vWorld * 5.) - .5) * .22;
      if (kind == 0.) {
        scuff = max(scuff, step(.9, gone));
        base = mix(base, base * vec3(.9, .86, .84), step(.6, scuff));
        // old bricks where the plaster has fallen away
        vec2 b = vec2(vAt.x + vAt.z, vAt.y) * vec2(1.9, 4.2); b.x += .5 * mod(floor(b.y), 2.);
        vec2 bf = fract(b);
        vec3 brick = vec3(.62, .27, .19) * (.8 + .4 * hash3(vec3(floor(b), 2.)));
        brick = mix(vec3(.72, .6, .5), brick, step(.1, bf.x) * step(.16, bf.y));
        base = mix(base, brick, step(.70, scuff));
      } else if (kind == 1.) {
        float lit = step(.6, base.r);
        float shine = step(.12, vAt.x + vAt.y * .8 + .1) * step(vAt.x + vAt.y * .8 + .1, .34);
        base = mix(base, base * 1.5 + .05, shine * (1. - lit));
        float bar = max(step(abs(vAt.x), .05), step(abs(vAt.y - .08), .035));
        // Almost black: no glass at all. A little red: still whole. Anything else was hit once, and broke in points around the hole.
        float none = step(base.r, .01), intact = step(.06, base.r) * (1. - lit);
        vec2 hit = vAt.xy - (vec2(noise3(vWorld * .31 + 2.), noise3(vWorld * .31 + 9.)) - .5) * .5;
        float around = atan(hit.y, hit.x), far = length(hit), star = floor(around * 2.07 + 20.);
        float jag = abs(fract(around * 2.07 + 20.) - .5) * (.5 + hash3(vec3(star, 2., 6.)));
        float hole = max(none, (1. - intact) * step(far, .14 + .36 * noise3(vWorld * .37 + 5.) + .3 * jag));
        float crack = step(abs(fract(around * 2.07 + 20.) - .5), .012 / max(far, .1)) * step(far, .3 + .4 * hash3(vec3(star, 5., 1.)));
        base = mix(base, vec3(.62, .72, .70), crack * (1. - hole) * (1. - intact * .4));
        // Through the hole there is a room: a far wall, a floor, and something standing in the dark.
        vec3 look = normalize(vWorld - cameraPosition), back = vWorld + look * 2.2 / max(.25, dot(look, -N));
        float drop = back.y - vWorld.y + vAt.y * 1.1, along = dot(back, vec3(N.z, 0., -N.x));
        vec3 room = vec3(.085, .10, .085) * (.7 + .5 * step(.5, fract(along * 1.3))) * step(-1.1, drop);
        room = mix(room, vec3(.035, .035, .03), step(drop, -.15) * step(.52, noise3(vec3(floor(along * 1.1), 3., floor(vWorld.y * .4)))));
        base = mix(base, room + vec3(.05, .045, .025) * step(drop, -1.1), hole);
        wear *= 1. - hole * .7;
        base = mix(base, vec3(.95, .9, .78), bar * step(noise3(vWorld * 1.7), .62 - none * .14));
      } else if (kind == 2. || kind == 7.) {
        vec2 t = kind == 2. ? vec2(vAt.z * 2.4, vAt.x * 2.1) : vec2(atan(vAt.x, vAt.z) * 5., vAt.y * 2.6);
        t.x += .5 * mod(floor(t.y), 2.);
        base *= .86 + .28 * hash3(vec3(floor(t), 5.));
        base = mix(base, vec3(.05, .055, .05), step(.93, hash3(vec3(floor(t), 9.)))); // lost tiles
        base *= 1. - .42 * step(.86, fract(t.y)) - .26 * step(.88, fract(t.x)) * step(fract(t.y), .86);
      } else if (kind == 3.) {
        vec2 t = vec2(vAt.x + vAt.z, vAt.y) * vec2(.95, 1.7); t.x += .5 * mod(floor(t.y), 2.);
        base *= .84 + .3 * hash3(vec3(floor(t), 8.));
        base *= 1. - .3 * max(step(.93, fract(t.x)), step(.88, fract(t.y)));
      } else if (kind == 4.) {
        float t = (vAt.x + vAt.z) * 3.6;
        base *= .84 + .3 * hash3(vec3(floor(t), 1., 3.));
        base *= 1. - .4 * step(.9, fract(t));
      } else if (kind == 5.) {
        base = mix(base, vec3(1., .94, .82), step(.5, fract((vAt.x + vAt.z) * 1.15)));
      }
      else if (kind == 9.) {
        float r = sin((vWorld.x * .5 + vWorld.z) * 5. + noise3(vWorld * .8) * 9.);
        base *= 1. - .13 * step(.35, r);
        wear = .25;
      } else if (kind == 10.) {
        base *= .82 + .36 * smoothstep(0., .8, length(vAt)) - .16 * step(.6, noise3(vAt * 13.));
        wear = .12;
      }
      if (kind != 1. && kind != 6. && kind < 9.) { // the sea has started a garden
        float grow = noise3(vWorld * .55 + 7.) + (noise3(vWorld * 3.1) - .5) * .35;
        base = mix(base, vec3(.13, .21, .10), step(.86 - max(vNormalW.y, 0.) * .3, grow));
        base = mix(base, vec3(.27, .30, .11), step(1.0 - max(vNormalW.y, 0.) * .3, grow));
      }
      ${tint}`,
    shade: `if (!gl_FrontFacing) col *= .4;\n${shade}`,
  })
  material.side = THREE.DoubleSide // through a hole you see the far wall
  return material
}

/** How far gone a point is; above 1 there is nothing there. */
export const ruinAt = (x, y, z, ruin) =>
  ruin <= 0.001 ? 0 : ruin > 5 ? noiseAt(x * 0.37 + 3, 11.5, z * 0.37) * 0.6 + noiseAt(Math.floor(x * 3.2) * 0.71, 4.5, Math.floor(z * 3.2) * 0.71) * 0.25 + ruin - 10 : noiseAt(x * 0.42 + 11, y * 0.42 + 11, z * 0.42 + 11) * 0.72 + noiseAt(x * 1.9, y * 1.9, z * 1.9) * 0.2 + noiseAt(x * 6, y * 6, z * 6) * 0.08 + ruin
