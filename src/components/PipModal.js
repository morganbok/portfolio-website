import {
  PROJECT_DOSSIERS,
  AI_STACK_GROUPS,
  CONTACT_INFO,
  RESUME_EXPERIENCE,
  RESUME_TECH_PROJECTS,
  RESUME_TOOLS,
  TRANSLATIONS,
} from "../data/resume.js";
import { MicroSlatsLayer } from "../scene/MicroSlatsLayer.js";

function resolveAsset(path) {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  const rawBase = import.meta.env?.BASE_URL ?? "./";
  const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
  return `${base}${path.replace(/^\/+/, "")}`;
}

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
    this.activeCatalogIdx = 0;
    this.activeVideoIdx = 0;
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
            <button type="button" class="pip-tab" data-pip-tab="project">案例审阅</button>
            <button type="button" class="pip-tab" data-pip-tab="models">能力工具</button>
            <button type="button" class="pip-tab" data-pip-tab="resume">完整简历</button>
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
    if (projectId && projectId !== this.activeProjectId) {
      this.activeProjectId = projectId;
      this.activeCatalogIdx = 0;
      this.activeVideoIdx = 0;
    }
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

  _renderCaseStills(p, isZh) {
    if (p.reservedSlot) {
      return `
        <div class="pip-media-slot case-hero-reserved">
          <div class="pip-media-placeholder">
            <canvas class="pip-slats-canvas" aria-hidden="true"></canvas>
            <span class="reticle reticle-tl"></span>
            <span class="reticle reticle-tr"></span>
            <span class="reticle reticle-bl"></span>
            <span class="reticle reticle-br"></span>
            <span class="pip-slot-badge">FPGA · 275 FPS REALTIME</span>
            <p class="pip-slot-title">${isZh ? p.reservedTitleZh : p.reservedTitleEn}</p>
            <p class="pip-slot-sub">${isZh ? p.reservedSubZh : p.reservedSubEn}</p>
          </div>
        </div>
      `;
    }

    if (!p.stills || !p.stills.length) return "";

    // Case 01: clean 2-up balanced square/natural stills gallery
    if (p.stills.length === 2) {
      return `
        <div class="case-stills-dual">
          ${p.stills
            .map(
              (item) => `
              <figure class="case-still-card">
                <div class="case-still-frame">
                  <img src="${resolveAsset(item.src)}" alt="${isZh ? item.captionZh : item.captionEn}" loading="lazy" />
                </div>
                <figcaption>${isZh ? item.captionZh : item.captionEn}</figcaption>
              </figure>
            `
            )
            .join("")}
        </div>
      `;
    }

    // Case 02 (DIVTOP 5 curated B2B posters): Interactive B2B Catalog Showcase (Stills First!)
    const safeIdx = Math.max(0, Math.min(p.stills.length - 1, this.activeCatalogIdx));
    const current = p.stills[safeIdx];
    return `
      <div class="case-catalog-wrap">
        <figure class="case-catalog-stage">
          <div class="case-catalog-main">
            <img src="${resolveAsset(current.src)}" alt="${isZh ? current.captionZh : current.captionEn}" data-catalog-main-img />
          </div>
          <figcaption data-catalog-main-caption>${isZh ? current.captionZh : current.captionEn}</figcaption>
        </figure>
        <div class="case-catalog-thumbs">
          ${p.stills
            .map(
              (item, idx) => `
              <button
                type="button"
                class="case-catalog-thumb ${idx === safeIdx ? "is-active" : ""}"
                data-select-catalog="${idx}"
                aria-label="Poster ${idx + 1}"
              >
                <img src="${resolveAsset(item.src)}" alt="" loading="lazy" />
                <span>0${idx + 1}</span>
              </button>
            `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  _renderVideoBlock(p, isZh) {
    if (!p.videos || !p.videos.length) return "";
    const safeIdx = Math.max(0, Math.min(p.videos.length - 1, this.activeVideoIdx));
    const activeVid = p.videos[safeIdx];

    const switcherHtml =
      p.videos.length > 1
        ? `
          <div class="case-video-tabs">
            ${p.videos
              .map(
                (v, idx) => `
                <button
                  type="button"
                  class="case-video-tab ${idx === safeIdx ? "is-active" : ""}"
                  data-select-video="${idx}"
                >
                  ${isZh ? v.labelZh : v.labelEn}
                </button>
              `
              )
              .join("")}
          </div>
        `
        : "";

    return `
      <section class="case-stage-block case-video-section">
        <div class="case-video-header">
          <div class="case-stage-label">${this._t("pip.stageVideo")}</div>
          ${switcherHtml}
        </div>
        <div class="case-video-frame">
          <video
            class="case-video-el"
            data-case-video
            src="${resolveAsset(activeVid.src)}"
            poster="${resolveAsset(activeVid.poster)}"
            muted
            autoplay
            loop
            playsinline
            preload="metadata"
          ></video>
        </div>
        <p class="case-video-caption" data-video-caption>${isZh ? activeVid.captionZh : activeVid.captionEn}</p>
      </section>
    `;
  }

  renderBody(slideDir = null, immediateSlider = false) {
    this._destroySlotSlats();
    this._syncStaticLabels();
    this._updateTabSlider(immediateSlider);
    if (this.bodyEl) {
      this.bodyEl.scrollTop = 0;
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
            <span>${isZh ? item.shortTitleZh : item.shortTitleEn}</span>
          </button>
        `
      ).join("");

      const challenges = isZh ? p.challengesZh : p.challengesEn;
      const approaches = isZh ? p.approachesZh : p.approachesEn;
      const results = isZh ? p.resultsZh : p.resultsEn;

      this.bodyEl.innerHTML = `
        <div class="pip-proj-switcher">${switcherHtml}</div>

        <article class="case-study">
          <header class="case-header">
            <div class="pip-proj-meta-row">
              <span class="pip-cat">${p.index} / ${isZh ? p.categoryZh : p.categoryEn}</span>
              <span class="pip-metric">${isZh ? p.metricZh : p.metricEn}</span>
            </div>
            <h3 class="case-title" id="pip-title">${isZh ? p.titleZh : p.titleEn}</h3>
          </header>

          <!-- Rule 1: Stills First -->
          ${this._renderCaseStills(p, isZh)}

          <!-- Five-Stage Editorial Flow: Background -> Challenges -> Execution -> [Video] -> Results -> Proof -->
          <section class="case-stage-block">
            <div class="case-stage-label">${this._t("pip.stageBg")}</div>
            <p class="case-prose">${isZh ? p.backgroundZh : p.backgroundEn}</p>
          </section>

          <section class="case-stage-block">
            <div class="case-stage-label">${this._t("pip.stageChallenge")}</div>
            <ul class="case-bullet-list">
              ${challenges.map((c) => `<li>${c}</li>`).join("")}
            </ul>
          </section>

          <section class="case-stage-block">
            <div class="case-stage-label">${this._t("pip.stageApproach")}</div>
            <div class="case-approaches">
              ${approaches
                .map(
                  (grp) => `
                  <div class="case-approach-group">
                    <h4>${grp.label}</h4>
                    <ul class="case-bullet-list">
                      ${grp.items.map((it) => `<li>${it}</li>`).join("")}
                    </ul>
                  </div>
                `
                )
                .join("")}
            </div>
          </section>

          <!-- Rule 2 & 3: Autoplay Muted Loop Video (Case 01 only) after Execution & before Results -->
          ${this._renderVideoBlock(p, isZh)}

          <section class="case-stage-block">
            <div class="case-stage-label">${this._t("pip.stageResult")}</div>
            <div class="case-metrics-grid">
              ${results
                .map(
                  (res) => `
                  <div class="case-metric-card">
                    <strong>${res.value}</strong>
                    <span>${res.label}</span>
                  </div>
                `
                )
                .join("")}
            </div>
          </section>

          <section class="case-proof-box">
            <div class="case-stage-label">${this._t("pip.stageProof")}</div>
            <p>${isZh ? p.proofZh : p.proofEn}</p>
          </section>

          <div class="pip-tags">
            ${p.stack.map((tag) => `<span class="pip-tag">${tag}</span>`).join("")}
          </div>
        </article>
      `;

      // Wire project pills
      this.bodyEl.querySelectorAll("[data-pip-select-project]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextId = btn.dataset.pipSelectProject;
          if (nextId === this.activeProjectId) return;
          this.activeProjectId = nextId;
          this.activeCatalogIdx = 0;
          this.activeVideoIdx = 0;
          this.renderBody();
        });
      });

      // Wire Case 02 catalog thumbnail switcher smoothly without re-rendering whole body
      this.bodyEl.querySelectorAll("[data-select-catalog]").forEach((thumbBtn) => {
        thumbBtn.addEventListener("click", () => {
          const idx = Number(thumbBtn.dataset.selectCatalog) || 0;
          this.activeCatalogIdx = idx;
          const item = p.stills[idx];
          const mainImg = this.bodyEl.querySelector("[data-catalog-main-img]");
          const mainCap = this.bodyEl.querySelector("[data-catalog-main-caption]");
          if (mainImg && item) mainImg.src = resolveAsset(item.src);
          if (mainCap && item) mainCap.textContent = isZh ? item.captionZh : item.captionEn;
          this.bodyEl.querySelectorAll("[data-select-catalog]").forEach((b) => {
            b.classList.toggle("is-active", Number(b.dataset.selectCatalog) === idx);
          });
        });
      });

      // Wire Case 01 muted video switcher (Lotus vs Dongchedi)
      const videoEl = this.bodyEl.querySelector("[data-case-video]");
      if (videoEl) {
        videoEl.play().catch(() => {});
        this.bodyEl.querySelectorAll("[data-select-video]").forEach((vBtn) => {
          vBtn.addEventListener("click", () => {
            const idx = Number(vBtn.dataset.selectVideo) || 0;
            this.activeVideoIdx = idx;
            const vItem = p.videos[idx];
            if (!vItem) return;
            videoEl.pause();
            videoEl.poster = resolveAsset(vItem.poster);
            videoEl.src = resolveAsset(vItem.src);
            videoEl.load();
            videoEl.play().catch(() => {});
            const vCap = this.bodyEl.querySelector("[data-video-caption]");
            if (vCap) vCap.textContent = isZh ? vItem.captionZh : vItem.captionEn;
            this.bodyEl.querySelectorAll("[data-select-video]").forEach((b) => {
              b.classList.toggle("is-active", Number(b.dataset.selectVideo) === idx);
            });
          });
        });
      }

      const slatsCanvas = this.bodyEl.querySelector(".pip-slats-canvas");
      if (slatsCanvas) {
        this.slotSlats = new MicroSlatsLayer(slatsCanvas, {
          cols: 24,
          rows: 13,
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

    // Complete Bilingual Resume Sheet
    this.bodyEl.innerHTML = `
      <div class="pip-resume-sheet" id="pip-title">
        <div class="pip-resume-head">
          <div>
            <h3>${isZh ? CONTACT_INFO.nameZh : CONTACT_INFO.nameEn}</h3>
            <p class="pip-resume-role">${this._t("pip.resumeRole")}</p>
          </div>
          <div class="pip-resume-edu">
            <div>${isZh ? CONTACT_INFO.educationResumeZh : CONTACT_INFO.educationResumeEn}</div>
            <div>${isZh ? CONTACT_INFO.locationZh : CONTACT_INFO.locationEn} · ${CONTACT_INFO.phone}</div>
          </div>
        </div>

        <p class="pip-resume-summary">${this._t("pip.resumeSummary")}</p>

        <div class="pip-resume-section-title">${this._t("pip.resumeExp")}</div>
        <div class="resume-exp-list">
          ${RESUME_EXPERIENCE.map(
            (exp) => `
              <div class="resume-exp-card ${exp.caseId ? "is-clickable" : ""}" ${exp.caseId ? `data-pip-jump-proj="${exp.caseId}"` : ""}>
                <div class="resume-exp-head">
                  <div>
                    <strong>${isZh ? exp.orgZh : exp.orgEn}</strong>
                    <span class="resume-exp-role"> · ${isZh ? exp.roleZh : exp.roleEn}</span>
                  </div>
                  <span class="resume-exp-period">${isZh ? exp.periodZh : exp.periodEn}${exp.caseId ? " ↗" : ""}</span>
                </div>
                <ul class="case-bullet-list">
                  ${(isZh ? exp.bulletsZh : exp.bulletsEn).map((b) => `<li>${b}</li>`).join("")}
                </ul>
              </div>
            `
          ).join("")}
        </div>

        <div class="pip-resume-section-title">${this._t("pip.resumeTech")}</div>
        <div class="pip-resume-list">
          ${RESUME_TECH_PROJECTS.map(
            (tp) => `
              <div class="pip-resume-item ${tp.caseId ? "is-clickable" : ""}" ${tp.caseId ? `data-pip-jump-proj="${tp.caseId}"` : ""}>
                <div class="pip-resume-item-head">
                  <strong>${isZh ? tp.titleZh : tp.titleEn}</strong>
                  <span>${tp.year}${tp.caseId ? " ↗" : ""}</span>
                </div>
                <p>${isZh ? tp.descZh : tp.descEn}</p>
              </div>
            `
          ).join("")}
        </div>

        <div class="pip-resume-section-title">${this._t("pip.resumeTools")}</div>
        <div class="pip-tags">
          ${RESUME_TOOLS.map((tool) => `<span class="pip-tag">${tool}</span>`).join("")}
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
        this.activeCatalogIdx = 0;
        this.activeVideoIdx = 0;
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
