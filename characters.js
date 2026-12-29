// Facts are short notes written for JINE. Pictures load live from MyAnimeList (Tenrai API; Jikan's public API shut down on 1 Oct 2026) and the Black Clover Wiki; none are stored in this project.
const API = 'https://api.tenrai.org/v1/'
const CREDIT = 'Pictures from MyAnimeList (via Tenrai) and the Black Clover Wiki. Rights stay with their owners.'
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

// Wiki files named after the character. Skips swimwear and bath shots: several characters are teens.
const named = n => new RegExp(`^File:${n}\\b(?!.*(bath|swim|beach|nude|naked|underwear))`, 'i')
console.assert(named('Asta').test("File:Asta's sword.png") && !named('Asta').test('File:Astaroth.png'), 'wiki filter broken')
async function wiki(n) {
  const r = await (await fetch(`https://blackclover.fandom.com/api.php?action=query&format=json&origin=*&generator=allimages&gaiprefix=${n}&gailimit=500&prop=imageinfo&iiprop=url|size|mime`)).json()
  return Object.values(r.query?.pages || {}).filter(p => named(n).test(p.title)).map(p => p.imageinfo?.[0])
    .filter(i => i && i.width >= 400 && /jpeg|png|webp/.test(i.mime)).map(i => i.url)
}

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

