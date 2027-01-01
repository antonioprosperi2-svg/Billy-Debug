// Billy has five bugs to fix, one at the end of each level.
export const BUG_TOTAL = 5;

/**
 * The levels in play order. To add one, put its files in place and add an entry:
 * - scene: unique scene name
 * - name: shown next to the level number
 * - map: Tiled JSON file in maps/
 * - background, enemies: image files in assets/
 * - music: track in assets/audio/, without the extension (.ogg and .mp3 are both needed)
 * - intro: optional lines Billy says when the level first opens
 * - doubleJump: true lets Billy jump once more in the air
 * - boss: optional boss art, `sheet` and `projectiles` in assets/. The map says where the arena is.
 * - draft: true hides an unfinished level from players. To try it, open the game with
 *   ?test=1 (all levels in order, from the first) or ?level=2 (Play starts from that level).
 */
const ALL_LEVELS = [
  {
    scene: 'level-one',
    name: 'BOOT SEQUENCE',
    map: 'livell1.json',
    background: 'bg-green-C.webp',
    enemies: 'enemies-level1.png',
    music: 'music-level1',
    doubleJump: true,
    intro: [
      "Boot sequence started. I'm Billy Debug!",
      'Press jump again in the air to double jump!',
      'Collect every code bit on the way.',
      "Watch out for the pits. Let's fix some bugs!"
    ]
  },
  {
    scene: 'level-two',
    name: 'CRYSTAL PEAKS',
    map: 'livell2.json',
    background: 'bg-level2.webp',
    enemies: 'enemies-level2.png',
    music: 'music-level1',
    doubleJump: true,
    intro: [
      'Welcome to Crystal Peaks!',
      'Use your double jump to reach the high platforms.'
    ]
  },
  {
    scene: 'level-three',
    name: 'CLOUD SERVER',
    map: 'livell3.json',
    background: 'bg-level3.webp',
    enemies: 'enemies-level3.png',
    music: 'music-level1',
    doubleJump: true,
    intro: [
      'Connected to the cloud!',
      'Careful, there is nothing under the servers.'
    ]
  },
  {
    scene: 'level-four',
    name: 'DATA VOLCANO',
    map: 'livell4.json',
    background: 'bg-level4.webp',
    enemies: 'enemies-level4.png',
    music: 'music-level1',
    doubleJump: true,
    intro: [
      'Warning: the Data Volcano is overheating!',
      'Mind the gaps and keep moving.'
    ]
  },
  {
    scene: 'level-five',
    name: 'SYSTEM FORTRESS',
    map: 'livell5.json',
    background: 'bg-level5.webp',
    enemies: 'enemies-level5.png',
    boss: { sheet: 'boss-bsod.png', projectiles: 'boss-projectiles.png' },
    music: 'music-level1',
    doubleJump: true,
    intro: [
      'The System Fortress: the last bug hides here.',
      'When it overheats, plug an adapter into it!'
    ]
  },
  {
    scene: 'world2-level1',
    name: 'ROUTER GATE',
    map: 'world2-1.json',
    background: 'bg-world2-1.webp',
    enemies: 'enemies-world2-1.png',
    music: 'music-world2-level1',
    doubleJump: true,
    draft: true,
    intro: [
      'Connection established. Welcome to the Network!',
      'Watch out for corrupted data packets.'
    ]
  }
];

const params = new URLSearchParams(window.location.search);
const testAll = params.get('test') === '1';
const requested = Number(params.get('level'));
const testLevel = Number.isInteger(requested) && requested >= 1 && requested <= ALL_LEVELS.length
  ? requested
  : 0;

// Players do not get drafts. The address can ask for all of them, or for those up to one level.
export const LEVELS = ALL_LEVELS.filter((level, i) => !level.draft || testAll || i < testLevel);

export const TESTING = testAll || testLevel > 0;
// With ?level=2 the levels up to that one are open, and Play goes straight to it.
export const UNLOCKED_BY_ADDRESS = testLevel;
// Where Play goes. Without a test level, title.js skips the map until a level is completed.
export const START_SCENE = testLevel ? LEVELS[testLevel - 1].scene : 'world-map';
