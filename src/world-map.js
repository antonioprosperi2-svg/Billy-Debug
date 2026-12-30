import { drawMuteButton, fadeToScene, handleMuteInput, hitGameOverButton, jumpKeyDown, playMusic, uiReady } from './level.js';
import { BUG_TOTAL, LEVELS } from './levels.js';
import { clearedLevels, isUnlocked, nextLevel } from './progress.js';
import { TITLE_MUSIC_VOLUME } from './title.js';

import { isPortrait, view } from './view.js';

const VIEW_W = 960;
const VIEW_H = 540;

// One button on each stone platform of world-map.webp, which is drawn at 960×540.
const BUTTON_X = [95, 289, 478, 662, 852];
const BUTTON_Y = 308;
const BUTTON_R = 36;
const BUTTON_HIT = 50;
const LOCK_SIZE = 38;
const HOME = { x: 48, y: 52, radius: 28 };
const BILLY = { w: 48, h: 68, frames: 4, fps: 6 };
const PULSE = 0.05;
const PULSE_SPEED = 4;
// Held upright the five buttons make a path down the screen: [from the middle, height].
const PORTRAIT_SPOTS = [[-90, 176], [90, 176], [90, 292], [-90, 292], [0, 408]];
const PORTRAIT = { radius: 42, hit: 56 };
const PORTRAIT_HOME = { x: 30, y: 30, radius: 24 };

function spot(index) {
  if (!isPortrait()) return { x: BUTTON_X[index], y: BUTTON_Y };
  const [dx, y] = PORTRAIT_SPOTS[index];
  return { x: view.w / 2 + dx, y: y + view.mid };
}
const FONT = 'ui-monospace, Consolas, monospace';

function buttonAt(x, y) {
  const radius = isPortrait() ? PORTRAIT.hit : BUTTON_HIT;
  return BUTTON_X.findIndex((_, index) => hitGameOverButton({ ...spot(index), radius }, x, y));
}

function pressed(input, codes) {
  return codes.some((code) => input.wasPressed(code));
}

function caption(index, status) {
  if (isUnlocked(index) && status === 'loading') return `LOADING LEVEL ${index + 1}…`;
  if (isUnlocked(index) && status === 'failed') return `LEVEL ${index + 1} COULD NOT LOAD  ·  TRY AGAIN`;
  if (isUnlocked(index)) return `LEVEL ${index + 1}  ·  ${LEVELS[index].name}`;
  if (index >= LEVELS.length) return `LEVEL ${index + 1}  ·  COMING SOON`;
  return `LEVEL ${index + 1}  ·  COMPLETE LEVEL ${index} FIRST`;
}

/**
 * `levels` is the level loader: an open level loads when it is chosen.
 * `images`: background, button, lock, home, and billy (the HUD sheet). All but home are optional.
 */
