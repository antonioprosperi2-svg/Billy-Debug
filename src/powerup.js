const POWERUP_NAME = 'powerup';
const CORE_SIZE = 48;
const CORE_BOB = 5;
const CORE_BOB_SPEED = 2.4;

const POWER_TIME = 9;
const POWER_WARNING = 2;
const POWER_BLINK = 0.1;
const POWER_SPEED = 1.2;

// In Tiled the object can be called "powerup", or sit in an object layer called "powerup".
export function isPowerup(object, layer) {
  return [object && object.name, layer && layer.name]
    .some((name) => String(name || '').trim().toLowerCase() === POWERUP_NAME);
}

export function readPowerups(mapJson) {
  const layers = mapJson && Array.isArray(mapJson.layers) ? mapJson.layers : [];
  const powerups = [];
  for (const layer of layers) {
    if (!layer || layer.type !== 'objectgroup' || !Array.isArray(layer.objects)) continue;
    for (const object of layer.objects) {
      if (!object || !isPowerup(object, layer)) continue;
      if (!Number.isFinite(object.x) || !Number.isFinite(object.y)) continue;
      // A point has no size. Tile objects are anchored at the bottom, rectangles at the top.
      const halfHeight = (object.height || 0) / 2;
      powerups.push({
        x: object.x + (object.width || 0) / 2,
        y: object.gid ? object.y - halfHeight : object.y + halfHeight,
        phase: powerups.length * 0.9,
        collected: false
      });
    }
  }
  return powerups;
}

function touchesBilly(billy, powerup) {
  const half = CORE_SIZE / 2;
  return billy.worldX < powerup.x + half
    && billy.worldX + billy.width > powerup.x - half
    && billy.worldY < powerup.y + half
    && billy.worldY + billy.height > powerup.y - half;
}

/** Billy's power. `image` is the robot sheet, with the same grid as his normal one. */
export function createPower(billy, image) {
  const normalImage = billy.sprite.sheet.image;
  const normalSpeed = billy.speed;
  let timeLeft = 0;

  const showRobot = (robot) => {
    billy.sprite.sheet.image = robot && image ? image : normalImage;
  };

  return {
    isActive: () => timeLeft > 0,

    start() {
      timeLeft = POWER_TIME;
      billy.speed = normalSpeed * POWER_SPEED;
      showRobot(true);
    },

    stop() {
      timeLeft = 0;
      billy.speed = normalSpeed;
      showRobot(false);
    },

    update(dt) {
      if (!(timeLeft > 0) || !(dt > 0)) return;
      timeLeft -= dt;
      if (timeLeft <= 0) {
        this.stop();
        return;
      }
      // Near the end he flashes between robot and normal Billy.
      showRobot(timeLeft > POWER_WARNING || Math.floor(timeLeft / POWER_BLINK) % 2 === 0);
    }
  };
}

/** Collects the power-ups Billy touches. Returns true when he took one. */
export function collectPowerups(powerups, billy) {
  let taken = false;
  for (const powerup of powerups) {
    if (powerup.collected || !touchesBilly(billy, powerup)) continue;
    powerup.collected = true;
    taken = true;
  }
  return taken;
}

export function resetPowerups(powerups) {
  for (const powerup of powerups || []) powerup.collected = false;
}

export function drawPowerups(ctx, powerups, image, time) {
  if (!image || !(image.width > 0) || !(image.height > 0)) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (const powerup of powerups || []) {
    if (powerup.collected) continue;
    const bobY = Math.sin(time * CORE_BOB_SPEED + powerup.phase) * CORE_BOB;
    ctx.drawImage(image, powerup.x - CORE_SIZE / 2, powerup.y - CORE_SIZE / 2 + bobY, CORE_SIZE, CORE_SIZE);
  }
  ctx.restore();
}
