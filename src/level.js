import { BeeAnimatedSprite, BeePlatform, BeeSpriteSheet } from 'beeengine';
import { BeeDialogue } from 'beeengine/plugins';
import { bossDefeated, bossFighting, bossRespawnPoint, createBoss, drawBoss, drawBossBriefing, drawBossHud, resetBoss, restartFight, updateBoss } from './boss.js';
import { BILLY_HIT_H, BILLY_HIT_W, BILLY_JUMP_FORCE, BILLY_SIZE, createBilly } from './billy.js';
import { createCheckpoint, drawCheckpoint, isCheckpoint, reachCheckpoint } from './checkpoint.js';
import { HIT_TIME, drawEnemies, readEnemies, resetEnemies, updateEnemies } from './enemies.js';
import { BUG_TOTAL, LEVELS } from './levels.js';
import { isBitCollected, recordBit, recordCleared, totalScore } from './progress.js';
import {
  createGlitch,
  drawGlitch,
  drawGlitchMessage,
  hideGlitchTiles,
  resetGlitch,
  restartGlitchCycle,
  updateGlitch
} from './glitch.js';
import { collectPowerups, createPower, drawPowerups, isPowerup, readPowerups, resetPowerups } from './powerup.js';
import { createMenu, createPauseMenu, drawPauseButton, pausePressed } from './pause.js';
import { isPortrait, view } from './view.js';

const VIEW_W = 960;
const VIEW_H = 540;
// The left/right cluster ends around x = 206. The sprite is wider than the hitbox,
// so the start keeps the drawn body to the right of the buttons.
const BUTTON_CLEAR_X = 240;
const WALL = 32;
const SPRITE_SIDE_INSET = Math.ceil((BILLY_SIZE - BILLY_HIT_W) / 2);
const REWARD_SIZE = 40;
const REWARD_BOB = 4;
const REWARD_BOB_SPEED = 2.4;
const WRENCH_FRAME = 32;
const WRENCH_SIZE = 32;
const WRENCH_BOB = 4;
const WRENCH_BOB_SPEED = 2.4;
const TYPING_TIME = 1.5;
const GOAL_FRAME = 256;
const START_LIVES = 3;
const LIVES_PANEL_X = 12;
const LIVES_PANEL_Y = 8;
const LIVES_BILLY_X = 8;
const LIVES_BILLY_Y = 24;
const LIVES_BILLY_W = 48;
const LIVES_BILLY_H = 68;
const LIVES_BUG_W = 32;
const LIVES_BUG_H = 32;
const LIVES_BUG_X = [74, 114, 154];
const LIVES_BUG_Y = 26;
const LIVES_FPS = 6;
const HURT_BLINK = 0.1;
// Pause between losing a life and the respawn. Billy hops and drops back meanwhile.
const DEATH_TIME = 0.5;
const DEATH_HOP = -500;
const DEATH_GRAVITY = 2100;
const DEATH_FLASH = 0.4;
// Touch buttons are 120px with a 20px margin, so the dialogue box stays above that strip.
const DIALOGUE_BOTTOM = VIEW_H - 120 - 20 - 12;
// How fast the camera closes on the boss arena.
const ARENA_CAMERA_SPEED = 700;
// The press that was already on its way must not close the boss explanation.
const BRIEFING_INPUT_DELAY_MS = 500;
const GAME_OVER_OVERLAY = 'rgba(0, 0, 0, 0.6)';
const GAME_OVER_TITLE = '#e7fff2';
const GAME_OVER_BUTTON_FILL = 'rgba(7, 17, 26, 0.82)';
const GAME_OVER_BUTTON_STROKE = 'rgba(61, 255, 154, 0.75)';
const GAME_OVER_ICON = '#e7fff2';
const GAME_OVER_BUTTON_R = 36;
const GAME_OVER_BUTTON_Y = 318;
const GAME_OVER_BUTTON_GAP = 56;
const GAME_OVER_ROWS_Y = 272;
const GAME_OVER_PORTRAIT_ROWS_Y = 250;
// Held upright, the camera looks this far ahead of Billy, the way he is going.
const LOOK_AHEAD = 110;
const LOOK_AHEAD_SPEED = 260;
const GAME_OVER_ITEMS = [
  { action: 'retry', label: 'RETRY', image: 'retry' },
  { action: 'map', label: 'LEVEL MAP', image: 'round', drawIcon: drawMapIcon }
];
// Someone still tapping jump when the last life goes must not choose Retry by accident.
const GAME_OVER_INPUT_DELAY = 0.5;
const MUTE_KEY = 'billy-debug-muted';
const MUTE_BUTTON_R = 22;
const MUTE_BUTTON_X = VIEW_W - 42;
const MUTE_BUTTON_Y = 66;
function introTree(lines) {
  const nodes = {};
  for (let i = 0; i < lines.length; i++) {
    const id = `line${i}`;
    nodes[id] = { id, speaker: 'Billy', text: lines[i] };
    if (i + 1 < lines.length) nodes[id].next = `line${i + 1}`;
  }
  return { start: 'line0', nodes };
}

export function jumpKeyDown(input) {
  return !!(input && (
    input.isPressed('Space') || input.isPressed('ArrowUp') || input.isPressed('KeyW')
  ));
}

// Upright the view is taller than the map: the camera goes above it, into the sky.
function lowestCameraY(worldHeight) {
  return isPortrait() ? worldHeight - view.h : Math.max(0, worldHeight - view.h);
}

// Level 01 is only a few pixels taller than the view. Follow would lift the
// camera on the lower ground, then drop it again when Billy jumps.
function lockLevelCameraY(camera, worldHeight) {
  if (!camera) return 0;
  const lockY = lowestCameraY(worldHeight);
  // The left edge moves only in a boss fight.
  const { x, width } = camera.bounds && Number.isFinite(camera.bounds.width)
    ? camera.bounds
    : { x: 0, width: view.w };
  camera.setBounds(x, lockY, width, view.h);
  camera.y = lockY;
  return lockY;
}

// Keeps the camera from going left of minX. It never jumps: it closes in from where it is.
function setCameraLeft(scene, minX) {
  const { camera } = scene;
  if (!camera) return;
  camera.setBounds(minX, lowestCameraY(scene.worldHeight), scene.worldWidth - minX, view.h);
}

// Sideways and on a PC the camera follows Billy. Upright it follows a point ahead of him.
function followBilly(scene) {
  const { camera, billy } = scene;
  if (!camera || typeof camera.follow !== 'function') return;
  camera.follow(isPortrait() ? scene.aim : billy, 0.14);
}

// `snap` jumps there at once: the camera of the engine does not move while the game is still.
function updateAim(scene, dt, snap) {
  const { billy, aim, camera } = scene;
  if (!billy || !aim) return;
  if (Math.abs(billy.vx) > 1) scene.facing = Math.sign(billy.vx);
  const goal = scene.facing * LOOK_AHEAD;
  const step = LOOK_AHEAD_SPEED * dt;
  scene.lead = snap ? goal : scene.lead + Math.max(-step, Math.min(step, goal - scene.lead));
  aim.worldX = billy.worldX + scene.lead;
  aim.worldY = billy.worldY;
  aim.width = billy.width;
  aim.height = billy.height;
  if (snap && camera && isPortrait()) camera.x = aim.worldX + aim.width / 2 - view.w / 2;
}

function updateArenaCamera(scene, dt) {
  const { boss, camera } = scene;
  if (!boss || !camera || boss.state === 'waiting') return;
  const left = camera.bounds ? camera.bounds.x : 0;
  const from = Math.max(left, Math.min(camera.x, boss.arena.x));
  setCameraLeft(scene, Math.min(boss.arena.x, from + ARENA_CAMERA_SPEED * dt));
}

// The game stands still while the fight is explained. The touch buttons stay, for Jump.
function openBriefing(scene, game) {
  scene.briefing = true;
  scene.briefingAt = performance.now();
  game.setTimeScale(0);
  const { arena } = scene.boss;
  // The camera cannot move while the game is still, so it goes to the arena at once.
  setCameraLeft(scene, arena.x);
  if (scene.camera) scene.camera.x = arena.x;
  updateAim(scene, 0, true);
  lockLevelCameraY(scene.camera, scene.worldHeight);
  scene.billy.vx = 0;
  scene.billy.hurtBlink = false;
}

