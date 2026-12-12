export class OpticalCursor {
  constructor() {
    this.isFine =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!this.isFine) return;

    this.mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    this.ringPos = { x: this.mouse.x, y: this.mouse.y };
    this.visible = false;
    this.disposed = false;
    this.currentMode = "idle";
    this.currentLabel = "";

    this._createDom();
    this._bindEvents();
    this._startLoop();
  }

  _createDom() {
    const el = document.createElement("div");
    el.className = "optical-cursor";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `
      <span class="cursor-dot"></span>
      <span class="cursor-ring"></span>
      <span class="cursor-label"></span>
    `;
    document.body.appendChild(el);
    this.root = el;
    this.dotEl = el.querySelector(".cursor-dot");
    this.ringEl = el.querySelector(".cursor-ring");
    this.labelEl = el.querySelector(".cursor-label");
  }

  _resolveTargetState(target) {
    if (!target || typeof target.closest !== "function") {
      return { mode: "idle", label: "" };
    }

    if (target.closest("[data-open-project], [data-open-pip], [data-mon-open]")) {
      return { mode: "labeled", label: "OPEN" };
    }

    if (target.closest("[data-copy]")) {
      return { mode: "labeled", label: "COPY" };
    }

    if (target.closest("[data-die-stage]")) {
      return { mode: "labeled", label: "SPIN 3D" };
    }

    if (target.closest("[data-ring-track]") && !target.closest("[data-ring-stop]")) {
      return { mode: "labeled", label: "SCRUB" };
    }

    const dragHeader = target.closest("[data-pip-drag-handle], [data-win-drag]");
    if (dragHeader && !target.closest("button")) {
      return { mode: "labeled", label: "DRAG" };
    }

    if (
      target.closest(
        ".btn-ti, .key-btn, .hw-switch, .chapter-btn, .pip-tab, .pip-proj-pill, .pip-resume-item, .brand, .ch-btn, .router-node, .work-row, .beat-row, .io-port, .ring-notch, .lab-mesh-btn"
      )
    ) {
      return { mode: "focus", label: "" };
    }

    return { mode: "idle", label: "" };
  }

  _applyState(mode, label) {
    if (mode === this.currentMode && label === this.currentLabel) return;
    this.currentMode = mode;
    this.currentLabel = label;

    this.root.classList.toggle("is-labeled", mode === "labeled");
    this.root.classList.toggle("is-focus", mode === "focus");
    if (this.labelEl) {
      this.labelEl.textContent = label;
    }
  }

  _bindEvents() {
    this._onPointerMove = (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      if (!this.visible) {
        this.visible = true;
        this.ringPos.x = e.clientX;
        this.ringPos.y = e.clientY;
        this.root.classList.add("is-visible");
      }
      const { mode, label } = this._resolveTargetState(e.target);
      this._applyState(mode, label);
    };

    this._onLeave = () => {
      this.visible = false;
      this.root.classList.remove("is-visible");
      this._applyState("idle", "");
    };

    this._onEnter = () => {
      this.visible = true;
      this.root.classList.add("is-visible");
    };

    document.addEventListener("pointermove", this._onPointerMove, { passive: true });
    document.addEventListener("pointerleave", this._onLeave);
    document.addEventListener("pointerenter", this._onEnter);
    window.addEventListener("blur", this._onLeave);
  }

  _startLoop() {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      this.ringPos.x += (this.mouse.x - this.ringPos.x) * 0.18;
      this.ringPos.y += (this.mouse.y - this.ringPos.y) * 0.18;

      if (this.dotEl) {
        this.dotEl.style.transform = `translate3d(${this.mouse.x.toFixed(1)}px, ${this.mouse.y.toFixed(1)}px, 0)`;
      }
      if (this.ringEl) {
        this.ringEl.style.transform = `translate3d(${this.ringPos.x.toFixed(1)}px, ${this.ringPos.y.toFixed(1)}px, 0)`;
      }
      if (this.labelEl) {
        this.labelEl.style.transform = `translate3d(${(this.ringPos.x + 18).toFixed(1)}px, ${(this.ringPos.y - 16).toFixed(1)}px, 0)`;
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose() {
    if (!this.isFine) return;
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    document.removeEventListener("pointermove", this._onPointerMove);
    document.removeEventListener("pointerleave", this._onLeave);
    document.removeEventListener("pointerenter", this._onEnter);
    window.removeEventListener("blur", this._onLeave);
    if (this.root) this.root.remove();
  }
}
