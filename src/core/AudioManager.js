export class AudioManager {
  constructor(volume = 0.7, muted = false) {
    this.volume = volume;
    this.muted = muted;
    this.ctx = null;
  }

  ensureContext() {
    if (this.muted || this.volume <= 0) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setSettings({ masterVolume, muted }) {
    if (typeof masterVolume === 'number') this.volume = Math.max(0, Math.min(1, masterVolume));
    if (typeof muted === 'boolean') this.muted = muted;
  }

  playTone({ freq = 440, endFreq = freq, duration = 0.12, type = 'sine', gain = 0.14 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);

    const peak = Math.max(0.0001, gain * this.volume);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playEat(isLarge = false) {
    if (isLarge) {
      this.playTone({ freq: 520, endFreq: 880, duration: 0.14, type: 'triangle', gain: 0.16 });
      setTimeout(() => this.playTone({ freq: 780, endFreq: 1180, duration: 0.14, type: 'sine', gain: 0.12 }), 45);
    } else {
      this.playTone({ freq: 420 + Math.random() * 90, endFreq: 640, duration: 0.08, type: 'sine', gain: 0.1 });
    }
  }

  playSting() {
    this.playTone({ freq: 240, endFreq: 110, duration: 0.09, type: 'sawtooth', gain: 0.065 });
  }

  playLevelUp() {
    this.playTone({ freq: 392, endFreq: 523.25, duration: 0.16, type: 'triangle', gain: 0.16 });
    setTimeout(() => this.playTone({ freq: 523.25, endFreq: 783.99, duration: 0.22, type: 'triangle', gain: 0.16 }), 90);
  }

  playPickup() {
    this.playTone({ freq: 660, endFreq: 990, duration: 0.15, type: 'sine', gain: 0.15 });
  }

  playDeath() {
    this.playTone({ freq: 140, endFreq: 38, duration: 0.45, type: 'sawtooth', gain: 0.24 });
  }
}
