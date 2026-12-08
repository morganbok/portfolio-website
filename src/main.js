import "./styles/main.css";
import Lenis from "lenis";
import {
  CONTACT_INFO,
  PROJECT_DOSSIERS,
  AI_SUMMARY_GROUPS,
  TRANSLATIONS,
} from "./data/resume.js";
import { CinemaScrollStage } from "./scene/CinemaScrollStage.js";
import { AtmosphereLayer } from "./scene/AtmosphereLayer.js";
import { MicroSlatsLayer } from "./scene/MicroSlatsLayer.js";
import { PipModal } from "./components/PipModal.js";
import { OpticalCursor } from "./components/OpticalCursor.js";
import { OpticalAudio } from "./components/OpticalAudio.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutSoft(t) {
  const x = clamp01(t);
  const sineInOut = -(Math.cos(Math.PI * x) - 1) * 0.5;
  const softTail = 1 - Math.pow(1 - x, 2.4);
  return 0.65 * sineInOut + 0.35 * softTail;
}

function bandOpacity(p, fadeInStart, fullStart, fullEnd, fadeOutEnd) {
  if (p <= fadeInStart || p >= fadeOutEnd) return 0;
  if (p >= fullStart && p <= fullEnd) return 1;
  if (p < fullStart) return clamp01((p - fadeInStart) / Math.max(0.001, fullStart - fadeInStart));
  return clamp01(1 - (p - fullEnd) / Math.max(0.001, fadeOutEnd - fullEnd));
}

const ACT_WINDOWS = [
  { id: 0, inA: -0.05, inB: 0.0, outA: 0.11, outB: 0.17, center: 0.0 },
  { id: 1, inA: 0.18, inB: 0.24, outA: 0.34, outB: 0.41, center: 0.27 },
  { id: 2, inA: 0.68, inB: 0.73, outA: 0.82, outB: 0.87, center: 0.763 },
  { id: 3, inA: 0.87, inB: 0.92, outA: 1.0, outB: 1.05, center: 1.0 },
];

const INTERLUDE_WINDOWS = [
  { inA: 0.42, inB: 0.47, outA: 0.52, outB: 0.56, center: 0.495 },
  { inA: 0.55, inB: 0.60, outA: 0.64, outB: 0.68, center: 0.62 },
];

class PortfolioApp {
  constructor() {
    this.lang = "zh";
    this.toastTimer = null;
    this.lastScrollP = 0;
    this._snapTimer = null;
    this._lastWheelDir = 0;
    this._isAutoSnapping = false;
    this._isProgrammaticJump = false;
    this._isPointerScrolling = false;
    this._touchStartY = 0;
    this._hiddenAt = 0;
    this._wakeupGuardUntil = 0;
    this._reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    this.preloader = document.querySelector("[data-preloader]");
    this.loadBar = document.querySelector(".top-load-bar");
    this.loadFill = document.querySelector("[data-load-fill]");
    this.scrimEl = document.querySelector("[data-stage-scrim]");
    this.railFillEl = document.querySelector("[data-rail-fill]");
    this.counterEl = document.querySelector("[data-frame-counter]");
    this.actPanels = Array.from(document.querySelectorAll(".act-panel"));
    this.interludePanels = Array.from(document.querySelectorAll("[data-interlude]"));
    this.navLinks = Array.from(document.querySelectorAll("[data-nav-act]"));
    this.navSlider = document.querySelector("[data-nav-slider]");
    this.lastDominantAct = 0;
    this.railDots = Array.from(document.querySelectorAll("[data-rail-dot]"));
    this.worksDock = document.querySelector("[data-works-dock]");
    this.modelsSummary = document.querySelector("[data-models-summary]");
    this.toastEl = document.querySelector("[data-toast]");
    this.preloaderTc = document.querySelector("[data-preloader-tc]");
    this.soundBtn = document.querySelector("[data-sound-toggle]");

    this._initFilmGrain();
    this.cursor = new OpticalCursor();
    this.audio = new OpticalAudio();
    this._initStage();
    this._initLenis();
    this._initPipModal();
    this._renderDynamicSections();
    this._applyLanguage("zh");
    this._bindInteractions();
    this._syncUIWithProgress(0, { frameIndex: 0, totalFrames: 603 });
  }

