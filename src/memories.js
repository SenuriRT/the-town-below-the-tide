import { sitters, soak } from './portraits.js'
import { random } from './world.js'

// The families of the town, and the photographs they left.
//
// The story everything here has to agree with: the town stood from 1402. In the summer of 1957 the sea began to rise,
// slowly. In August and September it reached the doorsteps, and every family that could took one last picture.
// By October they had gone, leaving the lamps lit and the doors unlocked. Nothing is dated later than that.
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
  for (let i = 0, count = 1 + Math.floor(r() * 4); i < count; i++) { const k = person(year); if (!i || year < 1950) kids.push(k); year += 1 + Math.floor(r() * 4) }
  return { name: starts[n % starts.length] + ends[Math.floor(n / starts.length)], parents, kids, wed, elder: person(born - 27, true) }
}

// What each trade put over its door, and what was said about the day it opened. {w} is the wife and {h} the husband.
const shops = {
  fishing: ['Fish', 'The day we opened. {h} had been out since four, and we were sold out by ten.'], baking: ['Bakery', 'Opening day at the bakery. Every loaf was gone by nine.'],
  'music teaching': ['Piano Lessons', '{a} and {b}. Three pupils signed up that first morning.'], 'clock mending': ['Clocks', 'The clock shop, opening day. We opened four minutes late.'],
  dressmaking: ['Dressmaker', 'The dress shop, at last. {w} made everything we have on.'], stargazing: ['Star Charts', 'We sell star charts now. Our first customer wanted to know about the weather.'],
  pottery: ['Pottery', 'The pottery is open. Only one plate broken so far.'], painting: ['Portraits', 'The studio, opening day. The sign took longer than any of the paintings.'],
  'raising a crowd of children': ['', 'Our own front door. Room enough for a crowd, {b} says.'], 'boat building': ['Boats', 'The boatyard is ours. Two orders before lunch.'],
  teaching: ['School', 'The schoolhouse step, on the morning of our first class.'], 'printing the newspaper': ['Newspaper', 'Our first issue went out today. We had spelled our own name wrong.'],
  'shoe mending': ['Shoes', 'Shoes mended while you wait. On the first day, everybody waited.'], 'cutting hair': ['Barber', 'First day at the barber’s. {h} had the first haircut, to show it was safe.'],
  weaving: ['Weavers', 'We sold the first blanket today, and missed it by evening.'], 'delivering the post': ['Post Office', 'The post office step. {a} knows every door in town already.'],
  'mixing remedies': ['Chemist', 'The chemist’s is open. Somebody came in with a cough and stayed for tea.'], 'puppet shows': ['Puppets', 'The puppet theatre, first night. Nine children came, and one dog.'],
  gardening: ['Seeds', 'Seeds and flowers, opening day. {b} gave the first bunch away.'], 'retiring from the sea': ['', '{h} is home from the sea for good. We shall see.'],
  'taking in lodgers': ['Rooms', 'Rooms to let. The first lodger arrived with a parrot.'], 'ringing the bell': ['', 'The door of the bell tower. {a} rings it and {b} counts.'],
}

