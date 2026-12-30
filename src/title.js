import { getLanguage, t } from './i18n.js';
import { drawMuteButton, handleMuteInput, hitGameOverButton, jumpKeyDown, playMusic, uiReady } from './level.js';
import { LEVELS, START_SCENE } from './levels.js';
import { drawCredit, drawLoadingBar, drawTitleBackdrop } from './loading-screen.js';
import { clearedLevels } from './progress.js';

const FRAME = 256;

const PLAY = { x: 480, y: 350, radius: 50 };
const PRESS_PLAY = { x: 356, y: 430, w: 246, h: 30 };
// Whole 256px frames of billy.png, placed so both pairs of boots stand on y = 500.
const BILLY_LEFT = { x: 71.6, y: 300, size: 204.8, row: 0 };
const BILLY_RIGHT = { x: 674.7, y: 295, size: 212.4, row: 3, col: 2 };
const IDLE_FRAMES = 4;
const IDLE_FPS = 6;
const PLAY_PULSE = 0.04;
const PULSE_SPEED = 4;
// PLAY works from the first moment. Only its look fades in over the full bar.
const PLAY_FADE = 0.2;
export const TITLE_MUSIC_VOLUME = 0.5;

function drawBilly(ctx, image, pose, col) {
  if (!uiReady(image)) return;
  ctx.drawImage(image, col * FRAME, pose.row * FRAME, FRAME, FRAME, pose.x, pose.y, pose.size, pose.size);
}

// The "PRESS PLAY" picture is in English: other languages are written in its place.
function drawPressPlay(ctx) {
  const x = PRESS_PLAY.x + PRESS_PLAY.w / 2;
  const y = PRESS_PLAY.y + PRESS_PLAY.h / 2;
  ctx.font = '900 30px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#07111a';
  ctx.strokeText(t('PRESS PLAY'), x, y, PRESS_PLAY.w);
  ctx.fillStyle = '#e7fff2';
  ctx.fillText(t('PRESS PLAY'), x, y, PRESS_PLAY.w);
}

function drawPlay(ctx, image, radius) {
  if (uiReady(image)) {
    ctx.drawImage(image, PLAY.x - radius, PLAY.y - radius, radius * 2, radius * 2);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(PLAY.x - radius * 0.4, PLAY.y - radius * 0.6);
  ctx.lineTo(PLAY.x + radius * 0.7, PLAY.y);
  ctx.lineTo(PLAY.x - radius * 0.4, PLAY.y + radius * 0.6);
  ctx.closePath();
  ctx.fillStyle = '#3dff9a';
  ctx.fill();
}

function hitPlay(x, y) {
  if (hitGameOverButton(PLAY, x, y)) return true;
  return x >= PRESS_PLAY.x && x <= PRESS_PLAY.x + PRESS_PLAY.w
    && y >= PRESS_PLAY.y && y <= PRESS_PLAY.y + PRESS_PLAY.h;
}

function startPressed(input) {
  if (!input) return false;
  if (input.wasPressed('Enter') || input.wasPressed('NumpadEnter') || input.wasPressed('Space')) return true;
  return !!(input.mouse && input.mouse.wasPressed && hitPlay(input.mouse.x, input.mouse.y));
}

// New players go straight to the first level. The map opens once there is progress to show.
function playScene(game) {
  const scene = START_SCENE === 'world-map' && clearedLevels() === 0 ? LEVELS[0].scene : START_SCENE;
  // A level that could not be loaded has no scene. The map explains it and can try again.
  return game.scenes.has(scene) ? scene : 'world-map';
}

/**
 * Opens while the game is still loading, and shows the bar in the place of PLAY until `progress` is finished.
 * `images` is filled as the files arrive.
 */
export function createTitle(game, images, musicTrack, transition, touchControls, progress) {
  return {
    entities: [],

    enter() {
      this.time = 0;
      this.hold = true;
      this.playAlpha = progress.finished ? 1 : 0;
      if (touchControls) touchControls.hidden = true;
      if (game.camera && typeof game.camera.follow === 'function') {
        game.camera.follow(null);
        game.camera.x = 0;
        game.camera.y = 0;
      }
    },

    exit() {
      if (touchControls) touchControls.hidden = false;
    },

    update(dt, input) {
      if (Number.isFinite(dt) && dt > 0) this.time += dt;
      const muteChanged = handleMuteInput(game, input);
      if (transition.isBusy()) return;

      if (!progress.finished) {
        progress.update(dt);
        return;
      }
      if (dt > 0) this.playAlpha = Math.min(1, this.playAlpha + dt / PLAY_FADE);

      // The key or finger that opened this screen must be released first.
      if (this.hold) {
        const held = jumpKeyDown(input) || !!(input && input.mouse && input.mouse.pressed);
        if (!held) this.hold = false;
      } else if (!muteChanged && startPressed(input)) {
        transition.to(playScene(game), { duration: 400, color: '#000000' });
        return;
      }

      // Browsers keep audio locked until the first key or touch. Waiting for it here
      // keeps the title track out of the mixer queue, where it could overlap the level music.
      if (game.audio && game.audio.unlocked) playMusic(game, musicTrack, TITLE_MUSIC_VOLUME);
    },

    draw(ctx) {
      if (!ctx) return;
      ctx.save();
      drawTitleBackdrop(ctx, images);

      drawBilly(ctx, images.billy, BILLY_LEFT, Math.floor(this.time * IDLE_FPS) % IDLE_FRAMES);
      drawBilly(ctx, images.billy, BILLY_RIGHT, BILLY_RIGHT.col);

      if (this.playAlpha < 1) drawLoadingBar(ctx, progress.shown, 1 - this.playAlpha);
      const wave = Math.sin(this.time * PULSE_SPEED);
      const radius = PLAY.radius * (1 + PLAY_PULSE * wave);
      ctx.globalAlpha = this.playAlpha;
      drawPlay(ctx, images.play, radius);

      ctx.globalAlpha = this.playAlpha * (0.7 + 0.3 * wave);
      if (getLanguage() !== 'en') drawPressPlay(ctx);
      else if (uiReady(images.pressPlay)) {
        ctx.drawImage(images.pressPlay, PRESS_PLAY.x, PRESS_PLAY.y, PRESS_PLAY.w, PRESS_PLAY.h);
      }
      ctx.restore();
      drawCredit(ctx);
      drawMuteButton(ctx, game);
      transition.draw(ctx);
    }
  };
}
