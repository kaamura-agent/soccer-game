// All sound is synthesised with WebAudio: no audio files, no network.
// Every call is guarded, so a browser without audio (or a headless shot
// run) simply stays silent.
export class SoundFX {
  constructor() {
    this.context = null;
    this.enabled = true;
  }

  ensureContext() {
    if (this.context) return this.context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      this.context = new Ctor();
    } catch {
      this.context = null;
    }
    return this.context;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  tone(freq, seconds, type, gainValue, when = 0) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(gainValue, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch { /* silent */ }
  }

  thump() {
    // A kicked ball: a low sine that drops fast.
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t0);
      osc.frequency.exponentialRampToValueAtTime(55, t0 + 0.12);
      gain.gain.setValueAtTime(0.5, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    } catch { /* silent */ }
  }

  whistle(blasts) {
    // Referee whistle: one long blast, or two short ones.
    for (let i = 0; i < blasts; i += 1) {
      this.tone(2350, 0.28, 'square', 0.12, i * 0.36);
      this.tone(2480, 0.28, 'square', 0.06, i * 0.36);
    }
  }

  goalCheer() {
    // Rising arpeggio over crowd noise made from filtered noise.
    this.tone(523, 0.16, 'triangle', 0.22, 0);
    this.tone(659, 0.16, 'triangle', 0.22, 0.12);
    this.tone(784, 0.3, 'triangle', 0.26, 0.24);
    this.tone(1047, 0.5, 'triangle', 0.2, 0.36);
    const ctx = this.ensureContext();
    if (!ctx || !this.enabled) return;
    try {
      const length = Math.floor(ctx.sampleRate * 0.9);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) * 0.35;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    } catch { /* silent */ }
  }
}