  _initFilmGrain() {
    const grainEl = document.querySelector("[data-film-grain]");
    if (!grainEl) return;
    const size = 160;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    grainEl.style.setProperty("--grain-url", `url(${c.toDataURL("image/png")})`);
  }

  _initStage() {
    const videoEl = document.getElementById("cinema-video");
    const frameEl = document.querySelector("[data-stage-frame]");
    const atmoCanvas = document.getElementById("atmosphere-canvas");
    const slatsCanvas = document.getElementById("slats-backdrop");

    this.slatsCanvasEl = slatsCanvas;
    if (atmoCanvas) {
      this.atmosphere = new AtmosphereLayer(atmoCanvas);
    }
    if (slatsCanvas) {
      this.slatsBackdrop = new MicroSlatsLayer(slatsCanvas, {
        cols: 32,
        rows: 16,
        speed: 0.68,
        opacity: 0.62,
        active: false,
      });
    }

    this.stage = new CinemaScrollStage(videoEl, frameEl, {
      onProgress: (ratio) => {
        if (this.loadFill) {
          this.loadFill.style.width = `${Math.round(ratio * 100)}%`;
        }
        if (ratio >= 0.999 && this.loadBar) {
          this.loadBar.classList.add("is-done");
        }
      },
      onReady: () => {
        if (this.preloaderTc) {
          this.preloaderTc.textContent = `FR 001 / ${this.stage.totalFrames} · READY`;
        }
        if (this.preloader) {
          this.preloader.classList.add("is-hidden");
        }
      },
      onFrameChange: (state) => {
        this._syncUIWithProgress(state.progress, state);
      },
    });
  }

  _initLenis() {
    this.lenis = new Lenis({
      lerp: 0.065,
      smoothWheel: true,
      wheelMultiplier: 0.78,
      prevent: (node) => Boolean(node?.closest?.(".pip-modal.is-open")),
      virtualScroll: (data) => {
        if (data?.event?.type === "wheel") {
          const maxStep = performance.now() < this._wakeupGuardUntil ? 95 : 260;
          data.deltaY = Math.max(-maxStep, Math.min(maxStep, data.deltaY));
        }
        return true;
      },
    });

    const onScrollUpdate = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = clamp01(window.scrollY / maxScroll);
      const deltaP = progress - this.lastScrollP;
      this.lastScrollP = progress;
      this.stage.setScrollProgress(progress);
      if (Math.abs(deltaP) > 0.0001) {
        this.stage.nudgeScrollVelocity(deltaP);
        this.atmosphere?.nudgeScroll(deltaP);
      }
    };

    this.lenis.on("scroll", onScrollUpdate);
    window.addEventListener("scroll", onScrollUpdate, { passive: true });

    const raf = (time) => {
      if (!document.hidden) {
        this.lenis.raf(time);
      }
      this._lenisRaf = requestAnimationFrame(raf);
    };
    this._lenisRaf = requestAnimationFrame(raf);

