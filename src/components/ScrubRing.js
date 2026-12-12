import { STOPS } from "../data/site.js";

// Bottom mechanical focus ring (Scrub Bar) + optical mode & SFX hardware switches.
export class ScrubRing {
  constructor(rootEl, { onScrub, onScrubEnd, onJumpStop, onToggleViewMode, onToggleSfx, onDetent } = {}) {
    this.rootEl = rootEl;
    this.onScrub = onScrub || (() => {});
    this.onScrubEnd = onScrubEnd || (() => {});
    this.onJumpStop = onJumpStop || (() => {});
    this.onToggleViewMode = onToggleViewMode || (() => {});
    this.onToggleSfx = onToggleSfx || (() => {});
    this.onDetent = onDetent || (() => {});

    this.progress = 0;
    this.lastTickBucket = 0;
    this.dragging = false;

    this._render();
    this._bind();
  }

  _render() {
    const tickMarks = Array.from({ length: 49 }, (_, i) => {
      const major = i % 6 === 0;
      return `<i class="ring-tick${major ? " is-major" : ""}"></i>`;
    }).join("");

    const notches = STOPS.map(
      (s) =>
        `<button type="button" class="ring-notch" data-ring-stop="${s.id}" style="left:${(s.p * 100).toFixed(2)}%" title="STOP ${s.code}"><span>${s.code}</span></button>`
    ).join("");

    this.rootEl.innerHTML = `
      <div class="ring-inner" data-no-swipe>
        <div class="ring-readout">
          <span class="ring-yaw" data-ring-yaw>YAW 000°</span>
          <span class="ring-fr" data-ring-fr>FR 001/603</span>
        </div>

        <div class="ring-track" data-ring-track role="slider" aria-label="360 camera focus ring" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
          <div class="ring-ticks" aria-hidden="true">${tickMarks}</div>
          <div class="ring-fill" data-ring-fill></div>
          <div class="ring-needle" data-ring-needle></div>
          <div class="ring-notches">${notches}</div>
        </div>

        <div class="ring-mobile-stops" aria-label="Chapters">
          ${STOPS.map(
            (s) =>
              `<button type="button" class="ring-m-btn" data-ring-stop="${s.id}">${s.code}</button>`
          ).join("")}
        </div>

        <div class="ring-switches">
          <button type="button" class="hw-switch" data-view-mode-btn title="Cycle viewport optical mode: RAW / GRID / MONO">
            <span class="hw-led" aria-hidden="true"></span>
            <span data-view-mode-label>RAW</span>
          </button>
          <button type="button" class="hw-switch" data-sfx-btn aria-pressed="false" title="Toggle mechanical audio">
            <span class="hw-led" aria-hidden="true"></span>
            <span>SFX</span>
          </button>
        </div>
      </div>
    `;

    this.trackEl = this.rootEl.querySelector("[data-ring-track]");
    this.fillEl = this.rootEl.querySelector("[data-ring-fill]");
    this.needleEl = this.rootEl.querySelector("[data-ring-needle]");
    this.yawEl = this.rootEl.querySelector("[data-ring-yaw]");
    this.frEl = this.rootEl.querySelector("[data-ring-fr]");
    this.modeBtn = this.rootEl.querySelector("[data-view-mode-btn]");
    this.modeLabel = this.rootEl.querySelector("[data-view-mode-label]");
    this.sfxBtn = this.rootEl.querySelector("[data-sfx-btn]");
    this.stopBtns = Array.from(this.rootEl.querySelectorAll("[data-ring-stop]"));
  }

  _bind() {
    this.stopBtns.forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => e.stopPropagation());
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.onJumpStop(Number(btn.dataset.ringStop));
      });
    });

    const scrubFromClientX = (clientX) => {
      const rect = this.trackEl.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const bucket = Math.round(p * 48);
      if (bucket !== this.lastTickBucket) {
        this.lastTickBucket = bucket;
        this.onDetent(bucket % 6 === 0 ? 1.25 : 0.75);
      }
      this.onScrub(p);
    };

    this.trackEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest("[data-ring-stop]")) return;
      this.dragging = true;
      this.trackEl.setPointerCapture(e.pointerId);
      this.trackEl.classList.add("is-scrubbing");
      scrubFromClientX(e.clientX);
    });

    this.trackEl.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      scrubFromClientX(e.clientX);
    });

    const endScrub = () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.trackEl.classList.remove("is-scrubbing");
      this.onScrubEnd();
    };
    this.trackEl.addEventListener("pointerup", endScrub);
    this.trackEl.addEventListener("pointercancel", endScrub);

    this.modeBtn.addEventListener("click", () => this.onToggleViewMode());
    this.sfxBtn.addEventListener("click", () => this.onToggleSfx());
  }

  update(progress, frameIndex, totalFrames, activeStopId) {
    this.progress = progress;
    const pct = (progress * 100).toFixed(2);
    if (this.fillEl) this.fillEl.style.width = `${pct}%`;
    if (this.needleEl) this.needleEl.style.left = `${pct}%`;
    if (this.trackEl) this.trackEl.setAttribute("aria-valuenow", String(Math.round(progress * 100)));

    const yaw = String(Math.round(progress * 360) % 360).padStart(3, "0");
    if (this.yawEl) this.yawEl.textContent = `YAW ${yaw}°`;
    if (this.frEl) {
      const cur = String(frameIndex + 1).padStart(3, "0");
      this.frEl.textContent = `FR ${cur}/${totalFrames}`;
    }

    this.stopBtns.forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.ringStop) === activeStopId);
    });
  }

  setViewMode(mode) {
    if (this.modeLabel) this.modeLabel.textContent = mode.toUpperCase();
    if (this.modeBtn) this.modeBtn.classList.toggle("is-on", mode !== "raw");
  }

  setSfx(on) {
    if (this.sfxBtn) {
      this.sfxBtn.classList.toggle("is-on", Boolean(on));
      this.sfxBtn.setAttribute("aria-pressed", String(Boolean(on)));
    }
  }
}
