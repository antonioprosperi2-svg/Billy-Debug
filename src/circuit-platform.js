import { BeePlatform } from 'beeengine';

/**
 * A solid slab drawn as a dark circuit board.
 * Collision still comes from BeeCollisionSystem, not from this paint.
 */
export class CircuitPlatform extends BeePlatform {
  constructor(x, y, width, height) {
    super(x, y, width, height, '#0d221c', null);
    this.accent = (Math.round(x / 48) % 3 === 0) ? '#39d6ff' : '#3dff9a';
  }

  draw(ctx) {
    if (!ctx) return;

    const x = this.worldX;
    const y = this.worldY;
    const w = this.width;
    const h = this.height;
    const cell = 32;

    ctx.save();
    ctx.fillStyle = '#0c1c18';
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = '#143028';
    ctx.fillRect(x, y, w, Math.min(8, h));

    ctx.fillStyle = this.accent;
    ctx.fillRect(x, y, w, 2);

    ctx.strokeStyle = 'rgba(125, 255, 196, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const first = Math.ceil(x / cell) * cell;
    for (let cx = first; cx < x + w; cx += cell) {
      ctx.moveTo(cx + 0.5, y + 8);
      ctx.lineTo(cx + 0.5, y + h);
    }
    const bus = y + Math.min(16, Math.max(8, h * 0.45));
    ctx.moveTo(x, bus + 0.5);
    ctx.lineTo(x + w, bus + 0.5);
    ctx.stroke();

    ctx.fillStyle = this.accent;
    for (let cx = first + 6; cx < x + w - 4; cx += cell) {
      ctx.fillRect(cx, y + 6, 3, 3);
      if (((cx / cell) | 0) % 2 === 0 && h > 24) {
        ctx.fillRect(cx, bus - 1, Math.min(14, x + w - cx), 2);
      }
    }

    ctx.restore();
  }
}
