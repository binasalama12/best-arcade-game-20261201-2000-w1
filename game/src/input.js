// input.js — keyboard and mouse state: arrows/WASD move, Enter/R start & restart, P pause, click starts.
export function makeInput(canvas) {
  const input = {
    left: false, right: false, mouseX: null,
    startPressed: false, pausePressed: false, anyKey: false,
  };
  const keymap = (e, down) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = down;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = down;
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { /* W reserved in WASD pair; vertical unused */ }
    if (down && (e.code === 'Enter' || e.code === 'KeyR')) input.startPressed = true;
    if (down && e.code === 'KeyP') input.pausePressed = true;
    if (down) input.anyKey = true;
  };
  window.addEventListener('keydown', (e) => { keymap(e, true); if (e.code.startsWith('Arrow')) e.preventDefault(); });
  window.addEventListener('keyup', (e) => keymap(e, false));
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
  });
  canvas.addEventListener('mousedown', () => { input.startPressed = true; input.anyKey = true; });
  canvas.addEventListener('touchstart', () => { input.startPressed = true; input.anyKey = true; }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const t = e.touches[0];
    if (t) input.mouseX = ((t.clientX - rect.left) / rect.width) * 1280;
  }, { passive: true });
  return input;
}
