// Glitch platforms turn off and on until Billy reaches their terminal.
// In Tiled: rectangles in an object layer called "glitch", and points in an object
// layer called "terminal". The objects need no name and no property. A rectangle over
// ground tiles turns those tiles into a glitch platform; over empty space it adds one.
// A terminal fixes only the glitch platform nearest to it.
import { t } from './i18n.js';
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
function readRect(object) {
  const snap = (value) => Math.round(value / TILE);
  return {
    column: snap(object.x),
    row: snap(object.y),
    columns: Math.max(1, snap(object.width)),
    rows: Math.max(1, snap(object.height))
  };
}

const tileLayers = (mapJson) => ((mapJson && mapJson.layers) || [])
  .filter((layer) => layer && layer.type === 'tilelayer' && Array.isArray(layer.data));

const gidAt = (layer, column, row) => (column < 0 || column >= layer.width || row < 0 || row >= layer.height
  ? 0 : layer.data[row * layer.width + column]);

const keyOf = ({ column, row }) => `${column},${row}`;

// The ground tiles under the rectangle, with the decorations drawn on them.
function groundCells(mapJson, { column, row, columns, rows }) {
  const layers = tileLayers(mapJson);
  const ground = layers.filter((layer) => String(layer.name).toLowerCase() === 'platforms');
  const cells = [];
  for (let y = row; y < row + rows; y++) {
    for (let x = column; x < column + columns; x++) {
      if (!ground.some((layer) => gidAt(layer, x, y))) continue;
      cells.push({ column: x, row: y, gids: layers.map((layer) => gidAt(layer, x, y)).filter(Boolean) });
    }
  }
  return cells;
}

// A new platform over empty space, built like the islands of the level.
function newCells({ column, row, columns, rows }, tiles) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    const line = tiles[y === 0 ? 0 : y === rows - 1 ? 2 : 1];
    for (let x = 0; x < columns; x++) {
      const gid = line[columns === 1 ? 1 : x === 0 ? 0 : x === columns - 1 ? 2 : 1];
      cells.push({ column: column + x, row: row + y, gids: [gid] });
    }
  }
  return cells;
}

// Joins cells into as few rectangles as it can: runs in a row, then equal runs below them.
function rectanglesOf(cells) {
  const rectangles = [];
  const sorted = [...cells].sort((a, b) => a.row - b.row || a.column - b.column);
  const runs = [];
  for (const { column, row } of sorted) {
    const run = runs[runs.length - 1];
    if (run && run.row === row && run.column + run.columns === column) run.columns++;
    else runs.push({ column, row, columns: 1 });
  }
  for (const run of runs) {
    const above = rectangles.find((r) => r.column === run.column && r.columns === run.columns && r.row + r.rows === run.row);
    if (above) above.rows++;
    else rectangles.push({ ...run, rows: 1 });
  }
  return rectangles;
}

const solidFor = ({ column, row, columns, rows }, addSolid) => addSolid(column * TILE, row * TILE, columns * TILE, rows * TILE);

// Takes the glitch cells out of the ground, so that their collision can be switched off.
function cutGround(ground, holes, addSolid) {
  for (const solid of ground) {
    const kept = [];
    let cut = false;
    for (let row = solid.worldY / TILE; row < (solid.worldY + solid.height) / TILE; row++) {
      for (let column = solid.worldX / TILE; column < (solid.worldX + solid.width) / TILE; column++) {
        if (holes.has(keyOf({ column, row }))) cut = true;
        else kept.push({ column, row });
      }
    }
    if (!cut) continue;
    solid.active = false;
    for (const rectangle of rectanglesOf(kept)) solidFor(rectangle, addSolid);
  }
}

// From a point to the closest edge of the platform.
function distanceTo({ x, y }, platform) {
  const dx = Math.max(platform.x - x, 0, x - platform.x - platform.width);
  const dy = Math.max(platform.y - y, 0, y - platform.y - platform.height);
  return Math.hypot(dx, dy);
}

/**
 * The glitch platforms and terminals of one run. `ground` is the solids of the ground tiles.
 * `addSolid(x, y, width, height)` makes a solid and gives it back.
 */
export function createGlitch(mapJson, ground, addSolid) {
  const tiles = groundTiles(mapJson);
  const taken = new Set();
  const platforms = [];
  for (const object of objectsIn(mapJson, PLATFORM_LAYER).filter(isRectangle)) {
    const rectangle = readRect(object);
    const found = groundCells(mapJson, rectangle);
    const cells = (found.length > 0 ? found : newCells(rectangle, tiles)).filter((cell) => !taken.has(keyOf(cell)));
    if (cells.length === 0) continue;
    for (const cell of cells) taken.add(keyOf(cell));
    const left = Math.min(...cells.map((cell) => cell.column)) * TILE;
    const top = Math.min(...cells.map((cell) => cell.row)) * TILE;
    platforms.push({
      x: left,
      y: top,
      width: (Math.max(...cells.map((cell) => cell.column)) + 1) * TILE - left,
      height: (Math.max(...cells.map((cell) => cell.row)) + 1) * TILE - top,
      cells,
      onGround: found.length > 0,
      fixed: false,
      solids: []
    });
  }

  cutGround(ground, taken, addSolid);
  for (const platform of platforms) {
    platform.solids = rectanglesOf(platform.cells).map((rectangle) => solidFor(rectangle, addSolid));
  }

  // A terminal stands on the ground below its point, and never inside a glitch platform.
  const floor = [...ground, ...platforms.filter((platform) => !platform.onGround).flatMap((platform) => platform.solids)];
  const terminals = objectsIn(mapJson, TERMINAL_LAYER)
    .filter((object) => object.point === true)
    .map((object) => {
      const below = solidUnder(floor, object.x, object.y);
      const terminal = { x: object.x, y: below && below.worldY > 0 ? below.worldY : object.y, fixed: false, time: 0 };
      terminal.platform = [...platforms].sort((a, b) => distanceTo(terminal, a) - distanceTo(terminal, b))[0] || null;
      return terminal;
    });
  return { platforms, terminals, clock: 0, messageTime: 0 };
}

