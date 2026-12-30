// The walk and jump buttons over the game on a phone held upright. They are page
// elements, so they keep one size on every phone and stay clear of the home bar. They
// press the same keys as the keyboard. This also keeps the picture sized to the screen.
import { applyView, isPortrait } from './view.js';

export function createPortraitControls(game, touchControls) {
  const root = document.getElementById('portrait-controls');
  if (!root) return;
  const held = new Set();

  const hold = (keys) => {
    for (const key of held) {
      if (!keys.has(key)) game.input.setKey(key, false);
    }
    for (const key of keys) {
      if (!held.has(key)) game.input.setKey(key, true);
    }
    held.clear();
    for (const key of keys) held.add(key);
    for (const button of root.querySelectorAll('[data-hold]')) {
      button.classList.toggle('pressed', held.has(button.dataset.hold));
    }
  };

  // The finger counts where it is now, so it can slide from one arrow to the other.
  const readTouches = (event) => {
    if (event.cancelable) event.preventDefault();
    // Browsers allow sound when the finger lifts, and these are not touches on the canvas.
    if (event.type === 'touchend') game.audio.unlock();
    const keys = new Set();
    for (const touch of event.touches) {
      const under = document.elementFromPoint(touch.clientX, touch.clientY);
      const button = under && under.closest('[data-hold]');
      if (button && !root.classList.contains('off')) keys.add(button.dataset.hold);
    }
    hold(keys);
  };

  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    root.addEventListener(type, readTouches, { passive: false });
  }
  root.addEventListener('contextmenu', (event) => event.preventDefault());

  let wasPortrait = null;
  const sync = () => {
    requestAnimationFrame(sync);
    const portrait = isPortrait();
    const resized = applyView(game.canvas);
    if (portrait !== wasPortrait) {
      wasPortrait = portrait;
      hold(new Set());
      if (touchControls) {
        // The buttons drawn on the canvas rest while the page ones are on screen.
        touchControls.external = portrait;
        touchControls.handleTouchEnd({ touches: [] });
      }
    }
    if (resized) {
      // The canvas buttons are placed from the canvas size.
      if (touchControls) touchControls.updatePositions();
      const scene = game.currentScene;
      if (scene && scene.onViewChange) scene.onViewChange();
    }
    if (!portrait) return;

    const scene = game.currentScene;
    const off = !scene || !scene.usesMoves || !!(touchControls && touchControls.hidden);
    if (off && held.size > 0) hold(new Set());
    root.classList.toggle('off', off);
  };
  sync();
}
