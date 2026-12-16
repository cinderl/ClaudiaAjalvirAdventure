# Architecture

The runtime is a Phaser 3 application bundled into a single HTML file. `src/main.js` creates the game and shared services. `BootScene` loads embedded Claudia frames; `MenuScene` provides direct level selection. `CountrysideScene` and `FactoryScene` are separate concrete scenes inheriting reusable level logic from `BaseLevelScene`. Pause, completion and game-over use separate overlay scenes.

## Modules

| Path | Responsibility |
| --- | --- |
| `src/core/` | Dimensions, tunable physics, save data and run state |
| `src/levels/` | Level registry and declarative geometry, enemy and collectible data |
| `src/scenes/` | Scene lifecycle, shared world creation and flow |
| `src/entities/` | Claudia and reusable enemy types |
| `src/input/` | Unified keyboard/touch state and multi-pointer controls |
| `src/graphics/` | Procedural textures, environment layers and effects |
| `src/audio/` | Web Audio synthesis and music |
| `src/ui/` | Shared text, panels and buttons |
| `scripts/` | Artwork extraction and single-file build |
| `tests/` | Pure logic and browser tests |

Each level creates its physics groups **before** registering overlap and collision handlers. Arcade projectiles are reused in bounded pools; effects destroy their temporary objects. Scene shutdown removes event handlers, clears touch state, destroys environmental objects and stops the music timer. Generated textures are cached for reuse across scenes.

## State and persistence

`RunState` tracks the current session's score and collectibles, including a checkpoint snapshot to prevent double-counting on an in-session retry. These session values reset on reload or when starting from the menu. `SaveStore` validates versioned local-storage data, level IDs and checkpoint indices; unrecognized versions are reset safely. Completion, mute preference, checkpoint and best score are saved when possible. Storage failure does not prevent play. Save IDs are stable identifiers: do not reuse an existing ID for an unrelated level. Save checkpoint indices correspond to the ordered `checkpoints` array; migrate existing data if that order changes.

`window.game` exposes the Phaser game for diagnosis and browser tests; gameplay does not rely on it. Build-time dependencies are not needed when playing the generated HTML; only Phaser's pinned CDN URL is fetched.
