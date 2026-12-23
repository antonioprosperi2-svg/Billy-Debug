import { BeeEngine, BeeTilemapLoader } from 'beeengine';
import { createLevelOne } from './level.js';
import { layoutTouchControls } from './touch-controls.js';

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

const MUTE_KEY = 'billy-debug-muted';

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch (error) {
    return false;
  }
}

function musicUrl() {
  let ogg = '';
  try {
    ogg = new Audio().canPlayType('audio/ogg; codecs="vorbis"');
  } catch (error) {
    ogg = '';
  }
  const file = ogg ? 'music-level1.ogg' : 'music-level1.mp3';
  return new URL(`../assets/audio/${file}`, import.meta.url).href;
}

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
  layoutTouchControls(game.enableTouchControls());
  if (game.audio && typeof game.audio.mute === 'function') {
    game.audio.mute('master', readMuted());
  }

  try {
    const billyUrl = new URL('../assets/billy.png', import.meta.url).href;
    const image = await game.assets.loadImage('billy', billyUrl);
    const bgUrl = new URL('../assets/bg-level1.png', import.meta.url).href;
    const background = await game.assets.loadImage('bg-level1', bgUrl);
    const rewardUrl = new URL('../assets/reward-bit.png', import.meta.url).href;
    const rewardImage = await game.assets.loadImage('reward-bit', rewardUrl);
    const enemiesUrl = new URL('../assets/enemies-level1.png', import.meta.url).href;
    const enemiesImage = await game.assets.loadImage('enemies-level1', enemiesUrl);
    const gameOverUrl = new URL('../assets/ui-gameover.png', import.meta.url).href;
    const retryUrl = new URL('../assets/ui-retry.png', import.meta.url).href;
    const homeUrl = new URL('../assets/ui-home.png', import.meta.url).href;
    const uiImages = {
      gameOver: await game.assets.loadImage('ui-gameover', gameOverUrl),
      retry: await game.assets.loadImage('ui-retry', retryUrl),
      home: await game.assets.loadImage('ui-home', homeUrl)
    };
    let musicTrack = null;
    try {
      musicTrack = await game.assets.loadSound('music-level1', musicUrl());
    } catch (error) {
      musicTrack = null;
    }

    const mapUrl = new URL('../maps/livell1.json', import.meta.url).href;
    const response = await fetch(mapUrl);
    if (!response.ok) throw new Error('The level map could not be loaded.');
    const mapJson = await response.json();
    const tilemap = new BeeTilemapLoader(game);
    await tilemap.preloadAssets(mapJson, 'assets/');
    tilemap.load(mapJson);
    if (!tilemap.isLoaded) throw new Error('The level map could not be read.');

    game.scenes.add('level-one', createLevelOne(game, image, tilemap, mapJson, background, rewardImage, enemiesImage, uiImages, musicTrack));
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
