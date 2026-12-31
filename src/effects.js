// One-shot effects: dust when Billy jumps or lands, sparks when someone is hit.
const FPS = 15;
const FRAMES = 5;
// Cell size in the sheet, size on screen, and how much of it sits above the point.
const KINDS = {
  jump: { cellW: 64, cellH: 32, width: 48, height: 24, above: 24 },
  hit: { cellW: 64, cellH: 64, width: 48, height: 48, above: 24 }
};

export function createEffects() {
  let list = [];
  return {
    add(kind, x, y) {
      list.push({ kind, x, y, t: 0 });
    },
    update(dt) {
      if (!(dt > 0)) return;
      for (const effect of list) effect.t += dt;
      list = list.filter((effect) => Math.floor(effect.t * FPS) < FRAMES);
    },
    /** `images` has one sheet per kind. A missing sheet draws nothing. */
    draw(ctx, images) {
      if (list.length === 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const effect of list) {
        const image = images && images[effect.kind];
        if (!image || !(image.width > 0)) continue;
        const { cellW, cellH, width, height, above } = KINDS[effect.kind];
        const frame = Math.floor(effect.t * FPS);
        ctx.drawImage(image, frame * cellW, 0, cellW, cellH,
          Math.round(effect.x - width / 2), Math.round(effect.y - above), width, height);
      }
      ctx.restore();
    }
  };
}
