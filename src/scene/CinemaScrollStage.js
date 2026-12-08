function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export class CinemaScrollStage {
  constructor(videoEl, frameEl, options = {}) {
    this.video = videoEl;
    this.frameEl = frameEl;
    this.viewportEl = frameEl?.parentElement || null;
    this.posterEl = frameEl?.querySelector("[data-cinema-poster]") || null;

    this.onProgress = options.onProgress || (() => {});
    this.onReady = options.onReady || (() => {});
    this.onFrameChange = options.onFrameChange || (() => {});

    this.totalFrames = 603;
    this.duration = 10.05;
    const rawBase = import.meta.env?.BASE_URL ?? "./";
    this.baseUrl = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

    this.blobUrl = null;
    this.videoReady = false;
    this.pendingSeekTime = null;
    this.lastSeekTime = -1;
    this.targetP = 0;
    this.smoothP = 0;
    this.currentFrameIndex = 0;
    this.currentCardT = 0;
    this.scrollVel = 0;
    this.lastZoom = -1;
    this._lastEmittedP = -1;
    this._lastEmittedFrame = -1;
    this._lastEmittedCardT = -1;
    this._forceEmit = true;
    this.readyFired = false;
    this.disposed = false;

    this._bindVideoEvents();
    this._initMedia();
    this._startLoop();
  }

  _bindVideoEvents() {
    if (!this.video) return;

    this._onLoadedData = () => {
      if (this.disposed || !this.video) return;
      this.video.pause();
      if (Number.isFinite(this.video.duration) && this.video.duration > 0) {
        this.duration = this.video.duration;
      }
      const targetTime = Math.max(
        0,
        Math.min(this.duration - 0.02, this.smoothP * this.duration)
      );
      if (targetTime <= 0.02) {
        this._markVideoReady();
      } else {
        this.lastSeekTime = targetTime;
        this.video.currentTime = targetTime;
      }
    };

    this._onSeeked = () => {
      if (this.disposed || !this.video) return;
      if (!this.videoReady) {
        this._markVideoReady();
      }
      if (this.pendingSeekTime !== null) {
        const next = this.pendingSeekTime;
        this.pendingSeekTime = null;
        this._requestVideoSeek(next);
      }
    };

    this.video.addEventListener("loadeddata", this._onLoadedData);
    this.video.addEventListener("seeked", this._onSeeked);
  }

  _markVideoReady() {
    if (this.videoReady || !this.video) return;
    this.videoReady = true;
    this.video.classList.add("is-ready");
    this.onProgress(1);
    this._forceEmit = true;
  }

  _fireReadyOnce() {
    if (this.readyFired || this.disposed) return;
    this.readyFired = true;
    this.onReady();
  }

  async _initMedia() {
    // 1. Reveal page right away as Hero poster decodes (max 300ms wait)
    const posterPromise = new Promise((resolve) => {
      if (!this.posterEl || (this.posterEl.complete && this.posterEl.naturalWidth > 0)) {
        resolve();
        return;
      }
      this.posterEl.addEventListener("load", resolve, { once: true });
      this.posterEl.addEventListener("error", resolve, { once: true });
    });
    await Promise.race([posterPromise, new Promise((r) => setTimeout(r, 300))]);
    this._fireReadyOnce();

    if (this.disposed || !this.video) return;

    // 2. Stream single All-Intra MP4 into an in-memory Blob URL for instant scrubbing
    const videoUrl = `${this.baseUrl}videos/mech-bg-60fps.mp4`;
    try {
      const res = await fetch(videoUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      let blob;
      const total = Number(res.headers.get("Content-Length")) || 0;
      if (res.body && typeof res.body.getReader === "function") {
        const reader = res.body.getReader();
        const chunks = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done || this.disposed) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            if (total > 0) {
              this.onProgress(Math.min(0.95, received / total));
            }
          }
        }
        if (this.disposed) return;
        blob = new Blob(chunks, { type: "video/mp4" });
      } else {
        blob = await res.blob();
        if (this.disposed) return;
      }

      this.blobUrl = URL.createObjectURL(blob);
      this.video.src = this.blobUrl;
      this.video.load();
    } catch {
      if (!this.disposed && this.video) {
        this.video.src = videoUrl;
        this.video.load();
      }
    }
  }

  _requestVideoSeek(targetTime) {
    if (!this.video || !this.videoReady) return;
    const clamped = Math.max(0, Math.min(Math.max(0, this.duration - 0.02), targetTime));
    if (Math.abs(clamped - this.lastSeekTime) < 0.004) return;
    if (this.video.seeking) {
      this.pendingSeekTime = clamped;
      return;
    }
    this.lastSeekTime = clamped;
    this.video.currentTime = clamped;
  }

  _computeFraming(p) {
    // Inner breath zoom on open (1.05 -> 1.00) and calm push at close (1.00 -> 1.03)
    const openZoom = 1.05 - 0.05 * smoothstep(0.0, 0.16, p);
    const closeZoom = 0.03 * smoothstep(0.84, 1.0, p);
    const innerZoom = openZoom + closeZoom;

    // Subtle cinema frame breath during the back-orbit interlude (0.41..0.67)
    const enterCard = smoothstep(0.41, 0.47, p);
    const leaveCard = smoothstep(0.61, 0.67, p);
    const cardT = Math.max(0, enterCard - leaveCard);

    const frameScale = 1.0 - 0.07 * cardT;
    const borderRadius = 20 * cardT;
    const borderAlpha = 0.16 * cardT;

    return { innerZoom, frameScale, borderRadius, borderAlpha, cardT };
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
    return {
      progress: this.smoothP,
      frameIndex: this.currentFrameIndex,
      totalFrames: this.totalFrames,
      timeSec: this.smoothP * this.duration,
      cardT: this.currentCardT,
      image: this.videoReady ? this.video : this.posterEl,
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

      const lerpFactor = 1 - Math.exp(-dt * 8.5);
      this.smoothP += (this.targetP - this.smoothP) * lerpFactor;
      if (Math.abs(this.targetP - this.smoothP) < 0.00012) {
        this.smoothP = this.targetP;
      }

      const fIdx = Math.max(
        0,
        Math.min(this.totalFrames - 1, Math.round(this.smoothP * (this.totalFrames - 1)))
      );
      this.currentFrameIndex = fIdx;

      const { innerZoom, frameScale, borderRadius, borderAlpha, cardT } =
        this._computeFraming(this.smoothP);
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

      if (Math.abs(innerZoom - this.lastZoom) > 0.0005) {
        this.lastZoom = innerZoom;
        const zoomTx = `scale(${innerZoom.toFixed(4)}) translateZ(0)`;
        if (this.video) this.video.style.transform = zoomTx;
        if (this.posterEl) this.posterEl.style.transform = zoomTx;
      }

      this._requestVideoSeek(this.smoothP * this.duration);

      const changed =
        this._forceEmit ||
        Math.abs(this.smoothP - this._lastEmittedP) > 0.00008 ||
        fIdx !== this._lastEmittedFrame ||
        Math.abs(cardT - this._lastEmittedCardT) > 0.0005;

      if (changed) {
        this._forceEmit = false;
        this._lastEmittedP = this.smoothP;
        this._lastEmittedFrame = fIdx;
        this._lastEmittedCardT = cardT;

        this.onFrameChange({
          progress: this.smoothP,
          frameIndex: fIdx,
          totalFrames: this.totalFrames,
          timeSec: this.smoothP * this.duration,
          cardT,
          image: this.videoReady ? this.video : this.posterEl,
        });
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.video) {
      if (this._onLoadedData) this.video.removeEventListener("loadeddata", this._onLoadedData);
      if (this._onSeeked) this.video.removeEventListener("seeked", this._onSeeked);
      this.video.removeAttribute("src");
      this.video.load();
    }
    if (this.blobUrl) {
      URL.revokeObjectURL(this.blobUrl);
      this.blobUrl = null;
    }
  }
}
