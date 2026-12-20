/* ==========================================================================
   SILOGENIX — Living Silicon Universe (Topic-Matched 3D WebGL Engine)
   Applies across all 23 pages with distinct per-topic silicon palettes,
   chip layouts, waveform activity, PCB routing traces, and energy arcs.
   Gracefully falls back to CSS/SVG .wafer-bg when WebGL or reduced-motion.
   ========================================================================== */
(function initSilogenix3DBg() {
  "use strict";

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Three.js curves expect a finite position in the range [0, 1].
  function curvePhase(value) {
    if (!Number.isFinite(value)) return 0;
    const phase = value % 1;
    return phase < 0 ? phase + 1 : phase;
  }
  function frameDelta(now, last) {
    return last === null ? 0 : Math.max(0, Math.min((now - last) / 1000, 0.05));
  }
  const isLight = () => document.documentElement.getAttribute("data-theme") === "light";
  if (reduced || window.__SGX_3D_INIT) return;
  window.__SGX_3D_INIT = true;

  function hasWebGL() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (_) {
      return false;
    }
  }
  if (!hasWebGL()) return;

  const pageFile = (window.location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
  const isMobile = window.innerWidth <= 900 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  // Per-page topic themes matching Silogenix CSS/SVG identities
  const THEMES = {
    "index":           { p: "#00D9FF", s: "#287BFF", a: "#F5B942", chips: isMobile ? 4 : 7, traces: isMobile ? 28 : 48, arcs: isMobile ? 2 : 4, particles: isMobile ? 90 : 220, waveAmp: 1.35, opacity: 0.96, speed: 1.0,  heroOffset: true },
    "logic-play":      { p: "#27C995", s: "#00D9FF", a: "#4ADE80", chips: 3, traces: 30, arcs: 1, particles: 85,  waveAmp: 1.05, opacity: 0.42, speed: 0.85 },
    "verilog-play":    { p: "#00D9FF", s: "#22D3EE", a: "#4ADE80", chips: 3, traces: 34, arcs: 1, particles: 95,  waveAmp: 1.10, opacity: 0.44, speed: 0.85 },
    "basic-ips":       { p: "#38BDF8", s: "#22D3EE", a: "#A78BFA", chips: 3, traces: 32, arcs: 1, particles: 90,  waveAmp: 0.95, opacity: 0.42, speed: 0.80 },
    "protocols":       { p: "#38BDF8", s: "#A78BFA", a: "#4ADE80", chips: 4, traces: 40, arcs: 1, particles: 100, waveAmp: 1.00, opacity: 0.46, speed: 0.95 },
    "block-diagram":   { p: "#38BDF8", s: "#287BFF", a: "#F5B942", chips: 4, traces: 38, arcs: 1, particles: 95,  waveAmp: 0.85, opacity: 0.44, speed: 0.80 },
    "lint":            { p: "#F59E0B", s: "#F87171", a: "#FACC15", chips: 2, traces: 24, arcs: 2, particles: 80,  waveAmp: 0.90, opacity: 0.42, speed: 0.78 },
    "cdc":             { p: "#38BDF8", s: "#4ADE80", a: "#A78BFA", chips: 3, traces: 30, arcs: 2, particles: 95,  waveAmp: 1.25, opacity: 0.46, speed: 0.90 },
    "synthesis":       { p: "#4ADE80", s: "#00D9FF", a: "#A78BFA", chips: 4, traces: 36, arcs: 1, particles: 95,  waveAmp: 0.95, opacity: 0.44, speed: 0.82 },
    "timing":          { p: "#F5B942", s: "#38BDF8", a: "#4ADE80", chips: 2, traces: 26, arcs: 1, particles: 85,  waveAmp: 1.32, opacity: 0.46, speed: 0.96 },
    "power":           { p: "#A78BFA", s: "#27C995", a: "#38BDF8", chips: 3, traces: 26, arcs: 1, particles: 80,  waveAmp: 0.85, opacity: 0.44, speed: 0.65 },
    "verification":    { p: "#00FFC6", s: "#A78BFA", a: "#38BDF8", chips: 2, traces: 24, arcs: 1, particles: 95,  waveAmp: 1.35, opacity: 0.46, speed: 0.88 },
    "vcd-viewer":      { p: "#22D3EE", s: "#4ADE80", a: "#F5B942", chips: 2, traces: 22, arcs: 1, particles: 85,  waveAmp: 1.45, opacity: 0.44, speed: 0.92 },
    "report-analyzer": { p: "#F87171", s: "#F5B942", a: "#38BDF8", chips: 2, traces: 24, arcs: 2, particles: 80,  waveAmp: 1.00, opacity: 0.42, speed: 0.78 },
    "debug-arena":     { p: "#F87171", s: "#F59E0B", a: "#22D3EE", chips: 2, traces: 26, arcs: 3, particles: 95,  waveAmp: 1.25, opacity: 0.46, speed: 0.84 },
    "asic-flow":       { p: "#4ADE80", s: "#287BFF", a: "#F5B942", chips: 4, traces: 40, arcs: 2, particles: 110, waveAmp: 1.00, opacity: 0.48, speed: 0.85 },
    "challenges":      { p: "#00D9FF", s: "#00FF66", a: "#F5B942", chips: 3, traces: 30, arcs: 2, particles: 95,  waveAmp: 1.15, opacity: 0.44, speed: 0.88 },
    "labs":            { p: "#22C5E5", s: "#A78BFA", a: "#4ADE80", chips: 3, traces: 30, arcs: 1, particles: 90,  waveAmp: 1.20, opacity: 0.46, speed: 0.82 },
    "projects":        { p: "#38BDF8", s: "#4ADE80", a: "#F5B942", chips: 4, traces: 38, arcs: 2, particles: 110, waveAmp: 1.00, opacity: 0.48, speed: 0.84 },
    "roadmaps":        { p: "#38BDF8", s: "#A78BFA", a: "#F5B942", chips: 3, traces: 24, arcs: 0, particles: 75,  waveAmp: 0.85, opacity: 0.38, speed: 0.68 },
    "topics":          { p: "#38BDF8", s: "#22D3EE", a: "#A78BFA", chips: 2, traces: 22, arcs: 0, particles: 70,  waveAmp: 0.78, opacity: 0.36, speed: 0.62 },
    "interview":       { p: "#F5B942", s: "#38BDF8", a: "#A78BFA", chips: 2, traces: 20, arcs: 0, particles: 70,  waveAmp: 0.75, opacity: 0.34, speed: 0.62 },
    "portfolio":       { p: "#F5B942", s: "#22D3EE", a: "#4ADE80", chips: 3, traces: 24, arcs: 1, particles: 80,  waveAmp: 0.82, opacity: 0.40, speed: 0.70 }
  };

  const T = THEMES[pageFile] || THEMES["index"];
  const hexNum = (h) => parseInt(h.replace("#", ""), 16);
  const pCol = hexNum(T.p), sCol = hexNum(T.s), aCol = hexNum(T.a);

  // High-contrast ink palette for white / light cleanroom theme
  const LIGHT_MAP = {
    "#00D9FF": "#0284C7", "#287BFF": "#1D4ED8", "#F5B942": "#D97706",
    "#27C995": "#059669", "#4ADE80": "#15803D", "#22D3EE": "#0369A1",
    "#38BDF8": "#0284C7", "#A78BFA": "#6D28D9", "#F59E0B": "#B45309",
    "#F87171": "#DC2626", "#FACC15": "#CA8A04", "#00FFC6": "#0D9488",
    "#00FF66": "#15803D", "#22C5E5": "#0284C7"
  };
  const lpHex = LIGHT_MAP[T.p] || "#0284C7";
  const lsHex = LIGHT_MAP[T.s] || "#1D4ED8";
  const laHex = LIGHT_MAP[T.a] || "#D97706";
  const lpCol = hexNum(lpHex), lsCol = hexNum(lsHex), laCol = hexNum(laHex);
  const toLightColor = (hex) => {
    if (hex === pCol) return lpCol;
    if (hex === sCol) return lsCol;
    if (hex === aCol) return laCol;
    if (hex === 0xf59e0b) return 0xd97706;
    if (hex === 0x00e5ff) return 0x0284c7;
    return 0xcbd5e1;
  };

  function loadThree(cb) {
    if (window.THREE) { cb(window.THREE); return; }
    const s = document.createElement("script");
    s.src = "https://unpkg.com/three@0.160.0/build/three.min.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.onload = () => { if (window.THREE) cb(window.THREE); };
    s.onerror = () => { /* Silent fallback to SVG background */ };
    document.head.appendChild(s);
  }

  function createDieTexture(THREE) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#040914";
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = T.p + "28";
    ctx.lineWidth = 1;
    for (let i = 0; i <= size; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }

    const blocks = [
      [36, 36, 172, 130, T.p],
      [230, 36, 246, 98, T.s],
      [230, 152, 128, 126, T.a],
      [376, 152, 100, 210, T.p],
      [36, 186, 172, 176, T.s],
      [230, 296, 128, 180, T.p],
      [36, 382, 172, 94, T.a],
      [376, 382, 100, 94, T.s]
    ];
    blocks.forEach(([x, y, w, h, col]) => {
      ctx.fillStyle = col + "22";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = col;
      for (let sy = y + 10; sy < y + h - 8; sy += 12) {
        ctx.globalAlpha = 0.22;
        ctx.fillRect(x + 8, sy, w - 16, 3);
      }
      ctx.globalAlpha = 1;
    });

    for (let i = 0; i < 180; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = Math.random() < 0.16 ? 3.0 : 1.5;
      ctx.fillStyle = Math.random() < 0.24 ? T.a : T.p;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, 130);
    grad.addColorStop(0, T.p + "88");
    grad.addColorStop(0.55, T.s + "2E");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle branded SILOGENIX silicon die engraving
    ctx.save();
    ctx.fillStyle = "rgba(242, 247, 255, 0.88)";
    ctx.shadowColor = T.p;
    ctx.shadowBlur = 14;
    ctx.font = "700 44px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SILOGENIX", size / 2, size / 2 + 6);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createDieTextureLight(THREE) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#EAF1F9";
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = lpHex + "33";
    ctx.lineWidth = 1;
    for (let i = 0; i <= size; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }

    const blocks = [
      [36, 36, 172, 130, lpHex],
      [230, 36, 246, 98, lsHex],
      [230, 152, 128, 126, laHex],
      [376, 152, 100, 210, lpHex],
      [36, 186, 172, 176, lsHex],
      [230, 296, 128, 180, lpHex],
      [36, 382, 172, 94, laHex],
      [376, 382, 100, 94, lsHex]
    ];
    blocks.forEach(([x, y, w, h, col]) => {
      ctx.fillStyle = col + "1A";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = col;
      for (let sy = y + 10; sy < y + h - 8; sy += 12) {
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x + 8, sy, w - 16, 3);
      }
      ctx.globalAlpha = 1;
    });

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.font = "700 44px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SILOGENIX", size / 2, size / 2 + 6);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createWaferTexture(THREE) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, "#1d4ed8");
    g.addColorStop(0.28, "#00d9ff");
    g.addColorStop(0.55, "#7c3aed");
    g.addColorStop(0.78, "#f59e0b");
    g.addColorStop(1, "#00ffc6");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Lithography die grid
    ctx.strokeStyle = "rgba(4, 9, 20, 0.72)";
    ctx.lineWidth = 3;
    for (let i = 0; i <= size; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function createGlowSprite(THREE, colorHex) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, colorHex);
    g.addColorStop(0.35, colorHex + "88");
    g.addColorStop(1, colorHex + "00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function buildScene(THREE) {
    const host = document.createElement("div");
    host.className = "sgx-3d-layer";
    host.setAttribute("aria-hidden", "true");
    host.style.opacity = String(T.opacity);
    document.body.prepend(host);

    const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.3 : 1.7));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x030712, 1);
    host.appendChild(renderer.domElement);

    document.body.classList.add("has-3d-bg");

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030712, 0.029);

    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 140);
    camera.position.set(11.5, 9.2, 17.5);
    camera.lookAt(0, -0.4, 0);

    const ambient = new THREE.AmbientLight(0x1e3a5f, 1.15);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(pCol, 1.8);
    key.position.set(12, 18, 10);
    scene.add(key);
    const rim = new THREE.DirectionalLight(sCol, 1.3);
    rim.position.set(-14, 6, -12);
    scene.add(rim);
    const coreGlowLight = new THREE.PointLight(pCol, 3.0, 18);
    coreGlowLight.position.set(0, 1.3, 0);
    scene.add(coreGlowLight);
    const accentLight = new THREE.PointLight(aCol, 1.8, 10);
    accentLight.position.set(0, 0.85, 0);
    scene.add(accentLight);

    const dieTex = createDieTexture(THREE);
    const dieTexLight = createDieTextureLight(THREE);
    const pGlowTex = createGlowSprite(THREE, T.p);
    const aGlowTex = createGlowSprite(THREE, T.a);

    // Perspective Circuit Grid Floor (dark + cleanroom light variants)
    const grid = new THREE.GridHelper(68, 44, pCol, 0x0e223d);
    grid.position.y = -2.2;
    grid.material.transparent = true;
    grid.material.opacity = T.heroOffset ? 0.34 : 0.28;
    grid.userData.__sgxSkipTheme = true;
    scene.add(grid);

    const gridLight = new THREE.GridHelper(68, 44, lpCol, 0xcbd5e1);
    gridLight.position.y = -2.2;
    gridLight.material.transparent = true;
    gridLight.material.opacity = T.heroOffset ? 0.42 : 0.36;
    gridLight.userData.__sgxSkipTheme = true;
    gridLight.visible = false;
    scene.add(gridLight);

    const DARK_FILLS = new Set([0x040914, 0x071121, 0x071427, 0x071529, 0x091a30, 0x0b1630, 0x0d213d, 0x0f2544, 0x0a2240]);
    function applyTheme(light) {
      host.style.display = "block";
      host.style.background = light ? "#F1F5FA" : "#030712";
      host.style.opacity = light ? (T.heroOffset ? "0.78" : "0.52") : String(T.opacity);
      document.body.classList.add("has-3d-bg");
      renderer.setClearColor(light ? 0xf1f5fa : 0x030712, 1);
      scene.fog.color.setHex(light ? 0xf1f5fa : 0x030712);
      scene.fog.density = light ? 0.020 : 0.029;
      ambient.color.setHex(light ? 0xffffff : 0x1e3a5f);
      ambient.intensity = light ? 1.55 : 1.15;
      grid.visible = !light;
      gridLight.visible = light;
      scene.traverse((obj) => {
        if (obj.userData && obj.userData.__sgxSkipTheme) return;
        const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
        mats.forEach((m) => {
          if (!m) return;
          if (!m.userData.__sgxDark) {
            m.userData.__sgxDark = {
              color: m.color ? m.color.getHex() : null,
              emissive: m.emissive ? m.emissive.getHex() : null,
              emissiveIntensity: typeof m.emissiveIntensity === "number" ? m.emissiveIntensity : null,
              blending: m.blending,
              opacity: m.opacity,
              map: m.map || null,
              emissiveMap: m.emissiveMap || null
            };
          }
          const d = m.userData.__sgxDark;
          if (light) {
            if (d.color !== null) {
              if (DARK_FILLS.has(d.color)) m.color.setHex(0xe2ecf7);
              else m.color.setHex(toLightColor(d.color));
            }
            if (d.emissive !== null && d.emissive !== 0x000000) {
              m.emissive.setHex(DARK_FILLS.has(d.emissive) ? 0xbae6fd : toLightColor(d.emissive));
            }
            if (d.emissiveIntensity !== null) {
              m.emissiveIntensity = Math.min(d.emissiveIntensity, 0.22);
            }
            if (d.blending === THREE.AdditiveBlending) {
              m.blending = THREE.NormalBlending;
              m.needsUpdate = true;
            }
            if (d.map === dieTex) {
              m.map = dieTexLight;
              if (d.emissiveMap === dieTex) m.emissiveMap = dieTexLight;
              m.needsUpdate = true;
            }
            if (obj.isPoints) m.opacity = Math.min(d.opacity, 0.48);
          } else {
            if (d.color !== null) m.color.setHex(d.color);
            if (d.emissive !== null) m.emissive.setHex(d.emissive);
            if (d.emissiveIntensity !== null) m.emissiveIntensity = d.emissiveIntensity;
            if (m.blending !== d.blending) {
              m.blending = d.blending;
              m.needsUpdate = true;
            }
            if (d.map === dieTex) {
              m.map = dieTex;
              if (d.emissiveMap === dieTex) m.emissiveMap = dieTex;
              m.needsUpdate = true;
            }
            m.opacity = d.opacity;
          }
        });
      });
    }

    // Non-homepage pages get truly UNIQUE 3D topic architectures (index.html untouched!)
    if (pageFile !== "index") {
      const MODE_MAP = {
        "verification": "waves", "vcd-viewer": "waves", "timing": "waves",
        "cdc": "cdc",
        "asic-flow": "wafer", "synthesis": "wafer", "labs": "wafer",
        "block-diagram": "floorplan", "projects": "floorplan", "portfolio": "floorplan", "topics": "floorplan",
        "logic-play": "gates", "verilog-play": "gates", "basic-ips": "gates", "challenges": "gates", "protocols": "gates",
        "lint": "diagnostics", "debug-arena": "diagnostics", "report-analyzer": "diagnostics",
        "power": "power",
        "roadmaps": "constellation", "interview": "constellation"
      };
      const mode = MODE_MAP[pageFile] || "floorplan";
      const topicUpdate = [];
      const addPts = (cnt, sz) => {
        const pp = new Float32Array(cnt * 3);
        const pc = new Float32Array(cnt * 3);
        const c1 = new THREE.Color(pCol), c2 = new THREE.Color(aCol);
        for (let i = 0; i < cnt; i++) {
          pp[i * 3] = (Math.random() - 0.5) * 40;
          pp[i * 3 + 1] = (Math.random() - 0.25) * 14;
          pp[i * 3 + 2] = (Math.random() - 0.5) * 32;
          const col = Math.random() < 0.25 ? c2 : c1;
          pc[i * 3] = col.r; pc[i * 3 + 1] = col.g; pc[i * 3 + 2] = col.b;
        }
        const pg = new THREE.BufferGeometry();
        pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
        pg.setAttribute("color", new THREE.BufferAttribute(pc, 3));
        scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: sz, map: aGlowTex, vertexColors: true, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false })));
      };
      addPts(isMobile ? 55 : 110, 0.24);

      if (mode === "waves") {
        // Multi-Channel 3D Oscilloscope Tunnel
        const segs = isMobile ? 64 : 110;
        const rows = isMobile ? 5 : 7;
        for (let r = 0; r < rows; r++) {
          const pos = new Float32Array(segs * 3);
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          const col = r % 3 === 0 ? pCol : (r % 3 === 1 ? sCol : aCol);
          const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending }));
          line.position.set(0, -1.0 + r * 0.92, -3.5 + r * 1.15);
          scene.add(line);
          const isSq = r % 2 === 1;
          topicUpdate.push((t) => {
            const arr = geo.attributes.position.array;
            for (let i = 0; i < segs; i++) {
              const x = (i / (segs - 1) - 0.5) * 30;
              const y = isSq
                ? ((Math.floor((x + t * (1.8 + r * 0.15)) * (0.55 + r * 0.04)) % 2 === 0) ? 0.55 : -0.55)
                : Math.sin(x * (0.48 + r * 0.05) - t * (2.2 + r * 0.2) + r) * (0.75 + T.waveAmp * 0.25);
              arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = 0;
            }
            geo.attributes.position.needsUpdate = true;
          });
        }
        const trigBar = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 10), new THREE.MeshBasicMaterial({ color: aCol, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        trigBar.position.set(0, 1.5, 0.5);
        scene.add(trigBar);
        topicUpdate.push((t) => { trigBar.position.x = Math.sin(t * 0.55) * 11; });

      } else if (mode === "cdc") {
        // Dual-Clock Domain Islands + Crossing Synchronizer Bridge
        const mkDomain = (x, col) => {
          const g = new THREE.BoxGeometry(6.8, 1.6, 8.2);
          const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x071529, emissive: col, emissiveIntensity: 0.28, transparent: true, opacity: 0.58, metalness: 0.7, roughness: 0.25 }));
          m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: col })));
          m.position.set(x, 0.0, 0);
          scene.add(m);
          return m;
        };
        const domA = mkDomain(-6.8, pCol);
        const domB = mkDomain(6.8, sCol);
        const barrier = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 12), new THREE.MeshBasicMaterial({ color: aCol, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
        barrier.position.set(0, 1.2, 0);
        scene.add(barrier);
        const packets = [];
        for (let i = 0; i < 4; i++) {
          const z = -2.7 + i * 1.8;
          scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3.4, 0.4, z), new THREE.Vector3(3.4, 0.4, z)]), new THREE.LineBasicMaterial({ color: aCol, transparent: true, opacity: 0.65 })));
          const ff = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: 0x0f2544, emissive: aCol, emissiveIntensity: 0.45 }));
          ff.position.set(0, 0.4, z);
          scene.add(ff);
          const pkt = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? pCol : sCol }));
          scene.add(pkt);
          packets.push({ pkt, z, off: i * 0.25 });
        }
        topicUpdate.push((t) => {
          domA.position.y = Math.sin(t * 1.7) * 0.28;
          domB.position.y = Math.sin(t * 0.95 + 1.2) * 0.28;
          packets.forEach((p) => {
            const u = (t * 0.36 + p.off) % 1;
            p.pkt.position.set(-5.2 + u * 10.4, 0.4 + Math.sin(u * Math.PI) * 0.3, p.z);
          });
        });

      } else if (mode === "wafer") {
        // Photolithography Spinning Wafer + Stepper Beam + Stacked Metal Layers
        const waferTex = createWaferTexture(THREE);
        const waferGeo = new THREE.CylinderGeometry(6.2, 6.2, 0.22, 64);
        const wEdge = new THREE.MeshBasicMaterial({ color: pCol });
        const wFace = new THREE.MeshStandardMaterial({ map: waferTex, metalness: 0.82, roughness: 0.16, emissive: 0x0c2d4a, emissiveIntensity: 0.48 });
        const wafer = new THREE.Mesh(waferGeo, [wEdge, wFace, wFace]);
        wafer.position.set(0, 0.3, -1.5);
        wafer.rotation.x = 0.28;
        scene.add(wafer);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 12, 32, 1, true), new THREE.MeshBasicMaterial({ color: pCol, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
        beam.position.set(0, 6.0, -1.5);
        scene.add(beam);
        const layers = [];
        for (let l = 0; l < 3; l++) {
          const lg = new THREE.BoxGeometry(9.5 - l * 1.5, 0.08, 9.5 - l * 1.5);
          const lm = new THREE.LineSegments(new THREE.EdgesGeometry(lg), new THREE.LineBasicMaterial({ color: l === 0 ? pCol : (l === 1 ? sCol : aCol), transparent: true, opacity: 0.55 }));
          lm.position.set(0, -1.2 + l * 2.2, -1.5);
          scene.add(lm);
          layers.push(lm);
        }
        topicUpdate.push((t) => {
          wafer.rotation.y += 0.003;
          beam.material.opacity = 0.11 + Math.sin(t * 2.0) * 0.06;
          layers.forEach((lm, idx) => { lm.rotation.y = Math.sin(t * 0.25 + idx) * 0.12; });
        });

      } else if (mode === "floorplan") {
        // 3D Extruded Die Floorplan City + Orthogonal Bus Packets
        const macroGroup = new THREE.Group();
        scene.add(macroGroup);
        const blocks = [
          [-5.2, -3.2, 4.2, 2.2, 3.6, pCol], [0.4, -3.5, 5.2, 1.5, 3.2, sCol], [5.8, -2.5, 3.0, 2.6, 4.4, aCol],
          [-4.8, 2.6, 4.8, 1.4, 3.8, sCol], [1.0, 2.8, 4.4, 2.0, 3.4, pCol], [5.6, 3.0, 3.2, 1.8, 3.2, sCol]
        ];
        blocks.forEach(([x, z, w, h, d, col]) => {
          const g = new THREE.BoxGeometry(w, h, d);
          const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x071427, emissive: col, emissiveIntensity: 0.34, metalness: 0.72, roughness: 0.25, transparent: true, opacity: 0.85 }));
          m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: col })));
          m.position.set(x, h / 2 - 1.8, z);
          macroGroup.add(m);
        });
        const traffic = [];
        for (let i = 0; i < 10; i++) {
          const alongX = i % 2 === 0;
          const off = -4.5 + (i % 5) * 2.2;
          const pts = alongX ? [new THREE.Vector3(-11, -1.6, off), new THREE.Vector3(11, -1.6, off)] : [new THREE.Vector3(off, -1.6, -9), new THREE.Vector3(off, -1.6, 9)];
          macroGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: i % 3 === 0 ? aCol : pCol, transparent: true, opacity: 0.5 })));
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? aCol : pCol }));
          macroGroup.add(dot);
          traffic.push({ dot, alongX, off, spd: 0.25 + (i % 4) * 0.08, ph: i * 0.37 });
        }
        topicUpdate.push((t) => {
          macroGroup.rotation.y = Math.sin(t * 0.14) * 0.16;
          traffic.forEach((tr) => {
            const v = ((t * tr.spd + tr.ph) % 1) * 20 - 10;
            if (tr.alongX) tr.dot.position.set(v, -1.55, tr.off);
            else tr.dot.position.set(tr.off, -1.55, v * 0.8);
          });
        });

      } else if (mode === "gates") {
        // 3D Manhattan Logic-Fabric & Binary Signal Crossbar Matrix
        const fabric = new THREE.Group();
        scene.add(fabric);
        const cells = [];
        const cGeo = new THREE.BoxGeometry(1.15, 0.35, 1.15);
        for (let gx = -3; gx <= 3; gx += 2) {
          for (let gz = -3; gz <= 3; gz += 2) {
            const col = (gx + gz) % 4 === 0 ? pCol : sCol;
            const m = new THREE.Mesh(cGeo, new THREE.MeshStandardMaterial({ color: 0x091a30, emissive: col, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.28 }));
            m.add(new THREE.LineSegments(new THREE.EdgesGeometry(cGeo), new THREE.LineBasicMaterial({ color: col })));
            m.position.set(gx * 2.2, 0, gz * 2.0);
            fabric.add(m);
            cells.push({ m, ph: gx * 0.6 + gz * 0.4 });
          }
        }
        const pulses = [];
        for (let l = -6; l <= 6; l += 3) {
          fabric.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-12, 0, l), new THREE.Vector3(12, 0, l)]), new THREE.LineBasicMaterial({ color: pCol, transparent: true, opacity: 0.48 })));
          fabric.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(l, 0, -10), new THREE.Vector3(l, 0, 10)]), new THREE.LineBasicMaterial({ color: sCol, transparent: true, opacity: 0.42 })));
          const d1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshBasicMaterial({ color: aCol }));
          fabric.add(d1);
          pulses.push({ d: d1, z: l, ph: Math.random() });
        }
        topicUpdate.push((t) => {
          cells.forEach((c) => { c.m.position.y = Math.sin(t * 1.4 + c.ph) * 0.48; });
          pulses.forEach((p) => { p.d.position.set(((t * 0.42 + p.ph) % 1) * 24 - 12, 0.22, p.z); });
        });

      } else if (mode === "diagnostics") {
        // 3D Concentric Radar Rings + Sweeping Scan Beam + Fault Beacons
        const rings = [];
        [3.2, 5.6, 8.2].forEach((rad, i) => {
          const rg = new THREE.TorusGeometry(rad, 0.055, 8, 64);
          const rm = new THREE.MeshBasicMaterial({ color: i === 1 ? aCol : pCol, transparent: true, opacity: 0.6 });
          const ring = new THREE.Mesh(rg, rm);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.2 + i * 0.35;
          scene.add(ring);
          rings.push(ring);
        });
        const scan = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.16), new THREE.MeshBasicMaterial({ color: pCol, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        scan.position.y = 1.6;
        scene.add(scan);
        const beacons = [];
        for (let b = 0; b < 5; b++) {
          const ang = (b / 5) * Math.PI * 2;
          const dist = 3.2 + (b % 2) * 2.4;
          const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? pCol : aCol, wireframe: true }));
          sp.position.set(Math.cos(ang) * dist, 0.8, Math.sin(ang) * dist);
          scene.add(sp);
          beacons.push(sp);
        }
        topicUpdate.push((t) => {
          rings.forEach((r, i) => { r.rotation.z = t * (i % 2 === 0 ? 0.28 : -0.2); });
          scan.position.y = 0.4 + (Math.sin(t * 1.1) * 0.5 + 0.5) * 3.6;
          beacons.forEach((b, i) => { b.rotation.y = t * 1.2 + i; b.scale.setScalar(0.85 + Math.sin(t * 2.8 + i) * 0.28); });
        });

      } else if (mode === "power") {
        // 3D Multi-Vt Power-Island Columns & Calm Voltage Grid
        const cols = [];
        const bGeo = new THREE.BoxGeometry(1.4, 1, 1.4);
        for (let gx = -2; gx <= 2; gx++) {
          for (let gz = -2; gz <= 2; gz++) {
            const col = (Math.abs(gx) + Math.abs(gz)) % 2 === 0 ? pCol : sCol;
            const m = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({ color: 0x0b1630, emissive: col, emissiveIntensity: 0.42, transparent: true, opacity: 0.72 }));
            m.add(new THREE.LineSegments(new THREE.EdgesGeometry(bGeo), new THREE.LineBasicMaterial({ color: col })));
            m.position.set(gx * 2.8, -1.8, gz * 2.8);
            scene.add(m);
            cols.push({ m, ph: gx * 0.9 + gz * 0.7 });
          }
        }
        topicUpdate.push((t) => {
          cols.forEach((c) => {
            const h = 1.2 + (Math.sin(t * 0.9 + c.ph) * 0.5 + 0.5) * 3.2;
            c.m.scale.y = h;
            c.m.position.y = -2.0 + h / 2;
          });
        });

      } else {
        // constellation (roadmaps / interview): Ascending Optical Milestone Spiral
        const pts = [];
        const nodes = [];
        for (let i = 0; i < 12; i++) {
          const ang = i * 0.65;
          const rad = 5.5 - i * 0.22;
          const p = new THREE.Vector3(Math.cos(ang) * rad, -1.8 + i * 0.58, Math.sin(ang) * rad);
          pts.push(p);
          const sp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? aCol : (i % 2 === 0 ? pCol : sCol) }));
          sp.position.copy(p);
          scene.add(sp);
          nodes.push(sp);
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)), new THREE.LineBasicMaterial({ color: pCol, transparent: true, opacity: 0.65 })));
        const traveler = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: aCol }));
        scene.add(traveler);
        topicUpdate.push((t) => {
          nodes.forEach((n, i) => { n.scale.setScalar(0.85 + Math.sin(t * 2.0 + i * 0.5) * 0.25); });
          curve.getPointAt(curvePhase(t * 0.12), traveler.position);
        });
      }

      let mx = 0, my = 0, tx = 0, ty = 0;
      if (!isMobile) {
        window.addEventListener("mousemove", (e) => {
          tx = (e.clientX / window.innerWidth - 0.5) * 2;
          ty = (e.clientY / window.innerHeight - 0.5) * 2;
        }, { passive: true });
      }
      window.addEventListener("resize", () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      }, { passive: true });
      applyTheme(isLight());
      let paused = document.hidden;
      document.addEventListener("visibilitychange", () => { paused = document.hidden; });
      new MutationObserver(() => {
        applyTheme(isLight());
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      let last = null, tAcc = 0;
      function tickTopic(now) {
        window.requestAnimationFrame(tickTopic);
        if (paused) { last = now; return; }
        const dt = frameDelta(now, last) * T.speed;
        last = now;
        tAcc += dt;
        mx += (tx - mx) * 0.04;
        my += (ty - my) * 0.04;
        camera.position.x = 10.5 + Math.sin(tAcc * 0.15) * 1.8 + mx * 2.0;
        camera.position.y = 7.4 + Math.cos(tAcc * 0.12) * 0.7 - my * 0.9;
        camera.position.z = 16.5 + Math.cos(tAcc * 0.1) * 1.4;
        camera.lookAt(0, 0.4, 0);
        topicUpdate.forEach((fn) => fn(tAcc));
        renderer.render(scene, camera);
      }
      window.requestAnimationFrame(tickTopic);
      return;
    }

    // Main 3D Semiconductor Processor Package (Homepage Hero — unchanged!)
    const chipGroup = new THREE.Group();
    chipGroup.position.set(T.heroOffset ? 3.2 : 0, T.heroOffset ? -0.35 : -0.9, 0);
    scene.add(chipGroup);

    const haloMat = new THREE.MeshBasicMaterial({ map: pGlowTex, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 11.8), haloMat);
    haloPlane.rotation.x = -Math.PI / 2;
    haloPlane.position.y = -0.38;
    chipGroup.add(haloPlane);

    const subMat = new THREE.MeshStandardMaterial({ color: 0x071121, metalness: 0.75, roughness: 0.35, emissive: 0x03111f });
    chipGroup.add(new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.48, 6.4), subMat));

    const rimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.52, 0.10, 6.52),
      new THREE.MeshBasicMaterial({ color: pCol, transparent: true, opacity: 0.85 })
    );
    rimMesh.position.y = -0.18;
    chipGroup.add(rimMesh);

    const dieMat = new THREE.MeshStandardMaterial({
      map: dieTex,
      emissive: pCol,
      emissiveMap: dieTex,
      emissiveIntensity: 1.0,
      metalness: 0.62,
      roughness: 0.24
    });
    const dieTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 5.6), dieMat);
    dieTop.position.y = 0.36;
    chipGroup.add(dieTop);

    const innerCore = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.26, 2.55),
      new THREE.MeshStandardMaterial({ color: 0x0d213d, metalness: 0.88, roughness: 0.18, emissive: sCol, emissiveIntensity: 0.6 })
    );
    innerCore.position.y = 0.62;
    chipGroup.add(innerCore);

    // Instanced perimeter package pins
    const pinCountPerSide = 14;
    const totalPins = pinCountPerSide * 4;
    const pinGeo = new THREE.BoxGeometry(0.16, 0.14, 0.46);
    const pPinMat = new THREE.MeshBasicMaterial({ color: pCol });
    const aPinMat = new THREE.MeshBasicMaterial({ color: aCol });
    const pPins = new THREE.InstancedMesh(pinGeo, pPinMat, totalPins / 2);
    const aPins = new THREE.InstancedMesh(pinGeo, aPinMat, totalPins / 2);
    const dummy = new THREE.Object3D();
    let ci = 0, ai = 0;
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < pinCountPerSide; i++) {
        const offset = -2.6 + (i / (pinCountPerSide - 1)) * 5.2;
        if (side === 0) { dummy.position.set(offset, -0.05, 3.36); dummy.rotation.y = 0; }
        else if (side === 1) { dummy.position.set(offset, -0.05, -3.36); dummy.rotation.y = 0; }
        else if (side === 2) { dummy.position.set(3.36, -0.05, offset); dummy.rotation.y = Math.PI / 2; }
        else { dummy.position.set(-3.36, -0.05, offset); dummy.rotation.y = Math.PI / 2; }
        dummy.updateMatrix();
        if ((i + side) % 2 === 0) pPins.setMatrixAt(ci++, dummy.matrix);
        else aPins.setMatrixAt(ai++, dummy.matrix);
      }
    }
    chipGroup.add(pPins, aPins);

    // Vertical glowing bond-wire/TSV pillars
    const pillarMat = new THREE.MeshBasicMaterial({ color: pCol, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending });
    const pillarTipMat = new THREE.SpriteMaterial({ map: pGlowTex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const pillarCount = T.heroOffset ? (isMobile ? 16 : 30) : (isMobile ? 10 : 18);
    for (let i = 0; i < pillarCount; i++) {
      const side = i % 4;
      const spread = (Math.random() - 0.5) * 4.2;
      const h = 0.85 + Math.random() * 1.85;
      const px = side < 2 ? spread : (side === 2 ? 2.15 : -2.15);
      const pz = side < 2 ? (side === 0 ? 2.15 : -2.15) : spread;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, h, 5), pillarMat);
      bar.position.set(px, 0.5 + h / 2, pz);
      chipGroup.add(bar);
      const tip = new THREE.Sprite(pillarTipMat);
      tip.scale.set(0.32, 0.32, 1);
      tip.position.set(px, 0.5 + h, pz);
      chipGroup.add(tip);
    }

    // Radiating 3D PCB Routing Traces + Moving Energy Pulses
    const pulseDots = [];
    const tracePM = new THREE.LineBasicMaterial({ color: pCol, transparent: true, opacity: 0.56 });
    const traceSM = new THREE.LineBasicMaterial({ color: sCol, transparent: true, opacity: 0.45 });
    const pulseGeo = new THREE.SphereGeometry(0.095, 6, 6);
    const pulsePM = new THREE.MeshBasicMaterial({ color: pCol });
    const pulseAM = new THREE.MeshBasicMaterial({ color: aCol });

    for (let t = 0; t < T.traces; t++) {
      const dir = t % 4;
      const lane = ((Math.floor(t / 4) - (T.traces / 8)) * 0.48);
      const len = 11 + (t % 5) * 2.6;
      const bend = 4.6 + (t % 4) * 1.3;
      const shift = lane * 0.9;
      const pts = [];
      if (dir === 0) pts.push(new THREE.Vector3(lane, -0.18, 3.3), new THREE.Vector3(lane, -0.18, bend), new THREE.Vector3(lane + shift * 0.5, -0.18, bend + 1.8), new THREE.Vector3(lane + shift * 0.5, -0.18, len));
      else if (dir === 1) pts.push(new THREE.Vector3(lane, -0.18, -3.3), new THREE.Vector3(lane, -0.18, -bend), new THREE.Vector3(lane + shift * 0.5, -0.18, -(bend + 1.8)), new THREE.Vector3(lane + shift * 0.5, -0.18, -len));
      else if (dir === 2) pts.push(new THREE.Vector3(3.3, -0.18, lane), new THREE.Vector3(bend, -0.18, lane), new THREE.Vector3(bend + 1.8, -0.18, lane + shift * 0.5), new THREE.Vector3(len, -0.18, lane + shift * 0.5));
      else pts.push(new THREE.Vector3(-3.3, -0.18, lane), new THREE.Vector3(-bend, -0.18, lane), new THREE.Vector3(-(bend + 1.8), -0.18, lane + shift * 0.5), new THREE.Vector3(-len, -0.18, lane + shift * 0.5));
      chipGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), t % 3 === 0 ? traceSM : tracePM));
      if (t % 2 === 0) {
        const dot = new THREE.Mesh(pulseGeo, t % 6 === 0 ? pulseAM : pulsePM);
        chipGroup.add(dot);
        pulseDots.push({ mesh: dot, curve: new THREE.CatmullRomCurve3(pts), offset: Math.random(), speed: 0.16 + Math.random() * 0.22 });
      }
    }

    // Floating Satellite Microchips
    const satellites = [];
    const satGeo = new THREE.BoxGeometry(1.5, 0.24, 1.5);
    const satTopGeo = new THREE.BoxGeometry(1.18, 0.14, 1.18);
    for (let i = 0; i < T.chips; i++) {
      const sg = new THREE.Group();
      sg.add(new THREE.Mesh(satGeo, subMat));
      const top = new THREE.Mesh(satTopGeo, dieMat);
      top.position.y = 0.16;
      sg.add(top);
      const angle = (i / Math.max(1, T.chips)) * Math.PI * 2 + 0.5;
      const dist = 9.5 + (i % 3) * 3.4;
      sg.position.set(Math.cos(angle) * dist, 1.8 + Math.sin(i * 2.1) * 3.1, Math.sin(angle) * dist - 2.0);
      sg.scale.setScalar(0.7 + (i % 3) * 0.28);
      sg.rotation.set(0.15 * (i % 2), angle, 0.08);
      scene.add(sg);
      satellites.push({ group: sg, baseY: sg.position.y, phase: i * 1.4, rotSpd: 0.12 + (i % 3) * 0.05 });
    }

    // Iridescent 3D Silicon Wafer Disc (inspired by SILOGENIX Neon Chipstorm.png)
    let waferDisc = null;
    if (T.heroOffset || pageFile === "asic-flow" || pageFile === "synthesis" || pageFile === "labs" || pageFile === "topics") {
      const waferTex = createWaferTexture(THREE);
      const waferGeo = new THREE.CylinderGeometry(3.6, 3.6, 0.14, 48);
      const waferEdgeMat = new THREE.MeshBasicMaterial({ color: pCol });
      const waferFaceMat = new THREE.MeshStandardMaterial({ map: waferTex, metalness: 0.78, roughness: 0.18, emissive: 0x0a2540, emissiveIntensity: 0.55 });
      waferDisc = new THREE.Mesh(waferGeo, [waferEdgeMat, waferFaceMat, waferFaceMat]);
      waferDisc.position.set(T.heroOffset ? -8.6 : -9.5, T.heroOffset ? 1.8 : 2.2, T.heroOffset ? -4.2 : -6.5);
      waferDisc.rotation.set(Math.PI * 0.42, 0.18, -0.35);
      scene.add(waferDisc);
    }

    // 3D Holographic Gate/Source/Drain Transistor Stack (right side)
    let fetGroup = null;
    if (T.heroOffset || pageFile === "power" || pageFile === "logic-play" || pageFile === "labs") {
      fetGroup = new THREE.Group();
      const fetMat = new THREE.MeshStandardMaterial({ color: 0x0a2240, emissive: pCol, emissiveIntensity: 0.38, transparent: true, opacity: 0.76, metalness: 0.6, roughness: 0.25 });
      const fetEdge = new THREE.LineBasicMaterial({ color: pCol, transparent: true, opacity: 0.85 });
      const mkBox = (w, h, d, x, y, z) => {
        const g = new THREE.BoxGeometry(w, h, d);
        const m = new THREE.Mesh(g, fetMat);
        m.position.set(x, y, z);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), fetEdge);
        m.add(e);
        return m;
      };
      fetGroup.add(mkBox(1.1, 0.9, 1.1, -1.25, 0.45, 0)); // Source
      fetGroup.add(mkBox(1.1, 2.0, 1.1, 0, 1.0, 0));     // Gate
      fetGroup.add(mkBox(1.1, 0.9, 1.1, 1.25, 0.45, 0)); // Drain
      fetGroup.position.set(T.heroOffset ? 9.6 : 9.2, -1.2, -1.6);
      fetGroup.rotation.y = -0.52;
      scene.add(fetGroup);
    }

    // Amber VDD & Cyan VSS Power Rails sweeping diagonally beneath the chip
    const railMatA = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.75 });
    const railMatB = new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.75 });
    chipGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-12, -0.22, 6.2), new THREE.Vector3(-5.8, -0.22, 4.4),
      new THREE.Vector3(-2.6, -0.22, 3.35), new THREE.Vector3(2.8, -0.22, 3.35), new THREE.Vector3(11.5, -0.22, 5.9)
    ]), railMatA));
    chipGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-12, -0.22, -6.2), new THREE.Vector3(-5.8, -0.22, -4.4),
      new THREE.Vector3(-2.6, -0.22, -3.35), new THREE.Vector3(2.8, -0.22, -3.35), new THREE.Vector3(11.5, -0.22, -5.9)
    ]), railMatB));

    // Glowing 3D Digital Square-Wave Pulse Train behind the chip
    const sqPts = 64;
    const sqPos = new Float32Array(sqPts * 3);
    const sqGeo = new THREE.BufferGeometry();
    sqGeo.setAttribute("position", new THREE.BufferAttribute(sqPos, 3));
    const sqLine = new THREE.Line(sqGeo, new THREE.LineBasicMaterial({ color: pCol, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending }));
    sqLine.position.set(T.heroOffset ? 1.5 : 0, 2.55, -5.8);
    scene.add(sqLine);

    // Layered Oscillating 3D Signal Waveforms
    const waveStrands = [];
    const waveSegs = isMobile ? 64 : 104;
    const strandCount = isMobile ? 3 : 5;
    for (let s = 0; s < strandCount; s++) {
      const pos = new Float32Array(waveSegs * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.LineBasicMaterial({ color: s % 2 === 0 ? pCol : sCol, transparent: true, opacity: 0.34 + (s === 0 ? 0.44 : 0.16), blending: THREE.AdditiveBlending });
      const line = new THREE.Line(geo, mat);
      line.position.set(T.heroOffset ? -1.5 : 0, -0.6 + s * 0.14, T.heroOffset ? 5.6 - s * 0.38 : 4.2 - s * 0.3);
      line.rotation.y = 0.26;
      scene.add(line);
      waveStrands.push({ geo, phase: s * 0.55, freq: 0.48 + s * 0.04, amp: T.waveAmp * (0.85 + s * 0.1) });
    }

    // Controlled Branching Electrical Energy Arcs
    const arcs = [];
    const arcBaseMat = new THREE.LineBasicMaterial({ color: pCol, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    for (let a = 0; a < T.arcs; a++) {
      const pts = Array.from({ length: 12 }, () => new THREE.Vector3());
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = arcBaseMat.clone();
      chipGroup.add(new THREE.Line(geo, mat));
      arcs.push({ geo, mat, nextAt: Math.random() * 2.5, life: 0, dur: 0.38 });
    }
    function regenerateArc(arc) {
      const arr = arc.geo.attributes.position.array;
      const startX = (Math.random() - 0.5) * 2.1;
      const startZ = (Math.random() - 0.5) * 2.1;
      const topX = startX + (Math.random() - 0.5) * 4.5;
      const topZ = startZ + (Math.random() - 0.5) * 3.8;
      const topY = 5.2 + Math.random() * 2.5;
      for (let i = 0; i < 12; i++) {
        const f = i / 11;
        const j = (1 - Math.abs(f - 0.5) * 1.4) * 0.65;
        arr[i * 3] = startX + (topX - startX) * f + (i === 0 ? 0 : (Math.random() - 0.5) * j);
        arr[i * 3 + 1] = 0.65 + (topY - 0.65) * f;
        arr[i * 3 + 2] = startZ + (topZ - startZ) * f + (i === 0 ? 0 : (Math.random() - 0.5) * j);
      }
      arc.geo.attributes.position.needsUpdate = true;
    }

    // Restrained Bokeh Particles
    const pPositions = new Float32Array(T.particles * 3);
    const pColors = new Float32Array(T.particles * 3);
    const c1 = new THREE.Color(pCol), c2 = new THREE.Color(aCol);
    for (let i = 0; i < T.particles; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 42;
      pPositions[i * 3 + 1] = (Math.random() - 0.25) * 16;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
      const col = Math.random() < 0.22 ? c2 : c1;
      pColors[i * 3] = col.r; pColors[i * 3 + 1] = col.g; pColors[i * 3 + 2] = col.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));
    scene.add(new THREE.Points(pGeo, new THREE.PointsMaterial({
      size: isMobile ? 0.22 : 0.28,
      map: aGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));

    let mx = 0, my = 0, tx = 0, ty = 0;
    if (!isMobile) {
      window.addEventListener("mousemove", (e) => {
        tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }, { passive: true });

    applyTheme(isLight());
    let paused = document.hidden;
    document.addEventListener("visibilitychange", () => { paused = document.hidden; });

    new MutationObserver(() => {
      applyTheme(isLight());
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    let last = null, tAcc = 0;
    function animate(now) {
      window.requestAnimationFrame(animate);
      if (paused) { last = now; return; }
      const dt = frameDelta(now, last) * T.speed;
      last = now;
      tAcc += dt;

      mx += (tx - mx) * 0.04;
      my += (ty - my) * 0.04;
      camera.position.x = 11.2 + Math.sin(tAcc * 0.14) * 1.4 + mx * 2.1;
      camera.position.y = 8.6 + Math.cos(tAcc * 0.11) * 0.65 - my * 1.05;
      camera.position.z = 17.5 + Math.cos(tAcc * 0.09) * 1.2;
      camera.lookAt(T.heroOffset ? 1.8 : 0, -0.3, 0);

      chipGroup.position.y = (T.heroOffset ? -0.35 : -0.9) + Math.sin(tAcc * 0.7) * 0.18;
      chipGroup.rotation.y = Math.sin(tAcc * 0.16) * 0.12;
      coreGlowLight.intensity = 2.8 + Math.sin(tAcc * 2.2) * 0.55;
      haloMat.opacity = 0.6 + Math.sin(tAcc * 1.9) * 0.12;

      satellites.forEach((s) => {
        s.group.position.y = s.baseY + Math.sin(tAcc * 0.85 + s.phase) * 0.42;
        s.group.rotation.y += dt * s.rotSpd;
      });

      if (waferDisc) {
        waferDisc.rotation.y += dt * 0.16;
        waferDisc.position.y = (T.heroOffset ? 1.8 : 2.2) + Math.sin(tAcc * 0.55) * 0.24;
      }
      if (fetGroup) {
        fetGroup.position.y = -1.2 + Math.sin(tAcc * 0.72 + 1.1) * 0.16;
      }
      // Animated digital square-wave pulse train
      {
        const sArr = sqGeo.attributes.position.array;
        const shift = tAcc * 1.8;
        for (let i = 0; i < sqPts; i++) {
          const x = (i / (sqPts - 1) - 0.5) * 22;
          const phase = Math.floor((x + shift) * 0.75);
          const y = (phase % 2 === 0) ? 0.55 : -0.45;
          sArr[i * 3] = x; sArr[i * 3 + 1] = y; sArr[i * 3 + 2] = 0;
        }
        sqGeo.attributes.position.needsUpdate = true;
      }

      pulseDots.forEach((p) => {
        const u = curvePhase(tAcc * p.speed + p.offset);
        p.curve.getPointAt(u, p.mesh.position);
        p.mesh.position.y = -0.14;
      });

      waveStrands.forEach((w) => {
        const arr = w.geo.attributes.position.array;
        for (let i = 0; i < waveSegs; i++) {
          const x = (i / (waveSegs - 1) - 0.5) * 26;
          const env = Math.sin((i / (waveSegs - 1)) * Math.PI);
          const y = Math.sin(x * w.freq - tAcc * 2.1 + w.phase) * w.amp * (0.45 + 0.75 * env)
                  + Math.sin(x * 1.15 - tAcc * 3.1 + w.phase) * 0.14 * w.amp;
          arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = 0;
        }
        w.geo.attributes.position.needsUpdate = true;
      });

      arcs.forEach((arc) => {
        if (arc.life > 0) {
          arc.life -= dt;
          arc.mat.opacity = Math.max(0, (arc.life / arc.dur) * 0.9);
          if (arc.life <= 0) arc.nextAt = tAcc + 1.4 + Math.random() * 2.8;
        } else if (tAcc >= arc.nextAt) {
          regenerateArc(arc);
          arc.life = arc.dur;
          arc.mat.opacity = 0.9;
        }
      });

      renderer.render(scene, camera);
    }

    window.requestAnimationFrame(animate);
  }

  loadThree(buildScene);
})();
