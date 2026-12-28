import { LEVELS, TESTING, UNLOCKED_BY_ADDRESS } from './levels.js';

const SAVE_KEY = 'billy.debug';
// Up to 0.1.48 only the number of completed levels was saved, under this key.
const OLD_KEY = 'billy-debug-cleared';
const BIT_POINTS = 10;

let cleared = 0;
// Scene name -> ids of the bits collected in that level. The score comes from here,
// so the same bit can never give points twice.
const bits = new Map();

// Test links keep their own progress, and it starts again when the tab is closed.
function storage() {
  return TESTING ? sessionStorage : localStorage;
}

function addBits(scene, ids) {
  if (!bits.has(scene)) bits.set(scene, new Set());
  for (const id of ids) bits.get(scene).add(id);
}

// Adds what is saved to what is in memory. Another tab may have saved more.
function read() {
  try {
    const old = Number(storage().getItem(OLD_KEY));
    if (Number.isInteger(old) && old > cleared) cleared = old;
    const saved = JSON.parse(storage().getItem(SAVE_KEY)) || {};
    if (Number.isInteger(saved.cleared) && saved.cleared > cleared) cleared = saved.cleared;
    for (const [scene, ids] of Object.entries(saved.bits || {})) {
      if (Array.isArray(ids)) addBits(scene, ids);
    }
  } catch (error) {
    // Private mode can block storage. Progress then lasts for this visit.
  }
}

function save() {
  read();
  try {
    const saved = { cleared, bits: Object.fromEntries([...bits].map(([scene, ids]) => [scene, [...ids]])) };
    storage().setItem(SAVE_KEY, JSON.stringify(saved));
  } catch (error) {
    // Same as above: the values in memory are enough for this visit.
  }
}

/** How many levels, counted from the first, have been completed. */
export function clearedLevels() {
  read();
  return cleared;
}

export function recordCleared(levelIndex) {
  if (levelIndex + 1 <= clearedLevels()) return;
  cleared = levelIndex + 1;
  save();
}

/** True when this bit was already collected, in this visit or in an earlier one. */
export function isBitCollected(scene, id) {
  return bits.has(scene) && bits.get(scene).has(id);
}

export function recordBit(scene, id) {
  if (isBitCollected(scene, id)) return;
  addBits(scene, [id]);
  save();
}

/** Points from all levels. */
export function totalScore() {
  let count = 0;
  for (const ids of bits.values()) count += ids.size;
  return count * BIT_POINTS;
}

/** The last open level: the next one to play, or the last one when all are completed. */
export function nextLevel() {
  let index = 0;
  while (isUnlocked(index + 1)) index += 1;
  return index;
}

export function isUnlocked(levelIndex) {
  if (levelIndex >= LEVELS.length) return false;
  return levelIndex <= clearedLevels() || levelIndex < UNLOCKED_BY_ADDRESS;
}

read();
