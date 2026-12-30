// The size of the picture. It is 960×540, except on a phone held upright: there the
// canvas fills the screen. It shows a narrow part of the level, with the map at the
// bottom and more sky above it.
// The query is the same as the one in style.css.
const query = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(pointer: coarse) and (orientation: portrait)')
  : null;

// The height of a map (17 tiles), and the width of it seen on a phone.
const MAP_H = 544;
const PORTRAIT_W = 400;

// `top` is the sky above a map that sits at the bottom. `mid` centres a screen
// designed MAP_H tall, such as a menu. Both are 0 outside an upright phone.
export const view = { w: 960, h: 540, top: 0, mid: 0 };

export function isPortrait() {
  return !!(query && query.matches);
}

/** Gives the canvas the size that fits the screen. Returns true when it changed. */
export function applyView(canvas) {
  let w = 960;
  let h = 540;
  const portrait = isPortrait();
  if (portrait) {
    // The stage is the screen without its safe areas.
    const stage = canvas.parentElement;
    const width = (stage && stage.clientWidth) || window.innerWidth;
    const height = (stage && stage.clientHeight) || window.innerHeight;
    w = PORTRAIT_W;
    h = Math.round((w * height) / width);
    // A screen nearly as wide as it is tall shows more of the level instead.
    if (h < MAP_H) {
      h = MAP_H;
      w = Math.round((h * width) / height);
    }
  }
  const changed = canvas.width !== w || canvas.height !== h;
  view.w = w;
  view.h = h;
  view.top = portrait ? h - MAP_H : 0;
  view.mid = Math.round(view.top / 2);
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