// Stickers and wallpapers: original JINE mascots (not show art), coloured by magic type
const TINT = { x: '#c3cbb5', wind: '#c4ecd8', drop: '#b5dcf5', moon: '#d3c6ee', leaf: '#cfe79f', bolt: '#ffe58a', fire: '#ffc09c', thread: '#ffc9d8', cloud: '#fff1ea', rings: '#cdd6ff', gem: '#c5eff1', clock: '#f4dcab' }
const C = { ink: '#24361f', leaf: '#5f7d32', foam: '#d9e7b8', cream: '#fbfcf4' }
function pad(w, h) { const v = document.createElement('canvas'); v.width = w; v.height = h; return [v, v.getContext('2d')] }
function box(g, x, y, w, h, r, color) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
function sym(g, c, x, y, s, color) {
  g.save(); g.translate(x - 12 * s, y - 12 * s); g.scale(s, s)
  g.strokeStyle = color; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'
  g.stroke(new Path2D(ICON[c[4]])); g.restore()
}
function write(g, text, x, y, size, color, max) { g.fillStyle = color; g.textAlign = 'center'; g.font = `600 ${size}px Fredoka, sans-serif`; g.fillText(text, x, y, max) }
function dot(g, x, y, rx, ry, color) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() }
function buddy(g, c, x, y, s) {
  const n = CHARS.indexOf(c)
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = C.ink
  g.beginPath(); g.moveTo(0, -112); g.lineTo(0, -88); g.stroke()
  for (const [dx, dy] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) dot(g, dx, -117 + dy, 14, 14, '#9cbf52')
  dot(g, -52, 108, 28, 16, C.ink); dot(g, 52, 108, 28, 16, C.ink)
  dot(g, 0, 10, 125, 105, TINT[c[4]]); g.stroke()
  for (const e of [-44, 44]) {
    if (n % 3 === 1) { g.beginPath(); g.arc(e, 8, 16, Math.PI, 0); g.stroke() }
    else { dot(g, e, 4, 13, n % 3 ? 18 : 13, C.ink); dot(g, e + 4, -3, 5, 5, '#fff') }
    dot(g, e * 1.7, 34, 17, 10, '#ff8fa799')
  }
  g.beginPath()
  if (n % 2) g.arc(0, 28, 18, .3, Math.PI - .3)
  else { g.arc(-10, 34, 10, 0, Math.PI); g.moveTo(20, 34); g.arc(10, 34, 10, 0, Math.PI) }
  g.stroke()
  dot(g, 96, 74, 34, 34, C.cream); sym(g, c, 96, 74, 2, C.leaf)
  g.restore()
}
// own picture cropped to a circle, otherwise the mascot
function portrait(g, c, img, x, y, r) {
  if (!img) return buddy(g, c, x, y, r / 135)
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip()
  const s = Math.max(2 * r / img.width, 2 * r / img.height)
  g.drawImage(img, x - img.width * s / 2, y - img.height * s / 2, img.width * s, img.height * s); g.restore()
}
const picture = url => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = url })
function sticker(c, i, img) {
  const [v, g] = pad(600, 600)
  const [r, bg, fg, text] = [[300, C.leaf, C.cream, c[0]], [110, C.cream, C.leaf, c[3] + ' magic'], [200, C.foam, C.ink, c[2].replace(' captain', '')]][i]
  box(g, 0, 0, 600, 600, r, '#fff'); box(g, 22, 22, 556, 556, r - 22, bg)
  portrait(g, c, img, 300, 255, 165)
  write(g, text, 300, 502, 60, fg, 360)
  return v
}
function wall(c, w, h, img) {
  const [v, g] = pad(w, h), mid = h * .42, r = Math.min(w, h) * .27
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#7fa04c'); bg.addColorStop(1, '#46602a')
  box(g, 0, 0, w, h, 0, bg)
  g.globalAlpha = .16
  for (let y = 90, row = 0; y < h; y += 220, row++) for (let x = 90 + row % 2 * 110; x < w; x += 220) sym(g, c, x, y, 3.5, C.cream)
  g.globalAlpha = 1
  box(g, w / 2 - r * 1.15, mid - r * 1.15, r * 2.3, r * 2.3, r * 1.15, C.cream)
  portrait(g, c, img, w / 2, mid, r)
  write(g, c[1], w / 2, mid + r * 1.15 + 130, 96, C.cream, w * .86)
  write(g, `${c[2]} · ${c[3]} magic`, w / 2, mid + r * 1.15 + 210, 46, C.foam, w * .86)
  return v
}
const good = (v, file) => { const u = v.toDataURL(); return `<figure><img src="${u}" alt="${file}"><a class="btn go" href="${u}" download="${file}.png">Download</a></figure>` }
function goods(c, img) {
  $('#stickers').innerHTML = [0, 1, 2].map(i => good(sticker(c, i, img), `${c[0]}-sticker-${i + 1}`)).join('')
  $('#walls').innerHTML = good(wall(c, 1080, 2340, img), `${c[0]}-phone`) + good(wall(c, 1920, 1080, img), `${c[0]}-desktop`)
}
const sparks = c => [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<i style="left:${6 + i * 12}%;animation-delay:-${i * .9}s">${icon(c)}</i>`).join('')

async function person(s) {
  const c = CHARS.find(x => x[0].toLowerCase() === s)
  if (!c) { $('#app').innerHTML = '<div id="cast"></div>'; return cast() }
  const here = () => location.hash === '#c/' + s && $('#shots')
  let k = 0
  const shot = (u, thumb = u) => `<figure><img loading="lazy" tabindex="0" referrerpolicy="no-referrer" src="${esc(thumb)}" data-full="${esc(u)}" alt="${c[1]}"><a class="btn" href="${esc(saveURL(u))}" download="${c[0]}-${++k}.${u.match(/\.(png|webp|gif)/i)?.[1] || 'jpg'}" target="_blank" rel="noopener" referrerpolicy="no-referrer">Download</a></figure>`
  const own = (CONFIG.art?.[c[0]] || []).map(u => shot(u))
  $('#app').innerHTML = `<a class="btn" href="#c/">All characters</a>
  <section class="panel bio"><div class="magic" aria-hidden="true">${sparks(c)}</div><div id="pic">${face(c, MAL?.[c[0]])}</div><div><h1>${c[1]}</h1><p class="chips"><span>${icon(c)}${c[3]} magic</span><span>${c[2]}</span></p><ul>${c.slice(5).map(f => `<li>${f}</li>`).join('')}</ul></div></section>
  <h2>Pictures</h2><div class="shots" id="shots">${own.join('')}</div><button class="btn" id="more" hidden>Show more</button><small class="credit" id="credit">Loading pictures…</small>
  <h2>Stickers</h2><label class="btn">Use my own picture<input id="mypic" type="file" accept="image/*" hidden></label><div class="goods" id="stickers"></div>
  <h2>Wallpapers</h2><div class="goods" id="walls"></div>`
  await document.fonts?.load('600 64px Fredoka').catch(() => {})
  if (!here()) return
  const first = CONFIG.art?.[c[0]]?.[0]
  const img = first ? await picture(first) : null
  if (!here()) return
  goods(c, img)
  // the owner's uploads (admin > Stickers and wallpapers) replace the mascots
  const { data: files } = db ? await db.from('art').select('*').eq('who', c[0]) : {}
  if (!here()) return
  for (const [kind, box] of [['sticker', '#stickers'], ['wallpaper', '#walls']]) {
    const mine = (files || []).filter(a => a.kind === kind)
    if (mine.length) $(box).innerHTML = mine.map(a => `<figure><img loading="lazy" src="${esc(a.url)}" alt="${c[1]} ${kind}"><a class="btn go" href="${esc(a.url)}?download=${encodeURIComponent(a.name)}">Download</a></figure>`).join('')
  }
  $('#mypic').onchange = async e => { const f = e.target.files[0]; if (f) goods(c, await picture(URL.createObjectURL(f))) }
  const m = (await mal())[c[0]]
  if (!here()) return
  $('#pic').innerHTML = face(c, m)
  const [pics, art] = await Promise.all([
    (async () => (await (await fetch(`${API}characters/${m.id}/pictures`)).json()).data.map(p => shot(p.jpg.image_url)))().catch(() => []),
    wiki(c[0]).then(us => us.map(u => shot(u, u.replace('/revision/latest', '/revision/latest/scale-to-width-down/500')))).catch(() => [])
  ])
  if (!here()) return
  const all = [...own, ...pics, ...art]
  let n = 0
  const more = () => { $('#shots').insertAdjacentHTML('beforeend', all.slice(n, n += 30).join('')); $('#more').hidden = n >= all.length }
  $('#shots').innerHTML = ''
  $('#more').onclick = more
  more()
  $('#credit').textContent = pics.length || art.length ? `${all.length} pictures. ${CREDIT}` : 'Pictures could not load. Reopen this page in a minute.'
}

// Gallery viewer. /dl/* are rewrites in vercel.json: browsers only save files served from our own domain.
const saveURL = u => u.replace('https://cdn.myanimelist.net/', '/dl/mal/').replace('https://static.wikia.nocookie.net/', '/dl/wiki/') + (u.includes('nocookie.net') ? (u.includes('?') ? '&' : '?') + 'format=original' : '')
console.assert(saveURL('https://cdn.myanimelist.net/a.jpg') === '/dl/mal/a.jpg', 'download path broken')
{
  const peek = document.createElement('img'), view = document.createElement('dialog')
  Object.assign(peek, { id: 'peek', alt: '', hidden: true, referrerPolicy: 'no-referrer' })
  view.id = 'view'
  view.innerHTML = '<img alt="" referrerpolicy="no-referrer"><p><a class="btn" target="_blank" rel="noopener" referrerpolicy="no-referrer">Download</a><button class="btn">Close</button></p>'
  document.body.append(peek, view)
  const shotImg = e => e.target.closest?.('.shots img')
  document.addEventListener('pointerover', e => { const i = e.pointerType === 'mouse' && shotImg(e); if (i) { peek.src = i.src; peek.hidden = false } })
  document.addEventListener('pointerout', e => { if (shotImg(e)) peek.hidden = true })
  document.addEventListener('click', e => {
    const i = shotImg(e)
    if (!i) return
    const a = view.querySelector('a'), from = i.nextElementSibling
    a.href = from.href; a.download = from.download
    view.querySelector('img').src = i.dataset.full
    peek.hidden = true; view.showModal()
  })
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && shotImg(e)) e.target.click() })
  view.onclick = e => { if (!e.target.closest('a')) view.close() }
  addEventListener('hashchange', () => { peek.hidden = true; view.close() })
}
