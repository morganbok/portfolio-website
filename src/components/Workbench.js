import { BENCH_CHANNELS, ROUTER_NODES, TRANSLATIONS } from "../data/site.js";
import { MechDieWidget } from "./MechDieWidget.js";
import { StitchLab } from "./StitchLab.js";

function resolveAsset(path) {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  const rawBase = import.meta.env?.BASE_URL ?? "./";
  const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
  return `${base}${path.replace(/^\/+/, "")}`;
}

function getShanghaiTime() {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Shanghai",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date());
  } catch {
    return new Date().toTimeString().slice(0, 8);
  }
}

export class Workbench {
  constructor(rootEl, { getLang = () => "zh", onOpenProject, onOpenModels, onPeekChange, audio } = {}) {
    this.rootEl = rootEl;
    this.getLang = getLang;
    this.onOpenProject = onOpenProject || (() => {});
    this.onOpenModels = onOpenModels || (() => {});
    this.onPeekChange = onPeekChange || (() => {});
    this.audio = audio;

    this.active = false;
    this.peek = false;
    this.activeChannel = "ch1";
    this.activeStillIdx = 0;
    this.mobileTab = 1; // 1 = Works, 2 = Skills, 3 = About
    this.zTop = 10;
    this.offsets = {
      1: { x: 0, y: 0 },
      2: { x: 0, y: 0 },
      3: { x: 0, y: 0 },
    };

    this.lab = null;
    this.die = null;
    this._stillTimer = null;
    this._clockTimer = null;

    this._render();
    this._bind();
    this._mountDie();
    this._renderChannel();
    this._startClock();
    this.refreshLang();
  }

  _tr(key) {
    const lang = this.getLang();
    return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.zh[key] ?? key;
  }

  _isMobile() {
    return window.innerWidth <= 900;
  }

  _render() {
    this.rootEl.innerHTML = `
      <div class="bench-bar" data-no-swipe>
        <div class="bench-bar-left">
          <span class="led"></span>
          <span class="bench-tag" data-b-i18n="bench.tag"></span>
        </div>

        <div class="bench-mobile-tabs" role="tablist">
          <button type="button" class="bench-mtab is-active" data-mtab="1"><i>01</i><span data-b-i18n="bench.tab1"></span></button>
          <button type="button" class="bench-mtab" data-mtab="2"><i>02</i><span data-b-i18n="bench.tab2"></span></button>
          <button type="button" class="bench-mtab" data-mtab="3"><i>03</i><span data-b-i18n="bench.tab3"></span></button>
        </div>

        <div class="bench-bar-actions">
          <button type="button" class="key-btn bench-reset-btn" data-bench-reset data-b-i18n="bench.reset"></button>
          <button type="button" class="key-btn" data-bench-peek>
            <span class="hw-led" aria-hidden="true"></span>
            <span data-peek-label></span>
          </button>
        </div>
      </div>

      <div class="bench-stage" data-bench-stage>
        <!-- WIN-01: Primary Large Works Monitor -->
        <article class="ti-win ti-win--1 is-mobile-active" data-win="1">
          <header class="win-head" data-win-drag="1">
            <span class="win-grip" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="win-code">WIN-01</span>
            <span class="win-title" data-b-i18n="win1.title"></span>
            <span class="win-sig" data-win-sig>CH.01</span>
          </header>
          <div class="win-body win-body--monitor">
            <div class="ch-bar" data-ch-bar data-no-swipe>
              ${BENCH_CHANNELS.map(
                (c) => `
                  <button type="button" class="ch-btn${c.id === this.activeChannel ? " is-active" : ""}" data-ch="${c.id}">
                    <i>${c.code}</i>
                    <span data-ch-label="${c.id}"></span>
                  </button>
                `
              ).join("")}
            </div>
            <div class="mon-viewport" data-mon-viewport></div>
            <div class="mon-foot">
              <div class="mon-meta">
                <strong data-mon-title></strong>
                <span data-mon-tag></span>
              </div>
              <button type="button" class="btn-ti btn-ti--sm btn-ti--primary" data-mon-open></button>
            </div>
          </div>
        </article>

        <!-- WIN-02: Medium Capability Router -->
        <article class="ti-win ti-win--2" data-win="2">
          <header class="win-head" data-win-drag="2">
            <span class="win-grip" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="win-code">WIN-02</span>
            <span class="win-title" data-b-i18n="win2.title"></span>
            <span class="win-sub-tag" data-b-i18n="win2.hint"></span>
          </header>
          <div class="win-body win-body--router">
            <div class="router-list" data-router-list>
              ${ROUTER_NODES.map(
                (n, idx) => `
                  <button type="button" class="router-node${idx === 0 ? " is-active" : ""}" data-route-ch="${n.channel}" data-route-idx="${idx}">
                    <span class="rn-pin"><i class="rn-dot"></i>${n.index}</span>
                    <span class="rn-copy">
                      <strong data-rn-title="${idx}"></strong>
                      <small data-rn-desc="${idx}"></small>
                    </span>
                    <span class="rn-arrow" aria-hidden="true">→</span>
                  </button>
                `
              ).join("")}
            </div>
            <div class="router-foot">
              <button type="button" class="btn-ti btn-ti--sm" data-open-full-models data-b-i18n="win2.full"></button>
            </div>
          </div>
        </article>

        <!-- WIN-03: Compact Identity + 3D MECH-DIE Emblem -->
        <article class="ti-win ti-win--3" data-win="3">
          <header class="win-head" data-win-drag="3">
            <span class="win-grip" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="win-code">WIN-03</span>
            <span class="win-title" data-b-i18n="win3.title"></span>
            <span class="win-clock" data-sh-clock>--:--:--</span>
          </header>
          <div class="win-body win-body--about">
            <div class="die-stage" data-die-stage data-no-swipe>
              <span class="die-corner die-tl"></span><span class="die-corner die-tr"></span>
              <span class="die-corner die-bl"></span><span class="die-corner die-br"></span>
              <span class="die-label" data-b-i18n="win3.dieHint"></span>
            </div>
            <div class="about-copy">
              <div class="about-status">
                <span class="led led--live"></span>
                <span data-b-i18n="win3.status"></span>
              </div>
              <p class="about-bio" data-b-i18n="win3.bio"></p>
            </div>
          </div>
        </article>
      </div>
    `;

    this.stageEl = this.rootEl.querySelector("[data-bench-stage]");
    this.monViewport = this.rootEl.querySelector("[data-mon-viewport]");
    this.monTitleEl = this.rootEl.querySelector("[data-mon-title]");
    this.monTagEl = this.rootEl.querySelector("[data-mon-tag]");
    this.monOpenBtn = this.rootEl.querySelector("[data-mon-open]");
    this.sigEl = this.rootEl.querySelector("[data-win-sig]");
    this.peekBtn = this.rootEl.querySelector("[data-bench-peek]");
    this.peekLabelEl = this.rootEl.querySelector("[data-peek-label]");
    this.clockEl = this.rootEl.querySelector("[data-sh-clock]");
    this.dieStageEl = this.rootEl.querySelector("[data-die-stage]");
    this.winEls = {
      1: this.rootEl.querySelector('[data-win="1"]'),
      2: this.rootEl.querySelector('[data-win="2"]'),
      3: this.rootEl.querySelector('[data-win="3"]'),
    };
  }

