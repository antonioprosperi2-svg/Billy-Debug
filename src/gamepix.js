// GamePix page only: its SDK v3 in manual lifecycle mode, for loading, game start and ads.
// The SDK script is in gamepix.html, before the code, so that it also keeps the saves.
// If the SDK is missing or fails, the game plays as usual.
import { silenceGame, wakeGame } from './level.js';
import { progress } from './loading-screen.js';

const sdk = window.GamePix;

let game = null;
// GamePix asked for a pause: an ad, or its own page.
let held = false;
let stopped = false;
let wasMuted = false;
// The lifecycle: loading, loaded (asked), ready (answered), started.
let percent = -1;
let loaded = false;
let ready = false;
let started = false;
// What was on the screen in the last frame.
let lastName = null;
let wasGameOver = false;
let adAsked = false;

// Billy can be moved: a level with nothing over it.
function inGameplay(scene) {
  return !!(scene && scene.billy && !scene.paused && !scene.gameOver && !scene.goalPhase && !scene.briefing
    && !(scene.dialogue && scene.dialogue.isOpen()));
}

function stopGame() {
  if (!game || stopped) return;
  stopped = true;
  const scene = game.currentScene;
  // A level being played opens its pause menu when the game goes on again.
  if (inGameplay(scene) && scene.onPlayerLeft) scene.onPlayerLeft();
  wasMuted = !!game.audio.master.mute;
  // Muted as well, so a touch or a return to the tab cannot bring the sound back.
  game.audio.mute('master', true);
  silenceGame(game);
  game.stop();
}

function continueGame() {
  if (!game || !stopped) return;
  stopped = false;
  // The player's own mute choice comes back.
  game.audio.mute('master', wasMuted);
  if (!document.hidden) wakeGame(game);
  game.resume();
  window.focus();
  document.getElementById('game')?.focus({ preventScroll: true });
}

async function showAd() {
  if (!ready || adAsked) return;
  adAsked = true;
  try {
    await sdk.ads.interstitial();
  } catch (error) {
    console.warn('The ad could not be shown. The game goes on.');
  }
  adAsked = false;
}

async function reportLoaded() {
  loaded = true;
  try {
    await sdk.lifecycle.loaded();
    ready = true;
  } catch (error) {
    console.warn('GamePix did not answer. The game goes on without it.');
  }
}

function watch() {
  requestAnimationFrame(watch);
  if (!loaded) {
    const now = Math.floor(Math.min(1, progress.shown) * 100);
    if (now > percent) {
      percent = now;
      sdk.lifecycle.loading(now);
    }
    if (game && progress.finished) reportLoaded();
  }
  if (!game) return;
  const name = game.scenes.getCurrentSceneName();
  const scene = game.currentScene;
  const gameOver = !!scene?.gameOver;
  if (ready && !started && scene?.billy) {
    started = true;
    sdk.lifecycle.gameStart();
  }
  // The only places for an ad: a finished level and Game Over.
  if (name !== lastName) {
    if (name === 'level-clear') showAd();
  } else if (gameOver && !wasGameOver) {
    showAd();
  }
  lastName = name;
  wasGameOver = gameOver;
}

window.addEventListener('billy:game', (event) => {
  game = event.detail;
  // GamePix wants a pause only when the page is hidden, not on a click outside the frame.
  // This listener comes after the one of the game, and takes its pause back.
  window.addEventListener('blur', () => {
    if (!document.hidden && game.currentScene) game.currentScene.playerLeft = false;
  });
  if (held) stopGame();
});

if (sdk) {
  try {
    sdk.events.on('pause', () => {
      held = true;
      stopGame();
    });
    sdk.events.on('resume', () => {
      held = false;
      continueGame();
    });
    watch();
  } catch (error) {
    console.warn('The GamePix SDK did not start. The game goes on without it.');
  }
} else {
  console.warn('The GamePix SDK could not be loaded. The game goes on without it.');
}
