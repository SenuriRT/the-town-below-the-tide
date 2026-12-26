import { random } from './world.js'

// The families of the town, and the photographs they left. The sea arrived in October 1957.
const LAST = 1957
const pick = (r, list) => list[Math.floor(r() * list.length)]
const starts = ['Marrow', 'Pell', 'Tarn', 'Hollo', 'Wick', 'Sander', 'Brine', 'Gull', 'Thorn', 'Lanter', 'Quill', 'Fenn', 'Orr', 'Cobble']
const ends = ['by', 'more', 'ford', 'mere', 'dale', 'ley', 'sey', 'well', 'ton', 'holm', 'croft', 'wyn']
const firsts = [['Ada', 'Nell', 'Orla', 'Tilda', 'Mina', 'Rosa', 'Edie', 'Junia', 'Petra', 'Wren', 'Isla', 'Hester', 'Lottie', 'Marta'], ['Tom', 'Emil', 'Jonas', 'Abel', 'Otto', 'Rufus', 'Silas', 'Hugo', 'Piet', 'Ned', 'Arlo', 'Caspar', 'Leo', 'Ivo']]
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const words = ['nothing', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen']

/** No two homes share a family. */
export function family(id) {
  const r = random(id * 613 + 77), n = (id * 41 + 5) % (starts.length * ends.length), used = new Set()
  const person = (born, old, woman) => {
    const roll = r() < 0.5, side = woman ?? roll ? 0 : 1
    let name; do name = pick(r, firsts[side]); while (used.has(name)); used.add(name)
    return { name, born, skirt: side === 0, old, hair: pick(r, ['#2a2019', '#4a3524', '#6d4f33', '#8a6a45']), style: Math.floor(r() * 4), hat: Math.floor(r() * 4), coat: 0.25 + r() * 0.55, month: Math.floor(r() * 12), day: 1 + Math.floor(r() * 28) }
  }
  const born = 1886 + Math.floor(r() * 34), parents = [person(born)], kids = []
  parents.push(person(born + Math.floor(r() * 6) - 2, false, !parents[0].skirt)) // a husband and a wife
  let year = Math.max(...parents.map((p) => p.born)) + 21 + Math.floor(r() * 6)
  const wed = year - 1
  for (let i = 0, count = 1 + Math.floor(r() * 4); i < count; i++) { kids.push(person(year)); year += 1 + Math.floor(r() * 4) }
  return { name: starts[n % starts.length] + ends[Math.floor(n / starts.length)], parents, kids, wed, elder: person(born - 27, true) }
}

const scenes = {
  wedding: (f, r) => ({ year: f.wed, month: 3 + Math.floor(r() * 6), who: f.parents, text: pick(r, ['{a} and {b}, married at last. It rained, and nobody minded.', '{a} and {b}. The ring was borrowed until spring.']) }),
  baby: (f, r) => { const k = pick(r, f.kids); return { year: k.born, month: k.month, day: Math.min(28, k.day + 5), who: [...f.parents, k], text: k === f.kids[0] && r() < 0.6 ? `Three of us now. ${k.name} slept through the whole thing.` : `${k.name}, a few days old and already unimpressed.` } },
  birthday: (f, r) => { const k = pick(r, f.kids), age = 3 + Math.floor(r() * 10); return { year: k.born + age, month: k.month, day: k.day, who: [k, ...f.parents, ...f.kids.filter((o) => o !== k)], text: pick(r, [`${k.name} is ${words[age]} today. The cake leaned a little.`, `${words[age][0].toUpperCase() + words[age].slice(1)} candles for ${k.name}, and one for luck.`]) } },
  school: (f, r) => { const k = pick(r, f.kids); return { year: k.born + 6 + Math.floor(r() * 5), month: 8, who: [k], text: pick(r, [`The harbour school. ${k.name} is the one not looking.`, `${k.name}’s class. Two of them went on to be captains.`]) } },
  beach: (f, r) => ({ year: f.kids[0].born + 3 + Math.floor(r() * 12), month: 6 + Math.floor(r() * 2), who: [...f.parents, ...f.kids], text: pick(r, ['Low tide, all of us. We walked out as far as the lighthouse.', 'The hottest day anyone could remember. {a} swam in a hat.']) }),
  harbour: (f, r) => ({ year: f.wed + 2 + Math.floor(r() * 18), month: Math.floor(r() * 12), who: [...f.parents, f.kids[0]], text: pick(r, ['The harbour steps. We counted nineteen that year.', 'Waiting for the evening boat. It was late, as usual.']) }),
  boat: (f, r) => ({ year: f.wed + 4 + Math.floor(r() * 14), month: 3 + Math.floor(r() * 6), who: [f.parents[0], ...f.kids.slice(0, 2)], text: pick(r, ['The new boat. {a} named it after {b}, who gets seasick.', 'First day out. We caught one fish and a boot.']) }),
  snow: (f, r) => ({ year: f.kids[0].born + 4 + Math.floor(r() * 9), month: pick(r, [0, 1, 11]), who: [...f.kids, f.parents[1]], text: pick(r, ['The winter it snowed on the harbour.', 'Snow up to the sill. The snowman was given {b}’s good scarf.']) }),
  garden: (f, r) => ({ year: f.wed + 5 + Math.floor(r() * 15), month: 4 + Math.floor(r() * 4), who: [...f.kids, f.parents[0]], text: pick(r, ['The swing {a} put up in the plum tree.', 'Plums everywhere. We were ill for two days.']) }),
  lighthouse: (f, r) => ({ year: f.wed + 1 + Math.floor(r() * 20), month: 5 + Math.floor(r() * 4), who: [...f.parents, ...f.kids.slice(0, 2)], text: pick(r, ['Picnic at the lighthouse. The gulls had most of it.', 'You could see the whole town from up there.']) }),
  tram: (f, r) => ({ year: Math.max(1921, f.wed + 3 + Math.floor(r() * 16)), month: Math.floor(r() * 12), who: [f.parents[1], ...f.kids.slice(0, 3)], text: pick(r, ['The number 4 tram. It went all the way to the bell tower for a penny.', '{b} and the tram that was always full.']) }),
  portrait: (f, r) => ({ year: f.elder.born + 50 + Math.floor(r() * 14), month: Math.floor(r() * 12), who: [f.elder], text: pick(r, [`Old ${f.elder.name}. Would not smile, so somebody told a joke just after.`, `${f.elder.name}, who said the sea would want its street back one day.`]) }),
  trade: (f, r) => ({ year: f.wed + 1 + Math.floor(r() * 9), month: 1 + Math.floor(r() * 9), who: f.parents, text: pick(r, [`Our first year of ${f.trade}. {a} swept the step twice.`, `The day we painted our own name over the door: ${f.name}.`]) }),
  water: (f, r) => ({ year: LAST, month: 7 + Math.floor(r() * 2), who: [...f.parents, ...f.kids.slice(0, 2)], text: pick(r, ['The water reached the step today. We took one more, for the album.', 'Last one before we go. {b} left the lamp lit and the door open.', 'Wet feet, all of us. It didn’t feel like an ending.']) }),
}

/** Picks what a family photographed. Ages follow the dates, so people grow up from one picture to the next. */
export function album(f, r, count) {
  const list = [r() < 0.6 ? 'water' : 'wedding', 'trade']
  const rest = Object.keys(scenes).filter((n) => n !== 'water' && !list.includes(n)).map((n) => [r(), n]).sort((a, b) => a[0] - b[0])
  list.push(...rest.map(([, n]) => n))
  return list.slice(0, count).map((scene) => {
    const s = scenes[scene](f, r)
    s.year = Math.min(s.year, scene === 'water' ? LAST : LAST - 1)
    const who = s.who.map((p) => ({ ...p, age: s.year - p.born })).filter((p) => p.age >= 0 && p.age < 85).slice(0, 5)
    const date = `${s.day ?? 1 + Math.floor(r() * 28)} ${months[s.month]} ${s.year}`
    return { scene, who, date, seed: Math.floor(r() * 1e6), sign: f.name, text: s.text.replaceAll('{a}', f.parents[0].name).replaceAll('{b}', f.parents[1].name) }
  })
}

// ---- drawing them: brown ink and wash, then fifty years of salt water ----
export const PHOTO = { w: 512, h: 384 }
const grey = (v) => { const t = Math.max(0, Math.min(1, v)); return `rgb(${58 + t * 165},${44 + t * 152},${30 + t * 118})` }

function figure(c, r, p, x, foot, tall) {
  const grown = p.age >= 17 ? 1 : 0.42 + 0.58 * p.age / 17, h = tall * grown * (p.age > 65 ? 0.93 : 1), head = tall * 0.075 * (0.8 + 0.2 * grown), top = foot - h
  const skin = grey(0.86), cloth = grey(p.coat), lines = grey(0.02), wide = head * (p.age > 16 ? 1.75 : 1.5)
  const blob = (fill, path) => { c.beginPath(); path(); c.fillStyle = fill; c.fill(); c.lineWidth = 1.6; c.strokeStyle = lines; c.stroke() }
  const neck = top + head * 2.1, hip = top + h * 0.56
  // legs and shoes
  for (const s of [-1, 1]) { blob(p.skirt ? skin : grey(p.coat * 0.55), () => c.rect(x + s * wide * 0.42 - wide * 0.24, hip, wide * 0.48, foot - hip - 4)); blob(grey(0.08), () => c.ellipse(x + s * wide * 0.5, foot - 3, wide * 0.38, 4.5, 0, 0, 7)) }
  // arms behind, then coat or dress
  for (const s of [-1, 1]) blob(cloth, () => { c.moveTo(x + s * wide * 0.7, neck + 4); c.quadraticCurveTo(x + s * wide * 1.5, neck + h * 0.16, x + s * wide * 1.02, hip + 2); c.lineTo(x + s * wide * 0.7, hip - 2); c.closePath() })
  const hem = p.skirt ? top + h * 0.8 : hip + h * 0.05, flare = p.skirt ? 1.35 : 0.95
  blob(cloth, () => { c.moveTo(x - wide * 0.75, neck + 3); c.quadraticCurveTo(x, neck - 5, x + wide * 0.75, neck + 3); c.lineTo(x + wide * 0.72, hip - h * 0.1); c.lineTo(x + wide * flare, hem); c.lineTo(x - wide * flare, hem); c.lineTo(x - wide * 0.72, hip - h * 0.1); c.closePath() })
  blob(grey(0.92), () => { c.moveTo(x - head * 0.5, neck - 2); c.lineTo(x, neck + head * 0.9); c.lineTo(x + head * 0.5, neck - 2); c.closePath() })
  // head, hair, hat
  const y = top + head * 1.05, hair = p.age > 58 ? grey(0.78) : p.hair
  if (p.skirt) {
    if (p.style % 3 === 0) blob(hair, () => c.arc(x, y - head * 1.15, head * 0.48, 0, 7)) // up in a bun
    else for (const s of [-1, 1]) blob(hair, () => c.ellipse(x + s * head * 0.88, y + head * (p.style === 1 ? 0.3 : 0.6), head * 0.3, head * (p.style === 1 ? 0.7 : 1.05), s * -0.12, 0, 7)) // bobbed, or long
  }
  blob(skin, () => c.ellipse(x, y, head * 0.92, head * 1.05, 0, 0, 7))
  blob(hair, () => { c.arc(x, y - head * 0.12, head * 1.02, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(x + head * (p.style - 1.5) * 0.4, y - head * (0.2 + p.style * 0.12), x - head, y - head * 0.15); c.closePath() })
  if (p.hat === 1 && p.age > 5) { blob(grey(p.coat * 0.7), () => c.ellipse(x, y - head * 0.62, head * 1.55, head * 0.22, 0, 0, 7)); blob(grey(p.coat * 0.7), () => c.rect(x - head * 0.8, y - head * 1.4, head * 1.6, head * 0.8)) }
  if (p.hat === 2 && !p.skirt) blob(grey(0.3), () => { c.arc(x, y - head * 0.45, head * 1.02, Math.PI, 0); c.lineTo(x + head * 1.5, y - head * 0.4); c.closePath() })
  c.fillStyle = lines
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * head * 0.34, y + head * 0.12, head * 0.09, head * 0.14, 0, 0, 7); c.fill() }
  c.beginPath(); c.lineWidth = 1.5; c.arc(x, y + head * 0.34, head * 0.27, 0.3, Math.PI - 0.3); c.stroke()
}
function lineUp(c, r, who, foot, tall, x0 = 95, x1 = 400) {
  const babies = who.filter((p) => p.age < 2), rest = who.filter((p) => p.age >= 2).sort((a, b) => ((a.name.charCodeAt(1) * 7) % 5) - ((b.name.charCodeAt(1) * 7) % 5))
  const gap = Math.min(74, (x1 - x0) / Math.max(1, rest.length)), mid = (x0 + x1) / 2 + (r() - 0.5) * 40
  const at = rest.map((_, i) => mid + (i - (rest.length - 1) / 2) * gap)
  rest.forEach((p, i) => figure(c, r, p, at[i], foot + (i % 2) * 6, tall))
  babies.forEach((p, i) => { // in somebody's arms
    const x = (at[i] ?? mid) + 6, y = foot - tall * 0.58
    c.fillStyle = grey(0.95); c.strokeStyle = grey(0.02); c.lineWidth = 1.6
    c.beginPath(); c.ellipse(x, y, 25, 12, -0.35, 0, 7); c.fill(); c.stroke(); c.fillStyle = grey(0.84); c.beginPath(); c.arc(x + 17, y - 9, 8.5, 0, 7); c.fill(); c.stroke(); c.fillStyle = grey(0); c.fillRect(x + 13.5, y - 10, 2, 2.5); c.fillRect(x + 19, y - 11, 2, 2.5)
  })
}

