const $ = s => document.querySelector(s)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const db = window.supabase && !CONFIG.url.includes('YOUR-') ? supabase.createClient(CONFIG.url, CONFIG.key) : null
const driveId = l => l.match(/google\.com.*?(?:\/d\/|[?&]id=)([\w-]{10,})/)?.[1]
const rkey = l => l.match(/resourcekey=([\w-]+)/)?.[1]
// Non-Drive links (any direct MP4 URL) play as they are
function src(l) {
  const id = driveId(l), rk = rkey(l)
  return id ? `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t${rk ? '&resourcekey=' + rk : ''}` : l
}
// Google refuses Drive files in <video> on other sites (403), so Drive links use Drive's own player
const embed = l => driveId(l) && `https://drive.google.com/file/d/${driveId(l)}/preview${rkey(l) ? '?resourcekey=' + rkey(l) : ''}`
const thumb = v => v.thumb || (driveId(v.link) ? `https://drive.google.com/thumbnail?id=${driveId(v.link)}&sz=w640` : '')
console.assert(src('https://drive.google.com/file/d/abcdefghij12/view').includes('id=abcdefghij12'), 'Drive link parser broken')
console.assert(embed('https://drive.google.com/file/d/abcdefghij12/view')?.endsWith('/abcdefghij12/preview') && !embed('https://x.test/a.mp4'), 'Drive embed broken')
const list = () => db.from('videos').select('*').order('created_at', { ascending: false }).abortSignal(AbortSignal.timeout(10000))
