export class MicroSlatsLayer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });

    this.cols = options.cols || 28;
    this.rows = options.rows || 14;
    this.speed = options.speed || 0.9;
    this.opacity = options.opacity ?? 0.9;
    this.glintA = options.glintA || [167, 139, 250]; // restrained violet
    this.glintB = options.glintB || [210, 220, 238]; // cold silver

    this.active = options.active ?? true;
    this.disposed = false;
    this.elapsed = 0;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.rafId = null;

    this._resize();
    this._bindEvents();
    if (this.active) {
      this._startLoop();
    }
  }

  _resize() {
    const parent = this.canvas.parentElement || this.canvas;
    const rect = parent.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.round(rect.width));
    this.height = Math.max(1, Math.round(rect.height));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    if (this.active) this._drawFrame();
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    window.addEventListener("resize", this._onResize);
    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.canvas.parentElement);
    }
  }

  setActive(nextActive) {
    const flag = Boolean(nextActive);
    if (flag === this.active || this.disposed) return;
    this.active = flag;
    if (flag) {
      this._resize();
      this._startLoop();
    } else if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _drawFrame() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const t = this.elapsed * this.speed;
    const cols = this.cols;
    const rows = this.rows;
    const cellW = w / cols;
    const cellH = h / rows;

    ctx.globalAlpha = this.opacity;

    for (let r = 0; r < rows; r++) {
      // Subtle perspective tilt across rows
      const rowNorm = r / Math.max(1, rows - 1);
      const depthScale = 0.72 + rowNorm * 0.36;

      for (let c = 0; c < cols; c++) {
        const colNorm = c / Math.max(1, cols - 1);
        const cx = (c + 0.5) * cellW;
        const cy = (r + 0.5) * cellH;

        const waveA = Math.sin(colNorm * 4.8 + rowNorm * 2.6 - t * 1.15);
        const waveB = Math.cos(colNorm * 3.1 - rowNorm * 3.8 + t * 0.78);
        const crest = Math.max(0, (waveA * 0.6 + waveB * 0.4 + 0.2) * 0.75);

        const slatW = cellW * 0.72 * depthScale;
        const slatH = Math.max(1.5, cellH * (0.12 + crest * 0.14));
        const angle = (waveA - waveB) * 0.14;

        // Edge vignette fading softly toward center/corners
        const mixColor = crest > 0.45 ? this.glintB : this.glintA;
        const alpha = 0.05 + crest * 0.22;

        ctx.save();
        ctx.translate(cx, cy + waveA * 3.2);
        ctx.rotate(angle);

        ctx.fillStyle = `rgba(${mixColor[0]}, ${mixColor[1]}, ${mixColor[2]}, ${alpha.toFixed(3)})`;
        ctx.fillRect(-slatW * 0.5, -slatH * 0.5, slatW, slatH);

        // Micro specular top crest hairline on peak slats
        if (crest > 0.55) {
          ctx.fillStyle = `rgba(245, 240, 255, ${((crest - 0.55) * 0.34).toFixed(3)})`;
          ctx.fillRect(-slatW * 0.48, -slatH * 0.5, slatW * 0.96, 1);
        }

        ctx.restore();
      }
    }

    ctx.globalAlpha = 1;
  }

  _startLoop() {
    if (this.rafId || this.disposed) return;
    let last = performance.now();

    const tick = (now) => {
      if (this.disposed || !this.active) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.elapsed += dt;
      this._drawFrame();
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose() {
    this.disposed = true;
    this.active = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener("resize", this._onResize);
    if (this._ro) this._ro.disconnect();
  }
}
