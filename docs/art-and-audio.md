# Art and audio

Source artwork lives in `img/`. Claudia's idle and action poses come from `img/claudiapixelart.png`; the eight running frames come from `img/ClaudiaRunning.png`. `scripts/prepare_art.py` crops the reviewed pose bounds, flood-fills the connected near-black matte, and exports PNG data URIs into `src/generated/claudia-art.js`. Mum's running and jump poses come from the transparent `img/Mum.png`; Teacher and stork artwork come from green-screen `img/Teacher.png` and `img/stork.png`, with the connected green matte removed by the preparation scripts. Review extracted frames when updating a source: masking can never guarantee perfect edges, and dark interior details must remain intact. The build inlines the frames; no external image is requested at runtime.

The title screen layers `img/trees.jpg` over `img/church.jpg`, removing the trees image's white background at startup. The build embeds both images as data URIs.

The player selects idle, running, jump, fall and crouch frames based on movement; shooting adds a star popper and muzzle flash. Claudia's artwork is linearly filtered when enlarged, while the rest of the game retains its pixel-art settings. Original scenery, enemies, projectiles and effects are drawn using Phaser graphics and cached as generated textures. Environment layers scroll at different rates to produce parallax.

`AudioManager` synthesizes effects and simple background melodies through Web Audio oscillators and noise; there are no external sound files. A user gesture unlocks the audio context. The mute preference is saved when storage is available. The music interval is stopped on scene shutdown; individual sound nodes disconnect after playback.
