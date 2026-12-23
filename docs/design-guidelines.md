# Design guidelines

This document describes the visual and interaction style of Claudia's Ajalvir Adventure. Use it when adding levels, enemies, UI, effects, or artwork so new content feels like part of the same game.

## Design pillars

- **Warm, local and family-friendly.** Ajalvir, its streets, school, patio, romería and San Blas celebrations are the setting. Keep the tone cheerful, playful and reassuring; avoid gritty or graphic content.
- **Claudia is the hero.** Artwork, introductions and level framing should keep Claudia readable and central. Villains are grumpy or mischievous family members, neighbours and animals, never frightening.
- **Approachable arcade play.** All levels are selectable from the start. Five hearts, checkpoints and unlimited retries make failure cheap. New mechanics should be explained by a short hint or an introduction, not a manual.
- **Bold and readable at a glance.** The game must read clearly on desktop, mobile and landscape phones. Use strong silhouettes, warm colors, dark ink outlines and large touch targets.
- **Self-contained and buildable.** All gameplay art is embedded or drawn in code. Do not add runtime image, font or audio downloads; only Phaser loads from the CDN.

## Canvas and composition

- Logical canvas: **960 × 540** landscape, defined by `GAME_WIDTH` and `GAME_HEIGHT` in `src/core/constants.js`.
- Use crisp pixel-art rendering by default (`pixelArt`, `antialias: false`, `roundPixels: true`). Claudia's enlarged character artwork is the deliberate exception and uses linear filtering so her face stays smooth.
- Backgrounds should establish the place first: church and trees for La Plaza and Pavo Real, the garden for Patio, the countryside for Romería, the school, bullring, home and factory. Gameplay silhouettes must remain distinct from the background.
- Keep scene layers in the shared depth order from `DEPTH` in `src/core/constants.js`:

| Layer | Depth | Examples |
| --- | --- | --- |
| Backdrop | `-100` | Level panoramas and church backdrop |
| Scenery | `-30` | Parallax hills, buildings, trees |
| Decoration | `-5` | Non-colliding background props |
| Platform | `5` | Ground, platforms, barriers, goal |
| Collectible | `10` | Stars |
| Enemy | `20` | Animals, family bosses, robots |
| Player | `30` | Claudia |
| Projectile | `35` | Player stars, dog attack, enemy projectiles |
| Effect | `45` | Bursts, particles |
| HUD | `100` | Panels, counters, buttons |

- Panels sit over the playfield with generous padding and rounded corners. Overlays dim the scene with ink (`#17223b` or `#0d1426`) so modal text and buttons stay readable.

## Color palette

The core palette lives in `COLORS` in `src/core/constants.js`. Reuse these values before introducing a new color.

| Token | Hex | Primary use |
| --- | --- | --- |
| Ink | `#17223b` | Text strokes, shadows, HUD and modal panels, dark overlays |
| Cream | `#fff5d6` | Body text, panel borders, button outlines, highlights |
| Yellow | `#ffd166` | Titles, boss and timer labels, level names, goal labels, collectible warmth |
| Coral | `#ef476f` | Default action color and energetic accents |
| Mint | `#70e1b2` | Confirmation, checkpoints, ready states, speaker labels, success feedback |
| Sky | `#75ccee` | Friendly secondary highlights and jump/touch accents |
| Blue | `#4385be` | Primary buttons and selected level cards |

Derived UI colors currently used by shared widgets and overlays:

| Hex | Use |
| --- | --- |
| `#0d1426` | Modal backdrop tint |
| `#354766` | Small utility icon buttons (sound, fullscreen) |
| `#536b7c` | Secondary buttons and alternate level cards |
| `#ff6b88` | Button hover state |
| `#ff91a6` | Health hearts and health bonus text |
| `#10182c` | Button drop shadow, usually at low alpha |
| `#fff5d6` | Panel and button borders at low/high alpha as appropriate |

Color rules:

