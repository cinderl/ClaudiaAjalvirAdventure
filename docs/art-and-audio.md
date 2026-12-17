# Art and audio

Source artwork lives in `img/`. Claudia's idle and action poses come from `img/claudiapixelart.jpg`; the eight running frames come from `img/ClaudiaRunning.jpg`, split into equal-width cells. `scripts/prepare_art.py` flood-fills near-black background connected to each crop's edge and exports PNG data URIs into `src/generated/claudia-art.js`. Review the frames when updating either source: JPEG compression and dark interior details mean automatic masking can never guarantee perfect edges. The build inlines the frames; no external image is requested at runtime.

The title screen layers `img/trees.jpg` over `img/church.jpg`, removing the trees image's white background at startup. The build embeds both images as data URIs.

The player selects idle, running, jump, fall and crouch frames based on movement; shooting adds a star popper and muzzle flash. Claudia's artwork is linearly filtered when enlarged, while the rest of the game retains its pixel-art settings. Original scenery, enemies, projectiles and effects are drawn using Phaser graphics and cached as generated textures. Environment layers scroll at different rates to produce parallax.

`AudioManager` synthesizes effects and simple background melodies through Web Audio oscillators and noise; there are no external sound files. A user gesture unlocks the audio context. The mute preference is saved when storage is available. The music interval is stopped on scene shutdown; individual sound nodes disconnect after playback.
