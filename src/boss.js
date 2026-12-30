// The final boss, B.S.O.D.
// In Tiled: an object layer called "boss" with a rectangle "arena" (one screen wide,
// its bottom edge on the arena floor), a point "respawn" on that floor, and points
// "adapter" where the golden adapter can appear.
import { BILLY_HIT_H, BILLY_HIT_W } from './billy.js';
import { drawCheckpoint, reachCheckpoint } from './checkpoint.js';
import { isPortrait, view, wrapText } from './view.js';

const BOSS_LAYER = 'boss';
// Held upright the buttons cover the bottom: the health bar and the messages go
// under the HUD.
const PORTRAIT_HEALTH_Y = 96;
const PORTRAIT_HINT_Y = 178;
const FONT = 'ui-monospace, Consolas, monospace';
const NAME = 'B.S.O.D.';

// One entry for each phase. The boss moves to the next one after `hits` hits, and its
// health bar has one block for each hit of all phases. Only phase 1 exists for now.
const PHASES = [
  { hits: 3, hoverTime: 2.2, speed: 150, attackTime: 3.2, popupEvery: 0.42, popupSpeed: 250, stunTime: 4 }
];
const TOTAL_HITS = PHASES.reduce((sum, phase) => sum + phase.hits, 0);

// The boss sheet: 256px frames, four in a row. To change the art, change only this part.
// `foot` is the lowest drawn pixel of a frame, so every pose stands on the same line.
const FRAME = 256;
const COLUMNS = 4;
const SIZE = 220;
const POSES = {
  idle: { frames: [0, 1], fps: 3 },
  attack: { frames: [2], fps: 1 },
  stunned: { frames: [3], fps: 1 },
  charge: { frames: [4], fps: 1 },
  hurt: { frames: [5], fps: 1 },
  restored: { frames: [6], fps: 1 }
};
const FOOT = [246, 245, 244, 241, 239, 238, 238];
// The socket on the chest of the stunned frame.
const SOCKET = { x: 127, y: 130 };

// The projectile sheet: 64px frames in one row.
const SHOT = 64;
const SHOT_POPUP = 0;
const SHOT_ADAPTER = 2;

const INTRO_TIME = 1.4;
const CHARGE_TIME = 0.7;
const FALL_TIME = 0.6;
const HURT_TIME = 1.1;
const RISE_TIME = 0.8;
const REBOOT_FILL = 2.2;
const REBOOT_TIME = 2.8;
const RESTORED_TIME = 2.4;
// How long the "NOW!" message stays when the boss is stunned.
const NOW_TIME = 2;

// The explanation shown when the fight starts. It stays above the touch buttons.
const BRIEFING = { x: 80, y: 108, w: 800, h: 272 };
const BRIEFING_TITLE = 'B.S.O.D. IS BLOCKING THE SYSTEM!';
const BRIEFING_STEPS = [
  ['1. Watch the warning signs and dodge the ERROR 404', 'and FATAL pop-ups.'],
  ['2. When the boss overheats, it falls down stunned.', 'Grab the golden adapter!'],
  ['3. Touch the boss with the adapter.', '3 hits to reboot the system!']
];
const HOVER_FEET = 300;
const SIDE = 170;
const STUN_SIDE = 170;
const BODY_HALF_W = 55;
const BODY_H = 180;
// Billy must walk this far into the arena before the fight starts and the way back closes.
const ENTER_AT = 150;
const BARRIER_W = 32;
const BARRIER_EDGE = 35;

const POPUP_DRAW = 60;
const POPUP_HIT = 40;
// A new pop-up waits at the top with a warning before it falls.
const POPUP_WARNING = 0.55;
const POPUP_START = 60;
const POPUP_LABELS = ['ERROR 404', 'FATAL'];
const ADAPTER_DRAW = 56;
const ADAPTER_HIT = 56;
// The adapter appears about this far from the boss: not under it, not across the arena.
const ADAPTER_BEST = 300;

