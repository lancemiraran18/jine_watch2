// Public playlist pages; admin editing is in admin.js
let PLS = []
async function loadPlaylists() {
  const { data } = await db.from('playlists').select('*').order('created_at')
  PLS = data || [] // empty until playlists.sql has run
}
const plCard = p => { const v = pick(p.video_ids); return `<a class="card pl" href="#p/${p.id}"><span><img loading="lazy" alt="" src="${esc(v[0] ? thumb(v[0]) : '')}" onerror="this.style.visibility='hidden'"><em>${v.length} episodes</em></span><b>${esc(p.title)}</b><small>${esc(p.description)}</small></a>` }
const plRail = () => PLS.length ? `<h2>Playlists</h2><div class="grid rail">${PLS.map(plCard).join('')}</div>` : ''
function playlistPage(id) {
  const p = PLS.find(x => x.id === id)
  if (!p) return $('#app').innerHTML = PLS.length ? `<h2>Playlists</h2><div class="grid">${PLS.map(plCard).join('')}</div>` : '<p>No playlists yet</p>'
  const v = pick(p.video_ids)
  $('#app').innerHTML = `<a class="btn" href="#p/">All playlists</a>
  <section class="panel plhead"><h1>${esc(p.title)}</h1><p>${esc(p.description)}</p><p>${v.length} episodes</p>${v[0] ? `<a class="btn go" data-pl="${p.id}" href="#${v[0].id}">Play all</a>` : ''}</section>
  <ol class="eps panel">${v.map(x => `<li><a data-pl="${p.id}" href="#${x.id}"><img loading="lazy" alt="" src="${esc(thumb(x))}"><span><b>${esc(x.episode_title || x.title)}</b><small>${esc(label(x))}</small></span></a></li>`).join('')}</ol>`
}
// remember which playlist is playing, so Next follows its order
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-pl]')
  if (a) sessionStorage.pl = a.dataset.pl
  else if (e.target.closest?.('a.card, .billboard a, #lucky')) sessionStorage.pl = ''
})
