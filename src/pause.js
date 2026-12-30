import { t } from './i18n.js';

const VIEW_W = 960;
const VIEW_H = 540;

const BUTTON = { x: VIEW_W - 96, y: 66, radius: 22 };
// Half the distance to the mute button, so the two touch areas meet without overlapping.
const BUTTON_HIT = 27;

const PANEL = { x: 300, y: 104, w: 360, h: 332 };
const ROW = { x: 320, w: 320, h: 68, gap: 10 };
const PAUSE_ROWS_Y = 184;
const PAUSE_ITEMS = [
  { action: 'resume', label: 'CONTINUE', image: 'next' },
  { action: 'restart', label: 'RESTART LEVEL', image: 'retry' },
  { action: 'home', label: 'TITLE SCREEN', image: 'home' }
];

function anyPressed(input, codes) {
  return codes.some((code) => input.wasPressed(code));
}

/** True when Esc or the pause button was pressed in this frame. */
export function pausePressed(input) {
  if (!input) return false;
  if (input.wasPressed('Escape')) return true;
  if (!input.mouse || !input.mouse.wasPressed) return false;
  return Math.hypot(input.mouse.x - BUTTON.x, input.mouse.y - BUTTON.y) <= BUTTON_HIT;
}

/**
 * Rows with an icon and a label, for the keyboard, the mouse and touch. The first row starts at `top`.
 * Each item has an action, a label, and the name of its image. `drawIcon` can draw over that image.
 * Esc chooses `escapeAction`.
 */
export function createMenu(items, top, escapeAction) {
  const rowY = (index) => top + index * (ROW.h + ROW.gap);
  const rowAt = (x, y) => (x < ROW.x || x > ROW.x + ROW.w
    ? -1
    : items.findIndex((item, i) => y >= rowY(i) && y <= rowY(i) + ROW.h));
  let selected = 0;
  let mouseX = null;
  let mouseY = null;

  return {
    open(input) {
      selected = 0;
      mouseX = input.mouse.x;
      mouseY = input.mouse.y;
    },

    /** Returns the action of the entry chosen in this frame, otherwise null. */
    read(input) {
      if (!input) return null;
      if (input.wasPressed('Escape')) return escapeAction;

      if (anyPressed(input, ['ArrowDown', 'KeyS'])) selected = (selected + 1) % items.length;
      if (anyPressed(input, ['ArrowUp', 'KeyW'])) selected = (selected + items.length - 1) % items.length;

      const { x, y, wasPressed } = input.mouse;
      const row = rowAt(x, y);
      // A still mouse must not take the highlight back from the keyboard.
      if (row >= 0 && (wasPressed || x !== mouseX || y !== mouseY)) selected = row;
      mouseX = x;
      mouseY = y;

      const chosen = (wasPressed && row >= 0) || anyPressed(input, ['Enter', 'NumpadEnter', 'Space']);
      return chosen ? items[selected].action : null;
    },

    draw(ctx, images) {
      ctx.save();
      ctx.lineWidth = 2;
      ctx.font = '600 22px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.imageSmoothingEnabled = true;
      items.forEach((item, i) => {
        const y = rowY(i);
        const active = i === selected;
        ctx.fillStyle = active ? 'rgba(61, 255, 154, 0.22)' : 'rgba(61, 255, 154, 0.06)';
        ctx.fillRect(ROW.x, y, ROW.w, ROW.h);
        ctx.strokeStyle = active ? '#3dff9a' : 'rgba(61, 255, 154, 0.3)';
        ctx.strokeRect(ROW.x, y, ROW.w, ROW.h);
        const icon = images[item.image];
        if (icon) ctx.drawImage(icon, ROW.x + 12, y + 10, 48, 48);
        if (item.drawIcon) item.drawIcon(ctx, ROW.x + 36, y + 34);
        ctx.fillStyle = '#e7fff2';
        ctx.fillText(t(item.label), ROW.x + 78, y + ROW.h / 2 + 1, ROW.w - 90);
      });
      ctx.restore();
    }
  };
}

export function createPauseMenu() {
  const menu = createMenu(PAUSE_ITEMS, PAUSE_ROWS_Y, 'resume');

  return {
    open: menu.open,
    read: menu.read,

    draw(ctx, images) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = 'rgba(7, 17, 26, 0.94)';
      ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
      ctx.strokeRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);

      ctx.fillStyle = '#e7fff2';
      ctx.font = '700 34px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('PAUSED'), VIEW_W / 2, 146);
      ctx.restore();
      menu.draw(ctx, images);
    }
  };
}

export function drawPauseButton(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(BUTTON.x, BUTTON.y, BUTTON.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 17, 26, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
  ctx.stroke();
  ctx.fillStyle = '#e7fff2';
  ctx.fillRect(BUTTON.x - 8, BUTTON.y - 9, 5, 18);
  ctx.fillRect(BUTTON.x + 3, BUTTON.y - 9, 5, 18);
  ctx.restore();
}