function readArena(mapJson) {
  const layer = ((mapJson && mapJson.layers) || []).find((entry) => entry
    && entry.type === 'objectgroup' && String(entry.name).toLowerCase() === BOSS_LAYER);
  const objects = (layer && layer.objects) || [];
  const named = (name) => objects.filter((object) => String(object.name).toLowerCase() === name);
  const area = named('arena')[0];
  if (!area || !(area.width > 0) || !(area.height > 0)) return null;
  const floor = area.y + area.height;
  const respawn = named('respawn')[0] || { x: area.x + ENTER_AT / 2 };
  return {
    x: area.x,
    width: area.width,
    floor,
    respawnX: respawn.x,
    adapterSpots: named('adapter').map(({ x, y }) => ({ x, y }))
  };
}

/** True while the fight is on: the arena is closed and Billy respawns inside it. */
export function bossFighting(boss) {
  return !!boss && boss.state !== 'waiting' && boss.state !== 'done';
}

export function bossDefeated(boss) {
  return !!boss && boss.state === 'done';
}

export function bossRespawnPoint(boss) {
  return { x: boss.arena.respawnX - BILLY_HIT_W / 2, y: boss.arena.floor - BILLY_HIT_H };
}

function setState(boss, state) {
  boss.state = state;
  boss.timer = 0;
}

// Full health, no pop-ups, no adapter.
function refill(boss) {
  boss.hits = 0;
  boss.x = boss.arena.x + boss.arena.width / 2;
  boss.y = HOVER_FEET;
  boss.dir = -1;
  boss.popups = [];
  boss.adapter = null;
  boss.carrying = false;
  boss.spawnTimer = 0;
  boss.spawned = 0;
}

/** Before the fight: the arena is open and the boss floats in it. */
export function resetBoss(boss) {
  if (!boss) return;
  refill(boss);
  setState(boss, 'waiting');
  boss.barrier.active = false;
  boss.checkpoint.active = false;
}

/** After a lost life: the fight starts again with full health. */
export function restartFight(boss) {
  refill(boss);
  setState(boss, 'intro');
}

/** Null when the map has no arena. `addSolid(x, y, width, height)` makes a solid and gives it back. */
export function createBoss(mapJson, addSolid) {
  const arena = readArena(mapJson);
  if (!arena) return null;
  const boss = {
    arena,
    time: 0,
    barrier: addSolid(arena.x + BARRIER_EDGE - BARRIER_W, 0, BARRIER_W, arena.floor),
    checkpoint: { x: arena.respawnX, y: arena.floor, active: false, time: 0 }
  };
  resetBoss(boss);
  return boss;
}

const phaseOf = (boss) => {
  let left = boss.hits;
  return PHASES.find((phase) => (left -= phase.hits) < 0) || PHASES[PHASES.length - 1];
};

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const ease = (t) => t * t * (3 - 2 * t);

function spawnPopup(boss, billy) {
  const { arena } = boss;
  const low = arena.x + 70;
  const high = arena.x + arena.width - 70;
  const last = boss.popups[boss.popups.length - 1];
  // Every third one falls on Billy, so standing still does not work.
  let x = billy.worldX + billy.width / 2;
  if (boss.spawned % 3 !== 0) {
    x = low + Math.random() * (high - low);
    if (last && Math.abs(x - last.x) < 110) x = low + ((x - low + (high - low) / 2) % (high - low));
  }
  boss.popups.push({
    x: clamp(x, low, high),
    y: POPUP_START,
    wait: POPUP_WARNING,
    label: POPUP_LABELS[boss.spawned % POPUP_LABELS.length]
  });
  boss.spawned += 1;
}

// Moves the pop-ups. Returns true when one of them touches Billy.
function updatePopups(boss, dt, billy, speed) {
  let hit = false;
  const half = POPUP_HIT / 2;
  boss.popups = boss.popups.filter((popup) => {
    if (popup.wait > 0) {
      popup.wait -= dt;
      return true;
    }
    popup.y += speed * dt;
    if (billy.worldX < popup.x + half && billy.worldX + billy.width > popup.x - half
      && billy.worldY < popup.y + half && billy.worldY + billy.height > popup.y - half) hit = true;
    return popup.y + half < boss.arena.floor;
  });
  return hit;
}

function placeAdapter(boss, stunX) {
  if (boss.carrying) return null;
  const spots = boss.arena.adapterSpots;
  if (spots.length === 0) {
    const side = stunX > boss.arena.x + boss.arena.width / 2 ? -1 : 1;
    return { x: stunX + side * ADAPTER_BEST, y: boss.arena.floor - 40 };
  }
  const score = (spot) => Math.abs(Math.abs(spot.x - stunX) - ADAPTER_BEST);
  return spots.reduce((best, spot) => (score(spot) < score(best) ? spot : best));
}