function silentInput() {
  return {
    isPressed() { return false; },
    wasPressed() { return false; }
  };
}

function patrolNearSpawn(enemy, spawnX) {
  if (!enemy || enemy.flying) return false;
  const left = enemy.minX;
  const right = enemy.maxX + enemy.width;
  const nearest = spawnX < left ? left : spawnX > right ? right : spawnX;
  return Math.abs(nearest - spawnX) < 200;
}

function overlapsEnemy(billy, enemy) {
  return billy.worldX < enemy.x + enemy.width
    && billy.worldX + billy.width > enemy.x
    && billy.worldY < enemy.y + enemy.height
    && billy.worldY + billy.height > enemy.y;
}

// Billy starts again from the checkpoint when he has reached it. Collected bits stay collected.
function respawn(scene) {
  const billy = scene.billy;
  const { checkpoint, boss } = scene;
  const inArena = bossFighting(boss);
  let spawn = checkpoint && checkpoint.active
    ? { x: checkpoint.x - BILLY_HIT_W / 2, y: checkpoint.y - BILLY_HIT_H }
    : scene.spawn;
  if (inArena) spawn = bossRespawnPoint(boss);
  if (!billy || !spawn) return;
  billy.worldX = spawn.x;
  billy.worldY = spawn.y;
  billy.vx = 0;
  billy.vy = 0;
  billy.jumpBuffer = 0;
  billy.jumpWasDown = false;
  resetPowerups(scene.powerups);
  if (scene.power) scene.power.stop();
  resetEnemies(scene.enemies);
  restartGlitchCycle(scene.glitch);
  scene.safeTimer = 1.0;
  scene.billyPrevBottom = spawn.y + billy.height;
  scene.billyPrevX = spawn.x;
  scene.billyPrevY = spawn.y;
  scene.billyPrevVy = 0;
  scene.gameOver = false;
  scene.gameOverHold = true;
  if (scene.billy) scene.billy.hurtBlink = false;
  followBilly(scene);
  scene.facing = 1;
  if (inArena) {
    restartFight(boss);
    setCameraLeft(scene, boss.arena.x);
    if (scene.camera) scene.camera.x = boss.arena.x;
  }
  updateAim(scene, 0, true);
  lockLevelCameraY(scene.camera, scene.worldHeight);
}

function triggerGameOver(scene, game, gameOverSound) {
  if (!scene || scene.gameOver) return;
  scene.gameOver = true;
  scene.gameOverTime = 0;
  if (game.touchControls) game.touchControls.hidden = true;
  if (scene.power) scene.power.stop();
  const billy = scene.billy;
  if (billy) {
    billy.vx = 0;
    billy.vy = 0;
    billy.jumpBuffer = 0;
    billy.hurtBlink = false;
  }
  if (scene.camera && typeof scene.camera.follow === 'function') {
    scene.camera.follow(null);
  }
  restartSfx(game, scene, 'gameOverVoice', gameOverSound, GAME_OVER_VOLUME);
}

function loseLife(scene, game, hurtSound, gameOverSound) {
  if (!scene || scene.gameOver || scene.dying) return;
  const lives = Number.isFinite(scene.lives) ? scene.lives : START_LIVES;
  scene.lives = Math.max(0, lives - 1);
  if (scene.lives > 0) {
    startDeath(scene, game, hurtSound);
    return;
  }
  triggerGameOver(scene, game, gameOverSound);
}

function startDeath(scene, game, hurtSound) {
  const billy = scene.billy;
  if (!billy) return;
  scene.dying = true;
  if (scene.power) scene.power.stop();
  scene.deathTimer = 0;
  // After a pit fall he is below the view, so the hop starts from its bottom edge.
  scene.deathY = Math.min(billy.worldY, scene.worldHeight);
  billy.vx = 0;
  billy.vy = 0;
  billy.jumpBuffer = 0;
  billy.hurtBlink = false;
  restartSfx(game, scene, 'hurtVoice', hurtSound, HURT_VOLUME);
}

function updateDeath(scene, dt) {
  const billy = scene.billy;
  const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
  scene.deathTimer += step;
  scene.rewardTime += step;
  scene.hudTime = (scene.hudTime || 0) + step;
  if (scene.deathTimer >= DEATH_TIME) {
    scene.dying = false;
    respawn(scene);
    return;
  }
  const t = scene.deathTimer;
  billy.vx = 0;
  billy.vy = 0;
  billy.worldY = scene.deathY + DEATH_HOP * t + (DEATH_GRAVITY * t * t) / 2;
  billy.hurtBlink = Math.floor(t / HURT_BLINK) % 2 === 1;
}

function drawDeathFlash(ctx, scene) {
  if (!scene.dying) return;
  const alpha = DEATH_FLASH * Math.max(0, 1 - scene.deathTimer / DEATH_TIME);
  ctx.save();
  ctx.fillStyle = `rgba(255, 64, 64, ${alpha})`;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.restore();
}

function restartLevel(scene) {
  if (!scene) return;
  scene.lives = START_LIVES;
  if (scene.checkpoint) scene.checkpoint.active = false;
  resetGlitch(scene.glitch);
  scene.briefing = false;
  if (scene.boss) {
    resetBoss(scene.boss);
    scene.goal = null;
    setCameraLeft(scene, 0);
  }
  respawn(scene);
}

// At time scale 0 the engine keeps calling update and draw, but Billy, the enemies,
// and every timer stand still. The scene fade does not use the scaled time.
function setPaused(scene, game, paused) {
  scene.paused = paused;
  game.setTimeScale(paused ? 0 : 1);
  if (game.touchControls) game.touchControls.hidden = paused;
}

function updateHurtBlink(scene) {
  const billy = scene && scene.billy;
  if (!billy) return;
  if (scene.gameOver || scene.goalPhase || scene.dying || !(scene.safeTimer > 0)) {
    billy.hurtBlink = false;
    return;
  }
  billy.hurtBlink = Math.floor((scene.rewardTime || 0) / HURT_BLINK) % 2 === 0;
}

export function hitGameOverButton(button, x, y) {
  if (!button || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  const dx = x - button.x;
  const dy = y - button.y;
  return dx * dx + dy * dy <= button.radius * button.radius;
}

function drawRetryIcon(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 14, Math.PI * 0.15, Math.PI * 1.65);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 8);
  ctx.lineTo(x + 16, y + 2);
  ctx.lineTo(x + 4, y - 1);
  ctx.closePath();
  ctx.fill();
}

function drawHomeIcon(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x + 15, y - 1);
  ctx.lineTo(x + 10, y - 1);
  ctx.lineTo(x + 10, y + 13);
  ctx.lineTo(x - 10, y + 13);
  ctx.lineTo(x - 10, y - 1);
  ctx.lineTo(x - 15, y - 1);
  ctx.closePath();
  ctx.fill();
}

