// GameMonetize page only: its HTML5 SDK, for the ads.
// Nothing here is waited for. If the SDK is missing or fails, the game plays as usual.
import { silenceGame, wakeGame } from './level.js';

const GAME_ID = 'd6etyseq40rg7syzdql9vsbn0hv1esg6';
const SDK_URL = 'https://api.gamemonetize.com/sdk.js';
const SDK_ID = 'gamemonetize-sdk';

let game = null;
// An ad is on the screen.
let adPlaying = false;
let stopped = false;
let wasMuted = false;
// What was on the screen in the last frame.
let lastName = null;
let wasGameOver = false;

// Billy can be moved: a level with nothing over it.
function inGameplay(scene) {
  return !!(scene && scene.billy && !scene.paused && !scene.gameOver && !scene.goalPhase && !scene.briefing
    && !(scene.dialogue && scene.dialogue.isOpen()));
}

function stopGame() {
  if (!game || stopped) return;
  stopped = true;
  const scene = game.currentScene;
  // Ads are asked for between levels. If one arrives late, over a level being played,
  // the level opens its pause menu when the game goes on again.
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
  game.audio.mute('master', wasMuted);
  if (!document.hidden) wakeGame(game);
  game.resume();
  // The ad may have taken the keyboard.
  window.focus();
  document.getElementById('game')?.focus({ preventScroll: true });
}

// The SDK itself keeps a minimum time between two ads.
function showAd() {
  try {
    if (typeof window.sdk?.showBanner === 'function') window.sdk.showBanner();
  } catch (error) {
    console.warn('The ad could not be shown. The game goes on.');
  }
}

// The only places for an ad: PLAY on the title screen, a finished level and Game Over.
function watch() {
  requestAnimationFrame(watch);
  if (!game) return;
  const name = game.scenes.getCurrentSceneName();
  const gameOver = !!game.currentScene?.gameOver;
  if (name !== lastName) {
    if (lastName === 'title' || name === 'level-clear') showAd();
  } else if (gameOver && !wasGameOver) {
    showAd();
  }
  lastName = name;
  wasGameOver = gameOver;
}

function loadSdk() {
  window.SDK_OPTIONS = {
    gameId: GAME_ID,
    onEvent(event) {
      if (event.name === 'SDK_GAME_PAUSE') {
        adPlaying = true;
        stopGame();
      } else if (event.name === 'SDK_GAME_START') {
        adPlaying = false;
        continueGame();
      }
    }
  };
  if (document.getElementById(SDK_ID)) return;
  const script = document.createElement('script');
  script.id = SDK_ID;
  script.src = SDK_URL;
  script.onerror = () => console.warn('The GameMonetize SDK could not be loaded. The game goes on without it.');
  document.head.appendChild(script);
}

window.addEventListener('billy:game', (event) => {
  game = event.detail;
  if (adPlaying) stopGame();
});
loadSdk();
watch();
