import { TRANSLATIONS } from "../data/site.js";

// Interactive "variable-depth real-time stitching" simulator for the FPGA thesis.
// Two virtual cameras overlap in a central band. A fixed single-plane stitch only
// aligns the far plane, so near structures tear and ghost as depth changes; the
// FPGA mode re-aligns row by row as the line-buffer scan passes.

const VW = 1600;
const VH = 900;
const BAND_X0 = 0.42 * VW;
const BAND_X1 = 0.58 * VW;
const STRIPS = 30;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FEATURES = [
  { x: 800, y: 560, kind: "target" },
  { x: 700, y: 290, kind: "beam" },
  { x: 905, y: 290, kind: "beam" },
];

export class StitchLab {
  constructor(container, { getLang = () => "zh", compact = false, onInteract = null } = {}) {
    this.container = container;
    this.getLang = getLang;
    this.compact = compact;
    this.onInteract = onInteract;

    this.mode = "split";
    this.depth = 0.38; // 0 = near, 1 = far
    this.split = 0.5;
    this.scanY = 0;
    this.aligned = new Float32Array(STRIPS);
    this.lastInteract = -1e9;
    this.active = false;
    this.inView = true;
    this.disposed = false;
    this._t = 0;

    this._buildDom();
    this._bind();
    this._resize();
    const d0 = this._disparity();
    this.aligned.fill(d0);
    this.setActive(true);
  }

  _tr(key) {
    const lang = this.getLang();
    return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.zh[key] ?? key;
  }

  _buildDom() {
    const root = document.createElement("div");
    root.className = `lab${this.compact ? " lab--compact" : ""}`;
    root.setAttribute("data-no-swipe", "");
    root.innerHTML = `
      <div class="lab-screen" data-lab-screen>
        <canvas class="lab-canvas"></canvas>
        <span class="lab-tag lab-tag--l" data-lab-tag-l></span>
        <span class="lab-tag lab-tag--r" data-lab-tag-r></span>
        <div class="lab-divider" data-lab-divider><span class="lab-knob" aria-hidden="true"><i></i><i></i></span></div>
      </div>
      <div class="lab-controls">
        <div class="lab-seg" role="tablist">
          <button type="button" data-lab-mode="split"></button>
          <button type="button" data-lab-mode="fixed"></button>
          <button type="button" data-lab-mode="fpga"></button>
        </div>
        <label class="lab-depth">
          <span class="lab-depth-label" data-lab-depth-label></span>
          <span class="lab-depth-end" data-lab-near></span>
          <input type="range" min="0" max="1" step="0.001" value="${this.depth}" data-lab-range />
          <span class="lab-depth-end" data-lab-far></span>
        </label>
        <div class="lab-tele">
          <div class="lab-tele-item"><b>275</b><i>FPS</i></div>
          ${this.compact ? "" : `<div class="lab-tele-item"><b>362 μs</b><i>/ FRAME</i></div><div class="lab-tele-item"><b>1.28%</b><i>LUT</i></div>`}
          <div class="lab-tele-item lab-tele-item--err"><b data-lab-err>Δ 0.0</b><i data-lab-err-label></i></div>
        </div>
      </div>
      ${this.compact ? "" : `<p class="lab-hint" data-lab-hint></p>`}
    `;
    this.container.appendChild(root);
    this.root = root;
    this.screen = root.querySelector("[data-lab-screen]");
    this.canvas = root.querySelector(".lab-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.dividerEl = root.querySelector("[data-lab-divider]");
    this.rangeEl = root.querySelector("[data-lab-range]");
    this.errEl = root.querySelector("[data-lab-err]");
    this.refreshLang();
    this._syncModeUi();
  }

  refreshLang() {
    const q = (s) => this.root.querySelector(s);
    q("[data-lab-tag-l]").textContent = this._tr("lab.leftTag");
    q("[data-lab-tag-r]").textContent = this._tr("lab.rightTag");
    q("[data-lab-depth-label]").textContent = this._tr("lab.depth");
    q("[data-lab-near]").textContent = this._tr("lab.near");
    q("[data-lab-far]").textContent = this._tr("lab.far");
    q("[data-lab-err-label]").textContent = this._tr("lab.err");
    const hint = q("[data-lab-hint]");
    if (hint) hint.textContent = this._tr("lab.hint");
    this.root.querySelectorAll("[data-lab-mode]").forEach((b) => {
      b.textContent = this._tr(`lab.${b.dataset.labMode}`);
    });
  }

  _syncModeUi() {
    this.root.querySelectorAll("[data-lab-mode]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.labMode === this.mode);
    });
    this.root.classList.toggle("is-split", this.mode === "split");
    this.root.dataset.mode = this.mode;
    this.dividerEl.style.left = `${(this.split * 100).toFixed(2)}%`;
  }

