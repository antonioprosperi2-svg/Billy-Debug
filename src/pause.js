import { isPortrait, view } from './view.js';

const VIEW_W = 960;
const VIEW_H = 540;

const BUTTON = { x: VIEW_W - 96, y: 66, radius: 22 };
// Held upright it sits in the top-left corner of the game.
const PORTRAIT_BUTTON = { x: 30, y: 30, radius: 22 };
const pauseButton = () => (isPortrait() ? PORTRAIT_BUTTON : BUTTON);
// Half the distance to the mute button, so the two touch areas meet without overlapping.
const BUTTON_HIT = 27;

const PANEL = { x: 300, y: 104, w: 360, h: 332 };
const ROW = { x: 320, w: 320, h: 68, gap: 10 };
const PAUSE_ROWS_Y = 184;
// Held upright the picture is narrow: the panel and the rows follow its width.
const portraitPanel = () => ({ x: 12, y: 104 + view.mid, w: view.w - 24, h: 336 });
const portraitRow = () => ({ x: 28, w: view.w - 56, h: 72, gap: 12 });
const PORTRAIT_PAUSE_ROWS_Y = 184;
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
  const button = pauseButton();
  return Math.hypot(input.mouse.x - button.x, input.mouse.y - button.y) <= BUTTON_HIT;
}

/**
 * Rows with an icon and a label, for the keyboard, the mouse and touch. The first row starts at `top`,
 * or at `portraitTop` on a phone held upright.
 * Each item has an action, a label, and the name of its image. `drawIcon` can draw over that image.
 * Esc chooses `escapeAction`.
 */
export function createMenu(items, top, escapeAction, portraitTop = top) {
  const row = () => (isPortrait() ? portraitRow() : ROW);
  const rowY = (index) => (isPortrait() ? portraitTop + view.mid : top) + index * (row().h + row().gap);
  const rowAt = (x, y) => (x < row().x || x > row().x + row().w
    ? -1
    : items.findIndex((item, i) => y >= rowY(i) && y <= rowY(i) + row().h));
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
      const over = rowAt(x, y);
      // A still mouse must not take the highlight back from the keyboard.
      if (over >= 0 && (wasPressed || x !== mouseX || y !== mouseY)) selected = over;
      mouseX = x;
      mouseY = y;

      const chosen = (wasPressed && over >= 0) || anyPressed(input, ['Enter', 'NumpadEnter', 'Space']);
      return chosen ? items[selected].action : null;
    },

    draw(ctx, images) {
      ctx.save();
      ctx.lineWidth = 2;
      const portrait = isPortrait();
      const box = row();
      // The icon, its place from the left of the row, and the start of the label.
      const [size, inset, label] = portrait ? [52, 14, 80] : [48, 12, 78];
      ctx.font = `600 ${portrait ? 24 : 22}px ui-monospace, Consolas, monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.imageSmoothingEnabled = true;
      items.forEach((item, i) => {
        const y = rowY(i);
        const active = i === selected;
        ctx.fillStyle = active ? 'rgba(61, 255, 154, 0.22)' : 'rgba(61, 255, 154, 0.06)';
        ctx.fillRect(box.x, y, box.w, box.h);
        ctx.strokeStyle = active ? '#3dff9a' : 'rgba(61, 255, 154, 0.3)';
        ctx.strokeRect(box.x, y, box.w, box.h);
        const icon = images[item.image];
        const centerX = box.x + inset + size / 2;
        const centerY = y + box.h / 2;
        if (icon) ctx.drawImage(icon, centerX - size / 2, centerY - size / 2, size, size);
        if (item.drawIcon) item.drawIcon(ctx, centerX, centerY);
        ctx.fillStyle = '#e7fff2';
        ctx.fillText(item.label, box.x + label, centerY + 1);
      });
      ctx.restore();
    }
  };
}

export function createPauseMenu() {
  const menu = createMenu(PAUSE_ITEMS, PAUSE_ROWS_Y, 'resume', PORTRAIT_PAUSE_ROWS_Y);

  return {
    open: menu.open,
    read: menu.read,

    draw(ctx, images) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.fillStyle = 'rgba(7, 17, 26, 0.94)';
      const portrait = isPortrait();
      const panel = portrait ? portraitPanel() : PANEL;
      ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
      ctx.strokeRect(panel.x, panel.y, panel.w, panel.h);

      ctx.fillStyle = '#e7fff2';
      ctx.font = '700 34px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', view.w / 2, 146 + view.mid);
      ctx.restore();
      menu.draw(ctx, images);
    }
  };
}

export function drawPauseButton(ctx) {
  const button = pauseButton();
  ctx.save();
  ctx.beginPath();
  ctx.arc(button.x, button.y, button.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 17, 26, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
  ctx.stroke();
  ctx.fillStyle = '#e7fff2';
  ctx.fillRect(button.x - 8, button.y - 9, 5, 18);
  ctx.fillRect(button.x + 3, button.y - 9, 5, 18);
  ctx.restore();
}
