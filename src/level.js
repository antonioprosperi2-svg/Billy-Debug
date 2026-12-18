import { CircuitPlatform } from './circuit-platform.js';
import { BILLY_SIZE, createBilly } from './billy.js';

const VIEW_W = 960;
const VIEW_H = 540;

const GROUND_Y = 448;
// Clear of the touch cluster, which ends at margin + 3 * btnSize (388),
// and clear of the first platform so the opening jump is not a ceiling.
const SPAWN = { x: 410, y: GROUND_Y - BILLY_SIZE };

// Billy's hit box is the full frame. A slab whose bottom cuts through that box
// is a ceiling, so every platform sits above his head with room to jump, and
// the floors are separate islands you cross with a jump.
const LEVEL = {
  width: 3600,
  height: VIEW_H,
  groundY: GROUND_Y,
  floors: [
    { x: 0, y: GROUND_Y, width: 1000, height: 92 },
    { x: 1200, y: GROUND_Y, width: 500, height: 92 },
    { x: 1900, y: GROUND_Y, width: 600, height: 92 },
    { x: 2700, y: GROUND_Y, width: 900, height: 92 }
  ],
  walls: [
    { x: 0, y: 0, width: 28, height: GROUND_Y },
    { x: 3572, y: 0, width: 28, height: GROUND_Y }
  ],
  platforms: [
    { x: 560, y: 300, width: 110, height: 26 },
    { x: 680, y: 190, width: 190, height: 26 },
    { x: 1320, y: 290, width: 240, height: 26 },
    { x: 2050, y: 300, width: 200, height: 26 },
    { x: 2360, y: 190, width: 180, height: 26 },
    { x: 2860, y: 280, width: 250, height: 26 },
    { x: 3280, y: 170, width: 180, height: 26 }
  ],
  notes: [
    { x: 420, y: 220, text: '// sector 01 — boot sequence' },
    { x: 1280, y: 120, text: 'if (bug) fix(bug);' },
    { x: 2080, y: 110, text: 'return path.resolve();' },
    { x: 3000, y: 124, text: '// end of the first path' }
  ]
};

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

function addSolid(game, solids, spec) {
  const platform = new CircuitPlatform(spec.x, spec.y, spec.width, spec.height);
  game.addEntity(platform);
  solids.push(platform);
  game.collisions.add('solids', platform);
  return platform;
}

function drawBackdrop(ctx, camera) {
  const view = camera ? camera.getViewBounds() : { x: 0, y: 0, width: VIEW_W, height: VIEW_H };

  ctx.fillStyle = '#07111a';
  ctx.fillRect(view.x, view.y, view.width, view.height);

  const grid = 48;
  const x0 = Math.floor(view.x / grid) * grid;
  const y0 = Math.floor(view.y / grid) * grid;

  ctx.strokeStyle = 'rgba(38, 110, 78, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = x0; x <= view.x + view.width; x += grid) {
    ctx.moveTo(x + 0.5, view.y);
    ctx.lineTo(x + 0.5, view.y + view.height);
  }
  for (let y = y0; y <= view.y + view.height; y += grid) {
    ctx.moveTo(view.x, y + 0.5);
    ctx.lineTo(view.x + view.width, y + 0.5);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(57, 214, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const y of [96, 240, 400]) {
    ctx.moveTo(view.x, y + 0.5);
    ctx.lineTo(view.x + view.width, y + 0.5);
  }
  ctx.stroke();

  ctx.font = '14px ui-monospace, Consolas, monospace';
  ctx.fillStyle = 'rgba(150, 230, 186, 0.33)';
  for (let i = 0; i < LEVEL.notes.length; i++) {
    const note = LEVEL.notes[i];
    ctx.fillText(note.text, note.x, note.y);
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

export function createLevelOne(game, billyImage) {
  return {
    entities: [],

    enter() {
      const solids = [];
      game.collisions.clear();
      game.collisions.createGroup('player');
      game.collisions.createGroup('solids');
      game.collisions.solid('player', 'solids');

      for (let i = 0; i < LEVEL.floors.length; i++) addSolid(game, solids, LEVEL.floors[i]);
      for (let i = 0; i < LEVEL.walls.length; i++) addSolid(game, solids, LEVEL.walls[i]);
      for (let i = 0; i < LEVEL.platforms.length; i++) addSolid(game, solids, LEVEL.platforms[i]);

      const billy = createBilly(
        billyImage,
        SPAWN.x,
        SPAWN.y,
        (actor) => isStandingOn(actor, solids)
      );
      game.addEntity(billy);
      game.collisions.add('player', billy);

      game.camera = game.createCamera(VIEW_W, VIEW_H);
      game.camera.setBounds(0, 0, LEVEL.width, LEVEL.height);
      game.camera.follow(billy, 0.14);
      game.camera.x = 0;
      game.camera.y = 0;
      this.solids = solids;
      this.billy = billy;
    },

    lateUpdate() {
      const billy = this.billy;
      if (!billy || billy.destroyed) return;
      if (billy.worldY <= LEVEL.height) return;
      billy.worldX = SPAWN.x;
      billy.worldY = SPAWN.y;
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
      ctx.imageSmoothingEnabled = true;
      drawBackdrop(ctx, game.camera);
    },

    draw(ctx) {
      if (!ctx) return;
      drawHud(ctx);
    }
  };
}
