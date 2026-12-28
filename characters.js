// Facts are short notes written for JINE. Pictures load live from MyAnimeList (Tenrai API; Jikan's public API shut down on 1 Oct 2026); none are stored in this project.
const API = 'https://api.tenrai.org/v1/'
const CREDIT = 'Pictures from MyAnimeList via Tenrai. Rights stay with their owners.'
const ICON = {
  x: 'M6 6l12 12M18 6L6 18', wind: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7',
  drop: 'M12 3c-4 6-6 8-6 12a6 6 0 0 0 12 0c0-4-2-6-6-12z', moon: 'M14 3a9 9 0 1 0 7 13 8 8 0 0 1-7-13z',
  leaf: 'M20 4C9 4 5 9 5 17v3M5 17c10 1 15-4 15-13', bolt: 'M13 2L5 14h6l-1 8 9-13h-6z',
  fire: 'M12 3c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z', thread: 'M3 12c4-12 12-8 9 0s5 12 9 0',
  cloud: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 10 0 4 4 0 0 1 0 8z', rings: 'M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0',
  gem: 'M12 3l7 9-7 9-7-9zM12 3v18', clock: 'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2'
}
// first name, full name, squad, magic, icon, then facts
const CHARS = [
  ['Asta', 'Asta', 'Black Bulls', 'Anti', 'x', 'Born with no magic power at all', 'Fights with anti-magic swords from a five-leaf grimoire', 'Raised in the Hage village church and wants to be Wizard King'],
  ['Yuno', 'Yuno', 'Golden Dawn', 'Wind', 'wind', 'Holds a four-leaf grimoire', 'Grew up with Asta and is his closest rival', 'Partnered with the wind spirit Sylph, called Bell'],
  ['Noelle', 'Noelle Silva', 'Black Bulls', 'Water', 'drop', 'Born into the royal House Silva', 'Struggled to control her huge mana at first', 'Later fights in a water Valkyrie armor'],
  ['Yami', 'Yami Sukehiro', 'Black Bulls captain', 'Dark', 'moon', 'Came from the Land of the Sun', 'Fights with a katana', 'Pushes his squad past their limits'],
  ['Mimosa', 'Mimosa Vermillion', 'Golden Dawn', 'Plant', 'leaf', 'Noelle’s cousin', 'A skilled healer'],
  ['Luck', 'Luck Voltia', 'Black Bulls', 'Lightning', 'bolt', 'Loves a good fight and rarely stops smiling', 'Often spars with Magna'],
  ['Magna', 'Magna Swing', 'Black Bulls', 'Fire', 'fire', 'Rides his broom like a motorbike', 'Loud, loyal big-brother type'],
  ['Vanessa', 'Vanessa Enoteca', 'Black Bulls', 'Thread', 'thread', 'Came from the Witches’ Forest', 'Later calls a cat of fate named Rouge'],
  ['Charmy', 'Charmy Pappitson', 'Black Bulls', 'Cotton', 'cloud', 'Food is her greatest love', 'Her cotton sheep can cook healing meals'],
  ['Finral', 'Finral Roulacase', 'Black Bulls', 'Spatial', 'rings', 'Opens portals for the whole squad', 'A famous flirt'],
  ['Gauche', 'Gauche Adlai', 'Black Bulls', 'Mirror', 'gem', 'Adores his little sister Marie', 'Turns mirrors into attacks and copies'],
  ['Julius', 'Julius Novachrono', 'Wizard King', 'Time', 'clock', 'Leads the Magic Knights when the story starts', 'Gets excited by rare magic'],
  ['Nozel', 'Nozel Silva', 'Silver Eagle captain', 'Mercury', 'drop', 'Noelle’s eldest brother', 'Proud, strict and very powerful'],
  ['Charlotte', 'Charlotte Roselei', 'Blue Rose captain', 'Briar', 'leaf', 'Leads an all-women squad', 'Secretly in love with Yami']
]
const keyOf = n => CHARS.find(c => n.split(/[, ]+/).includes(c[0]))?.[0]
console.assert(keyOf('Silva, Noelle') === 'Noelle' && !keyOf('Silva, Solid'), 'name match broken')

let MAL
async function mal() {
  if (MAL) return MAL
  try { MAL = JSON.parse(localStorage.mal2) } catch {}
  if (!MAL) try {
    const { data } = await (await fetch(API + 'anime/34572/characters')).json()
    const m = {}
    // most popular first, so a shared family name picks the right person
    for (const { character: x } of data.sort((a, b) => b.favorites - a.favorites)) { const k = keyOf(x.name); if (k) m[k] ||= { id: x.mal_id, img: x.images.jpg.image_url } }
    if (Object.keys(m).length) { MAL = m; try { localStorage.mal2 = JSON.stringify(m) } catch {} }
  } catch {}
  return MAL || {}
}
const icon = c => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[c[4]]}"/></svg>`
const face = (c, m) => m?.img ? `<img referrerpolicy="no-referrer" src="${esc(m.img)}" alt="${c[1]}">` : `<b class="mono">${c[0][0]}</b>`

