// The size of the picture. It is 960×540, except on a phone held upright: there the
// canvas is narrow and tall, so the camera shows less of the level but much larger.
// The query is the same as the one in style.css.
const query = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(pointer: coarse) and (orientation: portrait)')
  : null;

// The whole map height (17 tiles), and between these widths of it.
const PORTRAIT_H = 544;
const PORTRAIT_MIN_W = 400;
const PORTRAIT_MAX_W = 720;
// The part of the screen height the game takes. The buttons go under it.
const PORTRAIT_SHARE = 0.63;

export const view = { w: 960, h: 540 };

export function isPortrait() {
  return !!(query && query.matches);
}

/** Gives the canvas the size that fits the screen. Returns true when it changed. */
export function applyView(canvas) {
  let w = 960;
  let h = 540;
  if (isPortrait()) {
    const screen = window.visualViewport || { width: window.innerWidth, height: window.innerHeight };
    const fit = (PORTRAIT_H * screen.width) / (screen.height * PORTRAIT_SHARE);
    w = Math.max(PORTRAIT_MIN_W, Math.min(PORTRAIT_MAX_W, 2 * Math.round(fit / 2)));
    h = PORTRAIT_H;
  }
  const changed = canvas.width !== w || canvas.height !== h;
  view.w = w;
  view.h = h;
  if (changed) {
    canvas.width = w;
    canvas.height = h;
  }
  return changed;
}

/** Splits a text into lines no wider than `width`, with the font already set on `ctx`. */
export function wrapText(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const attempt = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(attempt).width > width) {
      lines.push(line);
      line = word;
    } else line = attempt;
  }
  if (line) lines.push(line);
  return lines;
}