// Each caption belongs to one picture: whoever it names is standing in it, and whatever it mentions has been drawn.
const either = (r, ...list) => pick(r, list)
const scenes = {
  wedding: (f, r) => ({ year: f.wed, month: 3 + Math.floor(r() * 6), who: f.parents, text: either(r, '{a} and {b}, married at last. It rained all day, and nobody minded.', '{a} and {b}. The ring is borrowed until payday.') }),
  baby: (f, r) => { const k = pick(r, f.kids); return { year: k.born, month: k.month, day: Math.min(28, k.day + 5), who: [...f.parents, k], text: k === f.kids[0] && r() < 0.6 ? `Three of us now. ${k.name} slept through the whole thing.` : `${k.name}, a few days old, and fast asleep for once.` } },
  birthday: (f, r) => {
    const k = pick(r, f.kids), age = Math.min(3 + Math.floor(r() * 10), LAST - 1 - k.born), who = [k, ...f.parents, ...f.kids.filter((o) => o !== k)]
    return { year: k.born + age, month: k.month, day: k.day, who, star: k.name, ...either(r, { lean: true, candles: age, text: `${k.name} is ${words[age]} today. The cake leaned a little.` }, { candles: age + 1, text: `${words[age][0].toUpperCase() + words[age].slice(1)} candles for ${k.name}, and one for luck.` }) }
  },
  school: (f, r) => { const k = pick(r, f.kids), away = r() < 0.5; return { year: k.born + 6 + Math.floor(r() * 4), month: 8, who: [k], star: k.name, away, text: away ? `The harbour school. ${k.name} is the one not looking.` : `${k.name}’s class. ${k.name} is in the middle, standing still for once.` } },
  beach: (f, r) => ({ year: f.kids[0].born + 3 + Math.floor(r() * 9), month: 6 + Math.floor(r() * 2), who: [...f.parents, ...f.kids], ...either(r, { text: 'Low tide, and all of us on the sand. Nobody wanted to go home.' }, { hat: 0, text: 'The hottest day anyone could remember. {a} swam in a hat.' }) }),
  harbour: (f, r) => ({ year: f.kids[0].born + 2 + Math.floor(r() * 12), month: 2 + Math.floor(r() * 8), who: [...f.parents, f.kids[0]], text: either(r, 'On the harbour steps, with the fishing boats in behind us.', 'Waiting for the evening boat. It was late, as usual.') }),
  boat: (f, r) => { const ship = pick(r, ['Patience', 'Second Try', 'Kittiwake', 'Slow Morning']); return { year: f.kids[0].born + 5 + Math.floor(r() * 8), month: 4 + Math.floor(r() * 5), who: [f.parents[0], ...f.kids.slice(0, 2)], from: 3, ...either(r, { ship: f.parents[1].name, text: 'The new boat. {a} named it after {b}, who gets seasick and stayed ashore to take this.' }, { ship, text: `First day out in the ${ship}. We caught one fish and a boot.` }) } },
  snow: (f, r) => ({ year: f.kids[0].born + 4 + Math.floor(r() * 8), month: pick(r, [0, 1, 11]), who: [...f.kids, f.parents[1]], from: 2, text: either(r, 'The winter it snowed on the harbour.', 'The snowman was given {b}’s good scarf.') }),
  garden: (f, r) => ({ year: f.kids[0].born + 4 + Math.floor(r() * 6), who: [...f.kids, f.parents[0]], from: 2, ...either(r, { month: 4 + Math.floor(r() * 4), text: 'The swing {a} put up in the plum tree.' }, { month: 7, plums: true, text: 'Plums everywhere this August. We ate far too many.' }) }),
  lighthouse: (f, r) => ({ year: f.kids[0].born + 3 + Math.floor(r() * 12), month: 5 + Math.floor(r() * 4), who: [...f.parents, ...f.kids.slice(0, 2)], from: 2, gulls: true, text: either(r, 'A picnic by the lighthouse. The gulls had most of it.', 'By the lighthouse. {b} packed enough for twelve, and the gulls noticed.') }),
  tram: (f, r) => ({ year: Math.max(1921, f.kids[0].born + 3 + Math.floor(r() * 12)), month: 2 + Math.floor(r() * 9), who: [f.parents[1], ...f.kids.slice(0, 3)], from: 2, ...either(r, { text: 'The number 4 tram. It goes all the way to the bell tower for a penny.' }, { full: true, text: 'The number 4 was full again. {b} says we should have walked.' }) }),
  portrait: (f, r) => ({ year: f.elder.born + 58 + Math.floor(r() * 7), month: Math.floor(r() * 12), who: [f.elder], ...either(r, { mood: 2, text: `Old ${f.elder.name}, who would not smile for the camera.` }, { mood: 0, text: `${f.elder.name}, who always said the sea would want its street back one day.` }) }),
  trade: (f, r) => { const [sign, text] = shops[f.trade] ?? ['', 'On our own front step.'], home = f.trade === 'retiring from the sea'; return { year: home ? Math.max(f.wed + 2, 1946 + Math.floor(r() * 9)) : f.wed + 1 + Math.floor(r() * 6), month: 1 + Math.floor(r() * 9), who: f.parents, sign: sign && `${f.name} · ${sign}`, text } },
  water: (f, r) => ({ year: LAST, month: 7 + Math.floor(r() * 2), who: [...f.parents, ...f.kids.slice(0, 2)], text: either(r, 'The water reached our step today. We took one more, for the album.', 'The last one before we go. {b} has left the lamp lit and the door unlocked.', 'Wet feet, all of us. It doesn’t feel like an ending.') }),
}

