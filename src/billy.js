import { BeeAnimatedSprite, BeeAnimator, BeePlayer, BeeSpriteSheet, BEE_DRAW } from 'beeengine';

export const BILLY_SIZE = 104;

const FRAME = 256;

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

  const billy = new BeePlayer(x, y, BILLY_SIZE, BILLY_SIZE);
  billy.speed = 280;
  billy.baseJumpForce = -470;
  billy.jumpForce = billy.baseJumpForce;
  billy.landingTolerance = 22;
  billy.maxFallSpeed = 640;
  billy.drawLayer = BEE_DRAW.YSORT;
  billy.sprite = sprite;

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
