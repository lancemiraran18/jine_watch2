let videos = [], art, yt
const seen = () => { try { return JSON.parse(localStorage.seen) || [] } catch { return [] } }
const toast = m => { $('#toast').textContent = m; $('#toast').className = 'on'; setTimeout(() => $('#toast').className = '', 2500) }
const label = v => [v.season && 'S' + v.season, v.episode && 'E' + v.episode, v.episode_title].filter(Boolean).join(' · ')
const card = v => `<a class="card" href="#${v.id}"><img loading="lazy" alt="" src="${esc(thumb(v))}" onerror="this.style.visibility='hidden'"><b>${esc(v.title)}</b><small>${esc(label(v))}</small></a>`
const grid = (h, a) => a.length ? `<h2>${h}</h2><div class="grid">${a.map(card).join('')}</div>` : ''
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
  const [first, ...rest] = CONFIG.trailers
  $('#app').innerHTML = `<section id="hero" style="background-image:url(https://i.ytimg.com/vi/${first}/hqdefault.jpg)"><div><h1>Black Clover</h1>${videos[0] ? `<a class="btn go" href="#${videos[0].id}">Watch now</a> ` : ''}<button id="mute">Unmute</button></div></section>`
    + grid('Continue watching', seen().map(id => videos.find(v => v.id === id)).filter(Boolean))
    + (grid('All videos', videos) || '<p>No videos yet</p>')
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
  const i = eps.indexOf(v), prev = eps[i - 1], next = eps[i + 1], url = src(v.link), subs = v.subs || []
  const ext = u => u.split('.').pop().toLowerCase()
  $('#app').innerHTML = `<div id="player"></div>
    <p id="fail" role="alert" hidden>Video did not load. The host may be busy or blocking playback. Retry, or use Download. <button id="retry">Retry</button></p>
    <h1>${esc(v.title)}</h1><p>${esc(label(v))}</p><p>${esc(v.description)}</p>
    <p class="row">${prev ? `<a class="btn" href="#${prev.id}">Previous</a>` : ''}${next ? `<a class="btn" id="next" href="#${next.id}">Next</a>` : ''}<a class="btn go" id="dl" href="${esc(url)}" download>Download</a><button id="share">Share</button></p>
    <p><label>Your subtitle file <input id="own" type="file" accept=".srt,.vtt,.ass"></label></p>`
    + [...new Set(eps.map(x => x.season))].map(n => grid(n ? 'Season ' + n : 'Episodes', eps.filter(x => x.season === n))).join('')
  const iphone = /iPhone/.test(navigator.userAgent) // native iPhone fullscreen hides subtitles
  const show = (u, type) => { art.subtitle.switch(u, { type }); art.subtitle.show = true }
  art = new Artplayer({
    container: '#player', id: v.id, url, type: 'mp4', theme: '#C1121F',
    playsInline: true, autoPlayback: true, hotkey: true, setting: true, playbackRate: true, aspectRatio: true,
    pip: true, fullscreen: !iphone, fullscreenWeb: true, lock: true, fastForward: true, autoOrientation: true, subtitleOffset: true,
    subtitle: subs[0] ? { url: subs[0].url, type: ext(subs[0].url) } : {},
    settings: subs.length ? [{ html: 'Subtitles', selector: [{ html: 'Off' }, ...subs.map(s => ({ html: esc(s.name), url: s.url }))],
      onSelect(s) { s.url ? show(s.url, ext(s.url)) : art.subtitle.show = false; return s.html } }] : [],
    controls: [{ position: 'right', html: '+85s', tooltip: 'Skip intro', click: () => { art.seek = art.currentTime + 85 } }]
  })
  art.on('error', (_, n) => { if (n >= Artplayer.RECONNECT_TIME_MAX) $('#fail').hidden = false })
  $('#retry').onclick = route
  $('#dl').onclick = () => toast('Download started')
  $('#share').onclick = () => (navigator.share ? navigator.share({ url: location.href }) : navigator.clipboard.writeText(location.href).then(() => toast('Link copied'))).catch(() => {})
  $('#own').onchange = e => { const f = e.target.files[0]; if (f) show(URL.createObjectURL(f), ext(f.name)) }
  try { localStorage.seen = JSON.stringify([v.id, ...seen().filter(x => x !== v.id)].slice(0, 6)) } catch {}
}

function route() {
  art?.destroy(); art = null; watcher.disconnect(); yt = null
  const v = !$('#q').value && videos.find(x => x.id === location.hash.slice(1))
  v ? watch(v) : home()
}
async function load() {
  if (!db) return $('#app').innerHTML = '<p>Cannot connect. Check your internet and the Supabase URL and key in config.js.</p>'
  const { data, error } = await list()
  if (error) return $('#app').innerHTML = '<p>Could not load videos. <button onclick="load()">Retry</button></p>'
  videos = data; route()
}
addEventListener('hashchange', () => { $('#q').value = ''; route(); scrollTo(0, 0) })
$('#q').oninput = route
addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#q').value) { $('#q').value = ''; route(); return }
  if (e.target.matches('input') || e.ctrlKey || e.metaKey) return
  if (e.key === '/') { e.preventDefault(); $('#q').focus() }
  if (e.key === 'n') $('#next')?.click()
  if (e.key === 'c' && art) art.subtitle.show = !art.subtitle.show
})
load()
