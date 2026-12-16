/** Lightweight Web Audio synthesizer; no downloaded sound or music assets. */
export class AudioManager {
  constructor(saveStore) {
    this.saveStore = saveStore;
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.theme = 'countryside';
  }

  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.22, this.context.currentTime, 0.015);
    this.saveStore.patch({ muted: this.muted });
  }

  toggle() {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  tone(frequency, duration, { type = 'square', volume = 0.12, slide = 0, delay = 0 } = {}) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  noise(duration = 0.15, volume = 0.1) {
    if (!this.context || this.muted) return;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) channel[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }

  play(name) {
    this.unlock();
    switch (name) {
      case 'jump': this.tone(260, 0.14, { slide: 250, volume: 0.09 }); break;
      case 'shoot': this.tone(720, 0.08, { slide: -380, volume: 0.065 }); break;
      case 'hit': this.tone(160, 0.07, { slide: -60, volume: 0.08 }); break;
      case 'enemyShoot': this.tone(210, 0.13, { type: 'sawtooth', slide: -90, volume: 0.05 }); break;
      case 'hurt': this.tone(240, 0.22, { type: 'sawtooth', slide: -150, volume: 0.08 }); break;
      case 'collect':
        this.tone(660, 0.09, { volume: 0.08 });
        this.tone(990, 0.14, { volume: 0.07, delay: 0.07 });
        break;
      case 'explode': this.noise(0.3, 0.16); this.tone(100, 0.28, { slide: -50, volume: 0.1 }); break;
      case 'checkpoint': [523, 659, 784].forEach((note, i) => this.tone(note, 0.16, { delay: i * 0.09, volume: 0.06 })); break;
      case 'complete': [523, 659, 784, 1047].forEach((note, i) => this.tone(note, 0.35, { delay: i * 0.13, volume: 0.08 })); break;
      case 'click': this.tone(440, 0.05, { volume: 0.04 }); break;
      default: break;
    }
  }

  startMusic(theme) {
    this.stopMusic();
    this.theme = theme;
    this.musicStep = 0;
    const melody = theme === 'bullring'
      ? [392, 392, 440, 494, 523, 494, 440, 392, 349, 349, 392, 440, 392, 349, 330, 294]
      : theme === 'factory' ? [196, 247, 294, 247, 220, 262, 330, 262] : [262, 330, 392, 330, 294, 349, 440, 392];
    this.musicTimer = window.setInterval(() => {
      if (!this.context || this.context.state !== 'running' || this.muted) return;
      const note = melody[this.musicStep % melody.length];
      this.tone(note, 0.16, { type: theme === 'bullring' ? 'sawtooth' : 'triangle', volume: theme === 'bullring' ? 0.014 : 0.022 });
      if (this.musicStep % 2 === 0) this.tone(note / 2, 0.24, { type: 'square', volume: 0.012 });
      if (theme === 'bullring' && this.musicStep % 4 === 0) this.noise(0.06, 0.012);
      this.musicStep += 1;
    }, theme === 'bullring' ? 200 : 240);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