/** Draws one photograph, white border and all. */
export function develop({ scene, who, date, seed, sign }) {
  const canvas = document.createElement('canvas'), { w, h } = PHOTO, r = random(seed)
  canvas.width = w; canvas.height = h
  const c = canvas.getContext('2d'), L = 20, T = 20, W = w - 40, H = 296, B = T + H
  c.fillStyle = '#d9cba4'; c.fillRect(0, 0, w, h)
  c.save(); c.beginPath(); c.rect(L, T, W, H); c.clip(); c.lineJoin = 'round'
  const box = (v, x, y, a, b, line = true) => { c.fillStyle = grey(v); c.fillRect(x, y, a, b); if (line) { c.lineWidth = 1.5; c.strokeStyle = grey(0.05); c.strokeRect(x, y, a, b) } }
  const shape = (v, ...pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = grey(v); c.fill(); c.lineWidth = 1.5; c.strokeStyle = grey(0.05); c.stroke() }
  const round = (v, x, y, a, b = a) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fillStyle = grey(v); c.fill(); c.lineWidth = 1.5; c.strokeStyle = grey(0.05); c.stroke() }
  const sky = (v = 0.9) => { const g = c.createLinearGradient(0, T, 0, B); g.addColorStop(0, grey(v - 0.12)); g.addColorStop(1, grey(v)); c.fillStyle = g; c.fillRect(L, T, W, H); for (let i = 0; i < 3; i++) { c.fillStyle = grey(0.98); c.beginPath(); c.ellipse(60 + r() * 390, 50 + r() * 60, 40 + r() * 30, 9, 0, 0, 7); c.fill() } }
  const waves = (from, to) => { box(0.55, L, from, W, to - from, false); c.strokeStyle = grey(0.75); c.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = L + r() * W, y = from + 6 + r() * (to - from - 8); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 4, x + 22, y); c.stroke() } }
  const house = (x, y, a, b, v) => { box(v, x, y - b, a, b); shape(0.25, [x - 8, y - b], [x + a / 2, y - b - a * 0.42], [x + a + 8, y - b]); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(0.15, x + a * (0.18 + i * 0.42), y - b + 14 + j * b * 0.42, a * 0.2, b * 0.2) }
  const wall = (v) => { box(v, L, T, W, H, false); for (let i = 0; i < 40; i++) { c.fillStyle = grey(v - 0.08); c.fillRect(L + Math.floor(r() * 14) * 36 + (i % 2) * 18, T + Math.floor(r() * 14) * 18, 30, 13) } }
  const floor = (y, v) => { box(v, L, y, W, B - y, false); c.strokeStyle = grey(v - 0.15); c.lineWidth = 1.5; for (let i = 0; i < 9; i++) { c.beginPath(); const x = L + r() * W, q = y + r() * (B - y); c.moveTo(x, q); c.lineTo(x + 40, q + 2); c.stroke() } }
  const foot = B - 16
  if (scene === 'wedding' || scene === 'portrait') {
    box(0.45, L, T, W, H, false); for (let i = 0; i < 9; i++) { const g = c.createLinearGradient(L + i * 55, 0, L + i * 55 + 55, 0); g.addColorStop(0, grey(0.36)); g.addColorStop(0.5, grey(0.56)); g.addColorStop(1, grey(0.36)); c.fillStyle = g; c.fillRect(L + i * 55, T, 56, H) }
    floor(foot - 30, 0.62)
    if (scene === 'portrait') { shape(0.2, [180, B], [186, 150], [326, 150], [332, B]); figure(c, r, who[0], 256, B + 190, 420) }
    else { lineUp(c, r, who.map((p) => ({ ...p, coat: p.skirt ? 0.95 : 0.12, hat: 0 })), foot, 225); for (let i = 0; i < 7; i++) round(0.95, 250 + (r() - 0.5) * 34, 205 + r() * 18, 6); box(0.8, 420, 190, 34, B); round(0.5, 437, 176, 24, 20) }
  } else if (scene === 'birthday') {
    wall(0.68); for (let i = 0; i < 8; i++) shape(i % 2 ? 0.9 : 0.35, [40 + i * 56, 44 + Math.sin(i) * 6], [72 + i * 56, 46], [56 + i * 56, 74]); lineUp(c, r, who, foot + 14, 205); box(0.95, 70, 236, 372, 80); round(0.92, 256, 232, 46, 10); box(0.88, 224, 196, 64, 32); const age = Math.max(1, Math.min(13, who[0].age)); for (let i = 0; i < age; i++) { const x = 228 + (i + 0.5) * 56 / age; c.fillStyle = grey(0.2); c.fillRect(x, 182, 2, 14); round(1, x + 1, 179, 2.5, 4) } for (let i = 0; i < 5; i++) round(0.8, 100 + i * 78, 262, 17, 6)
  } else if (scene === 'school') {
    wall(0.6); box(0.12, 160, 40, 190, 80); floor(foot - 26, 0.7); const star = who[0]
    for (let line = 0; line < 2; line++) for (let i = 0; i < 6 - line; i++) { const mine = line === 1 && i === 2; figure(c, r, mine && star ? star : { age: 7 + r() * 3, skirt: r() < 0.5, hair: pick(r, ['#2a2019', '#6d4f33']), style: Math.floor(r() * 4), hat: 0, coat: 0.2 + r() * 0.6 }, 84 + line * 30 + i * 68, foot - 34 + line * 34, 190) }
  } else if (scene === 'beach') { sky(); waves(130, 190); box(0.82, L, 190, W, B - 190, false); shape(0.4, [60, 170], [120, 118], [182, 170]); box(0.2, 119, 122, 4, 130); lineUp(c, r, who.map((p) => ({ ...p, coat: 0.35 + (p.coat % 0.4) })), foot, 180, 170, 460); shape(0.75, [70, 280], [84, 252], [98, 280]); shape(0.75, [98, 282], [110, 262], [124, 282]) }
  else if (scene === 'harbour') { sky(0.85); waves(150, 236); for (let i = 0; i < 4; i++) { const x = 60 + i * 115 + r() * 30; c.fillStyle = grey(0.1); c.fillRect(x, 70 + r() * 30, 3, 130); shape(0.2, [x - 38, 188], [x + 42, 188], [x + 28, 212], [x - 26, 212]) } for (let i = 0; i < 4; i++) box(0.72 - i * 0.06, L, 232 + i * 20, W, 22); lineUp(c, r, who, foot, 190) }
  else if (scene === 'boat') { sky(); waves(170, B); lineUp(c, r, who, 268, 180); box(0.15, 368, 40, 5, 200); shape(0.93, [376, 48], [376, 200], [452, 200]); shape(0.3, [70, 220], [456, 214], [410, 292], [118, 292]); box(0.85, 180, 238, 130, 26); c.fillStyle = grey(0.05); c.font = '600 19px "Klee One", cursive'; c.textAlign = 'center'; c.fillText(pick(r, ['Patience', 'Second Try', 'Kittiwake', 'Slow Morning']), 245, 257) }
  else if (scene === 'snow') { sky(0.72); house(40, 220, 120, 110, 0.6); house(210, 215, 100, 130, 0.5); house(360, 220, 110, 100, 0.65); box(0.98, L, 214, W, B, false); lineUp(c, r, who, foot, 180, 60, 340); round(0.97, 410, 278, 30); round(0.97, 410, 234, 21); round(0.97, 410, 202, 14); c.fillStyle = grey(0); c.fillRect(404, 198, 3, 3); c.fillRect(413, 198, 3, 3); box(0.3, 394, 214, 32, 7); for (let i = 0; i < 90; i++) { c.fillStyle = grey(1); c.beginPath(); c.arc(L + r() * W, T + r() * H, 1 + r() * 2.2, 0, 7); c.fill() } }
  else if (scene === 'garden') { sky(); box(0.5, L, 210, W, B, false); box(0.7, L, 178, W, 34); for (let i = 0; i < 16; i++) box(0.85, L + i * 31, 166, 20, 48); box(0.2, 376, 120, 26, 150); for (let i = 0; i < 14; i++) round(0.28 + r() * 0.2, 330 + r() * 130, 50 + r() * 75, 28 + r() * 14); for (const x of [330, 362]) { c.fillStyle = grey(0.1); c.fillRect(x, 110, 2.5, 130) } box(0.4, 324, 238, 46, 7); lineUp(c, r, who, foot, 190, 60, 320) }
  else if (scene === 'lighthouse') { sky(); waves(170, 220); shape(0.5, [L, 230], [150, 170], [330, 190], [492, 250], [492, B], [L, B]); shape(0.93, [108, 178], [118, 62], [158, 62], [168, 178]); box(0.3, 113, 100, 50, 20); box(0.15, 120, 42, 36, 20); shape(0.2, [114, 42], [138, 24], [162, 42]); lineUp(c, r, who, foot, 165, 210, 470); shape(0.9, [60, 270], [190, 262], [210, 296], [44, 300]); round(0.4, 120, 274, 18, 11) }
  else if (scene === 'tram') { sky(0.8); house(30, 210, 90, 120, 0.6); house(400, 210, 90, 140, 0.55); box(0.35, 96, 92, 320, 150); box(0.8, 90, 82, 332, 14); for (let i = 0; i < 5; i++) { box(0.88, 112 + i * 60, 108, 46, 56); if (r() < 0.7) { round(0.8, 135 + i * 60, 142, 12, 14); c.fillStyle = grey(0.15); c.beginPath(); c.arc(135 + i * 60, 136, 12, Math.PI, 0); c.fill() } } round(0.95, 256, 206, 17); c.fillStyle = grey(0); c.font = '700 22px "Klee One", cursive'; c.textAlign = 'center'; c.fillText('4', 256, 214); floor(242, 0.65); lineUp(c, r, who, foot, 165, 60, 450) }
  else { // on their own doorstep
    wall(0.66); box(0.9, 196, 78, 120, 220); box(0.2, 208, 92, 96, 206); for (const x of [52, 370]) { box(0.92, x, 96, 92, 88); box(0.18, x + 8, 104, 34, 72); box(0.18, x + 50, 104, 34, 72); box(0.4, x - 6, 184, 104, 16); for (let i = 0; i < 6; i++) round(0.8, x + 6 + i * 16, 181, 8) } if (scene === 'trade') { box(0.88, 150, 34, 212, 36); c.fillStyle = grey(0.05); c.font = '700 25px "Klee One", cursive'; c.textAlign = 'center'; c.fillText(sign, 256, 61) } floor(272, 0.7); lineUp(c, r, who, foot, 195)
    if (scene === 'baby') round(0.3, 440, 286, 20, 12)
    if (scene === 'water') { c.globalAlpha = 0.8; waves(270, B); c.globalAlpha = 1 }
  }
  // light leaks, stains, scratches and the bloom of salt
  const g = c.createRadialGradient(256, 160, 90, 256, 170, 320); g.addColorStop(0, 'rgba(70,45,20,0)'); g.addColorStop(1, 'rgba(60,40,20,.55)'); c.fillStyle = g; c.fillRect(L, T, W, H)
  c.fillStyle = 'rgba(196,174,120,.2)'; c.fillRect(L, T, W, H); c.restore()
  for (let i = 0; i < 6; i++) { // tide marks, creeping in from the edges
    const a = r() * 6.3, x = 256 + Math.cos(a) * (200 + r() * 90), y = 192 + Math.sin(a) * (150 + r() * 60), size = 30 + r() * 75, p = r() * 6
    c.beginPath()
    for (let t = 0; t < 6.28; t += 0.16) { const q = size * (0.8 + 0.2 * Math.sin(t * 3 + p) + 0.12 * Math.sin(t * 7 + p * 2)); c.lineTo(x + Math.cos(t) * q * 1.25, y + Math.sin(t) * q * 0.8) }
    c.closePath(); c.fillStyle = r() < 0.4 ? 'rgba(112,122,72,.24)' : 'rgba(118,88,48,.18)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(96,74,40,.26)'; c.stroke()
  }
  c.strokeStyle = 'rgba(240,226,190,.6)'; for (let i = 0; i < 6; i++) { c.lineWidth = 0.6 + r(); c.beginPath(); const x = r() * w; c.moveTo(x, r() * 150); c.lineTo(x + (r() - 0.5) * 60, 200 + r() * 180); c.stroke() }
  c.fillStyle = '#4b3a2a'; c.font = '600 32px "Klee One", cursive'; c.textAlign = 'right'; c.save(); c.translate(w - 28, h - 26); c.rotate(-0.012); c.fillText(date, 0, 0); c.restore()
  return canvas
}
