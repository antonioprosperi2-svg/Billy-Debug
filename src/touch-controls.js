const GAP = 18;

/**
 * Compact phone layout on top of BeeEngine's BeeTouchControls.
 * Left and right sit on the bottom-left edge. Jump sits on the bottom-right.
 * The slot immediately left of Jump is reserved for the future Wrench button.
 */
export function layoutTouchControls(touch) {
  if (!touch || !touch.buttons) return touch;

  delete touch.buttons.up;
  delete touch.buttons.down;

  touch.btnSize = 84;
  touch.margin = 20;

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

  touch.draw = function drawCompactControls(ctx) {
    if (!ctx) return;
    ctx.save();

    const labels = { left: '◄', right: '►', action: '↑' };
    const radius = this.btnSize / 2;

    for (const name in this.buttons) {
      const button = this.buttons[name];
      const active = Object.values(this.activeTouches).includes(name);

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
      ctx.fillText(labels[name] || '', button.x, button.y + 1);
    }

    ctx.restore();
  };

  touch.updatePositions();
  return touch;
}
