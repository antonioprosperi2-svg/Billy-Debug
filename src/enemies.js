import { isCheckpoint } from './checkpoint.js';
import { isPowerup } from './powerup.js';

export const ENEMY_SIZE = 60;
export const ENEMY_FRAME = 128;
export const ENEMY_FEET = 118;
export const ENEMY_TYPES = ['spider', 'ladybug', 'drone', 'caterpillar'];

const GROUND_W = 40;
const GROUND_H = 36;
const SPIDER_SIZE = 48;
const SPIDER_W = 34;
const SPIDER_H = 30;
const DRONE_W = 40;
const DRONE_H = 30;
const DRONE_RANGE = 96;
const DRONE_SPEED = 45;
const DRONE_BOB = 6;
const DRONE_BOB_SPEED = 2;
const ANIM_FPS = 8;
const HIT_TIME = 0.4;

const GROUND_SPEED = {
  spider: 70,
  ladybug: 50,
  caterpillar: 35
};

export function solidUnder(solids, x, y) {
  let best = null;
  let bestTop = Infinity;
  const list = solids || [];
  for (let i = 0; i < list.length; i++) {
    const solid = list[i];
    if (!solid || !(solid.width > 0) || !(solid.height > 0)) continue;
    const left = solid.worldX;
    const right = left + solid.width;
    if (x < left || x > right) continue;
    const top = solid.worldY;
    const bottom = top + solid.height;
    // Tiled points can sit a few pixels into the platform they stand on.
    const under = top >= y || (y >= top && y <= bottom);
    if (!under) continue;
    if (top < bestTop) {
      best = solid;
      bestTop = top;
    }
  }
  return best;
}

function makeEnemy(fields) {
  const enemy = { ...fields };
  enemy.startX = enemy.x;
  enemy.startY = enemy.y;
  enemy.startDir = enemy.dir;
  enemy.startBaseY = enemy.baseY;
  return enemy;
}

function readPoints(mapJson, name) {
  const layers = mapJson && Array.isArray(mapJson.layers) ? mapJson.layers : [];
  const layer = layers.find((entry) => entry && entry.type === 'objectgroup' && entry.name === name);
  if (!layer || !Array.isArray(layer.objects)) return [];
  const points = [];
  for (let i = 0; i < layer.objects.length; i++) {
    const point = layer.objects[i];
    if (!point || point.point !== true || isPowerup(point) || isCheckpoint(point)) continue;
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
    points.push(point);
  }
  return points;
}

export function readEnemies(mapJson, solids) {
  const enemies = [];

  for (let row = 0; row < ENEMY_TYPES.length; row++) {
    const type = ENEMY_TYPES[row];
    const points = readPoints(mapJson, type);

    for (let i = 0; i < points.length; i++) {
      const point = points[i];

      if (type === 'drone') {
        enemies.push(makeEnemy({
          type,
          row,
          flying: true,
          x: point.x - DRONE_W / 2,
          y: point.y - DRONE_H / 2,
          width: DRONE_W,
          height: DRONE_H,
          baseY: point.y - DRONE_H / 2,
          originX: point.x,
          minX: point.x - DRONE_RANGE - DRONE_W / 2,
          maxX: point.x + DRONE_RANGE - DRONE_W / 2,
          dir: -1,
          speed: DRONE_SPEED,
          alive: true,
          hitTimer: 0,
          animTime: 0
        }));
        continue;
      }

      const solid = solidUnder(solids, point.x, point.y);
      if (!solid) continue;
      const hitW = type === 'spider' ? SPIDER_W : GROUND_W;
      const hitH = type === 'spider' ? SPIDER_H : GROUND_H;
      const minX = solid.worldX;
      const maxX = solid.worldX + solid.width - hitW;
      if (!(maxX >= minX)) continue;

      let x = point.x - hitW / 2;
      if (x < minX) x = minX;
      if (x > maxX) x = maxX;

      enemies.push(makeEnemy({
        type,
        row,
        flying: false,
        x,
        y: solid.worldY - hitH,
        width: hitW,
        height: hitH,
        baseY: solid.worldY - hitH,
        originX: point.x,
        minX,
        maxX,
        dir: -1,
        speed: GROUND_SPEED[type],
        alive: true,
        hitTimer: 0,
        animTime: 0
      }));
    }
  }

  return enemies;
}

export function resetEnemies(list) {
  const enemies = list || [];
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy) continue;
    enemy.x = enemy.startX;
    enemy.y = enemy.startY;
    enemy.baseY = enemy.startBaseY;
    enemy.dir = enemy.startDir;
    enemy.alive = true;
    enemy.hitTimer = 0;
    enemy.animTime = 0;
  }
}

export function updateEnemies(list, dt) {
  const enemies = list || [];
  const step = Number.isFinite(dt) && dt > 0 ? dt : 0;

  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy) continue;

    if (!enemy.alive) {
      if (enemy.hitTimer > 0) enemy.hitTimer = Math.max(0, enemy.hitTimer - step);
      continue;
    }

    if (step > 0) {
      enemy.x += enemy.dir * enemy.speed * step;
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.dir = 1;
      } else if (enemy.x >= enemy.maxX) {
        enemy.x = enemy.maxX;
        enemy.dir = -1;
      }
      enemy.animTime += step;
    }

    if (enemy.flying) {
      enemy.y = enemy.baseY + Math.sin(enemy.animTime * DRONE_BOB_SPEED) * DRONE_BOB;
    }
  }
}

export function drawEnemies(ctx, list, image) {
  if (!ctx || !image || !(image.width > 0) || !(image.height > 0)) return;
  const enemies = list || [];

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  // The wide sheet has 6 walking frames, then "hit" and "defeated". The old one has 3 and 1.
  const wide = Math.round(image.width / ENEMY_FRAME) >= 8;
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy) continue;
    if (!enemy.alive && !(enemy.hitTimer > 0)) continue;

    const size = enemy.type === 'spider' ? SPIDER_SIZE : ENEMY_SIZE;
    const footShift = size * (ENEMY_FEET / ENEMY_FRAME);
    let col;
    if (enemy.alive) col = Math.floor(enemy.animTime * ANIM_FPS) % (wide ? 6 : 3);
    else if (wide) col = enemy.hitTimer > HIT_TIME / 2 ? 6 : 7;
    else col = 3;
    const hitBottom = enemy.y + enemy.height;
    const drawX = enemy.x + enemy.width / 2 - size / 2;
    const drawY = hitBottom - footShift;

    if (enemy.dir > 0) {
      ctx.save();
      ctx.translate(drawX + size, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(
        image,
        col * ENEMY_FRAME,
        enemy.row * ENEMY_FRAME,
        ENEMY_FRAME,
        ENEMY_FRAME,
        0,
        0,
        size,
        size
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        image,
        col * ENEMY_FRAME,
        enemy.row * ENEMY_FRAME,
        ENEMY_FRAME,
        ENEMY_FRAME,
        drawX,
        drawY,
        size,
        size
      );
    }
  }
  ctx.restore();
}

export { HIT_TIME };
