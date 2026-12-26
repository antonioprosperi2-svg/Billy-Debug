const VIEW_W = 960;
const VIEW_H = 540;

const BUTTON = { x: VIEW_W - 96, y: 66, radius: 22 };
// Half the distance to the mute button, so the two touch areas meet without overlapping.
const BUTTON_HIT = 27;

const PANEL = { x: 300, y: 104, w: 360, h: 332 };
const ROW = { x: 320, y: 184, w: 320, h: 68, gap: 10 };
const ITEMS = [
  { action: 'resume', label: 'CONTINUE', image: 'next' },
  { action: 'restart', label: 'RESTART LEVEL', image: 'retry' },
  { action: 'home', label: 'TITLE SCREEN', image: 'home' }
];

function rowY(index) {
  return ROW.y + index * (ROW.h + ROW.gap);
}

function rowAt(x, y) {
  if (x < ROW.x || x > ROW.x + ROW.w) return -1;
  return ITEMS.findIndex((item, i) => y >= rowY(i) && y <= rowY(i) + ROW.h);
}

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

export function createPauseMenu() {
  let selected = 0;
  let mouseX = null;
  let mouseY = null;

  return {
    open(input) {
      selected = 0;
      mouseX = input.mouse.x;
      mouseY = input.mouse.y;
    },

    /** Returns 'resume', 'restart', or 'home' when an entry is chosen, otherwise null. */
    read(input) {
      if (!input) return null;
      if (input.wasPressed('Escape')) return 'resume';

      if (anyPressed(input, ['ArrowDown', 'KeyS'])) selected = (selected + 1) % ITEMS.length;
      if (anyPressed(input, ['ArrowUp', 'KeyW'])) selected = (selected + ITEMS.length - 1) % ITEMS.length;

      const { x, y, wasPressed } = input.mouse;
      const row = rowAt(x, y);
      // A still mouse must not take the highlight back from the keyboard.
      if (row >= 0 && (wasPressed || x !== mouseX || y !== mouseY)) selected = row;
      mouseX = x;
      mouseY = y;

      const chosen = (wasPressed && row >= 0) || anyPressed(input, ['Enter', 'NumpadEnter', 'Space']);
      return chosen ? ITEMS[selected].action : null;
    },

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
      ctx.fillText('PAUSED', VIEW_W / 2, 146);

      ctx.font = '600 22px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.imageSmoothingEnabled = true;
      ITEMS.forEach((item, i) => {
        const y = rowY(i);
        const active = i === selected;
        ctx.fillStyle = active ? 'rgba(61, 255, 154, 0.22)' : 'rgba(61, 255, 154, 0.06)';
        ctx.fillRect(ROW.x, y, ROW.w, ROW.h);
        ctx.strokeStyle = active ? '#3dff9a' : 'rgba(61, 255, 154, 0.3)';
        ctx.strokeRect(ROW.x, y, ROW.w, ROW.h);
        ctx.drawImage(images[item.image], ROW.x + 12, y + 10, 48, 48);
        ctx.fillStyle = '#e7fff2';
        ctx.fillText(item.label, ROW.x + 78, y + ROW.h / 2 + 1);
      });
      ctx.restore();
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
