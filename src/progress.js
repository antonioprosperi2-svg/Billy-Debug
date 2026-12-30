import { LEVELS, TESTING, UNLOCKED_BY_ADDRESS } from './levels.js';

const SAVE_KEY = 'billy.debug';
// Up to 0.1.48 only the number of completed levels was saved, under this key.
const OLD_KEY = 'billy-debug-cleared';
const BIT_POINTS = 10;

let cleared = 0;
// Scene name -> { bits, total }: the most bits collected in one run of that level, and
// how many it has. `total` is 0 when it is not known yet, as after an old save.
const best = new Map();
// The total score. It never goes down.
let score = 0;

// Test links keep their own progress, and it starts again when the tab is closed.
function storage() {
  return TESTING ? sessionStorage : localStorage;
}

// Keeps the better of what is in memory and the result given.
function keepBest(scene, bits, total) {
  const known = best.get(scene) || { bits: 0, total: 0 };
  best.set(scene, {
    bits: Math.max(known.bits, Number.isInteger(bits) ? bits : 0),
    total: Number.isInteger(total) && total > 0 ? total : known.total
  });
}

function sumOfBest() {
  let count = 0;
  for (const result of best.values()) count += result.bits;
  return count * BIT_POINTS;
}

// Adds what is saved to what is in memory. Another tab may have saved more.
function read() {
  try {
    const old = Number(storage().getItem(OLD_KEY));
    if (Number.isInteger(old) && old > cleared) cleared = old;
    const saved = JSON.parse(storage().getItem(SAVE_KEY)) || {};
    if (Number.isInteger(saved.cleared) && saved.cleared > cleared) cleared = saved.cleared;
    for (const [scene, result] of Object.entries(saved.best || {})) {
      if (result) keepBest(scene, result.bits, result.total);
    }
    // Up to 0.1.58 every collected bit was saved. Only how many there were counts now.
    for (const [scene, ids] of Object.entries(saved.bits || {})) {
      if (Array.isArray(ids)) keepBest(scene, ids.length, 0);
    }
    if (Number.isInteger(saved.score) && saved.score > score) score = saved.score;
  } catch (error) {
    // Private mode can block storage. Progress then lasts for this visit.
  }
  score = Math.max(score, sumOfBest());
}

function save() {
  read();
  try {
    const results = [...best].map(([scene, { bits, total }]) => [scene, { bits, total, score: bits * BIT_POINTS }]);
    storage().setItem(SAVE_KEY, JSON.stringify({ cleared, best: Object.fromEntries(results), score }));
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

/** The best result of a level as `{ bits, total }`, or null when it has none. */
export function bestResult(scene) {
  return best.get(scene) || null;
}

/** Saves the bits of a run, if they beat the best of the level. */
export function recordResult(scene, bits, total) {
  const known = best.get(scene);
  if (known && known.bits >= bits && known.total === total) return;
  keepBest(scene, bits, total);
  save();
}

/** The sum of the best result of each level. Playing a level again cannot add the same bits twice. */
export function totalScore() {
  return score;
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
