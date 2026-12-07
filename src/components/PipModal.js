import { PROJECT_DOSSIERS, AI_STACK_GROUPS, CONTACT_INFO, TRANSLATIONS } from "../data/resume.js";
import { MicroSlatsLayer } from "../scene/MicroSlatsLayer.js";

export class PipModal {
  constructor({ rootEl, getStageState, getLang, onOpenChange, onCopy, onTabSlide }) {
    this.rootEl = rootEl;
    this.getStageState = getStageState;
    this.getLang = getLang;
    this.onOpenChange = onOpenChange || (() => {});
    this.onCopy = onCopy || (() => {});
    this.onTabSlide = onTabSlide || (() => {});

    this.isOpen = false;
    this.isCompact = false;
    this.activeTab = "project";
    this.prevTabIdx = 0;
    this.tabOrder = ["project", "models", "resume"];
    this.activeProjectId = PROJECT_DOSSIERS[0].id;
    this.dragOffset = { x: 0, y: 0 };
    this.slotSlats = null;

    this._renderShell();
    this._bindEvents();
  }

  _t(key) {
    const lang = this.getLang();
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.zh[key] || key;
  }

  _renderShell() {
    this.rootEl.innerHTML = `
      <div class="pip-backdrop" data-pip-backdrop></div>
      <div class="pip-card" role="dialog" aria-modal="true" aria-labelledby="pip-title">
        <div class="pip-header" data-pip-drag-handle title="拖拽移动 / 双击归位">
          <div class="pip-feed-wrap">
            <canvas class="pip-mini-feed" width="96" height="54"></canvas>
            <div class="pip-feed-meta">
              <span class="pip-eyebrow" id="pip-eyebrow">DIRECTOR PIP MONITOR</span>
              <span class="pip-timecode" data-pip-timecode>TC 00:00.0 · FR 001/241</span>
            </div>
          </div>

          <div class="pip-tabs" role="tablist">
            <span class="pip-tab-slider" data-pip-tab-slider aria-hidden="true"></span>
            <button type="button" class="pip-tab" data-pip-tab="project">项目详情</button>
            <button type="button" class="pip-tab" data-pip-tab="models">模型清单</button>
            <button type="button" class="pip-tab" data-pip-tab="resume">简历速览</button>
          </div>

          <div class="pip-win-actions">
            <button type="button" class="btn-glass btn-glass--icon" data-pip-toggle-size title="切换迷你画中画">
              <span data-pip-size-label>缩略窗</span>
            </button>
            <button type="button" class="btn-glass btn-glass--icon" data-pip-close aria-label="Close">✕</button>
          </div>
        </div>

        <div class="pip-body" data-pip-body></div>
      </div>
    `;

    this.cardEl = this.rootEl.querySelector(".pip-card");
    this.backdropEl = this.rootEl.querySelector("[data-pip-backdrop]");
    this.headerEl = this.rootEl.querySelector("[data-pip-drag-handle]");
    this.miniCanvas = this.rootEl.querySelector(".pip-mini-feed");
    this.timecodeEl = this.rootEl.querySelector("[data-pip-timecode]");
    this.bodyEl = this.rootEl.querySelector("[data-pip-body]");
    this.sizeLabelEl = this.rootEl.querySelector("[data-pip-size-label]");
    this.tabSliderEl = this.rootEl.querySelector("[data-pip-tab-slider]");
  }