function touches(billy, x, y, halfW, halfH) {
  return billy.worldX < x + halfW && billy.worldX + billy.width > x - halfW
    && billy.worldY < y + halfH && billy.worldY + billy.height > y - halfH;
}

/**
 * One step of the fight. Returns what happened in it:
 * 'start', 'charge', 'hurtBilly', 'pickup', 'hit', 'reboot', 'restored', 'done'.
 */
export function updateBoss(boss, dt, billy) {
  const events = [];
  if (!boss || !(dt > 0)) return events;
  const { arena } = boss;
  const phase = phaseOf(boss);
  boss.time += dt;
  boss.timer += dt;
  boss.checkpoint.time += dt;

  if (boss.state === 'waiting') {
    reachCheckpoint(boss.checkpoint, billy);
    if (billy.worldX + billy.width / 2 >= arena.x + ENTER_AT) {
      boss.barrier.active = true;
      setState(boss, 'intro');
      events.push('start');
    }
    return events;
  }

  if (updatePopups(boss, dt, billy, phase.popupSpeed)) events.push('hurtBilly');

  if (boss.carrying === false && boss.adapter
    && touches(billy, boss.adapter.x, boss.adapter.y, ADAPTER_HIT / 2, ADAPTER_HIT / 2)) {
    boss.adapter = null;
    boss.carrying = true;
    events.push('pickup');
  }

  const floorFeet = arena.floor + 4;
  switch (boss.state) {
    case 'intro':
      if (boss.timer >= INTRO_TIME) setState(boss, 'hover');
      break;

    case 'hover': {
      boss.x += boss.dir * phase.speed * dt;
      if (boss.x <= arena.x + SIDE) boss.dir = 1;
      if (boss.x >= arena.x + arena.width - SIDE) boss.dir = -1;
      boss.x = clamp(boss.x, arena.x + SIDE, arena.x + arena.width - SIDE);
      boss.y = HOVER_FEET + Math.sin(boss.time * 2.4) * 8;
      if (boss.timer >= phase.hoverTime) {
        setState(boss, 'charge');
        events.push('charge');
      }
      break;
    }

    case 'charge':
      if (boss.timer >= CHARGE_TIME) {
        setState(boss, 'attack');
        boss.spawned = 0;
        boss.spawnTimer = phase.popupEvery;
      }
      break;

    case 'attack':
      boss.spawnTimer += dt;
      if (boss.timer < phase.attackTime && boss.spawnTimer >= phase.popupEvery) {
        boss.spawnTimer = 0;
        spawnPopup(boss, billy);
      }
      // It overheats when the last pop-up is gone, so the way to the adapter is free.
      if (boss.timer >= phase.attackTime && boss.popups.length === 0) {
        boss.fromY = boss.y;
        boss.x = clamp(boss.x, arena.x + STUN_SIDE, arena.x + arena.width - STUN_SIDE);
        boss.adapter = placeAdapter(boss, boss.x);
        setState(boss, 'fall');
      }
      break;

    case 'fall':
      boss.y = boss.fromY + (floorFeet - boss.fromY) * Math.min(1, boss.timer / FALL_TIME) ** 2;
      if (boss.timer >= FALL_TIME) setState(boss, 'stunned');
      break;

    case 'stunned':
      if (boss.carrying && touches(billy, boss.x, boss.y - BODY_H / 2, BODY_HALF_W, BODY_H / 2)) {
        boss.carrying = false;
        boss.hits += 1;
        setState(boss, 'hurt');
        events.push('hit');
      } else if (boss.timer >= phase.stunTime) {
        boss.adapter = null;
        setState(boss, 'rise');
      }
      break;

    case 'hurt':
      if (boss.timer < HURT_TIME) break;
      if (boss.hits >= TOTAL_HITS) {
        boss.popups = [];
        setState(boss, 'reboot');
        events.push('reboot');
      } else {
        setState(boss, 'rise');
      }
      break;

    case 'rise':
      boss.y = floorFeet + (HOVER_FEET - floorFeet) * ease(Math.min(1, boss.timer / RISE_TIME));
      if (boss.timer >= RISE_TIME) setState(boss, 'hover');
      break;

    case 'reboot':
      if (boss.timer >= REBOOT_TIME) {
        setState(boss, 'restored');
        events.push('restored');
      }
      break;

    case 'restored':
      if (boss.timer >= RESTORED_TIME) {
        setState(boss, 'done');
        boss.barrier.active = false;
        events.push('done');
      }
      break;

    default:
      break;
  }
  return events;
}

