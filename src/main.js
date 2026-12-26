import { BeeEngine, BeeTilemapLoader } from 'beeengine';
import { BeeTransition } from '../node_modules/beeengine/src/plugins/BeeTransition.js';
import { createLevel, createLevelClear } from './level.js';
import { LEVELS } from './levels.js';
import { createTitle } from './title.js';
import { createWorldMap } from './world-map.js';
import { createTouchControls } from './touch-controls.js';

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

function canPlayOgg() {
  try {
    return !!new Audio().canPlayType('audio/ogg; codecs="vorbis"');
  } catch (error) {
    return false;
  }
}

function audioUrl(baseName) {
  const file = canPlayOgg() ? `${baseName}.ogg` : `${baseName}.mp3`;
  return new URL(`../assets/audio/${file}`, import.meta.url).href;
}

async function loadOptionalSound(game, name, baseName) {
  try {
    return await game.assets.loadSound(name, audioUrl(baseName));
  } catch (error) {
    return null;
  }
}

async function loadOptionalImage(game, name, url) {
  try {
    const image = await game.assets.loadImage(name, url);
    if (image && image.width > 0 && image.height > 0) return image;
    return null;
  } catch (error) {
    return null;
  }
}

function assetUrl(file) {
  return new URL(`../assets/${file}`, import.meta.url).href;
}

// Every file starts loading at once. The result keeps the same keys as `loads`.
async function loadGroup(loads) {
  const values = await Promise.all(Object.values(loads));
  return Object.fromEntries(Object.keys(loads).map((key, i) => [key, values[i]]));
}

async function loadTilemap(game, level) {
  const mapUrl = new URL(`../maps/${level.map}`, import.meta.url).href;
  const response = await fetch(mapUrl);
  if (!response.ok) throw new Error(`The level map ${level.map} could not be loaded.`);
  const mapJson = await response.json();
  const tilemap = new BeeTilemapLoader(game);
  await tilemap.preloadAssets(mapJson, 'assets/');
  tilemap.load(mapJson);
  if (!tilemap.isLoaded) throw new Error(`The level map ${level.map} could not be read.`);
  return { tilemap, mapJson };
}

async function loadLevel(game, level) {
  const { map, ...files } = await loadGroup({
    map: loadTilemap(game, level),
    backgroundImage: game.assets.loadImage(level.background, assetUrl(level.background)),
    enemiesImage: game.assets.loadImage(level.enemies, assetUrl(level.enemies)),
    musicTrack: loadOptionalSound(game, level.music, level.music)
  });
  return { ...level, ...map, ...files };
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
  // Keep the canvas pinned. visualViewport.offsetTop can jump while a finger
  // holds the jump button, and following it moved the whole picture.
  // Height and width still follow the visible viewport when the browser bar is showing.
  root.style.setProperty('--view-w', `${width}px`);
  root.style.setProperty('--view-h', `${height}px`);
  root.style.setProperty('--view-top', '0px');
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
  const touchControls = createTouchControls(game, navigator.maxTouchPoints, isTouchDevice());
  if (game.audio && typeof game.audio.mute === 'function') {
    game.audio.mute('master', readMuted());
  }

  try {
    const image = (name) => game.assets.loadImage(name, assetUrl(`${name}.png`));
    const optionalImage = (name, file = `${name}.png`) => loadOptionalImage(game, name, assetUrl(file));
    const sound = (name) => loadOptionalSound(game, name, name);

    const files = await loadGroup({
      touch: touchControls ? loadGroup({
        left: optionalImage('touch-left'),
        right: optionalImage('touch-right'),
        action: optionalImage('touch-jump')
      }) : null,
      billy: image('billy'),
      reward: image('reward-bit'),
      ui: loadGroup({
        gameOver: image('ui-gameover'),
        retry: image('ui-retry'),
        home: image('ui-home'),
        next: image('ui-play')
      }),
      title: loadGroup({
        background: optionalImage('title-bg', 'title-bg.webp'),
        logo: optionalImage('title-logo'),
        pressPlay: optionalImage('title-press-play')
      }),
      worldMap: loadGroup({
        background: optionalImage('world-map', 'world-map.webp'),
        button: optionalImage('ui-button-round'),
        lock: optionalImage('ui-lock')
      }),
      lives: loadGroup({
        panel: optionalImage('hud-lives-panel'),
        billy: optionalImage('hud-billy'),
        ladybug: optionalImage('life-ladybug')
      }),
      power: loadGroup({
        billy: optionalImage('billy-powerup'),
        core: optionalImage('powerup-core')
      }),
      goal: loadGroup({
        typing: image('billy-typing'),
        wrench: image('goal-wrench'),
        teleport: image('fx-teleport')
      }),
      titleTrack: sound('music-title'),
      sounds: loadGroup({
        jump: sound('sfx-jump'),
        doubleJump: sound('sfx-doublejump'),
        step: sound('sfx-step'),
        reward: sound('sfx-reward'),
        stomp: sound('sfx-stomp'),
        hurt: sound('sfx-hurt'),
        gameOver: sound('sfx-gameover')
      }),
      levels: Promise.all(LEVELS.map((level) => loadLevel(game, level)))
    });
    if (touchControls) touchControls.buttonImages = files.touch;
    const titleImages = { ...files.title, play: files.ui.next };

    const transition = new BeeTransition({ engine: game });
    const run = { level: 0, collected: 0, total: 0 };
    game.scenes.add('title', createTitle(game, titleImages, files.billy, files.titleTrack, transition, touchControls));
    const mapImages = { ...files.worldMap, home: files.ui.home, billy: files.lives.billy };
    game.scenes.add('world-map', createWorldMap(game, mapImages, files.titleTrack, transition, touchControls));
    files.levels.forEach((level, i) => {
      game.scenes.add(level.scene, createLevel(game, i, level, files.billy, files.reward, files.ui, files.sounds, files.goal, transition, run, files.lives, files.power));
    });
    game.scenes.add('level-clear', createLevelClear(game, files.ui, transition, run));
    game.setScene('title');
    game.start();
    hideStatus();
    canvas.focus();
  } catch (error) {
    const detail = error && error.message ? error.message : 'Unknown error';
    showStatus(`Billy could not start. Open this folder through a local server, then reload. ${detail}`);
  }
}

boot();
