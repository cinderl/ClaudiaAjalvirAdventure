import dogSpriteSheet from '../generated/dog-running.png';

const BUTTONS = [
  ['shoot', '★', 'Shoot'], ['dog', '🐕', 'Dog attack (3 second reload)'],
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
  const stick = document.createElement('div');
  stick.className = 'touch-stick';
  stick.dataset.input = 'stick';
  stick.setAttribute('role', 'group');
  stick.setAttribute('aria-label', 'Movement stick: move left or right, up to jump, down to crouch');
  stick.innerHTML = '<span class="touch-stick-base" aria-hidden="true"><span class="touch-stick-arrow touch-stick-up">▲</span><span class="touch-stick-arrow touch-stick-down">▼</span><span class="touch-stick-arrow touch-stick-left">◀</span><span class="touch-stick-arrow touch-stick-right">▶</span><span class="touch-stick-knob"></span></span>';
  root.append(stick);
  const knob = stick.querySelector('.touch-stick-knob');
  const stickPosition = (pointerId, clientX, clientY) => {
    const bounds = stick.getBoundingClientRect();
    const radius = Math.min(bounds.width, bounds.height) * 0.25;
    let dx = clientX - (bounds.left + bounds.width / 2);
    let dy = clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(dx, dy);
    if (distance > radius) {
      dx = dx / distance * radius;
      dy = dy / distance * radius;
    }
    knob.style.setProperty('--stick-x', `${dx}px`);
    knob.style.setProperty('--stick-y', `${dy}px`);
    controller()?.moveStick(pointerId, dx / radius, dy / radius);
  };
  const resetStick = () => {
    knob.style.setProperty('--stick-x', '0px');
    knob.style.setProperty('--stick-y', '0px');
    stick.classList.remove('is-pressed');
  };
  const releaseStick = (event) => {
    controller()?.endStick(event.pointerId);
    resetStick();
    if (stick.hasPointerCapture(event.pointerId)) stick.releasePointerCapture(event.pointerId);
  };
  stick.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const bounds = stick.getBoundingClientRect();
    const radius = Math.min(bounds.width, bounds.height) * 0.25;
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(dx, dy);
    if (!controller()?.startStick(event.pointerId, 0, 0)) return;
    stick.setPointerCapture(event.pointerId);
    stick.classList.add('is-pressed');
    stickPosition(
      event.pointerId,
      bounds.left + bounds.width / 2 + dx * Math.min(1, radius / Math.max(distance, 1)),
      bounds.top + bounds.height / 2 + dy * Math.min(1, radius / Math.max(distance, 1)),
    );
  });
  stick.addEventListener('pointermove', (event) => {
    if (stick.hasPointerCapture(event.pointerId)) stickPosition(event.pointerId, event.clientX, event.clientY);
  });
  stick.addEventListener('pointerup', releaseStick);
  stick.addEventListener('pointercancel', releaseStick);
  stick.addEventListener('lostpointercapture', (event) => {
    controller()?.endStick(event.pointerId);
    resetStick();
  });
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
  const resetAfterFocusLoss = () => {
    if (!document.hidden && document.hasFocus()) return;
    controller()?.clear();
    root.querySelectorAll('.is-pressed').forEach((el) => el.classList.remove('is-pressed'));
    resetStick();
  };
  window.addEventListener('blur', resetAfterFocusLoss);
  document.addEventListener('visibilitychange', resetAfterFocusLoss);
}