- Yellow is for **attention and headers**, not long paragraphs.
- Mint is for **positive state and confirmation** (checkpoint, ready, successful exit, speaker label).
- Cream is the default reading color for body copy, hints and secondary labels.
- Coral and blue are for actions. Use blue for the main action, slate for secondary actions, and coral for energetic/default emphasis.
- Do not rely on color alone to communicate damage, danger or state. Pair color with an icon, label or shape (hearts, `READY`, `EXIT OPEN`, boss counter).

### Level accents

Each registry entry has an `accent` used for the HUD level name. Keep it consistent with the level mood:

| Level | Accent |
| --- | --- |
| Patio | `#a8db79` |
| La Plaza | `#ffd166` |
| Pavo Real | `#70e1b2` |
| Romería | `#ffd166` |
| Examen de Mates | `#ffb88c` |
| Capea | `#ffd166` |
| Mamá | `#ffb88c` |
| Nivel Secreto | `#70e1b2` |

## Typography

Shared text uses the system font stack in `src/ui/widgets.js`:

`"Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif`

Use `text()` instead of creating raw Phaser text where possible so font, stroke, shadow and spacing stay consistent.

- Weight: bold by default; keep text rounded and friendly rather than technical.
- Stroke: ink (`#17223b`), at least 2 px and roughly `fontSize / 10`.
- Shadow: ink, offset `2, 3`, no blur.
- Line spacing: 4 px.
- Alignment: centered by default for titles, dialogs and buttons; left-aligned for HUD and wrapped lists.

Typical scale:

| Role | Size | Color |
| --- | --- | --- |
| Menu title | 49 / 37 | Yellow heading, cream subtitle |
| Overlay heading | 31–37 | Yellow |
| Intro level name | 30 | Yellow |
| Intro message | 25 | Cream, wrapped at about 490 px |
| Button label | 22 (19–24 for utility/compact buttons) | Cream |
| Boss/timer/active HUD label | 22 | Yellow |
| HUD level/score/health | 18–20 | Level accent, cream, pink |
| Hints and dialog body | 16–19 | Cream |
| Speaker/footer/meta text | 11–17 | Mint, cream or yellow |

Keep lines short. A level introduction should be a single conversational line from Claudia, wrapped cleanly and ending with Spanish punctuation where appropriate. Preserve accents and the established Spanish voice in level names and story text.

## Components and controls

All shared widgets live in `src/ui/widgets.js`.

### Panels

- Ink fill (`#17223b`) at about 0.84–0.92 alpha.
- 18 px rounded corners.
- 3 px cream border at about 0.28 alpha.
- Leave at least 24 px of internal padding and keep text away from the border.

### Buttons

- 14 px rounded corners with a 3 px cream border at high opacity.
- Primary: blue (`#4385be`). Secondary: slate (`#536b7c`). Default fallback: coral.
- Include a small top highlight and a dark offset shadow to make buttons feel raised.
- Hover brightens the button and scales it slightly (about 1.035); press shrinks it (about 0.97).
- Minimum comfortable touch height is about 44 px; standard actions are 58 px tall.
- Labels are short and verb-led. Existing examples include `CONTINUAR`, `KEEP PLAYING`, `RESTART LEVEL`, `MAIN MENU`, `NEXT · …` and `REPLAY`.

### HUD and icons

- The HUD is a fixed ink panel across the top with the level number and name on the left, star count and score, hearts, dog status, then utility controls on the right.
- Use consistent symbols: `★` for collectibles/shooting, `♥`/`♡` for health, `Ⅱ` for pause, `♪`/`×` for sound, `⛶` for fullscreen and `✓` for checkpoints.
- Health uses five hearts. Hearts and labels always include the count or status word, not colour alone.
- Sound and fullscreen utility buttons are 48 × 44 px and live at the top right. Keep them clear of gameplay-critical elements.
- The HUD stays fixed while the world scrolls. Keep it opaque enough to read over bright skies.

### Touch controls

