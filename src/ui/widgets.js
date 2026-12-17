import { COLORS, GAME_WIDTH } from '../core/constants.js';

export function text(scene, x, y, value, size = 20, options = {}) {
  return scene.add.text(x, y, value, {
    fontFamily: '"Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif',
    fontSize: `${size}px`, fontStyle: options.bold === false ? 'normal' : 'bold',
    color: options.color || '#fff5d6', align: options.align || 'center',
    stroke: options.stroke === false ? undefined : '#17223b',
    strokeThickness: options.stroke === false ? 0 : Math.max(2, Math.round(size / 10)),
    shadow: options.shadow === false ? undefined : { offsetX: 2, offsetY: 3, color: '#17223b', blur: 0, fill: true },
    lineSpacing: 4,
    ...options,
  }).setOrigin(options.originX ?? 0.5, options.originY ?? 0.5);
}

export function panel(scene, x, y, width, height, color = 0x17223b, alpha = 0.88) {
  return scene.add.graphics().fillStyle(color, alpha).fillRoundedRect(x, y, width, height, 18)
    .lineStyle(3, 0xfff5d6, 0.28).strokeRoundedRect(x, y, width, height, 18);
}

/** A Phaser-native button, automatically scoped to its scene's display list. */
export function button(scene, x, y, label, onClick, options = {}) {
  const width = options.width || 280;
  const height = options.height || 58;
  const color = options.color || COLORS.coral;
  const container = scene.add.container(x, y);
  const background = scene.add.graphics();
  const draw = (hover = false) => {
    background.clear();
    background.fillStyle(0x10182c, 0.42).fillRoundedRect(-width / 2 + 3, -height / 2 + 6, width, height, 14);
    background.fillStyle(hover ? 0xff6b88 : color).fillRoundedRect(-width / 2, -height / 2, width, height, 14);
    background.lineStyle(3, 0xfff5d6, 0.9).strokeRoundedRect(-width / 2, -height / 2, width, height, 14);
    background.fillStyle(0xffffff, 0.18).fillRoundedRect(-width / 2 + 7, -height / 2 + 6, width - 14, 8, 4);
  };
  draw();
  const labelText = text(scene, 0, 1, label, options.fontSize || 22, { strokeThickness: 3 });
  container.add([background, labelText]);
  container.setSize(width, height).setInteractive({ useHandCursor: true });
  container.on('pointerover', () => { draw(true); scene.tweens.add({ targets: container, scale: 1.035, duration: 80 }); });
  container.on('pointerout', () => { draw(false); container.setScale(1); });
  container.on('pointerdown', () => {
    scene.audio?.unlock();
    scene.audio?.play('click');
    container.setScale(0.97);
  });
  container.on('pointerup', () => { container.setScale(1); onClick(); });
  container.label = labelText;
  container.background = background;
  return container;
}

export function addAudioButton(scene, x = GAME_WIDTH - 38, y = 34) {
  const label = scene.audio.muted ? '×' : '♪';
  const control = button(scene, x, y, label, () => {
    const muted = scene.audio.toggle();
    control.label.setText(muted ? '×' : '♪');
  }, { width: 48, height: 44, fontSize: 24, color: 0x354766 });
  control.setScrollFactor(0).setDepth(150);
  return control;
}

async function lockLandscape() {
  try { await screen.orientation?.lock?.('landscape'); } catch { /* Not supported or not permitted by this browser. */ }
}

/** Toggle browser fullscreen for the whole game page, including touch controls. */
export async function toggleFullscreen() {
  if (document.fullscreenElement) {
    screen.orientation?.unlock?.();
    try { await document.exitFullscreen?.(); } catch { /* Fullscreen is optional. */ }
  } else {
    await requestFullscreen();
  }
}

/** Call from a user gesture: browsers may reject fullscreen or orientation lock. */
export async function requestFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  } catch { /* The installed app or browser may not support fullscreen. */ }
  await lockLandscape();
}

export function prepareInstalledOrientation() {
  if (window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) lockLandscape();
}

export function addFullscreenButton(scene, x = GAME_WIDTH - 96, y = 34) {
  const label = document.fullscreenElement ? '×' : '⛶';
  const control = button(scene, x, y, label, () => toggleFullscreen(), {
    width: 48, height: 44, fontSize: 24, color: 0x354766,
  });
  control.setScrollFactor(0).setDepth(150);
  const updateLabel = () => control.label.setText(document.fullscreenElement ? '×' : '⛶');
  document.addEventListener('fullscreenchange', updateLabel);
  scene.events.once('shutdown', () => document.removeEventListener('fullscreenchange', updateLabel));
  return control;
}

export function addTitle(scene, title, subtitle) {
  const heading = text(scene, GAME_WIDTH / 2, 67, title, 49, { color: '#ffd166', strokeThickness: 8 });
  const sub = text(scene, GAME_WIDTH / 2, 122, subtitle, 37, { color: '#fff5d6', strokeThickness: 7 });
  return { heading, sub };
}
