import { LEVELS, TESTING, UNLOCKED_BY_ADDRESS } from './levels.js';

const PROGRESS_KEY = 'billy-debug-cleared';
let cleared = 0;

// Test links keep their own progress, and it starts again when the tab is closed.
function storage() {
  return TESTING ? sessionStorage : localStorage;
}

/** How many levels, counted from the first, have been completed. */
export function clearedLevels() {
  try {
    const saved = Number(storage().getItem(PROGRESS_KEY));
    if (Number.isInteger(saved) && saved > cleared) cleared = saved;
  } catch (error) {
    // Private mode can block storage. Progress then lasts for this visit.
  }
  return cleared;
}

export function recordCleared(levelIndex) {
  if (levelIndex + 1 <= clearedLevels()) return;
  cleared = levelIndex + 1;
  try {
    storage().setItem(PROGRESS_KEY, String(cleared));
  } catch (error) {
    // Same as above: the value in memory is enough for this visit.
  }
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