- Touch controls live in a DOM layer above the canvas and appear only when a level scene is active (not on the menu or introduction).
- Buttons are large, high-contrast and reachable with thumbs: 68 × 68 px by default, smaller only on short/portrait viewports.
- A four-way analog stick uses the lower left: left/right move, up jumps and down toggles crouch. Shoot and dog occupy the right; keep the dog button visually distinct with its icon and cooldown state.
- Touch targets must not overlap each other or rely on hover. The same actions must remain available from the keyboard.

## Motion and feedback

- UI transitions are quick: fades around 150–350 ms, hover/press tweens around 80–250 ms.
- Scene changes fade through ink tones (`#142432`/`#0d1426`) rather than hard cuts.
- Collecting, checkpoint, hurt, shot and completion feedback should be immediate and readable through short-lived bursts, flashes, text and sound.
- Pausing freezes gameplay and timers, including La Plaza's 30-second countdown. Resuming must not leave a direction stuck.
- Avoid long unskippable animations or effects that obscure hazards. Gameplay clarity comes before decoration.
- Respect reduced-motion preferences where the DOM/CSS layer is concerned; Phaser scenes should keep effects brief and non-disorienting.

## Level and encounter style

- Every level has a stable `id`, a number in registry order, a display name, a short name, a scene, a one-line description, a Claudia introduction and an accent. The current order is:

  1. Patio
  2. La Plaza
  3. Pavo Real
  4. Romería
  5. Examen de Mates
  6. Capea
  7. Mamá
  8. Nivel Secreto

- All levels remain selectable and unlocked. Completing one offers the next in order, with Nivel Secreto as the final level. Do not add lock states.
- Each level starts with a `LevelIntroScene` card: background, large foreground Claudia, level name, Claudia's line and a `CONTINUAR` button. Starting, restarting, replaying or advancing shows the introduction; continuing from a checkpoint skips it.
- Bosses have clear health displays and short hints (`Hit … 20 times! Watch out for …`). Survival and escape objectives get a prominent yellow timer/status label. Exit and goal markers always carry a text label (`EXIT`, `PICNIC!`) so they are not confused with scenery.
- Rewards and hazards should be visually distinct: stars are bright yellow with a glow; projectiles use recognizable shapes and consistent enemy colors; harmful contact uses brief red/pink feedback rather than permanent visual noise.
- Level geometry should be fair first: generous platforms, checkpoints on safe ground, clear jumps and visible hazards. Keep the movement envelope in `docs/physics.md` in mind when placing platforms and obstacles.

## Audio

- Audio is synthesized at runtime through Web Audio in `src/audio/AudioManager.js`; there are no audio files.
- Sound effects should be short, bright and readable: rising tones for jumps/collectibles, lower tones for hits, arpeggios for checkpoints/completion.
- Music is light, looping chiptune-style melody and is selected by theme (bullring, factory or default). Games must stay playable with sound muted.
- Audio starts only after a user gesture and the mute preference is persisted. Never make an audio cue the only indicator of a gameplay event.

## Accessibility and polish checklist

Before adding or changing a screen or level, check:

- [ ] Contrast is clear against the level background; text uses ink stroke/shadow or sits on an ink panel.
- [ ] Important state is conveyed by text/icon/position, not only colour.
- [ ] Primary action, secondary action and back/menu action are visually distinct and keyboard/touch reachable.
- [ ] Touch targets meet the size and spacing rules and do not overlap.
- [ ] Pause, mute, fullscreen and checkpoint retry still work.
- [ ] New text fits at 960 × 540 and on a landscape phone viewport.
- [ ] No runtime asset downloads were added; artwork is embedded or procedurally generated.
- [ ] `npm test`, `npm run build` and relevant browser tests pass.

## Related docs

- [Architecture](architecture.md)
- [Art and audio](art-and-audio.md)
- [Level authoring](levels.md)
- [Physics](physics.md)
- [Testing](testing.md)
