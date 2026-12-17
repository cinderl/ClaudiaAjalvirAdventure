import { GAME_HEIGHT, GAME_WIDTH, PLAYER_PHYSICS } from './core/constants.js';
import { AudioManager } from './audio/AudioManager.js';
import { saveStore } from './core/storage.js';
import { runState } from './core/services.js';
import { installTouchControls } from './input/touchControls.js';
import { suppressBrowserMenus } from './input/preventBrowserMenus.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { LevelIntroScene } from './scenes/LevelIntroScene.js';
import { CountrysideScene, FactoryScene, BullringScene, SquareScene, PeacockScene, HomeScene, SchoolScene, PatioScene } from './scenes/LevelScenes.js';
import { CreditsScene, GameOverScene, LevelCompleteScene, PauseScene } from './scenes/OverlayScenes.js';
import { prepareInstalledOrientation, toggleFullscreen } from './ui/widgets.js';

suppressBrowserMenus();
const audio = new AudioManager(saveStore);
const save = saveStore.load();
audio.muted = save.muted;
const unlock = () => audio.unlock();
window.addEventListener('pointerdown', unlock, { once: true });
window.addEventListener('keydown', unlock, { once: true });

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#17223b',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  render: { antialias: false, pixelArt: true, roundPixels: true, powerPreference: 'high-performance' },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    expandParent: false,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: PLAYER_PHYSICS.gravity }, debug: new URLSearchParams(location.search).has('debug'), fps: 60 },
  },
  scene: [BootScene, MenuScene, LevelIntroScene, CountrysideScene, FactoryScene, BullringScene, SquareScene, PeacockScene, HomeScene, SchoolScene, PatioScene, PauseScene, LevelCompleteScene, GameOverScene, CreditsScene],
  input: { activePointers: 4 },
  disableContextMenu: true,
  callbacks: {
    postBoot(game) {
      game.registry.set('store', saveStore);
      game.registry.set('audio', audio);
      game.registry.set('run', runState);
      game.scene.getScenes(false).forEach((scene) => { scene.audio = audio; });
    },
  },
};

const game = new Phaser.Game(config);
prepareInstalledOrientation();
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyF' && !event.repeat) {
    event.preventDefault();
    toggleFullscreen();
  }
});
// Public for diagnostics and browser tests; game rules never depend on this.
window.game = game;
installTouchControls(game);
document.querySelector('#loading')?.remove();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.scene.getScenes(true).forEach((scene) => {
    if (scene.controls && scene.scene.isActive() && !scene.player?.dead) scene.pauseGame();
  });
});
