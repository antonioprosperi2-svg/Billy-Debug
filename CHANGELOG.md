# Changelog

All notable changes to Billy Debug are documented in this file.

The format is based on Keep a Changelog, and this project follows Semantic Versioning.

## [0.1.67] - 2026-12-31

### Added

- Level 01 enemies have 6 walking frames and "hit" and "defeated" poses.
- Animated bits and checkpoint terminals, and effects for jumps, landings and hits.
- Green Zone environment art for Level 01 (`tileset-green.png`, `objects-green.png`), free CraftPix.net assets adapted for Billy Debug. The level does not use them yet. See `assets/LEGGIMI.txt`.

## [0.1.66] - 2026-12-31

### Added

- A level can have more than one checkpoint: each point called `checkpoint` in the Tiled map is a terminal, and after losing a life Billy starts again from the last one he reached. A map without any still gets one near the middle.

## [0.1.65] - 2026-12-31

### Changed

- BeeEngine 2.16.0. The engine now handles ledge corners and flush landings itself, and the game's own workarounds in `src/level.js` are gone.

## [0.1.64] - 2026-12-31

### Added

- Level 06, Router Gate, the first level of chapter 2, "Inside the Network", as a draft: players do not see it. It uses the world 2 files: `maps/world2-1.json` (a short starting layout), `tileset-world2-1.png`, `bg-world2-1.webp`, `enemies-world2-1.png` and `music-world2-level1`.

## [0.1.63] - 2026-12-30

### Added

- A GameMonetize build: `npm run build:portal` also makes `dist/billy-debug-gamemonetize.zip`, with `index.html` at its root. It loads the GameMonetize HTML5 SDK and asks for an ad when Play is pressed on the title screen, when a level is finished and on Game Over. Game and sound stop while the ad is shown, and the game still works if the SDK cannot load. English only. The website and the Yandex build do not load it.
- A GamePix build: `npm run build:portal` also makes `dist/billy-debug-gamepix.zip`. It loads the GamePix SDK v3, reports loading and game start, and asks for an ad when a level is finished and on Game Over. As GamePix requires, a phone held upright shows the game instead of "Turn your phone sideways", and a click outside the game does not pause it. English only. The website and the other builds are not changed.

### Changed

- The zips of the portal builds hold only web files: the engine is in `lib/`, with no `node_modules` folder and no LICENSE file.

## [0.1.62] - 2026-12-30

### Added

- On Yandex Games the game is in Russian or Italian when the SDK reports that language, and in English otherwise. The website stays in English.

## [0.1.61] - 2026-12-30

### Added

- The portal build uses the Yandex Games SDK: it signals that the game is ready, reports when a level is being played, and stops game and sound when Yandex asks for a pause. The game still works if the SDK cannot load. The website page does not load it.
- `npm run build:portal` also makes `dist/billy-debug-yandex.zip`, with `index.html` at its root.

## [0.1.60] - 2026-12-30

### Added

- A portal build for game portals: `npm run build:portal` makes `dist/portal/`, ready to zip, with only the files needed to play. Its page shows only the game, as large as the window allows in 16:9, centred on black, without scrolling; a phone held upright still shows "Turn your phone sideways". The website page is unchanged.

## [0.1.59] - 2026-12-30

### Changed

- Every run of a level starts with all bits, power-ups and pickups in place: from the level map, from the clear screen, and with Retry or Restart level. A lost life and the checkpoint work as before.
- Only the best result of each level is saved, and the total score is their sum. It never goes down.
- Old saves keep their unlocked levels and score; their saved bits become the best result of each level.

### Added

- The level map shows the best result under each level.

### Fixed

