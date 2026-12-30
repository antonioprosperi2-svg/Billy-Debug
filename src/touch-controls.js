// 120px buttons with a 16px larger hit radius need 153px between centres.
// 120 + 33 keeps the left and right touch areas from overlapping.
const GAP = 33;
const HIT_PAD = 16;
const PRESS_SCALE = 0.92;
// See-through buttons, so the level stays visible under them.
const IDLE_ALPHA = 0.5;
const PRESS_ALPHA = 0.85;

const BUTTON_IMAGES = {
  left: 'left',
  right: 'right',
  action: 'action'
};

function imageReady(image) {
  return !!(image && image.width > 0 && image.height > 0);
}

function drawFallbackButton(ctx, button, radius, active, label) {
  ctx.beginPath();
  ctx.arc(button.x, button.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = active ? 'rgba(18, 56, 44, 0.72)' : 'rgba(7, 17, 26, 0.45)';
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = active ? '#ffffff' : 'rgba(61, 255, 154, 0.75)';
  ctx.stroke();

  ctx.fillStyle = active ? '#ffffff' : '#e7fff2';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label || '', button.x, button.y + 1);
}

export function createTouchControls(game, maxTouchPoints, coarsePointer) {
  // A touchscreen laptop can have a mouse as its primary pointer.
  const hasTouch = maxTouchPoints === undefined ? coarsePointer : maxTouchPoints > 0;
  return hasTouch ? layoutTouchControls(game.enableTouchControls()) : null;
}

/**
 * Compact phone layout on top of BeeEngine's BeeTouchControls.
 * Left and right sit on the bottom-left edge. Jump sits on the bottom-right.
 * The slot immediately left of Jump is reserved for the future Wrench button.
 */
export function layoutTouchControls(touch, images) {
  if (!touch || !touch.buttons) return touch;

  delete touch.buttons.up;
  delete touch.buttons.down;

  touch.btnSize = 120;
  touch.margin = 20;
  touch.hitPad = HIT_PAD;
  // The title screen hides the buttons: they are not drawn and do not catch touches.
  touch.hidden = false;
  // On a phone held upright the page has its own buttons under the canvas.
  touch.external = false;
  touch.buttonImages = images && typeof images === 'object' ? images : {};

  touch.updatePositions = function updateCompactPositions() {
    const rect = this.canvas.getBoundingClientRect();
    const w = this.canvas.width || rect.width;
    const h = this.canvas.height || rect.height;
    const r = this.btnSize / 2;
    const y = h - this.margin - r;

    this.buttons.left.x = this.margin + r;
    this.buttons.left.y = y;

    this.buttons.right.x = this.margin + this.btnSize + GAP + r;
    this.buttons.right.y = y;

    this.buttons.action.x = w - this.margin - r;
    this.buttons.action.y = y;

    // Reserved for the future Wrench/Action button: w - margin - btnSize - gap - r.
  };

  touch.getButtonAt = function getPaddedButtonAt(x, y) {
    if (this.hidden || this.external) return null;
    const radius = this.btnSize / 2 + (this.hitPad || 0);
    const radiusSq = radius * radius;
    let best = null;
    let bestDist = Infinity;

    for (const name in this.buttons) {
      const button = this.buttons[name];
      const dx = x - button.x;
      const dy = y - button.y;
      const dist = dx * dx + dy * dy;
      if (dist <= radiusSq && dist < bestDist) {
        best = name;
        bestDist = dist;
      }
    }

    return best;
  };

  touch.draw = function drawImageControls(ctx) {
    if (!ctx || this.hidden || this.external) return;
    ctx.save();

    const labels = { left: '◄', right: '►', action: '↑' };
    const radius = this.btnSize / 2;
    const imagesForButtons = this.buttonImages || {};

    for (const name in this.buttons) {
      const button = this.buttons[name];
      const active = Object.values(this.activeTouches).includes(name);
      const image = imagesForButtons[BUTTON_IMAGES[name] || name];

      if (!imageReady(image)) {
        drawFallbackButton(ctx, button, active ? radius * PRESS_SCALE : radius, active, labels[name]);
        continue;
      }

      const size = active ? this.btnSize * PRESS_SCALE : this.btnSize;
      ctx.save();
      ctx.globalAlpha = active ? PRESS_ALPHA : IDLE_ALPHA;
      if (active) ctx.filter = 'brightness(0.72)';
      ctx.drawImage(image, button.x - size / 2, button.y - size / 2, size, size);
      ctx.restore();
    }

    ctx.restore();
  };

  touch.updatePositions();
  return touch;
}
