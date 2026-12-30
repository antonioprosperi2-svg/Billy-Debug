// Portal page only: the Yandex Games SDK, as in https://yandex.com/dev/games/doc/en/sdk/sdk-about
// Nothing here is waited for. If the SDK is missing or fails, the game plays as usual.
import { setLanguage, t } from './i18n.js';
import { silenceGame, wakeGame } from './level.js';
import { progress } from './loading-screen.js';

// The path of the SDK for a game uploaded to Yandex as a zip.
const SDK_URL = '/sdk.js';

let ysdk = null;
let game = null;
// Yandex asked for a pause: an ad, a purchase window, another tab.
let held = false;
// What was last told to Yandex, and what to restore after its pause.
let playing = false;
let stopped = false;
let wasMuted = false;
let readySent = false;

// The page has a few words of its own, outside the game picture.
function translatePage(code) {
  setLanguage(code);
  document.documentElement.lang = ['ru', 'it'].includes(code) ? code : 'en';
  const title = document.querySelector('.rotate-title');
  if (title) title.textContent = t('Turn your phone sideways');
  const note = document.querySelector('.rotate-hint p:last-child');
  if (note) note.textContent = t('Billy Debug is played in landscape.');
}

// Billy can be moved: a level that is not paused, over, finished or showing the boss explanation.
function inGameplay() {
  if (held || document.hidden || !game) return false;
  const scene = game.currentScene;
  return !!(scene && scene.billy && !scene.paused && !scene.playerLeft && !scene.gameOver && !scene.goalPhase && !scene.briefing);
}

function reportGameplay() {
  const now = inGameplay();
  if (!ysdk || now === playing) return;
  playing = now;
  const api = ysdk.features.GameplayAPI;
  if (api) api[now ? 'start' : 'stop']();
}

function stopGame() {
  if (!game || stopped) return;
  stopped = true;
  const scene = game.currentScene;
  // A level opens its pause menu when the game goes on again.
  if (scene && scene.onPlayerLeft) scene.onPlayerLeft();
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
}

function platformPause() {
  held = true;
  stopGame();
  reportGameplay();
}

function platformResume() {
  held = false;
  continueGame();
  reportGameplay();
}

// The game is ready when PLAY can be pressed: the title screen is up and its loading bar is done.
function watch() {
  requestAnimationFrame(watch);
  if (!ysdk) return;
  if (!readySent && game && progress.finished) {
    readySent = true;
    ysdk.features.LoadingAPI?.ready();
  }
  reportGameplay();
}

async function start() {
  try {
    ysdk = await window.YaGames.init();
    // The language of the Yandex Games site the player is on.
    translatePage(ysdk.environment?.i18n?.lang);
    ysdk.on('game_api_pause', platformPause);
    ysdk.on('game_api_resume', platformResume);
  } catch (error) {
    console.warn('The Yandex Games SDK did not start. The game goes on without it.');
  }
}

function loadSdk() {
  const script = document.createElement('script');
  script.src = SDK_URL;
  script.onload = start;
  script.onerror = () => console.warn('The Yandex Games SDK could not be loaded. The game goes on without it.');
  document.head.appendChild(script);
}

window.addEventListener('billy:game', (event) => {
  game = event.detail;
  if (held) stopGame();
});
loadSdk();
watch();