- A level played again was empty, because collected bits were saved forever ([#33](https://github.com/antonioprosperi2-svg/Billy-Debug/issues/33)).

## [0.1.58] - 2026-12-30

### Removed

- The upright (portrait) mode of 0.1.55 and 0.1.56, with its narrow camera, buttons and layouts. Billy Debug is played sideways, as its levels were designed.

### Changed

- A phone held upright shows the "Turn your phone sideways" page again, and the installed app opens in landscape (`orientation: landscape`).

## [0.1.57] - 2026-12-30

### Changed

- Levels 02 to 05 are no longer drafts: players can reach them by finishing the level before.

### Fixed

- System Fortress is level 5 again: with only its draft flag removed, it showed up as level 2.

## [0.1.56] - 2026-12-30

### Changed

- Held upright, the game fills the whole screen inside the safe areas, with no empty band. The map sits at the bottom and the sky continues above it.
- The upright left, right and jump buttons are smaller, semi-transparent and lie over the bottom corners of the game, with the same size on every phone.
- Upright, the boss bar, boss messages and dialogues are under the HUD, and menus are centred on the screen.
- Sideways phones and PCs are unchanged.

## [0.1.55] - 2026-12-30

### Added

- The game is fully playable on a phone held upright. The camera shows a narrower view (the full map height and about 400 px of its width), so the game takes about 60% of the screen, and it looks further ahead in the running direction. Large left, right and jump buttons are right under it, and small pause/home and mute buttons are in its top corners.
- Upright, the title screen, level map, pause menu, Game Over, level clear screen, dialogues, HUD, boss bar, boss explanation and messages have their own narrow layout. In the boss fight an arrow at the edge points to the boss, the adapter or the goal when they are out of view.

### Changed

- The "Turn your phone sideways" page is gone, and the installed app no longer forces landscape (`orientation: any`).
- Upright, a touch on the game does not ask for fullscreen. Sideways phones and PCs are unchanged.

## [0.1.54] - 2026-12-29

### Added

- Level 05, System Fortress, as a draft and the last level of world 1: a new Tiled map (`maps/livell5.json`) with its own background, tiles and enemies, 20 bits, a checkpoint, a boss arena and the goal. Players do not see it yet; open the game with `?test=1` or `?level=5`.
- Boss fight against B.S.O.D. (phase 1): it floats over the arena, rains ERROR 404 and FATAL pop-ups, then overheats and stays stunned for 4 seconds. Plugging the golden adapter into it takes 1 of its 3 health points. After the third hit the system reboots and the goal appears.
- A lost life in the fight restarts Billy at the arena checkpoint with the boss at full health.
- When the fight starts, the game stops and a panel explains how to beat the boss; Jump (keyboard or touch button) starts it. It does not come back after a lost life, only after Game Over, Retry or Restart level.
- "NOW! Grab the adapter!" appears for 2 seconds every time the boss is stunned.

## [0.1.53] - 2026-12-29

### Changed

- A rectangle in the `glitch` layer drawn over ground tiles now turns those tiles into a glitch platform: they flicker, lose their collision, and come back. Over empty space it still adds a platform.
- A terminal fixes only the glitch platform nearest to it.
- The flicker is stronger, with a white flash, a wider color split, and a clearer outline while the platform is off.

## [0.1.52] - 2026-12-29

### Added

- Glitch platforms: every rectangle in a Tiled object layer called `glitch`. They are solid, then flicker as a warning, then switch off, and repeat.
- Terminals: every point in an object layer called `terminal` is a screen with a red "404". Touching it turns it green with "200 OK", shows "BUG FIXED!", and keeps the glitch platforms to its right, up to the next terminal, solid until a new run.
- A glitch platform takes the position and size of its Tiled rectangle (layer offset included, snapped to the 32 px grid) and is built with the level's own island tiles, with flicker and color split until fixed.
- All four maps have both layers, ready to draw in.

No map has a glitch platform yet; levels without these objects play as before.

## [0.1.51] - 2026-12-28

### Added

- Level 04, Data Volcano, as a draft: a starter Tiled map (`maps/livell4.json`) with its own background, tiles and enemies, 30 bits, a metal bridge, one Energy Core and the goal. Players do not see it yet; open the game with `?test=1` or `?level=4`.


## [0.1.50] - 2026-12-28

### Added

- Loading bar on the title screen, from 0% to 100%, in the place of the Play button. It follows the files really downloaded, and Play appears as soon as they are ready.
- "Powered by BeeEngine" at the bottom of the title screen.

### Changed

- The title screen shows as soon as the page opens, while the game is still downloading.
- An image that cannot load no longer stops the game from starting. If Billy's own image is missing, the level map can load it again.

### Fixed

- The title music no longer keeps playing under the level music when a phone is slow to give the sound back after the player returns to the page.

## [0.1.49] - 2026-12-28

### Added

- Checkpoint: a terminal near the middle of each level lights up when Billy goes past it. After losing a life he starts again from there. A point called `checkpoint` in the Tiled map sets the place. Without one, the game picks safe ground near the middle.
- Total score, shown next to the bit counter and on the level clear screen: 10 points for each bit, added up across levels and saved in the browser.

### Changed

- Collected bits stay collected after losing a life, Retry, or closing the game. The same bit gives points only once.
- Progress is now saved under `billy.debug`. Levels already completed are kept.

## [0.1.48] - 2026-12-28

### Changed

- The Game Over screen no longer leads back to the title. Its menu offers Retry, which restarts the level with 3 lives, and Level map, which keeps the unlocked levels.
- On the Game Over screen the arrows choose, Enter and Space confirm, and Esc opens the map. The phone buttons are hidden there.
- After the player comes back to the page, the music waits a moment and fades in slowly, to avoid crackling on phones.

## [0.1.47] - 2026-12-28

### Fixed

- The music no longer plays in the background when the player leaves the page: Home button, screen off, another tab or another app (#32). It starts again when the player comes back, unless the game is muted.

### Added

- When the player leaves during a level, or the window loses focus, the pause menu opens. The level goes on only from Continue (#32).

### Changed

- Billy can double jump from Level 01, and his intro lines explain it.
- New Level 01 map.

## [0.1.46] - 2026-12-27

### Changed

- The page tagline no longer says that the wrench comes later (#26).
- With no completed levels, Play opens Level 01 directly. Once a level is completed, it opens the level map as before (#31).

## [0.1.45] - 2026-12-27

### Changed

- Levels load only when they are needed (#30). At startup the game downloads the shared files and the next level to play. The map loads the other levels when they are chosen, with a loading message, and never downloads the same level or shared level file twice.
- Sounds no longer hold the game back: after 4 seconds the game or the level starts without them. Music and effects that arrive later are used as soon as they are ready.

### Added

- If a level cannot be loaded, the map says so and the player can try again. The rest of the game keeps working.

## [0.1.44] - 2026-12-27

### Changed

- The Level 01 background is now a WebP image: 88 KB instead of 485 KB, at the same size (#29).

### Removed

- `assets/bg-level1.png`, no longer used.

## [0.1.43] - 2026-12-26

### Added

- Level map: Play now opens a map with five levels. Completed levels and the next one can be played, the others are locked. Completing a level unlocks the next, and the browser remembers it.

### Changed

- On the level clear screen, Next opens the level map and is always shown.

## [0.1.42] - 2026-12-26

### Added

- Test link: open the game with `?test=1` to play all levels in order from the first, drafts included. Players still see only the finished levels.

## [0.1.41] - 2026-12-26

### Changed

- The touch buttons are now see-through, so the level stays visible under them. A pressed button is more solid.

## [0.1.40] - 2026-12-26

### Added

- Power-up: an object called `powerup` in a Tiled map becomes an Energy Core. Touching it turns Billy into Robot Billy for 9 seconds: he is faster and defeats the enemies he touches. He flashes for the last 2 seconds.
- Level 02 has its ending, with the wrench next to the computer as in level 01.

## [0.1.39] - 2026-12-26

### Added

- Double jump: from level 02, Billy can jump once more in the air, with its own sound. He gets it back when he lands. Level 01 keeps the single jump (#20).

## [0.1.38] - 2026-12-26

### Added

- First draft of level 02, with its map, tiles and background. Players do not see it yet: open the game with `?level=2` to try it.

## [0.1.37] - 2026-12-26

### Added

- Pause: a button next to the audio button, or Esc, stops the level and opens a menu with Continue, Restart level and Title screen.

## [0.1.36] - 2026-12-26

### Changed

- Faster start: images, sounds and the map now load together instead of one after another (#25).

## [0.1.35] - 2026-12-26

### Changed

- Levels are now listed in `src/levels.js`, so a new level needs an entry and its files instead of changes across the game (#24).
- The level clear screen counts the bug from the level just finished, and shows a Next button when there is another level.

## [0.1.34] - 2026-12-26

### Changed

- The license now lets anyone fork Billy Debug on GitHub to propose changes, and sets the terms for contributions. Publishing the game elsewhere is still not allowed.

## [0.1.33] - 2026-12-26

### Changed

- Billy Debug is now proprietary, all rights reserved. Versions up to and including 0.1.32 keep the MIT License.

## [0.1.32] - 2026-12-26

### Fixed

- The on-screen walk and jump buttons no longer cover the lower platforms on PCs without a touchscreen (#16). Contributed by Controller+ in #28.

## [0.1.31] - 2026-12-25

### Added

- Title screen with the logo, Billy, a Play button and its own music.

### Changed

- Home on the Game Over and level clear screens now opens the title screen instead of restarting Level 01.

## [0.1.30] - 2026-12-25

### Added

- Game Over sound when the last life is lost.

## [0.1.29] - 2026-12-25

### Added

- A spider in the lower passage at the end of Level 01. The map had no spider until now.

### Changed

- Higher ceiling in that passage, so Billy can jump on the spider.

## [0.1.28] - 2026-12-25

### Added

- Feedback when Billy loses a life in Level 01: a hurt sound, a red flash and a small hop for about 0.5 seconds before he respawns.

## [0.1.27] - 2026-12-24

### Added

- Lives HUD: 3 lives shown with Billy and ladybugs; Game Over only when all lives are lost.

## [0.1.26] - 2026-12-23

### Added

- Level 01 goal: Billy types at the computer, takes the wrench and teleports.

## [0.1.25] - 2026-12-23

### Added

- Reward and stomp sound effects.

## [0.1.24] - 2026-12-23

### Changed

- Bigger 3D touch buttons drawn from images, with a larger touch area.

## [0.1.23] - 2026-12-23

### Fixed

- Jumping no longer moves the Level 01 platforms down. The camera still scrolls left and right.

## [0.1.22] - 2026-12-23

### Fixed

- On a phone in landscape, jumping no longer moves the whole game view.

## [0.1.21] - 2026-12-23

### Added

- Jump and step sound effects.

## [0.1.20] - 2026-12-23

### Added

- Level 01 music in a loop and mute button (Issue #23).

## [0.1.19] - 2026-12-23

### Changed

- Game Over screen uses ui-gameover, ui-retry and ui-home images (Issue #N).

## [0.1.18] - 2026-12-23

### Added

- Game Over screen with Retry and Home buttons (Issue #22).

## [0.1.17] - 2026-12-22

### Added

- Issue #3: Level 01 has four enemies from `assets/enemies-level1.png` (spider, ladybug, drone, caterpillar), placed from their object layers in `maps/livell1.json`. Ground enemies patrol their platform without falling off and the drone hovers. Jumping on an enemy defeats it; touching it from the side restarts the level with all rewards and enemies restored. Enemies wait while the intro dialogue is open, and the start of the level is safe.

## [0.1.16] - 2026-12-22

### Added

- Issue #9: short intro dialogue with BeeDialogue at the start of Level 01 ("Boot Sequence"). It advances with keyboard or touch, pauses Billy while open, and does not replay after a pit fall.

## [0.1.15] - 2026-12-22

### Added

- Issue #19: jump buffering. A jump pressed up to about 0.13 seconds before Billy lands is remembered, and he jumps as soon as he touches the ground, with both keyboard and touch controls.

## [0.1.14] - 2026-12-21

### Changed

- Issue #15: falling into the pit restarts level 01. Billy goes back to the start, every collected reward comes back, and the reward counter returns to 0.

## [0.1.13] - 2026-12-21

### Fixed

- Issue #14: Billy's helmet and head are no longer clipped at the left and right edges of Level 01. The side walls now leave room for the full sprite width.

## [0.1.12] - 2026-12-21

### Added

- Issue #2: Level 01 has collectible rewards (`assets/reward-bit.png`) placed from the "rewards" object layer of `maps/livell1.json`. They float gently, disappear as soon as Billy touches them without blocking him, and a counter in the top-right corner shows how many he has collected, away from the touch buttons.

## [0.1.11] - 2026-12-20

### Fixed

- Issue #8: Level 01 mirrors every alternate parallax background tile, so the left and right edges of `assets/bg-level1.png` meet without a vertical seam.

## [0.1.10] - 2026-12-20

### Added

- The browser tab and the home-screen shortcut use the Billy Debug icon `assets/favicon.png`.

## [0.1.9] - 2026-12-20

### Changed

- Issue #11: Billy walks faster, jumps with a snappier rise, and falls with heavier gravity. His hitbox follows his boots, he stands steady on platforms, and he cannot leave the top of the level. He still jumps only while grounded. The boundary walls sit outside the map, and walking off the tall left platform drops him onto the floor below.

## [0.1.8] - 2026-12-20

### Changed

- Issue #10: the phone controls are a compact layout. `◄` and `►` sit on the bottom-left and walk, and `↑` sits on the bottom-right and jumps. The unused up and down buttons are gone. Two fingers can still walk and jump together.

## [0.1.7] - 2026-12-19

### Changed

- Billy's collision box now matches his visible body and boots, instead of the full sprite square. He stands flush on platforms and starts falling as soon as his feet leave an edge.

## [0.1.6] - 2026-12-19

### Added

- Level 01 draws the seamless background `assets/bg-level1.png` behind the Tiled platforms. The image fills the 540px view height at 16:9 and scrolls slowly with the camera.

## [0.1.5] - 2026-12-19

### Changed

- Level 01 is loaded from the Tiled JSON map `maps/livell1.json` with `assets/tileset.png`, using BeeEngine's `BeeTilemapLoader`. The solid tiles become invisible platforms, and Billy starts on the first ground near the left side of the map.

## [0.1.4] - 2026-12-18

### Added

- On a phone, touching the game enters fullscreen with the browser bars hidden. If the player leaves fullscreen, the next touch enters it again. A PC is unchanged, and a browser that refuses fullscreen keeps working.
- A web app manifest, so Billy Debug can be added to the home screen and open in landscape without the browser bars.

### Changed

- On a phone in landscape the canvas fits the visible screen after fullscreen and after rotating, still at 960×540 without stretching.

## [0.1.3] - 2026-12-18

### Changed

- On a phone the game is played in landscape and fills the screen at 960×540, without stretching. Portrait shows a message asking the player to turn the phone, and hides it when the phone is turned.
- The header, the controls text, and the footer stay out of the way while playing on a phone.
- The on-screen buttons are larger (`btnSize` 120, `margin` 28) so a finger can press them. Billy starts to the right of the arrow cluster, and the first platform is shifted so that opening jump is clear.

## [0.1.2] - 2026-12-18

### Added

- On-screen touch controls for phones, from BeeEngine's `BeeTouchControls`. The left and right arrows walk, and the action button jumps. Two fingers can hold a direction and jump at the same time. Keyboard controls are unchanged.

## [0.1.1] - 2026-12-18

First development version. The game is playable and is not published yet.

### Added

- Level 01, Boot Sequence: a ground, side walls, and platforms drawn as dark circuit boards.
- Billy walks with the arrow keys or A/D and jumps with Space. Up arrow and W also jump.
- Idle, run, jump, fall, and landing playback from `assets/billy.png` through BeeSpriteSheet, BeeAnimatedSprite, and BeeAnimator. Billy flips when he moves left.
- A local static server with no extra dependencies: `npm start`.
- English and Italian READMEs, MIT license, security policy, contributing guide, and code of conduct.

### Not in this version

- Enemies, collectibles, and sound.
- The wrench animation (the fourth row of the sprite sheet).
- `assets/tiles.jpeg` is a style reference only. It is not cut up and it is not drawn in the game.
