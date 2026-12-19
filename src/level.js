import { BeePlatform } from 'beeengine';
import { BILLY_HIT_H, BILLY_HIT_W, createBilly } from './billy.js';

const VIEW_W = 960;
const VIEW_H = 540;
// The touch cluster ends at margin + 3 * btnSize (388). The sprite is wider than the hitbox,
// so the start keeps the drawn body to the right of the buttons.
const BUTTON_CLEAR_X = 420;
const WALL = 32;

/**
 * BeeEntity clears isGrounded at the end of integrate, before the animator runs.
 * The feet are compared with the slabs so idle, run, and jump still switch.
 */
export function isStandingOn(actor, platforms) {
  if (!actor || actor.vy < 0) return false;

  const feet = actor.worldY + actor.height;
  const left = actor.worldX;
  const right = left + actor.width;
  const pad = 10;

  for (let i = 0; i < platforms.length; i++) {
    const platform = platforms[i];
    if (!platform || platform.destroyed || platform.active === false) continue;

    const top = platform.worldY;
    if (feet < top - 1 || feet > top + pad) continue;

    const pLeft = platform.worldX;
    const pRight = pLeft + platform.width;
    if (right > pLeft + 6 && left < pRight - 6) return true;
  }

  return false;
}

class InvisiblePlatform extends BeePlatform {
  draw() {}
}

function addSolid(game, solids, x, y, width, height) {
  const platform = new InvisiblePlatform(x, y, width, height);
  game.addEntity(platform);
  solids.push(platform);
  game.collisions.add('solids', platform);
  return platform;
}

function overlaps(x, y, width, height, solids) {
  const right = x + width;
  const bottom = y + height;
  for (let i = 0; i < solids.length; i++) {
    const solid = solids[i];
    if (x < solid.worldX + solid.width && right > solid.worldX && y < solid.worldY + solid.height && bottom > solid.worldY) {
      return true;
    }
  }
  return false;
}

function findSpawn(solids, worldWidth, worldHeight) {
  const grounds = solids
    .filter((solid) => solid.width >= BILLY_HIT_W && solid.worldY + solid.height >= worldHeight - 1)
    .sort((a, b) => a.worldX - b.worldX);

  const ground = grounds[0];
  if (!ground) return { x: BUTTON_CLEAR_X, y: Math.max(0, worldHeight - BILLY_HIT_H - 64) };

  const y = ground.worldY - BILLY_HIT_H;
  const minX = ground.worldX;
  const maxX = Math.min(ground.worldX + ground.width, worldWidth - WALL) - BILLY_HIT_W;
  let fallback = null;

  for (let x = minX; x <= maxX; x += 1) {
    if (y < 0 || overlaps(x, y, BILLY_HIT_W, BILLY_HIT_H, solids)) continue;
    if (fallback === null) fallback = x;
    if (x >= BUTTON_CLEAR_X) return { x, y };
  }

  if (fallback !== null) return { x: fallback, y };
  return { x: Math.max(WALL, ground.worldX), y: Math.max(0, y) };
}

const PARALLAX = 0.25;

function drawBackdrop(ctx, camera, background) {
  const view = camera ? camera.getViewBounds() : { x: 0, y: 0, width: VIEW_W, height: VIEW_H };

  ctx.fillStyle = '#07111a';
  ctx.fillRect(view.x, view.y, view.width, view.height);

  if (!background || !(background.width > 0) || !(background.height > 0)) return;

  // Fill the 540px view height and keep the image's own aspect ratio.
  const drawH = VIEW_H;
  const drawW = drawH * (background.width / background.height);
  if (!(drawW > 0)) return;

  const cameraX = camera && Number.isFinite(camera.x) ? camera.x : view.x;
  let shift = (cameraX * PARALLAX) % drawW;
  if (shift < 0) shift += drawW;

  // Overlap each tile by a pixel so a fractional camera position cannot open a seam.
  let x = view.x - shift;
  const right = view.x + view.width;
  while (x < right) {
    ctx.drawImage(background, x, view.y, drawW + 1, drawH);
    x += drawW;
  }
}

