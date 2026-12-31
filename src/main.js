import { getLanguage, t } from './i18n.js';
import { BeeEngine } from 'beeengine';
import { BeeTransition } from '../node_modules/beeengine/src/plugins/BeeTransition.js';
import { createLevel, createLevelClear, silenceGame, wakeGame } from './level.js';
import { createLevelLoader } from './level-loader.js';
import { handOver, progress, titleImages, titleImagesLoaded } from './loading-screen.js';
import { UNLOCKED_BY_ADDRESS } from './levels.js';
import { nextLevel } from './progress.js';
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
// A sound that takes longer than this does not hold the game back.
const SOUND_WAIT_MS = 4000;
// A browser may open only 6 connections to a server. Stuck sounds must leave one for the images.
const SOUNDS_AT_ONCE = 5;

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

const waitingSounds = [];
let loadingSounds = 0;

function loadNextSounds() {
  while (loadingSounds < SOUNDS_AT_ONCE && waitingSounds.length > 0) {
    const start = waitingSounds.shift();
    loadingSounds += 1;
    start().finally(() => {
      loadingSounds -= 1;
      loadNextSounds();
    });
  }
}

/**
 * Gives the sound's name when it is loaded, has failed, or has taken too long. Never rejects.
 * The game looks sounds up by name when it plays them, so a late one still works.
 */
async function loadSound(game, name) {
  const loading = new Promise((resolve) => {
    waitingSounds.push(() => game.assets.loadSound(name, audioUrl(name)).catch(() => {
      console.warn(`The sound ${name} could not be loaded.`);
    }).then(resolve));
  });
  loadNextSounds();
  await Promise.race([loading, new Promise((resolve) => setTimeout(resolve, SOUND_WAIT_MS))]);
  return name;
}

async function loadOptionalImage(game, name, url) {
  try {
    const image = await game.assets.loadImage(name, url);
    if (image && image.width > 0 && image.height > 0) return image;
    return null;
  } catch (error) {
    console.warn(`The image ${name} could not be loaded.`);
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

// Home button, screen off, another tab or another app.
function watchPlayerLeaving(game) {
  const pauseLevel = () => {
    const scene = game.currentScene;
    if (scene && scene.onPlayerLeft) scene.onPlayerLeft();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseLevel();
      silenceGame(game);
    } else {
      wakeGame(game);
    }
  });
  window.addEventListener('blur', pauseLevel);

  // iPhones give the sound back only when a finger is lifted.
  window.addEventListener('touchend', () => {
    const { context } = game.audio;
    if (context && context.state !== 'running') game.audio.unlock();
  });
}

async function boot() {
  keepGameKeys();

  const canvas = document.getElementById('game');
  if (!canvas) {
    showStatus(t('The game canvas is missing from the page.'));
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
    const track = (promise) => progress.track(promise);
    const loadBilly = () => game.assets.loadImage('billy', assetUrl('billy.png'));
    // A missing picture does not stop the game: the screens draw without it.
    const image = (name, file = `${name}.png`) => track(loadOptionalImage(game, name, assetUrl(file)));
    const sound = (name) => track(loadSound(game, name));

    // The title screen shows its pictures as they arrive.
    const showOnTitle = async (key, pending) => {
      titleImages[key] = await pending;
      return titleImages[key];
    };

    titleImagesLoaded.forEach(track);
    const billyLoading = showOnTitle('billy', image('billy'));
    const playLoading = showOnTitle('play', image('ui-play'));

    const shared = loadGroup({
      touch: touchControls ? loadGroup({
        left: image('touch-left'),
        right: image('touch-right'),
        action: image('touch-jump')
      }) : null,
      billy: billyLoading,
      reward: image('reward-bit'),
      ui: loadGroup({
        gameOver: image('ui-gameover'),
        retry: image('ui-retry'),
        home: image('ui-home'),
        next: playLoading
      }),
      title: loadGroup({
        early: Promise.all(titleImagesLoaded),
        pressPlay: showOnTitle('pressPlay', image('title-press-play'))
      }),
      worldMap: loadGroup({
        background: image('world-map', 'world-map.webp'),
        button: image('ui-button-round'),
        lock: image('ui-lock')
      }),
      lives: loadGroup({
        panel: image('hud-lives-panel'),
        billy: image('hud-billy'),
        ladybug: image('life-ladybug')
      }),
      // Optional: without one of these the game looks as before.
      anim: loadGroup({
        bit: image('reward-bit-anim'),
        checkpoint: image('checkpoint-anim'),
        jump: image('fx-jump'),
        hit: image('fx-hit')
      }),
      power: loadGroup({
        billy: image('billy-powerup'),
        core: image('powerup-core')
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
      })
    });

    const transition = new BeeTransition({ engine: game });
    handOver();
    game.scenes.add('title', createTitle(game, titleImages, 'music-title', transition, touchControls, progress));
    watchPlayerLeaving(game);
    game.setScene('title');
    game.start();
    // The portal page listens for this, to pause the game when the portal asks.
    window.dispatchEvent(new CustomEvent('billy:game', { detail: game }));
    canvas.focus();

    const run = { level: 0, collected: 0, total: 0 };
    const levels = createLevelLoader(game, sound, track, async (level, i) => {
      const files = await shared;
      // A level cannot be played without Billy. If he is missing, the map can ask for him again.
      if (!files.billy) files.billy = await showOnTitle('billy', loadBilly());
      game.scenes.add(level.scene, createLevel(game, i, level, files.billy, files.reward, files.ui, files.sounds, files.goal, transition, run, files.lives, files.power, files.anim));
    });

    // Only the level the player is about to open loads now. The map loads the others when they are chosen.
    // If this one fails the game still starts, and the map says so.
    const firstLevel = UNLOCKED_BY_ADDRESS ? UNLOCKED_BY_ADDRESS - 1 : nextLevel();
    const [files] = await Promise.all([shared, levels.load(firstLevel)]);
    if (touchControls) touchControls.buttonImages = files.touch;
    // The Game Over menu uses the round button of the map.
    files.ui.round = files.worldMap.button;
    const mapImages = { ...files.worldMap, home: files.ui.home, billy: files.lives.billy };
    game.scenes.add('world-map', createWorldMap(game, levels, mapImages, files.titleTrack, transition, touchControls));
    game.scenes.add('level-clear', createLevelClear(game, files.ui, transition, run));
    progress.finish();
  } catch (error) {
    const detail = error && error.message ? error.message : 'Unknown error';
    // In English it also says how to run the folder, for who has the code.
    showStatus(getLanguage() === 'en'
      ? `Billy could not start. Open this folder through a local server, then reload. ${detail}`
      : t('Billy could not start. Reload the page. {detail}', { detail }));
  }
}

boot();
