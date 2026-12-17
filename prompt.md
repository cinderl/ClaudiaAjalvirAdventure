Game Development Prompt: Claudia's Ajalvir Adventure

Act as a senior 2D arcade game developer and pixel-art artist. Create a complete, polished, playable 2D side-scrolling action platformer called "Claudia's Ajalvir Adventure", developed using JavaScript and Phaser 3.

1. Artistic Direction and Visual Style

The game should take inspiration from the visual presentation and gameplay scale of classic arcade run-and-gun games such as Metal Slug.

Important: Use Metal Slug ONLY as a reference for visual proportions, character size, animation quality, environmental detail, and side-scrolling gameplay. Do NOT copy its characters, weapons, enemies, environments, assets, themes or distinctive designs. Create a completely original visual identity.

The desired aesthetic:

- Detailed, colourful, high-quality 2D pixel art.
- Large, recognisable characters with expressive animations.
- Detailed backgrounds with multiple layers and parallax scrolling.
- Rich environments full of small visual details.
- Large enemies and interesting obstacles.
- Smooth character movement and fluid animations.
- A vibrant arcade atmosphere.

Character proportions and screen composition

This is a critical requirement:

- The main character should be relatively large, occupying approximately 20–25% of the screen height when standing.
- Characters must have detailed bodies, faces, clothing, arms and legs.
- Enemies should be similarly substantial in size, not tiny generic sprites.
- Platforms, buildings and environmental elements should be proportioned around the characters.
- Avoid minimalist graphics, tiny geometric characters, flat-colour rectangles or excessively empty environments.
- The player should always be visually prominent and easy to recognise.

Use a game resolution around 960x540 or 1280x720, with a consistent pixel-art rendering style and appropriate pixel scaling.

2. Technical Requirements

- HTML5, JavaScript and Phaser 3 via CDN.
- Deliver the complete game in one "index.html" file.
- No external image, sprite or audio assets.
- Generate graphics programmatically using Phaser Graphics, custom textures and procedural sprite animations.
- Use Phaser Scenes to separate the main menu, levels and game-over screens.
- Use Arcade Physics for movement, collisions and gravity.
- Implement responsive scaling for desktop, tablet and mobile.
- Use pixel-perfect rendering where appropriate ("pixelArt: true", nearest-neighbour scaling).

3. Main Menu

Create a visually impressive introduction screen.

Game title:

CLAUDIA'S AJALVIR ADVENTURE

Include:

- Large animated title.
- Main character prominently displayed.
- Animated countryside background.
- Clouds, trees, grass and environmental details.
- Large PLAY button.
- Controls guide.
- Level progression indicator.

The main menu should feel like the title screen of a classic arcade game.

4. Main Character

Create a detailed, large pixel-art protagonist.

The character should have several distinct animations:

- Idle: breathing and subtle movements.
- Running: fluid running cycle.
- Jumping: appropriate body posture.
- Falling: different animation from jumping.
- Crouching: visibly shorter posture.
- Shooting: shooting animation with visible weapon movement.
- Taking damage: brief visual feedback.

The character must face left or right depending on movement direction.

Movement

- LEFT / RIGHT arrows: horizontal movement.
- UP arrow or SPACE: jump.
- DOWN arrow: crouch.
- Z: shoot a star.
- X: launch the dog.

Implement:

- Responsive acceleration and deceleration.
- Realistic gravity.
- Variable jump height if possible.
- Proper ground detection.
- Collision with platforms and obstacles.

Crouching

When holding DOWN:

- The character must visually crouch.
- Its collision hitbox must become shorter.
- It must be able to move underneath low obstacles.
- It must not be able to stand up if there is insufficient clearance.

5. Shooting and Combat

Implement arcade-style shooting mechanics.

- Press Z to shoot a star, or X to launch the dog.
- Projectiles travel in the direction the character is facing.
- Add a shooting animation.
- Add muzzle flashes and small impact effects.
- Implement a configurable shooting cooldown.
- Projectiles should disappear outside the visible game area.
- Enemies should react visually when hit and disappear or play a defeat animation.