/** 'fixed', 'solid', 'warning' (still solid), or 'off'. */
export function platformState(glitch, platform) {
  if (platform.fixed) return 'fixed';
  const time = glitch.clock % (SOLID_TIME + WARNING_TIME + OFF_TIME);
  if (time < SOLID_TIME) return 'solid';
  return time < SOLID_TIME + WARNING_TIME ? 'warning' : 'off';
}

function overlaps(billy, x, y, width, height) {
  return billy.worldX < x + width && billy.worldX + billy.width > x
    && billy.worldY < y + height && billy.worldY + billy.height > y;
}

const isOn = (platform) => platform.solids.every((solid) => solid.active);

function applySolids(glitch, billy) {
  for (const platform of glitch.platforms) {
    const off = platformState(glitch, platform) === 'off';
    if (!off && isOn(platform)) continue;
    // It does not come back on top of Billy, which would push him through the level.
    const inside = !off && billy && platform.solids.some((s) => overlaps(billy, s.worldX, s.worldY, s.width, s.height));
    for (const solid of platform.solids) solid.active = !off && !inside;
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
    if (terminal.platform) terminal.platform.fixed = true;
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
  for (const platform of glitch.platforms) platform.fixed = false;
  glitch.messageTime = 0;
  restartGlitchCycle(glitch);
}

/** The tile layers as the engine draws them, without the tiles that glitch. */
export function hideGlitchTiles(mapJson, glitch) {
  const cells = glitch.platforms.flatMap((platform) => platform.cells);
  return tileLayers(mapJson).map((layer) => {
    const data = [...layer.data];
    for (const { column, row } of cells) {
      if (column >= 0 && column < layer.width && row >= 0 && row < layer.height) data[row * layer.width + column] = 0;
    }
    return { ...layer, data };
  });
}

// The platform as one picture, and its silhouette in three colors for the flash and the
// color split. Returns null until the tile images are there.
function platformArt(engine, tilemap, { x, y, width, height, cells }) {
  const sheet = () => Object.assign(document.createElement('canvas'), { width, height });
  const normal = sheet();
  const ctx = normal.getContext('2d');
  for (const { column, row, gids } of cells) {
    for (const gid of gids) {
      const tile = tilemap.tileLookup.get(gid & 0x1fffffff);
      const image = tile && engine.assets.getImage(tile.imageName);
      if (!image) return null;
      ctx.drawImage(image, tile.sx, tile.sy, tile.width, tile.height, column * TILE - x, row * TILE - y, TILE, TILE);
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
  return { normal, cyan: tinted(CYAN), magenta: tinted(MAGENTA), white: tinted('#ffffff') };
}

function drawPlatform(ctx, engine, tilemap, glitch, platform) {
  platform.art = platform.art || platformArt(engine, tilemap, platform);
  const { art, x, y, width, height } = platform;
  if (!art) return;
  const state = platformState(glitch, platform);
  if (state === 'fixed') {
    ctx.drawImage(art.normal, x, y);
    return;
  }
  // A platform still waiting for Billy to leave it looks switched off.
  const look = state !== 'off' && !isOn(platform) ? 'off' : state;
  // 12 steps a second: slow enough to be seen on a small screen.
  const tick = Math.floor(glitch.clock * 12);
  const noise = (seed) => Math.sin((tick + 1) * 12.9898 + seed * 78.233 + x);

  ctx.save();
  // Color split: a cyan and a magenta copy stick out on the two sides.
  const split = look === 'warning' ? 12 : look === 'off' ? 6 : 5 + Math.round(noise(1) * 2);
  ctx.globalAlpha = look === 'off' ? 0.25 : 0.85;
  ctx.drawImage(art.cyan, x - split, y - (look === 'warning' ? 2 : 0));
  ctx.drawImage(art.magenta, x + split, y + (look === 'warning' ? 2 : 0));
  ctx.globalAlpha = look === 'off' ? 0.14 : 1;
  ctx.drawImage(art.normal, x, y);

  if (look === 'off') {
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = MAGENTA;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
    ctx.restore();
    return;
  }

  // A white flash: every other step while warning, twice a second while solid.
  const flash = look === 'warning' ? (tick % 2 === 0 ? 0.85 : 0) : (tick % 6 === 0 ? 0.6 : 0);
  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.drawImage(art.white, x, y);
  }
  // Slices of the platform jump sideways.
  ctx.globalAlpha = 1;
  const slices = look === 'warning' ? 4 : 1;
  const thick = 6;
  for (let i = 0; i < slices; i++) {
    const sliceY = Math.floor(Math.abs(noise(i + 7)) * (height - thick));
    const shift = Math.round(noise(i) * (look === 'warning' ? 16 : 8));
    ctx.drawImage(i % 2 ? art.cyan : art.normal, 0, sliceY, width, thick, x + shift, y + sliceY, width, thick);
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
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (const platform of glitch.platforms) drawPlatform(ctx, engine, tilemap, glitch, platform);
  ctx.restore();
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
  ctx.strokeText(t('BUG FIXED!'), 0, 0);
  ctx.fillStyle = GREEN;
  ctx.fillText(t('BUG FIXED!'), 0, 0);
  ctx.restore();
}
