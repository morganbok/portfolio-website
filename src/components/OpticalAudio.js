// Web Audio mechanical foley: detents, latches, switches. Zero audio assets.
export class OpticalAudio {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.master = null;
    this._noise = null;
    this._lastDetent = 0;
  }

  _ensureContext() {
    if (typeof window === "undefined") return false;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 4;
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.85;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        // Shared 0.25s white noise buffer for transient bursts
        const len = Math.floor(this.ctx.sampleRate * 0.25);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
        this._noise = buf;
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (this.enabled && !this._ensureContext()) this.enabled = false;
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  _ready() {
    return this.enabled && this.ctx && this.ctx.state === "running";
  }

  // Filtered noise transient — the body of every mechanical click
  _burst(t, { freq = 3200, q = 6, gain = 0.2, decay = 0.012, type = "bandpass" } = {}) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.0012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.2);
    src.stop(t + decay + 0.02);
  }

  // Short resonant ping — metal body resonance
  _ping(t, { freq = 1800, gain = 0.05, decay = 0.03, to = null } = {}) {
    const o = this.ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + decay);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + decay + 0.02);
  }

  // Lens focus-ring detent (rate-limited, used while scrubbing)
  playDetent(strength = 1) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (now - this._lastDetent < 0.028) return;
    this._lastDetent = now;
    try {
      this._burst(now, { freq: 4200, q: 9, gain: 0.07 * strength, decay: 0.008 });
      this._ping(now, { freq: 2600, gain: 0.012 * strength, decay: 0.012 });
    } catch {
      /* ignore */
    }
  }

  // Heavier ratchet when a camera stop locks in
  playChapterTick() {
    if (!this._ready()) return;
    try {
      const t = this.ctx.currentTime;
      this._burst(t, { freq: 900, q: 1.4, gain: 0.16, decay: 0.03, type: "lowpass" });
      this._burst(t + 0.004, { freq: 3600, q: 7, gain: 0.13, decay: 0.012 });
      this._ping(t + 0.002, { freq: 1350, gain: 0.03, decay: 0.05, to: 1100 });
    } catch {
      /* ignore */
    }
  }

  // Micro-switch toggle (tabs, view modes)
  playTabSlide() {
    if (!this._ready()) return;
    try {
      const t = this.ctx.currentTime;
      this._burst(t, { freq: 5200, q: 8, gain: 0.1, decay: 0.007 });
      this._burst(t + 0.018, { freq: 3000, q: 6, gain: 0.06, decay: 0.009 });
    } catch {
      /* ignore */
    }
  }

  playSwitch() {
    this.playTabSlide();
  }

  // Window latch: soft thunk + catch
  playLatch() {
    if (!this._ready()) return;
    try {
      const t = this.ctx.currentTime;
      this._ping(t, { freq: 180, gain: 0.08, decay: 0.07, to: 90 });
      this._burst(t, { freq: 600, q: 1, gain: 0.08, decay: 0.035, type: "lowpass" });
      this._burst(t + 0.03, { freq: 3800, q: 8, gain: 0.08, decay: 0.01 });
    } catch {
      /* ignore */
    }
  }

  playPipToggle(isOpen) {
    if (!this._ready()) return;
    try {
      const t = this.ctx.currentTime;
      this._ping(t, { freq: isOpen ? 520 : 760, gain: 0.04, decay: 0.09, to: isOpen ? 760 : 420 });
      this._burst(t + 0.05, { freq: 3400, q: 7, gain: 0.07, decay: 0.01 });
    } catch {
      /* ignore */
    }
  }
}
