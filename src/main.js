import { BeeEngine } from 'beeengine';
import { createLevelOne } from './level.js';

const GAME_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'KeyA',
  'KeyD',
  'KeyW'
]);

function keepGameKeys() {
  window.addEventListener('keydown', (event) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (GAME_KEYS.has(event.code)) event.preventDefault();
  });
}

function showStatus(message) {
  const status = document.getElementById('status');
  if (!status) return;
  status.hidden = false;
  status.textContent = message;
}

function hideStatus() {
  const status = document.getElementById('status');
  if (!status) return;
  status.textContent = '';
  status.hidden = true;
}

async function boot() {
  keepGameKeys();

  const canvas = document.getElementById('game');
  if (!canvas) {
    showStatus('The game canvas is missing from the page.');
    return;
  }

  const game = new BeeEngine(canvas, 960, 540);
  game.ctx.imageSmoothingEnabled = true;
  // 120 canvas pixels is about 70 CSS pixels on a landscape phone: a full fingertip.
  // With margin 28 the arrow cluster ends at x = 388. Billy starts to the right of that.
  const touch = game.enableTouchControls();
  touch.btnSize = 120;
  touch.margin = 28;
  touch.updatePositions();

  try {
    const billyUrl = new URL('../assets/billy.png', import.meta.url).href;
    const image = await game.assets.loadImage('billy', billyUrl);
    game.scenes.add('level-one', createLevelOne(game, image));
    game.setScene('level-one');
    game.start();
    hideStatus();
    canvas.focus();
  } catch (error) {
    const detail = error && error.message ? error.message : 'Unknown error';
    showStatus(`Billy could not start. Open this folder through a local server, then reload. ${detail}`);
  }
}

boot();
