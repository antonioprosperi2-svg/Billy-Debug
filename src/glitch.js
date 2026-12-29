// Glitch platforms turn off and on until Billy reaches their terminal.
// In Tiled: rectangles in an object layer called "glitch", and points in an object
// layer called "terminal". The objects need no name and no property. A terminal fixes
// the platforms to its right, up to the next terminal.
import { solidUnder } from './enemies.js';

const PLATFORM_LAYER = 'glitch';
const TERMINAL_LAYER = 'terminal';
const TILE = 32;

const SOLID_TIME = 1.6;
const WARNING_TIME = 0.5;
const OFF_TIME = 1.0;
const MESSAGE_TIME = 1.6;
const FLASH_TIME = 0.9;

const GREEN = '#3dff9a';
const RED = '#ff4d5e';
const MAGENTA = '#ff3df0';
const CYAN = '#3df0ff';
const DARK = '#07111a';

// The terminal screen, big enough to read on a phone.
const SCREEN_W = 80;
const SCREEN_H = 46;
const SCREEN_LIFT = 70;

// Positions are where Tiled shows them: a layer can have its own offset.
function objectsIn(mapJson, layerName) {
  return ((mapJson && mapJson.layers) || [])
    .filter((layer) => layer && layer.type === 'objectgroup' && String(layer.name || '').trim().toLowerCase() === layerName)
    .flatMap((layer) => (layer.objects || []).map((object) => ({
      ...object,
      x: object.x + (layer.offsetx || 0),
      y: object.y + (layer.offsety || 0)
    })))
    .filter((object) => Number.isFinite(object.x) && Number.isFinite(object.y));
}

// Points, shapes, texts, tile objects, and rectangles with no size are not platforms.
function isRectangle(object) {
  return !object.point && !object.ellipse && !object.polygon && !object.polyline && !object.text && !object.gid
    && object.width > 0 && object.height > 0;
}

// The tiles the level's islands are built with: top, middle, and bottom row, each
// with its left, center, and right tile. A glitch platform is built the same way.
function groundTiles(mapJson) {
  const counts = new Map();
  for (const layer of (mapJson && mapJson.layers) || []) {
    if (!layer || layer.type !== 'tilelayer' || String(layer.name).toLowerCase() !== 'platforms') continue;
    const { data, width, height } = layer;
    if (!Array.isArray(data)) continue;
    const at = (column, row) => (column < 0 || column >= width || row < 0 || row >= height ? 0 : data[row * width + column]);
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const gid = at(column, row);
        const above = at(column, row - 1);
        const below = at(column, row + 1);
        // Strips one tile thick are not islands, except on the last row of the map.
        if (!gid || (!above && !below && row < height - 1)) continue;
        const openLeft = column > 0 && !at(column - 1, row);
        const openRight = column < width - 1 && !at(column + 1, row);
        const side = openLeft && !openRight ? 0 : openRight && !openLeft ? 2 : 1;
        const key = `${!above ? 0 : !below ? 2 : 1},${side}`;
        if (!counts.has(key)) counts.set(key, new Map());
        counts.get(key).set(gid, (counts.get(key).get(gid) || 0) + 1);
      }
    }
  }
  const most = (row, side) => [...(counts.get(`${row},${side}`) || [])].sort((a, b) => b[1] - a[1]).map(([gid]) => gid)[0];
  const fallback = most(0, 1) || most(1, 1) || 0;
  return [0, 1, 2].map((row) => {
    const middle = most(row, 1) || fallback;
    return [most(row, 0) || middle, middle, most(row, 2) || middle];
  });
}

// Rectangles are snapped to the 32 px grid.
function readPlatform(object) {
  const snap = (value) => Math.round(value / TILE) * TILE;
  return {
    x: snap(object.x),
    y: snap(object.y),
    width: Math.max(TILE, snap(object.width)),
    height: Math.max(TILE, snap(object.height)),
    solid: null
  };
}

// The last terminal left of the platform's center. Platforms before the first one have none.
function terminalFor(terminals, platform) {
  const center = platform.x + platform.width / 2;
  return terminals.filter((terminal) => terminal.x < center).pop() || null;
}

/**
 * The glitch platforms and terminals of one run. `solids` is the static ground.
 * `addSolid(x, y, width, height)` makes a solid and gives it back.
 */
