const still = matchMedia('(prefers-reduced-motion: reduce)').matches

function slash() {
  if (still) return
  const s = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'slash' }))
  s.onanimationend = () => s.remove()
}

if (!still) {
  const c = document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'fx' }))
  const x = c.getContext('2d')
  const size = () => { c.width = innerWidth; c.height = innerHeight }
  size(); addEventListener('resize', size)
  const embers = Array.from({ length: Math.min(70, innerWidth / 18 | 0) }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + .5, v: Math.random() * .0007 + .0002 }))
  ;(function draw() {
    requestAnimationFrame(draw)
    if (document.body.classList.contains('watching')) return
    x.clearRect(0, 0, c.width, c.height)
    for (const e of embers) {
      if ((e.y -= e.v) < 0) e.y = 1
      x.fillStyle = e.r > 1.6 ? '#C1121Fcc' : '#C1121F55'
      x.beginPath(); x.arc(e.x * c.width + Math.sin(e.y * 20) * 12, e.y * c.height, e.r, 0, 7); x.fill()
    }
  })()
}

// File drop zones: the invisible native input gives click, keyboard and drag-and-drop
const zone = e => e.target.closest?.('.drop')
document.addEventListener('change', e => {
  const z = zone(e)
  if (!z) return
  const files = [...e.target.files], img = z.querySelector('img')
  z.querySelector('small').textContent = files.map(f => f.name).join(', ') || z.dataset.hint
  if (img) { img.hidden = !files[0]; if (files[0]) img.src = URL.createObjectURL(files[0]) }
})
for (const type of ['dragenter', 'dragleave', 'drop']) document.addEventListener(type, e => zone(e)?.classList.toggle('over', type === 'dragenter'))
document.addEventListener('reset', e => setTimeout(() => e.target.querySelectorAll('.drop').forEach(z => {
  z.querySelector('small').textContent = z.dataset.hint
  const img = z.querySelector('img')
  if (img) img.hidden = true
})))
