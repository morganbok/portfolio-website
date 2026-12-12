import "./styles/main.css";
import "./styles/titanium.css";
import gsap from "gsap";
import { CONTACT_INFO } from "./data/resume.js";
import { PROFILE_BEATS, STOPS, TRANSLATIONS, WORK_INDEX } from "./data/site.js";
import { CinemaScrollStage } from "./scene/CinemaScrollStage.js";
import { AtmosphereLayer } from "./scene/AtmosphereLayer.js";
import { PipModal } from "./components/PipModal.js";
import { OpticalCursor } from "./components/OpticalCursor.js";
import { OpticalAudio } from "./components/OpticalAudio.js";
import { ScrubRing } from "./components/ScrubRing.js";
import { Workbench } from "./components/Workbench.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function bandOpacity(p, a, b, c, d) {
  if (p <= a || p >= d) return 0;
  if (p >= b && p <= c) return 1;
  if (p < b) return clamp01((p - a) / Math.max(0.001, b - a));
  return clamp01(1 - (p - c) / Math.max(0.001, d - c));
}

const ACT_WINDOWS = [
  { id: 0, a: -0.05, b: 0.0, c: 0.08, d: 0.16, center: 0.0 },
  { id: 1, a: 0.17, b: 0.23, c: 0.34, d: 0.42, center: 0.27 },
  { id: 2, a: 0.49, b: 0.56, c: 0.64, d: 0.695, center: 0.6 },
  { id: 3, a: 0.695, b: 0.735, c: 0.81, d: 0.87, center: 0.763 },
  { id: 4, a: 0.87, b: 0.935, c: 1.0, d: 1.05, center: 1.0 },
];

// Virtual camera exposure curve (EV stops) — 00 bright -> 01 front slight tint -> 02 back dim -> 03 side bright -> 04 deep dim
const EV_KEYS = [
  { p: 0.0, ev: 0.0 },
  { p: 0.27, ev: -0.25 },
  { p: 0.43, ev: -0.2 },
  { p: 0.6, ev: -1.8 },
  { p: 0.763, ev: -0.4 },
  { p: 1.0, ev: -2.0 },
];

function sampleExposureEv(p) {
  if (p <= EV_KEYS[0].p) return EV_KEYS[0].ev;
  for (let i = 0; i < EV_KEYS.length - 1; i += 1) {
    const k0 = EV_KEYS[i];
    const k1 = EV_KEYS[i + 1];
    if (p <= k1.p) {
      const t = (p - k0.p) / Math.max(0.0001, k1.p - k0.p);
      const s = t * t * (3 - 2 * t);
      return k0.ev + (k1.ev - k0.ev) * s;
    }
  }
  return EV_KEYS[EV_KEYS.length - 1].ev;
}

const VIEW_MODES = ["raw", "grid", "mono"];

