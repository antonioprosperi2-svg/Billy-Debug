import { BeeAnimatedSprite, BeeAnimator, BeePlayer, BeeSpriteSheet, BEE_DRAW } from 'beeengine';

export const BILLY_SIZE = 104;
// The sheet has transparent padding. The hitbox follows the visible body and boots.
export const BILLY_HIT_W = 34;
export const BILLY_HIT_H = 96;

export const BILLY_SPEED = 350;
export const BILLY_JUMP_FORCE = -760;
// The second jump is a little weaker than the first.
export const BILLY_AIR_JUMP_FORCE = -640;
export const BILLY_JUMP_BUFFER = 0.13; // seconds
export const BILLY_RISE_GRAVITY = 1350;
export const BILLY_FALL_GRAVITY = 2100;
export const BILLY_MAX_FALL_SPEED = 900;

const FRAME = 256;
// Idle boots end near y=248 of 256. Shift the sprite so those boots sit on the hitbox bottom.
const BOOT_PAD = ((FRAME - 248) / FRAME) * BILLY_SIZE;

/**
 * Row 3 of the sheet is jump, fall, and landing.
 * BeeAnimator picks among those poses. Row 4 is the wrench victory pose,
 * played once at the Level 01 goal.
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
      land: { frames: [11], fps: 10, loop: false },
      victory: { frames: [12, 13, 14, 15], fps: 8, loop: false }
    }
  });

  const billy = new BeePlayer(x, y, BILLY_HIT_W, BILLY_HIT_H);
  billy.speed = BILLY_SPEED;
  billy.baseJumpForce = BILLY_JUMP_FORCE;
  billy.jumpForce = billy.baseJumpForce;
  billy.gravity = BILLY_RISE_GRAVITY;
  billy.landingTolerance = 36;
  billy.maxFallSpeed = BILLY_MAX_FALL_SPEED;
  billy.jumpBuffer = 0;
  billy.jumpWasDown = false;
  // The level turns this on. One extra jump in the air, given back when he lands.
  billy.canDoubleJump = false;
  billy.airJumpReady = false;
  billy.onAirJump = null;
  billy.update = function updateBilly(dt, input, engine) {
    const jumpDown = !!(input && (
      input.isPressed('Space') || input.isPressed('ArrowUp') || input.isPressed('KeyW')
    ));
    const newPress = jumpDown && !this.jumpWasDown;
    let airJumped = false;
    if (this.isGrounded) {
      this.airJumpReady = this.canDoubleJump;
    } else if (newPress && this.airJumpReady) {
      this.airJumpReady = false;
      this.vy = BILLY_AIR_JUMP_FORCE;
      airJumped = true;
      if (this.onAirJump) this.onAirJump();
    }

    // Gravity changes only in the air. A grounded Billy keeps the engine jump
    // check, and BeePlayer still allows that jump only while he is grounded.
    if (!this.isGrounded) {
      this.gravity = this.vy < 0 ? BILLY_RISE_GRAVITY : BILLY_FALL_GRAVITY;
    } else if (this.vy >= 0) {
      this.vy = 0;
    }

    // BeePlayer jumps on wasPressed of these keys. The touch action button sets Space.
    const jumpPressed = !!(input && (
      input.wasPressed('Space') || input.wasPressed('ArrowUp') || input.wasPressed('KeyW')
    ));
    if (airJumped) this.jumpBuffer = 0;
    else if (newPress) this.jumpBuffer = BILLY_JUMP_BUFFER;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    const engineWillJump = this.isGrounded && jumpPressed;
    if (this.isGrounded && this.jumpBuffer > 0 && !engineWillJump) {
      this.jump();
      this.jumpBuffer = 0;
    }

    const groundedBeforeJump = this.isGrounded;
    BeePlayer.prototype.update.call(this, dt, input, engine);
    if (groundedBeforeJump && jumpPressed) this.jumpBuffer = 0;
    this.jumpWasDown = jumpDown;
  };
  billy.drawLayer = BEE_DRAW.YSORT;
  billy.sprite = sprite;
  billy.goalPose = null;
  billy.typingSprite = null;
  billy.teleportSprite = null;
  billy.draw = function drawBilly(ctx) {
    if (!ctx || this.visible === false || this.hurtBlink) return;
    const drawX = this.worldX + (this.width - BILLY_SIZE) / 2;
    const drawY = this.worldY + this.height - BILLY_SIZE + BOOT_PAD;
    if (this.goalPose === 'typing' && this.typingSprite) {
      this.typingSprite.flipX = false;
      this.typingSprite.draw(ctx, drawX, drawY, { width: BILLY_SIZE, height: BILLY_SIZE });
    } else if (this.sprite) {
      if (this.goalPose === 'victory') this.sprite.flipX = false;
      else {
        if (this.vx < 0) this.sprite.flipX = true;
        if (this.vx > 0) this.sprite.flipX = false;
      }
      this.sprite.draw(ctx, drawX, drawY, { width: BILLY_SIZE, height: BILLY_SIZE });
    }
    if (this.goalPose === 'teleport' && this.teleportSprite) {
      this.teleportSprite.flipX = false;
      this.teleportSprite.draw(ctx, drawX, drawY, { width: BILLY_SIZE, height: BILLY_SIZE });
    }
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