export function createGlitch(mapJson, solids, addSolid) {
  const platforms = objectsIn(mapJson, PLATFORM_LAYER).filter(isRectangle).map(readPlatform);
  for (const platform of platforms) {
    platform.solid = addSolid(platform.x, platform.y, platform.width, platform.height);
  }
  // A terminal stands on the ground below its point, and never inside a glitch platform.
  const ground = [...solids, ...platforms.map((platform) => platform.solid)];
  const terminals = objectsIn(mapJson, TERMINAL_LAYER)
    .filter((object) => object.point === true)
    .map((object) => {
      const below = solidUnder(ground, object.x, object.y);
      return { x: object.x, y: below && below.worldY > 0 ? below.worldY : object.y, fixed: false, time: 0 };
    })
    .sort((a, b) => a.x - b.x);
  for (const platform of platforms) platform.terminal = terminalFor(terminals, platform);
  return {
    platforms,
    terminals,
    tiles: platforms.length > 0 ? groundTiles(mapJson) : null,
    clock: 0,
    messageTime: 0
  };
}

/** 'fixed', 'solid', 'warning' (still solid), or 'off'. */
export function platformState(glitch, platform) {
  if (platform.terminal && platform.terminal.fixed) return 'fixed';
  const time = glitch.clock % (SOLID_TIME + WARNING_TIME + OFF_TIME);
  if (time < SOLID_TIME) return 'solid';
  return time < SOLID_TIME + WARNING_TIME ? 'warning' : 'off';
}

function overlaps(billy, x, y, width, height) {
  return billy.worldX < x + width && billy.worldX + billy.width > x
    && billy.worldY < y + height && billy.worldY + billy.height > y;
}

function applySolids(glitch, billy) {
  for (const platform of glitch.platforms) {
    if (platformState(glitch, platform) === 'off') {
      platform.solid.active = false;
    } else if (!platform.solid.active) {
      // It does not come back on top of Billy, which would push him through the level.
      platform.solid.active = !billy || !overlaps(billy, platform.x, platform.y, platform.width, platform.height);
    }
  }
}

/** Advances the cycle. Returns true in the moment Billy fixes a terminal. */
export function updateGlitch(glitch, billy, dt) {
  if (!glitch || !(dt > 0)) return false;
  glitch.clock += dt;
  glitch.messageTime = Math.max(0, glitch.messageTime - dt);
  let fixedNow = false;
  for (const terminal of glitch.terminals) {
    terminal.time += dt;
    const { x, y } = terminal;
    if (terminal.fixed || !overlaps(billy, x - SCREEN_W / 2, y - SCREEN_LIFT, SCREEN_W, SCREEN_LIFT)) continue;
    terminal.fixed = true;
    terminal.time = 0;
    glitch.messageTime = MESSAGE_TIME;
    fixedNow = true;
  }
  applySolids(glitch, billy);
  return fixedNow;
}

/** After a lost life the cycle starts again from solid. Fixed terminals stay fixed. */
export function restartGlitchCycle(glitch) {
  if (!glitch) return;
  glitch.clock = 0;
  applySolids(glitch, null);
}

/** A new run: every terminal is broken again. */
export function resetGlitch(glitch) {
  if (!glitch) return;
  for (const terminal of glitch.terminals) terminal.fixed = false;
  glitch.messageTime = 0;
  restartGlitchCycle(glitch);
}

// The platform as one picture, and its silhouette in two colors for the color split.
// Returns null until the tile images are there.
function platformArt(engine, tilemap, tiles, { width, height }) {
  const sheet = () => Object.assign(document.createElement('canvas'), { width, height });
  const normal = sheet();
  const ctx = normal.getContext('2d');
  const columns = width / TILE;
  const rows = height / TILE;
  for (let row = 0; row < rows; row++) {
    const line = tiles[row === 0 ? 0 : row === rows - 1 ? 2 : 1];
    for (let column = 0; column < columns; column++) {
      const gid = line[columns === 1 ? 1 : column === 0 ? 0 : column === columns - 1 ? 2 : 1];
      const tile = tilemap.tileLookup.get(gid & 0x1fffffff);
      const image = tile && engine.assets.getImage(tile.imageName);
      if (!image) return null;
      ctx.drawImage(image, tile.sx, tile.sy, tile.width, tile.height, column * TILE, row * TILE, TILE, TILE);
    }
  }
  const tinted = (color) => {
    const copy = sheet();
    const paint = copy.getContext('2d');
    paint.drawImage(normal, 0, 0);
    paint.globalCompositeOperation = 'source-in';
    paint.fillStyle = color;
    paint.fillRect(0, 0, width, height);
    return copy;
  };
  return { normal, cyan: tinted(CYAN), magenta: tinted(MAGENTA) };
}

