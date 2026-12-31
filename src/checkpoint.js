import { t } from './i18n.js';
import { BILLY_HIT_H, BILLY_HIT_W } from './billy.js';
import { solidUnder } from './enemies.js';

const CHECKPOINT_NAME = 'checkpoint';
// Free ground wanted on each side of the terminal when the game chooses the place.
const EDGE_MARGIN = 64;
const SMALL_EDGE_MARGIN = 24;
const ENEMY_MARGIN = 48;
const LIGHT_TIME = 0.9;
const GREEN = '#3dff9a';
const DARK = '#07111a';

// In Tiled the point can be called "checkpoint", or sit in an object layer called "checkpoint".
export function isCheckpoint(object, layer) {
  return [object && object.name, layer && layer.name]
    .some((name) => String(name || '').trim().toLowerCase() === CHECKPOINT_NAME);
}

// Every checkpoint of the map that stands on ground, from left to right.
function fromMap(mapJson, solids) {
  const places = [];
  for (const layer of (mapJson && mapJson.layers) || []) {
    if (!layer || layer.type !== 'objectgroup') continue;
    for (const object of layer.objects || []) {
      if (!isCheckpoint(object, layer) || !Number.isFinite(object.x) || !Number.isFinite(object.y)) continue;
      const x = object.x + (object.width || 0) / 2;
      const ground = solidUnder(solids, x, object.y);
      // Ground this close to the top is the wall at the edge of the level.
      if (ground && ground.worldY >= BILLY_HIT_H) places.push({ x, y: ground.worldY });
    }
  }
  return places.sort((a, b) => a.x - b.x);
}

// True when an enemy can walk or fly into Billy while he stands there.
function enemyCanReach(enemies, x, y) {
  const reach = BILLY_HIT_W / 2 + ENEMY_MARGIN;
  return enemies.some((enemy) => enemy.minX < x + reach
    && enemy.maxX + enemy.width > x - reach
    && enemy.y < y
    && enemy.y + enemy.height > y - BILLY_HIT_H);
}

// The safe piece of ground closest to the middle of the level.
function nearMiddle(solids, enemies, worldWidth, margin) {
  const middle = worldWidth / 2;
  let best = null;
  let bestScore = Infinity;
  for (const ground of solids) {
    const y = ground.worldY;
    if (y < BILLY_HIT_H) continue;
    for (let x = ground.worldX + margin; x <= ground.worldX + ground.width - margin; x += 16) {
      const blocked = solids.some((solid) => solid.worldX < x + BILLY_HIT_W / 2
        && solid.worldX + solid.width > x - BILLY_HIT_W / 2
        && solid.worldY < y
        && solid.worldY + solid.height > y - BILLY_HIT_H);
      if (blocked) continue;
      // A place with enemies is used only when the whole level has no better one.
      const score = Math.abs(x - middle) + (enemyCanReach(enemies, x, y) ? worldWidth : 0);
      if (score < bestScore) {
        best = { x, y };
        bestScore = score;
      }
    }
  }
  return best;
}

/**
 * The level's checkpoints, from left to right. `x` is the middle of one and `y` is the ground.
 * A map without any gets one near its middle, or none when no ground fits.
 */
export function createCheckpoints(mapJson, solids, enemies, worldWidth) {
  let places = fromMap(mapJson, solids);
  if (places.length === 0) {
    const middle = nearMiddle(solids, enemies, worldWidth, EDGE_MARGIN)
      || nearMiddle(solids, enemies, worldWidth, SMALL_EDGE_MARGIN);
    places = middle ? [middle] : [];
  }
  return places.map((place) => ({ ...place, active: false, time: 0 }));
}

/** Lights up when Billy goes past it, also on a higher path. Returns true only in that moment. */
export function reachCheckpoint(checkpoint, billy) {
  if (!checkpoint || checkpoint.active || billy.worldX + billy.width / 2 < checkpoint.x) return false;
  checkpoint.active = true;
  checkpoint.time = 0;
  return true;
}

// The animated terminal, when its sheet is there. The boss checkpoint uses it too.
let sheet = null;
export function setCheckpointImage(image) {
  sheet = image && image.width > 0 ? image : null;
}

export function drawCheckpoint(ctx, checkpoint) {
  if (!checkpoint) return;
  const { x, y, active, time } = checkpoint;
  const flash = active ? Math.max(0, 1 - time / LIGHT_TIME) : 0;
  const glow = active ? 0.75 + 0.25 * Math.sin(time * 4) : 0;

  ctx.save();
  if (active) {
    const beam = ctx.createLinearGradient(0, y - 60, 0, y - 190);
    beam.addColorStop(0, `rgba(61, 255, 154, ${0.22 * glow + 0.4 * flash})`);
    beam.addColorStop(1, 'rgba(61, 255, 154, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(x - 11, y - 190, 22, 130);
  }

  if (sheet) {
    // Frames 0-1 are off, 2-5 are lit.
    const frame = active ? 2 + (Math.floor(time * 8) % 4) : Math.floor(time * 3) % 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, frame * 64, 0, 64, 128, x - 24, y - 96, 48, 96);
    ctx.restore();
  } else {
    // Base, post, and screen.
    ctx.fillStyle = DARK;
    ctx.strokeStyle = active ? GREEN : 'rgba(143, 191, 164, 0.7)';
    ctx.lineWidth = 2;
    for (const [left, top, width, height] of [[x - 16, y - 8, 32, 8], [x - 4, y - 30, 8, 22], [x - 21, y - 60, 42, 30]]) {
      ctx.fillRect(left, top, width, height);
      ctx.strokeRect(left, top, width, height);
    }
    if (active) {
      ctx.fillStyle = `rgba(61, 255, 154, ${0.2 + 0.15 * glow})`;
      ctx.fillRect(x - 19, y - 58, 38, 26);
    }
    ctx.fillStyle = active ? GREEN : 'rgba(143, 191, 164, 0.7)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 15px ui-monospace, Consolas, monospace';
    ctx.fillText(active ? '✓' : '</>', x, y - 44);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 45, 24 + 70 * (1 - flash), 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 18px ui-monospace, Consolas, monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = DARK;
    const textY = y - 112 - 24 * (1 - flash);
    ctx.strokeText(t('CHECKPOINT'), x, textY);
    ctx.fillText(t('CHECKPOINT'), x, textY);
  }
  ctx.restore();
}