function ready(image) {
  return !!(image && image.width > 0 && image.height > 0);
}

function poseOf(state) {
  if (state === 'attack') return POSES.attack;
  if (state === 'charge') return POSES.charge;
  if (state === 'fall' || state === 'stunned') return POSES.stunned;
  if (state === 'hurt') return POSES.hurt;
  if (state === 'reboot' || state === 'restored') return POSES.restored;
  return POSES.idle;
}

function outlined(ctx, text, x, y, size, color) {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.lineWidth = Math.max(4, size / 6);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#07111a';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawShot(ctx, image, frame, x, y, size) {
  if (ready(image)) ctx.drawImage(image, frame * SHOT, 0, SHOT, SHOT, x - size / 2, y - size / 2, size, size);
}

function drawBarrier(ctx, boss) {
  const x = boss.arena.x + BARRIER_EDGE - 6;
  const glow = 0.55 + 0.25 * Math.sin(boss.time * 6);
  ctx.fillStyle = `rgba(255, 77, 94, ${glow * 0.3})`;
  // From the top of the screen, which upright is above the map.
  ctx.fillRect(x - 8, -view.top, 14, boss.arena.floor + view.top);
  ctx.fillStyle = `rgba(255, 77, 94, ${glow})`;
  ctx.fillRect(x - 2, -view.top, 3, boss.arena.floor + view.top);
}

function drawBody(ctx, boss, image) {
  if (boss.state === 'done' || !ready(image)) return;
  const pose = poseOf(boss.state);
  const frame = pose.frames[Math.floor(boss.time * pose.fps) % pose.frames.length];
  const scale = SIZE / FRAME;
  const left = boss.x - SIZE / 2;
  const top = boss.y - FOOT[frame] * scale;
  ctx.save();
  if (boss.state === 'restored') ctx.globalAlpha = Math.max(0, 1 - boss.timer / RESTORED_TIME);
  // It blinks while it takes a hit, and shakes while it charges.
  else if (boss.state === 'hurt' && Math.floor(boss.timer * 10) % 2 === 1) ctx.globalAlpha = 0.45;
  const shake = boss.state === 'charge' || boss.state === 'reboot' ? Math.sin(boss.time * 50) * 3 : 0;
  ctx.drawImage(image, (frame % COLUMNS) * FRAME, Math.floor(frame / COLUMNS) * FRAME, FRAME, FRAME,
    left + shake, top, SIZE, SIZE);
  ctx.restore();

  if (boss.state === 'charge') outlined(ctx, '!', boss.x, top - 2, 36, '#ff4d5e');
  if (boss.state === 'stunned') {
    const x = left + SOCKET.x * scale;
    const y = top + SOCKET.y * scale;
    const radius = 30 + 5 * Math.sin(boss.time * 9);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffd34d';
    ctx.stroke();
  }
}