  _touch() {
    this.lastInteract = performance.now();
    this.onInteract?.();
  }

  _bind() {
    this.rangeEl.addEventListener("input", () => {
      this.depth = Number(this.rangeEl.value);
      this._touch();
    });

    this.root.querySelectorAll("[data-lab-mode]").forEach((b) => {
      b.addEventListener("click", () => {
        this.mode = b.dataset.labMode;
        this._syncModeUi();
        this._touch();
      });
    });

    let dragging = false;
    const setFromEvent = (e) => {
      const r = this.screen.getBoundingClientRect();
      this.split = Math.max(0.06, Math.min(0.94, (e.clientX - r.left) / Math.max(1, r.width)));
      this.dividerEl.style.left = `${(this.split * 100).toFixed(2)}%`;
    };
    this.screen.addEventListener("pointerdown", (e) => {
      if (this.mode !== "split") return;
      dragging = true;
      this.screen.setPointerCapture(e.pointerId);
      setFromEvent(e);
      this._touch();
    });
    this.screen.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      setFromEvent(e);
      this._touch();
    });
    const end = () => {
      dragging = false;
    };
    this.screen.addEventListener("pointerup", end);
    this.screen.addEventListener("pointercancel", end);

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this.screen);

    this._io = new IntersectionObserver((entries) => {
      this.inView = entries.some((en) => en.isIntersecting);
      this._updateLoop();
    });
    this._io.observe(this.screen);
  }

  _resize() {
    const r = this.screen.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, this.compact ? 1.5 : 2);
    const w = Math.round(r.width * dpr);
    const h = Math.round(r.height * dpr);
    if (w === this.canvas.width && h === this.canvas.height && this.far) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.scale = w / VW;
    this.far = this._renderFar(w, h);
    this.near = this._renderNear(w, h);
  }

  // ---------- Offscreen scene layers ----------
  _layer(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.scale(w / VW, h / VH);
    return { c, ctx };
  }

  _renderFar(w, h) {
    const { c, ctx } = this._layer(w, h);
    const rnd = mulberry32(7);
    const sky = ctx.createLinearGradient(0, 0, 0, 600);
    sky.addColorStop(0, "#0a0c10");
    sky.addColorStop(1, "#181b22");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VW, 600);

    const glow = ctx.createRadialGradient(1220, 210, 10, 1220, 210, 260);
    glow.addColorStop(0, "rgba(220,225,232,0.16)");
    glow.addColorStop(1, "rgba(220,225,232,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(900, 0, 700, 520);

    // Distant skyline
    let x = -20;
    while (x < VW + 20) {
      const bw = 40 + rnd() * 90;
      const bh = 110 + rnd() * 300;
      const shade = 22 + Math.floor(rnd() * 14);
      ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 9})`;
      ctx.fillRect(x, 600 - bh, bw - 4, bh);
      for (let wy = 600 - bh + 12; wy < 590; wy += 14) {
        for (let wx = x + 6; wx < x + bw - 10; wx += 10) {
          const r = rnd();
          if (r > 0.86) {
            ctx.fillStyle = r > 0.985 ? "rgba(224,164,88,0.7)" : "rgba(200,208,220,0.32)";
            ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
      x += bw;
    }

    // Floor with perspective grid
    ctx.fillStyle = "#0c0e12";
    ctx.fillRect(0, 600, VW, 300);
    ctx.strokeStyle = "rgba(220,225,232,0.10)";
    ctx.lineWidth = 1.2;
    for (let i = -16; i <= 16; i += 1) {
      ctx.beginPath();
      ctx.moveTo(800 + i * 18, 600);
      ctx.lineTo(800 + i * 150, 900);
      ctx.stroke();
    }
    let gy = 604;
    let step = 4;
    while (gy < 900) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(VW, gy);
      ctx.stroke();
      step *= 1.32;
      gy += step;
    }
    ctx.strokeStyle = "rgba(220,225,232,0.22)";
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(VW, 600);
    ctx.stroke();
    return c;
  }

  _renderNear(w, h) {
    const { c, ctx } = this._layer(w, h);
    const steel = "#232831";
    const edge = "#9aa3b0";

    // Pillars
    ctx.fillStyle = "#1b1f26";
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    [330, 1210].forEach((px) => {
      ctx.fillRect(px, 330, 60, 570);
      ctx.strokeRect(px, 330, 60, 570);
      for (let y = 360; y < 880; y += 46) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px + 60, y + 30);
        ctx.strokeStyle = "rgba(154,163,176,0.45)";
        ctx.stroke();
      }
      ctx.strokeStyle = edge;
    });

    // Truss cables into the overlap band
    ctx.strokeStyle = "rgba(200,208,220,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(390, 330);
    ctx.lineTo(735, 520);
    ctx.moveTo(1210, 330);
    ctx.lineTo(865, 520);
    ctx.stroke();

    // Main beam
    ctx.fillStyle = steel;
    ctx.fillRect(260, 250, 1080, 80);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.strokeRect(260, 250, 1080, 80);
    // Hazard ends
    [260, 1220].forEach((hx) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(hx, 250, 120, 80);
      ctx.clip();
      for (let s = -100; s < 220; s += 28) {
        ctx.fillStyle = "rgba(224,164,88,0.88)";
        ctx.beginPath();
        ctx.moveTo(hx + s, 330);
        ctx.lineTo(hx + s + 14, 330);
        ctx.lineTo(hx + s + 94, 250);
        ctx.lineTo(hx + s + 80, 250);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
    // Rivets
    ctx.fillStyle = "#aab2be";
    for (let rx = 400; rx < 1210; rx += 48) {
      ctx.beginPath();
      ctx.arc(rx, 262, 3, 0, Math.PI * 2);
      ctx.arc(rx, 318, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#d6dbe3";
    ctx.font = "600 30px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BOK·GENG  //  FPGA 275 FPS  //  STITCH-01", 800, 292);

    // Calibration target (strong feature in the overlap band)
    const cx = 800;
    const cy = 560;
    ctx.fillStyle = "#14171c";
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.fill();
    for (let q = 0; q < 4; q += 1) {
      ctx.fillStyle = q % 2 === 0 ? "#e6e9ee" : "#15181d";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 70, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(224,164,88,0.9)";
    ctx.stroke();
    // Target post
    ctx.fillStyle = "#1b1f26";
    ctx.fillRect(cx - 9, cy + 86, 18, 254);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 9, cy + 86, 18, 254);
    return c;
  }

  // ---------- Simulation ----------
  _disparity() {
    // Virtual px of parallax between the two cameras for the near structure
    return 5 + Math.pow(1 - this.depth, 1.6) * 92;
  }

  // Draw the near layer with a horizontal offset function per strip, using
  // left-camera content left of the band and right-camera content right of it.
  _drawNear(ctx, offsetForStrip) {
    const s = this.scale;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const bx0 = BAND_X0 * s;
    const bx1 = BAND_X1 * s;
    const stripH = H / STRIPS;
    const slices = 10;
    const sliceW = (bx1 - bx0) / slices;

    let uniform = true;
    const first = offsetForStrip(0);
    for (let i = 1; i < STRIPS; i += 1) {
      if (Math.abs(offsetForStrip(i) - first) > 0.05) {
        uniform = false;
        break;
      }
    }
    const rows = uniform ? [[0, H, first]] : Array.from({ length: STRIPS }, (_, i) => [i * stripH, stripH + 0.5, offsetForStrip(i)]);

    rows.forEach(([y, h, offV]) => {
      const off = offV * s;
      // Left camera region
      ctx.drawImage(this.near, 0, y, bx0, h, 0, y, bx0, h);
      // Right camera region (shifted by residual parallax)
      const srcX = Math.max(0, bx1 - off);
      const srcW = W - srcX;
      ctx.drawImage(this.near, srcX, y, srcW, h, srcX + off, y, srcW, h);
      // Feathered overlap band: cross-fade both cameras
      for (let k = 0; k < slices; k += 1) {
        const x = bx0 + k * sliceW;
        const a = (k + 0.5) / slices;
        ctx.globalAlpha = 1 - a;
        ctx.drawImage(this.near, x, y, sliceW + 0.5, h, x, y, sliceW + 0.5, h);
        ctx.globalAlpha = a;
        const sx = x - off;
        if (sx >= 0) ctx.drawImage(this.near, sx, y, sliceW + 0.5, h, x, y, sliceW + 0.5, h);
      }
      ctx.globalAlpha = 1;
    });
  }

  _crosshair(ctx, x, y, color, size = 14) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x - 4, y);
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y - 4);
    ctx.moveTo(x, y + 4);
    ctx.lineTo(x, y + size);
    ctx.stroke();
    ctx.strokeRect(x - size * 0.55, y - size * 0.55, size * 1.1, size * 1.1);
  }

  _renderFixed(ctx, d) {
    ctx.drawImage(this.far, 0, 0);
    this._drawNear(ctx, () => d);
    const s = this.scale;
    const fs = Math.max(9, 11 * (this.canvas.width / 900));
    ctx.font = `500 ${fs}px 'JetBrains Mono', monospace`;
    FEATURES.forEach((f) => {
      const x = f.x * s;
      const y = f.y * s;
      if (f.x < BAND_X0 - 20 || f.x > BAND_X1 + 20) return;
      const amber = "rgba(224,164,88,0.95)";
      this._crosshair(ctx, x, y, amber, 12 * (s * 1.6));
      this._crosshair(ctx, x + d * s, y, "rgba(224,164,88,0.55)", 12 * (s * 1.6));
      ctx.strokeStyle = "rgba(224,164,88,0.6)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + d * s, y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (f.kind === "target") {
        ctx.fillStyle = amber;
        ctx.textAlign = "left";
        ctx.fillText(`Δ ${d.toFixed(0)}px`, x + d * s + 14, y - 16 * s * 1.6);
      }
    });
  }

  _renderFpga(ctx, d) {
    ctx.drawImage(this.far, 0, 0);
    this._drawNear(ctx, (i) => d - this.aligned[i]);
    const s = this.scale;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const fs = Math.max(9, 11 * (W / 900));
    ctx.font = `500 ${fs}px 'JetBrains Mono', monospace`;
    FEATURES.forEach((f) => {
      const strip = Math.min(STRIPS - 1, Math.floor((f.y / VH) * STRIPS));
      const res = d - this.aligned[strip];
      const locked = Math.abs(res) < 1.2;
      const x = f.x * s;
      const y = f.y * s;
      this._crosshair(ctx, x, y, locked ? "rgba(220,225,232,0.95)" : "rgba(224,164,88,0.85)", 12 * (s * 1.6));
      if (f.kind === "target") {
        ctx.fillStyle = locked ? "rgba(220,225,232,0.95)" : "rgba(224,164,88,0.95)";
        ctx.textAlign = "left";
        ctx.fillText(locked ? "LOCK" : `Δ ${Math.abs(res).toFixed(0)}px`, x + 22 * s * 1.6, y - 16 * s * 1.6);
      }
    });

    // Line-buffer scan
    const y = this.scanY * H;
    const g = ctx.createLinearGradient(0, y - 26 * s * 1.6, 0, y);
    g.addColorStop(0, "rgba(220,225,232,0)");
    g.addColorStop(1, "rgba(220,225,232,0.16)");
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 26 * s * 1.6, W, 26 * s * 1.6);
    ctx.fillStyle = "rgba(235,240,246,0.9)";
    ctx.fillRect(0, y, W, Math.max(1, s * 1.6));
    ctx.fillStyle = "rgba(220,225,232,0.85)";
    ctx.textAlign = "right";
    const row = String(Math.floor(this.scanY * 1080)).padStart(4, "0");
    ctx.fillText(`LINE BUF · ROW ${row}`, W - 10 * s * 1.6, y - 6 * s * 1.6);
  }

  _frame(dt) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    if (!this.far || W < 4) return;
    this._t += dt;

    // Idle auto-demo keeps the monitor alive until someone touches it
    const idle = performance.now() - this.lastInteract > 5000;
    if (idle) {
      this.depth = 0.5 + 0.42 * Math.sin(this._t * 0.55);
      if (this.rangeEl) this.rangeEl.value = String(this.depth);
    }

    const d = this._disparity();
    const prevScan = this.scanY;
    this.scanY += dt / 0.85;
    const wrapped = this.scanY >= 1;
    if (wrapped) this.scanY -= 1;
    // Strips the scan passed this frame get re-aligned to the current depth
    for (let i = 0; i < STRIPS; i += 1) {
      const sy = (i + 0.5) / STRIPS;
      const passed = wrapped ? sy >= prevScan || sy < this.scanY : sy >= prevScan && sy < this.scanY;
      if (passed) this.aligned[i] = d;
    }

    ctx.clearRect(0, 0, W, H);
    if (this.mode === "fixed") {
      this._renderFixed(ctx, d);
    } else if (this.mode === "fpga") {
      this._renderFpga(ctx, d);
    } else {
      const xs = this.split * W;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, xs, H);
      ctx.clip();
      this._renderFixed(ctx, d);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(xs, 0, W - xs, H);
      ctx.clip();
      this._renderFpga(ctx, d);
      ctx.restore();
    }

    // Overlap band markers
    const s = this.scale;
    ctx.strokeStyle = "rgba(220,225,232,0.22)";
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    [BAND_X0, BAND_X1].forEach((bx) => {
      ctx.beginPath();
      ctx.moveTo(bx * s, 0);
      ctx.lineTo(bx * s, H);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    let res = 0;
    for (let i = 0; i < STRIPS; i += 1) res += Math.abs(d - this.aligned[i]);
    res = res / STRIPS + 0.3;
    if (this.errEl) {
      const txt = this.mode === "fixed" ? `Δ ${d.toFixed(0)}px` : this.mode === "fpga" ? `Δ ${res.toFixed(1)}px` : `${d.toFixed(0)} → ${res.toFixed(1)}px`;
      if (txt !== this._lastErr) {
        this._lastErr = txt;
        this.errEl.textContent = txt;
      }
    }
  }

  _updateLoop() {
    const shouldRun = this.active && this.inView && !this.disposed;
    if (shouldRun && !this._raf) {
      let last = performance.now();
      const tick = (now) => {
        if (!this.active || !this.inView || this.disposed) {
          this._raf = null;
          return;
        }
        this._raf = requestAnimationFrame(tick);
        if (document.hidden) {
          last = now;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this._frame(dt);
      };
      this._raf = requestAnimationFrame(tick);
    }
  }

  setActive(on) {
    this.active = Boolean(on);
    if (this.active) this._resize();
    this._updateLoop();
  }

  dispose() {
    this.disposed = true;
    this.active = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
    this._ro?.disconnect();
    this._io?.disconnect();
    this.root?.remove();
  }
}
