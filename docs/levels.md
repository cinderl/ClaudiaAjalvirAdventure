# Level authoring

All levels are immediately selectable. Definitions in `src/levels/definitions.js` supply theme, world width, spawn, goal, ground segments, platforms, low obstacles, moving platforms, checkpoints, enemy tuples and collectible positions. Factory definitions may also provide conveyors. The arrays are consumed by `BaseLevelScene`; concrete scenes in `src/scenes/LevelScenes.js` provide independent Phaser scene keys.

## Add a level

1. Add a definition with a unique stable `id`, width, theme and all arrays expected by the shared scene. Ground segments use `{ x, y, width, height, kind }`; the origin is their top-left. The first checkpoint should match `spawn`. Keep subsequent checkpoints ordered by increasing x and on safe ground.
2. Create a concrete class extending `BaseLevelScene` with a unique scene key in `src/scenes/LevelScenes.js`.
3. Register the scene in `src/main.js` and add metadata (`id`, `number`, `name`, `shortName`, `scene`, `description`, `introduction`, `accent`, `difficulty`) to `src/levels/registry.js`. Add its introduction background in `src/scenes/LevelIntroScene.js`.
4. Add an environment theme or reuse an existing theme. Add new enemy behaviours as reusable entities rather than custom scene callbacks where practical.
5. Add validation and browser coverage, build, and play through from the beginning and every checkpoint. Verify pits, tunnel clearance, camera bounds, goal access and mobile controls.

The title screen pages through level cards in pairs when the registry contains more than two entries. Existing optional `conveyors`, `steamVents` and `cogs` arrays configure factory hazards. Add a theme-specific background and reusable hazard data for new environments rather than hard-coding future level-specific behaviour in the base scene.

Selecting, advancing to, restarting or replaying a level shows its introduction before gameplay starts. Continuing from a checkpoint skips the introduction.

Low tunnel clearance must be at least 62 px and less than 106 px with the current player body. Place moving-platform and gap landing points comfortably inside the jump envelope documented in [physics.md](physics.md). Use `?debug=1` to inspect bodies.

## Bullring encounters

The bullring has a flat sand floor and bulls that chase nearby players. Bulls are immune to player shots; hold a normal jump to clear them or reach the solid wooden barriers, which block bulls. Occasionally three storks fly past in succession, each dropping an egg, including near barriers. Keep barriers within the normal jump envelope and leave safe room around checkpoint spawns. The crowd, flags and band are non-colliding scenery; the band music follows the normal mute setting.

## The square

La Plaza is a single-screen survival arena using the embedded church and trees artwork. Two animated storks cross their own lanes in opposite directions at different speeds, follow Claudia vertically and launch falling eggs; they are immune to shots, so keep moving to avoid them. Survive 30 seconds of active play for the exit to appear, then reach the door. Pausing freezes the countdown; restarting or retrying starts the full 30 seconds again. `scripts/prepare_stork.py` crops the eight-frame `img/stork.jpg` sheet into transparent frames during the normal build.

## Peacock showdown

Peacock Showdown follows the Square and reuses its church-and-trees scenery. The peacock follows Claudia, jumps to evade incoming shots and needs 20 hits to defeat. It throws feathers that damage Claudia but can also be intercepted with her shots; touching the peacock is harmless. Its animation reuses the side-facing frames extracted from `img/PavoReal.jpg`, while the feather projectile is drawn during texture setup.

## Showdown at home

Mum throws aimed flip-flops and jumps over incoming shots, with a short cooldown between dodges. Hit her 20 times, then reach the exit. The living room uses `img/Home.jpg`; Mum's animated running frames are extracted from `img/Mum.jpg` by `scripts/prepare_mum.py` during the build.

## School showdown

School follows Peacock Showdown and uses the same boss rules as home: the teacher follows Claudia, dodges shots and takes 20 hits to defeat. He throws books, which can hurt Claudia or be intercepted by her shots; touching him does not cause damage. `img/School.jpg` is the background, and `scripts/prepare_teacher.py` extracts his running frames from `img/Teacher.jpg` during the build.

## Patio

Patio is level 7, after Mamá and before Nivel Secreto. Cross a scrolling garden with real pits, checkpoints and platforms made from `img/HomePatioPlatforms.png`, against the `img/HomePatio.png` backdrop. Dogs patrol, Mum throws flip-flops, peacocks throw eggs, and a stork drops eggs. Dad guards the exit and must be defeated; his thrown mugs can be intercepted. `scripts/prepare_patio.py` extracts the platforms, extends the backdrop with reflected sides for seamless parallax, and removes the green screen from `img/Dad.png` during the build. If the level width, panorama scale, or parallax changes, ensure the panorama still covers the camera's full travel.

## Romería

Romería uses a sparse set of broad, elevated platforms with clear crossings over the long pits. Avoid adding short platforms close to the floor: enemies patrol on the grass line, not inside the rocks. The old tunnel obstacles are removed. Floor collision follows the visible grass surface, 36 px below the ground artwork's top edge.
