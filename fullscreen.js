// Full screen button for the Drive frame. iPhone has no element full screen, so it falls back to CSS (.fs).
(() => {
  const icon = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const EXPAND = icon('M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4');
  const CLOSE = icon('M6 6l12 12M18 6L6 18');

  function addButton() {
    const player = document.querySelector('#player iframe')?.closest('#player');
    if (!player || player.querySelector('.fsb')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fsb';
    const paint = () => {
      const on = player.classList.contains('fs') || document.fullscreenElement === player;
      button.innerHTML = on ? CLOSE : EXPAND;
      button.ariaLabel = on ? 'Exit full screen' : 'Full screen';
    };
    button.onclick = async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (player.classList.contains('fs')) player.classList.remove('fs');
      else try {
        await player.requestFullscreen(); // missing on iPhone, so this throws
        screen.orientation?.lock?.('landscape').catch(() => {});
      } catch {
        player.classList.add('fs');
      }
      paint();
    };
    player.onfullscreenchange = paint;
    paint();
    player.append(button);
  }

  // The app renders the player after load and again on episode change
  new MutationObserver(addButton).observe(document.body, { childList: true, subtree: true });
  addButton();
})();