// Three stops on a path, like the level map.
function drawMapIcon(ctx, x, y) {
  const stops = [[x - 12, y + 5], [x, y - 6], [x + 12, y + 5]];
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3dff9a';
  ctx.beginPath();
  for (const [stopX, stopY] of stops) ctx.lineTo(stopX, stopY);
  ctx.stroke();
  ctx.fillStyle = GAME_OVER_ICON;
  for (const [stopX, stopY] of stops) {
    ctx.beginPath();
    ctx.arc(stopX, stopY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function uiReady(image) {
  return !!(image && image.width > 0 && image.height > 0);
}

function muteButton() {
  // Held upright it sits in the top-right corner of the game.
  if (isPortrait()) return { x: view.w - 30, y: 30, radius: MUTE_BUTTON_R };
  return { x: MUTE_BUTTON_X, y: MUTE_BUTTON_Y, radius: MUTE_BUTTON_R };
}

function hitMuteButton(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const button = muteButton();
  const dx = x - button.x;
  const dy = y - button.y;
  return dx * dx + dy * dy <= button.radius * button.radius;
}

function isMuted(game) {
  return !!(game && game.audio && game.audio.master && game.audio.master.mute);
}

function setMuted(game, muted) {
  if (game && game.audio && typeof game.audio.mute === 'function') {
    game.audio.mute('master', muted === true);
  }
  try {
    localStorage.setItem(MUTE_KEY, muted === true ? 'true' : 'false');
  } catch (error) {
    // Private mode can block storage. The mixer still keeps the choice for this visit.
  }
}

function toggleMute(game) {
  setMuted(game, !isMuted(game));
}

export function handleMuteInput(game, input) {
  if (!input) return false;
  if (input.wasPressed('KeyM')) {
    toggleMute(game);
    return true;
  }
  if (input.mouse && input.mouse.wasPressed && hitMuteButton(input.mouse.x, input.mouse.y)) {
    toggleMute(game);
    return true;
  }
  return false;
}

let currentTrack = null;
let waitingForAudio = false;
// The last music a scene asked for, to start it again when the player comes back.
let lastMusic = null;
// A phone that has just woken up can crackle. The music waits a moment, then fades in slowly.
const WAKE_DELAY_MS = 800;
const WAKE_FADE = 2;
let asleep = false;
let wakeTimer = 0;

// A phone can take seconds to give the sound back. Tracks asked for meanwhile would all start
// together, so only the last one starts, when the sound is really back.
function waitForAudio(game, fade) {
  const { context } = game.audio;
  if (!context || context.state === 'running') return false;
  if (!waitingForAudio) {
    waitingForAudio = true;
    context.addEventListener('statechange', () => {
      waitingForAudio = false;
      if (lastMusic) playMusic(game, lastMusic.name, lastMusic.volume, fade);
    }, { once: true });
  }
  return true;
}

// `name` is a loaded sound. Scenes ask on every frame, so a track that arrives late starts then.
// Asking for the track that is already playing keeps it going, so a retry does not restart it.
export function playMusic(game, name, volume, fade = 0.45) {
  if (!name) return;
  lastMusic = { name, volume };
  if (name === currentTrack || asleep) return;
  if (!game || !game.audio || typeof game.audio.music !== 'function') return;
  if (waitForAudio(game, fade)) return;
  if (!game.assets.getSound(name)) {
    // Silence is better than the music of the previous screen.
    if (currentTrack) game.audio.stop('music', 0.45);
    currentTrack = null;
    return;
  }
  currentTrack = name;
  try {
    game.audio.music(name, { loop: true, volume, fade });
  } catch (error) {
    // Autoplay or a missing decoder must not stop the game.
  }
}

/** The player left the page: nothing may play in the background. The mute choice does not change. */
export function silenceGame(game) {
  const audio = game.audio;
  asleep = true;
  clearTimeout(wakeTimer);
  currentTrack = null;
  audio.stop('music');
  audio.stop('sfx');
  if (audio.context && audio.context.state === 'running') audio.context.suspend().catch(() => {});
}

/** The player is back. Before the first key or touch there is nothing to wake. */
export function wakeGame(game) {
  clearTimeout(wakeTimer);
  if (!game.audio.unlocked) {
    asleep = false;
    return;
  }
  game.audio.unlock();
  wakeTimer = setTimeout(() => {
    asleep = false;
    if (lastMusic) playMusic(game, lastMusic.name, lastMusic.volume, WAKE_FADE);
  }, WAKE_DELAY_MS);
}

const LEVEL_MUSIC_VOLUME = 0.5;
const JUMP_VOLUME = 0.6;
const STEP_VOLUME = 0.3;
const REWARD_VOLUME = 0.8;
const STOMP_VOLUME = 0.8;
const HURT_VOLUME = 0.8;
const GAME_OVER_VOLUME = 0.8;
const CHECKPOINT_VOLUME = 0.25;
const STEP_INTERVAL = 0.3;

function playSfx(game, sound, volume) {
  if (!sound || !game || !game.audio || typeof game.audio.play !== 'function') return null;
  try {
    return game.audio.play(sound, { bus: 'sfx', volume });
  } catch (error) {
    return null;
  }
}

// Two rising notes. They use the effects bus, so the mute button silences them.
function playCheckpointSound(game) {
  const note = (frequency) => {
    try {
      game.audio.tone({ type: 'triangle', frequency, duration: 0.14, bus: 'sfx', volume: CHECKPOINT_VOLUME });
    } catch (error) {
      // A missing sound must not stop the game.
    }
  };
  note(660);
  game.after(0.12, () => note(990));
}

// Two low notes, when the boss arrives and before each attack.
function playAlarm(game) {
  const note = (frequency) => {
    try {
      game.audio.tone({ type: 'square', frequency, duration: 0.16, bus: 'sfx', volume: CHECKPOINT_VOLUME });
    } catch (error) {
      // A missing sound must not stop the game.
    }
  };
  note(220);
  game.after(0.18, () => note(165));
}

function restartSfx(game, scene, voiceKey, sound, volume) {
  if (!scene) return null;
  const previous = scene[voiceKey];
  if (previous && previous.stopped !== true) {
    try {
      if (game && game.audio && typeof game.audio.stop === 'function') game.audio.stop(previous);
      else if (typeof previous.stop === 'function') previous.stop(0);
    } catch (error) {
      // A missing voice must not stop the next effect.
    }
  }
  scene[voiceKey] = playSfx(game, sound, volume);
  return scene[voiceKey];
}

function resetSteps(scene) {
  if (!scene) return;
  scene.stepTimer = 0;
  scene.stepReady = true;
}

function stepStillPlaying(scene) {
  if (scene.stepVoice && !scene.stepVoice.stopped) return true;
  const started = scene.stepStartedAt;
  const duration = scene.stepDuration;
  if (!started || !(duration > 0)) return false;
  return (performance.now() - started) / 1000 < duration;
}

function updateSteps(scene, game, stepSound, dt) {
  const billy = scene && scene.billy;
  const walking = !!(billy
    && !scene.gameOver
    && !scene.dying
    && isStandingOn(billy, scene.solids || [])
    && Math.abs(billy.vx) > 1);
  if (!walking) {
    resetSteps(scene);
    return;
  }
  if (stepStillPlaying(scene)) return;

  const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
  if (!scene.stepReady) {
    scene.stepTimer = (scene.stepTimer || 0) + step;
    if (scene.stepTimer < STEP_INTERVAL) return;
  }

  const voice = playSfx(game, stepSound, STEP_VOLUME);
  scene.stepVoice = voice;
  scene.stepStartedAt = performance.now();
  const loadedStep = game.assets.getSound(stepSound);
  scene.stepDuration = loadedStep && Number.isFinite(loadedStep.duration) ? loadedStep.duration : 0;
  scene.stepTimer = 0;
  scene.stepReady = false;
}

export function drawMuteButton(ctx, game) {
  const button = muteButton();
  const muted = isMuted(game);
  ctx.save();
  ctx.beginPath();
  ctx.arc(button.x, button.y, button.radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 17, 26, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
  ctx.stroke();
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(muted ? '🔇' : '🔊', button.x, button.y + 1);
  ctx.restore();
}

function drawGameOver(ctx, menu, uiImages) {
  ctx.save();
  ctx.fillStyle = GAME_OVER_OVERLAY;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.imageSmoothingEnabled = true;

  if (uiReady(uiImages.gameOver)) {
    ctx.drawImage(uiImages.gameOver, (view.w - 320) / 2, 180 + view.mid, 320, 60);
  } else {
    ctx.fillStyle = GAME_OVER_TITLE;
    ctx.font = '700 42px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', view.w / 2, 210 + view.mid);
  }
  ctx.restore();
  menu.draw(ctx, uiImages);
}

/**
 * BeeEntity clears isGrounded at the end of integrate, before the animator runs.
 * The feet are compared with the slabs so idle, run, and jump still switch.
 */
function supportingPlatform(actor, platforms) {
  if (!actor || actor.vy < 0) return null;

  const feet = actor.worldY + actor.height;
  const left = actor.worldX;
  const right = left + actor.width;
  const pad = 10;
  let best = null;
  let bestGap = Infinity;

  for (let i = 0; i < platforms.length; i++) {
    const platform = platforms[i];
    if (!platform || platform.destroyed || platform.active === false) continue;

    const top = platform.worldY;
    if (feet < top - 1 || feet > top + pad) continue;

    const pLeft = platform.worldX;
    const pRight = pLeft + platform.width;
    // The hitbox is the boots. Any overlap still counts as standing; once the
    // boots leave the platform, he falls.
    if (right <= pLeft || left >= pRight) continue;

    const gap = Math.abs(feet - top);
    if (gap < bestGap) {
      best = platform;
      bestGap = gap;
    }
  }

  return best;
}

export function isStandingOn(actor, platforms) {
  return supportingPlatform(actor, platforms) !== null;
}

function settleOnGround(actor, platforms) {
  if (!actor || actor.destroyed || actor.vy < 0) return;
  const platform = supportingPlatform(actor, platforms);
  if (!platform) return;
  actor.worldY = platform.worldY - actor.height;
  actor.vy = 0;
}

function overlapsSolid(actor, solid) {
  return actor.worldX < solid.worldX + solid.width
    && actor.worldX + actor.width > solid.worldX
    && actor.worldY < solid.worldY + solid.height
    && actor.worldY + actor.height > solid.worldY;
}

// A rising jump into the top corner of a tall step can be resolved as a hit
// from below. The engine then places Billy under that step, which drops him
// out of the level. Put him back on the lip he was climbing.
function rescueLedgeCorner(actor, platforms, prev) {
  if (!actor || actor.destroyed || !prev || !(prev.vy < 0)) return;

  const list = platforms || [];
  const prevFeet = prev.y + actor.height;
  const lip = Number.isFinite(actor.landingTolerance) ? actor.landingTolerance : 36;

  for (let i = 0; i < list.length; i++) {
    const solid = list[i];
    if (!solid || solid.destroyed || solid.active === false) continue;

    const top = solid.worldY;
    const bottom = top + solid.height;
    const left = solid.worldX;
    const right = left + solid.width;
    const beside = prev.x + actor.width >= left && prev.x <= right;
    const nearLip = prevFeet >= top - 2 && prevFeet <= top + lip;
    if (!beside || !nearLip) continue;

    const droppedUnder = actor.worldY >= bottom - 1 && prev.y + actor.height < bottom - 8;
    const stuckInLip = overlapsSolid(actor, solid) && actor.worldY + actor.height > top && actor.worldY < top;
    if (!droppedUnder && !stuckInLip) continue;

    actor.worldY = top - actor.height;
    if (prev.x + actor.width / 2 >= (left + right) / 2) {
      actor.worldX = right - actor.width;
    } else {
      actor.worldX = left;
    }
    actor.vy = 0;
    actor.isGrounded = true;
    return;
  }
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
  // The sprite is wider than the hitbox. Keep the drawn body inside the map.
  const spriteInset = Math.ceil((BILLY_SIZE - BILLY_HIT_W) / 2);
  const minX = ground.worldX + spriteInset;
  const maxX = Math.min(ground.worldX + ground.width, worldWidth) - BILLY_HIT_W;
  let fallback = null;

  for (let x = minX; x <= maxX; x += 1) {
    if (y < 0 || overlaps(x, y, BILLY_HIT_W, BILLY_HIT_H, solids)) continue;
    if (fallback === null) fallback = x;
    if (x >= BUTTON_CLEAR_X) return { x, y };
  }

  if (fallback !== null) return { x: fallback, y };
  return { x: Math.max(0, ground.worldX), y: Math.max(0, y) };
}

function readRewards(mapJson, sceneName) {
  const layers = mapJson && Array.isArray(mapJson.layers) ? mapJson.layers : [];
  const layer = layers.find((entry) => entry && entry.type === 'objectgroup' && entry.name === 'rewards');
  if (!layer || !Array.isArray(layer.objects)) return [];

  const rewards = [];
  for (let i = 0; i < layer.objects.length; i++) {
    const point = layer.objects[i];
    if (!point || point.point !== true || isPowerup(point) || isCheckpoint(point)) continue;
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
    // Tiled gives each object its own id. The position is enough for maps without ids.
    const id = point.id || `${point.x},${point.y}`;
    rewards.push({
      id,
      x: point.x,
      y: point.y,
      phase: rewards.length * 0.9,
      collected: isBitCollected(sceneName, id)
    });
  }
  return rewards;
}

function rewardOverlapsBilly(billy, reward) {
  const half = REWARD_SIZE / 2;
  const left = reward.x - half;
  const top = reward.y - half;
  return billy.worldX < left + REWARD_SIZE
    && billy.worldX + billy.width > left
    && billy.worldY < top + REWARD_SIZE
    && billy.worldY + billy.height > top;
}

function readGoal(mapJson) {
  const layers = mapJson && Array.isArray(mapJson.layers) ? mapJson.layers : [];
  const layer = layers.find((entry) => entry && entry.type === 'objectgroup' && entry.name === 'goal');
  if (!layer || !Array.isArray(layer.objects)) return null;

  for (let i = 0; i < layer.objects.length; i++) {
    const point = layer.objects[i];
    if (!point || point.point !== true) continue;
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
    return { x: point.x, y: point.y };
  }
  return null;
}

function makeSheetSprite(image, frame, count, clip, fps, loop) {
  if (!image || !(image.width > 0) || !(image.height > 0)) return null;
  const sheet = new BeeSpriteSheet(image, frame, frame, {
    framesPerRow: count,
    frameCount: count
  });
  const frames = [];
  for (let i = 0; i < count; i++) frames.push(i);
  return new BeeAnimatedSprite(sheet, {
    animation: clip,
    animations: {
      [clip]: { frames, fps, loop }
    }
  });
}

function wrenchOverlapsBilly(billy, goal) {
  if (!billy || !goal) return false;
  const half = WRENCH_SIZE / 2;
  const left = goal.x - half;
  const top = goal.y - half;
  return billy.worldX < left + WRENCH_SIZE
    && billy.worldX + billy.width > left
    && billy.worldY < top + WRENCH_SIZE
    && billy.worldY + billy.height > top;
}

function holdGoalBilly(scene) {
  const billy = scene && scene.billy;
  if (!billy) return;
  billy.vx = 0;
  billy.vy = 0;
  billy.jumpBuffer = 0;
  if (Number.isFinite(scene.goalLockX)) billy.worldX = scene.goalLockX;
  if (Number.isFinite(scene.goalLockY)) billy.worldY = scene.goalLockY;
}

function startGoalSequence(scene, game, rewardSound) {
  if (!scene || scene.goalPhase) return;
  scene.goalPhase = 'typing';
  if (scene.power) scene.power.stop();
  scene.goalTimer = 0;
  const billy = scene.billy;
  if (billy) {
    scene.goalLockX = billy.worldX;
    scene.goalLockY = billy.worldY;
    billy.vx = 0;
    billy.vy = 0;
    billy.jumpBuffer = 0;
    billy.goalPose = 'typing';
    billy.animator = null;
    if (billy.sprite) billy.sprite.flipX = false;
    if (billy.typingSprite) billy.typingSprite.play('type', { restart: true });
  }
  restartSfx(game, scene, 'rewardVoice', rewardSound, REWARD_VOLUME);
}

function finishGoalFade(scene, game, transition, run) {
  if (run) {
    run.collected = scene.collected || 0;
    run.total = (scene.rewards || []).length;
  }
  if (transition && typeof transition.to === 'function') {
    const started = transition.to('level-clear', { duration: 500, color: '#000000' });
    if (started) return;
  }
  if (game && game.scenes && typeof game.scenes.change === 'function') {
    game.scenes.change('level-clear');
  }
}

function updateGoalSequence(scene, game, transition, run, dt) {
  if (!scene || !scene.goalPhase) return;
  holdGoalBilly(scene);
  const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const billy = scene.billy;

  if (scene.goalPhase === 'typing') {
    if (billy && billy.typingSprite) billy.typingSprite.update(step);
    scene.goalTimer = (scene.goalTimer || 0) + step;
    if (scene.goalTimer < TYPING_TIME) return;
    scene.goalPhase = 'victory';
    scene.wrenchGone = true;
    if (billy) {
      billy.goalPose = 'victory';
      if (billy.sprite) billy.sprite.play('victory', { loop: false, restart: true });
    }
    return;
  }

  if (scene.goalPhase === 'victory') {
    if (billy && billy.sprite) billy.sprite.update(step);
    if (billy && billy.sprite && !billy.sprite.finished) return;
    scene.goalPhase = 'teleport';
    if (billy) {
      billy.goalPose = 'teleport';
      if (billy.teleportSprite) billy.teleportSprite.play('teleport', { loop: false, restart: true });
    }
    return;
  }

  if (scene.goalPhase === 'teleport') {
    if (billy && billy.teleportSprite) billy.teleportSprite.update(step);
    if (billy && billy.teleportSprite && !billy.teleportSprite.finished) return;
    if (billy) {
      billy.visible = false;
      billy.goalPose = 'hidden';
    }
    scene.goalPhase = 'fade';
    finishGoalFade(scene, game, transition, run);
  }
}

function drawWrench(ctx, scene, wrenchSprite) {
  if (!ctx || !scene || !scene.goal || scene.wrenchGone || !wrenchSprite) return;
  const bobY = Math.sin((scene.rewardTime || 0) * WRENCH_BOB_SPEED) * WRENCH_BOB;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  wrenchSprite.draw(
    ctx,
    scene.goal.x - WRENCH_SIZE / 2,
    scene.goal.y - WRENCH_SIZE / 2 + bobY,
    { width: WRENCH_SIZE, height: WRENCH_SIZE }
  );
  ctx.restore();
}

const PARALLAX = 0.25;

function drawBackdrop(ctx, camera, background) {
  const seen = camera ? camera.getViewBounds() : { x: 0, y: 0, width: view.w, height: view.h };

  ctx.fillStyle = '#07111a';
  ctx.fillRect(seen.x, seen.y, seen.width, seen.height);

  if (!background || !(background.width > 0) || !(background.height > 0)) return;

  // Fill the view height and keep the image's own aspect ratio.
  const drawH = view.h;
  const drawW = drawH * (background.width / background.height);
  if (!(drawW > 0)) return;

  const cameraX = camera && Number.isFinite(camera.x) ? camera.x : seen.x;
  const scroll = cameraX * PARALLAX;
  // The tile index follows the parallax scroll, so a tile keeps the same mirror
  // while the camera moves. Alternate tiles are flipped, and matching edges meet.
  let tileIndex = Math.floor(scroll / drawW);
  let shift = scroll - tileIndex * drawW;

  // Overlap each tile by a pixel so a fractional camera position cannot open a seam.
  let x = seen.x - shift;
  const right = seen.x + seen.width;
  while (x < right) {
    if (Math.abs(tileIndex) % 2 === 1) {
      ctx.save();
      ctx.translate(x + drawW, seen.y);
      ctx.scale(-1, 1);
      ctx.drawImage(background, 0, 0, drawW + 1, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(background, x, seen.y, drawW + 1, drawH);
    }
    x += drawW;
    tileIndex += 1;
  }
}

function livesArtReady(images) {
  return !!(images
    && uiReady(images.panel)
    && uiReady(images.billy)
    && uiReady(images.ladybug));
}

function drawLivesHud(ctx, scene, livesImages) {
  if (!ctx || !scene) return;
  const lives = Number.isFinite(scene.lives) ? scene.lives : START_LIVES;
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (!livesArtReady(livesImages)) {
    ctx.font = '700 18px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#e7fff2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`x${lives}`, LIVES_PANEL_X + 98, LIVES_PANEL_Y + 48);
    ctx.restore();
    return;
  }

  ctx.drawImage(livesImages.panel, LIVES_PANEL_X, LIVES_PANEL_Y);

  const billyFrame = Math.floor((scene.hudTime || 0) * LIVES_FPS) % 4;
  ctx.drawImage(
    livesImages.billy,
    billyFrame * LIVES_BILLY_W,
    0,
    LIVES_BILLY_W,
    LIVES_BILLY_H,
    LIVES_PANEL_X + LIVES_BILLY_X,
    LIVES_PANEL_Y + LIVES_BILLY_Y,
    LIVES_BILLY_W,
    LIVES_BILLY_H
  );

  for (let i = 0; i < START_LIVES; i++) {
    const frame = i < lives ? 0 : 1;
    ctx.drawImage(
      livesImages.ladybug,
      frame * LIVES_BUG_W,
      0,
      LIVES_BUG_W,
      LIVES_BUG_H,
      LIVES_PANEL_X + LIVES_BUG_X[i],
      LIVES_PANEL_Y + LIVES_BUG_Y,
      LIVES_BUG_W,
      LIVES_BUG_H
    );
  }
  ctx.restore();
}

// Two short lines between the lives panel and the mute button.
function drawPortraitScore(ctx, collected, total, rewardImage) {
  const right = view.w - 60;
  const label = `${collected} / ${total}`;
  ctx.font = '600 17px ui-monospace, Consolas, monospace';
  ctx.fillStyle = '#e7fff2';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`SCORE ${totalScore()}`, right, 24);
  ctx.fillText(label, right, 48);
  if (uiReady(rewardImage)) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(rewardImage, right - ctx.measureText(label).width - 26, 32, 20, 20);
  }
}

function drawHud(ctx, collected, total, rewardImage, hideTitle, levelLabel) {
  ctx.save();
  if (!hideTitle) {
    ctx.font = '600 15px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#e7fff2';
    ctx.fillText('BILLY DEBUG', 20, 28);
    ctx.font = '12px ui-monospace, Consolas, monospace';
    ctx.fillStyle = 'rgba(176, 236, 202, 0.88)';
    ctx.fillText(levelLabel, 20, 48);
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, view.h);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
  gradient.addColorStop(0.18, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(0.78, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, view.w, view.h);

  if (total > 0 && isPortrait()) {
    drawPortraitScore(ctx, collected, total, rewardImage);
  } else if (total > 0) {
    const label = `${collected} / ${total}`;
    const icon = 18;
    const right = view.w - 20;
    ctx.font = '600 15px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#e7fff2';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, right, 28);
    const textWidth = ctx.measureText(label).width;
    ctx.fillText(`SCORE ${totalScore()}`, right - textWidth - 8 - icon - 22, 28);
    if (rewardImage && rewardImage.width > 0 && rewardImage.height > 0) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(rewardImage, right - textWidth - 8 - icon, 28 - 14, icon, icon);
    }
    ctx.textAlign = 'left';
  }

  ctx.restore();
}

/**
 * `level` is an entry of LEVELS plus its loaded files:
 * tilemap, mapJson, backgroundImage, and enemiesImage. Its music and `soundEffects` are sound names.
 */
export function createLevel(game, levelIndex, level, billyImage, rewardImage, uiImages, soundEffects, goalImages, transition, run, livesImages, powerImages) {
  const { tilemap, mapJson, enemiesImage } = level;
  const background = level.backgroundImage;
  const introLines = Array.isArray(level.intro) ? level.intro : [];
  const levelLabel = `LEVEL ${String(levelIndex + 1).padStart(2, '0')}  ·  ${level.name}`;
  const sfx = soundEffects && typeof soundEffects === 'object' ? soundEffects : {};
  const jumpSound = sfx.jump || null;
  const doubleJumpSound = sfx.doubleJump || null;
  const stepSound = sfx.step || null;
  const rewardSound = sfx.reward || null;
  const stompSound = sfx.stomp || null;
  const hurtSound = sfx.hurt || null;
  const gameOverSound = sfx.gameOver || null;
  const goalArt = goalImages && typeof goalImages === 'object' ? goalImages : {};
  const typingSprite = makeSheetSprite(goalArt.typing, GOAL_FRAME, 4, 'type', 8, true);
  const wrenchSprite = makeSheetSprite(goalArt.wrench, WRENCH_FRAME, 4, 'float', 8, true);
  const teleportSprite = makeSheetSprite(goalArt.teleport, GOAL_FRAME, 6, 'teleport', 10, false);
  const powerArt = powerImages || {};
  const mapWidth = mapJson && mapJson.width ? mapJson.width * mapJson.tilewidth : VIEW_W;
  const mapHeight = mapJson && mapJson.height ? mapJson.height * mapJson.tileheight : VIEW_H;
  const worldWidth = Math.max(VIEW_W, mapWidth);
  const worldHeight = Math.max(VIEW_H, mapHeight);
  const pauseMenu = createPauseMenu();
  const gameOverMenu = createMenu(GAME_OVER_ITEMS, GAME_OVER_ROWS_Y, 'map', GAME_OVER_PORTRAIT_ROWS_Y);

  function updateFight(scene, dt) {
    for (const event of updateBoss(scene.boss, dt, scene.billy)) {
      if (event === 'hurtBilly' && scene.safeTimer <= 0) {
        loseLife(scene, game, hurtSound, gameOverSound);
      } else if (event === 'start') {
        // Only a fight that starts from the beginning emits this: not the one after a lost life.
        openBriefing(scene, game);
      } else if (event === 'charge') {
        playAlarm(game);
      } else if (event === 'pickup' || event === 'restored') {
        restartSfx(game, scene, 'rewardVoice', rewardSound, REWARD_VOLUME);
      } else if (event === 'hit' || event === 'reboot') {
        restartSfx(game, scene, 'stompVoice', stompSound, STOMP_VOLUME);
      }
    }
    if (bossDefeated(scene.boss) && !scene.goal) scene.goal = readGoal(mapJson);
  }

  return {
    entities: [],
    usesMoves: true,

    /** The phone was turned: the camera takes its new place, also if the game is still. */
    onViewChange() {
      if (this.gameOver) return;
      followBilly(this);
      lockLevelCameraY(this.camera, this.worldHeight);
      updateAim(this, 0, true);
      // The explanation holds the game still, and the camera with it.
      if (this.briefing && !isPortrait() && this.camera) this.camera.x = this.boss.arena.x;
      lockLevelCameraY(this.camera, this.worldHeight);
    },

    exit() {
      if (this.power) this.power.stop();
      setPaused(this, game, false);
    },

    /** The page is hidden or lost the focus. The next update opens the pause menu. */
    onPlayerLeft() {
      if (!this.paused) this.playerLeft = true;
    },

    enter() {
      if (run) run.level = levelIndex;
      this.paused = false;
      this.playerLeft = false;
      this.briefing = false;
      const solids = [];
      game.collisions.clear();
      game.collisions.createGroup('player');
      game.collisions.createGroup('solids');
      game.collisions.solid('player', 'solids');

      const ground = [];
      const colliders = tilemap && typeof tilemap.getColliders === 'function' ? tilemap.getColliders() : [];
      for (let i = 0; i < colliders.length; i++) {
        const collider = colliders[i];
        if (!collider || !(collider.width > 0) || !(collider.height > 0)) continue;
        ground.push(addSolid(game, solids, collider.x, collider.y, collider.width, collider.height));
      }

      addSolid(game, solids, SPRITE_SIDE_INSET - WALL, 0, WALL, worldHeight);
      addSolid(game, solids, worldWidth - SPRITE_SIDE_INSET, 0, WALL, worldHeight);

      const spawn = findSpawn(solids, worldWidth, worldHeight);
      const billy = createBilly(
        billyImage,
        spawn.x,
        spawn.y,
        (actor) => isStandingOn(actor, solids)
      );
      billy.typingSprite = typingSprite;
      billy.teleportSprite = teleportSprite;
      billy.goalPose = null;
      billy.visible = true;
      game.addEntity(billy);
      game.collisions.add('player', billy);
      billy.canDoubleJump = level.doubleJump === true;
      billy.onAirJump = () => playSfx(game, doubleJumpSound, JUMP_VOLUME);
      const rawJump = billy.jump.bind(billy);
      billy.jump = function jumpAndPlay() {
        const grounded = this.isGrounded;
        rawJump();
        if (grounded && !this.isGrounded) playSfx(game, jumpSound, JUMP_VOLUME);
      };

      // Future hooks: BeeQuest and BeePost can listen to this dialogue later.
      if (!this.dialogue && introLines.length > 0) {
        this.dialogue = new BeeDialogue({ engine: game });
        this.dialogue.load(introTree(introLines));
      }
      if (this.dialogue && !this.introShown) {
        this.dialogue.start();
        this.introShown = true;
      }
      this.dialogueLockX = billy.worldX;
      const scene = this;
      const moveBilly = billy.update.bind(billy);
      billy.update = function updateBillyDuringIntro(dt, input, engine) {
        if (scene.gameOver || scene.goalPhase || scene.dying) {
          this.vx = 0;
          this.vy = 0;
          this.jumpBuffer = 0;
          return;
        }
        const blocking = scene.gameOverHold
          || scene.briefing
          || (scene.dialogue && (scene.dialogue.isOpen() || scene.dialogueHold));
        if (!blocking) {
          moveBilly(dt, input, engine);
          return;
        }
        const held = jumpKeyDown(input);
        this.jumpBuffer = 0;
        this.jumpWasDown = held;
        moveBilly(dt, silentInput(), engine);
        this.vx = 0;
        this.jumpBuffer = 0;
        this.jumpWasDown = held;
      };

      game.camera = game.createCamera(VIEW_W, VIEW_H);
      game.camera.setBounds(0, 0, worldWidth, worldHeight);
      game.camera.follow(billy, 0.14);
      game.camera.x = 0;
      lockLevelCameraY(game.camera, worldHeight);
      this.camera = game.camera;
      this.aim = { worldX: 0, worldY: 0, width: 0, height: 0 };
      this.facing = 1;
      this.lead = 0;
      this.solids = solids;
      this.billy = billy;
      this.spawn = spawn;
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;
      updateAim(this, 0, true);
      followBilly(this);
      this.tilemap = tilemap;
      this.rewards = readRewards(mapJson, level.scene);
      this.powerups = readPowerups(mapJson);
      this.power = createPower(billy, powerArt.billy);
      this.collected = this.rewards.filter((reward) => reward.collected).length;
      this.rewardTime = 0;
      this.rewardClock = 0;
      const spawned = readEnemies(mapJson, solids);
      this.enemies = spawned.filter((enemy) => !patrolNearSpawn(enemy, spawn.x));
      this.checkpoint = createCheckpoint(mapJson, solids, this.enemies, worldWidth);
      // Added last: the start, the enemies, and the checkpoint see the ground as the map has it.
      this.glitch = createGlitch(mapJson, ground, (x, y, width, height) => addSolid(game, solids, x, y, width, height));
      // The engine must not draw the tiles that glitch. It draws the layers it is given.
      if (tilemap) tilemap.layers = hideGlitchTiles(mapJson, this.glitch);
      this.boss = createBoss(mapJson, (x, y, width, height) => addSolid(game, solids, x, y, width, height));
      this.safeTimer = 1.0;
      this.lives = START_LIVES;
      this.hudTime = 0;
      billy.hurtBlink = false;
      this.billyPrevBottom = billy.worldY + billy.height;
      this.billyPrevX = billy.worldX;
      this.billyPrevY = billy.worldY;
      this.billyPrevVy = 0;
      this.gameOver = false;
      this.gameOverHold = false;
      this.dying = false;
      this.deathTimer = 0;
      // In a boss level the goal appears when the boss is gone.
      this.goal = this.boss ? null : readGoal(mapJson);
      this.goalPhase = null;
      this.goalTimer = 0;
      this.goalLockX = null;
      this.goalLockY = null;
      this.wrenchGone = false;
      this.stepTimer = 0;
      this.stepReady = true;
      this.stepVoice = null;
      this.stepStartedAt = 0;
      this.stepDuration = 0;
    },

    lateUpdate(dt) {
      const billy = this.billy;
      const spawn = this.spawn;
      if (!billy || billy.destroyed || !spawn) return;
      if (this.gameOver) {
        billy.vx = 0;
        billy.vy = 0;
        resetSteps(this);
        return;
      }
      if (this.dying) {
        updateDeath(this, dt);
        resetSteps(this);
        lockLevelCameraY(this.camera, this.worldHeight);
        return;
      }
      if (this.goalPhase) {
        holdGoalBilly(this);
        resetSteps(this);
        let goalStep = dt;
        if (!Number.isFinite(goalStep)) {
          const now = performance.now();
          goalStep = this.rewardClock ? (now - this.rewardClock) / 1000 : 0;
          this.rewardClock = now;
        }
        if (goalStep > 0) this.rewardTime += goalStep;
        if (billy) billy.hurtBlink = false;
        if (wrenchSprite) wrenchSprite.update(goalStep);
        updateGoalSequence(this, game, transition, run, goalStep);
        lockLevelCameraY(this.camera, this.worldHeight);
        return;
      }
      if (billy.worldY < 0) {
        billy.worldY = 0;
        if (billy.vy < 0) billy.vy = 0;
      }
      // Movement runs after the first collision pass, so a second pass stops
      // him on the wall or platform he reached during this frame.
      const fallVy = billy.vy;
      const prevBottom = Number.isFinite(this.billyPrevBottom)
        ? this.billyPrevBottom
        : billy.worldY + billy.height;

      game.collisions.run();
      settleOnGround(billy, this.solids || []);
      rescueLedgeCorner(billy, this.solids || [], {
        x: Number.isFinite(this.billyPrevX) ? this.billyPrevX : billy.worldX,
        y: Number.isFinite(this.billyPrevY) ? this.billyPrevY : billy.worldY,
        vy: Number.isFinite(this.billyPrevVy) ? this.billyPrevVy : billy.vy
      });
      if (isStandingOn(billy, this.solids || [])) billy.isGrounded = true;

      let step = dt;
      if (!Number.isFinite(step)) {
        const now = performance.now();
        step = this.rewardClock ? (now - this.rewardClock) / 1000 : 0;
        this.rewardClock = now;
      }
      if (step > 0) {
        this.rewardTime += step;
        this.hudTime = (this.hudTime || 0) + step;
      }
      if (wrenchSprite) wrenchSprite.update(step);

      const rewards = this.rewards || [];
      for (let i = 0; i < rewards.length; i++) {
        const reward = rewards[i];
        if (!reward || reward.collected) continue;
        if (!rewardOverlapsBilly(billy, reward)) continue;
        reward.collected = true;
        this.collected += 1;
        recordBit(level.scene, reward.id);
        restartSfx(game, this, 'rewardVoice', rewardSound, REWARD_VOLUME);
      }

      if (this.checkpoint && step > 0) this.checkpoint.time += step;
      if (reachCheckpoint(this.checkpoint, billy)) playCheckpointSound(game);

      if (updateGlitch(this.glitch, billy, this.paused ? 0 : step)) {
        restartSfx(game, this, 'rewardVoice', rewardSound, REWARD_VOLUME);
      }

      this.power.update(step);
      if (collectPowerups(this.powerups, billy)) {
        this.power.start();
        restartSfx(game, this, 'rewardVoice', rewardSound, REWARD_VOLUME);
      }

      if (this.goal && wrenchOverlapsBilly(billy, this.goal)) {
        startGoalSequence(this, game, rewardSound);
        holdGoalBilly(this);
        resetSteps(this);
        lockLevelCameraY(this.camera, this.worldHeight);
        return;
      }

      const introOpen = this.dialogue && (this.dialogue.isOpen() || this.dialogueHold);
      if (introOpen) {
        billy.worldX = this.dialogueLockX;
        billy.vx = 0;
        billy.jumpBuffer = 0;
      } else {
        if (step > 0) this.safeTimer = Math.max(0, (this.safeTimer || 0) - step);
        updateEnemies(this.enemies, step);

        const enemies = this.enemies || [];
        let restart = false;
        for (let i = 0; i < enemies.length; i++) {
          const enemy = enemies[i];
          if (!enemy || !enemy.alive) continue;
          if (!overlapsEnemy(billy, enemy)) continue;

          const midpoint = enemy.y + enemy.height / 2;
          if (fallVy > 0 && prevBottom < midpoint) {
            enemy.alive = false;
            enemy.hitTimer = HIT_TIME;
            billy.vy = BILLY_JUMP_FORCE * 0.6;
            billy.isGrounded = false;
            restartSfx(game, this, 'stompVoice', stompSound, STOMP_VOLUME);
          } else if (this.power.isActive()) {
            enemy.alive = false;
            enemy.hitTimer = HIT_TIME;
            restartSfx(game, this, 'stompVoice', stompSound, STOMP_VOLUME);
          } else if (this.safeTimer <= 0) {
            restart = true;
          }
        }
        if (restart) loseLife(this, game, hurtSound, gameOverSound);
      }

      if (this.boss && !introOpen && !this.dying && !this.gameOver) updateFight(this, step);

      updateHurtBlink(this);

      this.billyPrevBottom = billy.worldY + billy.height;
      this.billyPrevX = billy.worldX;
      this.billyPrevY = billy.worldY;
      this.billyPrevVy = billy.vy;
      updateArenaCamera(this, step > 0 ? step : 0);
      updateAim(this, step > 0 ? step : 0, false);
      lockLevelCameraY(this.camera, this.worldHeight);
      updateSteps(this, game, stepSound, step);

      if (billy.worldY <= this.worldHeight) return;
      loseLife(this, game, hurtSound, gameOverSound);
      resetSteps(this);
    },

    update(dt, input) {
      playMusic(game, level.music, LEVEL_MUSIC_VOLUME);
      if (handleMuteInput(game, input)) return;

      if (this.paused) {
        // The protection blink stands still too, and could leave him invisible.
        this.billy.hurtBlink = false;
        if (transition.isBusy()) return;
        const action = pauseMenu.read(input);
        if (action === 'home') {
          fadeToScene(game, transition, 'title');
        } else if (action) {
          setPaused(this, game, false);
          if (action === 'restart') {
            this.dying = false;
            restartLevel(this);
          }
          // The key or tap that closed the menu must not make Billy jump.
          this.gameOverHold = true;
        }
        return;
      }
      if (this.briefing) {
        this.playerLeft = false;
        const ready = performance.now() - this.briefingAt >= BRIEFING_INPUT_DELAY_MS;
        // The touch button presses Space.
        if (ready && input && ['Space', 'ArrowUp', 'KeyW'].some((code) => input.wasPressed(code))) {
          this.briefing = false;
          game.setTimeScale(1);
          // The press that closed the panel must not make Billy jump.
          this.gameOverHold = true;
          playAlarm(game);
        }
        return;
      }
      if (!transition.isBusy()) {
        const wantsPause = this.playerLeft || pausePressed(input);
        this.playerLeft = false;
        if (wantsPause && !this.gameOver && !this.goalPhase) {
          pauseMenu.open(input);
          setPaused(this, game, true);
          return;
        }
      }

      if (this.goalPhase || this.dying) return;

      if (this.gameOver) {
        if (transition && typeof transition.isBusy === 'function' && transition.isBusy()) return;
        if (this.gameOverTime === 0) gameOverMenu.open(input);
        this.gameOverTime += dt;
        if (this.gameOverTime < GAME_OVER_INPUT_DELAY) return;
        const action = gameOverMenu.read(input);
        if (!action) return;
        if (this.gameOverVoice) game.audio.stop(this.gameOverVoice);
        if (action === 'map') {
          fadeToScene(game, transition, 'world-map');
        } else {
          if (game.touchControls) game.touchControls.hidden = false;
          restartLevel(this);
        }
        return;
      }

      if (this.gameOverHold && !jumpKeyDown(input) && !(input && input.mouse && input.mouse.pressed)) {
        this.gameOverHold = false;
      }

      // A flush landing does not overlap the slab, so the engine can miss the ground.
      // Snap him back to the platform top and mark him grounded before the jump is read.
      const solids = this.solids || [];
      const movers = game.collisions.groups.get('player') || [];
      game.collisions.run();
      for (let i = 0; i < movers.length; i++) {
        const actor = movers[i];
        settleOnGround(actor, solids);
        rescueLedgeCorner(actor, solids, {
          x: Number.isFinite(this.billyPrevX) ? this.billyPrevX : actor.worldX,
          y: Number.isFinite(this.billyPrevY) ? this.billyPrevY : actor.worldY,
          vy: Number.isFinite(this.billyPrevVy) ? this.billyPrevVy : actor.vy
        });
        if (isStandingOn(actor, solids)) actor.isGrounded = true;
      }

      const dialogue = this.dialogue;
      if (dialogue && dialogue.isOpen() && input) {
        dialogue.handleInput(input);
        if (dialogue.isOpen() && (input.wasPressed('Enter') || input.wasPressed('NumpadEnter'))) {
          dialogue.advance();
        }
        if (dialogue.isOpen() && input.mouse && input.mouse.wasPressed) {
          dialogue.advance();
        }
      }
      if (dialogue && dialogue.isOpen()) this.dialogueHold = true;
      else if (this.dialogueHold && !jumpKeyDown(input)) this.dialogueHold = false;
    },

    drawWorld(ctx) {
      if (!ctx) return;
      drawBackdrop(ctx, game.camera, background);
      if (this.tilemap && typeof this.tilemap.render === 'function') {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        this.tilemap.render(ctx);
        ctx.restore();
      }

      drawGlitch(ctx, game, this.tilemap, this.glitch);
      drawCheckpoint(ctx, this.checkpoint);
      drawEnemies(ctx, this.enemies, enemiesImage);

      if (rewardImage && rewardImage.width > 0 && rewardImage.height > 0) {
        const rewards = this.rewards || [];
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        for (let i = 0; i < rewards.length; i++) {
          const reward = rewards[i];
          if (!reward || reward.collected) continue;
          const bobY = Math.sin(this.rewardTime * REWARD_BOB_SPEED + reward.phase) * REWARD_BOB;
          ctx.drawImage(
            rewardImage,
            reward.x - REWARD_SIZE / 2,
            reward.y - REWARD_SIZE / 2 + bobY,
            REWARD_SIZE,
            REWARD_SIZE
          );
        }
        ctx.restore();
      }

      drawPowerups(ctx, this.powerups, powerArt.core, this.rewardTime || 0);
      drawWrench(ctx, this, wrenchSprite);
      drawBoss(ctx, this.boss, level.bossImages, this.billy, this.briefing);
    },

    draw(ctx) {
      if (!ctx) return;
      const rewards = this.rewards || [];
      const showLivesHud = !this.gameOver && !this.goalPhase;
      drawDeathFlash(ctx, this);
      // Held upright the corner of the level title has the pause button.
      drawHud(ctx, this.collected || 0, rewards.length, rewardImage, showLivesHud || isPortrait(), levelLabel);
      if (showLivesHud) {
        ctx.save();
        if (isPortrait()) {
          // Smaller, between the pause button and the score.
          ctx.translate(60, 6);
          ctx.scale(0.66, 0.66);
          ctx.translate(-LIVES_PANEL_X, -LIVES_PANEL_Y);
        }
        drawLivesHud(ctx, this, livesImages);
        ctx.restore();
      }
      if (this.gameOver) {
        drawGameOver(ctx, gameOverMenu, uiImages);
        drawMuteButton(ctx, game);
        if (transition && typeof transition.draw === 'function') transition.draw(ctx);
        return;
      }
      drawGlitchMessage(ctx, this.glitch, view.w / 2);
      if (!this.goalPhase && !this.briefing) drawBossHud(ctx, this.boss, this.camera, this.goal);
      if (this.dialogue && this.dialogue.isOpen()) {
        // Held upright the buttons cover the bottom: the box goes under the HUD.
        const portrait = isPortrait();
        const width = portrait ? view.w - 20 : 720;
        const height = portrait ? 156 : 96;
        this.dialogue.draw(ctx, {
          x: (view.w - width) / 2,
          y: portrait ? 96 : DIALOGUE_BOTTOM - height,
          width,
          height,
          padding: 14,
          font: `${portrait ? 20 : 16}px ui-monospace, Consolas, monospace`,
          textColor: '#e7fff2',
          speakerColor: '#ffe08a'
        });
      }
      if (this.briefing) drawBossBriefing(ctx, performance.now() / 1000);
      else if (this.paused) pauseMenu.draw(ctx, uiImages);
      else if (!this.goalPhase) drawPauseButton(ctx);
      drawMuteButton(ctx, game);
      if (transition && typeof transition.draw === 'function') transition.draw(ctx);
    }
  };
}

export function fadeToScene(game, transition, sceneName) {
  if (transition && typeof transition.isBusy === 'function' && transition.isBusy()) return;
  if (transition && typeof transition.to === 'function') {
    const started = transition.to(sceneName, { duration: 400, color: '#000000' });
    if (started) return;
  }
  if (game && game.scenes && typeof game.scenes.change === 'function') {
    game.scenes.change(sceneName);
  }
}

const CLEAR_LANDSCAPE = {
  titleY: 190, titleSize: 42, scoreY: 246, scoreSize: 22,
  buttonY: GAME_OVER_BUTTON_Y, radius: GAME_OVER_BUTTON_R, gap: GAME_OVER_BUTTON_GAP
};
const CLEAR_PORTRAIT = { titleY: 180, titleSize: 36, scoreY: 240, scoreSize: 22, buttonY: 350, radius: 44, gap: 60 };

export function createLevelClear(game, uiImages, transition, run) {
  const clearedIndex = () => (run && Number.isFinite(run.level) ? run.level : 0);

  return {
    entities: [],

    enter() {
      this.clearButtons = null;
      this.clearHold = true;
      recordCleared(clearedIndex());
      if (game.camera && typeof game.camera.follow === 'function') {
        game.camera.follow(null);
        game.camera.x = 0;
        game.camera.y = 0;
      }
    },

    update(dt, input) {
      if (handleMuteInput(game, input)) return;
      if (transition && typeof transition.isBusy === 'function' && transition.isBusy()) return;

      if (this.clearHold) {
        const jumpHeld = jumpKeyDown(input);
        const mouseHeld = !!(input && input.mouse && input.mouse.pressed);
        if (!jumpHeld && !mouseHeld) this.clearHold = false;
        return;
      }

      if (input && (input.wasPressed('Enter') || input.wasPressed('NumpadEnter'))) {
        fadeToScene(game, transition, 'world-map');
        return;
      }
      if (input && input.mouse && input.mouse.wasPressed && this.clearButtons) {
        const x = input.mouse.x;
        const y = input.mouse.y;
        const { retry, home, next } = this.clearButtons;
        if (hitGameOverButton(retry, x, y)) fadeToScene(game, transition, LEVELS[clearedIndex()].scene);
        else if (hitGameOverButton(home, x, y)) fadeToScene(game, transition, 'title');
        else if (hitGameOverButton(next, x, y)) fadeToScene(game, transition, 'world-map');
      }
    },

    drawWorld(ctx) {
      if (!ctx) return;
      ctx.fillStyle = '#07111a';
      ctx.fillRect(0, 0, view.w, view.h);
    },

    draw(ctx) {
      if (!ctx) return;
      // Next opens the world map, where the level just unlocked is waiting.
      const count = 3;
      const layout = isPortrait() ? CLEAR_PORTRAIT : CLEAR_LANDSCAPE;
      const buttons = [];
      for (let i = 0; i < count; i++) {
        const x = view.w / 2 + (2 * i - (count - 1)) * layout.gap;
        buttons.push({ x, y: layout.buttonY + view.mid, radius: layout.radius });
      }
      this.clearButtons = { retry: buttons[0], home: buttons[1], next: buttons[2] };

      const collected = run && Number.isFinite(run.collected) ? run.collected : 0;
      const total = run && Number.isFinite(run.total) ? run.total : 0;

      ctx.save();
      ctx.fillStyle = '#07111a';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.fillStyle = GAME_OVER_TITLE;
      ctx.font = `700 ${layout.titleSize}px ui-monospace, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`BUG ${clearedIndex() + 1}/${BUG_TOTAL} FIXED!`, view.w / 2, layout.titleY + view.mid);
      ctx.font = `600 ${layout.scoreSize}px ui-monospace, Consolas, monospace`;
      ctx.fillStyle = 'rgba(176, 236, 202, 0.92)';
      ctx.fillText(`${collected} / ${total}  ·  SCORE ${totalScore()}`, view.w / 2, layout.scoreY + view.mid);

      const images = uiImages && typeof uiImages === 'object' ? uiImages : {};
      ctx.imageSmoothingEnabled = true;
      const buttonImages = [images.retry, images.home, images.next];
      for (let i = 0; i < buttons.length; i++) {
        const button = buttons[i];
        const picture = buttonImages[i];
        if (uiReady(picture)) {
          const size = button.radius * 2;
          ctx.drawImage(picture, button.x - button.radius, button.y - button.radius, size, size);
          continue;
        }
        ctx.beginPath();
        ctx.arc(button.x, button.y, button.radius, 0, Math.PI * 2);
        ctx.fillStyle = GAME_OVER_BUTTON_FILL;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = GAME_OVER_BUTTON_STROKE;
        ctx.stroke();
        ctx.strokeStyle = GAME_OVER_ICON;
        ctx.fillStyle = GAME_OVER_ICON;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        if (i === 0) drawRetryIcon(ctx, button.x, button.y);
        else drawHomeIcon(ctx, button.x, button.y);
      }
      ctx.restore();
      drawMuteButton(ctx, game);
      if (transition && typeof transition.draw === 'function') transition.draw(ctx);
    }
  };
}
