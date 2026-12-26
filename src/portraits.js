// The people in the photographs, inked and coloured by a fragment shader. Each person is drawn on a rectangle of
// their own, measured in heads: the feet are at y = 0 and the crown of the head at y = uTall.
const vertex = `#version 300 es
in vec2 corner; uniform vec4 uBox; uniform float uTall; out vec2 p;
void main() { p = mix(vec2(-1.75, -.15), vec2(1.75, uTall + .8), corner); gl_Position = vec4(uBox.xy + p * uBox.zw, 0., 1.); }`

const fragment = `#version 300 es
precision highp float;
in vec2 p; out vec4 paint;
uniform float uTall, uPx, uAge, uLook, uSeed;
uniform int uWoman, uStyle, uHat, uMood, uDress, uHold;
uniform vec3 uHair, uCloth, uTrim, uEye;

const vec3 INK = vec3(.17, .11, .08), SKIN = vec3(.93, .75, .59), CREAM = vec3(.94, .89, .77);
vec3 col = vec3(0.); float seen = 0.;
float S(float d) { return clamp(.5 - d / uPx, 0., 1.); }
/** Ink outline first, then the colour inside it. */
void lay(float d, vec3 fill, float line) { float a = S(d - line); col = mix(col, INK, a); seen = max(seen, a); col = mix(col, fill, S(d)); }
void stroke(float d, vec3 c, float a) { col = mix(col, c, S(d) * a); }
float ball(vec2 q, vec2 r) { return (length(q / r) - 1.) * min(r.x, r.y); }
float limb(vec2 q, vec2 a, vec2 b, float ra, float rb) { vec2 e = b - a; float t = clamp(dot(q - a, e) / dot(e, e), 0., 1.); return length(q - a - e * t) - mix(ra, rb, t); }
/** Straight sides, from half-width w0 at y0 up to w1 at y1. */
float panel(vec2 q, float y0, float w0, float y1, float w1) { float t = clamp((q.y - y0) / (y1 - y0), 0., 1.); return max(abs(q.x) - mix(w0, w1, t), max(y0 - q.y, q.y - y1)); }
float join(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

float child, grown, shoulder, ys, yw, yh, hem;
bool woman, bride, winter;
float faceShape(vec2 q) { vec2 f = q * vec2(1.03, 1.); return join(limb(f, vec2(0., .05), vec2(0., -.13), .405, mix(.335, .36, child)), limb(f, vec2(0., -.12), vec2(0., mix(-.365, -.32, child)), .31, mix(.095, .16, child)), .06); }
float dressShape(vec2 q) { return join(panel(q, yw - .05, .29, ys, shoulder * .80), panel(q, hem, mix(.60, .52, child) + (bride ? .22 : 0.), yw + .08, .27), .10) - .03; }
float coatShape(vec2 q) { return panel(q, yh - (winter ? .55 : .16), mix(.42, .38, child), ys, shoulder * .84) - .05; }
/** Two tones only: the lit side, and the side away from the window. */
vec3 cel(vec3 c, float shifted) { return mix(c, c * vec3(.74, .70, .72), S(-shifted)); }

void eyes(vec2 q) {
  float old = step(58., uAge), h = woman ? .125 : .10, w = woman ? .092 : .085, y = mix(-.06, -.10, child);
  h = mix(h, .13, child) * (1. - old * .32); w = mix(w, .10, child);
  float open = 1.;
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1. : 1.;
    vec2 e = (q - vec2(s * .178, y)) * vec2(s, 1.);
    float brow = abs(e.y - (h + .075 - e.x * e.x * 1.6 - e.x * (uMood == 2 ? -.22 : .10))) - (woman ? .009 : .016) * smoothstep(-.13, .02, e.x + .02);
    stroke(max(brow, abs(e.x) - w * 1.08), old > .5 ? uHair * .7 : mix(uHair, INK, .55), .95);
    float white = ball(e, vec2(w * 1.08, h * open));
    float mask = S(white);
    col = mix(col, vec3(.97, .94, .86), mask);
    col = mix(col, vec3(.78, .72, .66), mask * S(-(e.y - h * open * .55))); // shade of the lid
    vec2 g = e - vec2(s * uLook * .045, -h * .06);
    float iris = ball(g, vec2(w * .74, h * .86));
    vec3 deep = mix(uEye * 1.5 + .08, uEye * .28, smoothstep(-h * .75, h * .5, g.y));
    col = mix(col, INK * .8, mask * S(iris - .012)); col = mix(col, deep, mask * S(iris));
    col = mix(col, INK * .5, mask * S(ball(g, vec2(w * .32, h * .42))));
    col = mix(col, uEye * 1.9 + .18, mask * S(max(ball(g - vec2(0., -h * .5), vec2(w * .42, h * .2)), iris)) * .8);
    vec2 lit = vec2(g.x * s, g.y);
    col = mix(col, vec3(1.), mask * S(ball(lit - vec2(-.026, h * .38), vec2(.030, .036)))); col = mix(col, vec3(1.), mask * S(length(lit - vec2(.034, -h * .42)) - .013) * .9);
    float lid = h * open * sqrt(max(0., 1. - e.x * e.x / (w * w * 1.35)));
    float lash = abs(e.y - lid + .004) - mix(.011, .024, smoothstep(-w, w, e.x)) * (woman ? 1.15 : .9);
    stroke(max(lash, abs(e.x) - w * 1.12), INK, 1.);
    if (woman && old < .5) stroke(limb(e, vec2(w * .98, h * .34 * open), vec2(w * 1.42, h * .62 * open), .012, .002), INK, 1.);
    stroke(max(abs(e.y + lid + .002) - .005, abs(e.x - .01) - w * .55), INK, .8);
    if (old > .5) stroke(max(abs(e.y + h + .035 - e.x * e.x * 2.) - .004, abs(e.x) - w * .8), INK, .5);
  }
  // blush, nose and mouth
  for (float s = -1.; s < 2.; s += 2.) col = mix(col, vec3(.87, .47, .38), .42 * smoothstep(1., .2, length((q - vec2(s * .245, y - .15)) / vec2(.105, .06))) * (woman || child > .4 ? 1. : .5));
  stroke(limb(q, vec2(.012, -.175), vec2(.026, -.200), .006, .008), INK, .75);
  vec2 m = q - vec2(0., mix(-.285, -.275, child));
  if (uMood == 1) { float lips = max(ball(m - vec2(0., .02), vec2(.088, .085)), m.y - .02); lay(lips, vec3(.52, .22, .19), .010); stroke(max(lips, -(m.y + .025)), vec3(.88, .52, .45), 1.); stroke(max(lips, -(m.y - .006)), CREAM, 1.); }
  else if (uMood == 2) stroke(max(abs(m.y + m.x * m.x * 1.2) - .008, abs(m.x) - .062), INK, 1.);
  else stroke(max(abs(m.y + .016 - m.x * m.x * 4.2) - .009, abs(m.x) - .074), INK, 1.);
  if (!woman && uAge > 27. && uSeed > 4.) { vec2 t = vec2(abs(m.x), m.y - .052); lay(max(ball(t - vec2(.055, 0.), vec2(.085, .028)), 0. - t.x - .01), uHair, .005); }
  if (old > .5) for (float s = -1.; s < 2.; s += 2.) stroke(limb(q, vec2(s * .115, -.19), vec2(s * .15, -.27), .003, .005), INK, .5);
  if (old > .5 || (uSeed > 5.6 && child < .2)) { for (float s = -1.; s < 2.; s += 2.) stroke(abs(ball(q - vec2(s * .178, y - .005), vec2(.135, .125))) - .006, INK, .85); stroke(max(abs(q.y - y - .02) - .006, abs(q.x) - .045), INK, .85); }
}

/** Hair that frames the face: a cap, cut away in locks over the forehead. */
float fringe(vec2 q) {
  float part = (float(uStyle) - 1.5) * .12;
  float lock = abs(fract(q.x * (woman ? 4.1 : 4.7) + uSeed * .37 + part * 2.) - .5) * 2.;
  float edge = (woman ? .10 : .15) + lock * (uStyle == 3 && woman ? .04 : .13) + (uStyle == 2 && !woman ? .12 : 0.) + abs(q.x - part) * .16;
  edge -= smoothstep(.24, .37, abs(q.x)) * (woman ? .50 : .26);
  return edge;
}
float cap(vec2 q) {
  float r = .445;
  if (!woman && uStyle != 2) { float a = atan(q.x, q.y - .06); r += .055 * abs(fract(a * 1.75 + uSeed) - .5) * 2. * smoothstep(2., .6, abs(a)); }
  return length((q - vec2(0., .075)) * vec2(1.0, .97)) - r;
}
vec3 hairInk(vec2 q) {
  vec3 c = uHair * mix(.62, 1.02, S(-.10 - q.y + q.x * .35 + .03 * sin(q.x * 40.)));
  float ring = abs(q.y - .285 + q.x * q.x * .75 + .022 * abs(fract(q.x * 9.) - .5)) - .028 * smoothstep(.36, .10, abs(q.x + .06));
  c = mix(c, uHair * 1.5 + .13, S(ring) * .75); // the shine every head of hair has in a cartoon
  float strand = abs(fract(q.x * 6.5 + q.y * q.x * 1.8 + uSeed) - .5);
  return mix(c, uHair * .5, S((strand - .035) * .16) * .55);
}

void main() {
  woman = uWoman == 1; bride = woman && uDress == 1; winter = uDress == 3;
  grown = clamp((uAge - 3.) / 14., 0., 1.); child = 1. - grown;
  shoulder = mix(.40, woman ? .47 : .60, grown);
  ys = uTall - 1.09; yh = uTall * .47; yw = mix(yh, ys, .42);
  hem = bride ? .10 : mix(uTall * .30, uTall * .235, grown);
  vec2 q = p - vec2(0., uTall - .5);
  vec3 cloth = uCloth, dark = uTrim * .55;

  // ---- behind everything: long hair and a veil
  if (bride) { float veil = panel(p, uTall - 3.1, .92, uTall - .1, .42) - .06; float a = S(veil) * .72; col = mix(col, CREAM * .97, a); seen = max(seen, a); stroke(abs(veil) - .006, INK, .5); }
  if (woman) {
    float wave = sin(q.y * 11. + uSeed) * .022;
    if (uStyle == 1) lay(max(ball(q - vec2(0., -.03), vec2(.51, .54)), -.44 - q.y + .05 * abs(fract(q.x * 5.) - .5)), hairInk(q) * .72, .018);
    if (uStyle == 2) lay(panel(q - vec2(wave, 0.), -1.02 + .12 * abs(fract(q.x * 4.) - .5), .40, .10, .42) - .06, hairInk(q) * .70, .018);
    if (uStyle == 0) lay(length(q - vec2(0., .575)) - .185, hairInk(q - vec2(0., .3)), .018); // up in a bun
  }

  // ---- legs and shoes
  float step2 = mix(.15, .19, grown);
  for (float s = -1.; s < 2.; s += 2.) {
    vec2 hip = vec2(s * step2 * .9, yh), foot = vec2(s * step2 * 1.12, .13);
    bool shorts = !woman && uAge < 13.;
    if (woman || shorts) {
      lay(limb(p, hip, foot, mix(.125, .15, grown), .072), cel(SKIN, limb(p + vec2(-.05, 0.), hip, foot, .13, .07)), .016);
      if (uAge < 15.) lay(max(limb(p, hip, foot, .13, .085), p.y - uTall * .13), CREAM, .012);
      if (shorts) lay(limb(p, hip + vec2(0., .1), vec2(s * step2, uTall * .30), .19, .185), cel(dark + .06, limb(p + vec2(-.07, 0.), hip, vec2(s * step2, uTall * .30), .19, .185)), .016);
    } else lay(limb(p, hip, foot + vec2(0., .02), .205, .135), cel(uDress == 1 ? vec3(.17, .16, .17) : dark + .05, limb(p + vec2(-.07, 0.), hip, foot, .205, .135)), .018);
    lay(max(ball(p - vec2(s * (step2 * 1.12 + .035), .075), vec2(.155, .095)), -.0 - p.y), uDress == 4 ? SKIN * .96 : vec3(.21, .15, .12), .014);
  }

  // ---- far arm positions; sleeves
  vec3 sleeve = bride ? CREAM : uDress == 1 ? vec3(.17, .16, .17) : cloth;
  bool bare = (woman || uAge < 13.) && !winter && uDress != 1;
  bool hip2 = uSeed > 2.2 && uSeed < 3.6 && uHold == 0 && uDress != 1, clasp = uHold == 1 || bride || (uSeed > 4.6 && woman);

  // ---- the body
  if (woman) {
    float d = dressShape(p);
    vec3 c = bride ? CREAM : uDress == 2 ? vec3(.24, .29, .38) : cloth;
    vec3 f = cel(c, dressShape(p + vec2(-.13, 0.)));
    float fold = abs(fract(p.x / max(.12, (yw - p.y) * .33 + .28) * 1.35 + .5) - .5);
    f = mix(f, c * .62, S((fold - .03) * .3) * step(p.y, yw - .12) * .8);
    if (uDress == 0 && fract(uSeed * 3.7) > .55) f = mix(f, mix(c, CREAM, .75), S(length(fract(p * 4.2 + vec2(.5 * floor(p.y * 4.2), 0.)) - .5) * .24 - .035)); // spots
    lay(d, f, .018);
    if (!bride) lay(max(d + .0, abs(p.y - yw - .02) - .045), uDress == 2 ? c * .7 : uTrim * .8, .006);
    if (uDress == 0 && child < .5 && fract(uSeed * 1.9) > .5) lay(max(d + .06, panel(p, hem + .22, .34, yw, .2)), CREAM * .96, .010); // an apron
  } else {
    vec3 c = uDress == 1 ? vec3(.17, .16, .17) : cloth;
    bool jacket = uAge >= 15. && uDress != 4;
    vec3 f = cel(jacket || winter ? c : CREAM * .97, coatShape(p + vec2(-.13, 0.)));
    lay(coatShape(p), f, .018);
    if (jacket || winter) {
      float v = (ys - p.y) / (ys - yw + .1);
      if (!winter) {
        lay(max(abs(p.x) - .20 * (1. - v), max(p.y - ys - .04, -v)), CREAM, .010);
        if (uDress == 1) lay(max(abs(p.y - ys + .06) - .015 - abs(p.x) * .45, abs(p.x) - .12), INK * 1.2, .004);
        else lay(max(abs(p.x) - .035 - .03 * v, max(p.y - ys + .02, v - .92)), uTrim * .85, .006);
        stroke(abs(abs(p.x) - .20 * (1. - v) - .085 * smoothstep(1., .2, v)) - .006 + step(1., v) + step(ys, p.y), INK, .7);
      }
      stroke(max(abs(p.x - .005) - .006, max(p.y - yw, yh - p.y - .1)), INK, .7);
      for (float i = 0.; i < 2.; i++) stroke(length(p - vec2(.045, yw - .14 - i * .22)) - .022, INK, .9);
      if (uDress == 1) lay(length(p - vec2(-.27, ys - .24)) - .055, CREAM, .008);
    } else for (float s = -1.; s < 2.; s += 2.) lay(max(abs(p.x - s * (.17 + (p.y - yh) * .03)) - .030, max(p.y - ys, yh - .1 - p.y)), uTrim * .7, .006); // braces
  }

  // ---- arms
  for (float s = -1.; s < 2.; s += 2.) {
    vec2 a = vec2(s * (shoulder * .82), ys - .12), e = vec2(s * (shoulder + .13), yw + .04), h = vec2(s * (shoulder + .06), yh - .02);
    if (hip2 && s > 0.) { e = vec2(shoulder + .36, yw + .10); h = vec2(.36, yw - .10); }
    if (clasp) { e = vec2(s * (shoulder + .12), yw - .02); h = vec2(s * (uHold == 1 ? .20 : .09), yw + (uHold == 1 ? .06 : -.02)); }
    float r = mix(.10, woman ? .105 : .135, grown), arm = min(limb(p, a, e, r * 1.12, r), limb(p, e, h, r, r * .74));
    lay(length((p - h - normalize(h - e) * .05) * vec2(1., .9)) - .088, SKIN, .015);
    lay(arm, cel(bare ? SKIN : sleeve, min(limb(p + vec2(-.06, 0.), a, e, r * 1.12, r), limb(p + vec2(-.05, .03), e, h, r, r * .74))), .016);
    if (bare) { vec2 cuff = mix(a, e, .62); lay(limb(p, a, cuff, r * 1.35, r * 1.4), cel(woman ? (uDress == 2 ? CREAM : cloth) : CREAM * .97, limb(p + vec2(-.06, 0.), a, cuff, r * 1.3, r * 1.4)), .016); }
  }

  // ---- neck and collar
  lay(limb(p, vec2(0., ys - .04), vec2(0., ys + .20), .115, .10), SKIN * vec3(.82, .76, .74), .014);
  if (uDress == 2 && woman) { lay(max(abs(p.x) - .33 + (ys - p.y) * .55, abs(p.y - ys + .13) - .16), vec3(.90, .86, .76), .012); lay(max(abs(p.x) - .05 - (ys - .16 - p.y) * .5, abs(p.y - ys + .27) - .10), vec3(.60, .27, .22), .010); }
  else if (winter) { lay(ball(p - vec2(0., ys + .05), vec2(.27, .115)), cel(uTrim, ball(p - vec2(-.06, ys + .05), vec2(.27, .115))), .014); lay(panel(p - vec2(.13, 0.), ys - .62, .085, ys, .075), uTrim * .92, .012); }
  else if (!bride && (woman || uAge < 15.)) for (float s = -1.; s < 2.; s += 2.) lay(ball((p - vec2(s * .125, ys - .015)) * mat2(.92, s * .38, -s * .38, .92), vec2(.14, .068)), CREAM, .010);

  // ---- a baby in the crook of the arm, or a bunch of flowers
  if (uHold == 1) {
    vec2 b = (p - vec2(.02, yw + .20)) * mat2(.95, -.30, .30, .95);
    lay(ball(b, vec2(.45, .19)), cel(CREAM, ball(b + vec2(0., -.09), vec2(.45, .19))), .016); stroke(abs(b.y + .05 - b.x * .2) - .005 + step(.2, b.x), INK, .5);
    vec2 f = b - vec2(.33, .07);
    lay(length(f) - .165, SKIN, .015); lay(max(length(f) - .17, .085 - f.y - .05 * sin(f.x * 30.)), uHair * 1.1, .006);
    for (float s = -1.; s < 2.; s += 2.) { stroke(max(abs(f.y + .015 - (f.x - s * .06) * (f.x - s * .06) * 8.) - .007, abs(f.x - s * .06) - .034), INK, 1.); stroke(length(f - vec2(s * .095, -.055)) - .024, vec3(.87, .47, .38), .5); }
    stroke(max(abs(f.y + .075) - .006, abs(f.x) - .018), INK, 1.);
  }
  if (bride) for (int i = 0; i < 9; i++) { float a = float(i) * 2.4, r = .055 * sqrt(float(i)); vec2 b = p - vec2(cos(a) * r, yw + .06 + sin(a) * r); lay(length(b) - .075, i % 3 == 0 ? vec3(.80, .50, .44) : i % 3 == 1 ? CREAM : vec3(.86, .74, .50), .010); stroke(length(b) - .02, INK, .35); }

  // ---- the head
  if (!woman || uStyle == 0) for (float s = -1.; s < 2.; s += 2.) lay(ball(q - vec2(s * .385, -.06), vec2(.065, .095)), SKIN * .95, .014);
  if (woman && uStyle == 3) for (float s = -1.; s < 2.; s += 2.) { // plaits
    for (float i = 0.; i < 6.; i++) lay(ball(q - vec2(s * (.40 + .015 * i), -.22 - i * .135), vec2(.095, .088)), uHair * (mod(i, 2.) < 1. ? .92 : .74), .012);
    lay(ball(q - vec2(s * .48, -1.0), vec2(.10, .05)), uTrim, .010);
  }
  float face = faceShape(q);
  vec3 skin = cel(SKIN, faceShape(q + vec2(-.085, .02)));
  float locks = fringe(q);
  skin = mix(skin, SKIN * vec3(.80, .72, .70), S(locks - q.y - .055) * .9); // the fringe throws a shadow
  lay(face, skin, .016);
  if (face < .02) eyes(q - vec2(uLook * .10, -abs(uLook) * .02)); // somebody looking away turns the whole face
  lay(max(cap(q), (locks - q.y) * .62), hairInk(q), .015);

  // ---- hats
  if (uHat == 1) { lay(max(ball(q - vec2(0., .24), vec2(.43, .37)), .20 - q.y), cel(uTrim * .95, ball(q - vec2(-.10, .24), vec2(.43, .37))), .016); lay(max(ball(q - vec2(0., .24), vec2(.44, .38)), abs(q.y - .285) - .05), uTrim * .45, .006); lay(ball(q - vec2(0., .215), vec2(woman ? .68 : .60, .075)), uTrim * 1.05, .016); }
  if (uHat == 2) { lay(ball(q - vec2(.02, .33), vec2(.49, .20)), cel(uTrim * .85, ball(q - vec2(-.08, .36), vec2(.49, .20))), .016); lay(max(ball(q - vec2(.0, .215), vec2(.38, .085)), q.y - .235), uTrim * .55, .014); }
  if (uHat == 3) { float cone = max(abs(q.x) - (.86 - q.y) * .50, .42 - q.y); lay(cone, mix(vec3(.72, .38, .31), CREAM, step(.5, fract((q.y + q.x * .5) * 5.))), .014); lay(length(q - vec2(0., .87)) - .055, CREAM, .010); }
  if (bride) for (float i = -3.; i < 4.; i++) lay(length(q - vec2(i * .115, .40 - i * i * .018)) - .055, mod(i, 2.) == 0. ? CREAM : vec3(.84, .60, .53), .009);

  // Black and white film. Reds come out darker than blues.
  col = vec3(dot(col, vec3(.24, .56, .20)));
  paint = vec4(col * seen, seen);
}`

