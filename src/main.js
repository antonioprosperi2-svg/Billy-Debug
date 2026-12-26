import { BeeEngine, BeeTilemapLoader } from 'beeengine';
import { BeeTransition } from '../node_modules/beeengine/src/plugins/BeeTransition.js';
import { createLevel, createLevelClear } from './level.js';
import { LEVELS } from './levels.js';
import { createTitle } from './title.js';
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

async function loadLevel(game, level) {
  const backgroundUrl = new URL(`../assets/${level.background}`, import.meta.url).href;
  const enemiesUrl = new URL(`../assets/${level.enemies}`, import.meta.url).href;
  const mapUrl = new URL(`../maps/${level.map}`, import.meta.url).href;
  const backgroundImage = await game.assets.loadImage(level.background, backgroundUrl);
  const enemiesImage = await game.assets.loadImage(level.enemies, enemiesUrl);
  const musicTrack = await loadOptionalSound(game, level.music, level.music);

  const response = await fetch(mapUrl);
  if (!response.ok) throw new Error(`The level map ${level.map} could not be loaded.`);
  const mapJson = await response.json();
  const tilemap = new BeeTilemapLoader(game);
  await tilemap.preloadAssets(mapJson, 'assets/');
  tilemap.load(mapJson);
  if (!tilemap.isLoaded) throw new Error(`The level map ${level.map} could not be read.`);

  return { ...level, tilemap, mapJson, backgroundImage, enemiesImage, musicTrack };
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
    const touchLeftUrl = new URL('../assets/touch-left.png', import.meta.url).href;
    const touchRightUrl = new URL('../assets/touch-right.png', import.meta.url).href;
    const touchJumpUrl = new URL('../assets/touch-jump.png', import.meta.url).href;
    if (touchControls) {
      touchControls.buttonImages = {
        left: await loadOptionalImage(game, 'touch-left', touchLeftUrl),
        right: await loadOptionalImage(game, 'touch-right', touchRightUrl),
        action: await loadOptionalImage(game, 'touch-jump', touchJumpUrl)
      };
    }

    const billyUrl = new URL('../assets/billy.png', import.meta.url).href;
    const image = await game.assets.loadImage('billy', billyUrl);
    const rewardUrl = new URL('../assets/reward-bit.png', import.meta.url).href;
    const rewardImage = await game.assets.loadImage('reward-bit', rewardUrl);
    const gameOverUrl = new URL('../assets/ui-gameover.png', import.meta.url).href;
    const retryUrl = new URL('../assets/ui-retry.png', import.meta.url).href;
    const playUrl = new URL('../assets/ui-play.png', import.meta.url).href;
    const homeUrl = new URL('../assets/ui-home.png', import.meta.url).href;
    const uiImages = {
      gameOver: await game.assets.loadImage('ui-gameover', gameOverUrl),
      retry: await game.assets.loadImage('ui-retry', retryUrl),
      home: await game.assets.loadImage('ui-home', homeUrl),
      next: await game.assets.loadImage('ui-play', playUrl)
    };
    const titleBgUrl = new URL('../assets/title-bg.webp', import.meta.url).href;
    const titleLogoUrl = new URL('../assets/title-logo.png', import.meta.url).href;
    const pressPlayUrl = new URL('../assets/title-press-play.png', import.meta.url).href;
    const titleImages = {
      background: await loadOptionalImage(game, 'title-bg', titleBgUrl),
      logo: await loadOptionalImage(game, 'title-logo', titleLogoUrl),
      pressPlay: await loadOptionalImage(game, 'title-press-play', pressPlayUrl),
      play: uiImages.next
    };
    const livesPanelUrl = new URL('../assets/hud-lives-panel.png', import.meta.url).href;
    const hudBillyUrl = new URL('../assets/hud-billy.png', import.meta.url).href;
    const lifeLadybugUrl = new URL('../assets/life-ladybug.png', import.meta.url).href;
    const livesImages = {
      panel: await loadOptionalImage(game, 'hud-lives-panel', livesPanelUrl),
      billy: await loadOptionalImage(game, 'hud-billy', hudBillyUrl),
      ladybug: await loadOptionalImage(game, 'life-ladybug', lifeLadybugUrl)
    };
    const typingUrl = new URL('../assets/billy-typing.png', import.meta.url).href;
    const wrenchUrl = new URL('../assets/goal-wrench.png', import.meta.url).href;
    const teleportUrl = new URL('../assets/fx-teleport.png', import.meta.url).href;
    const goalImages = {
      typing: await game.assets.loadImage('billy-typing', typingUrl),
      wrench: await game.assets.loadImage('goal-wrench', wrenchUrl),
      teleport: await game.assets.loadImage('fx-teleport', teleportUrl)
    };
    const titleTrack = await loadOptionalSound(game, 'music-title', 'music-title');
    const soundEffects = {
      jump: await loadOptionalSound(game, 'sfx-jump', 'sfx-jump'),
      step: await loadOptionalSound(game, 'sfx-step', 'sfx-step'),
      reward: await loadOptionalSound(game, 'sfx-reward', 'sfx-reward'),
      stomp: await loadOptionalSound(game, 'sfx-stomp', 'sfx-stomp'),
      hurt: await loadOptionalSound(game, 'sfx-hurt', 'sfx-hurt'),
      gameOver: await loadOptionalSound(game, 'sfx-gameover', 'sfx-gameover')
    };

    const transition = new BeeTransition({ engine: game });
    const run = { level: 0, collected: 0, total: 0 };
    game.scenes.add('title', createTitle(game, titleImages, image, titleTrack, transition, touchControls));
    for (let i = 0; i < LEVELS.length; i++) {
      const level = await loadLevel(game, LEVELS[i]);
      game.scenes.add(level.scene, createLevel(game, i, level, image, rewardImage, uiImages, soundEffects, goalImages, transition, run, livesImages));
    }
    game.scenes.add('level-clear', createLevelClear(game, uiImages, transition, run));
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
