import { TRANSLATIONS } from "../data/site.js";

// Intuitive APAP (As-Projective-As-Possible) Variable-Depth Image Stitching Demo.
// Compares:
//   LEFT  — Global Homography (1 rigid matrix for the whole frame): far skyline aligns,
//           but near-plane foreground tears into obvious double-vision ghosting.
//   RIGHT — APAP Local Mesh Warping (Moving-DLT spatially-varying cell grid on FPGA):
//           mesh cells deform locally around near features so near AND far align cleanly.

const VW = 1600;
const VH = 900;
const COLS = 12;
const ROWS = 7;

// Foreground feature anchors where Moving-DLT weights peak
const NEAR_ANCHORS = [
  { x: 800, y: 530, r: 290 }, // center calibration monolith & target
  { x: 640, y: 315, r: 220 }, // left beam joint
  { x: 960, y: 315, r: 220 }, // right beam joint
];

function gaussianWeight(x, y) {
  let maxW = 0;
  for (let i = 0; i < NEAR_ANCHORS.length; i += 1) {
    const a = NEAR_ANCHORS[i];
    const dx = x - a.x;
    const dy = y - a.y;
    const w = Math.exp(-(dx * dx + dy * dy) / (2 * a.r * a.r));
    if (w > maxW) maxW = w;
  }
  return maxW;
}

export class StitchLab {
  constructor(container, { getLang = () => "zh", compact = false, onInteract = null } = {}) {
    this.container = container;
    this.getLang = getLang;
    this.compact = compact;
    this.onInteract = onInteract;

    this.mode = "split"; // "split" | "fixed" | "fpga"
    this.showMesh = true;
    this.depth = 0.68; // 0 = flat (small parallax), 1 = strong variable depth
    this.split = 0.5;
    this.scanY = 0;
    this.lastInteract = -1e9;
    this.active = false;
    this.inView = true;
    this.disposed = false;
    this._t = 0;

    this._buildDom();
    this._bind();
    this._resize();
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
      ${this.compact ? "" : `<p class="lab-explain" data-lab-explain></p>`}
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
        <button type="button" class="lab-mesh-btn is-on" data-lab-mesh>
          <span class="hw-led" aria-hidden="true"></span>
          <span data-lab-mesh-label></span>
        </button>
        <label class="lab-depth">
          <span class="lab-depth-label" data-lab-depth-label></span>
          <span class="lab-depth-end" data-lab-near></span>
          <input type="range" min="0" max="1" step="0.001" value="${this.depth}" data-lab-range />
          <span class="lab-depth-end" data-lab-far></span>
        </label>
        <div class="lab-tele">
          <div class="lab-tele-item"><b>275</b><i>FPS</i></div>
          ${this.compact ? "" : `<div class="lab-tele-item"><b>362 μs</b><i>/ FRAME</i></div><div class="lab-tele-item"><b>1.28%</b><i>LUT</i></div>`}
          <div class="lab-tele-item lab-tele-item--err"><b data-lab-err>Δ 0px</b><i data-lab-err-label></i></div>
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
    this.meshBtn = root.querySelector("[data-lab-mesh]");
    this.errEl = root.querySelector("[data-lab-err]");
    this.refreshLang();
    this._syncModeUi();
  }

