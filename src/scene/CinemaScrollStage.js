function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export class CinemaScrollStage {
  constructor(canvas, frameEl, options = {}) {
    this.canvas = canvas;
    this.frameEl = frameEl;
    this.viewportEl = frameEl?.parentElement || null;
    this.ctx = canvas.getContext("2d", { alpha: false });

    this.onProgress = options.onProgress || (() => {});
    this.onReady = options.onReady || (() => {});
    this.onFrameChange = options.onFrameChange || (() => {});

    this.totalFrames = 603;
    this.duration = 10.05;
    const rawBase = import.meta.env?.BASE_URL ?? "./";
    this.baseUrl = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
    this.pattern = "frames/frame_{index}.webp";
    this.pad = 4;

    this.frames = [];
    this.loadedCount = 0;
    this.targetP = 0;
    this.smoothP = 0;
    this.currentFrameIndex = 0;
    this.lastDrawnIndex = -1;
    this.lastDrawnZoom = -1;
    this.currentCardT = 0;
    this.scrollVel = 0;
    this.lastWidth = 0;
    this.lastHeight = 0;
    this.readyFired = false;
    this.disposed = false;

    this._initSequence();
    this._bindEvents();
    this._startLoop();
  }

  _frameUrl(zeroBasedIdx) {
    const numStr = String(zeroBasedIdx + 1).padStart(this.pad, "0");
    const cleanPattern = this.pattern.replace(/^\/+/, "");
    return `${this.baseUrl}${cleanPattern.replace("{index}", numStr)}`;
  }

  _loadSingleFrame(idx) {
    if (this.disposed || this.frames[idx]) {
      return Promise.resolve(this.frames[idx]);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!this.disposed) {
          this.frames[idx] = img;
          this.loadedCount++;
          this.onProgress(this.loadedCount / this.totalFrames);
          // Re-draw immediately if this is the active frame
          if (idx === this.currentFrameIndex) {
            this.lastDrawnIndex = -1;
          }
        }
        resolve(img);
      };
      img.onerror = () => {
        if (!this.disposed) {
          this.loadedCount++;
          this.onProgress(this.loadedCount / this.totalFrames);
        }
        resolve(null);
      };
      img.src = this._frameUrl(idx);
    });
  }

  async _initSequence() {
    try {
      const res = await fetch(`${this.baseUrl}frames/meta.json`);
      if (res.ok) {
        const meta = await res.json();
        this.totalFrames = Number(meta.count) || 603;
        this.duration = Number(meta.duration) || 10.05;
        this.pattern = meta.pattern || "frames/frame_{index}.webp";
        this.pad = Number(meta.pad) || 4;
      }
    } catch {
      // Use defaults
    }

    if (this.disposed) return;
    this.frames = new Array(this.totalFrames).fill(null);

    // Stage 1: Priority skeleton (frame 0, 5 Act anchors, and 20 coarse keyframes)
    const maxIdx = this.totalFrames - 1;
    const prioritySet = new Set([
      0,
      Math.round(0.27 * maxIdx),
      Math.round(0.51 * maxIdx),
      Math.round(0.763 * maxIdx),
      maxIdx,
    ]);
    const keyStep = Math.max(1, Math.floor(maxIdx / 20));
    for (let i = 0; i <= maxIdx; i += keyStep) prioritySet.add(i);

    const priorityList = Array.from(prioritySet).sort((a, b) => a - b);

    const firstFramePromise = this._loadSingleFrame(0);
    const timeoutPromise = new Promise((r) => setTimeout(r, 1200));

    await Promise.race([
      Promise.all([
        firstFramePromise,
        ...priorityList.filter((i) => i !== 0).map((i) => this._loadSingleFrame(i)),
      ]),
      timeoutPromise,
    ]);

    if (!this.readyFired && !this.disposed) {
      this.readyFired = true;
      this.onReady();
    }

    // Stage 2: Post-curtain grace delay so entrance curtain & Hero reveal stay locked at 60fps
    await new Promise((r) => setTimeout(r, 450));
    if (this.disposed) return;

    // Stage 3: Scroll-aware idle-paced loader prioritized by proximity to currentFrameIndex
    const queued = new Set();
    for (let i = 0; i < this.totalFrames; i++) {
      if (!prioritySet.has(i) && !this.frames[i]) queued.add(i);
    }

    const yieldBetweenBatches = () =>
      new Promise((resolve) => {
        if (typeof window.requestIdleCallback === "function") {
          window.requestIdleCallback(() => resolve(), { timeout: 80 });
        } else {
          setTimeout(resolve, 35);
        }
      });

    while (queued.size > 0 && !this.disposed) {
      const center = this.currentFrameIndex;
      const isActivelyScrolling = Math.abs(this.targetP - this.smoothP) > 0.008;
      const batchSize = isActivelyScrolling ? 2 : 4;
      const batch = [];

      for (let b = 0; b < batchSize && queued.size > 0; b++) {
        let bestIdx = -1;
        let bestDist = Infinity;
        for (const idx of queued) {
          const d = Math.abs(idx - center);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = idx;
          }
        }
        if (bestIdx >= 0) {
          queued.delete(bestIdx);
          batch.push(bestIdx);
        }
      }

      if (batch.length > 0) {
        await Promise.all(batch.map((idx) => this._loadSingleFrame(idx)));
      }
      if (queued.size > 0 && !this.disposed) {
        await yieldBetweenBatches();
      }
    }
  }

  _findNearestLoadedFrame(targetIdx) {
    if (this.frames[targetIdx]) return { img: this.frames[targetIdx], idx: targetIdx };
    for (let offset = 1; offset < this.totalFrames; offset++) {
      const right = targetIdx + offset;
      if (right < this.totalFrames && this.frames[right]) {
        return { img: this.frames[right], idx: right };
      }
      const left = targetIdx - offset;
      if (left >= 0 && this.frames[left]) {
        return { img: this.frames[left], idx: left };
      }
    }
    return null;
  }

  _resizeCanvasIfNeeded() {
    const parent = this.frameEl || this.canvas.parentElement;
    if (!parent) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = parent.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (w !== this.lastWidth || h !== this.lastHeight) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.lastWidth = w;
      this.lastHeight = h;
      this.lastDrawnIndex = -1;
      return true;
    }
    return false;
  }

  _drawCoverFrame(img, zoom) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const baseScale = Math.max(cw / iw, ch / ih);
    const scale = baseScale * zoom;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    this.ctx.drawImage(img, dx, dy, dw, dh);
  }

  _computeFraming(p) {
    // Inner breath zoom on open (1.05 -> 1.00) and calm push at close (1.00 -> 1.03)
    const openZoom = 1.05 - 0.05 * smoothstep(0.0, 0.16, p);
    const closeZoom = 0.03 * smoothstep(0.84, 1.0, p);
    const innerZoom = openZoom + closeZoom;

    // Apple Cinema Frame card effect across Act 2 (0.38..0.63)
    const enterCard = smoothstep(0.38, 0.44, p);
    const leaveCard = smoothstep(0.57, 0.63, p);
    const cardT = Math.max(0, enterCard - leaveCard);

    const frameScale = 1.0 - 0.11 * cardT;
    const borderRadius = 24 * cardT;
    const borderAlpha = 0.18 * cardT;

    return { innerZoom, frameScale, borderRadius, borderAlpha, cardT };
  }

  _bindEvents() {
    this._onResize = () => {
      this._resizeCanvasIfNeeded();
    };
    window.addEventListener("resize", this._onResize);
  }

  setScrollProgress(p) {
    this.targetP = Math.max(0, Math.min(1, Number(p) || 0));
  }

  nudgeScrollVelocity(deltaP) {
    const clamped = Math.max(-0.08, Math.min(0.08, Number(deltaP) || 0));
    this.scrollVel = Math.max(-1.6, Math.min(1.6, this.scrollVel + clamped * 26));
  }

  setModalBackdrop(isOpen) {
    if (this.viewportEl) {
      this.viewportEl.classList.toggle("is-blurred", Boolean(isOpen));
    }
  }

  getState() {
    const resolved = this._findNearestLoadedFrame(this.currentFrameIndex);
    return {
      progress: this.smoothP,
      frameIndex: this.currentFrameIndex,
      totalFrames: this.totalFrames,
      timeSec: this.smoothP * this.duration,
      cardT: this.currentCardT,
      image: resolved ? resolved.img : null,
    };
  }

  _startLoop() {
    let lastTime = performance.now();

    const tick = (now) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const lerpFactor = 1 - Math.exp(-dt * 7.5);
      this.smoothP += (this.targetP - this.smoothP) * lerpFactor;
      if (Math.abs(this.targetP - this.smoothP) < 0.00015) {
        this.smoothP = this.targetP;
      }

      const fIdx = Math.max(
        0,
        Math.min(this.totalFrames - 1, Math.round(this.smoothP * (this.totalFrames - 1)))
      );
      this.currentFrameIndex = fIdx;

      const { innerZoom, frameScale, borderRadius, borderAlpha, cardT } = this._computeFraming(this.smoothP);
      this.currentCardT = cardT;
      this.scrollVel *= Math.exp(-dt * 5.0);

      if (this.frameEl) {
        if (cardT > 0.01 && Math.abs(this.scrollVel) > 0.002) {
          const kineticScale =
            frameScale - Math.min(0.016, Math.abs(this.scrollVel) * 0.012) * cardT;
          const tiltX = Math.max(-1.6, Math.min(1.6, this.scrollVel * 1.4)) * cardT;
          this.frameEl.style.transform = `perspective(1400px) rotateX(${tiltX.toFixed(2)}deg) scale(${kineticScale.toFixed(4)})`;
        } else {
          this.frameEl.style.transform = `scale(${frameScale.toFixed(4)})`;
        }
        this.frameEl.style.borderRadius = `${borderRadius.toFixed(2)}px`;
        this.frameEl.style.setProperty("--frame-border-alpha", borderAlpha.toFixed(3));
      }

      const resized = this._resizeCanvasIfNeeded();
      const resolved = this._findNearestLoadedFrame(fIdx);

      if (
        resolved &&
        (resized ||
          resolved.idx !== this.lastDrawnIndex ||
          Math.abs(innerZoom - this.lastDrawnZoom) > 0.0004)
      ) {
        this._drawCoverFrame(resolved.img, innerZoom);
        this.lastDrawnIndex = resolved.idx;
        this.lastDrawnZoom = innerZoom;
      }

      this.onFrameChange({
        progress: this.smoothP,
        frameIndex: fIdx,
        totalFrames: this.totalFrames,
        timeSec: this.smoothP * this.duration,
        cardT,
        image: resolved ? resolved.img : null,
      });
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener("resize", this._onResize);
    this.frames = [];
  }
}