/** Picks what a family photographed. Ages follow the dates, so people grow up from one picture to the next. */
export function album(f, r, count) {
  // Every home has the last picture that was taken in it. The rest is whatever each family cared about.
  const list = ['water', 'trade'], rest = Object.keys(scenes).filter((n) => !list.includes(n)).map((n) => [r(), n]).sort((a, b) => a[0] - b[0])
  list.push(...rest.map(([, n]) => n))
  const [a, b] = f.parents, wife = a.skirt ? a : b, husband = a.skirt ? b : a
  return list.slice(0, count).map((scene) => {
    const s = scenes[scene](f, r)
    if (scene !== 'water') s.year = Math.min(s.year, LAST - 1)
    const who = s.who.map((p) => ({ ...p, age: s.year - p.born })).filter((p) => p.age >= (s.from ?? 0) && p.age < 95).slice(0, 5)
    const date = `${s.day ?? 1 + Math.floor(r() * 28)} ${months[s.month]} ${s.year}`
    return { ...s, scene, who, date, seed: Math.floor(r() * 1e6), first: a.name, text: s.text.replaceAll('{a}', a.name).replaceAll('{b}', b.name).replaceAll('{w}', wife.name).replaceAll('{h}', husband.name) }
  })
}

// ---- drawing them: black and white, then seventy winters of salt water ----
export const PHOTO = { w: 512, h: 384 }
const grey = (v) => { const t = Math.max(0, Math.min(1, v)); return `rgb(${26 + t * 199},${26 + t * 197},${25 + t * 190})` }

const SHARP = 2 // drawn this much larger than it hangs, for looking at up close

/** Stands people in a row and has them drawn; the tallest are not always in the middle, but `star` is. */
function lineUp(c, r, shot, foot, tall, { from = 95, to = 400, dress = 0, mood, who = shot.who } = {}) {
  const babies = who.filter((p) => p.age < 2), rest = who.filter((p) => p.age >= 2).sort((a, b) => ((a.name.charCodeAt(1) * 7) % 5) - ((b.name.charCodeAt(1) * 7) % 5))
  const i = rest.findIndex((p) => p.name === shot.star)
  if (i >= 0) rest.splice(Math.floor(rest.length / 2), 0, ...rest.splice(i, 1))
  const gap = Math.min(84, (to - from) / Math.max(1, rest.length)), mid = (from + to) / 2 + (r() - 0.5) * 20, arms = rest.filter((p) => p.age > 16).sort((a, b) => b.skirt - a.skirt).slice(0, babies.length)
  const people = rest.map((p, i) => {
    const { scene } = shot, grown = p.age >= 17 ? 1 : 0.44 + 0.56 * p.age / 17, cheer = [0, 1, 0, 0, 0][(p.name.length + p.day) % 5]
    return { x: mid + (i - (rest.length - 1) / 2) * gap, foot: foot + (i % 2) * 6, tall: tall * Math.max(grown, scene === 'birthday' ? 0.74 : 0) * (p.age > 65 ? 0.93 : p.skirt && grown === 1 ? 0.95 : 1), p: { ...p, dress, mood: mood ?? cheer, hold: arms.includes(p), wear: p.wear ?? (dress === 1 ? 0 : p.hat === 1 && p.age > 15 && dress !== 4 ? 1 : p.hat === 2 && !p.skirt && p.age > 5 && dress !== 4 ? 2 : 0) } }
  })
  show(c, people.sort((a, b) => a.foot - b.foot))
}
function show(c, people) { const sheet = sitters(people, PHOTO.w, PHOTO.h, SHARP); if (sheet) c.drawImage(sheet, 0, 0, PHOTO.w, PHOTO.h) }

