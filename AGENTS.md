# Repository guide

## Build and run
- Node.js 20+, Python 3 with Pillow, and Docker Compose are needed for the normal build and server. Install JS dependencies with `npm ci`.
- `npm run build` regenerates character artwork from the source images, then overwrites both root `index.html` and `dist/index.html`. Edit `src/` or the build scripts, not those generated files. For a build using existing generated art, run `node scripts/build.mjs --skip-art`.
- `npm run compose:up` builds and serves `dist/` read-only at http://localhost:3344. Rebuild after source changes; `npm run dev` also builds only once, not on change. `npm run preview` starts Compose without building the game.
- The HTML embeds game code, CSS and art, but loads Phaser 3.90.0 from a CDN; normal play and browser tests require network access.

## Verification
- `npm test` runs Node unit tests; run one file with `node --test tests/unit/levels.test.js`.
- Browser tests need Chromium (`npx playwright install chromium`) and a separately running server: `npm run build && docker compose up -d`, then `npm run test:e2e`. Playwright does not start the server. Run a focused file with `npx playwright test tests/browser/game.spec.js` or add `-g 'test name'`.
- `npm run test:all` runs unit tests, builds, starts Compose and runs Playwright; it does not install Chromium or stop Compose. Failure traces/screenshots are in `test-results/`.

## Structure and constraints
- `src/main.js` registers Phaser scenes and shared services. Level data lives in `src/levels/definitions.js`, metadata in `src/levels/registry.js`, and shared gameplay in `src/scenes/BaseLevelScene.js`; adding a level also requires a concrete scene and registration in `src/main.js` (see `docs/levels.md`).
- Level IDs are persisted; do not reuse them for unrelated levels. Saved checkpoint indices refer to the ordered checkpoint array, so changing its order requires a save migration.
- Source artwork lives in `img/`. Claudia's generated frames and the intro's `img/church.jpg`/`img/trees.jpg` are embedded art; playable scenery, effects and audio are generated in code. `window.game` is exposed for diagnostics and browser tests, not gameplay logic.
- Follow `docs/design-guidelines.md` for palette, typography, UI components, motion, level presentation and content tone. Reuse the shared palette in `src/core/constants.js` and widgets in `src/ui/widgets.js`.
- `?touch=1` forces touch controls; `?debug=1` shows physics bodies. See `docs/testing.md` for manual playthrough checks and `docs/physics.md` for movement constraints.
