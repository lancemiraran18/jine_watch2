// Loading screen: random character, their picture if this device has it, else their mascot
{
  const c = CHARS[Math.random() * CHARS.length | 0]
  $('#lname').textContent = `Summoning ${c[1]}…`
  let url; try { url = JSON.parse(localStorage.mal2)[c[0]].img } catch {}
  if (url) $('.ring').innerHTML = `<img referrerpolicy="no-referrer" alt="" src="${esc(url)}">`
  else buddy($('#lpic').getContext('2d'), c, 160, 170, 1)
}
const born = Date.now()
function hideLoader() { setTimeout(() => $('#loader')?.remove(), Math.max(0, 1800 - (Date.now() - born))) }
setTimeout(hideLoader, 5000)
// falling clovers
$('#fx').innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="left:${i * 7.3 % 100}%;animation-delay:-${i * 1.7}s;animation-duration:${11 + i % 5 * 2}s"></i>`).join('')
