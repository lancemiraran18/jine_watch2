const still = matchMedia('(prefers-reduced-motion: reduce)').matches

function slash() {
  if (still) return
  const s = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'slash' }))
  s.onanimationend = () => s.remove()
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
