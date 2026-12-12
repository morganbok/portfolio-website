import * as THREE from "three";

// Procedural 3D "MECH-DIE" — armored dark-titanium microelectronics silicon module.
// Hot-swap ready: pass { modelUrl: "./models/mech-die.glb" } later to replace the
// procedural assembly with a custom Blender .glb export via GLTFLoader + DRACOLoader.

function createWaferTexture() {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  // Silicon substrate gradient
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, "#141821");
  bg.addColorStop(0.5, "#1f2533");
  bg.addColorStop(1, "#12151d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Lithography blocks (4x4 functional cores)
  const pad = 32;
  const inner = size - pad * 2;
  const cells = 4;
  const gap = 10;
  const cell = (inner - gap * (cells - 1)) / cells;

  for (let r = 0; r < cells; r += 1) {
    for (let col = 0; col < cells; col += 1) {
      const x = pad + col * (cell + gap);
      const y = pad + r * (cell + gap);
      ctx.fillStyle = (r + col) % 2 === 0 ? "rgba(216, 224, 236, 0.10)" : "rgba(148, 160, 178, 0.06)";
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = "rgba(220, 225, 232, 0.34)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, cell, cell);

      // Micro trace grid inside each block
      ctx.strokeStyle = "rgba(220, 225, 232, 0.16)";
      ctx.lineWidth = 1;
      for (let k = 12; k < cell; k += 12) {
        ctx.beginPath();
        ctx.moveTo(x + k, y + 4);
        ctx.lineTo(x + k, y + cell - 4);
        ctx.stroke();
      }
      for (let k = 16; k < cell; k += 16) {
        ctx.beginPath();
        ctx.moveTo(x + 4, y + k);
        ctx.lineTo(x + cell - 4, y + k);
        ctx.stroke();
      }
    }
  }

  // Central FPGA stitching bus highlight
  ctx.strokeStyle = "rgba(182, 132, 255, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(size * 0.36, size * 0.36, size * 0.28, size * 0.28);

  // Corner alignment fiducials
  ctx.fillStyle = "#e0a458";
  [
    [20, 20],
    [size - 28, 20],
    [20, size - 28],
    [size - 28, size - 28],
  ].forEach(([fx, fy]) => ctx.fillRect(fx, fy, 8, 8));

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildProceduralMechDie() {
  const root = new THREE.Group();

  const titaniumDark = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    metalness: 0.86,
    roughness: 0.34,
  });
  const titaniumBright = new THREE.MeshStandardMaterial({
    color: 0xaab3c2,
    metalness: 0.92,
    roughness: 0.22,
  });
  const goldBond = new THREE.MeshStandardMaterial({
    color: 0xd9a65d,
    metalness: 0.95,
    roughness: 0.18,
  });
  const violetGlow = new THREE.MeshStandardMaterial({
    color: 0xb784ff,
    emissive: 0x8b46ff,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.2,
  });
  const wireEdgeMat = new THREE.LineBasicMaterial({
    color: 0xdce1e8,
    transparent: true,
    opacity: 0.22,
  });

  // 1. Chamfered main substrate carrier plate (octagonal silhouette)
  const plateShape = new THREE.Shape();
  const s = 1.05;
  const ch = 0.24;
  plateShape.moveTo(-s + ch, -s);
  plateShape.lineTo(s - ch, -s);
  plateShape.lineTo(s, -s + ch);
  plateShape.lineTo(s, s - ch);
  plateShape.lineTo(s - ch, s);
  plateShape.lineTo(-s + ch, s);
  plateShape.lineTo(-s, s - ch);
  plateShape.lineTo(-s, -s + ch);
  plateShape.closePath();

  const baseGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  baseGeo.rotateX(Math.PI / 2);
  baseGeo.translate(0, 0.09, 0);
  const baseMesh = new THREE.Mesh(baseGeo, titaniumDark);
  root.add(baseMesh);
  root.add(new THREE.LineSegments(new THREE.EdgesGeometry(baseGeo, 24), wireEdgeMat));

  // 2. Four corner armored mech clamps + micro hex bolts
  const clampGeo = new THREE.BoxGeometry(0.42, 0.16, 0.42);
  const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.08, 6);
  const corners = [
    [-0.78, -0.78],
    [0.78, -0.78],
    [0.78, 0.78],
    [-0.78, 0.78],
  ];
  corners.forEach(([cx, cz]) => {
    const clamp = new THREE.Mesh(clampGeo, titaniumDark);
    clamp.position.set(cx, 0.16, cz);
    root.add(clamp);
    const clampWire = new THREE.LineSegments(new THREE.EdgesGeometry(clampGeo), wireEdgeMat);
    clampWire.position.copy(clamp.position);
    root.add(clampWire);

    const bolt = new THREE.Mesh(boltGeo, titaniumBright);
    bolt.position.set(cx, 0.25, cz);
    root.add(bolt);
  });

  // 3. Side heatsink fins (4 sides)
  const finGeo = new THREE.BoxGeometry(0.055, 0.12, 0.18);
  for (let i = -3; i <= 3; i += 1) {
    const offset = i * 0.16;
    const finN = new THREE.Mesh(finGeo, titaniumBright);
    finN.position.set(offset, 0.06, -1.12);
    root.add(finN);

    const finS = new THREE.Mesh(finGeo, titaniumBright);
    finS.position.set(offset, 0.06, 1.12);
    root.add(finS);

    const finE = new THREE.Mesh(finGeo, titaniumBright);
    finE.rotation.y = Math.PI / 2;
    finE.position.set(1.12, 0.06, offset);
    root.add(finE);

    const finW = new THREE.Mesh(finGeo, titaniumBright);
    finW.rotation.y = Math.PI / 2;
    finW.position.set(-1.12, 0.06, offset);
    root.add(finW);
  }

  // 4. Recessed crystal bezel + etched silicon wafer die
  const bezelGeo = new THREE.BoxGeometry(1.18, 0.09, 1.18);
  const bezel = new THREE.Mesh(bezelGeo, titaniumBright);
  bezel.position.set(0, 0.12, 0);
  root.add(bezel);

  const dieTex = createWaferTexture();
  const dieMat = new THREE.MeshStandardMaterial({
    map: dieTex,
    metalness: 0.78,
    roughness: 0.2,
  });
  const dieGeo = new THREE.BoxGeometry(0.96, 0.08, 0.96);
  const dieMesh = new THREE.Mesh(dieGeo, dieMat);
  dieMesh.position.set(0, 0.155, 0);
  root.add(dieMesh);

  // 5. Micro wire-bonding leads (gold filaments around the die perimeter)
  const pinGeo = new THREE.BoxGeometry(0.02, 0.015, 0.16);
  for (let i = -3; i <= 3; i += 1) {
    const d = i * 0.11;
    const p1 = new THREE.Mesh(pinGeo, goldBond);
    p1.position.set(d, 0.18, -0.54);
    p1.rotation.x = 0.24;
    root.add(p1);

    const p2 = new THREE.Mesh(pinGeo, goldBond);
    p2.position.set(d, 0.18, 0.54);
    p2.rotation.x = -0.24;
    root.add(p2);

    const p3 = new THREE.Mesh(pinGeo, goldBond);
    p3.rotation.y = Math.PI / 2;
    p3.position.set(0.54, 0.18, d);
    p3.rotation.z = 0.24;
    root.add(p3);

    const p4 = new THREE.Mesh(pinGeo, goldBond);
    p4.rotation.y = Math.PI / 2;
    p4.position.set(-0.54, 0.18, d);
    p4.rotation.z = -0.24;
    root.add(p4);
  }

  // 6. Subtle hairline violet energy traces echoing the background mech
  const traceGeo = new THREE.BoxGeometry(0.76, 0.025, 0.03);
  [
    [0, 0.145, -0.84, 0],
    [0, 0.145, 0.84, 0],
    [0.84, 0.145, 0, Math.PI / 2],
    [-0.84, 0.145, 0, Math.PI / 2],
  ].forEach(([x, y, z, ry]) => {
    const tr = new THREE.Mesh(traceGeo, violetGlow);
    tr.position.set(x, y, z);
    tr.rotation.y = ry;
    root.add(tr);
  });

  // 7. Bottom BGA solder ball grid (visible when tilted upside down!)
  const ballGeo = new THREE.SphereGeometry(0.042, 8, 8);
  for (let gx = -3; gx <= 3; gx += 1) {
    for (let gz = -3; gz <= 3; gz += 1) {
      if (Math.abs(gx) === 3 && Math.abs(gz) === 3) continue;
      const b = new THREE.Mesh(ballGeo, titaniumBright);
      b.position.set(gx * 0.24, -0.14, gz * 0.24);
      root.add(b);
    }
  }

  root.rotation.set(0.58, 0.65, 0.08);
  return { root, dieTex };
}

