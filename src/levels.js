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
 */
export const LEVELS = [
  {
    scene: 'level-one',
    name: 'BOOT SEQUENCE',
    map: 'livell1.json',
    background: 'bg-level1.png',
    enemies: 'enemies-level1.png',
    music: 'music-level1',
    intro: [
      "Boot sequence started. I'm Billy Debug!",
      'Collect every code bit on the way.',
      "Watch out for the pits. Let's fix some bugs!"
    ]
  }
];