async function cast() {
  const draw = (m, note = '') => {
    const el = $('#cast')
    if (el) el.innerHTML = `<h2>Characters</h2><div class="who-grid">${CHARS.map(c => `<a class="who" href="#c/${c[0].toLowerCase()}">${face(c, m[c[0]])}<span class="tip">${icon(c)}<b>${c[3]} magic</b><small>${c[2]}</small><small>${c[5]}</small></span><strong>${c[1]}</strong></a>`).join('')}</div><small class="credit">${note}</small>`
  }
  draw(MAL || {})
  const m = await mal()
  draw(m, Object.keys(m).length ? CREDIT : 'Pictures could not load. Reload in a minute.')
}

// Original sticker and wallpaper designs: name and magic symbol only
const C = { ink: '#24361f', leaf: '#5f7d32', foam: '#d9e7b8', cream: '#fbfcf4' }
function pad(w, h) { const v = document.createElement('canvas'); v.width = w; v.height = h; return [v, v.getContext('2d')] }
function box(g, x, y, w, h, r, color) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
function sym(g, c, x, y, s, color) {
  g.save(); g.translate(x - 12 * s, y - 12 * s); g.scale(s, s)
  g.strokeStyle = color; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'
  g.stroke(new Path2D(ICON[c[4]])); g.restore()
}
function write(g, text, x, y, size, color, max) { g.fillStyle = color; g.textAlign = 'center'; g.font = `600 ${size}px Fredoka, sans-serif`; g.fillText(text, x, y, max) }
function sticker(c, i) {
  const [v, g] = pad(600, 600)
  const [r, bg, fg, text] = [[300, C.leaf, C.cream, c[0]], [110, C.cream, C.leaf, c[3] + ' magic'], [200, C.foam, C.ink, c[2].replace(' captain', '')]][i]
  box(g, 0, 0, 600, 600, r, '#fff')
  box(g, 22, 22, 556, 556, r - 22, bg)
  sym(g, c, 300, 230, 11, fg)
  write(g, text, 300, 462, 64, fg, 420)
  return v
}
function wall(c, w, h) {
  const [v, g] = pad(w, h), mid = h * .4, r = Math.min(w, h) * .27
  box(g, 0, 0, w, h, 0, C.leaf)
  g.globalAlpha = .14
  for (let y = 90, row = 0; y < h; y += 220, row++) for (let x = 90 + row % 2 * 110; x < w; x += 220) sym(g, c, x, y, 3.5, C.cream)
  g.globalAlpha = 1
  box(g, w / 2 - r, mid - r, r * 2, r * 2, r, C.cream)
  sym(g, c, w / 2, mid, r / 18, C.leaf)
  write(g, c[1], w / 2, mid + r + 140, 96, C.cream, w * .86)
  write(g, `${c[2]} · ${c[3]} magic`, w / 2, mid + r + 220, 46, C.foam, w * .86)
  return v
}
const good = (v, file) => { const u = v.toDataURL(); return `<figure><img src="${u}" alt="${file}"><a class="btn go" href="${u}" download="${file}.png">Download</a></figure>` }

async function person(s) {
  const c = CHARS.find(x => x[0].toLowerCase() === s)
  if (!c) { $('#app').innerHTML = '<div id="cast"></div>'; return cast() }
  const here = () => location.hash === '#c/' + s && $('#shots')
  const shot = (u, own) => `<figure><img loading="lazy" referrerpolicy="no-referrer" src="${esc(u)}" alt="${c[1]}"><a class="btn" href="${esc(u)}" ${own ? 'download' : 'target="_blank" rel="noopener"'}>${own ? 'Download' : 'Open to save'}</a></figure>`
  const own = (CONFIG.art?.[c[0]] || []).map(u => shot(u, true)).join('')
  $('#app').innerHTML = `<a class="btn" href="#c/">All characters</a>
  <section class="panel bio"><div id="pic">${face(c, MAL?.[c[0]])}</div><div><h1>${c[1]}</h1><p class="chips"><span>${icon(c)}${c[3]} magic</span><span>${c[2]}</span></p><ul>${c.slice(5).map(f => `<li>${f}</li>`).join('')}</ul></div></section>
  <h2>Pictures</h2><div class="shots" id="shots">${own}</div><small class="credit" id="credit">Loading pictures…</small>
  <h2>Stickers</h2><div class="goods" id="stickers"></div>
  <h2>Wallpapers</h2><div class="goods" id="walls"></div>`
  await document.fonts?.load('600 64px Fredoka').catch(() => {})
  if (!here()) return
  $('#stickers').innerHTML = [0, 1, 2].map(i => good(sticker(c, i), `${c[0]}-sticker-${i + 1}`)).join('')
  $('#walls').innerHTML = good(wall(c, 1080, 2340), `${c[0]}-phone`) + good(wall(c, 1920, 1080), `${c[0]}-desktop`)
  const m = (await mal())[c[0]]
  if (!here()) return
  $('#pic').innerHTML = face(c, m)
  try {
    const { data } = await (await fetch(`${API}characters/${m.id}/pictures`)).json()
    if (!here()) return
    $('#shots').innerHTML = own + data.map(p => shot(p.jpg.image_url)).join('')
    $('#credit').textContent = CREDIT
  } catch { if (here()) $('#credit').textContent = 'Pictures could not load. Reopen this page in a minute.' }
}
