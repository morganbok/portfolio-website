function createGrayMistGrainSprite() {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0.0, "rgba(162, 170, 184, 1.0)");
  g.addColorStop(0.45, "rgba(154, 162, 176, 0.45)");
  g.addColorStop(1.0, "rgba(148, 156, 170, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function createEmberSprite([r, g, b]) {
  const size = 48;
  const half = size * 0.5;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.88)`);
  grad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, 0.36)`);
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = "rgba(255, 244, 251, 0.96)";
  ctx.beginPath();
  ctx.ellipse(half, half, 4.8, 3.0, -0.35, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export class AtmosphereLayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.disposed = false;
    this.scrollVel = 0;
    this.elapsed = 0;

    this.mistGrainSprite = createGrayMistGrainSprite();
    this.mistParticles = this._initMistParticles();
    this.embers = this._initEmbers();

    this._resize();
    this._bindEvents();
    this._startLoop();
  }

  _initMistParticles() {
    const items = [];
    // 85 fine misty aerosol grains + 45 airy translucent micro-puffs
    for (let i = 0; i < 130; i++) {
      const isGrain = i < 85;
      // Weight mist mainly along lower 50% waterline and side atmosphere
      const yBias = 0.48 + Math.pow(Math.random(), 0.72) * 0.54;
      const xPos = Math.random();
      const z = 0.35 + Math.random() * 0.65;

      items.push({
        isGrain,
        x: xPos,
        y: yBias,
        z,
        radius: isGrain ? 2 + Math.random() * 4 : 16 + Math.random() * 26,
        alpha: isGrain ? 0.04 + Math.random() * 0.07 : 0.022 + Math.random() * 0.030,
        baseWind: (0.014 + Math.random() * 0.016) * (0.65 + z * 0.55),
        phase: Math.random() * Math.PI * 2,
      });
    }
    return items;
  }

  _initEmbers() {
    const embers = [];
    // Palette matched 1:1 to 4K mech video sparks (70% electric magenta-violet, 30% warm crimson-orange)
    const magentaViolet = [
      [232, 67, 147], // #e84393
      [217, 70, 239], // #d946ef
      [192, 38, 211], // #c026d3
    ];
    const warmCrimson = [
      [251, 113, 133], // #fb7185
      [249, 115, 22],  // #f97316
    ];

    const pickSprite = (() => {
      const cache = new Map();
      return (idx) => {
        const rgb =
          idx % 10 < 7
            ? magentaViolet[idx % magentaViolet.length]
            : warmCrimson[idx % warmCrimson.length];
        const key = rgb.join(",");
        if (!cache.has(key)) cache.set(key, createEmberSprite(rgb));
        return cache.get(key);
      };
    })();

    const addBand = (count, band) => {
      for (let i = 0; i < count; i++) {
        let z = 0.3;
        let coreRadius = 1.0;
        let bloomMult = 1.8;
        let alpha = 0.65;

        if (band === "far") {
          z = 0.18 + Math.random() * 0.24;
          coreRadius = 0.8 + Math.random() * 0.5;
          bloomMult = 1.8;
          alpha = 0.50 + Math.random() * 0.28;
        } else if (band === "mid") {
          z = 0.45 + Math.random() * 0.35;
          coreRadius = 1.4 + Math.random() * 0.9;
          bloomMult = 2.1;
          alpha = 0.72 + Math.random() * 0.23;
        } else {
          z = 0.86 + Math.random() * 0.14;
          coreRadius = 2.6 + Math.random() * 1.2;
          bloomMult = 2.3;
          alpha = 0.78 + Math.random() * 0.17;
        }

        embers.push({
          band,
          x: Math.random(),
          y: Math.random(),
          z,
          coreRadius,
          bloomMult,
          sprite: pickSprite(embers.length),
          alpha,
          vy: -(0.012 + z * 0.026),
          vx: (Math.random() - 0.5) * 0.014,
          curlFreq: 0.8 + Math.random() * 1.0,
          curlAmp: 0.008 + z * 0.012,
          phase: Math.random() * Math.PI * 2,
          flickerSpeed: 2.2 + Math.random() * 2.6,
        });
      }
    };

    addBand(16, "far");
    addBand(20, "mid");
    addBand(6, "near");
    return embers;
  }

  _resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.dpr = 1;
    this.width = Math.max(1, Math.round(rect.width));
    this.height = Math.max(1, Math.round(rect.height));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    window.addEventListener("resize", this._onResize);
    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.canvas.parentElement);
    }
  }

  nudgeScroll(deltaProgress) {
    const clamped = Math.max(-0.08, Math.min(0.08, deltaProgress));
    this.scrollVel = Math.max(-2.0, Math.min(2.0, this.scrollVel + clamped * 28));
  }

  _startLoop() {
    let last = performance.now();

    const tick = (now) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        last = now;
        return;
      }

      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.elapsed += dt;
      this.scrollVel *= Math.exp(-dt * 4.2);

      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Airy translucent neutral-gray particle mist along curl-wave flow field
      const t = this.elapsed;
      for (let i = 0; i < this.mistParticles.length; i++) {
        const m = this.mistParticles[i];
        const curlVx = m.baseWind + Math.cos(m.y * 4.5 + t * 0.65) * 0.012;
        const curlVy = Math.sin(m.x * 3.2 - t * 0.52) * 0.006 - 0.004;

        m.x += (curlVx + this.scrollVel * 0.025 * m.z) * dt;
        m.y += (curlVy - this.scrollVel * 0.015 * m.z) * dt;

        if (m.x > 1.06) m.x = -0.06;
        if (m.x < -0.06) m.x = 1.06;
        if (m.y < 0.42) m.y = 1.04;
        if (m.y > 1.06) m.y = 0.45;

        // Soft fade near upper edge of mist band (y ~ 0.45..0.60)
        const heightFade = Math.max(0, Math.min(1, (m.y - 0.44) / 0.18));
        const breathe = 0.85 + 0.15 * Math.sin(t * 0.9 + m.phase);
        const alpha = m.alpha * heightFade * breathe;
        if (alpha <= 0.002) continue;

        const px = m.x * w;
        const py = m.y * h;
        const r = m.radius;

        ctx.globalAlpha = alpha;
        ctx.drawImage(this.mistGrainSprite, px - r, py - r, r * 2, r * 2);
      }

      // 2. Video-matched incandescent embers (hot white-pink core + tight crimson/magenta bloom, NO ring bokeh)
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < this.embers.length; i++) {
        const p = this.embers[i];
        const boost = 1 + Math.abs(this.scrollVel) * 0.9 * p.z;
        const instVy = p.vy * boost - this.scrollVel * 0.08 * p.z;
        const instVx = p.vx + Math.sin(t * p.curlFreq + p.phase) * p.curlAmp;

        p.x += instVx * dt;
        p.y += instVy * dt;

        if (p.y < -0.05) p.y = 1.04;
        if (p.y > 1.06) p.y = -0.04;
        if (p.x < -0.04) p.x = 1.04;
        if (p.x > 1.05) p.x = -0.03;

        const sx = p.x * w;
        const sy = p.y * h;
        const flicker = 0.78 + 0.22 * Math.sin(t * p.flickerSpeed + p.phase);
        const bloomR = p.coreRadius * p.bloomMult;

        ctx.globalAlpha = Math.min(1, p.alpha * flicker);
        ctx.drawImage(p.sprite, sx - bloomR, sy - bloomR, bloomR * 2, bloomR * 2);
      }

      ctx.globalAlpha = 1;
      ctx.restore();
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener("resize", this._onResize);
    if (this._ro) this._ro.disconnect();
  }
}