Make the shooting mechanic responsive and satisfying.

6. Enemies and Gameplay Challenges

Create several original enemy types with large, detailed pixel-art designs.

Examples:

- Basic walking enemies.
- Faster enemies.
- Larger, stronger enemies requiring multiple hits.
- Stationary enemies that shoot projectiles.

Enemy behaviour should include:

- Patrol routes.
- Direction changes.
- Simple attack behaviour.
- Collision detection.
- Health and damage states.

The player should be able to eliminate enemies using projectiles.

Add environmental hazards:

- Low obstacles requiring crouching.
- Elevated platforms requiring jumping.
- Gaps and pits.
- Moving hazards.
- Collectible objects and bonuses.

7. Levels and Environments

Implement at least two completely different levels using separate Phaser Scenes.

Level 1: Ajalvir Countryside

A colourful adventure inspired by the surroundings of Ajalvir, Madrid.

Visual elements:

- Blue sky with animated clouds.
- Green countryside.
- Fields and dirt paths.
- Trees, bushes and flowers.
- Small rural buildings.
- Fences and stone walls.
- Distant hills and wind turbines.

Gameplay:

- Several platforming challenges.
- Enemies patrolling the countryside.
- Obstacles requiring crouching.
- Collectible objects.
- A final gate marking the end of the level.

Level 2: The Secret Factory

A completely different industrial environment.

Visual elements:

- Large industrial buildings.
- Metallic platforms.
- Pipes and machinery.
- Moving conveyor belts.
- Animated warning lights.
- Smoke and steam effects.

Gameplay:

- More difficult platform arrangements.
- Stronger enemies.
- Moving hazards.
- More challenging combat.
- A final level boss or large enemy.

Each level should have its own colour palette, background elements, enemy types and gameplay challenges.

8. Camera and Side-Scrolling

Implement a proper side-scrolling camera.

- The camera should follow the player smoothly.
- Levels should be significantly wider than the screen.
- Use parallax scrolling for background layers.
- Keep the player around the central area of the screen.
- Introduce new scenery and enemies as the player progresses.
- Avoid showing large empty areas.

The environments should feel alive and visually rich.

9. Mobile Controls

Provide touch controls:

- LEFT.
- RIGHT.
- JUMP.
- CROUCH.
- SHOOT.

Use large, semi-transparent arcade-style buttons.

Support continuous movement while holding buttons and ensure that releasing a button immediately stops its corresponding input.

10. User Interface

Implement:

- Main menu.
- Current level indicator.
- Score counter.
- Player health or lives.
- Enemy health for stronger enemies.
- Pause button.
- Level completion screen.
- Game-over screen.
- Restart and return-to-menu options.

11. Sound and Visual Effects

Generate simple audio procedurally using Web Audio API.

Include:

- Jump sound.
- Shooting sound.
- Enemy impact sounds.
- Collectible sound.
- Explosion effects.
- Level completion music or sound.

Add particles, muzzle flashes, impact effects and screen feedback.

12. Architecture and Code Quality

The implementation must be robust and maintainable.

- Use separate Phaser Scenes for the menu, levels and game-over screens.
- Use reusable classes for the player, enemies, projectiles and interactive objects.
- Initialise physics groups before registering collision handlers.
- Correctly manage physics bodies when changing the player's crouching state.
- Prevent standing up inside obstacles.
- Ensure all keyboard and touch controls work reliably.
- Properly destroy or recycle enemies and projectiles.
- Avoid memory leaks and duplicated event listeners.
- Ensure transitions between levels work correctly.
- Test the complete gameplay flow.

13. Final Deliverable

Return the complete, executable "index.html" file.

Do not provide partial snippets, pseudocode or simplified demonstrations.

The game should look and feel like a proper classic arcade side-scrolling action platformer, with large characters, detailed pixel art, fluid animations, rich environments and engaging gameplay.

The visual scale, character proportions and environmental richness are essential requirements. Do not compromise them by using tiny sprites or basic geometric shapes.

Game title: CLAUDIA'S AJALVIR ADVENTURE.
