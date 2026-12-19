import { BeeAnimatedSprite, BeeAnimator, BeePlayer, BeeSpriteSheet, BEE_DRAW } from 'beeengine';

export const BILLY_SIZE = 104;
// The sheet has transparent padding. The hitbox follows the visible body and boots.
export const BILLY_HIT_W = 44;
export const BILLY_HIT_H = 96;

const FRAME = 256;
// Idle boots end near y=248 of 256. Shift the sprite so those boots sit on the hitbox bottom.
const BOOT_PAD = ((FRAME - 248) / FRAME) * BILLY_SIZE;

/**
 * Row 3 of the sheet is jump, fall, and landing.
 * BeeAnimator picks among those poses. The wrench row is unused in this version.
 */
export function createBilly(image, x, y, isOnGround) {
  const sheet = new BeeSpriteSheet(image, FRAME, FRAME, {
    framesPerRow: 4,
    frameCount: 16
  });

  const sprite = new BeeAnimatedSprite(sheet, {
    animation: 'idle',
    animations: {
      idle: { frames: [0, 1, 2, 3], fps: 6, loop: true },
      run: { frames: [4, 5, 6, 7], fps: 12, loop: true },
      jump: { frames: [8, 9], fps: 10, loop: true },
      fall: { frames: [10], fps: 6, loop: true },
      land: { frames: [11], fps: 10, loop: false }
    }
  });

  const billy = new BeePlayer(x, y, BILLY_HIT_W, BILLY_HIT_H);
  billy.speed = 280;
  billy.baseJumpForce = -470;
  billy.jumpForce = billy.baseJumpForce;
  billy.landingTolerance = 22;
  billy.maxFallSpeed = 640;
  billy.drawLayer = BEE_DRAW.YSORT;
  billy.sprite = sprite;
  billy.draw = function drawBilly(ctx) {
    if (!ctx || !this.sprite) return;
    if (this.vx < 0) this.sprite.flipX = true;
    if (this.vx > 0) this.sprite.flipX = false;
    const drawX = this.worldX + (this.width - BILLY_SIZE) / 2;
    const drawY = this.worldY + this.height - BILLY_SIZE + BOOT_PAD;
    this.sprite.draw(ctx, drawX, drawY, { width: BILLY_SIZE, height: BILLY_SIZE });
  };

  const moving = (actor) => Math.abs(actor.vx) > 1;
  const animator = new BeeAnimator(sprite);
  animator
    .add('idle', { clip: 'idle', initial: true })
    .add('run', { clip: 'run', priority: 1 })
    .add('fall', { clip: 'fall', priority: 2 })
    .add('land', { clip: 'land', loop: false, lock: true, priority: 3 })
    .add('jump', { clip: 'jump', priority: 5 })
    .when('*', 'jump', (actor) => !actor.onGround && actor.vy < 0)
    .when('*', 'fall', (actor) => !actor.onGround && actor.vy >= 0)
    .when(['jump', 'fall'], 'land', (actor) => actor.onGround)
    .when('land', 'run', (actor) => actor.onGround && moving(actor))
    .when('land', 'idle', (actor) => actor.onGround && !moving(actor))
    .when('idle', 'run', (actor) => actor.onGround && moving(actor))
    .when('run', 'idle', (actor) => actor.onGround && !moving(actor))
    .start();

  billy.animator = animator;
  billy.animatorContext = () => ({
    vx: billy.vx,
    vy: billy.vy,
    onGround: isOnGround(billy)
  });

  return billy;
}
