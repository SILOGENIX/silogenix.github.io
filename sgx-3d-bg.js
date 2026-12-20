/* ==========================================================================
   SILOGENIX — Living Silicon Universe (Reusable 3D WebGL Background Engine)
   Inspired by 3D chip die architecture, oscillating oscilloscope waveforms,
   glowing PCB routing traces, and controlled electrical energy arcs.
   Gracefully falls back to CSS/SVG .wafer-bg when WebGL or reduced-motion.
   ========================================================================== */
(function initSilogenix3DBg() {
  "use strict";

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isLight = () => document.documentElement.getAttribute("data-theme") === "light";
  if (reduced || isLight()) return;

  // Detect WebGL support early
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
  const PRESET = window.SGX_3D_PRESET || (pageFile === "index" ? "hero" : "subtle");
  const isMobile = window.innerWidth <= 900 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  const CFG = {
    hero:         { chips: isMobile ? 4 : 7, traces: isMobile ? 28 : 48, arcs: isMobile ? 2 : 4, particles: isMobile ? 90 : 220, waveAmp: 1.35, opacity: 0.96, speed: 1.0 },
    rtl:          { chips: 3, traces: 32, arcs: 1, particles: 90, waveAmp: 1.05, opacity: 0.45, speed: 0.8 },
    verification: { chips: 2, traces: 20, arcs: 1, particles: 90, waveAmp: 1.30, opacity: 0.45, speed: 0.85 },
    timing:       { chips: 2, traces: 22, arcs: 1, particles: 80, waveAmp: 1.25, opacity: 0.45, speed: 0.9 },
    debug:        { chips: 2, traces: 24, arcs: 2, particles: 90, waveAmp: 1.15, opacity: 0.42, speed: 0.75 },
    project:      { chips: 4, traces: 36, arcs: 2, particles: 110, waveAmp: 0.9, opacity: 0.48, speed: 0.8 },
    subtle:       { chips: 2, traces: 18, arcs: 0, particles: 65, waveAmp: 0.75, opacity: 0.36, speed: 0.65 }
  }[PRESET] || { chips: 3, traces: 24, arcs: 1, particles: 90, waveAmp: 0.9, opacity: 0.45, speed: 0.75 };

  // Load Three.js dynamically only when WebGL + dark mode + motion allowed
  function loadThree(cb) {
    if (window.THREE) { cb(window.THREE); return; }
    const s = document.createElement("script");
    s.src = "https://unpkg.com/three@0.160.0/build/three.min.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.onload = () => { if (window.THREE) cb(window.THREE); };
    s.onerror = () => { /* Silent fallback to existing SVG background */ };
    document.head.appendChild(s);
  }

  // Procedural high-detail silicon die microcircuit texture (zero external image files)
  function createDieTexture(THREE) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#040914";
    ctx.fillRect(0, 0, size, size);

    // Subtle reticle grid
    ctx.strokeStyle = "rgba(0, 217, 255, 0.14)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= size; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }

    // Logic blocks & SRAM arrays
    const blocks = [
      [36, 36, 172, 130, "rgba(0, 217, 255, 0.18)", "#00D9FF"],
      [230, 36, 246, 98, "rgba(40, 123, 255, 0.20)", "#287BFF"],
      [230, 152, 128, 126, "rgba(245, 185, 66, 0.16)", "#F5B942"],
      [376, 152, 100, 210, "rgba(0, 255, 198, 0.14)", "#00FFC6"],
      [36, 186, 172, 176, "rgba(0, 217, 255, 0.12)", "#00D9FF"],
      [230, 296, 128, 180, "rgba(40, 123, 255, 0.15)", "#38BDF8"],
      [36, 382, 172, 94, "rgba(245, 185, 66, 0.14)", "#F5B942"],
      [376, 382, 100, 94, "rgba(0, 217, 255, 0.16)", "#00D9FF"]
    ];
    blocks.forEach(([x, y, w, h, fill, stroke]) => {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);
      // Internal macro stripes
      ctx.fillStyle = stroke;
      for (let sy = y + 10; sy < y + h - 8; sy += 12) {
        ctx.globalAlpha = 0.22;
        ctx.fillRect(x + 8, sy, w - 16, 3);
      }
      ctx.globalAlpha = 1;
    });

    // Fine glowing micro-vias and traces
    for (let i = 0; i < 190; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = Math.random() < 0.16 ? 3.1 : 1.5;
      ctx.fillStyle = Math.random() < 0.22 ? "#F5B942" : "#00F0FF";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center glowing core pad
    const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, 120);
    grad.addColorStop(0, "rgba(0, 217, 255, 0.55)");
    grad.addColorStop(0.55, "rgba(40, 123, 255, 0.18)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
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
    // Create fixed background canvas layer
    const host = document.createElement("div");
    host.className = "sgx-3d-layer";
    host.setAttribute("aria-hidden", "true");
    host.style.opacity = String(CFG.opacity);
    document.body.prepend(host);

    const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x030712, 1);
    host.appendChild(renderer.domElement);

    // Signal CSS to soften SVG fallback cleanly once WebGL is live
    document.body.classList.add("has-3d-bg");

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030712, 0.028);

    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 140);
    camera.position.set(11.5, 9.2, 17.5);
    camera.lookAt(0, -0.4, 0);

    // Lighting — cool cyan key + electric blue rim + subtle warm amber core bounce
    const amb = new THREE.AmbientLight(0x1e3a5f, 1.15);
    scene.add(amb);
    const key = new THREE.DirectionalLight(0x00d9ff, 1.75);
    key.position.set(12, 18, 10);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x287bff, 1.25);
    rim.position.set(-14, 6, -12);
    scene.add(rim);
    const coreGlowLight = new THREE.PointLight(0x00ffcc, 3.2, 18);
    coreGlowLight.position.set(0, 1.3, 0);
    scene.add(coreGlowLight);
    const amberLight = new THREE.PointLight(0xf5b942, 1.8, 10);
    amberLight.position.set(0, 0.85, 0);
    scene.add(amberLight);

    const dieTex = createDieTexture(THREE);
    const cyanGlowTex = createGlowSprite(THREE, "#00e5ff");
    const amberGlowTex = createGlowSprite(THREE, "#f5b942");

    // LAYER 5: Perspective Circuit Grid Floor
    const grid = new THREE.GridHelper(68, 44, 0x00a8cc, 0x0e223d);
    grid.position.y = -2.2;
    grid.material.transparent = true;
    grid.material.opacity = 0.34;
    scene.add(grid);

    // LAYER 2: Main 3D Semiconductor Processor Package (inspired by refs 1, 3 & 4)
    const chipGroup = new THREE.Group();
    chipGroup.position.set(PRESET === "hero" ? 3.2 : 0, PRESET === "hero" ? -0.35 : -0.8, 0);
    scene.add(chipGroup);

    // Under-glow halo plane
    const haloMat = new THREE.MeshBasicMaterial({ map: cyanGlowTex, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 11.8), haloMat);
    haloPlane.rotation.x = -Math.PI / 2;
    haloPlane.position.y = -0.38;
    chipGroup.add(haloPlane);

    // Dark substrate base
    const subMat = new THREE.MeshStandardMaterial({ color: 0x071121, metalness: 0.75, roughness: 0.35, emissive: 0x03111f });
    const substrate = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.48, 6.4), subMat);
    chipGroup.add(substrate);

    // Glowing cyan rim skirt
    const rimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.52, 0.10, 6.52),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85 })
    );
    rimMesh.position.y = -0.18;
    chipGroup.add(rimMesh);

    // Top patterned silicon die surface
    const dieMat = new THREE.MeshStandardMaterial({
      map: dieTex,
      emissive: 0x00a8cc,
      emissiveMap: dieTex,
      emissiveIntensity: 1.05,
      metalness: 0.62,
      roughness: 0.24
    });
    const dieTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 5.6), dieMat);
    dieTop.position.y = 0.36;
    chipGroup.add(dieTop);

    // Raised inner silicon core (inspired by image_48ace7.jpg)
    const innerCore = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.26, 2.55),
      new THREE.MeshStandardMaterial({ color: 0x0d213d, metalness: 0.88, roughness: 0.18, emissive: 0x004d73, emissiveIntensity: 0.7 })
    );
    innerCore.position.y = 0.62;
    chipGroup.add(innerCore);

    // Instanced perimeter package pins (alternating cyan & warm amber like ref 3)
    const pinCountPerSide = 14;
    const totalPins = pinCountPerSide * 4;
    const pinGeo = new THREE.BoxGeometry(0.16, 0.14, 0.46);
    const cyanPinMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const amberPinMat = new THREE.MeshBasicMaterial({ color: 0xf5b942 });
    const cyanPins = new THREE.InstancedMesh(pinGeo, cyanPinMat, totalPins / 2);
    const amberPins = new THREE.InstancedMesh(pinGeo, amberPinMat, totalPins / 2);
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
        if ((i + side) % 2 === 0) cyanPins.setMatrixAt(ci++, dummy.matrix);
        else amberPins.setMatrixAt(ai++, dummy.matrix);
      }
    }
    chipGroup.add(cyanPins, amberPins);

    // Vertical glowing bond-wire/TSV pillars (inspired by image_48ace7.jpg)
    const pillarMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending });
    const pillarTipMat = new THREE.SpriteMaterial({ map: cyanGlowTex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const pillarGroup = new THREE.Group();
    for (let i = 0; i < (isMobile ? 16 : 30); i++) {
      const side = i % 4;
      const spread = (Math.random() - 0.5) * 4.2;
      const h = 0.9 + Math.random() * 1.9;
      const px = side < 2 ? spread : (side === 2 ? 2.15 : -2.15);
      const pz = side < 2 ? (side === 0 ? 2.15 : -2.15) : spread;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, h, 5), pillarMat);
      bar.position.set(px, 0.5 + h / 2, pz);
      pillarGroup.add(bar);
      const tip = new THREE.Sprite(pillarTipMat);
      tip.scale.set(0.32, 0.32, 1);
      tip.position.set(px, 0.5 + h, pz);
      pillarGroup.add(tip);
    }
    chipGroup.add(pillarGroup);

    // LAYER 5: Radiating 3D PCB Routing Traces + Moving Energy Pulses
    const pulseDots = [];
    const traceLineMat = new THREE.LineBasicMaterial({ color: 0x00c8ff, transparent: true, opacity: 0.55 });
    const traceAmberMat = new THREE.LineBasicMaterial({ color: 0x287bff, transparent: true, opacity: 0.45 });
    const pulseGeo = new THREE.SphereGeometry(0.095, 6, 6);
    const pulseCyanMat = new THREE.MeshBasicMaterial({ color: 0x67f8ff });
    const pulseAmberMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    for (let t = 0; t < CFG.traces; t++) {
      const dir = t % 4;
      const lane = ((Math.floor(t / 4) - (CFG.traces / 8)) * 0.48);
      const len = 11 + (t % 5) * 2.6;
      const bend = 4.6 + (t % 4) * 1.3;
      const shift = lane * 0.9;
      const pts = [];
      if (dir === 0) {
        pts.push(new THREE.Vector3(lane, -0.18, 3.3), new THREE.Vector3(lane, -0.18, bend), new THREE.Vector3(lane + shift * 0.5, -0.18, bend + 1.8), new THREE.Vector3(lane + shift * 0.5, -0.18, len));
      } else if (dir === 1) {
        pts.push(new THREE.Vector3(lane, -0.18, -3.3), new THREE.Vector3(lane, -0.18, -bend), new THREE.Vector3(lane + shift * 0.5, -0.18, -(bend + 1.8)), new THREE.Vector3(lane + shift * 0.5, -0.18, -len));
      } else if (dir === 2) {
        pts.push(new THREE.Vector3(3.3, -0.18, lane), new THREE.Vector3(bend, -0.18, lane), new THREE.Vector3(bend + 1.8, -0.18, lane + shift * 0.5), new THREE.Vector3(len, -0.18, lane + shift * 0.5));
      } else {
        pts.push(new THREE.Vector3(-3.3, -0.18, lane), new THREE.Vector3(-bend, -0.18, lane), new THREE.Vector3(-(bend + 1.8), -0.18, lane + shift * 0.5), new THREE.Vector3(-len, -0.18, lane + shift * 0.5));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      chipGroup.add(new THREE.Line(lineGeo, t % 3 === 0 ? traceAmberMat : traceLineMat));

      // Attach moving pulse packet along every other trace
      if (t % 2 === 0) {
        const isAmber = t % 6 === 0;
        const dot = new THREE.Mesh(pulseGeo, isAmber ? pulseAmberMat : pulseCyanMat);
        chipGroup.add(dot);
        pulseDots.push({
          mesh: dot,
          curve: new THREE.CatmullRomCurve3(pts),
          offset: Math.random(),
          speed: 0.16 + Math.random() * 0.22
        });
      }
    }

    // LAYER 2 (Satellite): Floating 3D microchips at varied depths
    const satellites = [];
    const satGeo = new THREE.BoxGeometry(1.5, 0.24, 1.5);
    const satTopGeo = new THREE.BoxGeometry(1.18, 0.14, 1.18);
    for (let i = 0; i < CFG.chips; i++) {
      const sg = new THREE.Group();
      const base = new THREE.Mesh(satGeo, subMat);
      const top = new THREE.Mesh(satTopGeo, dieMat);
      top.position.y = 0.16;
      sg.add(base, top);
      const angle = (i / CFG.chips) * Math.PI * 2 + 0.5;
      const dist = 9.5 + (i % 3) * 3.4;
      sg.position.set(Math.cos(angle) * dist, 1.8 + Math.sin(i * 2.1) * 3.1, Math.sin(angle) * dist - 2.0);
      sg.scale.setScalar(0.7 + (i % 3) * 0.28);
      sg.rotation.set(0.15 * (i % 2), angle, 0.08);
      scene.add(sg);
      satellites.push({ group: sg, baseY: sg.position.y, phase: i * 1.4, rotSpd: 0.12 + (i % 3) * 0.05 });
    }

    // LAYER 3: Layered Oscillating 3D Signal Waveforms (inspired by image_48ac67.jpg)
    const waveStrands = [];
    const waveSegs = isMobile ? 64 : 110;
    const strandCount = isMobile ? 3 : 5;
    for (let s = 0; s < strandCount; s++) {
      const pos = new Float32Array(waveSegs * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const col = s % 2 === 0 ? 0x00f0ff : 0x38bdf8;
      const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.34 + (s === 0 ? 0.45 : 0.16), blending: THREE.AdditiveBlending });
      const line = new THREE.Line(geo, mat);
      line.position.set(PRESET === "hero" ? -1.5 : 0, -0.6 + s * 0.14, PRESET === "hero" ? 5.6 - s * 0.38 : 4.2 - s * 0.3);
      line.rotation.y = 0.26;
      scene.add(line);
      waveStrands.push({ geo, phase: s * 0.55, freq: 0.48 + s * 0.04, amp: CFG.waveAmp * (0.85 + s * 0.1) });
    }

    // LAYER 4: Controlled Branching Electrical Energy Arcs (inspired by image_48acc7.jpg)
    const arcs = [];
    const arcMat = new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    for (let a = 0; a < CFG.arcs; a++) {
      const pts = Array.from({ length: 12 }, () => new THREE.Vector3());
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = arcMat.clone();
      const line = new THREE.Line(geo, mat);
      chipGroup.add(line);
      arcs.push({ line, geo, mat, nextAt: Math.random() * 2.5, life: 0, dur: 0.38 });
    }

    function regenerateArc(arc) {
      const arr = arc.geo.attributes.position.array;
      const startX = (Math.random() - 0.5) * 2.1;
      const startZ = (Math.random() - 0.5) * 2.1;
      const topX = startX + (Math.random() - 0.5) * 4.5;
      const topZ = startZ + (Math.random() - 0.5) * 3.8;
      const topY = 5.4 + Math.random() * 2.6;
      for (let i = 0; i < 12; i++) {
        const f = i / 11;
        const j = (1 - Math.abs(f - 0.5) * 1.4) * 0.65;
        arr[i * 3] = startX + (topX - startX) * f + (i === 0 ? 0 : (Math.random() - 0.5) * j);
        arr[i * 3 + 1] = 0.65 + (topY - 0.65) * f;
        arr[i * 3 + 2] = startZ + (topZ - startZ) * f + (i === 0 ? 0 : (Math.random() - 0.5) * j);
      }
      arc.geo.attributes.position.needsUpdate = true;
    }

    // LAYER 1: Restrained Depth Bokeh Particles (cyan + subtle amber)
    const pPositions = new Float32Array(CFG.particles * 3);
    const pColors = new Float32Array(CFG.particles * 3);
    for (let i = 0; i < CFG.particles; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 42;
      pPositions[i * 3 + 1] = (Math.random() - 0.25) * 16;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
      const isWarm = Math.random() < 0.16;
      pColors[i * 3] = isWarm ? 0.96 : 0.05;
      pColors[i * 3 + 1] = isWarm ? 0.68 : 0.85;
      pColors[i * 3 + 2] = isWarm ? 0.26 : 1.0;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: isMobile ? 0.22 : 0.28,
      map: amberGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    scene.add(new THREE.Points(pGeo, pMat));

    // Smooth mouse parallax
    let mx = 0, my = 0, tx = 0, ty = 0;
    if (!isMobile) {
      window.addEventListener("mousemove", (e) => {
        tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    // Resize handling
    function onResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener("resize", onResize, { passive: true });

    // Visibility pause to save GPU when tab is hidden
    let paused = false;
    document.addEventListener("visibilitychange", () => {
      paused = document.hidden;
    });

    // React cleanly to theme toggle
    const obs = new MutationObserver(() => {
      const light = isLight();
      host.style.display = light ? "none" : "block";
      document.body.classList.toggle("has-3d-bg", !light);
      paused = light || document.hidden;
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // Animation loop
    let last = performance.now();
    let tAcc = 0;
    function animate(now) {
      window.requestAnimationFrame(animate);
      if (paused) { last = now; return; }
      const dt = Math.min((now - last) / 1000, 0.05) * CFG.speed;
      last = now;
      tAcc += dt;

      // Gentle mouse-driven camera drift
      mx += (tx - mx) * 0.04;
      my += (ty - my) * 0.04;
      camera.position.x = 11.2 + Math.sin(tAcc * 0.14) * 1.4 + mx * 2.2;
      camera.position.y = 8.6 + Math.cos(tAcc * 0.11) * 0.65 - my * 1.1;
      camera.position.z = 17.5 + Math.cos(tAcc * 0.09) * 1.2;
      camera.lookAt(PRESET === "hero" ? 1.8 : 0, -0.3, 0);

      // Slow main chip float & subtle glow breathing
      chipGroup.position.y = (PRESET === "hero" ? -0.35 : -0.8) + Math.sin(tAcc * 0.7) * 0.18;
      chipGroup.rotation.y = Math.sin(tAcc * 0.16) * 0.12;
      coreGlowLight.intensity = 2.9 + Math.sin(tAcc * 2.2) * 0.55;
      haloMat.opacity = 0.62 + Math.sin(tAcc * 1.9) * 0.12;

      // Floating satellite chips
      satellites.forEach((s) => {
        s.group.position.y = s.baseY + Math.sin(tAcc * 0.85 + s.phase) * 0.42;
        s.group.rotation.y += dt * s.rotSpd;
      });

      // Moving energy pulses along PCB traces
      pulseDots.forEach((p) => {
        const u = (tAcc * p.speed + p.offset) % 1;
        p.curve.getPointAt(u, p.mesh.position);
        p.mesh.position.y = -0.14;
      });

      // Oscillating 3D signal waveforms
      waveStrands.forEach((w) => {
        const arr = w.geo.attributes.position.array;
        for (let i = 0; i < waveSegs; i++) {
          const x = (i / (waveSegs - 1) - 0.5) * 26;
          const env = Math.sin((i / (waveSegs - 1)) * Math.PI);
          const y = Math.sin(x * w.freq - tAcc * 2.1 + w.phase) * w.amp * (0.45 + 0.75 * env)
                  + Math.sin(x * 1.15 - tAcc * 3.1 + w.phase) * 0.14 * w.amp;
          arr[i * 3] = x;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = 0;
        }
        w.geo.attributes.position.needsUpdate = true;
      });

      // Controlled intermittent electrical arcs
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