/** Draws one photograph, white border and all. `shot.rot` is how far gone it is, 0 to 1. */
export function develop(shot) {
  const canvas = document.createElement('canvas'), { scene, who, date, seed, sign } = shot, { w, h } = PHOTO, r = random(seed)
  canvas.width = w * SHARP; canvas.height = h * SHARP
  const c = canvas.getContext('2d'), L = 20, T = 20, W = w - 40, H = 296, B = T + H
  c.scale(SHARP, SHARP)
  c.fillStyle = '#d6d2c6'; c.fillRect(0, 0, w, h)
  c.save(); c.beginPath(); c.rect(L, T, W, H); c.clip(); c.lineJoin = 'round'
  const box = (v, x, y, a, b, line = true) => { c.fillStyle = grey(v); c.fillRect(x, y, a, b); if (line) { c.lineWidth = 1.5; c.strokeStyle = grey(0.05); c.strokeRect(x, y, a, b) } }
  const shape = (v, ...pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = grey(v); c.fill(); c.lineWidth = 1.5; c.strokeStyle = grey(0.05); c.stroke() }
  const round = (v, x, y, a, b = a) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fillStyle = grey(v); c.fill(); c.lineWidth = 1.5; c.strokeStyle = grey(0.05); c.stroke() }
  const sky = (v = 0.9) => { const g = c.createLinearGradient(0, T, 0, B); g.addColorStop(0, grey(v - 0.12)); g.addColorStop(1, grey(v)); c.fillStyle = g; c.fillRect(L, T, W, H); for (let i = 0; i < 3; i++) { c.fillStyle = grey(0.98); c.beginPath(); c.ellipse(60 + r() * 390, 50 + r() * 60, 40 + r() * 30, 9, 0, 0, 7); c.fill() } }
  const waves = (from, to) => { box(0.55, L, from, W, to - from, false); c.strokeStyle = grey(0.75); c.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = L + r() * W, y = from + 6 + r() * (to - from - 8); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 4, x + 22, y); c.stroke() } }
  const house = (x, y, a, b, v) => { box(v, x, y - b, a, b); shape(0.25, [x - 8, y - b], [x + a / 2, y - b - a * 0.42], [x + a + 8, y - b]); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(0.15, x + a * (0.18 + i * 0.42), y - b + 14 + j * b * 0.42, a * 0.2, b * 0.2) }
  const wall = (v) => { box(v, L, T, W, H, false); for (let i = 0; i < 40; i++) { c.fillStyle = grey(v - 0.08); c.fillRect(L + Math.floor(r() * 14) * 36 + (i % 2) * 18, T + Math.floor(r() * 14) * 18, 30, 13) } }
  const floor = (y, v) => { box(v, L, y, W, B - y, false); c.strokeStyle = grey(v - 0.15); c.lineWidth = 1.5; for (let i = 0; i < 9; i++) { c.beginPath(); const x = L + r() * W, q = y + r() * (B - y); c.moveTo(x, q); c.lineTo(x + 40, q + 2); c.stroke() } }
  const foot = B - 12, line = (at, tall, how) => lineUp(c, r, shot, at, tall, how)
  if (scene === 'wedding' || scene === 'portrait') {
    box(0.45, L, T, W, H, false); for (let i = 0; i < 9; i++) { const g = c.createLinearGradient(L + i * 55, 0, L + i * 55 + 55, 0); g.addColorStop(0, grey(0.36)); g.addColorStop(0.5, grey(0.56)); g.addColorStop(1, grey(0.36)); c.fillStyle = g; c.fillRect(L + i * 55, T, 56, H) }
    floor(foot - 30, 0.62)
    if (scene === 'portrait') { shape(0.2, [180, B], [186, 150], [326, 150], [332, B]); show(c, [{ x: 256, foot: B + 385, tall: 640, p: { ...who[0], mood: shot.mood, wear: 0 } }]) }
    else { line(foot, 262, { dress: 1, mood: 0 }); box(0.8, 420, 190, 34, B); round(0.5, 437, 176, 24, 20) }
  } else if (scene === 'birthday') {
    wall(0.68); for (let i = 0; i < 8; i++) shape(i % 2 ? 0.9 : 0.35, [40 + i * 56, 44 + Math.sin(i) * 6], [72 + i * 56, 46], [56 + i * 56, 74]); line(foot + 22, 232, { from: 60, to: 450, who: who.map((p) => ({ ...p, wear: p.name === shot.star ? 3 : 0 })) }); box(0.95, 70, 236, 372, 80); round(0.92, 256, 262, 50, 10); c.save(); c.translate(256, 262); if (shot.lean) c.rotate(0.13); box(0.88, -34, -26, 68, 26); box(0.6, -34, -17, 68, 5, false); for (let i = 0; i < shot.candles; i++) { const x = -30 + (i + 0.5) * 60 / shot.candles; c.fillStyle = grey(0.2); c.fillRect(x - 1, -37, 2, 11); round(1, x, -40, 2, 3.4) } c.restore(); for (let i = 0; i < 5; i++) if (i !== 2) round(0.8, 100 + i * 78, 270, 17, 6)
  } else if (scene === 'school') {
    wall(0.6); box(0.12, 160, 40, 190, 80); floor(foot - 26, 0.7); const star = who[0], row = []
    for (let line = 0; line < 2; line++) for (let i = 0; i < 6 - line; i++) {
      const mine = line === 1 && i === 2 && star, skirt = r() < 0.5, p = mine ? { ...star, look: shot.away ? 1 : 0, mood: shot.away ? 2 : 0 } : { name: 'abcdefghijk'[line * 6 + i] + 'klmnopqrstu'[Math.floor(r() * 11)], age: 7 + Math.floor(r() * 3), skirt, hair: pick(r, ['#2a2019', '#6d4f33', '#4a3524']), style: Math.floor(r() * 4), mood: pick(r, [0, 0, 1, 2]), coat: 0.2 + r() * 0.6 }
      row.push({ x: 84 + line * 34 + i * 69, foot: foot - 40 + line * 38, tall: 122 + p.age * 5, p: { ...p, dress: 2, wear: 0 } })
    }
    show(c, row)
  } else if (scene === 'beach') { sky(); waves(130, 190); box(0.82, L, 190, W, B - 190, false); shape(0.4, [60, 170], [120, 118], [182, 170]); box(0.2, 119, 122, 4, 130); line(foot, 205, { from: 150, to: 470, dress: 4, who: who.map((p) => ({ ...p, wear: shot.hat === 0 && p.name === shot.first ? 1 : 0 })) }); shape(0.75, [70, 280], [84, 252], [98, 280]); shape(0.75, [98, 282], [110, 262], [124, 282]) }
  else if (scene === 'harbour') { sky(0.85); waves(150, 236); for (let i = 0; i < 4; i++) { const x = 60 + i * 115 + r() * 30; c.fillStyle = grey(0.1); c.fillRect(x, 70 + r() * 30, 3, 130); shape(0.2, [x - 38, 188], [x + 42, 188], [x + 28, 212], [x - 26, 212]) } for (let i = 0; i < 4; i++) box(0.72 - i * 0.06, L, 232 + i * 20, W, 22); line(foot, 222) }
  else if (scene === 'boat') { sky(); waves(170, B); line(264, 176, { from: 110, to: 345 }); box(0.15, 368, 40, 5, 200); shape(0.93, [376, 48], [376, 200], [452, 200]); shape(0.3, [70, 220], [456, 214], [410, 292], [118, 292]); box(0.85, 180, 238, 130, 26); c.fillStyle = grey(0.05); c.font = '600 19px "Klee One", cursive'; c.textAlign = 'center'; c.fillText(shot.ship, 245, 257) }
  else if (scene === 'snow') { sky(0.72); house(40, 220, 120, 110, 0.6); house(210, 215, 100, 130, 0.5); house(360, 220, 110, 100, 0.65); box(0.98, L, 214, W, B, false); line(foot, 205, { from: 40, to: 365, dress: 3 }); round(0.97, 410, 278, 30); round(0.97, 410, 234, 21); round(0.97, 410, 202, 14); c.fillStyle = grey(0); c.fillRect(404, 198, 3, 3); c.fillRect(413, 198, 3, 3); box(0.3, 394, 214, 32, 7); for (let i = 0; i < 90; i++) { c.fillStyle = grey(1); c.beginPath(); c.arc(L + r() * W, T + r() * H, 1 + r() * 2.2, 0, 7); c.fill() } }
  else if (scene === 'garden') { sky(); box(0.5, L, 210, W, B, false); box(0.7, L, 178, W, 34); for (let i = 0; i < 16; i++) box(0.85, L + i * 31, 166, 20, 48); box(0.2, 376, 120, 26, 150); for (let i = 0; i < 14; i++) round(0.28 + r() * 0.2, 330 + r() * 130, 50 + r() * 75, 28 + r() * 14); for (const x of [330, 362]) { c.fillStyle = grey(0.1); c.fillRect(x, 110, 2.5, 130) } box(0.4, 324, 238, 46, 7); if (shot.plums) for (let i = 0; i < 26; i++) round(0.12, 320 + r() * 160, i < 13 ? 45 + r() * 95 : 262 + r() * 48, 4); line(foot, 214, { from: 40, to: 325 }) }
  else if (scene === 'lighthouse') { sky(); waves(170, 220); shape(0.5, [L, 230], [150, 170], [330, 190], [492, 250], [492, B], [L, B]); shape(0.93, [108, 178], [118, 62], [158, 62], [168, 178]); box(0.3, 113, 100, 50, 20); box(0.15, 120, 42, 36, 20); shape(0.2, [114, 42], [138, 24], [162, 42]); line(foot, 192, { from: 195, to: 480 }); shape(0.9, [60, 270], [190, 262], [210, 296], [44, 300]); round(0.4, 120, 274, 18, 11); for (const [x, y, k] of [[78, 262, 1], [166, 258, -1], [150, 286, -1], [214, 66, 0], [262, 92, 0]]) { if (k) { round(0.97, x, y, 11, 6.5); round(0.97, x + k * 10, y - 7, 5); shape(0.35, [x + k * 14, y - 8], [x + k * 21, y - 6], [x + k * 14, y - 5]); c.fillStyle = grey(0); c.fillRect(x + k * 11, y - 9, 2, 2) } else { c.lineWidth = 2.5; c.strokeStyle = grey(0.1); c.beginPath(); c.moveTo(x - 14, y - 4); c.quadraticCurveTo(x - 6, y - 9, x, y); c.quadraticCurveTo(x + 6, y - 9, x + 14, y - 4); c.stroke() } } }
  else if (scene === 'tram') { sky(0.8); house(30, 210, 90, 120, 0.6); house(400, 210, 90, 140, 0.55); box(0.35, 96, 92, 320, 150); box(0.8, 90, 82, 332, 14); for (let i = 0; i < 5; i++) { box(0.88, 112 + i * 60, 108, 46, 56); if (r() < 0.6 || shot.full) { round(0.8, 135 + i * 60, 142, 12, 14); c.fillStyle = grey(0.15); c.beginPath(); c.arc(135 + i * 60, 136, 12, Math.PI, 0); c.fill() } } round(0.95, 256, 206, 17); c.fillStyle = grey(0); c.font = '700 22px "Klee One", cursive'; c.textAlign = 'center'; c.fillText('4', 256, 214); floor(242, 0.65); line(foot, 192, { from: 50, to: 460 }) }
  else { // on their own doorstep
    wall(0.66); box(0.9, 196, 78, 120, 220); box(0.2, 208, 92, 96, 206); for (const x of [52, 370]) { box(0.92, x, 96, 92, 88); box(0.18, x + 8, 104, 34, 72); box(0.18, x + 50, 104, 34, 72); box(0.4, x - 6, 184, 104, 16); for (let i = 0; i < 6; i++) round(0.8, x + 6 + i * 16, 181, 8) } if (sign) { box(0.88, 116, 32, 280, 38); c.fillStyle = grey(0.05); c.font = '700 25px "Klee One", cursive'; c.textAlign = 'center'; c.fillText(sign, 256, 60, 266) } floor(272, 0.7); line(foot, 226)
    if (scene === 'baby') round(0.3, 440, 286, 20, 12)
    if (scene === 'water') { // over the step and up to their shins
      const top = B - 40, g = c.createLinearGradient(0, top, 0, B); g.addColorStop(0, 'rgba(170,170,166,.62)'); g.addColorStop(1, 'rgba(92,92,90,.92)'); c.fillStyle = g
      c.beginPath(); c.moveTo(L, B); c.lineTo(L, top); for (let x = 0; x <= W; x += 8) c.lineTo(L + x, top + Math.sin(x * 0.09) * 1.6); c.lineTo(L + W, B); c.fill()
      c.lineCap = 'round'
      for (let i = 0; i < 46; i++) { const x = L + 8 + r() * (W - 60), y = top + 4 + r() * (B - top - 7), long = 10 + r() * 30; c.lineWidth = 1 + r() * 1.4; c.strokeStyle = r() < 0.6 ? 'rgba(232,232,226,.75)' : 'rgba(48,48,47,.55)'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + long / 2, y - 3 + Math.sin(i) * 1.5, x + long, y); c.stroke() }
    }
  }
  // light leaks, stains, scratches and the bloom of salt
  const g = c.createRadialGradient(256, 160, 90, 256, 170, 320); g.addColorStop(0, 'rgba(20,20,20,0)'); g.addColorStop(1, 'rgba(18,18,18,.5)'); c.fillStyle = g; c.fillRect(L, T, W, H)
  c.fillStyle = 'rgba(190,188,178,.12)'; c.fillRect(L, T, W, H); c.restore()
  for (let i = 0; i < 6; i++) { // tide marks, creeping in from the edges
    const a = r() * 6.3, x = 256 + Math.cos(a) * (200 + r() * 90), y = 192 + Math.sin(a) * (150 + r() * 60), size = 30 + r() * 75, p = r() * 6
    c.beginPath()
    for (let t = 0; t < 6.28; t += 0.16) { const q = size * (0.8 + 0.2 * Math.sin(t * 3 + p) + 0.12 * Math.sin(t * 7 + p * 2)); c.lineTo(x + Math.cos(t) * q * 1.25, y + Math.sin(t) * q * 0.8) }
    c.closePath(); c.fillStyle = r() < 0.4 ? 'rgba(108,110,96,.18)' : 'rgba(104,98,86,.14)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(84,78,66,.24)'; c.stroke()
  }
  c.strokeStyle = 'rgba(232,230,222,.6)'; for (let i = 0; i < 6; i++) { c.lineWidth = 0.6 + r(); c.beginPath(); const x = r() * w; c.moveTo(x, r() * 150); c.lineTo(x + (r() - 0.5) * 60, 200 + r() * 180); c.stroke() }
  c.fillStyle = '#33312d'; c.font = '600 32px "Klee One", cursive'; c.textAlign = 'right'; c.save(); c.translate(w - 28, h - 26); c.rotate(-0.012); c.fillText(date, 0, 0); c.restore()
  if (shot.rot > 0) soak(canvas, shot.rot, (seed % 997) / 37, scene === 'portrait' ? [0.5, 0.36] : [0.5, 0.5])
  return canvas
}
