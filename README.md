# Claudia's Ajalvir Adventure

![Claudia's Ajalvir Adventure poster](img/poster.png)

An original, friendly side-scrolling arcade platformer built with Phaser 3. Explore the countryside, bullring, secret factory and village square as Claudia, collect stars, and take on colourful original enemies. All levels are available immediately; checkpoints and unlimited retries keep the adventure approachable.

## Gameplay

[![Claudia's Ajalvir Adventure gameplay video](https://img.youtube.com/vi/hJ_m1rf4bxo/hqdefault.jpg)](https://youtu.be/hJ_m1rf4bxo)

▶ [Watch the gameplay video on YouTube](https://youtu.be/hJ_m1rf4bxo)

| Patio | Examen de Mates |
| --- | --- |
| ![Claudia and Coco in Patio](img/captures/picture.png) | ![Claudia facing the teacher in Examen de Mates](img/captures/picture1.png) |

## Play

Requirements: Docker with Compose; for rebuilding, Node.js 20+, Python 3 and Pillow (`python3 -m pip install Pillow`).

```sh
npm install
npm run build
docker compose up -d
```

Open **http://localhost:3344**. Stop the server with `docker compose down`. Compose serves `dist/` read-only using Nginx, so rebuild after changing source. Alternatively, `npm run compose:up` builds and starts the server.

The build writes the complete playable `index.html` and an identical `dist/index.html`. Claudia's frames, game code, styles, generated art and sounds need no separate runtime files. Phaser **3.90.0** loads from a CDN on first use; if unavailable, the page displays an explanation rather than a blank screen. Do not open the source modules directly in a browser; build first.

### Install as an app

Open the served game in a supported browser and use its **Install app** or **Add to Home Screen** command. The installed PWA requests fullscreen and landscape orientation; support varies by operating system and browser. A service worker caches the game, icons and Phaser for offline play after a successful online visit. For installation and service workers, use HTTPS or `localhost`; plain HTTP on another device is not a secure context. The root standalone HTML remains playable online, while PWA assets are emitted into `dist/` for hosting.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Left / Right | Arrow buttons |
| Jump | Up / Space | ▲ |
| Toggle crouch | Down | ▼ (beside jump) |
| Shoot a star | Z | ★ |
| Send the dog (3-second reload) | X | 🐕 |
| Pause | Escape | Pause button in HUD |
| Fullscreen | F | Fullscreen button in menu and HUD |

Press crouch again or jump to stand. Hold jump briefly for a lower jump. Jumping from crouch gives Claudia extra height; beneath a low ceiling she keeps her smaller collision body until there's room to stand. Starting a level requests fullscreen and landscape; browsers may require a user gesture or decline either request. If necessary, rotate the device manually and use the fullscreen button. Use the sound button to mute; browsers start audio only after a user gesture. Touch controls appear on touch devices; add `?touch=1` to force them for testing. Add `?debug=1` to display Arcade Physics bodies. Landscape orientation is recommended on phones.

Choose a level on the title screen, or use Continue to return to the most recently selected level and its saved checkpoint. Health is restored on retry. The game stores progress, best scores, checkpoints and mute preference in local storage where available; blocked storage falls back to the current session. Score and collected stars are session-only and reset when starting from the menu or reloading.

In La Plaza, dodge the pursuing storks and their falling eggs for 30 seconds, then reach the exit door. The storks cannot be defeated with shots, and the countdown pauses when the game is paused.

## Architecture

```mermaid
flowchart TD
    subgraph Runtime["Runtime modules"]
        main["src/main.js<br/>Phaser config + shared services"]
        scenes["src/scenes<br/>Boot · Menu · Intro · levels · overlays"]
        base["BaseLevelScene<br/>world, physics, HUD, checkpoints"]
        levels["src/levels<br/>catalogue + level definitions"]
        entities["src/entities<br/>Claudia, enemies and bosses"]
        systems["src/input · src/graphics · src/audio · src/ui"]
        core["src/core<br/>constants, RunState, SaveStore"]

        main --> scenes
        main --> systems
        main --> core
        scenes --> base
        base --> levels
        base --> entities
        base --> systems
        base --> core
    end

    subgraph Packaging["Single-file build"]
        inputs["src/ + img/"] --> build["scripts/build.mjs"] --> output["index.html + dist/index.html"]
    end

    output -. "served to the browser" .-> main
```

`BaseLevelScene` owns the shared gameplay loop, while the concrete level scenes only add level-specific behavior. Level IDs are stable save keys, so reordering levels does not invalidate checkpoints or scores.

## Game flow

```mermaid
stateDiagram-v2
    [*] --> BootScene
    BootScene --> MenuScene
    MenuScene --> LevelIntroScene: select a level
    MenuScene --> CreditsScene: credits
    CreditsScene --> MenuScene: back
    LevelIntroScene --> LevelScene: Continuar
    LevelScene --> PauseScene: Esc
    PauseScene --> LevelScene: keep playing
    PauseScene --> LevelIntroScene: restart level
    PauseScene --> MenuScene: main menu
    LevelScene --> LevelCompleteScene: goal reached
    LevelCompleteScene --> LevelIntroScene: next / replay
    LevelCompleteScene --> MenuScene: menu
    LevelScene --> GameOverScene: no health left
    GameOverScene --> LevelScene: continue from checkpoint
    GameOverScene --> LevelIntroScene: restart level
    GameOverScene --> MenuScene: main menu
```

Every new level start, restart, replay and next-level transition goes through `LevelIntroScene`. Continuing from a checkpoint skips the introduction and resumes directly in the level.

## Levels

```mermaid
flowchart TB
    patio["1 · Patio<br/>Coco, Mamá, Papá and the garden"] --> plaza["2 · La Plaza<br/>survive 30 seconds of storks"]
    plaza --> peacock["3 · Pavo Real<br/>boss: peacock feathers"]
    peacock --> countryside["4 · Romería<br/>platforms and wildlife"]
    countryside --> school["5 · Examen de Mates<br/>boss: flying books"]
    school --> bullring["6 · Capea<br/>bulls and barriers"]
    bullring --> home["7 · Mamá<br/>boss: flip-flops"]
    home --> factory["8 · Nivel Secreto<br/>factory and robot"]
```

All eight levels are selectable from the title screen. Completing a level offers the next card in this sequence; Nivel Secreto is the final level.

## Development and tests

```sh
npm test                         # pure logic and level validation
npx playwright install chromium # once, for browser tests
npm run build
docker compose up -d
npm run test:e2e                 # tests the Nginx-served release on port 3344
```

Source artwork lives in `img/`. `npm run prepare:art` regenerates Claudia's embedded idle/action frames from `img/claudiapixelart.jpg` and the eight running frames from `img/ClaudiaRunning.jpg`. The normal build also extracts the bull, dog, Mum, teacher and stork sprite sheets and embeds the intro and level backgrounds from `img/` at build time; these images are not fetched at runtime. Other scenery, effects and audio are generated in code.

See [design guidelines](docs/design-guidelines.md), [architecture](docs/architecture.md), [physics](docs/physics.md), [adding levels](docs/levels.md), [art and audio](docs/art-and-audio.md), and [testing](docs/testing.md).
