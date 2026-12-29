let videos = [], editing = null
const form = $('#pub'), login = $('#login'), say = m => $('#msg').textContent = m

async function refresh() {
  const { data, error } = await list()
  if (error) return say(error.message)
  videos = data
  $('#count').textContent = data.length
  $('#seasons').textContent = new Set(data.filter(v => v.season).map(v => `${v.title} ${v.season}`)).size
  render(); playlists(); arts(); audience(); remarks(); viewCounts()
}
function render() {
  const q = $('#find').value.toLowerCase()
  $('#rows').innerHTML = videos.map((v, i) => [v, i])
    .filter(([v]) => `${v.title} ${v.episode_title} ${v.episode}`.toLowerCase().includes(q))
    .map(([v, i]) => `<li><img loading="lazy" alt="" src="${esc(thumb(v))}"><span><b>${esc(v.title)}</b><small>Season ${v.season ?? '-'}, episode ${v.episode ?? '-'}, ${seenBy[v.id] || 0} views</small></span><div class="row"><button data-a="edit" data-i="${i}">Edit</button><button data-a="next" data-i="${i}">Add next episode</button><button class="danger" data-a="del" data-i="${i}">Delete</button></div></li>`).join('') || '<li>No videos found</li>'
}
$('#find').oninput = render
$('#out').onclick = async () => { await db.auth.signOut(); location.reload() }
const mode = (title, action) => { $('#mode').textContent = title; form.querySelector('.go').textContent = action }
async function enter() {
  const { data } = await db.auth.getSession()
  if (data.session) { login.hidden = true; $('#dash').hidden = $('#out').hidden = false; refresh() }
}
async function up(file) {
  const path = `${Date.now()}-${file.name.replace(/[^\w.]/g, '_')}`
  const { error } = await db.storage.from('files').upload(path, file)
  if (error) throw error
  return db.storage.from('files').getPublicUrl(path).data.publicUrl
}
$('#show').onchange = e => login.elements.password.type = e.target.checked ? 'text' : 'password'
login.onsubmit = async e => {
  e.preventDefault()
  if (!db) return say('Set config.js first')
  const { error } = await db.auth.signInWithPassword({ email: login.elements.email.value, password: login.elements.password.value })
  error ? say(error.message) : (say(''), enter())
}
form.onreset = () => { editing = null; mode('Publish video', 'Publish') }
form.onsubmit = async e => {
  e.preventDefault()
  const f = form.elements, button = e.submitter
  button.disabled = true; say('Saving…')
  try {
    const row = { link: f.link.value, title: f.title.value.trim(), season: f.season.value || null, episode: f.episode.value || null, episode_title: f.episode_title.value, description: f.description.value }
    if (f.thumb.files[0]) row.thumb = await up(f.thumb.files[0])
    if (f.subs.files.length) row.subs = await Promise.all([...f.subs.files].map(async x => ({ name: x.name, url: await up(x) })))
    const table = db.from('videos')
    const { error } = await (editing ? table.update(row).eq('id', editing) : table.insert(row))
    if (error) throw error
    form.reset(); say('Saved'); refresh()
  } catch (err) { say(err.message) }
  button.disabled = false
}
$('#rows').onclick = async e => {
  const { a, i } = e.target.dataset
  if (!a) return
  const v = videos[i]
  if (a === 'del') {
    if (!confirm(`Delete ${v.title}?`)) return
    const { error } = await db.from('videos').delete().eq('id', v.id)
    return error ? say(error.message) : refresh()
  }
  form.reset()
  const keys = a === 'edit' ? ['link', 'title', 'season', 'episode', 'episode_title', 'description'] : ['title', 'season']
  keys.forEach(k => form.elements[k].value = v[k] ?? '')
  if (a === 'edit') { editing = v.id; mode('Edit video', 'Save changes') }
  else form.elements.episode.value = (v.episode || 0) + 1
  form.scrollIntoView()
}
// Playlists: every change saves at once
let pls = []
async function playlists() {
  const { data, error } = await db.from('playlists').select('*').order('created_at')
  if (error) return $('#pls').innerHTML = `<small>Run playlists.sql in Supabase to turn playlists on. (${esc(error.message)})</small>`
  pls = data; drawPls()
}
const epName = v => v ? `${v.title} S${v.season ?? '-'} E${v.episode ?? '-'} ${v.episode_title || ''}` : 'Deleted video'
function drawPls() {
  $('#plcount').textContent = pls.length
  const sorted = [...videos].sort((a, b) => a.season - b.season || a.episode - b.episode)
  $('#pls').innerHTML = pls.map((p, n) => `<article class="pledit" data-n="${n}"><input data-f="title" value="${esc(p.title)}" aria-label="Playlist title"><textarea data-f="description" rows="2" aria-label="Playlist description">${esc(p.description)}</textarea>
    <ol>${p.video_ids.map((id, i) => `<li><span>${esc(epName(videos.find(v => v.id === id)))}</span><button data-a="up" data-i="${i}" aria-label="Move up">↑</button><button data-a="down" data-i="${i}" aria-label="Move down">↓</button><button data-a="out" data-i="${i}">Remove</button></li>`).join('')}</ol>
    <div class="row"><select aria-label="Episode to add">${sorted.filter(v => !p.video_ids.includes(v.id)).map(v => `<option value="${v.id}">${esc(epName(v))}</option>`).join('')}</select><button data-a="add">Add episode</button><button class="danger" data-a="drop">Delete playlist</button></div></article>`).join('') || '<small>No playlists yet</small>'
}
async function keep(p) {
  const { error } = await db.from('playlists').update({ title: p.title, description: p.description, video_ids: p.video_ids }).eq('id', p.id)
  say(error ? error.message : 'Saved')
}
$('#pls').onchange = e => { const f = e.target.dataset.f; if (!f) return; const p = pls[e.target.closest('article').dataset.n]; p[f] = e.target.value; keep(p) }
$('#pls').onclick = async e => {
  const { a, i } = e.target.dataset
  if (!a) return
  const art = e.target.closest('article'), p = pls[art.dataset.n], ids = p.video_ids, k = +i
  if (a === 'drop') {
    if (!confirm(`Delete playlist ${p.title}?`)) return
    const { error } = await db.from('playlists').delete().eq('id', p.id)
    return error ? say(error.message) : playlists()
  }
  if (a === 'add') { const id = art.querySelector('select').value; if (id) ids.push(id) }
  if (a === 'out') ids.splice(k, 1)
  if (a === 'up' && k > 0) ids.splice(k - 1, 0, ...ids.splice(k, 1))
  if (a === 'down' && k < ids.length - 1) ids.splice(k + 1, 0, ...ids.splice(k, 1))
  drawPls(); keep(p)
}
$('#plnew').onsubmit = async e => {
  e.preventDefault()
  const f = e.target.elements
  const { error } = await db.from('playlists').insert({ title: f.title.value.trim(), description: f.description.value })
  if (error) return say(error.message)
  e.target.reset(); playlists()
}
// Your own sticker and wallpaper files, per character
const artForm = $('#artnew')
artForm.elements.who.innerHTML = CHARS.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('')
async function arts() {
  const { data, error } = await db.from('art').select('*').order('created_at', { ascending: false })
  if (!error) $('#artcount').textContent = data.length
  $('#arts').innerHTML = error ? '<li class="empty">Run art.sql in Supabase to turn uploads on.</li>'
    : data.map(a => `<li><img loading="lazy" alt="" src="${esc(a.url)}"><span><b>${esc(CHARS.find(c => c[0] === a.who)?.[1] || a.who)}</b><small>${esc(a.kind)}</small></span><button class="danger" data-id="${a.id}">Delete</button></li>`).join('') || '<li class="empty">Nothing uploaded yet</li>'
}
artForm.onsubmit = async e => {
  e.preventDefault()
  const f = artForm.elements, button = e.submitter
  button.disabled = true; say('Uploading…')
  try {
    for (const file of f.file.files) {
      const { error } = await db.from('art').insert({ who: f.who.value, kind: f.kind.value, name: file.name, url: await up(file) })
      if (error) throw error
    }
    f.file.value = ''; f.file.dispatchEvent(new Event('change', { bubbles: true })); say('Uploaded'); arts()
  } catch (err) { say(err.message) }
  button.disabled = false
}
$('#arts').onclick = async e => {
  const id = e.target.dataset.id
  if (!id || !confirm('Delete this file from the character page?')) return
  const { error } = await db.from('art').delete().eq('id', id)
  error ? say(error.message) : arts()
}
// Tabs; the address keeps your tab after a reload
$('#tabs').onclick = e => {
  const t = e.target.dataset.t
  if (!t) return
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b === e.target))
  document.querySelectorAll('.tab').forEach(s => s.hidden = s.dataset.tab !== t)
  history.replaceState(null, '', '#' + t)
}
document.querySelector(`#tabs [data-t="${location.hash.slice(1)}"]`)?.click()
// Audience and comment moderation (social.sql)
let seenBy = {}
const tick = (d, unit) => new Date(d + 'T00:00').toLocaleDateString('en', { day: { month: 'short', day: 'numeric' }, week: { month: 'short', day: 'numeric' }, month: { month: 'short', year: '2-digit' }, year: { year: 'numeric' } }[unit])
async function audience(unit = 'day') {
  const { data: t, error } = await db.rpc('viewer_totals')
  if (error) return $('#chart').innerHTML = '<p>Run social.sql in Supabase to count viewers.</p>'
  for (const k in t[0]) $('#v-' + k).textContent = Number(t[0][k]).toLocaleString()
  const { data } = await db.rpc('viewer_series', { unit })
  const rows = [...(data || [])].reverse(), max = Math.max(1, ...rows.map(r => r.viewers))
  $('#chart').innerHTML = rows.map(r => `<figure style="--r:${r.viewers / max}"><b>${r.viewers}</b><i></i><small>${tick(r.bucket, unit)}</small></figure>`).join('') || '<p>No visits yet</p>'
}
$('#unit').onclick = e => {
  const u = e.target.dataset.u
  if (!u) return
  document.querySelectorAll('#unit button').forEach(b => b.setAttribute('aria-pressed', b === e.target))
  audience(u)
}
async function remarks() {
  const { data, error } = await db.from('comments').select('*').order('created_at', { ascending: false }).limit(100)
  $('#mod').innerHTML = error ? '<li>Run social.sql in Supabase to turn comments on.</li>'
    : data.map(c => `<li><div><b>${esc(c.nickname)}</b> <small>on ${esc(epName(videos.find(v => v.id === c.video)))}, ${new Date(c.created_at).toLocaleString()}</small><p>${esc(c.body)}</p></div><button class="danger" data-id="${c.id}">Delete</button></li>`).join('') || '<li>No comments yet</li>'
}
$('#mod').onclick = async e => {
  const { id } = e.target.dataset
  if (!id || !confirm('Delete this comment?')) return
  const { error } = await db.from('comments').delete().eq('id', id)
  error ? say(error.message) : remarks()
}
async function viewCounts() { const { data } = await db.rpc('video_views'); seenBy = Object.fromEntries((data || []).map(r => [r.video, r.n])); render() }
db ? enter() : say('Set config.js first')
