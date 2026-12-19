import { BeeEngine, BeeTilemapLoader } from 'beeengine';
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

function isTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches;
}

// The browser bars cover 100dvh in landscape. Size the page to the visible viewport
// so the canvas stays 960×540 and the buttons stay on screen.
function fitVisibleScreen() {
  const root = document.documentElement;
  if (!isTouchDevice()) {
    root.style.removeProperty('--view-w');
    root.style.removeProperty('--view-h');
    root.style.removeProperty('--view-top');
    return;
  }

  const viewport = window.visualViewport;
  const width = viewport ? viewport.width : window.innerWidth;
  const height = viewport ? viewport.height : window.innerHeight;
  const top = viewport ? viewport.offsetTop : 0;
  root.style.setProperty('--view-w', `${width}px`);
  root.style.setProperty('--view-h', `${height}px`);
  root.style.setProperty('--view-top', `${top}px`);
}

function fitSoon() {
  fitVisibleScreen();
  requestAnimationFrame(fitVisibleScreen);
}

function enterFullscreenFromTouch() {
  if (!isTouchDevice()) return;
  if (document.fullscreenElement) return;

  const root = document.documentElement;
  if (!document.fullscreenEnabled || typeof root.requestFullscreen !== 'function') return;

  let pending;
  try {
    pending = root.requestFullscreen({ navigationUI: 'hide' });
  } catch (error) {
    return;
  }

  if (pending && typeof pending.then === 'function') {
    pending.then(() => fitSoon(), () => {});
  }
}

function watchPhoneScreen(canvas) {
  window.addEventListener('resize', fitVisibleScreen);
  window.addEventListener('orientationchange', fitSoon);
  document.addEventListener('fullscreenchange', fitSoon);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitVisibleScreen);
    window.visualViewport.addEventListener('scroll', fitVisibleScreen);
  }

  canvas.addEventListener('touchstart', () => {
    enterFullscreenFromTouch();
  }, { passive: true });

  fitVisibleScreen();
}

async function boot() {
  keepGameKeys();

  const canvas = document.getElementById('game');
  if (!canvas) {
    showStatus('The game canvas is missing from the page.');
    return;
  }

  watchPhoneScreen(canvas);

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
    const bgUrl = new URL('../assets/bg-level1.png', import.meta.url).href;
    const background = await game.assets.loadImage('bg-level1', bgUrl);

    const mapUrl = new URL('../maps/livell1.json', import.meta.url).href;
    const response = await fetch(mapUrl);
    if (!response.ok) throw new Error('The level map could not be loaded.');
    const mapJson = await response.json();
    const tilemap = new BeeTilemapLoader(game);
    await tilemap.preloadAssets(mapJson, 'assets/');
    tilemap.load(mapJson);
    if (!tilemap.isLoaded) throw new Error('The level map could not be read.');

    game.scenes.add('level-one', createLevelOne(game, image, tilemap, mapJson, background));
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
