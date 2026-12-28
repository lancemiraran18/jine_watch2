let videos = [], editing = null
const form = $('#pub'), login = $('#login'), say = m => $('#msg').textContent = m

async function refresh() {
  const { data, error } = await list()
  if (error) return say(error.message)
  videos = data
  $('#count').textContent = data.length
  $('#seasons').textContent = new Set(data.filter(v => v.season).map(v => `${v.title} ${v.season}`)).size
  render()
}
function render() {
  const q = $('#find').value.toLowerCase()
  $('#rows').innerHTML = videos.map((v, i) => [v, i])
    .filter(([v]) => `${v.title} ${v.episode_title} ${v.episode}`.toLowerCase().includes(q))
    .map(([v, i]) => `<li><img loading="lazy" alt="" src="${esc(thumb(v))}"><span><b>${esc(v.title)}</b><small>Season ${v.season ?? '-'}, episode ${v.episode ?? '-'}</small></span><div class="row"><button data-a="edit" data-i="${i}">Edit</button><button data-a="next" data-i="${i}">Add next episode</button><button class="danger" data-a="del" data-i="${i}">Delete</button></div></li>`).join('') || '<li>No videos found</li>'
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
db ? enter() : say('Set config.js first')
