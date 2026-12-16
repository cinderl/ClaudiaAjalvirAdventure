import dogSpriteSheet from '../generated/dog-running.png';

const BUTTONS = [
  ['left', '◀', 'Move left'], ['right', '▶', 'Move right'],
  ['jump', '▲', 'Jump'], ['crouch', '▼', 'Crouch'], ['shoot', '★', 'Shoot'], ['dog', '🐕', 'Dog attack (3 second reload)'],
];

/** DOM controls sit above the canvas and remain usable with several fingers. */
export function installTouchControls(game) {
  const root = document.querySelector('#touch-controls');
  const enabled = new URLSearchParams(location.search).has('touch') || matchMedia('(pointer: coarse)').matches;
  if (!enabled) return;
  const controller = () => game.scene.getScenes(true).map((scene) => scene.controls).find(Boolean);
  const syncVisibility = () => {
    const visible = Boolean(controller()) || game.scene.isActive('PauseScene');
    root.classList.toggle('is-visible', visible);
    root.setAttribute('aria-hidden', String(!visible));
  };
  game.events.on('poststep', syncVisibility);
  for (const [action, symbol, label] of BUTTONS) {
    const button = document.createElement('button');
    button.className = `touch-button touch-${action}`;
    button.dataset.input = action;
    button.setAttribute('aria-label', label);
    if (action === 'dog') {
      button.style.setProperty('--dog-icon', `url("${dogSpriteSheet}")`);
      button.setAttribute('aria-disabled', 'true');
    } else {
      button.textContent = symbol;
    }
    const release = (event) => {
      controller()?.release(action, event.pointerId);
      button.classList.remove('is-pressed');
      if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
    };
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      controller()?.press(action, event.pointerId);
      button.classList.add('is-pressed');
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', (event) => {
      controller()?.release(action, event.pointerId);
      button.classList.remove('is-pressed');
    });
    button.addEventListener('pointerleave', (event) => {
      if (event.buttons) {
        controller()?.release(action, event.pointerId);
        button.classList.remove('is-pressed');
      }
    });
    button.addEventListener('contextmenu', (event) => event.preventDefault());
    root.append(button);
  }
  const dogButton = root.querySelector('[data-input="dog"]');
  const syncDogCooldown = () => {
    const scene = controller()?.scene;
    const remaining = scene?.player ? scene.player.dogReadyAt - scene.time.now : 0;
    const reloading = remaining > 0;
    dogButton?.classList.toggle('is-reloading', reloading);
    dogButton?.setAttribute('aria-disabled', String(reloading));
    dogButton?.setAttribute('aria-label', reloading
      ? `Dog attack reloading, ${Math.ceil(remaining / 1000)} seconds remaining`
      : 'Dog attack (3 second reload)');
  };
  game.events.on('poststep', syncDogCooldown);
  window.addEventListener('blur', () => root.querySelectorAll('.is-pressed').forEach((el) => el.classList.remove('is-pressed')));
}
