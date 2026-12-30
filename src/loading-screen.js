// The first script of the page. It imports only the few lines of view.js, so the title screen shows while the engine
// and the game files are still downloading. title.js then draws the same screen until PLAY.
import { applyView, isPortrait, view } from './view.js';

const VIEW_W = 960;
const VIEW_H = 540;
const FONT = 'ui-monospace, Consolas, monospace';
const LOGO = { x: 226, y: 26, w: 508, h: 258 };
const BAR = { x: 320, y: 341, w: 320, h: 18 };
const CREDIT_Y = 517;
// The code downloads before the images and sounds, and moves the first part of the bar.
// The number of files is approximate: a different one only changes how fast that part fills.
const CODE_SHARE = 0.15;
const CODE_FILES = 67;
const FILL_SPEED = 10;

function ready(image) {
  return !!(image && image.width > 0 && image.height > 0);
}

function loadImage(file) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      console.warn(`The image ${file} could not be loaded.`);
      resolve(null);
    };
    image.src = new URL(`../assets/${file}`, import.meta.url).href;
  });
}

/** Counts the files that have ended, loaded or failed. `shown` follows the real value smoothly. */
export const progress = {
  shown: 0,
  finished: false,
  code: 0,
  started: 0,
  ended: 0,

  /** Counts a file. Gives back the same promise. */
  track(promise) {
    this.started += 1;
    const end = () => { this.ended += 1; };
    promise.then(end, end);
    return promise;
  },

  finish() {
    this.finished = true;
    this.shown = 1;
  },

  update(dt) {
    if (this.finished) return;
    const code = Math.min(1, this.code / CODE_FILES);
    const files = this.started > 0 ? this.ended / this.started : 0;
    // Once the game files start, all the code is here.
    const value = this.started > 0 ? CODE_SHARE + (1 - CODE_SHARE) * files : CODE_SHARE * code;
    // A map can add its own images to the count. The bar never goes back.
    if (value > this.shown) this.shown += (value - this.shown) * Math.min(1, dt * FILL_SPEED);
  }
};

/** Dark backdrop and logo. Until the logo is here, its place shows the name of the game. */
export function drawTitleBackdrop(ctx, images) {
  ctx.fillStyle = '#07111a';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.imageSmoothingEnabled = true;
  // Held upright only the middle of the picture fits, and the logo takes the width.
  const wide = Math.max(view.w, (view.h * VIEW_W) / VIEW_H);
  if (ready(images.background)) ctx.drawImage(images.background, (view.w - wide) / 2, 0, wide, view.h);
  const logo = isPortrait() ? { x: 10, y: 30 + view.mid, w: view.w - 20, h: ((view.w - 20) * LOGO.h) / LOGO.w } : LOGO;
  if (ready(images.logo)) {
    ctx.drawImage(images.logo, logo.x, logo.y, logo.w, logo.h);
    return;
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${isPortrait() ? 44 : 64}px ${FONT}`;
  ctx.fillStyle = '#3dff9a';
  ctx.fillText('BILLY DEBUG', view.w / 2, logo.y + logo.h / 2);
  ctx.restore();
}

export function drawLoadingBar(ctx, value, alpha = 1) {
  const { w, h } = BAR;
  const x = isPortrait() ? (view.w - w) / 2 : BAR.x;
  const y = isPortrait() ? 281 + view.mid : BAR.y;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(7, 17, 26, 0.85)';
  ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
  ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);

  const fill = ctx.createLinearGradient(x, 0, x + w, 0);
  fill.addColorStop(0, '#1fae6a');
  fill.addColorStop(0.6, '#3dff9a');
  fill.addColorStop(1, '#ffcf4a');
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * value, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(x, y, w * value, 4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 18px ${FONT}`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(7, 17, 26, 0.85)';
  ctx.fillStyle = '#e7fff2';
  const label = `LOADING... ${Math.floor(value * 100 + 0.001)}%`;
  ctx.strokeText(label, view.w / 2, y + h + 28);
  ctx.fillText(label, view.w / 2, y + h + 28);
  ctx.restore();
}

export function drawCredit(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 15px ${FONT}`;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(7, 17, 26, 0.7)';
  ctx.fillStyle = 'rgba(190, 235, 212, 0.8)';
  ctx.strokeText('Powered by BeeEngine', view.w / 2, CREDIT_Y + view.mid);
  ctx.fillText('Powered by BeeEngine', view.w / 2, CREDIT_Y + view.mid);
  ctx.restore();
}

function countCode() {
  try {
    new PerformanceObserver((list) => {
      progress.code += list.getEntries().filter((entry) => /\.js(\?|$)/.test(entry.name)).length;
    }).observe({ type: 'resource', buffered: true });
  } catch (error) {
    // Without this count the bar starts moving with the first image.
  }
}

/** The title pictures that load first. Each field is filled when its file arrives. */
export const titleImages = { background: null, logo: null };

export const titleImagesLoaded = [
  loadImage('title-bg.webp').then((image) => { titleImages.background = image; }),
  loadImage('title-logo.png').then((image) => { titleImages.logo = image; })
];

let waitingForEngine = true;

/** The engine draws from now on. */
export function handOver() {
  waitingForEngine = false;
}

function showUntilEngine() {
  const canvas = document.getElementById('game');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  countCode();
  let last = performance.now();
  const frame = (now) => {
    if (!waitingForEngine) return;
    progress.update(Math.max(0, now - last) / 1000);
    last = now;
    applyView(canvas);
    drawTitleBackdrop(ctx, titleImages);
    drawLoadingBar(ctx, progress.shown);
    drawCredit(ctx);
    requestAnimationFrame(frame);
  };
  frame(last);
}

showUntilEngine();

// Without the code there is no game: say it instead of leaving the bar still.
const gameScript = document.querySelector('script[src="src/main.js"]');
if (gameScript) {
  gameScript.addEventListener('error', () => {
    const status = document.getElementById('status');
    if (!status) return;
    status.textContent = 'Billy could not load. Check the connection, then reload the page.';
    status.hidden = false;
  });
}