function drawHud(ctx) {
  ctx.save();
  ctx.font = '600 15px ui-monospace, Consolas, monospace';
  ctx.fillStyle = '#e7fff2';
  ctx.fillText('BILLY DEBUG', 20, 28);
  ctx.font = '12px ui-monospace, Consolas, monospace';
  ctx.fillStyle = 'rgba(176, 236, 202, 0.88)';
  ctx.fillText('LEVEL 01  ·  BOOT SEQUENCE', 20, 48);

  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
  gradient.addColorStop(0.18, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(0.78, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}

export function createLevelOne(game, billyImage, tilemap, mapJson, background) {
  const mapWidth = mapJson && mapJson.width ? mapJson.width * mapJson.tilewidth : VIEW_W;
  const mapHeight = mapJson && mapJson.height ? mapJson.height * mapJson.tileheight : VIEW_H;
  const worldWidth = Math.max(VIEW_W, mapWidth);
  const worldHeight = Math.max(VIEW_H, mapHeight);

  return {
    entities: [],

    enter() {
      const solids = [];
      game.collisions.clear();
      game.collisions.createGroup('player');
      game.collisions.createGroup('solids');
      game.collisions.solid('player', 'solids');

      const colliders = tilemap && typeof tilemap.getColliders === 'function' ? tilemap.getColliders() : [];
      for (let i = 0; i < colliders.length; i++) {
        const collider = colliders[i];
        if (!collider || !(collider.width > 0) || !(collider.height > 0)) continue;
        addSolid(game, solids, collider.x, collider.y, collider.width, collider.height);
      }

      addSolid(game, solids, 0, 0, WALL, worldHeight);
      addSolid(game, solids, worldWidth - WALL, 0, WALL, worldHeight);

      const spawn = findSpawn(solids, worldWidth, worldHeight);
      const billy = createBilly(
        billyImage,
        spawn.x,
        spawn.y,
        (actor) => isStandingOn(actor, solids)
      );
      game.addEntity(billy);
      game.collisions.add('player', billy);

      game.camera = game.createCamera(VIEW_W, VIEW_H);
      game.camera.setBounds(0, 0, worldWidth, worldHeight);
      game.camera.follow(billy, 0.14);
      game.camera.x = 0;
      game.camera.y = 0;
      this.solids = solids;
      this.billy = billy;
      this.spawn = spawn;
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;
      this.tilemap = tilemap;
    },

    lateUpdate() {
      const billy = this.billy;
      const spawn = this.spawn;
      if (!billy || billy.destroyed || !spawn) return;
      if (billy.worldY <= this.worldHeight) return;
      billy.worldX = spawn.x;
      billy.worldY = spawn.y;
      billy.vx = 0;
      billy.vy = 0;
    },

    update() {
      // A resolved landing sits flush with the slab, and a flush AABB does not overlap,
      // so the next test would miss the ground. Sink one pixel first; run() lifts him back
      // and marks him grounded before the jump is read.
      const solids = this.solids || [];
      const movers = game.collisions.groups.get('player') || [];
      for (let i = 0; i < movers.length; i++) {
        const actor = movers[i];
        if (!actor || actor.destroyed || actor.vy < 0) continue;
        if (isStandingOn(actor, solids)) actor.worldY += 1;
      }
      game.collisions.run();
    },

    drawWorld(ctx) {
      if (!ctx) return;
      drawBackdrop(ctx, game.camera, background);
      if (!this.tilemap || typeof this.tilemap.render !== 'function') return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      this.tilemap.render(ctx);
      ctx.restore();
    },

    draw(ctx) {
      if (!ctx) return;
      drawHud(ctx);
    }
  };
}
