# Changelog

All notable changes to Billy Debug are documented in this file.

The format is based on Keep a Changelog, and this project follows Semantic Versioning.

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