// What the sea does to a photograph: it fades, spots with mould, and at last the picture lifts off the paper.
const rotVertex = `#version 300 es
in vec2 corner; out vec2 uv; void main() { uv = corner; gl_Position = vec4(corner * 2. - 1., 0., 1.); }`
const rotFragment = `#version 300 es
precision highp float;
in vec2 uv; out vec4 paint;
uniform sampler2D uPrint; uniform float uRot, uKey; uniform vec2 uKeep;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 9.1) * .08; }
void main() {
  vec2 p = vec2(uv.x * 1.333, 1. - uv.y), s = p + uKey;
  float edge = min(min(uv.x, 1. - uv.x) * 1.333, min(uv.y, 1. - uv.y)), wet = cloud(s * 2.3), keep = smoothstep(.42, .05, length((vec2(uv.x, 1. - uv.y) - uKeep) * vec2(1.333, 1.))), ink = smoothstep(.80, .84, p.y);
  // where it got soaked the picture has slipped a little
  vec2 slip = vec2(cloud(s * 5.) - .5, cloud(s * 5. + 9.) - .5) * .022 * uRot * smoothstep(.4, .7, wet);
  vec3 c = texture(uPrint, uv + slip).rgb;
  vec3 bare = vec3(.80, .785, .74) * (.94 + .1 * cloud(s * 14.));
  // fading, in clouds
  float fade = uRot * (.30 + .62 * smoothstep(.30, .72, cloud(s * 1.7 + 11.))) * (1. - .45 * keep) * (1. - ink * .35);
  c = mix(c, mix(vec3(.70), bare, .6), fade);
  // the emulsion going, from the edges inwards, with a dark rim where it curls
  float gone = cloud(s * 3.1 + 21.) - edge * 1.15 + (uRot - .5) * .55 - keep * .30 - ink * .10;
  float lift = smoothstep(.40, .415, gone), rim = smoothstep(.355, .40, gone) - lift;
  c = mix(c, c * .52, rim * .75);
  c = mix(c, bare, lift);
  c = mix(c, bare * .80, lift * smoothstep(.02, .0, abs(fract(cloud(s * 6.) * 7.) - .5) - .02) * .5); // tide lines on the bare paper
  // mould, and runs where water stood
  float patch2 = smoothstep(.50, .72, cloud(s * 2.6 + 5.)), spots = smoothstep(.0, .05, noise(s * 46.) * .7 + noise(s * 19. + 3.) * .3 - .92 + patch2 * .26) * (1. - keep * .7);
  c = mix(c, vec3(.17, .18, .16), spots * .62 * uRot);
  float run = smoothstep(.70, .82, noise(vec2(s.x * 23., s.y * 1.3 + 4.)));
  c = mix(c, c * .72 + .06, run * uRot * .55);
  // a corner that has rotted away altogether
  float corner = length((uv - vec2(step(.5, fract(uKey * 3.7)), step(.5, fract(uKey * 5.3)))) * vec2(1.333, 1.)) + (cloud(s * 8.) - .5) * .16;
  float whole = uRot > .55 ? smoothstep(.0, .012, corner - (uRot - .45) * .52) : 1.;
  c = mix(c, c * .6, (1. - smoothstep(.0, .03, corner - (uRot - .45) * .52)) * step(.55, uRot));
  paint = vec4(c * whole, whole);
}`
let bath
/** Leaves a finished print in the sea for a while. `rot`: 0 as new, 1 nearly gone. `keep`: what is lost last. */
export function soak(print, rot, key, keep) {
  if (!bath) {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
    if (!gl) return
    canvas.width = print.width; canvas.height = print.height
    const program = build(gl, rotVertex, rotFragment)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    canvas.addEventListener('webglcontextlost', () => { bath = undefined })
    bath = { canvas, gl, u: Object.fromEntries(['uRot', 'uKey', 'uKeep'].map((n) => [n, gl.getUniformLocation(program, n)])) }
  }
  const { canvas, gl, u } = bath
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print)
  gl.uniform1f(u.uRot, rot); gl.uniform1f(u.uKey, key); gl.uniform2f(u.uKeep, ...keep)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  const c = print.getContext('2d')
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, print.width, print.height); c.drawImage(canvas, 0, 0)
}

