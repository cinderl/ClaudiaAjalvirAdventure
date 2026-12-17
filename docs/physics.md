# Physics and tuning

The world uses Phaser Arcade Physics at a logical resolution of 960 × 540. Positions and distances are logical pixels, velocities are pixels per second, and acceleration/gravity are pixels per second squared. Responsive scaling changes presentation, not the world units. All central player values live in `src/core/constants.js` under `PLAYER_PHYSICS`.

## Movement

| Parameter | Default | Meaning |
| --- | ---: | --- |
| Maximum running speed | 235 px/s | Horizontal speed cap |
| Ground / air acceleration | 1800 / 1050 px/s² | How quickly the player reaches the target speed |
| Ground / air braking | 2100 / 120 px/s² | Deceleration after releasing direction |
| Gravity | 1650 px/s² | Downward world acceleration |
| Jump velocity | −620 px/s | Initial upward velocity |
| Crouch-jump velocity | −760 px/s | Higher jump launched from crouch |
| Jump cut | −245 px/s | Releasing jump early cuts upward speed |
| Coyote time | 130 ms | Jump shortly after leaving a ledge |
| Jump buffer | 140 ms | A slightly early jump triggers on landing |
| Maximum fall speed | 780 px/s | Limits downward speed |

Ignoring collision and jump cutting, a normal initial speed of 620 and gravity of 1650 imply a theoretical peak height of `620² / (2 × 1650) ≈ 116.5 px`; a crouch-jump at 760 reaches `760² / (2 × 1650) ≈ 175 px`. Level design should allow for body dimensions, discrete physics steps and moving platforms, not rely on theoretical limits. Jump cutting, buffered input and coyote time make the controls more forgiving.

`src/main.js` and `BaseLevelScene` both read world gravity from `PLAYER_PHYSICS.gravity`.

Romería (`countryside`) uses the generated ground strip's visible grass line as its physics surface, 36 px below the artwork tile's top. Keep ground-enemy feet and checkpoints on that line; the rocks below are scenery, not the walk surface.

## Collision bodies and crouching

The standing body is 42 × 106 px; crouching reduces it to 42 × 62 px, with the feet anchored. A fixed-scale, invisible sprite owns the Arcade body; a separate image renders Claudia's poses. Animation texture and scale changes therefore cannot move or resize the body. Artwork is positioned after the physics post-update so its feet follow the resolved body. When crouching changes the body height, the body position, offset, previous physics-step position and previous frame position are shifted together; this prevents the resize from being applied again as movement. Crouch toggles on each press; pressing again or jumping requests standing. The space above the crouched body is checked against bodies marked `isSolid`, and Claudia remains crouched until there is room. Test both sides of tunnels, platform edges and moving obstacles after changing body sizes. Low obstacles are placed so their ground clearance is between these heights.

Static blocks and dynamic moving platforms belong to separate groups. Elevated platforms are one-way: Claudia can jump through their underside and land on top, while ground and obstacle blocks remain solid. They only catch her when descending from above; if a short jump ends inside a platform, she falls back through instead of colliding with its sides. Moving platforms are immovable Arcade bodies with velocity; velocity is limited to the intended sine wave's maximum speed to prevent instability when physics falls behind rendering. Conveyors add a small horizontal displacement on contact. Pits are real gaps. Falling below the level costs one heart and respawns at the current checkpoint; losing all hearts offers unlimited retries. Damage grants temporary invulnerability to avoid repeated instant hits.

Movement calculations in `src/core/math.js` use seconds; the player controller limits the movement calculation's frame delta to 50 ms. Test changes at normal and reduced frame rates. Keep acceleration, obstacle gaps and enemy speeds in balance: this is intended to be an easy game, not a precision platformer.
