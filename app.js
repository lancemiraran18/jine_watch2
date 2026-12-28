let videos = [], art, yt
const mine = () => { try { return JSON.parse(localStorage.fav) || [] } catch { return [] } }
const pick = ids => ids.map(id => videos.find(v => v.id === id)).filter(Boolean)
const lang = n => (n.match(/[._-](ja|jpn|fil|tl|es)\.\w+$/i)?.[1] || 'en').toUpperCase()
console.assert(lang('a.en.srt') === 'EN' && lang('a.ja.ass') === 'JA', 'sub label broken')

// Own pictures (CONFIG.characters) win; otherwise AniList's public API, cached per device
async function cast() {
  let a = CONFIG.characters
  try { a ||= JSON.parse(localStorage.cast || 'null') } catch {}
  if (!a) try {
    const r = await fetch('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: '{Media(search:"Black Clover",type:ANIME,format:TV){characters(sort:FAVOURITES_DESC,perPage:16){nodes{name{full}image{large}}}}}' }) })
    a = (await r.json()).data.Media.characters.nodes.map(c => ({ name: c.name.full, img: c.image.large }))
    try { localStorage.cast = JSON.stringify(a) } catch {}
  } catch { return }
  const box = $('#cast')
  if (box && a.length) box.innerHTML = `<h2>Characters</h2><div class="cast">${a.map(c => `<figure><img loading="lazy" src="${esc(c.img)}" alt=""><figcaption>${esc(c.name)}</figcaption></figure>`).join('')}</div>${CONFIG.characters ? '' : '<small>Character pictures from AniList</small>'}`
}
const seen = () => { try { return JSON.parse(localStorage.seen) || [] } catch { return [] } }
const toast = m => { $('#toast').textContent = m; $('#toast').className = 'on'; setTimeout(() => $('#toast').className = '', 2500) }
const label = v => [v.season && 'S' + v.season, v.episode && 'E' + v.episode, v.episode_title].filter(Boolean).join(' · ')
const card = (v, i) => `<a class="card" href="#${v.id}" style="--i:${Math.min(i, 12)}"><span><img loading="lazy" alt="" src="${esc(thumb(v))}" onerror="this.style.visibility='hidden'">${v.episode ? `<em>E${v.episode}</em>` : ''}</span><b>${esc(v.title)}</b><small>${esc(label(v))}</small></a>`
const grid = (h, a, type = '') => a.length ? `<h2>${h}</h2><div class="grid ${type}">${a.map(card).join('')}</div>` : ''
const saved = () => { try { return JSON.parse(localStorage.dl) || [] } catch { return [] } }
const tell = func => yt?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*')
const watcher = new IntersectionObserver(([e]) => tell(e.isIntersecting ? 'playVideo' : 'pauseVideo'))
document.addEventListener('visibilitychange', () => tell(document.hidden ? 'pauseVideo' : 'playVideo'))

function home() {
  const q = $('#q').value.toLowerCase()
  if (q) {
    const found = videos.filter(v => `${v.title} ${v.episode_title} ${v.episode}`.toLowerCase().includes(q))
    $('#app').innerHTML = grid('Results', found) || '<p>No matching videos</p>'
    return
  }
  const [first, ...rest] = CONFIG.trailers, top = videos[0]
  $('#app').innerHTML = `<div class="billboard"><section id="hero" style="background-image:url(https://i.ytimg.com/vi/${first}/hqdefault.jpg)"></section><div class="info"><i class="clover"></i><h1>Black Clover</h1>${top ? `<p>${esc(top.description || label(top))}</p>` : ''}<p class="row">${top ? `<a class="btn go" href="#${top.id}">Watch now</a>` : ''}<button id="lucky">Surprise me</button><button id="mute">Unmute</button></p></div></div>`
    + grid('Continue watching', pick(seen()), 'rail')
    + grid('My List', pick(mine()), 'rail')
    + ([...new Set(videos.map(v => v.season || 0))].sort((a, b) => (a || 99) - (b || 99)).map(n => grid(n ? 'Season ' + n : 'Extras', videos.filter(v => (v.season || 0) === n).sort((a, b) => a.episode - b.episode), 'rail')).join('') || '<p>No videos yet</p>')
    + '<div id="cast"></div>'
  cast()
  $('#lucky').onclick = () => { if (videos.length) location.hash = videos[Math.random() * videos.length | 0].id }
  const hero = $('#hero')
  setTimeout(() => {
    if (!hero.isConnected) return
    yt = document.createElement('iframe')
    yt.title = 'Trailer'; yt.allow = 'autoplay'
    yt.src = `https://www.youtube.com/embed/${first}?autoplay=1&mute=1&playsinline=1&controls=0&cc_load_policy=1&cc_lang_pref=en&enablejsapi=1&loop=1&playlist=${rest.length ? rest : first}`
    hero.prepend(yt); watcher.observe(hero)
  }, 2000)
  $('#mute').onclick = e => {
    const on = e.target.textContent === 'Unmute'
    tell(on ? 'unMute' : 'mute'); tell('playVideo'); e.target.textContent = on ? 'Mute' : 'Unmute'
  }
}

function watch(v) {
  const eps = videos.filter(x => x.title === v.title).sort((a, b) => a.season - b.season || a.episode - b.episode)
  const i = eps.indexOf(v), prev = eps[i - 1], next = eps[i + 1], url = src(v.link), subs = v.subs || [], drive = embed(v.link)
  const seasons = [...new Set(eps.map(x => x.season))]
  // No allow-popups in the sandbox: Drive's pop-out button cannot take viewers off the site
  $('#app').innerHTML = `<div class="watch"><div>
    <div id="player">${drive ? `<iframe src="${esc(drive)}" title="${esc(v.title)} video" allow="autoplay; fullscreen" allowfullscreen sandbox="allow-scripts allow-same-origin"></iframe>` : ''}</div>
    <p id="fail" role="alert" hidden>Video did not load. The host may be busy or blocking playback. Retry, or use Download. <button id="retry">Retry</button></p>
    <h1>${esc(v.title)}</h1><p class="meta">${esc(label(v))}</p>
    <p class="row">${prev ? `<a class="btn" href="#${prev.id}">Previous</a>` : ''}${next ? `<a class="btn" id="next" href="#${next.id}">Next</a>` : ''}<a class="btn go" id="dl" href="${esc(url)}" download>Download video</a>${subs.map(s => `<a class="btn sub" href="${esc(s.url)}?download=${encodeURIComponent(s.name)}">Download ${lang(s.name)} Sub</a>`).join('') || '<button class="nosub">Download EN Sub</button>'}<button id="fav"></button><button id="share">Share</button></p>
    <p>${esc(v.description)}</p>
    ${drive ? '' : `<label class="drop" data-hint="Drop .srt, .vtt or .ass here"><input id="own" type="file" accept=".srt,.vtt,.ass"><b>Your subtitle file</b><small>Drop .srt, .vtt or .ass here</small></label>`}
  </div><aside class="panel"><h2>Episodes</h2>
    ${seasons.length > 1 ? `<div class="tabs">${seasons.map(n => `<button data-s="${n}" aria-pressed="${n === v.season}">${n ? 'Season ' + n : 'Extras'}</button>`).join('')}</div>` : ''}
    <ol class="eps">${eps.map(x => `<li data-s="${x.season}" ${x.season === v.season ? '' : 'hidden'}><a href="#${x.id}" ${x === v ? 'aria-current="true"' : ''}><img loading="lazy" alt="" src="${esc(thumb(x))}"><span><b>${esc(x.episode_title || x.title)}</b><small>${x.episode ? 'Episode ' + x.episode : ''}</small></span></a></li>`).join('')}</ol>
  </aside></div>`
  const tabs = document.querySelectorAll('.tabs button')
  tabs.forEach(b => b.onclick = () => {
    tabs.forEach(t => t.setAttribute('aria-pressed', t === b))
    document.querySelectorAll('.eps li').forEach(li => li.hidden = li.dataset.s !== b.dataset.s)
  })
  if (!drive) {
    const ext = u => u.split('.').pop().toLowerCase()
    const iphone = /iPhone/.test(navigator.userAgent) // native iPhone fullscreen hides subtitles
    const show = (u, type) => { art.subtitle.switch(u, { type }); art.subtitle.show = true }
    art = new Artplayer({
      container: '#player', id: v.id, url, type: 'mp4', theme: '#C1121F',
      playsInline: true, autoPlayback: true, hotkey: true, setting: true, playbackRate: true, aspectRatio: innerWidth > 640, miniProgressBar: true,
      pip: innerWidth > 640, fullscreen: !iphone, fullscreenWeb: true, lock: true, fastForward: true, autoOrientation: true, subtitleOffset: true,
      subtitle: subs[0] ? { url: subs[0].url, type: ext(subs[0].url) } : {},
      settings: subs.length ? [{ html: 'Subtitles', selector: [{ html: 'Off' }, ...subs.map(s => ({ html: esc(s.name), url: s.url }))],
        onSelect(s) { s.url ? show(s.url, ext(s.url)) : art.subtitle.show = false; return s.html } }] : [],
      controls: [{ position: 'right', html: '+85s', tooltip: 'Skip intro', click: () => { art.seek = art.currentTime + 85 } }]
    })
    art.on('video:ended', () => { if (next) { toast('Next episode in 3 seconds'); setTimeout(() => { if (location.hash === '#' + v.id) location.hash = next.id }, 3000) } })
    art.on('error', (_, n) => { if (n >= Artplayer.RECONNECT_TIME_MAX) $('#fail').hidden = false })
    $('#own').onchange = e => { const f = e.target.files[0]; if (f) show(URL.createObjectURL(f), ext(f.name)) }
  }
  const fav = $('#fav'), paint = () => fav.textContent = mine().includes(v.id) ? '♥ In My List' : '♡ My List'
  fav.onclick = () => { const a = mine(); try { localStorage.fav = JSON.stringify(a.includes(v.id) ? a.filter(x => x !== v.id) : [v.id, ...a]) } catch {} paint() }
  paint()
  const nosub = $('.nosub')
  if (nosub) nosub.onclick = () => toast('No sub uploaded for this episode yet')
  $('#retry').onclick = route
  $('#dl').onclick = () => { toast('Download started'); try { localStorage.dl = JSON.stringify([v.id, ...saved().filter(x => x !== v.id)]) } catch {} }
  document.querySelectorAll('.sub').forEach(a => a.onclick = () => toast('Download started'))
  $('#share').onclick = () => (navigator.share ? navigator.share({ url: location.href }) : navigator.clipboard.writeText(location.href).then(() => toast('Link copied'))).catch(() => {})
  try { localStorage.seen = JSON.stringify([v.id, ...seen().filter(x => x !== v.id)].slice(0, 6)) } catch {}
}

function downloads() {
  const a = saved().map(id => videos.find(v => v.id === id)).filter(Boolean)
  $('#app').innerHTML = a.length ? grid('Downloads', a) + '<div class="row"><button id="wipe">Clear list</button></div>' : '<p>No downloads on this device yet</p>'
  if (a.length) $('#wipe').onclick = () => { localStorage.removeItem('dl'); downloads() }
}
function route() {
  art?.destroy(); art = null; watcher.disconnect(); yt = null
  const h = location.hash.slice(1), searching = $('#q').value
  const v = !searching && videos.find(x => x.id === h)
  v ? watch(v) : !searching && h === 'downloads' ? downloads() : home()
  document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('data-on', a.hash === (h === 'downloads' ? '#downloads' : '')))
}
$('#seek').onclick = () => { scrollTo(0, 0); $('#q').focus() }
async function load() {
  if (!db) return $('#app').innerHTML = '<p>Cannot connect. Check your internet and the Supabase URL and key in config.js.</p>'
  const { data, error } = await list()
  if (error) return $('#app').innerHTML = '<p>Could not load videos. <button onclick="load()">Retry</button></p>'
  videos = data; route()
}
addEventListener('hashchange', () => { $('#q').value = ''; route(); scrollTo(0, 0); slash() })
$('#q').oninput = route
addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#q').value) { $('#q').value = ''; route(); return }
  if (e.target.matches('input') || e.ctrlKey || e.metaKey) return
  if (e.key === '/') { e.preventDefault(); $('#q').focus() }
  if (e.key === 'n') $('#next')?.click()
  if (e.key === 'c' && art) art.subtitle.show = !art.subtitle.show
})
load()
