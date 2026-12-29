// Views, reactions and guest comments. No accounts: a random id kept in this browser.
let VIEWS = {}, lastPost = 0
// randomUUID only exists on https, so keep a fallback
const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16))
const me = (() => { try { return localStorage.vid ||= uuid() } catch { return uuid() } })()
// one view per browser per video per day: the database key rejects repeats
const logView = video => db.from('views').insert({ visitor: me, video })
async function loadViews() { const { data } = await db.rpc('video_views'); VIEWS = Object.fromEntries((data || []).map(r => [r.video, Number(r.n)])) }
const viewLabel = v => VIEWS[v.id] ? `${VIEWS[v.id].toLocaleString()} view${VIEWS[v.id] > 1 ? 's' : ''}` : ''
async function social(v) {
  if (!db) return
  reactions(v); comments(v)
  const { error } = await logView(v.id)
  if (error || location.hash !== '#' + v.id) return
  VIEWS[v.id] = (VIEWS[v.id] || 0) + 1
  if ($('#vcount')) $('#vcount').textContent = viewLabel(v)
}

// Original JINE reaction faces: name, colour, face
const REACT = {
  like: ['Like', '#bfe08f', 'M14 25q3-4 7 0M27 25q3-4 7 0M17 32q7 7 14 0'],
  love: ['Love', '#ffc2d4', 'M17 27l-4-4c-2-3 2-6 4-3 2-3 6 0 4 3zM31 27l-4-4c-2-3 2-6 4-3 2-3 6 0 4 3zM17 33q7 7 14 0'],
  haha: ['Haha', '#ffe27a', 'M13 21l7 3-7 3M35 21l-7 3 7 3M15 32q9 12 18 0z'],
  wow: ['Wow', '#b5dcf5', 'M17 23v1M31 23v1M24 31a4 5 0 1 0 .1 0'],
  sad: ['Sad', '#cdd6ff', 'M16 24v1M32 24v1M17 37q7-7 14 0M34 29c5 7-4 7 0 0'],
  angry: ['Angry', '#ffb38a', 'M13 20l9 4M35 20l-9 4M17 27v1M31 27v1M17 37q7-6 14 0']
}
const rface = k => `<svg class="rf" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 9c-2-8-12-7-7-2zm0 0c2-8 12-7 7-2z" fill="#5f7d32"/><circle cx="24" cy="27" r="19" fill="${REACT[k][1]}"/><path d="${REACT[k][2]}" fill="none" stroke="#24361f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
async function reactions(v) {
  const box = $('.react')
  if (!box) return
  const key = 'r:' + v.id, counts = {}
  let mine = null
  try { mine = localStorage[key] || null } catch {}
  box.innerHTML = `<button class="rbtn"></button><div class="rpick">${Object.keys(REACT).map((k, i) => `<button data-k="${k}" style="--i:${i}" aria-label="${REACT[k][0]}">${rface(k)}<span>${REACT[k][0]}</span></button>`).join('')}</div><span class="rsum"></span>`
  const btn = box.querySelector('.rbtn')
  const paint = () => {
    const top = Object.entries(counts).filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]), total = top.reduce((n, c) => n + c[1], 0)
    btn.innerHTML = `${rface(mine || 'like')}<span>${REACT[mine || 'like'][0]}</span>`
    btn.setAttribute('aria-pressed', !!mine)
    box.querySelector('.rsum').innerHTML = total ? `${top.slice(0, 3).map(c => rface(c[0])).join('')}<b>${total}</b>` : 'Be the first to react'
  }
  const choose = async k => {
    const next = mine === k ? null : k
    if (mine) counts[mine]--
    if (next) counts[next] = (counts[next] || 0) + 1
    mine = next
    try { next ? localStorage[key] = next : localStorage.removeItem(key) } catch {}
    box.classList.remove('open'); box.classList.add('shut'); document.activeElement?.blur(); paint()
    const { error } = await db.rpc('react', { v: v.id, who: me, k: next })
    if (error) toast('Reaction not saved. Try again.')
  }
  // tap = like, hold (or hover with a mouse) = choose, as on social apps
  let hold, held
  btn.onpointerdown = () => { held = false; box.classList.remove('shut'); hold = setTimeout(() => { held = true; box.classList.add('open') }, 400) }
  btn.onpointerup = btn.onpointercancel = () => clearTimeout(hold)
  box.onmouseleave = () => { clearTimeout(hold); box.classList.remove('shut') }
  btn.oncontextmenu = e => e.preventDefault()
  btn.onclick = () => { if (!held) choose(mine || 'like') }
  box.querySelector('.rpick').onclick = e => { const b = e.target.closest('[data-k]'); if (b) choose(b.dataset.k) }
  paint()
  const { data } = await db.rpc('reaction_counts', { v: v.id })
  for (const r of data || []) counts[r.kind] = Number(r.n)
  paint()
}
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('.react')) document.querySelector('.react.open')?.classList.remove('open') })

const ago = t => { const s = (Date.now() - new Date(t)) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${s / 60 | 0} min ago` : s < 86400 ? `${s / 3600 | 0} h ago` : new Date(t).toLocaleDateString() }
async function comments(v) {
  const box = $('#talk')
  if (!box) return
  let nick = ''; try { nick = localStorage.nick || '' } catch {}
  box.innerHTML = `<h2>Comments <small id="ccount"></small></h2>
  <form id="cform"><input name="nick" maxlength="30" placeholder="Your nickname (optional)" aria-label="Nickname" value="${esc(nick)}"><textarea name="body" maxlength="500" rows="2" placeholder="Write a comment" aria-label="Comment" required></textarea><div class="row"><small id="left">500 left</small><button class="go">Post</button></div></form><ul id="cmts"></ul>`
  const form = $('#cform'), list = $('#cmts'), f = form.elements
  let rows = [], off = false
  const draw = () => {
    $('#ccount').textContent = rows.length || ''
    list.innerHTML = rows.map(c => `<li><i style="--h:${[...c.nickname].reduce((h, x) => h + x.codePointAt(0) * 37, 0) % 360}">${esc([...c.nickname][0].toUpperCase())}</i><div><b>${esc(c.nickname)}</b><small>${ago(c.created_at)}</small><p>${esc(c.body)}</p></div></li>`).join('') || `<li>${off ? 'Comments are not set up yet.' : 'No comments yet. Start the chat.'}</li>`
  }
  f.nick.onchange = () => { try { localStorage.nick = f.nick.value.trim() } catch {} }
  f.body.oninput = () => $('#left').textContent = `${500 - f.body.value.length} left`
  form.onsubmit = async e => {
    e.preventDefault()
    const body = f.body.value.trim()
    if (!body) return
    if (Date.now() - lastPost < 10000) return toast('Wait a few seconds before posting again')
    lastPost = Date.now()
    const { data, error } = await db.from('comments').insert({ video: v.id, nickname: f.nick.value.trim() || 'Guest', body }).select().single()
    if (error) return toast('Comment not posted. Try again.')
    f.nick.onchange(); rows.unshift(data); f.body.value = ''; f.body.oninput(); draw()
  }
  const { data, error } = await db.from('comments').select('*').eq('video', v.id).order('created_at', { ascending: false }).limit(100)
  rows = data || []; off = !!error
  draw()
}