export function createWorldMap(game, levels, images, musicTrack, transition, touchControls) {
  function drawButton(ctx, index, radius) {
    const { x, y } = spot(index);
    const open = isUnlocked(index);

    if (uiReady(images.button)) {
      ctx.drawImage(images.button, x - radius, y - radius, radius * 2, radius * 2);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, radius - 2, 0, Math.PI * 2);
      ctx.fillStyle = '#07111a';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#3dff9a';
      ctx.stroke();
    }

    if (!open) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.66)';
      ctx.fill();
      if (uiReady(images.lock)) {
        ctx.drawImage(images.lock, x - LOCK_SIZE / 2, y - LOCK_SIZE / 2, LOCK_SIZE, LOCK_SIZE);
        return;
      }
    }

    ctx.fillStyle = open ? '#e7fff2' : 'rgba(231, 255, 242, 0.4)';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(String(index + 1), x, y + 2);

    if (index < clearedLevels()) {
      const badgeX = x + 26;
      const badgeY = y + 26;
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd34d';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(badgeX - 6, badgeY);
      ctx.lineTo(badgeX - 1, badgeY + 5);
      ctx.lineTo(badgeX + 6, badgeY - 5);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#07111a';
      ctx.stroke();
    }
  }

  return {
    entities: [],


    enter() {
      this.time = 0;
      this.hold = true;
      // Billy waits on the next level to play, or on the last one that is open.
      this.selected = nextLevel();
      this.opening = false;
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
      playMusic(game, musicTrack, TITLE_MUSIC_VOLUME);
      if (handleMuteInput(game, input) || !input || transition.isBusy()) return;

      // The key or finger that opened this screen must be released first.
      if (this.hold) {
        this.hold = jumpKeyDown(input) || !!(input.mouse && input.mouse.pressed);
        return;
      }

      const tapped = !!(input.mouse && input.mouse.wasPressed);
      if (input.wasPressed('Escape') || (tapped && hitGameOverButton(isPortrait() ? PORTRAIT_HOME : HOME, input.mouse.x, input.mouse.y))) {
        fadeToScene(game, transition, 'title');
        return;
      }

      const before = this.selected;
      if (pressed(input, ['ArrowRight', 'KeyD'])) this.selected = Math.min(BUG_TOTAL - 1, this.selected + 1);
      if (pressed(input, ['ArrowLeft', 'KeyA'])) this.selected = Math.max(0, this.selected - 1);

      const touched = tapped ? buttonAt(input.mouse.x, input.mouse.y) : -1;
      if (touched >= 0) this.selected = touched;
      // Moving to another level stops waiting for the first one, which keeps loading.
      if (this.selected !== before) this.opening = false;

      const chosen = touched >= 0 || pressed(input, ['Enter', 'NumpadEnter', 'Space']);
      if (chosen && isUnlocked(this.selected)) {
        this.opening = true;
        levels.load(this.selected);
      }
      if (!this.opening) return;

      const status = levels.status(this.selected);
      if (status === 'ready') fadeToScene(game, transition, LEVELS[this.selected].scene);
      if (status !== 'loading') this.opening = false;
    },

    draw(ctx) {
      if (!ctx) return;
      ctx.save();
      ctx.fillStyle = '#07111a';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.imageSmoothingEnabled = true;
      // Held upright only the middle of the picture fits.
      const wide = Math.max(view.w, (view.h * VIEW_W) / VIEW_H);
      if (uiReady(images.background)) ctx.drawImage(images.background, (view.w - wide) / 2, 0, wide, view.h);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e7fff2';
      const portrait = isPortrait();
      const radius = portrait ? PORTRAIT.radius : BUTTON_R;
      ctx.font = `700 ${portrait ? 28 : 32}px ${FONT}`;
      ctx.fillText('SELECT LEVEL', view.w / 2, portrait ? 76 + view.mid : 54);

      for (let i = 0; i < BUG_TOTAL; i++) {
        const pulse = i === this.selected && isUnlocked(i) ? 1 + PULSE * Math.sin(this.time * PULSE_SPEED) : 1;
        drawButton(ctx, i, radius * pulse);
      }

      if (uiReady(images.billy)) {
        const frame = Math.floor(this.time * BILLY.fps) % BILLY.frames;
        const at = spot(this.selected);
        ctx.drawImage(images.billy, frame * BILLY.w, 0, BILLY.w, BILLY.h,
          at.x - BILLY.w / 2, at.y - (portrait ? radius - 6 : BUTTON_R) - BILLY.h, BILLY.w, BILLY.h);
      }

      const box = portrait ? { w: view.w - 20, y: 474 + view.mid } : { w: 520, y: 430 };
      ctx.fillStyle = 'rgba(7, 17, 26, 0.82)';
      ctx.fillRect(view.w / 2 - box.w / 2, box.y, box.w, 52);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
      ctx.strokeRect(view.w / 2 - box.w / 2, box.y, box.w, 52);
      ctx.fillStyle = isUnlocked(this.selected) ? '#e7fff2' : 'rgba(231, 255, 242, 0.6)';
      ctx.font = `600 ${portrait ? 17 : 20}px ${FONT}`;
      ctx.fillText(caption(this.selected, levels.status(this.selected)), view.w / 2, box.y + 27);

      const home = portrait ? PORTRAIT_HOME : HOME;
      if (uiReady(images.home)) ctx.drawImage(images.home, home.x - home.radius, home.y - home.radius, home.radius * 2, home.radius * 2);
      ctx.restore();
      drawMuteButton(ctx, game);
      transition.draw(ctx);
    }
  };
}