const names = ['uBox', 'uTall', 'uPx', 'uAge', 'uLook', 'uSeed', 'uWoman', 'uStyle', 'uHat', 'uMood', 'uDress', 'uHold', 'uHair', 'uCloth', 'uTrim', 'uEye']
const cloths = ['#a65f4b', '#5c7f86', '#b99653', '#71805a', '#8a6480', '#5f6f8c', '#96735a', '#a08a6c'], eyes = ['#5a3b22', '#3f5c4a', '#41566e', '#6b4a2a']
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

function build(gl, ...sources) {
  const program = gl.createProgram()
  sources.forEach((source, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)) })
  gl.linkProgram(program); gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'corner'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  return program
}
let studio
function setUp() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const program = build(gl, vertex, fragment)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  canvas.addEventListener('webglcontextlost', () => { studio = undefined })
  return { canvas, gl, u: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) }
}

/** How many heads tall somebody is: big-headed when small. */
export const heads = (age) => (age > 65 ? 4.9 : 3.1 + 2.15 * Math.min(1, Math.max(0, (age - 2) / 15)))

/** Draws people, back to front, on a clear sheet of w × h. Each has { p, x, foot, tall } in the sheet's units, and \`t\` seconds have passed. */
export function sitters(list, w, h, scale) {
  studio ??= setUp()
  if (!studio) return null
  const { canvas, gl, u } = studio
  if (canvas.width !== w * scale || canvas.height !== h * scale) { canvas.width = w * scale; canvas.height = h * scale }
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  for (const { p, x, foot, tall } of list) {
    const n = heads(p.age), head = tall / n, seed = (p.name.charCodeAt(0) * 7 + p.name.charCodeAt(1) * 13 + p.name.length * 5) % 63 / 10, tone = Math.floor(p.coat * 100)
    gl.uniform4f(u.uBox, x / w * 2 - 1, 1 - foot / h * 2, head / w * 2, head / h * 2)
    gl.uniform1f(u.uTall, n); gl.uniform1f(u.uPx, 1.15 / (head * scale)); gl.uniform1f(u.uAge, p.age); gl.uniform1f(u.uSeed, seed)
    gl.uniform1f(u.uLook, p.look ?? 0)
    gl.uniform1i(u.uWoman, p.skirt ? 1 : 0); gl.uniform1i(u.uStyle, p.style); gl.uniform1i(u.uHat, p.wear ?? 0); gl.uniform1i(u.uMood, p.mood ?? 0); gl.uniform1i(u.uDress, p.dress ?? 0); gl.uniform1i(u.uHold, p.hold ? 1 : 0)
    gl.uniform3fv(u.uHair, p.age > 58 ? [0.74, 0.71, 0.65] : rgb(p.hair)); gl.uniform3fv(u.uCloth, rgb(cloths[tone % cloths.length])); gl.uniform3fv(u.uTrim, rgb(cloths[(tone * 3 + 2) % cloths.length])); gl.uniform3fv(u.uEye, rgb(eyes[tone % eyes.length]))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  return canvas
}