    const handleWakeup = (forceReset = false) => {
      const now = performance.now();
      const idleMs = this._hiddenAt ? now - this._hiddenAt : 0;
      if (!forceReset && idleMs < 800) return;
      this._hiddenAt = 0;
      this._cancelMagneticSnap();
      this._lastWheelDir = 0;
      this._isProgrammaticJump = false;
      this.lenis.reset();
      this._wakeupGuardUntil = now + 300;
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this._hiddenAt = performance.now();
        this._cancelMagneticSnap();
      } else {
        handleWakeup(true);
      }
    });

    window.addEventListener("blur", () => {
      if (!this._hiddenAt) this._hiddenAt = performance.now();
    });

    window.addEventListener("focus", () => {
      handleWakeup(false);
    });

    window.addEventListener(
      "wheel",
      (e) => {
        if (this.pipModal?.isOpen || e.target?.closest?.(".pip-modal.is-open")) return;
        this._cancelMagneticSnap();
        this._isProgrammaticJump = false;
        if (Math.abs(e.deltaY) > 0.5) {
          this._lastWheelDir = e.deltaY > 0 ? 1 : -1;
        }
        this._scheduleMagneticSnap(340);
      },
      { passive: true }
    );

    window.addEventListener(
      "touchstart",
      (e) => {
        if (this.pipModal?.isOpen) return;
        this._isPointerScrolling = true;
        this._cancelMagneticSnap();
        this._touchStartY = e.touches?.[0]?.clientY ?? 0;
      },
      { passive: true }
    );

    window.addEventListener(
      "touchmove",
      (e) => {
        if (this.pipModal?.isOpen || !this._isPointerScrolling) return;
        const dy = (this._touchStartY ?? 0) - (e.touches?.[0]?.clientY ?? 0);
        if (Math.abs(dy) > 4) {
          this._lastWheelDir = dy > 0 ? 1 : -1;
        }
      },
      { passive: true }
    );

    const onTouchEnd = () => {
      if (!this._isPointerScrolling) return;
      this._isPointerScrolling = false;
      this._scheduleMagneticSnap(340);
    };
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });

    window.addEventListener("keydown", (e) => {
      if (this.pipModal?.isOpen) return;
      const key = e.key;
      if (key === "ArrowDown" || key === "PageDown" || (key === " " && !e.shiftKey)) {
        this._cancelMagneticSnap();
        this._lastWheelDir = 1;
        this._scheduleMagneticSnap(320);
      } else if (key === "ArrowUp" || key === "PageUp" || (key === " " && e.shiftKey)) {
        this._cancelMagneticSnap();
        this._lastWheelDir = -1;
        this._scheduleMagneticSnap(320);
      }
    });
  }

  _cancelMagneticSnap() {
    clearTimeout(this._snapTimer);
    this._snapTimer = null;
    this._isAutoSnapping = false;
  }

  _pickSnapTargetProgress(p, dir) {
    const centers = ACT_WINDOWS.map((w) => w.center);
    let lowIdx = 0;
    let highIdx = centers.length - 1;
    for (let i = 0; i < centers.length - 1; i += 1) {
      if (p >= centers[i] && p <= centers[i + 1]) {
        lowIdx = i;
        highIdx = i + 1;
        break;
      }
    }
    if (p <= centers[0]) return centers[0];
    if (p >= centers[centers.length - 1]) return centers[centers.length - 1];
    if (lowIdx === highIdx) return centers[lowIdx];

    const span = Math.max(0.0001, centers[highIdx] - centers[lowIdx]);
    const commitP = Math.min(span * 0.26, 0.068);
    if (dir > 0) {
      return p - centers[lowIdx] >= commitP ? centers[highIdx] : centers[lowIdx];
    }
    if (dir < 0) {
      return centers[highIdx] - p >= commitP ? centers[lowIdx] : centers[highIdx];
    }
    return p - centers[lowIdx] >= span * 0.5 ? centers[highIdx] : centers[lowIdx];
  }

  _scheduleMagneticSnap(delayMs = 340) {
    if (
      this._reducedMotion ||
      this.pipModal?.isOpen ||
      this._isProgrammaticJump ||
      this._isPointerScrolling ||
      this._isAutoSnapping
    ) {
      return;
    }

    clearTimeout(this._snapTimer);
    this._snapTimer = setTimeout(() => {
      this._snapTimer = null;
      if (this.pipModal?.isOpen || this._isProgrammaticJump || this._isPointerScrolling) {
        return;
      }
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const projectedScroll =
        typeof this.lenis?.targetScroll === "number" ? this.lenis.targetScroll : window.scrollY;
      const intentP = clamp01(projectedScroll / maxScroll);
      const currentP = clamp01(window.scrollY / maxScroll);
      const targetP = this._pickSnapTargetProgress(intentP, this._lastWheelDir);
      const distP = Math.abs(targetP - currentP);
      if (distP < 0.004 && Math.abs(targetP - intentP) < 0.004) {
        this._lastWheelDir = 0;
        return;
      }
      const duration = Math.max(0.95, Math.min(2.15, 0.85 + distP * 2.8));
      this._isAutoSnapping = true;
      this.lenis.scrollTo(targetP * maxScroll, {
        duration,
        easing: easeOutSoft,
        lock: false,
        onComplete: () => {
          this._isAutoSnapping = false;
          this._lastWheelDir = 0;
        },
      });
    }, delayMs);
  }

  _initPipModal() {
    const rootEl = document.getElementById("pip-modal");
    this.pipModal = new PipModal({
      rootEl,
      getStageState: () => this.stage.getState(),
      getLang: () => this.lang,
      onOpenChange: (isOpen) => {
        this.stage.setModalBackdrop(isOpen);
        this.audio?.playPipToggle(isOpen);
        if (isOpen) {
          this._cancelMagneticSnap();
          this._lastWheelDir = 0;
          this.lenis.stop();
        } else {
          this.lenis.start();
        }
      },
      onTabSlide: () => {
        this.audio?.playTabSlide();
      },
      onCopy: (kind) => this._copyContact(kind),
    });
  }

  _renderDynamicSections() {
    const isZh = this.lang === "zh";

    if (this.worksDock) {
      this.worksDock.innerHTML = PROJECT_DOSSIERS.map(
        (p) => `
          <button type="button" class="btn-glass work-pill" data-open-project="${p.id}">
            <div class="work-pill-top">
              <span>${p.index}</span>
              <span>↗ PiP</span>
            </div>
            <div class="work-pill-title">${isZh ? p.titleZh : p.titleEn}</div>
            <div class="work-pill-tag">${isZh ? p.tagZh : p.tagEn}</div>
          </button>
        `
      ).join("");

      this.worksDock.querySelectorAll("[data-open-project]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.pipModal.open("project", btn.dataset.openProject);
        });
      });
    }

    if (this.modelsSummary) {
      this.modelsSummary.innerHTML = AI_SUMMARY_GROUPS.map(
        (g) => `
          <div class="model-summary-item">
            <div class="model-summary-head">
              <span>${g.index}</span>
              <strong>${isZh ? g.titleZh : g.titleEn}</strong>
            </div>
            <p>${isZh ? g.descZh : g.descEn}</p>
          </div>
        `
      ).join("");
    }
  }

  _applyLanguage(lang) {
    this.lang = lang === "en" ? "en" : "zh";
    const dict = TRANSLATIONS[this.lang];
    document.documentElement.lang = this.lang === "zh" ? "zh-CN" : "en";
    document.title = dict["meta.title"];

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", dict["meta.description"]);

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.dataset.i18nHtml;
      if (dict[key]) el.innerHTML = dict[key];
    });

    const eduEl = document.querySelector("[data-contact-edu]");
    const locEl = document.querySelector("[data-contact-loc]");
    const brandEl = document.querySelector("[data-brand-name]");
    if (eduEl) {
      eduEl.textContent = this.lang === "zh" ? CONTACT_INFO.educationZh : CONTACT_INFO.educationEn;
    }
    if (locEl) {
      locEl.textContent = this.lang === "zh" ? CONTACT_INFO.locationZh : CONTACT_INFO.locationEn;
    }
    if (brandEl) {
      brandEl.textContent = this.lang === "zh" ? CONTACT_INFO.nameZh : CONTACT_INFO.nameEn;
    }

    const langBtn = document.querySelector("[data-lang-toggle]");
    if (langBtn) {
      langBtn.textContent = this.lang === "zh" ? "EN / 中" : "中 / EN";
    }

    this._renderDynamicSections();
    this.pipModal.refresh();
    requestAnimationFrame(() => this._updateNavSlider(this.lastDominantAct, true));
  }

  _updateNavSlider(dominantId, immediate = false) {
    if (!this.navSlider) return;
    if (dominantId < 1) {
      this.navSlider.style.opacity = "0";
      return;
    }
    const activeBtn = this.navLinks.find((b) => Number(b.dataset.navAct) === dominantId);
    if (!activeBtn || activeBtn.offsetWidth <= 0) {
      this.navSlider.style.opacity = "0";
      return;
    }
    if (immediate) this.navSlider.classList.add("no-transition");
    this.navSlider.style.opacity = "1";
    this.navSlider.style.width = `${activeBtn.offsetWidth}px`;
    this.navSlider.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
    if (immediate) {
      void this.navSlider.offsetWidth;
      this.navSlider.classList.remove("no-transition");
    }
  }

  _syncUIWithProgress(p, state) {
    let dominantId = 0;
    let maxOpacity = -1;

    this.actPanels.forEach((panel) => {
      const idx = Number(panel.dataset.act);
      const win = ACT_WINDOWS[idx];
      if (!win) return;

      const op = bandOpacity(p, win.inA, win.inB, win.outA, win.outB);
      if (op > maxOpacity) {
        maxOpacity = op;
        dominantId = idx;
      }

      const prevOp = panel._lastOp ?? -1;
      if (op <= 0.001 && prevOp <= 0.001) return;
      panel._lastOp = op;

      const offsetPx = (p - win.center) * -42;
      const focusScale = 0.985 + 0.015 * op;

      panel.style.opacity = op.toFixed(3);
      panel.style.transform = `translate3d(0, ${offsetPx.toFixed(1)}px, 0) scale(${focusScale.toFixed(4)})`;
      panel.classList.toggle("is-interactive", op > 0.42);
      panel.setAttribute("aria-hidden", op <= 0.1 ? "true" : "false");
    });

    this.interludePanels.forEach((panel) => {
      const idx = Number(panel.dataset.interlude);
      const win = INTERLUDE_WINDOWS[idx];
      if (!win) return;

      const op = bandOpacity(p, win.inA, win.inB, win.outA, win.outB);
      const prevOp = panel._lastOp ?? -1;
      if (op <= 0.001 && prevOp <= 0.001) return;
      panel._lastOp = op;

      const offsetPx = (p - win.center) * -28;
      const focusScale = 0.98 + 0.02 * op;
      panel.style.opacity = op.toFixed(3);
      panel.style.transform = `translate3d(0, ${offsetPx.toFixed(1)}px, 0) scale(${focusScale.toFixed(4)})`;
    });

    // Sync directional mist scrim for readable contrast over video negative space
    if (this.scrimEl) {
      this.scrimEl.classList.remove("scrim-left", "scrim-right", "scrim-interlude");
      if (p >= 0.41 && p < 0.675) {
        this.scrimEl.classList.add("scrim-interlude");
      } else if (p >= 0.675 && p < 0.865) {
        this.scrimEl.classList.add("scrim-right");
      } else {
        this.scrimEl.classList.add("scrim-left");
      }
    }

    const prevDominant = this.lastDominantAct;
    if (dominantId !== prevDominant) {
      this.lastDominantAct = dominantId;
      this.navLinks.forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.dataset.navAct) === dominantId);
      });
      this._updateNavSlider(dominantId, false);

      this.railDots.forEach((dot) => {
        dot.classList.toggle("is-active", Number(dot.dataset.railDot) === dominantId);
      });

      const targetDot = this.railDots.find((d) => Number(d.dataset.railDot) === dominantId);
      if (targetDot) {
        targetDot.classList.remove("is-pulse");
        void targetDot.offsetWidth;
        targetDot.classList.add("is-pulse");
      }
      if (this.counterEl) {
        this.counterEl.classList.add("is-tick");
        clearTimeout(this._tickTimer);
        this._tickTimer = setTimeout(() => this.counterEl?.classList.remove("is-tick"), 320);
      }
      this.audio?.playChapterTick();
    }

    if (this.railFillEl) {
      this.railFillEl.style.height = `${(p * 100).toFixed(1)}%`;
    }

    if (this.counterEl && state) {
      const cur = String(state.frameIndex + 1).padStart(3, "0");
      this.counterEl.textContent = `FR ${cur} / ${state.totalFrames}`;
    }

    if (this.slatsBackdrop && this.slatsCanvasEl && state) {
      const cardT = state.cardT ?? 0;
      const showSlats = cardT > 0.01;
      this.slatsBackdrop.setActive(showSlats);
      this.slatsCanvasEl.style.opacity = cardT.toFixed(3);
    }
  }

  _scrollToProgress(p) {
    this._cancelMagneticSnap();
    this._isProgrammaticJump = true;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const currentP = clamp01(window.scrollY / Math.max(1, maxScroll));
    const targetP = clamp01(p);
    const distP = Math.abs(targetP - currentP);
    const targetY = targetP * maxScroll;
    const duration = Math.max(1.25, Math.min(2.15, 1.05 + distP * 2.2));
    this.lenis.scrollTo(targetY, {
      duration,
      easing: easeOutSoft,
      lock: false,
      onComplete: () => {
        this._isProgrammaticJump = false;
        this._lastWheelDir = 0;
      },
    });
  }

  async _copyContact(kind) {
    const val = kind === "wechat" ? CONTACT_INFO.wechat : CONTACT_INFO.email;
    const msgKey = kind === "wechat" ? "toast.wechatCopied" : "toast.emailCopied";
    try {
      await navigator.clipboard.writeText(val);
    } catch {
      // Fallback ignored gracefully
    }
    if (this.toastEl) {
      this.toastEl.textContent = TRANSLATIONS[this.lang][msgKey];
      this.toastEl.classList.add("is-visible");
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastEl.classList.remove("is-visible");
      }, 2400);
    }
  }

  _bindInteractions() {
    document.querySelectorAll("[data-jump-progress]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = Number(btn.dataset.jumpProgress) || 0;
        this.audio?.playTabSlide();
        this._scrollToProgress(p);
      });
    });

    this.soundBtn?.addEventListener("click", () => {
      const on = this.audio?.toggle();
      this.soundBtn.classList.toggle("is-on", Boolean(on));
      this.soundBtn.setAttribute("aria-pressed", String(Boolean(on)));
      if (on) this.audio?.playChapterTick();
    });

    document.querySelectorAll("[data-open-pip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.pipModal.open(btn.dataset.openPip || "resume");
      });
    });

    document.querySelector("[data-lang-toggle]")?.addEventListener("click", () => {
      this._applyLanguage(this.lang === "zh" ? "en" : "zh");
    });

    window.addEventListener("resize", () => {
      this._updateNavSlider(this.lastDominantAct, true);
    });

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._copyContact(btn.dataset.copy);
      });
    });

    // Local-only Liquid Glass + Spotlight + subtle Magnet pull (zero scene mouse tracking)
    document.addEventListener(
      "pointermove",
      (e) => {
        const target = e.target.closest(".btn-glass, .model-summary-item");
        if (!target) return;
        const rect = target.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        target.style.setProperty("--mx", `${lx.toFixed(1)}px`);
        target.style.setProperty("--my", `${ly.toFixed(1)}px`);

        if (target.classList.contains("btn-glass--primary")) {
          const nx = (lx / Math.max(1, rect.width) - 0.5) * 2;
          const ny = (ly / Math.max(1, rect.height) - 0.5) * 2;
          target.style.setProperty("--mag-x", `${(nx * 3.5).toFixed(2)}px`);
          target.style.setProperty("--mag-y", `${(ny * 3.5).toFixed(2)}px`);
        }
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerout",
      (e) => {
        const btn = e.target.closest?.(".btn-glass--primary");
        if (!btn) return;
        if (e.relatedTarget && btn.contains(e.relatedTarget)) return;
        btn.style.setProperty("--mag-x", "0px");
        btn.style.setProperty("--mag-y", "0px");
      },
      { passive: true }
    );
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new PortfolioApp();
});