class PortfolioApp {
  constructor() {
    this.lang = "zh";
    this.viewModeIdx = 0;
    this.timeline = { p: 0 };
    this.currentStop = 0;
    this.lastProgress = 0;
    this.workbenchPeek = false;
    this.toastTimer = null;

    // Mechanical wheel / touch stepper state (Plan A: zero rubber-band bounce)
    this._wheelAccum = 0;
    this._wheelLastTs = 0;
    this._stepLockUntil = 0;

    this.preloader = document.querySelector("[data-preloader]");
    this.preloaderTc = document.querySelector("[data-preloader-tc]");
    this.loadBar = document.querySelector(".top-load-bar");
    this.loadFill = document.querySelector("[data-load-fill]");
    this.stageFrameEl = document.querySelector("[data-stage-frame]");
    this.exposureEl = document.querySelector("[data-exposure]");
    this.scrimEl = document.querySelector("[data-stage-scrim]");
    this.viewGridEl = document.querySelector("[data-view-grid]");
    this.vgCoordEl = document.querySelector("[data-vg-coord]");
    this.hudEvEl = document.querySelector("[data-hud-ev]");
    this.hudStopEl = document.querySelector("[data-hud-stop]");
    this.actEls = Array.from(document.querySelectorAll("[data-act]"));
    this.navBtns = Array.from(document.querySelectorAll("[data-nav-stop]"));
    this.profileBeatsEl = document.querySelector("[data-profile-beats]");
    this.workIndexEl = document.querySelector("[data-work-index]");
    this.toastEl = document.querySelector("[data-toast]");
    this.benchEl = document.querySelector("[data-bench]");
    this.ringEl = document.querySelector("[data-ring]");

    this._initFilmGrain();
    this.cursor = new OpticalCursor();
    this.audio = new OpticalAudio();
    this._initStage();
    this._initPipModal();
    this._initWorkbench();
    this._initScrubRing();
    this._renderProfileBeats();
    this._renderWorkIndex();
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
    const atmoCanvas = document.getElementById("atmosphere-canvas");
    if (atmoCanvas) {
      this.atmosphere = new AtmosphereLayer(atmoCanvas);
    }

    this.stage = new CinemaScrollStage(videoEl, this.stageFrameEl, {
      onProgress: (ratio) => {
        if (this.loadFill) this.loadFill.style.width = `${Math.round(ratio * 100)}%`;
        if (ratio >= 0.999 && this.loadBar) this.loadBar.classList.add("is-done");
      },
      onReady: () => {
        if (this.preloaderTc) {
          this.preloaderTc.textContent = `SYS 00:00.0 · ${this.stage.totalFrames}F · READY`;
        }
        if (this.preloader) this.preloader.classList.add("is-hidden");
      },
      onFrameChange: (state) => {
        this._syncUIWithProgress(state.progress, state);
      },
    });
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
      },
      onTabSlide: () => this.audio?.playTabSlide(),
      onCopy: (kind) => this._copyContact(kind),
    });
  }

  _initWorkbench() {
    if (!this.benchEl) return;
    this.workbench = new Workbench(this.benchEl, {
      getLang: () => this.lang,
      audio: this.audio,
      onOpenProject: (projectId) => this.pipModal.open("project", projectId),
      onOpenModels: () => this.pipModal.open("models"),
      onPeekChange: (isPeek) => {
        this.workbenchPeek = isPeek;
        this._applyExposure(this.stage.smoothP);
      },
    });
  }

  _initScrubRing() {
    if (!this.ringEl) return;
    this.scrubRing = new ScrubRing(this.ringEl, {
      onScrub: (p) => {
        gsap.killTweensOf(this.timeline);
        this.timeline.p = clamp01(p);
        this._pushProgressToStage(this.timeline.p);
      },
      onScrubEnd: () => {
        // Stay cleanly on the exact scrubbed frame — zero bounce-back!
        this.currentStop = this._nearestStopIndex(this.timeline.p);
      },
      onJumpStop: (stopId) => {
        this.audio?.playChapterTick();
        this.goToStop(stopId);
      },
      onToggleViewMode: () => this._cycleViewMode(),
      onToggleSfx: () => {
        const on = this.audio.toggle();
        this.scrubRing.setSfx(on);
        if (on) this.audio.playSwitch();
      },
      onDetent: (strength) => this.audio?.playDetent(strength),
    });
    this.scrubRing.setViewMode(VIEW_MODES[this.viewModeIdx]);
    this.scrubRing.setSfx(false);
  }

  _cycleViewMode() {
    this.viewModeIdx = (this.viewModeIdx + 1) % VIEW_MODES.length;
    const mode = VIEW_MODES[this.viewModeIdx];
    this.scrubRing?.setViewMode(mode);
    this.viewGridEl?.classList.toggle("is-on", mode === "grid");
    this.stageFrameEl?.classList.toggle("is-mono", mode === "mono");
    this.audio?.playSwitch();
  }

  _renderProfileBeats() {
    if (!this.profileBeatsEl) return;
    const isZh = this.lang === "zh";
    this.profileBeatsEl.innerHTML = PROFILE_BEATS.map(
      (b) => `
        <button type="button" class="beat-row${b.lab ? " is-lab" : ""}" data-open-project="${b.projectId}">
          <span class="beat-year">${b.year}</span>
          <span class="beat-copy">
            <strong>${isZh ? b.titleZh : b.titleEn}</strong>
            <small>${isZh ? b.descZh : b.descEn}</small>
          </span>
          <span class="beat-cta">${isZh ? b.ctaZh : b.ctaEn}</span>
        </button>
      `
    ).join("");

    this.profileBeatsEl.querySelectorAll("[data-open-project]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playLatch();
        this.pipModal.open("project", btn.dataset.openProject);
      });
    });
  }

  _renderWorkIndex() {
    if (!this.workIndexEl) return;
    const isZh = this.lang === "zh";
    const labLabel = TRANSLATIONS[this.lang]["works.labBtn"];

    this.workIndexEl.innerHTML = WORK_INDEX.map(
      (item) => `
        <li>
          <button type="button" class="work-row${item.lab ? " is-lab" : ""}" data-open-project="${item.projectId}">
            <span class="work-row-idx">${item.index}</span>
            <span class="work-row-body">
              <strong>${isZh ? item.titleZh : item.titleEn}</strong>
              <small>${isZh ? item.tagZh : item.tagEn}</small>
            </span>
            <span class="work-row-cta">${item.lab ? labLabel : "↗"}</span>
          </button>
        </li>
      `
    ).join("");

    this.workIndexEl.querySelectorAll("[data-open-project]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playLatch();
        this.pipModal.open("project", btn.dataset.openProject);
      });
    });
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

    const isTouch =
      window.innerWidth <= 900 || window.matchMedia?.("(hover: none), (pointer: coarse)")?.matches;
    const hintEl = document.querySelector("[data-hero-hint]");
    if (hintEl) hintEl.textContent = dict[isTouch ? "hero.hintTouch" : "hero.hint"];

    const eduEl = document.querySelector("[data-contact-edu]");
    const locEl = document.querySelector("[data-contact-loc]");
    if (eduEl) eduEl.textContent = this.lang === "zh" ? CONTACT_INFO.educationZh : CONTACT_INFO.educationEn;
    if (locEl) locEl.textContent = this.lang === "zh" ? CONTACT_INFO.locationZh : CONTACT_INFO.locationEn;

    const langBtn = document.querySelector("[data-lang-toggle]");
    if (langBtn) langBtn.textContent = this.lang === "zh" ? "EN" : "中";

    this._renderProfileBeats();
    this._renderWorkIndex();
    this.workbench?.refreshLang();
    this.pipModal?.refresh();
  }

  _nearestStopIndex(p) {
    let best = 0;
    let bestDist = Infinity;
    STOPS.forEach((s, idx) => {
      const d = Math.abs(s.p - p);
      if (d < bestDist) {
        bestDist = d;
        best = idx;
      }
    });
    return best;
  }

  _nextStopInDirection(dir) {
    const p = this.timeline.p;
    const eps = 0.03;
    if (dir > 0) {
      const found = STOPS.find((s) => s.p > p + eps);
      return found ? found.id : STOPS.length - 1;
    }
    for (let i = STOPS.length - 1; i >= 0; i -= 1) {
      if (STOPS[i].p < p - eps) return STOPS[i].id;
    }
    return 0;
  }

  goToStop(stopId) {
    const clampedId = Math.max(0, Math.min(STOPS.length - 1, stopId));
    const target = STOPS[clampedId];
    if (!target) return;

    this.currentStop = clampedId;
    const dist = Math.abs(target.p - this.timeline.p);
    if (dist < 0.002) {
      this._pushProgressToStage(target.p);
      return;
    }

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const duration = reduced ? 0.05 : Math.max(0.75, Math.min(1.55, 0.55 + dist * 1.6));

    gsap.killTweensOf(this.timeline);
    gsap.to(this.timeline, {
      p: target.p,
      duration,
      ease: "power3.inOut",
      onUpdate: () => this._pushProgressToStage(this.timeline.p),
    });
  }

  _pushProgressToStage(p) {
    const delta = p - this.lastProgress;
    this.lastProgress = p;
    this.stage.setScrollProgress(p);
    if (Math.abs(delta) > 0.0001) {
      this.stage.nudgeScrollVelocity(delta);
      this.atmosphere?.nudgeScroll(delta);
    }
  }

  _applyExposure(p) {
    const rawEv = sampleExposureEv(p);
    const ev = this.workbenchPeek && p >= 0.48 && p <= 0.7 ? 0.0 : rawEv;
    const dimOpacity = Math.max(0, Math.min(0.76, (-ev / 2.0) * 0.74));
    if (this.exposureEl) {
      this.exposureEl.style.opacity = dimOpacity.toFixed(3);
    }
    if (this.hudEvEl) {
      const sign = ev < -0.05 ? "" : "+";
      const txt = `EV ${ev === 0 ? "0.0" : `${sign}${ev.toFixed(1)}`}`;
      if (txt !== this._lastEvText) {
        this._lastEvText = txt;
        this.hudEvEl.textContent = txt;
      }
    }
  }

  _syncUIWithProgress(p, state) {
    let dominantId = this._nearestStopIndex(p);

    this.actEls.forEach((panel) => {
      const idx = Number(panel.dataset.act);
      const win = ACT_WINDOWS[idx];
      if (!win) return;

      const op = bandOpacity(p, win.a, win.b, win.c, win.d);
      const prevOp = panel._lastOp ?? -1;
      if (op <= 0.001 && prevOp <= 0.001) return;
      panel._lastOp = op;

      panel.style.opacity = op.toFixed(3);
      if (idx !== 2) {
        const dy = (p - win.center) * -28;
        panel.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;
      }
      panel.classList.toggle("is-interactive", op > 0.48);
      panel.setAttribute("aria-hidden", op <= 0.08 ? "true" : "false");

      if (idx === 2) {
        this.workbench?.setActive(op > 0.45);
      }
    });

    this._applyExposure(p);

    // Directional scrim only for text readability on 00, 02, 03
    if (this.scrimEl) {
      this.scrimEl.classList.remove("scrim-left", "scrim-right", "scrim-none");
      if (p >= 0.45 && p < 0.68) {
        this.scrimEl.classList.add("scrim-none");
      } else if (p >= 0.68 && p < 0.865) {
        this.scrimEl.classList.add("scrim-right");
      } else {
        this.scrimEl.classList.add("scrim-left");
      }
    }

    if (dominantId !== this._lastDominantStop) {
      this._lastDominantStop = dominantId;
      this.navBtns.forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.dataset.navStop) === dominantId);
      });
      if (this.hudStopEl) {
        this.hudStopEl.textContent = `STOP 0${dominantId} / 0${STOPS.length - 1}`;
      }
    }

    if (state) {
      this.scrubRing?.update(p, state.frameIndex, state.totalFrames, dominantId);
    }
  }

  _canElementScroll(target, deltaY) {
    let el = target;
    while (el && el !== document.body) {
      const style = window.getComputedStyle(el);
      const overflowY = style.overflowY;
      if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 2) {
        if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 2) return true;
        if (deltaY < 0 && el.scrollTop > 2) return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  async _copyContact(kind) {
    const val = kind === "wechat" ? CONTACT_INFO.wechat : CONTACT_INFO.email;
    const msgKey = kind === "wechat" ? "toast.wechatCopied" : "toast.emailCopied";
    this.audio?.playLatch();
    try {
      await navigator.clipboard.writeText(val);
    } catch {
      /* ignore */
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
    // Jump buttons (header, hero CTAs)
    document.querySelectorAll("[data-jump-stop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playChapterTick();
        this.goToStop(Number(btn.dataset.jumpStop) || 0);
      });
    });

    document.querySelectorAll("[data-open-pip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playLatch();
        this.pipModal.open(btn.dataset.openPip || "resume");
      });
    });

    document.querySelector("[data-lang-toggle]")?.addEventListener("click", () => {
      this.audio?.playSwitch();
      this._applyLanguage(this.lang === "zh" ? "en" : "zh");
    });

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => this._copyContact(btn.dataset.copy));
    });

    // Plan A: Zero-bounce mechanical wheel stepper
    window.addEventListener(
      "wheel",
      (e) => {
        if (this.pipModal?.isOpen || e.target?.closest?.(".pip-modal.is-open")) return;
        if (this._canElementScroll(e.target, e.deltaY)) return;
        e.preventDefault();

        const now = performance.now();
        if (now < this._stepLockUntil) return;
        if (now - this._wheelLastTs > 180 || Math.sign(e.deltaY) !== Math.sign(this._wheelAccum)) {
          this._wheelAccum = 0;
        }
        this._wheelLastTs = now;
        this._wheelAccum += e.deltaY;

        if (Math.abs(this._wheelAccum) >= 48) {
          const dir = this._wheelAccum > 0 ? 1 : -1;
          this._wheelAccum = 0;
          const nextId = this._nextStopInDirection(dir);
          if (nextId !== this.currentStop || Math.abs(STOPS[nextId].p - this.timeline.p) > 0.02) {
            this._stepLockUntil = now + 720;
            this.audio?.playChapterTick();
            this.goToStop(nextId);
          }
        }
      },
      { passive: false }
    );

    // Touch swipe stepper (respects inner scroll & interactive widgets)
    let touchStartX = 0;
    let touchStartY = 0;
    let touchBlocked = false;

    window.addEventListener(
      "touchstart",
      (e) => {
        if (this.pipModal?.isOpen || e.touches.length !== 1) {
          touchBlocked = true;
          return;
        }
        touchBlocked = Boolean(e.target?.closest?.("[data-no-swipe], input, button, a"));
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    window.addEventListener(
      "touchend",
      (e) => {
        if (touchBlocked || this.pipModal?.isOpen || !e.changedTouches?.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = touchStartY - e.changedTouches[0].clientY; // positive = swipe up = next stop
        if (Math.abs(dy) < 46 || Math.abs(dy) < Math.abs(dx) * 1.25) return;
        if (this._canElementScroll(e.target, dy)) return;

        const now = performance.now();
        if (now < this._stepLockUntil) return;
        this._stepLockUntil = now + 620;
        const nextId = this._nextStopInDirection(dy > 0 ? 1 : -1);
        this.audio?.playChapterTick();
        this.goToStop(nextId);
      },
      { passive: true }
    );

    // Keyboard stepping (arrows, page keys, space, 1-4)
    window.addEventListener("keydown", (e) => {
      if (this.pipModal?.isOpen) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) {
        e.preventDefault();
        this.audio?.playChapterTick();
        this.goToStop(this._nextStopInDirection(1));
      } else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) {
        e.preventDefault();
        this.audio?.playChapterTick();
        this.goToStop(this._nextStopInDirection(-1));
      } else if (e.key >= "1" && e.key <= String(STOPS.length)) {
        this.audio?.playChapterTick();
        this.goToStop(Number(e.key) - 1);
      }
    });

    // Live cursor telemetry for GRID view mode
    document.addEventListener(
      "pointermove",
      (e) => {
        if (VIEW_MODES[this.viewModeIdx] !== "grid" || !this.vgCoordEl) return;
        const x = String(Math.round(e.clientX)).padStart(4, "0");
        const y = String(Math.round(e.clientY)).padStart(4, "0");
        this.vgCoordEl.textContent = `X ${x} · Y ${y}`;
      },
      { passive: true }
    );
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new PortfolioApp();
});