  refreshLang() {
    const q = (s) => this.root.querySelector(s);
    const exp = q("[data-lab-explain]");
    if (exp) exp.textContent = this._tr("lab.explain");
    q("[data-lab-tag-l]").textContent = this._tr("lab.leftTag");
    q("[data-lab-tag-r]").textContent = this._tr("lab.rightTag");
    q("[data-lab-depth-label]").textContent = this._tr("lab.depth");
    q("[data-lab-near]").textContent = this._tr("lab.near");
    q("[data-lab-far]").textContent = this._tr("lab.far");
    q("[data-lab-mesh-label]").textContent = this._tr("lab.mesh");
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
    this.meshBtn?.classList.toggle("is-on", this.showMesh);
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

    this.meshBtn?.addEventListener("click", () => {
      this.showMesh = !this.showMesh;
      this._syncModeUi();
      this._touch();
    });

    let dragging = false;
    const setFromEvent = (e) => {
      const r = this.screen.getBoundingClientRect();
      this.split = Math.max(0.08, Math.min(0.92, (e.clientX - r.left) / Math.max(1, r.width)));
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
    if (w === this.canvas.width && h === this.canvas.height && this.farLayer) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.scale = w / VW;
    this.farLayer = this._bakeFar(w, h);
    this.nearClean = this._bakeNear(w, h, "clean");
    this.nearGhost = this._bakeNear(w, h, "ghost");
  }

  _makeLayer(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.scale(w / VW, h / VH);
    return { c, ctx };
  }

  // Far Plane: clean skyline & perspective floor (aligned in BOTH Global and APAP)
  _bakeFar(w, h) {
    const { c, ctx } = this._makeLayer(w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, 580);
    sky.addColorStop(0, "#090b10");
    sky.addColorStop(1, "#161a22");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VW, 580);

    // Distant skyline silhouettes
    const towers = [
      [40, 210, 74], [128, 290, 86], [230, 180, 62], [310, 320, 76], [405, 220, 68],
      [495, 260, 82], [595, 195, 70], [685, 310, 84], [790, 240, 72], [885, 335, 86],
      [990, 215, 74], [1085, 285, 82], [1185, 190, 68], [1270, 310, 88], [1375, 230, 76],
      [1470, 260, 90],
    ];
    towers.forEach(([x, bh, bw], idx) => {
      ctx.fillStyle = idx % 2 === 0 ? "#1a1f29" : "#151922";
      ctx.fillRect(x, 580 - bh, bw, bh);
      ctx.strokeStyle = "rgba(220,225,232,0.12)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, 580 - bh, bw, bh);
    });

    // Ground plane
    ctx.fillStyle = "#0b0d12";
    ctx.fillRect(0, 580, VW, 320);
    ctx.strokeStyle = "rgba(220,225,232,0.12)";
    ctx.lineWidth = 1.2;
    for (let i = -14; i <= 14; i += 1) {
      ctx.beginPath();
      ctx.moveTo(800 + i * 24, 580);
      ctx.lineTo(800 + i * 165, 900);
      ctx.stroke();
    }
    let y = 588;
    let step = 8;
    while (y < 900) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VW, y);
      ctx.stroke();
      step *= 1.3;
      y += step;
    }
    // Far horizon line
    ctx.strokeStyle = "rgba(220,225,232,0.28)";
    ctx.beginPath();
    ctx.moveTo(0, 580);
    ctx.lineTo(VW, 580);
    ctx.stroke();
    return c;
  }

  // Near Plane: unmistakable foreground gantry + target + vertical pillar
  _bakeNear(w, h, tint) {
    const { c, ctx } = this._makeLayer(w, h);
    const isGhost = tint === "ghost";
    const fillMain = isGhost ? "rgba(224, 134, 72, 0.42)" : "#1f242e";
    const strokeMain = isGhost ? "rgba(255, 162, 82, 0.85)" : "#c5ccd8";
    const accent = isGhost ? "rgba(255, 146, 70, 0.9)" : "#e0a458";

    // Two vertical foreground pillars
    [430, 1110].forEach((px) => {
      ctx.fillStyle = fillMain;
      ctx.fillRect(px, 280, 60, 620);
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(px, 280, 60, 620);
      ctx.strokeStyle = isGhost ? "rgba(255, 162, 82, 0.45)" : "rgba(197, 204, 216, 0.35)";
      for (let y = 320; y < 860; y += 54) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px + 60, y + 32);
        ctx.stroke();
      }
    });

    // Top steel crossbar
    ctx.fillStyle = fillMain;
    ctx.fillRect(360, 265, 880, 78);
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(360, 265, 880, 78);

    // Hazard stripe ends
    [360, 1140].forEach((hx) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(hx, 265, 100, 78);
      ctx.clip();
      ctx.fillStyle = accent;
      for (let s = -80; s < 180; s += 26) {
        ctx.beginPath();
        ctx.moveTo(hx + s, 343);
        ctx.lineTo(hx + s + 13, 343);
        ctx.lineTo(hx + s + 91, 265);
        ctx.lineTo(hx + s + 78, 265);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });

    // Clear title stencil on the beam
    ctx.fillStyle = isGhost ? "rgba(255, 184, 118, 0.9)" : "#eef1f6";
    ctx.font = "600 30px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("APAP  //  LOCAL MESH  //  275 FPS", 800, 305);

    // Suspension cables meeting center calibration target
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(490, 343);
    ctx.lineTo(735, 495);
    ctx.moveTo(1110, 343);
    ctx.lineTo(865, 495);
    ctx.stroke();

    // Central high-contrast calibration target & pillar (instant visual check!)
    const cx = 800;
    const cy = 530;
    ctx.fillStyle = isGhost ? "rgba(255, 152, 76, 0.25)" : "#12151b";
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.fill();
    for (let q = 0; q < 4; q += 1) {
      ctx.fillStyle =
        q % 2 === 0
          ? isGhost
            ? "rgba(255, 166, 92, 0.55)"
            : "#eef1f6"
          : isGhost
            ? "rgba(224, 120, 56, 0.22)"
            : "#171b22";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 74, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.stroke();

    // Vertical support stand
    ctx.fillStyle = fillMain;
    ctx.fillRect(cx - 11, cy + 92, 22, 278);
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 11, cy + 92, 22, 278);

    return c;
  }

  _parallaxPx() {
    // 0 -> 78 virtual px of near-plane disparity
    return 4 + Math.pow(this.depth, 1.25) * 74;
  }

  // Draw the APAP (deformed) or Global (rigid) mesh grid overlay
  _drawMesh(ctx, { warped, parallax }) {
    if (!this.showMesh) return;
    const s = this.scale;
    const cw = VW / COLS;
    const ch = VH / ROWS;

    const pt = (col, row) => {
      const vx = col * cw;
      const vy = row * ch;
      if (!warped) {
        return { x: vx * s, y: vy * s, w: 0 };
      }
      // Moving-DLT spatially varying local homography warp around near features
      const w = gaussianWeight(vx, vy);
      const bendX = -w * parallax * 0.72;
      const bendY = w * parallax * 0.22 * ((vy - 500) / 360);
      return { x: (vx + bendX) * s, y: (vy + bendY) * s, w };
    };

    const grid = [];
    for (let r = 0; r <= ROWS; r += 1) {
      grid[r] = [];
      for (let c = 0; c <= COLS; c += 1) {
        grid[r][c] = pt(c, r);
      }
    }

    ctx.lineWidth = warped ? 1.15 : 1;
    // Horizontal & vertical mesh lines
    for (let r = 0; r <= ROWS; r += 1) {
      ctx.beginPath();
      for (let c = 0; c <= COLS; c += 1) {
        const p = grid[r][c];
        if (c === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = warped ? "rgba(212, 224, 240, 0.34)" : "rgba(224, 152, 86, 0.24)";
      ctx.stroke();
    }
    for (let c = 0; c <= COLS; c += 1) {
      ctx.beginPath();
      for (let r = 0; r <= ROWS; r += 1) {
        const p = grid[r][c];
        if (r === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = warped ? "rgba(212, 224, 240, 0.34)" : "rgba(224, 152, 86, 0.24)";
      ctx.stroke();
    }

    // Highlight Moving-DLT weighted vertices where APAP actively warps
    if (warped) {
      for (let r = 1; r < ROWS; r += 1) {
        for (let c = 1; c < COLS; c += 1) {
          const p = grid[r][c];
          if (p.w > 0.22) {
            const rad = (2 + p.w * 3.2) * (s * 1.4);
            ctx.fillStyle =
              p.w > 0.62
                ? `rgba(224, 164, 88, ${(0.55 + p.w * 0.4).toFixed(2)})`
                : `rgba(220, 225, 232, ${(0.35 + p.w * 0.5).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  _drawGlobal(ctx, parallax) {
    const s = this.scale;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const off = parallax * s;

    // Far plane aligned cleanly
    ctx.drawImage(this.farLayer, 0, 0);

    // Near plane: CAM-L + shifted CAM-R double-vision ghosting!
    ctx.globalAlpha = 0.84;
    ctx.drawImage(this.nearClean, -off * 0.45, 0);
    ctx.globalAlpha = 0.85;
    ctx.drawImage(this.nearGhost, off * 0.55, 0);
    ctx.globalAlpha = 1;

    // Rigid global grid overlay (shows single un-warped matrix)
    this._drawMesh(ctx, { warped: false, parallax });

    // Visual error bracket on the foreground target
    const txL = (800 - parallax * 0.45) * s;
    const txR = (800 + parallax * 0.55) * s;
    const ty = 648 * s;
    ctx.strokeStyle = "#ff9a3c";
    ctx.lineWidth = Math.max(1.4, 2 * s);
    ctx.beginPath();
    ctx.moveTo(txL, ty - 8 * s);
    ctx.lineTo(txL, ty + 8 * s);
    ctx.moveTo(txL, ty);
    ctx.lineTo(txR, ty);
    ctx.moveTo(txR, ty - 8 * s);
    ctx.lineTo(txR, ty + 8 * s);
    ctx.stroke();

    const fs = Math.max(10, 12.5 * (W / 900));
    ctx.font = `600 ${fs}px 'JetBrains Mono', monospace`;
    ctx.fillStyle = "#ff9a3c";
    ctx.textAlign = "right";
    ctx.fillText(`GHOST Δ ${parallax.toFixed(0)}px`, 760 * s, ty + 24 * s);

    // Subtle plane guide labels
    ctx.fillStyle = "rgba(220, 225, 232, 0.42)";
    ctx.font = `500 ${Math.max(9, 10 * (W / 900))}px 'JetBrains Mono', monospace`;
    ctx.textAlign = "left";
    ctx.fillText("FAR PLANE: OK", 14 * s * 1.4, 566 * s);
    ctx.fillStyle = "rgba(255, 154, 60, 0.85)";
    ctx.fillText("NEAR PLANE: SPLIT", 14 * s * 1.4, 616 * s);
  }

  _drawApap(ctx, parallax) {
    const s = this.scale;
    const W = this.canvas.width;
    const H = this.canvas.height;

    // Far plane + perfectly aligned near plane via APAP local mesh homography
    ctx.drawImage(this.farLayer, 0, 0);
    ctx.drawImage(this.nearClean, 0, 0);

    // Live deformed APAP local mesh grid showing Moving-DLT warping!
    this._drawMesh(ctx, { warped: true, parallax });

    // Subtle FPGA row-pipeline scanline
    const sy = this.scanY * H;
    const g = ctx.createLinearGradient(0, sy - 24 * s * 1.4, 0, sy);
    g.addColorStop(0, "rgba(220, 225, 232, 0)");
    g.addColorStop(1, "rgba(220, 225, 232, 0.14)");
    ctx.fillStyle = g;
    ctx.fillRect(0, sy - 24 * s * 1.4, W, 24 * s * 1.4);
    ctx.fillStyle = "rgba(235, 240, 248, 0.72)";
    ctx.fillRect(0, sy, W, Math.max(1, s * 1.4));

    // Locked status badge under target (right of center divider)
    const fs = Math.max(10, 12.5 * (W / 900));
    ctx.font = `600 ${fs}px 'JetBrains Mono', monospace`;
    ctx.fillStyle = "#dce4f0";
    ctx.textAlign = "left";
    ctx.fillText("APAP LOCK · Δ 0.4px", 840 * s, 672 * s);

    // Subtle plane guide labels on right
    ctx.fillStyle = "rgba(220, 225, 232, 0.5)";
    ctx.font = `500 ${Math.max(9, 10 * (W / 900))}px 'JetBrains Mono', monospace`;
    ctx.textAlign = "right";
    ctx.fillText("FAR PLANE: OK", W - 14 * s * 1.4, 566 * s);
    ctx.fillStyle = "rgba(220, 225, 232, 0.85)";
    ctx.fillText("NEAR PLANE: MESH LOCKED", W - 14 * s * 1.4, 616 * s);
  }

  _frame(dt) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    if (!this.farLayer || W < 4) return;
    this._t += dt;

    // Gentle idle breathing demonstration until user drags the slider
    if (performance.now() - this.lastInteract > 5500) {
      this.depth = 0.56 + 0.36 * Math.sin(this._t * 0.65);
      if (this.rangeEl) this.rangeEl.value = String(this.depth);
    }

    this.scanY = (this.scanY + dt / 1.1) % 1;
    const parallax = this._parallaxPx();

    ctx.clearRect(0, 0, W, H);
    if (this.mode === "fixed") {
      this._drawGlobal(ctx, parallax);
    } else if (this.mode === "fpga") {
      this._drawApap(ctx, parallax);
    } else {
      const xs = this.split * W;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, xs, H);
      ctx.clip();
      this._drawGlobal(ctx, parallax);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(xs, 0, W - xs, H);
      ctx.clip();
      this._drawApap(ctx, parallax);
      ctx.restore();
    }

    if (this.errEl) {
      const txt =
        this.mode === "fixed"
          ? `${parallax.toFixed(0)}px`
          : this.mode === "fpga"
            ? "0.4px"
            : `${parallax.toFixed(0)} → 0.4px`;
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
