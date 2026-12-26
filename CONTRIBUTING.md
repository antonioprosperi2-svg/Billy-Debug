# Contributing to Billy Debug

Billy Debug is a development version of a 2D platform game. Thanks for taking the time to help.

## Ground rules

- Be respectful. The expectations in [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) apply to issues, reviews, and chat.
- Do not commit secrets, tokens, or local editor settings.
- Do not add a bundler or a new dependency unless the game cannot run without it. Say why in the pull request.
- Do not edit anything inside `node_modules/beeengine`. BeeEngine 2.15.0 is a dependency. A change, fix, or feature that belongs in the engine is done in the BeeEngine project (BeeEngine-V2.5.0), then consumed here by a version bump.
- Do not delete or rename `assets/billy.png` or `assets/tiles.jpeg`. Do not slice `assets/tiles.jpeg` into game graphics. It is a style reference, and it is a JPEG without transparency.

## License of your contribution

Billy Debug is proprietary, and contributions are welcome. You may fork it on GitHub, and run and modify it privately, to propose changes here. Please do not publish or host the game or a modified version anywhere else.

By opening a pull request, you confirm that the work is yours and you let Antonio Prosperi use it in Billy Debug, including in commercial and exclusive releases. You keep your copyright, and you will be credited. The full terms are in [LICENSE](LICENSE).

## Setup

Requirements: Node.js 18 or newer, and a current browser (Chrome, Edge, or Firefox) so the import map works.

```bash
npm install
npm start
```

Open http://127.0.0.1:8080

You can also serve the project root with the Live Server extension in VS Code: right-click `index.html` and choose **Open with Live Server**. The page has to be served from the project root so `node_modules/beeengine` and `assets/` resolve. Opening `index.html` as a `file://` URL will not load the ES modules.

## Project layout

Game code lives in `src/` and is loaded by the browser as ES modules. `scripts/serve.js` is a small Node static server used by `npm start`. It is CommonJS because `package.json` sets `"type": "commonjs"`.

## Pull requests

- Describe what the player can do after the change.
- Keep the version numbers in `package.json`, `package-lock.json`, `README.md`, `README.it.md`, and `CHANGELOG.md` in agreement when you cut a version.
- Add a `CHANGELOG.md` note for anything a player or a contributor would notice.
- Play the level: walk both ways, jump onto a platform, and jump back to the ground.

## Security

See [SECURITY.md](SECURITY.md). Do not file a public issue for a vulnerability.