export class MechDieWidget {
  constructor(container, { modelUrl = null, onSpin = null } = {}) {
    this.container = container;
    this.modelUrl = modelUrl;
    this.onSpin = onSpin;

    this.active = false;
    this.disposed = false;
    this.dragging = false;
    this.velX = 0;
    this.velY = 0;
    this.rotX = 0.56;
    this.rotY = 0.62;
    this._raf = null;

    this._initScene();
    this._bind();
    this._resize();
    if (this.modelUrl) {
      this._loadExternalGlb(this.modelUrl);
    }
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1.5, 0.1, 30);
    this.camera.position.set(0, 0.12, 4.65);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.domElement.className = "die-canvas";
    this.container.appendChild(this.renderer.domElement);

    // Cold titanium studio lighting + faint violet rim light
    const amb = new THREE.AmbientLight(0xdce4f0, 0.98);
    this.scene.add(amb);

    const key = new THREE.DirectionalLight(0xf6f9ff, 2.9);
    key.position.set(3.2, 4.4, 3.6);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x7c8ca6, 1.2);
    fill.position.set(-3.8, -1.5, 2.4);
    this.scene.add(fill);

    const rim = new THREE.PointLight(0x9b5cff, 3.2, 10);
    rim.position.set(-2.2, 2.2, -2.5);
    this.scene.add(rim);

    const warmRim = new THREE.PointLight(0xe0a458, 1.4, 8);
    warmRim.position.set(2.4, -1.6, -1.8);
    this.scene.add(warmRim);

    const built = buildProceduralMechDie();
    this.modelGroup = built.root;
    this._dieTex = built.dieTex;
    this.scene.add(this.modelGroup);
  }

  async _loadExternalGlb(url) {
    try {
      const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
        import("three/examples/jsm/loaders/GLTFLoader.js"),
        import("three/examples/jsm/loaders/DRACOLoader.js"),
      ]);
      const rawBase = import.meta.env?.BASE_URL ?? "./";
      const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
      const draco = new DRACOLoader();
      draco.setDecoderPath(`${base}draco/`);
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);

      const gltf = await loader.loadAsync(url);
      if (this.disposed) {
        draco.dispose();
        return;
      }
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxAxis = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.15 / maxAxis;
      gltf.scene.scale.setScalar(scale);
      gltf.scene.position.sub(center.multiplyScalar(scale));

      this.scene.remove(this.modelGroup);
      this.modelGroup = new THREE.Group();
      this.modelGroup.add(gltf.scene);
      this.modelGroup.rotation.set(this.rotX, this.rotY, 0);
      this.scene.add(this.modelGroup);
      draco.dispose();
    } catch {
      // Keep procedural titanium silicon die gracefully if custom .glb is not present
    }
  }

  _bind() {
    let lastX = 0;
    let lastY = 0;

    const el = this.renderer.domElement;
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      this.dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      this.velX = 0;
      this.velY = 0;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-grabbing");
    });

    el.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      this.rotY += dx * 0.011;
      this.rotX = Math.max(-1.35, Math.min(1.35, this.rotX + dy * 0.011));
      this.velY = dx * 0.008;
      this.velX = dy * 0.008;
      if (Math.abs(dx) + Math.abs(dy) > 7) this.onSpin?.();
    });

    const end = () => {
      if (!this.dragging) return;
      this.dragging = false;
      el.classList.remove("is-grabbing");
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this.container);
  }

  _resize() {
    const r = this.container.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  setActive(on) {
    this.active = Boolean(on);
    if (this.active && !this.disposed) {
      this._resize();
      if (!this._raf) {
        let last = performance.now();
        const tick = (now) => {
          if (!this.active || this.disposed) {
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
          if (!this.dragging) {
            this.rotY += dt * 0.34 + this.velY;
            this.rotX = Math.max(-1.35, Math.min(1.35, this.rotX + this.velX));
            this.velX *= Math.pow(0.06, dt);
            this.velY *= Math.pow(0.06, dt);
          }
          if (this.modelGroup) {
            this.modelGroup.rotation.x = this.rotX;
            this.modelGroup.rotation.y = this.rotY;
            this.modelGroup.position.y = 0.08 + Math.sin(now * 0.0016) * 0.04;
          }
          this.renderer.render(this.scene, this.camera);
        };
        this._raf = requestAnimationFrame(tick);
      }
    }
  }

  dispose() {
    this.disposed = true;
    this.active = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._ro?.disconnect();
    this._dieTex?.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement?.remove();
  }
}