  _mountDie() {
    // Hot-swap slot: drop a Blender export at public/models/mech-die.glb and pass
    // { modelUrl: resolveAsset("models/mech-die.glb") } to swap automatically.
    this.die = new MechDieWidget(this.dieStageEl, {
      modelUrl: null,
      onSpin: () => this.audio?.playDetent(0.55),
    });
  }

  _startClock() {
    const update = () => {
      if (this.clockEl) this.clockEl.textContent = `${getShanghaiTime()} CST`;
    };
    update();
    this._clockTimer = setInterval(update, 1000);
  }

  _bringToFront(id) {
    this.zTop += 1;
    const el = this.winEls[id];
    if (el) el.style.zIndex = String(this.zTop);
  }

  _applyOffset(id) {
    const el = this.winEls[id];
    const off = this.offsets[id];
    if (!el || !off) return;
    el.style.setProperty("--wx", `${off.x.toFixed(1)}px`);
    el.style.setProperty("--wy", `${off.y.toFixed(1)}px`);
  }

  resetLayout() {
    [1, 2, 3].forEach((id) => {
      this.offsets[id] = { x: 0, y: 0 };
      this._applyOffset(id);
      if (this.winEls[id]) this.winEls[id].style.zIndex = "";
    });
    this.zTop = 10;
    this.audio?.playLatch();
  }

  setPeek(next) {
    this.peek = Boolean(next);
    this.rootEl.classList.toggle("is-peek", this.peek);
    if (this.peekBtn) this.peekBtn.classList.toggle("is-on", this.peek);
    if (this.peekLabelEl) {
      this.peekLabelEl.textContent = this._tr(this.peek ? "bench.restore" : "bench.clear");
    }
    this.audio?.playSwitch();
    this.onPeekChange(this.peek);
  }