  _bindEvents() {
    this.backdropEl.addEventListener("click", () => this.close());
    this.rootEl.querySelector("[data-pip-close]").addEventListener("click", () => this.close());

    this.rootEl.querySelector("[data-pip-toggle-size]").addEventListener("click", () => {
      this.isCompact = !this.isCompact;
      this.dragOffset = { x: 0, y: 0 };
      this._applyCardPosition();
      this.cardEl.classList.toggle("is-compact", this.isCompact);
      this._syncStaticLabels();
    });

    this.rootEl.querySelectorAll("[data-pip-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextTab = btn.dataset.pipTab;
        if (nextTab === this.activeTab) return;
        const oldIdx = this.tabOrder.indexOf(this.activeTab);
        const newIdx = this.tabOrder.indexOf(nextTab);
        this.prevTabIdx = oldIdx;
        this.activeTab = nextTab;
        this.onTabSlide();
        this.renderBody(newIdx > oldIdx ? "right" : "left");
      });
    });

    this._onResize = () => {
      if (this.isOpen) this._updateTabSlider(true);
    };
    window.addEventListener("resize", this._onResize);

    this.headerEl.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      this.dragOffset = { x: 0, y: 0 };
      this._applyCardPosition();
    });

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let baseY = 0;

    this.headerEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      baseX = this.dragOffset.x;
      baseY = this.dragOffset.y;
      this.headerEl.setPointerCapture(e.pointerId);
      this.cardEl.classList.add("is-dragging");
    });

    this.headerEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const rect = this.cardEl.getBoundingClientRect();
      const maxX = Math.max(80, window.innerWidth * 0.42);
      const maxY = Math.max(80, window.innerHeight * 0.38 - rect.height * 0.15);
      this.dragOffset.x = Math.max(-maxX, Math.min(maxX, baseX + (e.clientX - startX)));
      this.dragOffset.y = Math.max(-maxY, Math.min(maxY, baseY + (e.clientY - startY)));
      this._applyCardPosition();
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      this.cardEl.classList.remove("is-dragging");
    };
    this.headerEl.addEventListener("pointerup", endDrag);
    this.headerEl.addEventListener("pointercancel", endDrag);

    this._onKeyDown = (e) => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    };
    window.addEventListener("keydown", this._onKeyDown);
  }

  _applyCardPosition() {
    this.cardEl.style.setProperty("--drag-x", `${this.dragOffset.x.toFixed(1)}px`);
    this.cardEl.style.setProperty("--drag-y", `${this.dragOffset.y.toFixed(1)}px`);
  }

  _updateMiniFeed() {
    const state = this.getStageState();
    if (!state) return;
    const secStr = state.timeSec.toFixed(1).padStart(4, "0");
    const frStr = String(state.frameIndex + 1).padStart(3, "0");
    this.timecodeEl.textContent = `TC 00:${secStr} · FR ${frStr}/${state.totalFrames}`;

    if (state.image && state.image.naturalWidth > 0) {
      const ctx = this.miniCanvas.getContext("2d");
      ctx.drawImage(state.image, 0, 0, this.miniCanvas.width, this.miniCanvas.height);
    }
  }

  _syncStaticLabels() {
    const eyebrow = this.rootEl.querySelector("#pip-eyebrow");
    if (eyebrow) eyebrow.textContent = this._t("pip.monitorTag");
    const tabMap = {
      project: this._t("pip.tabProject"),
      models: this._t("pip.tabModels"),
      resume: this._t("pip.tabResume"),
    };
    this.rootEl.querySelectorAll("[data-pip-tab]").forEach((btn) => {
      const key = btn.dataset.pipTab;
      btn.textContent = tabMap[key];
      btn.classList.toggle("is-active", key === this.activeTab);
    });
    if (this.sizeLabelEl) {
      this.sizeLabelEl.textContent = this._t("pip.compactExpand");
    }
    const closeBtn = this.rootEl.querySelector("[data-pip-close]");
    if (closeBtn) closeBtn.setAttribute("aria-label", this._t("pip.close"));
  }

  _updateTabSlider(immediate = false) {
    if (!this.tabSliderEl) return;
    const activeBtn = this.rootEl.querySelector(`[data-pip-tab="${this.activeTab}"]`);
    if (!activeBtn || activeBtn.offsetWidth <= 0) return;

    if (immediate) {
      this.tabSliderEl.classList.add("no-transition");
    }
    this.tabSliderEl.style.width = `${activeBtn.offsetWidth}px`;
    this.tabSliderEl.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
    if (immediate) {
      void this.tabSliderEl.offsetWidth;
      this.tabSliderEl.classList.remove("no-transition");
    }
  }

  open(tab = "project", projectId = null) {
    this.activeTab = tab;
    this.prevTabIdx = this.tabOrder.indexOf(tab);
    if (projectId) this.activeProjectId = projectId;
    this.isCompact = false;
    this.dragOffset = { x: 0, y: 0 };
    this._applyCardPosition();
    this.cardEl.classList.remove("is-compact");

    this._updateMiniFeed();
    this.renderBody(null, true);

    this.isOpen = true;
    this.rootEl.classList.add("is-open");
    this.rootEl.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => this._updateTabSlider(true));
    this.onOpenChange(true);
  }

  _destroySlotSlats() {
    if (this.slotSlats) {
      this.slotSlats.dispose();
      this.slotSlats = null;
    }
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._destroySlotSlats();
    this.rootEl.classList.remove("is-open");
    this.rootEl.setAttribute("aria-hidden", "true");
    this.onOpenChange(false);
  }

  refresh() {
    if (!this.isOpen) return;
    this._updateMiniFeed();
    this.renderBody();
  }

  renderBody(slideDir = null, immediateSlider = false) {
    this._destroySlotSlats();
    this._syncStaticLabels();
    this._updateTabSlider(immediateSlider);
    if (this.bodyEl) {
      this.bodyEl.classList.remove("is-slide-right", "is-slide-left");
      if (slideDir === "right" || slideDir === "left") {
        void this.bodyEl.offsetWidth;
        this.bodyEl.classList.add(slideDir === "right" ? "is-slide-right" : "is-slide-left");
      }
    }
    const lang = this.getLang();
    const isZh = lang === "zh";

    if (this.activeTab === "project") {
      const p =
        PROJECT_DOSSIERS.find((item) => item.id === this.activeProjectId) || PROJECT_DOSSIERS[0];

      const switcherHtml = PROJECT_DOSSIERS.map(
        (item) => `
          <button
            type="button"
            class="pip-proj-pill ${item.id === p.id ? "is-active" : ""}"
            data-pip-select-project="${item.id}"
          >
            <span>${item.index}</span>
            <span>${isZh ? item.titleZh : item.titleEn}</span>
          </button>
        `
      ).join("");

      const mediaHtml = p.media
        ? `<img src="${p.media}" alt="${isZh ? p.titleZh : p.titleEn}" class="pip-media-real" />`
        : `
          <div class="pip-media-placeholder">
            <canvas class="pip-slats-canvas" aria-hidden="true"></canvas>
            <span class="reticle reticle-tl"></span>
            <span class="reticle reticle-tr"></span>
            <span class="reticle reticle-bl"></span>
            <span class="reticle reticle-br"></span>
            <span class="pip-slot-badge">16:9 · UHD READY</span>
            <p class="pip-slot-title">${this._t("pip.mediaSlotTitle")}</p>
            <p class="pip-slot-sub">${this._t("pip.mediaSlotSub")}</p>
          </div>
        `;

      this.bodyEl.innerHTML = `
        <div class="pip-proj-switcher">${switcherHtml}</div>
        <div class="pip-project-grid">
          <div class="pip-media-slot">${mediaHtml}</div>
          <div class="pip-project-info">
            <div class="pip-proj-meta-row">
              <span class="pip-cat">${p.index} / ${isZh ? p.categoryZh : p.categoryEn}</span>
              <span class="pip-metric">${isZh ? p.metricZh : p.metricEn}</span>
            </div>
            <h3 class="pip-proj-title" id="pip-title">${isZh ? p.titleZh : p.titleEn}</h3>
            <div class="pip-detail-block">
              <div class="pip-detail-label">${this._t("pip.challenge")}</div>
              <p>${isZh ? p.challengeZh : p.challengeEn}</p>
            </div>
            <div class="pip-detail-block">
              <div class="pip-detail-label">${this._t("pip.approach")}</div>
              <p>${isZh ? p.approachZh : p.approachEn}</p>
            </div>
            <div class="pip-detail-block">
              <div class="pip-detail-label">${this._t("pip.stack")}</div>
              <div class="pip-tags">
                ${p.stack.map((tag) => `<span class="pip-tag">${tag}</span>`).join("")}
              </div>
            </div>
          </div>
        </div>
      `;

      this.bodyEl.querySelectorAll("[data-pip-select-project]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeProjectId = btn.dataset.pipSelectProject;
          this.renderBody();
        });
      });

      const slatsCanvas = this.bodyEl.querySelector(".pip-slats-canvas");
      if (slatsCanvas) {
        this.slotSlats = new MicroSlatsLayer(slatsCanvas, {
          cols: 22,
          rows: 12,
          speed: 0.85,
          opacity: 0.72,
          active: true,
        });
      }
      return;
    }

    if (this.activeTab === "models") {
      this.bodyEl.innerHTML = `
        <div class="pip-models-grid" id="pip-title">
          ${AI_STACK_GROUPS.map(
            (g) => `
              <article class="pip-model-card">
                <div class="pip-model-head">
                  <span class="pip-cat">${g.index}</span>
                  <span class="pip-metric">${isZh ? g.tagZh : g.tagEn}</span>
                </div>
                <h4>${isZh ? g.titleZh : g.titleEn}</h4>
                <p>${isZh ? g.descZh : g.descEn}</p>
                <div class="pip-tags">
                  ${g.items.map((item) => `<span class="pip-tag">${item}</span>`).join("")}
                </div>
              </article>
            `
          ).join("")}
        </div>
      `;
      return;
    }

    // Compact 1-Page Executive Resume
    this.bodyEl.innerHTML = `
      <div class="pip-resume-sheet" id="pip-title">
        <div class="pip-resume-head">
          <div>
            <h3>${CONTACT_INFO.name}</h3>
            <p class="pip-resume-role">${this._t("pip.resumeRole")}</p>
          </div>
          <div class="pip-resume-edu">
            <div>${isZh ? CONTACT_INFO.educationZh : CONTACT_INFO.educationEn}</div>
            <div>${isZh ? CONTACT_INFO.locationZh : CONTACT_INFO.locationEn}</div>
          </div>
        </div>

        <p class="pip-resume-summary">${this._t("pip.resumeSummary")}</p>

        <div class="pip-resume-section-title">${this._t("pip.resumeProjects")}</div>
        <div class="pip-resume-list">
          ${PROJECT_DOSSIERS.map(
            (p) => `
              <div class="pip-resume-item" data-pip-jump-proj="${p.id}">
                <div class="pip-resume-item-head">
                  <strong>${p.index} · ${isZh ? p.titleZh : p.titleEn}</strong>
                  <span>${isZh ? p.metricZh : p.metricEn}</span>
                </div>
                <p>${isZh ? p.approachZh : p.approachEn}</p>
              </div>
            `
          ).join("")}
        </div>

        <div class="pip-resume-footer">
          <span>${this._t("pip.resumeContact")}: ${CONTACT_INFO.email} · WeChat ${CONTACT_INFO.wechat}</span>
          <div class="pip-resume-actions">
            <button type="button" class="btn-glass btn-glass--sm" data-pip-copy="email">${this._t("contact.copyEmail")}</button>
            <button type="button" class="btn-glass btn-glass--sm" data-pip-copy="wechat">${this._t("contact.copyWechat")}</button>
          </div>
        </div>
      </div>
    `;

    this.bodyEl.querySelectorAll("[data-pip-jump-proj]").forEach((row) => {
      row.addEventListener("click", () => {
        this.activeProjectId = row.dataset.pipJumpProj;
        this.activeTab = "project";
        this.renderBody("left");
      });
    });

    this.bodyEl.querySelectorAll("[data-pip-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.onCopy(btn.dataset.pipCopy);
      });
    });
  }

  dispose() {
    this._destroySlotSlats();
    window.removeEventListener("keydown", this._onKeyDown);
    if (this._onResize) window.removeEventListener("resize", this._onResize);
  }
}
