🇮🇹 [Leggi in italiano](README.it.md)

![Billy-Debug](https://beeenginejs.com/wp-content/uploads/2026/12/006bdc8b4ec868b21ae2199325cd8d391628ea632df0319d739286adf53bc2ca.png)

# Billy Debug

**Version 0.1.67**. The game is playable in the browser on a PC and, in landscape, on a phone. It can be opened on GitHub Pages.

Billy Debug is a 2D platform game. Billy is the child of [BeeEngine](https://www.npmjs.com/package/beeengine) and BeeLadybug: he crosses levels made of code and fixes bugs with his wrench. BeeEngine is the engine that runs the game. BeeLadybug is BeeEngine's debug companion, the console and hitbox overlay that ships inside the engine. Billy inherits both: a character who walks through code, and a world that looks like a board under repair.

This repository is the game. It is not a fork of the engine.

## This version (0.1.67)

Level 01, Boot Sequence, is the first playable stage.

- Loading bar: the title screen shows as soon as the page opens, with a bar that follows the files really downloaded, from 0% to 100%. PLAY takes its place as soon as everything is ready, with no added wait. A file that cannot load does not stop the bar. **Powered by BeeEngine** is shown at the bottom.
- Levels load when they are needed: at startup the game downloads only the shared files and the next level to play. The map loads the others when you choose them, and shows LOADING LEVEL while you wait. If a level cannot load, the map says so and you can try again.
- Slow sounds do not block the game: after 4 seconds it starts without them, and uses them as soon as they arrive.
- Lighter Level 01 background: the image is now WebP, 88 KB instead of 485 KB, at the same size.
- First game: with no completed levels, Play goes straight to Level 01. After that it opens the level map.
- Level map: a map with five levels. Completed levels and the next one are lit and can be played, and the others show a padlock. Tap a level, or use the arrows and Enter. Completing a level unlocks the next, and the browser remembers it. Levels that are not ready yet say COMING SOON.
- Checkpoints: a level can have more than one terminal. Each lights up in green when Billy goes past it, and after losing a life he starts again from the last one he reached. Retry and Restart level go back to the start of the level and switch them all off. To place them in Tiled, add a point called `checkpoint` for each one to any object layer (2 or 3 work well in a long level). Without any, the game puts one on safe ground near the middle.
- Animation: bits and checkpoint terminals are animated, there are effects for jumps, landings and hits, and Level 01 enemies have new walking, hit and defeated poses.
- Bits and score: every run of a level starts with all its bits, power-ups and pickups in place, whether it starts from the level map, from the clear screen, or with Retry or Restart level. Each bit is worth 10 points. The browser keeps the best result of each level, shown under its button on the map (for example 27 / 29), and the total score is the sum of those results: playing a level again adds points only when you beat your best, and the score never goes down. Saves made before 0.1.59 keep their unlocked levels and their score.
- Pause: tap the button next to 🔊, or press Esc. The level stops and a menu offers Continue, Restart level (with 3 lives) and Title screen. Use touch, the mouse, or the arrows with Enter. The music keeps playing, and the mute button still works.
- Leaving the game: with the Home button, the screen off or another tab, all sounds stop and the level opens the pause menu. It goes on only from Continue. If only the window loses focus, the level pauses and the music keeps playing.
- Faster start: images, sounds and the map load together. On a simulated 4G connection, the time to the title screen went from about 6.6 to 3.6 seconds.
- The game has five levels. `src/levels.js` lists each level with its name, map, background, enemies, music and intro lines. On the clear screen, Next or Enter opens the level map, and finishing a level unlocks the next one. To try any level without unlocking it, add `?test=1` to the end of the address to play all levels in order from the first, or `?level=2`, `?level=3`, `?level=4` or `?level=5` to start from that level. Test links keep their own progress, and it starts again when the tab is closed.
- Level 04, Data Volcano, has its map in `maps/livell4.json`: platforms, gaps, a metal bridge, 30 bits, enemies, one Energy Core and the goal. Open the file in Tiled to change it.
- Level 05, System Fortress, is the last level of world 1: a short platform section with 20 bits, a checkpoint and enemies, then a boss arena; see [Boss fight](#boss-fight).
- Level 06, Router Gate, the first level of chapter 2, “Inside the Network”, where Billy enters the internet, is a draft: players do not see it. It uses `maps/world2-1.json`, a short starting layout to finish in Tiled, with `assets/tileset-world2-1.png`, `bg-world2-1.webp`, `enemies-world2-1.png` and the `music-world2-level1` track. Open the game with `?level=6` to try it.
- Glitch platforms: platforms that switch off and on until Billy reaches their terminal; see [Glitch platforms and terminals](#glitch-platforms-and-terminals).
- Power-up: touching an Energy Core turns Billy into Robot Billy for 9 seconds. He is a little faster, and enemies he touches are defeated. In the last 2 seconds he flashes, then he returns to normal. Pits still cost a life. Losing a life or restarting removes the power and puts the cores back. To place one in Tiled, add an object called `powerup` to any object layer. Levels without one play as before.
- Level 02 now ends like Level 01, with the wrench next to the computer.
- Double jump: from Level 01, Billy can jump once more in the air, with its own sound. He gets it back when he lands. It works with the keyboard and the touch button.
- On a PC without a touchscreen, the walk and jump buttons no longer cover the lower platforms. Keyboard controls stay the same. On a touchscreen, you can still hold a direction with one finger and jump with another.
- Title screen: the game opens on the logo, Billy and a Play button. Play, Enter or Space starts the game. The title music plays after the first key or touch, because browsers keep audio locked until then. The on-screen walk and jump buttons stay hidden here.
- Home on the **BUG 1/5 FIXED!** screen opens the title screen. Retry restarts the level just completed.
- Game Over sound: it plays once when the last life is lost. The mute button also silences it.
- The spider patrols the lower passage at the end of Level 01. The ceiling there is higher, so Billy can jump on it.
- Feedback when a life is lost: a hurt sound plays, the screen flashes red and Billy blinks and hops for about 0.5 seconds before he respawns. The last life still goes straight to Game Over. The mute button also silences the hurt sound.
- Lives HUD: Level 01 starts with 3 lives. A panel in the top-left corner, where the BILLY DEBUG title was, shows Billy and three ladybugs. A remaining life uses the full ladybug, and a lost life uses the empty ladybug. Touching an enemy from the side, or falling below the world, costs 1 life. After a short pause, Billy restarts at the spawn, or at the checkpoint once it is lit, enemies reset, and he blinks while he is protected. Game Over appears only when all 3 lives are lost. Retry and Enter restore 3 lives. The HUD stays hidden on the Game Over screen and during the goal sequence.
- Level 01 goal: a wrench floats at the `goal` point in `maps/livell1.json`. When Billy touches it, he stops, faces right, and types at the computer for about 1.5 seconds. The computer is decoration on the `arredi` layer: it is drawn, and it is not solid. Then the wrench disappears, Billy raises the wrench, a teleport effect plays, and the screen fades to **BUG 1/5 FIXED!** with the bits collected. Retry restarts Level 01, and Home opens the title screen. Taking the wrench plays the reward sound. During that sequence enemies cannot hurt Billy, and he cannot fall. If the map has no `goal` object, the level plays as before.
- Reward and stomp sound effects. Collecting a bit plays the reward sound, and jumping on an enemy plays the stomp sound. A side hit does not play the stomp. Fast pickups restart the reward sound instead of stacking it.
- Bigger 3D touch buttons drawn from images, with a larger touch area. Left and right sit at the bottom-left, jump sits at the bottom-right, and a pressed button draws smaller and darker. The buttons are see-through, so the level stays visible under them, and a pressed button is more solid.
- Jumping no longer moves the Level 01 platforms down. The camera still follows Billy left and right.
- On a phone in landscape, jumping no longer moves the whole game view. The canvas, HUD, and touch buttons stay still.
- Billy plays a jump sound when a jump really starts, including a buffered jump. Footsteps play while he walks on the ground. Collecting a bit plays the reward sound, and defeating an enemy by jumping on it plays the stomp sound.
- Level 01 plays its music in a loop. Tap 🔊 or press M to mute or unmute. The choice stays after a reload. The mute button also silences the jump, step, reward, and stomp sounds.
- When all lives are lost, a Game Over menu offers Retry and Level map. Retry restarts the same level with 3 lives. Level map opens the map, with the unlocked levels kept. Use touch, the mouse, or the arrows with Enter or Space. Esc opens the map.
- Level 01 has four enemies: spider, ladybug, drone, and caterpillar. Jump on them to defeat them. Touching one from the side costs 1 life.
- At the start of Level 01, Billy introduces himself with a short BeeDialogue.
- A jump pressed just before landing is remembered, and Billy jumps as soon as he touches the ground.
- Falling into the pit costs 1 life. If lives remain, Billy starts again from the start or the checkpoint, and the bits collected in this run stay collected.
- Billy's helmet and head stay fully visible at the left and right edges of Level 01.
- Billy stands on the ground and on the platforms. He does not fall through them. His collision box matches his visible boots, so he starts falling as soon as his boots leave an edge. He stands steady on a platform, without jitter.
- He walks left and right, and he jumps. Movement is brisk: a faster walk, a snappy rise, and a heavier fall. He cannot leave the top of the level.
- Idle, run, jump, fall, and landing play from one sprite sheet. He flips horizontally when he moves left.
- Level 01 is loaded from the Tiled JSON map `maps/livell1.json`. `BeeTilemapLoader` draws `assets/tileset.png` over the background `assets/bg-level1.webp`. That image fills the view height and scrolls slowly behind the platforms. Every alternate copy is mirrored, so the edges meet without a vertical seam. The solid tiles of the `platforms` layer are invisible platforms, so Billy can stand on them.
- The browser tab and the home-screen shortcut use the Billy Debug icon `assets/favicon.png`.
- Level 01 has collectible rewards from `assets/reward-bit.png`, placed on the `rewards` points in `maps/livell1.json`. They float gently and disappear when Billy touches them, without blocking him. A counter in the top-right corner shows how many he has collected.
- Controls are shown on the page. On a phone the game is played in landscape and fills the visible screen. The first touch enters fullscreen so the browser bars do not cover the buttons. BeeTouchControls draws the button images `assets/touch-left.png`, `assets/touch-right.png`, and `assets/touch-jump.png`: bottom-left left and right walk, and bottom-right jump. The touch area is larger than the drawing. Two fingers can hold a direction and jump together. Portrait asks the player to turn the phone. Adding Billy Debug to the home screen opens it without the browser bars.

Not in this version: the landing sound. `assets/tiles.jpeg` is a style reference. It is a JPEG without transparency, it is not cut up, and the game does not draw it.

## Glitch platforms and terminals

A glitch platform is solid for 1.6 s, flickers for 0.5 s as a warning (still solid), then is off for 1.0 s, and repeats. When it goes off under Billy, he falls. It does not come back while Billy is inside it.

A terminal is a small screen showing a red **404**. When Billy touches it, it turns green, shows **200 OK**, and **BUG FIXED!** appears. Each terminal fixes only the glitch platform nearest to it, to the left or to the right. That platform stays solid after a lost life. Retry, Restart level, and opening the level from the map break it again.

To add them in Tiled (no names and no properties are needed):

1. Select the object layer `glitch` and draw rectangles with the Rectangle tool. Every rectangle is a glitch platform:
   - over ground tiles, those tiles glitch: they flicker, disappear, and come back;
   - over empty space, a new platform is drawn there.
2. Select the object layer `terminal` and add points with the Point tool, on or just above the ground. Every point is a terminal.
3. Put a terminal closer to the platform it has to fix than to any other one.
4. Save the map as JSON and reload the game.

All five maps already have both layers. A platform with no terminal near it, because another one is nearer, is never fixed. Rectangles are rounded to the 32 px grid. Make each terminal reachable while its platform is still glitching. Enemies ignore the glitch: keep them off glitch platforms.

## Boss fight

In Level 05, walking into the arena closes the way back and wakes **B.S.O.D.**; its health bar appears at the top. The game stops on a panel that explains the fight, until you press Jump. It does not come back after a lost life.

1. The boss floats left and right, then charges an attack.
2. Error pop-ups (**ERROR 404**, **FATAL**) rain down. A mark at the top and on the floor shows where each one will fall. Touching one costs a life.
3. The boss overheats and stays stunned on the floor for 4 seconds, and a golden adapter appears.
4. Pick up the adapter and touch the stunned boss. It loses 1 of its 3 health points. If the boss wakes up first, Billy keeps the adapter for the next chance.

After the third hit the system reboots, **SYSTEM RESTORED!** appears, the boss is gone and the wrench goal appears. Losing a life in the fight puts Billy back at the arena checkpoint and gives the boss full health again. Game Over starts the whole level again. Only the pop-ups hurt: the body of the boss does not.

The arena is the object layer `boss` in `maps/livell5.json`: a rectangle called `arena`, one screen wide, with its bottom edge on the floor; a point called `respawn`; and points called `adapter`. Timings are in the `PHASES` list in `src/boss.js`, ready for more phases. The poses of `assets/boss-bsod.png` are in the `POSES` list in the same file.

## Controls

Click the game first, so the page has keyboard focus.

| Input | Action |
| --- | --- |
| Play button, Enter or Space | Start from the title screen |
| Left / Right arrows, or A / D | Walk |
| Space | Jump |
| Up arrow, or W | Jump (BeePlayer reads these as well) |
| Bottom-left left / right buttons | Walk |
| Bottom-right jump button | Jump |
| Tap the pause button, or press Esc | Pause or resume |
| Tap 🔊, or press M | Mute or unmute the music |

On a phone, turn it to landscape. The first touch on the game enters fullscreen and hides the browser bars. The game fills the visible screen and keeps the 960×540 proportions, including after leaving fullscreen and after rotating the phone. Hold a direction and the action button together to jump while walking. In portrait, the page asks you to turn the phone sideways. Add Billy Debug to the home screen to open it in landscape without the browser bars. The on-screen buttons are BeeEngine's `BeeTouchControls`, turned on with `enableTouchControls()` and laid out in `src/touch-controls.js`. They use the 3D button images, and a press draws the button smaller and darker. If an image cannot load, the old circle buttons stay available. Keyboard controls and the page layout stay the same on a PC.

## Install

Requirements: Node.js 18 or newer.

```bash
npm install
```

That installs BeeEngine 2.16.0 from npm into `node_modules/beeengine`. No bundler is required. The page loads the engine with an import map in `index.html`.

## Run

The page is an ES module. Open it through a local server. A `file://` URL will not load the game.

### npm start

`npm start` runs `scripts/serve.js`, a static server written with Node's built-in `http` module. It adds no dependency.

```bash
npm start
```

Then open http://127.0.0.1:8080

Set `PORT` if 8080 is taken:

```bash
# Windows PowerShell
$env:PORT = 8090; npm start
```

### Live Server

1. Open this folder in VS Code.
2. Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension if you do not already have it.
3. Right-click `index.html` and choose **Open with Live Server**.

Live Server must serve the project root. The import map points `beeengine` at `./node_modules/beeengine/BeeEngine.js`, and Billy's sheet is `assets/billy.png`. Both paths are relative to that root.

Use a current Chrome, Edge, or Firefox. The page relies on import maps.

### GitHub Pages

`.nojekyll` is in the project root, so GitHub Pages publishes the files as they are, including `node_modules/beeengine`. Open the site's GitHub Pages address in a browser on a PC or a phone. That page is the game.

## Portal builds

For Yandex Games there is a second page, `portal.html`: only the game, as large as the window allows in 16:9, centred on black, with no header, texts, footer or scrolling. A phone held upright still shows "Turn your phone sideways". The website's `index.html` does not load it. `gamemonetize.html` is the same page for [GameMonetize](#gamemonetize), and `gamepix.html` the one for [GamePix](#gamepix).

```bash
npm run build:portal
```

The command makes `dist/billy-debug-yandex.zip`, `dist/billy-debug-gamemonetize.zip` and `dist/billy-debug-gamepix.zip`. The Yandex one is ready to upload, with `index.html` at its root and only the files needed to play. The same files are in `dist/portal/`. To try them, run `npm start` and open `http://127.0.0.1:8080/dist/portal/`.

The portal page uses the [Yandex Games SDK](https://yandex.com/dev/games/doc/en/sdk/sdk-about) (`src/yandex.js`):

- It loads `/sdk.js`, which Yandex serves next to an uploaded game, and calls `YaGames.init()`.
- It calls `LoadingAPI.ready()` when the title screen has finished loading and PLAY can be pressed.
- It calls `GameplayAPI.start()` and `stop()` as a level is played, paused or left.
- It reads `ysdk.environment.i18n.lang` and shows the game in Russian (`ru`) or Italian (`it`). Any other language gets English, the default. The texts are in `src/i18n.js`.
- On `game_api_pause`, such as during an ad, the game and its sound stop, and go on with `game_api_resume`. A level comes back in its pause menu.

Without the SDK, as on a local server, the game plays as usual and the console shows that `/sdk.js` was not found. The game shows no ads of its own. The website is in English: it does not load the SDK.

### GameMonetize

`dist/billy-debug-gamemonetize.zip` has `index.html` at its root, and the same files are in `dist/gamemonetize/`. In the GameMonetize form the game is **960** wide and **540** high.

The page uses the [GameMonetize HTML5 SDK](https://gamemonetize.com/sdk) (`src/gamemonetize.js`), which only this build loads:

- It asks for an ad (`sdk.showBanner()`) when Play is pressed on the title screen, when a level is finished and on Game Over. It never asks during play. The SDK keeps its own minimum time between ads, so not every request shows one.
- On `SDK_GAME_PAUSE` the game and its sound stop, and go on with `SDK_GAME_START`. An ad that arrived late, during play, would leave the level in its pause menu.
- If the SDK cannot load, the game plays as usual.

This build is in English only and does not load the Yandex SDK.

### GamePix

`dist/billy-debug-gamepix.zip` has `index.html` at its root, and the same files are in `dist/gamepix/`. The code needs no game ID.

The page uses the [GamePix SDK v3](https://partners.gamepix.com/sdk/doc/javascript) in manual lifecycle mode (`src/gamepix.js`), which only this build loads:

- It reports the loading percentage, then `loaded()` when the title screen is ready and `gameStart()` when the first level begins.
- It asks for an interstitial when a level is finished and on Game Over, never during play. It has no rewarded ads.
- On the SDK's `pause` the game and its sound stop, and go on with `resume`.
- The SDK loads before the game, so GamePix can keep the saves in `localStorage`. If it cannot load, the game plays as usual.
- As GamePix requires, there is no "Turn your phone sideways" screen: upright, the landscape picture fits the width. A click outside the game does not pause it.

This build is in English only.

## Project structure

```text
Billy-Debug/
├── .nojekyll                  # GitHub Pages keeps node_modules and the import map
├── index.html                 # page, import map, canvas, controls
├── portal.html                # game-only page for Yandex Games
├── gamemonetize.html          # game-only page for GameMonetize
├── gamepix.html               # game-only page for GamePix
├── manifest.webmanifest       # home screen: fullscreen, landscape
├── package.json               # version 0.1.67, dependency beeengine ^2.16.0
├── package-lock.json
├── CREDITS-AUDIO.md           # music and sound credits
├── assets/
│   ├── billy.png              # 1024×1024 sheet, 4×4 frames of 256×256
│   ├── billy-typing.png       # 1024×256 sheet, 4 frames of 256×256, Billy typing
│   ├── favicon.png            # 512×512 icon for the tab and the home screen
│   ├── fx-teleport.png        # 1536×256 sheet, 6 frames of 256×256, teleport effect
│   ├── goal-wrench.png        # 128×32 sheet, 4 frames of 32×32, floating wrench
│   ├── billy-powerup.png      # 1024×1024 sheet, Robot Billy, same grid as billy.png
│   ├── powerup-core.png       # 128×128 Energy Core power-up
│   ├── hud-billy.png          # 192×68 sheet, 4 frames of 48×68, HUD Billy idle
│   ├── hud-lives-panel.png    # 196×96 lives HUD panel
│   ├── life-ladybug.png       # 64×32 sheet, 2 frames of 32×32, full and lost life
│   ├── reward-bit.png         # 128×128 collectible reward
│   ├── touch-left.png         # 128×128 left touch button
│   ├── touch-right.png        # 128×128 right touch button
│   ├── touch-jump.png         # 128×128 jump touch button
│   ├── tiles.jpeg             # style reference, not used as a texture
│   ├── tileset.png            # tiles drawn by Level 01
│   ├── enemies-level1.png     # spider, ladybug, drone, and caterpillar
│   ├── bg-level1.webp         # parallax background for Level 01
│   ├── bg-level4.webp         # parallax background for Level 04
│   ├── tileset-level4.png     # tiles for Level 04
│   ├── enemies-level4.png     # Level 04 enemies
│   ├── bg-level5.webp         # parallax background for Level 05
│   ├── tileset-level5.png     # tiles for Level 05
│   ├── enemies-level5.png     # Level 05 enemies
│   ├── boss-bsod.png          # 1024×512 sheet, 4×2 frames of 256×256, the boss
│   ├── boss-projectiles.png   # 256×64 sheet, 4 frames of 64×64, pop-up and golden adapter
│   ├── title-bg.webp          # title screen background
│   ├── title-logo.png         # 508×258 game logo
│   ├── title-press-play.png   # 246×30 PRESS PLAY text
│   ├── ui-button-round.png    # empty round button for the level map
│   ├── ui-lock.png            # padlock for locked levels
│   ├── world-map.webp         # level map background
│   ├── ui-play.png            # Play button
│   ├── ui-gameover.png        # Game Over title
│   ├── ui-retry.png           # Retry button
│   ├── ui-home.png            # Home button
│   └── audio/
│       ├── music-title.ogg    # title screen music
│       ├── music-title.mp3    # title screen music for browsers without Ogg
│       ├── music-level1.ogg   # Level 01 music
│       ├── music-level1.mp3   # Level 01 music for browsers without Ogg
│       ├── sfx-doublejump.ogg # double jump sound
│       ├── sfx-doublejump.mp3 # double jump sound for browsers without Ogg
│       ├── sfx-jump.ogg       # jump sound
│       ├── sfx-jump.mp3       # jump sound for browsers without Ogg
│       ├── sfx-step.ogg       # footstep sound
│       ├── sfx-step.mp3       # footstep sound for browsers without Ogg
│       ├── sfx-reward.ogg     # reward sound
│       ├── sfx-reward.mp3     # reward sound for browsers without Ogg
│       ├── sfx-stomp.ogg      # stomp sound
│       ├── sfx-stomp.mp3      # stomp sound for browsers without Ogg
│       ├── sfx-hurt.ogg       # lost-life sound
│       ├── sfx-hurt.mp3       # lost-life sound for browsers without Ogg
│       ├── sfx-gameover.ogg   # Game Over sound
│       └── sfx-gameover.mp3   # Game Over sound for browsers without Ogg
├── maps/
│   ├── livell1.json           # Tiled map for Level 01
│   ├── livell2.json           # Tiled map for Level 02
│   ├── livell3.json           # Tiled map for Level 03
│   ├── livell4.json           # Tiled map for Level 04
│   └── livell5.json           # Tiled map for Level 05
├── src/
│   ├── main.js                # boot, shared files, keyboard and touch controls
│   ├── loading-screen.js      # first script of the page: title backdrop, loading bar and credit
│   ├── level-loader.js        # loads each level when it is needed
│   ├── i18n.js                # texts in English, Russian and Italian
│   ├── progress.js            # completed levels, best results and score, saved in the browser
│   ├── checkpoint.js          # checkpoint terminal
│   ├── world-map.js           # level map
│   ├── title.js               # title screen
│   ├── glitch.js              # glitch platforms and terminals
│   ├── boss.js                # the B.S.O.D. boss fight
│   ├── powerup.js             # power-ups and Robot Billy
│   ├── pause.js               # pause button and menu
│   ├── touch-controls.js      # phone buttons drawn from images
│   ├── levels.js              # list of levels and their files
│   ├── level.js               # one level from its Tiled map, backdrop, collision, clear screen
│   ├── billy.js               # sheet, clips, animator
│   ├── enemies.js             # Level 01 enemies, patrol, and drawing
│   ├── circuit-platform.js    # platforms drawn as circuit boards
│   └── style.css
└── scripts/
    ├── serve.js               # local static server (npm start)
    ├── build-portal.js        # makes the three portal builds and their zips (npm run build:portal)
    └── zip.js                 # writes the zips
```

`assets/billy.png` frames:

| Row | Frames | Use in 0.1.67 |
| --- | --- | --- |
| 1 | 0–3 | Idle |
| 2 | 4–7 | Run |
| 3 | 8–11 | Jump, fall, and landing |
| 4 | 12–15 | Wrench victory pose, played once at the Level 01 goal |

## Credits

- **Billy Debug** — Copyright (c) 2026 Antonio Prosperi. All rights reserved. See [LICENSE](LICENSE). Versions up to and including 0.1.32 were published under the MIT License.
- **Contributors** — [Controller+](https://github.com/controller-plus) hid the walk and jump buttons on PCs without a touchscreen (#28).
- **CraftPix.net** — the level environment graphics (`tileset-green.png`, `objects-green.png`) are free assets from [CraftPix.net](https://craftpix.net/file-licenses/), used only inside this game, not covered by the repository license and not reusable. Characters, enemies, bits and checkpoints are original by Antonio Prosperi.
- **BeeEngine 2.16.0** — Copyright (c) 2026 Antonio Prosperi. MIT License. The game imports the package `beeengine` and does not modify it.
  - npm: https://www.npmjs.com/package/beeengine
  - source: https://github.com/antonioprosperi2-svg/BeeEngine-V2.0
- **BeeLadybug** is part of BeeEngine (the debug console and hitbox overlay). Billy is named as its child in the fiction of the game. This version does not turn the overlay on. In BeeEngine it is opened with F2 after `enableLadybug()`.
- **Audio** — Level 01 music and the planned sound effects are listed in [CREDITS-AUDIO.md](CREDITS-AUDIO.md).

Engine bugs and engine features belong in the BeeEngine project (BeeEngine-V2.5.0), not in edits under `node_modules/beeengine`.

## Further reading

- [CHANGELOG.md](CHANGELOG.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SECURITY.md](SECURITY.md)