function drawPopups(ctx, boss, image) {
  for (const popup of boss.popups) {
    if (popup.wait > 0) {
      // Where the next one will fall.
      ctx.fillStyle = 'rgba(255, 77, 94, 0.14)';
      ctx.fillRect(popup.x - POPUP_HIT / 2, popup.y, POPUP_HIT, boss.arena.floor - popup.y);
      ctx.fillStyle = 'rgba(255, 77, 94, 0.75)';
      ctx.fillRect(popup.x - POPUP_HIT / 2, boss.arena.floor - 6, POPUP_HIT, 6);
      if (Math.floor(popup.wait * 10) % 2 === 0) outlined(ctx, '⚠', popup.x, popup.y + 20, 30, '#ffd34d');
      continue;
    }
    drawShot(ctx, image, SHOT_POPUP, popup.x, popup.y, POPUP_DRAW);
    ctx.font = `700 15px ${FONT}`;
    const width = ctx.measureText(popup.label).width + 12;
    ctx.fillStyle = '#ff4d5e';
    ctx.fillRect(popup.x - width / 2, popup.y + 20, width, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(popup.label, popup.x, popup.y + 31);
  }
}

function drawAdapter(ctx, boss, image, billy) {
  if (boss.carrying) {
    drawShot(ctx, image, SHOT_ADAPTER, billy.worldX + billy.width / 2, billy.worldY - 14, 40);
    return;
  }
  if (!boss.adapter) return;
  const { x, y } = boss.adapter;
  const bob = Math.sin(boss.time * 4) * 5;
  ctx.beginPath();
  ctx.arc(x, y + bob, 32 + 4 * Math.sin(boss.time * 8), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 211, 77, 0.3)';
  ctx.fill();
  drawShot(ctx, image, SHOT_ADAPTER, x, y + bob, ADAPTER_DRAW);
  outlined(ctx, '▼', x, y + bob - 46, 22, '#ffd34d');
}

/** The part of the fight that moves with the camera. `images` has `sheet` and `projectiles`. */
export function drawBoss(ctx, boss, images, billy, explaining) {
  if (!boss || !images) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Behind the explanation its CHECKPOINT message would show only in part. It plays after.
  drawCheckpoint(ctx, explaining ? { ...boss.checkpoint, time: 1000 } : boss.checkpoint);
  if (bossFighting(boss)) drawBarrier(ctx, boss);
  drawBody(ctx, boss, images.sheet);
  drawPopups(ctx, boss, images.projectiles);
  if (billy && billy.visible !== false) drawAdapter(ctx, boss, images.projectiles, billy);
  ctx.restore();
}

function drawHealth(ctx, boss) {
  const width = isPortrait() ? 320 : 360;
  const left = (view.w - width) / 2;
  const block = width / TOTAL_HITS;
  outlined(ctx, NAME, view.w / 2, 24, 24, '#e7fff2');
  ctx.fillStyle = 'rgba(7, 17, 26, 0.85)';
  ctx.fillRect(left - 4, 40, width + 8, 22);
  for (let i = 0; i < TOTAL_HITS; i++) {
    ctx.fillStyle = i < TOTAL_HITS - boss.hits ? '#ff4d5e' : 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(left + i * block + 2, 44, block - 4, 14);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(231, 255, 242, 0.8)';
  ctx.strokeRect(left - 4, 40, width + 8, 22);
}

// The same explanation on a narrow picture: the lines are wrapped to its width.
function drawPortraitBriefing(ctx, time) {
  const width = view.w - 16;
  ctx.fillStyle = 'rgba(7, 17, 26, 0.97)';
  ctx.fillRect(8, 66, width, 468);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
  ctx.strokeRect(8, 66, width, 468);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = `700 26px ${FONT}`;
  ctx.fillStyle = '#ff4d5e';
  let y = 96;
  for (const line of wrapText(ctx, BRIEFING_TITLE, width - 24)) {
    ctx.fillText(line, view.w / 2, y);
    y += 30;
  }

  ctx.textAlign = 'left';
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = '#e7fff2';
  BRIEFING_STEPS.forEach((parts, i) => {
    y += 12;
    // The number stays at the left, and every line starts under the text.
    const text = parts.join(' ').slice(3);
    ctx.fillText(`${i + 1}.`, 22, y);
    for (const line of wrapText(ctx, text, width - 66)) {
      ctx.fillText(line, 56, y);
      y += 24;
    }
  });

  ctx.textAlign = 'center';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillStyle = `rgba(255, 211, 77, ${0.75 + 0.25 * Math.sin(time * 5)})`;
  ctx.fillText('Press Jump to start', view.w / 2, 510);
}

function drawReboot(ctx, boss) {
  const value = Math.min(1, boss.timer / REBOOT_FILL);
  // 460 wide, or the width of an upright picture.
  const width = Math.min(460, view.w - 20);
  const left = (view.w - width) / 2;
  ctx.fillStyle = 'rgba(8, 40, 120, 0.9)';
  ctx.fillRect(left, 20 + (isPortrait() ? 60 : 0), width, 140);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e7fff2';
  const top = isPortrait() ? 80 : 20;
  ctx.strokeRect(left, top, width, 140);
  outlined(ctx, `REBOOTING... ${Math.floor(value * 100)}%`, view.w / 2, top + 46, isPortrait() ? 30 : 38, '#ffffff');
  ctx.strokeRect(left + 30, top + 88, width - 60, 30);
  ctx.fillStyle = '#e7fff2';
  ctx.fillRect(left + 35, top + 93, (width - 70) * value, 20);
}

/** The panel that explains the fight, in screen coordinates. `time` makes the last line pulse. */
export function drawBossBriefing(ctx, time) {
  const { x, y, w, h } = BRIEFING;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  if (isPortrait()) {
    ctx.translate(0, view.mid);
    drawPortraitBriefing(ctx, time);
    ctx.restore();
    return;
  }
  ctx.fillStyle = 'rgba(7, 17, 26, 0.96)';
  ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(61, 255, 154, 0.75)';
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillStyle = '#ff4d5e';
  ctx.fillText(BRIEFING_TITLE, view.w / 2, y + 34);

  ctx.textAlign = 'left';
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = '#e7fff2';
  BRIEFING_STEPS.forEach(([first, second], i) => {
    const top = y + 76 + i * 56;
    ctx.fillText(first, x + 44, top);
    // The second line starts under the text, not under the number.
    ctx.fillText(second, x + 44 + ctx.measureText('1. ').width, top + 25);
  });

  ctx.textAlign = 'center';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillStyle = `rgba(255, 211, 77, ${0.75 + 0.25 * Math.sin(time * 5)})`;
  ctx.fillText('Press Jump to start', view.w / 2, y + h - 24);
  ctx.restore();
}

// Upright the arena is wider than the picture: an arrow at the edge tells where to go.
function drawPointer(ctx, camera, x, y, label, color) {
  const at = x - camera.x;
  if (at >= 0 && at <= view.w) return;
  const right = at > view.w;
  ctx.textAlign = right ? 'right' : 'left';
  outlined(ctx, right ? `${label} ▶` : `◀ ${label}`, right ? view.w - 8 : 8, y - camera.y, 20, color);
  ctx.textAlign = 'center';
}

function drawPointers(ctx, boss, camera, goal) {
  if (boss.adapter && !boss.carrying) drawPointer(ctx, camera, boss.adapter.x, boss.adapter.y, 'ADAPTER', '#ffd34d');
  if (bossFighting(boss) && boss.state !== 'reboot' && boss.state !== 'restored') {
    drawPointer(ctx, camera, boss.x, 200, NAME, '#ff4d5e');
  }
  if (goal) drawPointer(ctx, camera, goal.x, goal.y, 'GOAL', '#3dff9a');
}

/** The health bar and the messages, in screen coordinates. */
export function drawBossHud(ctx, boss, camera, goal) {
  if (!boss || boss.state === 'waiting') return;
  if (isPortrait() && camera) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawPointers(ctx, boss, camera, goal);
    ctx.restore();
  }
  if (!bossFighting(boss)) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (boss.state === 'reboot') drawReboot(ctx, boss);
  else if (boss.state === 'restored') {
    outlined(ctx, 'SYSTEM RESTORED!', view.w / 2, 110, isPortrait() ? 36 : 52, '#3dff9a');
  } else {
    const portrait = isPortrait();
    // Name at y 24 and bar under it: moved down when held upright.
    ctx.save();
    if (portrait) ctx.translate(0, PORTRAIT_HEALTH_Y - 24);
    drawHealth(ctx, boss);
    ctx.restore();
    const hint = (text, y, size, color) => outlined(ctx, text, view.w / 2,
      portrait ? PORTRAIT_HINT_Y : y, portrait ? 24 : size, color);
    if (boss.state === 'intro') hint(`${NAME} DETECTED!`, 100, 30, '#ff4d5e');
    else if (boss.carrying && (boss.state === 'fall' || boss.state === 'stunned')) {
      hint('PLUG IT INTO THE BOSS!', 92, 26, '#ffd34d');
    } else if (boss.state === 'stunned' && boss.timer < NOW_TIME) {
      hint('NOW! Grab the adapter!', 96, 34, '#ffd34d');
    } else if (boss.state === 'charge' || boss.state === 'attack') {
      hint('DODGE THE ERRORS!', 92, 24, '#ffffff');
    }
  }
  ctx.restore();
}
