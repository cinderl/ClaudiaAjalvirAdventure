# Art and audio

Claudia comes from the supplied `claudiapixelart.jpg`. `scripts/prepare_art.py` crops documented pose rectangles, flood-fills near-black background connected to the crop edge and exports PNG data URIs into `src/generated/claudia-art.js`. Review the frames when updating the source: JPEG compression and dark interior details mean automatic masking can never guarantee perfect edges. The build inlines the frames; no external image is requested at runtime.

The title screen layers `trees.jpg` over `church.jpg`, removing the trees image's white background at startup. The build embeds both images as data URIs.

The player selects idle, running, jump, fall and crouch frames based on movement; shooting adds a star popper and muzzle flash. The source has limited animation poses: the idle frame is static and the running frames are similar, rather than a newly hand-drawn full animation cycle. The game renders with Phaser's pixel-art settings and nearest-neighbour scaling. Original scenery, enemies, projectiles and effects are drawn using Phaser graphics and cached as generated textures. Environment layers scroll at different rates to produce parallax.

`AudioManager` synthesizes effects and simple background melodies through Web Audio oscillators and noise; there are no external sound files. A user gesture unlocks the audio context. The mute preference is saved when storage is available. The music interval is stopped on scene shutdown; individual sound nodes disconnect after playback.