function drawPlatform(ctx, engine, tilemap, glitch, platform) {
  platform.art = platform.art || platformArt(engine, tilemap, glitch.tiles, platform);
  const { art, x, y, width, height } = platform;
  if (!art) return;
  const state = platformState(glitch, platform);
  if (state === 'fixed') {
    ctx.drawImage(art.normal, x, y);
    return;
  }
  // A platform still waiting for Billy to leave it looks switched off.
  const look = state !== 'off' && !platform.solid.active ? 'off' : state;
  // The pattern changes 16 times a second.
  const tick = Math.floor(glitch.clock * 16);
  const noise = (seed) => Math.sin((tick + 1) * 12.9898 + seed * 78.233 + x);

  ctx.save();
  // Color split: a cyan and a magenta copy peek out on the two sides.
  const split = look === 'warning' ? 7 : look === 'solid' ? 2 + Math.round(Math.abs(noise(1)) * 2) : 3;
  ctx.globalAlpha = look === 'off' ? 0.12 : 0.6;
  ctx.drawImage(art.cyan, x - split, y);
  ctx.drawImage(art.magenta, x + split, y);
  // Flicker: often while warning, now and then while solid.
  const dim = look === 'warning' ? tick % 2 === 0 : noise(5) > 0.85;
  ctx.globalAlpha = look === 'off' ? 0.14 : dim ? 0.55 : 1;
  ctx.drawImage(art.normal, x, y);

  if (look === 'warning') {
    // Slices of the platform jump sideways.
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const sliceY = Math.floor(Math.abs(noise(i + 7)) * (height - 5));
      ctx.drawImage(art.normal, 0, sliceY, width, 5, x + Math.round(noise(i) * 9), y + sliceY, width, 5);
    }
  } else if (look === 'off') {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255, 61, 240, 0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  }
  ctx.restore();
}

// A screen on a post, standing on the ground at `y`: red "404" until Billy touches it.
function drawTerminal(ctx, { x, y, fixed, time }) {
  const color = fixed ? GREEN : RED;
  const left = x - SCREEN_W / 2;
  const top = y - SCREEN_LIFT;
  ctx.save();
  ctx.fillStyle = DARK;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (const [boxX, boxY, width, height] of [
    [x - 18, y - 8, 36, 8],
    [x - 5, top + SCREEN_H, 10, SCREEN_LIFT - SCREEN_H - 8],
    [left, top, SCREEN_W, SCREEN_H]
  ]) {
    ctx.fillRect(boxX, boxY, width, height);
    ctx.strokeRect(boxX, boxY, width, height);
  }
  // The broken screen pulses, so it is noticed.
  ctx.fillStyle = fixed ? 'rgba(61, 255, 154, 0.22)' : `rgba(255, 77, 94, ${0.14 + 0.12 * Math.sin(time * 7)})`;
  ctx.fillRect(left + 3, top + 3, SCREEN_W - 6, SCREEN_H - 6);
  ctx.fillStyle = color;
  ctx.font = `800 ${fixed ? 20 : 28}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(fixed ? '200 OK' : '404', x, top + SCREEN_H / 2 + 1, SCREEN_W - 8);

  // A ring right after the fix.
  const flash = fixed ? Math.max(0, 1 - time / FLASH_TIME) : 0;
  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.beginPath();
    ctx.arc(x, top + SCREEN_H / 2, 30 + 70 * (1 - flash), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Platforms and terminals, in level coordinates. */
export function drawGlitch(ctx, engine, tilemap, glitch) {
  if (!glitch) return;
  for (const platform of glitch.platforms) drawPlatform(ctx, engine, tilemap, glitch, platform);
  for (const terminal of glitch.terminals) drawTerminal(ctx, terminal);
}

/** The big "BUG FIXED!", in screen coordinates. */
export function drawGlitchMessage(ctx, glitch, centerX) {
  if (!glitch || !(glitch.messageTime > 0)) return;
  // It pops in a little larger, then settles.
  const pop = Math.max(0, glitch.messageTime - (MESSAGE_TIME - 0.2)) / 0.2;
  ctx.save();
  ctx.globalAlpha = Math.min(1, glitch.messageTime * 4);
  ctx.translate(centerX, 150);
  ctx.scale(1 + pop * 0.35, 1 + pop * 0.35);
  ctx.font = '900 64px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = DARK;
  ctx.strokeText('BUG FIXED!', 0, 0);
  ctx.fillStyle = GREEN;
  ctx.fillText('BUG FIXED!', 0, 0);
  ctx.restore();
}