  _setMobileTab(tabId) {
    this.mobileTab = tabId;
    this.rootEl.querySelectorAll("[data-mtab]").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.mtab) === tabId);
    });
    [1, 2, 3].forEach((id) => {
      this.winEls[id]?.classList.toggle("is-mobile-active", id === tabId);
    });
    if (tabId === 3 && this.active) {
      requestAnimationFrame(() => this.die?.setActive(true));
    }
    if (tabId === 1 && this.active && this.lab) {
      requestAnimationFrame(() => this.lab?.setActive(true));
    }
  }

  selectChannel(chId, { flash = false, fromRouter = false } = {}) {
    const changed = chId !== this.activeChannel;
    this.activeChannel = chId;
    this.activeStillIdx = 0;

    this.rootEl.querySelectorAll("[data-ch]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.ch === chId);
    });
    this.rootEl.querySelectorAll("[data-route-ch]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.routeCh === chId);
    });

    if (changed) {
      this._renderChannel();
    }
    if (flash && this.winEls[1]) {
      this.winEls[1].classList.remove("is-routed");
      void this.winEls[1].offsetWidth;
      this.winEls[1].classList.add("is-routed");
    }
    if (fromRouter && this._isMobile()) {
      this._setMobileTab(1);
    }
  }

  _destroyChannelMedia() {
    clearInterval(this._stillTimer);
    this._stillTimer = null;
    if (this.lab) {
      this.lab.dispose();
      this.lab = null;
    }
  }

  _renderChannel() {
    this._destroyChannelMedia();
    const ch = BENCH_CHANNELS.find((c) => c.id === this.activeChannel) || BENCH_CHANNELS[0];
    const isZh = this.getLang() === "zh";

    if (this.sigEl) this.sigEl.textContent = ch.code;
    if (this.monTitleEl) this.monTitleEl.textContent = isZh ? ch.titleZh : ch.titleEn;
    if (this.monTagEl) this.monTagEl.textContent = isZh ? ch.tagZh : ch.tagEn;
    if (this.monOpenBtn) {
      this.monOpenBtn.textContent = this._tr(ch.type === "lab" ? "win1.lab" : "win1.expand");
    }

    if (ch.type === "video") {
      // Hot-swap ready: swap ch.src in src/data/site.js to "videos/showreel-loop.mp4" anytime.
      this.monViewport.innerHTML = `
        <div class="mon-video-wrap">
          <video class="mon-video" src="${resolveAsset(ch.src)}" poster="${resolveAsset(ch.poster)}" muted autoplay loop playsinline preload="metadata"></video>
          <span class="mon-badge">LIVE LOOP · MUTED</span>
        </div>
      `;
      const v = this.monViewport.querySelector("video");
      if (v && this.active) v.play().catch(() => {});
      return;
    }

    if (ch.type === "stills") {
      const renderStill = () => {
        const img = this.monViewport.querySelector(".mon-still-img");
        if (img) img.src = resolveAsset(ch.stills[this.activeStillIdx]);
        this.monViewport.querySelectorAll("[data-still-dot]").forEach((d, idx) => {
          d.classList.toggle("is-active", idx === this.activeStillIdx);
        });
      };

      this.monViewport.innerHTML = `
        <div class="mon-still-wrap">
          <img class="mon-still-img" src="${resolveAsset(ch.stills[0])}" alt="${isZh ? ch.titleZh : ch.titleEn}" />
          <div class="mon-still-dots" data-no-swipe>
            ${ch.stills
              .map(
                (_, idx) =>
                  `<button type="button" class="mon-still-dot${idx === 0 ? " is-active" : ""}" data-still-dot="${idx}" aria-label="Slide ${idx + 1}"></button>`
              )
              .join("")}
          </div>
        </div>
      `;

      this.monViewport.querySelectorAll("[data-still-dot]").forEach((dot) => {
        dot.addEventListener("click", () => {
          this.activeStillIdx = Number(dot.dataset.stillDot) || 0;
          this.audio?.playDetent(0.8);
          renderStill();
        });
      });

      this._stillTimer = setInterval(() => {
        if (!this.active || document.hidden) return;
        this.activeStillIdx = (this.activeStillIdx + 1) % ch.stills.length;
        renderStill();
      }, 3200);
      return;
    }

    // CH.03: Live embedded interactive FPGA StitchLab
    this.monViewport.innerHTML = `<div class="mon-lab-host" data-mon-lab-host></div>`;
    const host = this.monViewport.querySelector("[data-mon-lab-host]");
    this.lab = new StitchLab(host, {
      getLang: this.getLang,
      compact: true,
      onInteract: () => this.audio?.playDetent(0.45),
    });
    this.lab.setActive(this.active);
  }

  _bind() {
    this.rootEl.querySelector("[data-bench-reset]")?.addEventListener("click", () => this.resetLayout());
    this.peekBtn?.addEventListener("click", () => this.setPeek(!this.peek));

    this.rootEl.querySelectorAll("[data-mtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playTabSlide();
        this._setMobileTab(Number(btn.dataset.mtab) || 1);
      });
    });

    this.rootEl.querySelectorAll("[data-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playTabSlide();
        this.selectChannel(btn.dataset.ch);
      });
    });

    this.rootEl.querySelectorAll("[data-route-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio?.playTabSlide();
        this.selectChannel(btn.dataset.routeCh, { flash: true, fromRouter: true });
      });
      btn.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" || this._isMobile()) return;
        if (btn.dataset.routeCh !== this.activeChannel) {
          this.selectChannel(btn.dataset.routeCh, { flash: true });
        }
      });
    });

    this.monOpenBtn?.addEventListener("click", () => {
      const ch = BENCH_CHANNELS.find((c) => c.id === this.activeChannel) || BENCH_CHANNELS[0];
      this.audio?.playLatch();
      this.onOpenProject(ch.projectId);
    });

    this.rootEl.querySelector("[data-open-full-models]")?.addEventListener("click", () => {
      this.audio?.playLatch();
      this.onOpenModels();
    });

    // Bring window to front on focus + Desktop header drag
    [1, 2, 3].forEach((id) => {
      const win = this.winEls[id];
      const handle = win?.querySelector(`[data-win-drag="${id}"]`);
      if (!win || !handle) return;

      win.addEventListener("pointerdown", () => {
        if (!this._isMobile()) this._bringToFront(id);
      });

      let dragging = false;
      let startX = 0;
      let startY = 0;
      let baseX = 0;
      let baseY = 0;

      handle.addEventListener("pointerdown", (e) => {
        if (this._isMobile() || e.target.closest("button")) return;
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        baseX = this.offsets[id].x;
        baseY = this.offsets[id].y;
        this._bringToFront(id);
        handle.setPointerCapture(e.pointerId);
        win.classList.add("is-dragging");
      });

      handle.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const maxX = Math.max(120, window.innerWidth * 0.34);
        const maxY = Math.max(90, window.innerHeight * 0.24);
        this.offsets[id].x = Math.max(-maxX, Math.min(maxX, baseX + (e.clientX - startX)));
        this.offsets[id].y = Math.max(-maxY, Math.min(maxY, baseY + (e.clientY - startY)));
        this._applyOffset(id);
      });

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        win.classList.remove("is-dragging");
        this.audio?.playDetent(0.9);
      };
      handle.addEventListener("pointerup", endDrag);
      handle.addEventListener("pointercancel", endDrag);

      handle.addEventListener("dblclick", () => {
        if (this._isMobile()) return;
        this.offsets[id] = { x: 0, y: 0 };
        this._applyOffset(id);
        this.audio?.playLatch();
      });
    });
  }

  refreshLang() {
    const isZh = this.getLang() === "zh";
    this.rootEl.querySelectorAll("[data-b-i18n]").forEach((el) => {
      el.textContent = this._tr(el.dataset.bI18n);
    });
    if (this.peekLabelEl) {
      this.peekLabelEl.textContent = this._tr(this.peek ? "bench.restore" : "bench.clear");
    }
    BENCH_CHANNELS.forEach((c) => {
      const el = this.rootEl.querySelector(`[data-ch-label="${c.id}"]`);
      if (el) el.textContent = isZh ? c.labelZh : c.labelEn;
    });
    ROUTER_NODES.forEach((n, idx) => {
      const t = this.rootEl.querySelector(`[data-rn-title="${idx}"]`);
      const d = this.rootEl.querySelector(`[data-rn-desc="${idx}"]`);
      if (t) t.textContent = isZh ? n.titleZh : n.titleEn;
      if (d) d.textContent = isZh ? n.descZh : n.descEn;
    });

    const ch = BENCH_CHANNELS.find((c) => c.id === this.activeChannel) || BENCH_CHANNELS[0];
    if (this.monTitleEl) this.monTitleEl.textContent = isZh ? ch.titleZh : ch.titleEn;
    if (this.monTagEl) this.monTagEl.textContent = isZh ? ch.tagZh : ch.tagEn;
    if (this.monOpenBtn) {
      this.monOpenBtn.textContent = this._tr(ch.type === "lab" ? "win1.lab" : "win1.expand");
    }
    this.lab?.refreshLang();
  }

  setActive(on) {
    const next = Boolean(on);
    if (next === this.active) return;
    this.active = next;
    this.rootEl.classList.toggle("is-active", next);
    this.die?.setActive(next);
    this.lab?.setActive(next);
    const v = this.monViewport?.querySelector("video");
    if (v) {
      if (next) v.play().catch(() => {});
      else v.pause();
    }
    if (!next && this.peek) {
      this.peek = false;
      this.rootEl.classList.remove("is-peek");
      this.peekBtn?.classList.remove("is-on");
      if (this.peekLabelEl) this.peekLabelEl.textContent = this._tr("bench.clear");
      this.onPeekChange(false);
    }
  }

  dispose() {
    clearInterval(this._clockTimer);
    this._destroyChannelMedia();
    this.die?.dispose();
  }
}
