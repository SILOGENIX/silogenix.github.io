/**
 * Silogenix V3 — Interactive Visual Engineering Labs
 * 8.1 CMOS VTC & Noise Margins | 8.3 Clock & Reset | 8.6 DFT Scan & SA Faults | 8.7 Educational 5-Stage CPU Pipeline
 */
(function () {
  "use strict";

  const tabBtns = document.querySelectorAll("[data-lab-tab]");
  const panels = {
    cmos: document.getElementById("lab-panel-cmos"),
    clkrst: document.getElementById("lab-panel-clkrst"),
    dft: document.getElementById("lab-panel-dft"),
    cpu: document.getElementById("lab-panel-cpu")
  };
  if (!tabBtns.length || !panels.cmos) return;

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.labTab;
      tabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      Object.entries(panels).forEach(([k, p]) => {
        if (p) p.classList.toggle("hidden", k !== target);
      });
    });
  });

  // =========================================================================
  // 8.1 SEMICONDUCTOR & CMOS INVERTER VTC LAB
  // =========================================================================
  const vinSlider = document.getElementById("cmos-vin");
  const vinValEl = document.getElementById("cmos-vin-val");
  const ratioSel = document.getElementById("cmos-ratio");
  const techSel = document.getElementById("cmos-tech");
  const alphaSlider = document.getElementById("cmos-alpha");
  const alphaValEl = document.getElementById("cmos-alpha-val");
  const cmosStatus = document.getElementById("cmos-status");
  const cmosMetrics = document.getElementById("cmos-metrics");
  const cmosTransSvg = document.getElementById("cmos-trans-svg");
  const cmosVtcSvg = document.getElementById("cmos-vtc-svg");
  const cmosFinSvg = document.getElementById("cmos-fin-svg");

  const TECH_PROFILES = {
    planar: { name: "Planar Bulk CMOS (28nm)", vdd: 1.0, capPf: 1.0, freqGhz: 1.2, leakUw: 28, sides: 1, dibl: "High DIBL / Subthreshold Tail" },
    finfet: { name: "FinFET Tri-Gate (5nm)", vdd: 0.75, capPf: 0.62, freqGhz: 2.4, leakUw: 9, sides: 3, dibl: "3-Sided Gate Control (Low Leakage)" },
    gaafet: { name: "GAAFET Nanosheet (2nm)", vdd: 0.65, capPf: 0.48, freqGhz: 3.1, leakUw: 4, sides: 4, dibl: "4-Sided All-Around Electrostatic Wrap" }
  };

  function evalCmosVout(vin, betaRatio) {
    // Smooth tanh conceptual CMOS inverter transfer curve centered around Vth_inv
    const vdd = 1.0;
    const vthInv = 0.42 + (betaRatio - 1.0) * 0.04;
    const gain = 14;
    return vdd / (1 + Math.exp(gain * (vin - vthInv)));
  }

  function renderCmosLab() {
    if (!vinSlider || !cmosTransSvg || !cmosVtcSvg) return;
    const vin = parseFloat(vinSlider.value) || 0;
    const ratio = parseFloat(ratioSel ? ratioSel.value : "2.2") || 2.2;
    const techKey = techSel ? techSel.value : "finfet";
    const tech = TECH_PROFILES[techKey] || TECH_PROFILES.finfet;
    const alpha = parseFloat(alphaSlider ? alphaSlider.value : "0.35") || 0.35;
    if (vinValEl) vinValEl.textContent = `${vin.toFixed(2)} V`;
    if (alphaValEl) alphaValEl.textContent = alpha.toFixed(2);

    const vdd = 1.0;
    const vthN = 0.28;
    const vthP = 0.28;
    const vout = evalCmosVout(vin, ratio);
    const nmosState = vin < vthN ? "CUTOFF (OFF)" : (vout < vin - vthN ? "LINEAR" : "SATURATION");
    const pmosState = (vdd - vin) < vthP ? "CUTOFF (OFF)" : ((vdd - vout) < (vdd - vin - vthP) ? "LINEAR" : "SATURATION");
    const isCrowbar = vin >= vthN && vin <= (vdd - vthP);

    // Conceptual Noise Margins (|dVout/dVin| = 1 thresholds) & Dynamic/Leakage Power Model
    const vthInv = 0.42 + (ratio - 1.0) * 0.04;
    const vil = Math.max(0.05, vthInv - 0.177);
    const vih = Math.min(0.95, vthInv + 0.177);
    const nmL = Math.max(0, vil - evalCmosVout(vih, ratio));
    const nmH = Math.max(0, evalCmosVout(vil, ratio) - vih);
    const pDynMw = alpha * tech.capPf * tech.vdd * tech.vdd * tech.freqGhz * 1.0;
    const pLeakMw = (tech.leakUw * tech.vdd) / 1000;

    if (cmosStatus) {
      cmosStatus.className = isCrowbar ? "sim-status warn" : "sim-status ok";
      cmosStatus.textContent = isCrowbar
        ? `Transition Region (Vin=${vin.toFixed(2)}V): BOTH NMOS (${nmosState}) & PMOS (${pmosState}) conduct momentarily -> Vout=${vout.toFixed(2)}V (short-circuit current I_sc!).`
        : `Static CMOS Logic State: NMOS=${nmosState}, PMOS=${pmosState} -> Zero steady current -> Vout=${vout.toFixed(2)}V (${vout > 0.5 ? "LOGIC 1" : "LOGIC 0"}).`;
    }
    if (cmosMetrics) {
      cmosMetrics.innerHTML = `<strong>Noise Margins &amp; Power Breakdown (${tech.name}, Conceptual Model):</strong> `
        + `<code>V_IL=${vil.toFixed(2)}V</code> | <code>V_IH=${vih.toFixed(2)}V</code> | `
        + `<code>NM_L=${nmL.toFixed(2)}V</code> | <code>NM_H=${nmH.toFixed(2)}V</code> &bull; `
        + `<code>P_dyn = &alpha;&middot;C&middot;V_DD&sup2;&middot;f = ${pDynMw.toFixed(3)} mW/gate</code> | `
        + `<code>P_leak = I_off&middot;V_DD = ${(pLeakMw * 1000).toFixed(1)} &mu;W/block</code>`;
    }

    const pCol = pmosState === "CUTOFF (OFF)" ? "#64748B" : "#9B87F5";
    const nCol = nmosState === "CUTOFF (OFF)" ? "#64748B" : "#00FF66";

    cmosTransSvg.innerHTML = `<svg viewBox="0 0 380 230" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
      <line x1="120" y1="22" x2="260" y2="22" stroke="#F87171" stroke-width="2.5"/>
      <text x="190" y="15" fill="#F87171" font-size="9" font-weight="700" text-anchor="middle">VDD = 1.00 V</text>
      <line x1="190" y1="22" x2="190" y2="48" stroke="${pCol}" stroke-width="2.4" class="${pmosState !== "CUTOFF (OFF)" ? "vx-flow-wire" : ""}"/>
      <rect x="135" y="48" width="110" height="44" rx="7" fill="#17263A" stroke="${pCol}" stroke-width="2"/>
      <text x="190" y="67" fill="${pCol}" font-size="9.5" font-weight="700" text-anchor="middle">PMOS (Wp=${ratio.toFixed(1)}x)</text>
      <text x="190" y="83" fill="#F1F5F9" font-size="8" text-anchor="middle">${pmosState}</text>
      <line x1="190" y1="92" x2="190" y2="132" stroke="#22C5E5" stroke-width="2.4"/>
      <line x1="190" y1="112" x2="310" y2="112" stroke="#22C5E5" stroke-width="2.5"/>
      <circle cx="190" cy="112" r="4" fill="#22C5E5"/>
      <rect x="275" y="96" width="92" height="32" rx="6" fill="#0D261C" stroke="#22C5E5"/>
      <text x="321" y="116" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">Vout=${vout.toFixed(2)}V</text>
      <rect x="135" y="132" width="110" height="44" rx="7" fill="#111D2E" stroke="${nCol}" stroke-width="2"/>
      <text x="190" y="151" fill="${nCol}" font-size="9.5" font-weight="700" text-anchor="middle">NMOS (Wn=1.0x)</text>
      <text x="190" y="167" fill="#F1F5F9" font-size="8" text-anchor="middle">${nmosState}</text>
      <line x1="190" y1="176" x2="190" y2="205" stroke="${nCol}" stroke-width="2.4" class="${nmosState !== "CUTOFF (OFF)" ? "vx-flow-wire" : ""}"/>
      <line x1="120" y1="205" x2="260" y2="205" stroke="#64748B" stroke-width="2.5"/>
      <text x="190" y="220" fill="#9AAABD" font-size="9" text-anchor="middle">GND = 0.00 V</text>
      <line x1="20" y1="112" x2="135" y2="112" stroke="#F5B942" stroke-width="2"/>
      <text x="68" y="104" fill="#F5B942" font-size="9" font-weight="700" text-anchor="middle">Vin=${vin.toFixed(2)}V</text>
    </svg>`;

    let pts = [];
    for (let i = 0; i <= 40; i++) {
      const vx = i / 40;
      const vy = evalCmosVout(vx, ratio);
      const sx = 46 + vx * 290;
      const sy = 195 - vy * 160;
      pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    const cx = 46 + vin * 290;
    const cy = 195 - vout * 160;
    cmosVtcSvg.innerHTML = `<svg viewBox="0 0 380 230" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
      <line x1="46" y1="30" x2="46" y2="195" stroke="#475569" stroke-width="1.5"/>
      <line x1="46" y1="195" x2="346" y2="195" stroke="#475569" stroke-width="1.5"/>
      <rect x="46" y="35" width="${(vil * 290).toFixed(1)}" height="160" fill="rgba(0,255,102,0.06)"/>
      <text x="${(46 + vil * 145).toFixed(1)}" y="26" fill="#00FF66" font-size="7.5" text-anchor="middle">NM_L=${nmL.toFixed(2)}V</text>
      <rect x="${(46 + vih * 290).toFixed(1)}" y="35" width="${((1 - vih) * 290).toFixed(1)}" height="160" fill="rgba(155,135,245,0.06)"/>
      <text x="${(46 + (vih + 1) * 145).toFixed(1)}" y="26" fill="#9B87F5" font-size="7.5" text-anchor="middle">NM_H=${nmH.toFixed(2)}V</text>
      <polyline points="${pts.join(" ")}" fill="none" stroke="#22C5E5" stroke-width="2.5"/>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5" fill="#FACC15" stroke="#000" stroke-width="1.2"/>
      <text x="190" y="216" fill="#9AAABD" font-size="8.5" text-anchor="middle">Vin (0 &rarr; 1.0 V)  |  Live Op Point: (${vin.toFixed(2)}V, ${vout.toFixed(2)}V)</text>
    </svg>`;

    if (cmosFinSvg) {
      cmosFinSvg.innerHTML = `<svg viewBox="0 0 680 140" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <rect x="14" y="16" width="196" height="108" rx="7" fill="${techKey === "planar" ? "rgba(34,197,229,0.12)" : "#111D2E"}" stroke="${techKey === "planar" ? "#22C5E5" : "#28384C"}" stroke-width="${techKey === "planar" ? "2" : "1"}"/>
        <text x="112" y="34" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">Planar Bulk (28nm)</text>
        <rect x="64" y="54" width="96" height="14" rx="2" fill="#F5B942"/><text x="112" y="64" fill="#0B1220" font-size="7.5" font-weight="700" text-anchor="middle">TOP GATE (1-SIDE)</text>
        <rect x="64" y="70" width="96" height="22" rx="2" fill="#17263A" stroke="#64748B"/><text x="112" y="84" fill="#9AAABD" font-size="7.5" text-anchor="middle">Si Channel</text>
        <text x="112" y="112" fill="#F87171" font-size="7.5" text-anchor="middle">Higher I_off / DIBL below 20nm</text>

        <rect x="242" y="16" width="196" height="108" rx="7" fill="${techKey === "finfet" ? "rgba(34,197,229,0.12)" : "#111D2E"}" stroke="${techKey === "finfet" ? "#22C5E5" : "#28384C"}" stroke-width="${techKey === "finfet" ? "2" : "1"}"/>
        <text x="340" y="34" fill="#9B87F5" font-size="9" font-weight="700" text-anchor="middle">FinFET Tri-Gate (5nm)</text>
        <path d="M 304 94 V 50 H 376 V 94" fill="none" stroke="#F5B942" stroke-width="8"/>
        <rect x="322" y="58" width="36" height="36" rx="2" fill="#17263A" stroke="#22C5E5"/><text x="340" y="79" fill="#F1F5F9" font-size="7.5" text-anchor="middle">FIN</text>
        <text x="340" y="112" fill="#00FF66" font-size="7.5" text-anchor="middle">3-Sided Gate Control (Quantized W)</text>

        <rect x="470" y="16" width="196" height="108" rx="7" fill="${techKey === "gaafet" ? "rgba(34,197,229,0.12)" : "#111D2E"}" stroke="${techKey === "gaafet" ? "#22C5E5" : "#28384C"}" stroke-width="${techKey === "gaafet" ? "2" : "1"}"/>
        <text x="568" y="34" fill="#00FF66" font-size="9" font-weight="700" text-anchor="middle">GAAFET Nanosheet (2nm)</text>
        <rect x="520" y="48" width="96" height="48" rx="6" fill="rgba(245,185,66,0.22)" stroke="#F5B942" stroke-width="1.6"/>
        <rect x="534" y="54" width="68" height="10" rx="2" fill="#22C5E5"/>
        <rect x="534" y="69" width="68" height="10" rx="2" fill="#22C5E5"/>
        <rect x="534" y="82" width="68" height="10" rx="2" fill="#22C5E5"/>
        <text x="568" y="112" fill="#00FF66" font-size="7.5" text-anchor="middle">4-Sided Wrap &amp; Tunable Sheet Width</text>
      </svg>`;
    }
  }

  if (vinSlider) vinSlider.addEventListener("input", renderCmosLab);
  if (ratioSel) ratioSel.addEventListener("change", renderCmosLab);
  if (techSel) techSel.addEventListener("change", renderCmosLab);
  if (alphaSlider) alphaSlider.addEventListener("input", renderCmosLab);
  function initLabs() {
    try {
      renderCmosLab();
    } catch (err) {
      if (cmosStatus) {
        cmosStatus.className = "sim-status err";
        cmosStatus.innerHTML = `Labs Initialization Error: ${err.message} <button type="button" id="labs-retry-btn" class="btn btn-sm btn-ghost" style="margin-left:0.5rem;">Retry</button>`;
        const rb = document.getElementById("labs-retry-btn");
        if (rb) rb.addEventListener("click", initLabs);
      }
    }
  }
  initLabs();

  // =========================================================================
  // 8.3 CLOCK & RESET ARCHITECTURE LAB (Synchronized Controls + Waveform)
  // =========================================================================
  const crModeSel = document.getElementById("cr-mode");
  const crSpeedSel = document.getElementById("cr-speed");
  const crPlay = document.getElementById("cr-play");
  const crPause = document.getElementById("cr-pause");
  const crStep = document.getElementById("cr-step");
  const crReset = document.getElementById("cr-reset");
  const crStatus = document.getElementById("cr-status");
  const crSvg = document.getElementById("cr-svg");
  const crWave = document.getElementById("cr-wave");

  let crCycle = 0;
  let crTimer = null;
  const CR_TRACES = {
    safe_mux: {
      note: "Break-before-make cross-coupled negedge mux: !en1 gates clk0 leg & !en0 gates clk1 leg on falling edges (a standalone 2-FF sync on sel alone is NOT glitch-free!).",
      signals: [{ name: "clk0", width: 1 }, { name: "clk1", width: 1 }, { name: "sel", width: 1 }, { name: "en0", width: 1 }, { name: "en1", width: 1 }, { name: "clk_out", width: 1 }],
      timeline: [
        { time: 0,  values: { clk0: 0, clk1: 1, sel: 0, en0: 1, en1: 0, clk_out: 0 } },
        { time: 10, values: { clk0: 1, clk1: 0, sel: 0, en0: 1, en1: 0, clk_out: 1 } },
        { time: 20, values: { clk0: 0, clk1: 1, sel: 1, en0: 0, en1: 0, clk_out: 0 } },
        { time: 30, values: { clk0: 1, clk1: 0, sel: 1, en0: 0, en1: 1, clk_out: 0 } },
        { time: 40, values: { clk0: 0, clk1: 1, sel: 1, en0: 0, en1: 1, clk_out: 1 } },
        { time: 50, values: { clk0: 1, clk1: 0, sel: 1, en0: 0, en1: 1, clk_out: 0 } }
      ]
    },
    bad_mux: {
      note: "DANGER: Switching raw `sel ? clk1 : clk0` while clk0=1 chops pulse -> X/runt glitch Hazard!",
      signals: [{ name: "clk0", width: 1 }, { name: "sel", width: 1 }, { name: "clk1", width: 1 }, { name: "clk_out", width: 1 }],
      timeline: [
        { time: 0, values: { clk0: 0, sel: 0, clk1: 1, clk_out: 0 } },
        { time: 10, values: { clk0: 1, sel: 0, clk1: 0, clk_out: 1 } },
        { time: 15, values: { clk0: 1, sel: 1, clk1: 0, clk_out: "X" } },
        { time: 25, values: { clk0: 0, sel: 1, clk1: 1, clk_out: 1 } },
        { time: 35, values: { clk0: 1, sel: 1, clk1: 0, clk_out: 0 } }
      ]
    },
    icg: {
      note: "Latch-based ICG captures (en | scan_en) during !clk low window so AND output never glitches.",
      signals: [{ name: "clk", width: 1 }, { name: "en", width: 1 }, { name: "en_lat", width: 1 }, { name: "gclk", width: 1 }],
      timeline: [
        { time: 0, values: { clk: 0, en: 0, en_lat: 0, gclk: 0 } },
        { time: 10, values: { clk: 1, en: 1, en_lat: 0, gclk: 0 } },
        { time: 20, values: { clk: 0, en: 1, en_lat: 1, gclk: 0 } },
        { time: 30, values: { clk: 1, en: 1, en_lat: 1, gclk: 1 } },
        { time: 40, values: { clk: 0, en: 0, en_lat: 0, gclk: 0 } }
      ]
    },
    aasd: {
      note: "Reset Synchronizer (distinct from clock muxes): Async assert (ext_rst_n=0 clears flops immediately even if clk stops); Sync deassert releases rst_sync_n after 2 posedge clk cycles.",
      signals: [{ name: "clk", width: 1 }, { name: "ext_rst_n", width: 1 }, { name: "rff1", width: 1 }, { name: "rst_sync_n", width: 1 }],
      timeline: [
        { time: 0, values: { clk: 0, ext_rst_n: 0, rff1: 0, rst_sync_n: 0 } },
        { time: 10, values: { clk: 1, ext_rst_n: 0, rff1: 0, rst_sync_n: 0 } },
        { time: 15, values: { clk: 0, ext_rst_n: 1, rff1: 0, rst_sync_n: 0 } },
        { time: 20, values: { clk: 1, ext_rst_n: 1, rff1: 1, rst_sync_n: 0 } },
        { time: 25, values: { clk: 0, ext_rst_n: 1, rff1: 1, rst_sync_n: 0 } },
        { time: 30, values: { clk: 1, ext_rst_n: 1, rff1: 1, rst_sync_n: 1 } }
      ]
    }
  };

  function renderCrLab() {
    const mode = crModeSel ? crModeSel.value : "safe_mux";
    const sc = CR_TRACES[mode] || CR_TRACES.safe_mux;
    const tl = sc.timeline;
    const pt = tl[crCycle % tl.length];
    const isErr = pt.values.clk_out === "X";
    if (crStatus) {
      crStatus.className = mode === "bad_mux" ? "sim-status err" : "sim-status ok";
      crStatus.textContent = `t=${pt.time}ns — ${sc.note}`;
    }
    if (crSvg) {
      const col = isErr ? "#F87171" : "#00FF66";
      const valPairs = Object.entries(pt.values).map(([k, v]) => `${k}=${v}`).join("  |  ");
      let archSvg = "";
      if (mode === "safe_mux") {
        archSvg = `
          <rect x="16" y="16" width="166" height="44" rx="7" fill="#17263A" stroke="#22C5E5" stroke-width="1.6"/>
          <text x="99" y="34" fill="#22C5E5" font-size="8.4" font-weight="700" text-anchor="middle">clk0 Negedge Sync (~sel &amp; ~en1)</text>
          <text x="99" y="49" fill="#9AAABD" font-size="7.6" text-anchor="middle">en0=${pt.values.en0} (AND w/ clk0)</text>
          <rect x="16" y="72" width="166" height="44" rx="7" fill="#17263A" stroke="#F5B942" stroke-width="1.6"/>
          <text x="99" y="90" fill="#F5B942" font-size="8.4" font-weight="700" text-anchor="middle">clk1 Negedge Sync (sel &amp; ~en0)</text>
          <text x="99" y="105" fill="#9AAABD" font-size="7.6" text-anchor="middle">en1=${pt.values.en1} (AND w/ clk1)</text>
          <line x1="182" y1="38" x2="232" y2="58" stroke="#22C5E5" stroke-width="1.8" class="vx-flow-wire"/>
          <line x1="182" y1="94" x2="232" y2="74" stroke="#F5B942" stroke-width="1.8" class="vx-flow-wire"/>
          <rect x="232" y="36" width="132" height="58" rx="8" fill="#111D2E" stroke="${col}" stroke-width="1.9"/>
          <text x="298" y="59" fill="${col}" font-size="9.5" font-weight="700" text-anchor="middle">(clk0&amp;en0)|(clk1&amp;en1)</text>
          <text x="298" y="78" fill="#F1F5F9" font-size="8" text-anchor="middle">Zero Slivers • clk_out=${pt.values.clk_out}</text>`;
      } else if (mode === "bad_mux") {
        archSvg = `
          <rect x="20" y="24" width="128" height="76" rx="8" fill="#17263A" stroke="#F87171" stroke-width="1.7"/>
          <text x="84" y="54" fill="#F87171" font-size="9" font-weight="700" text-anchor="middle">RAW COMBO MUX</text>
          <text x="84" y="74" fill="#9AAABD" font-size="7.8" text-anchor="middle">assign clk_out = sel ? clk1 : clk0</text>
          <line x1="148" y1="62" x2="220" y2="62" stroke="${col}" stroke-width="2.2" class="${isErr ? "vx-warn-pulse" : "vx-flow-wire"}"/>
          <rect x="220" y="24" width="140" height="76" rx="8" fill="#111D2E" stroke="${col}" stroke-width="2"/>
          <text x="290" y="54" fill="${col}" font-size="9.5" font-weight="700" text-anchor="middle">${isErr ? "GLITCH HAZARD (X)" : "UNSAFE PASS"}</text>
          <text x="290" y="74" fill="#F1F5F9" font-size="8" text-anchor="middle">sel=${pt.values.sel} while clk0=${pt.values.clk0}</text>`;
      } else if (mode === "icg") {
        archSvg = `
          <rect x="18" y="24" width="138" height="76" rx="8" fill="#17263A" stroke="#22C5E5" stroke-width="1.7"/>
          <text x="87" y="52" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">!clk Level Latch</text>
          <text x="87" y="72" fill="#9AAABD" font-size="7.8" text-anchor="middle">en_lat=${pt.values.en_lat} (en|scan_en)</text>
          <line x1="156" y1="62" x2="224" y2="62" stroke="${col}" stroke-width="2" class="vx-flow-wire"/>
          <rect x="224" y="24" width="136" height="76" rx="8" fill="#111D2E" stroke="${col}" stroke-width="2"/>
          <text x="292" y="52" fill="${col}" font-size="9.5" font-weight="700" text-anchor="middle">AND Gate (clk &amp; en_lat)</text>
          <text x="292" y="72" fill="#F1F5F9" font-size="8" text-anchor="middle">gclk=${pt.values.gclk} (Clean Pulse)</text>`;
      } else {
        archSvg = `
          <rect x="18" y="24" width="144" height="76" rx="8" fill="#17263A" stroke="#F5B942" stroke-width="1.7"/>
          <text x="90" y="52" fill="#F5B942" font-size="9" font-weight="700" text-anchor="middle">AASD Reset Tree</text>
          <text x="90" y="72" fill="#9AAABD" font-size="7.8" text-anchor="middle">Async clr (D=1'b1) rff1=${pt.values.rff1}</text>
          <line x1="162" y1="62" x2="224" y2="62" stroke="${col}" stroke-width="2" class="vx-flow-wire"/>
          <rect x="224" y="24" width="136" height="76" rx="8" fill="#111D2E" stroke="${col}" stroke-width="2"/>
          <text x="292" y="52" fill="${col}" font-size="9.5" font-weight="700" text-anchor="middle">2-FF Sync Release</text>
          <text x="292" y="72" fill="#F1F5F9" font-size="8" text-anchor="middle">rst_sync_n=${pt.values.rst_sync_n}</text>`;
      }
      crSvg.innerHTML = `<svg viewBox="0 0 380 200" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        ${archSvg}
        <rect x="20" y="130" width="340" height="50" rx="6" fill="#0B1220" stroke="#28384C"/>
        <text x="190" y="160" fill="#FACC15" font-size="8" text-anchor="middle">${valPairs}</text>
      </svg>`;
    }
    if (crWave && window.SilogenixWave) {
      window.SilogenixWave.render(crWave, { signals: sc.signals, timeline: tl, endTime: tl[tl.length - 1].time + 10 }, { illustrative: true, cursorTime: pt.time });
    }
  }

  function stopCr() { clearInterval(crTimer); crTimer = null; if (crPlay) crPlay.disabled = false; if (crPause) crPause.disabled = true; }
  if (crPlay) crPlay.addEventListener("click", () => { stopCr(); crPlay.disabled = true; if (crPause) crPause.disabled = false; crTimer = setInterval(() => { crCycle++; renderCrLab(); }, parseInt(crSpeedSel.value, 10) || 750); });
  if (crPause) crPause.addEventListener("click", stopCr);
  if (crStep) crStep.addEventListener("click", () => { stopCr(); crCycle++; renderCrLab(); });
  if (crReset) crReset.addEventListener("click", () => { stopCr(); crCycle = 0; renderCrLab(); });
  if (crModeSel) crModeSel.addEventListener("change", () => { stopCr(); crCycle = 0; renderCrLab(); });
  renderCrLab();

  // =========================================================================
  // 8.6 DFT SCAN-CHAIN & STUCK-AT FAULT LAB
  // =========================================================================
  const dftFaultSel = document.getElementById("dft-fault");
  const dftSpeedSel = document.getElementById("dft-speed");
  const dftPlay = document.getElementById("dft-play");
  const dftPause = document.getElementById("dft-pause");
  const dftStep = document.getElementById("dft-step");
  const dftReset = document.getElementById("dft-reset");
  const dftStatus = document.getElementById("dft-status");
  const dftSvg = document.getElementById("dft-svg");
  const dftWave = document.getElementById("dft-wave");

  let dftCycle = 0;
  let dftTimer = null;
  const DFT_SEQ = [
    { phase: "SHIFT-IN #1 (scan_en=1)", en: 1, si: 1, gold: [1, 0, 0, 0], sa0: [1, 0, 0, 0], sa1: [1, 0, 0, 0], so: { gold: 0, sa0: 0, sa1: 0 } },
    { phase: "SHIFT-IN #2 (scan_en=1)", en: 1, si: 1, gold: [1, 1, 0, 0], sa0: [1, 1, 0, 0], sa1: [1, 1, 0, 0], so: { gold: 0, sa0: 0, sa1: 0 } },
    { phase: "CAPTURE (scan_en=0)",     en: 0, si: 0, gold: [1, 1, 1, 0], sa0: [1, 0, 1, 0], sa1: [1, 1, 1, 1], so: { gold: 0, sa0: 0, sa1: 0 } },
    { phase: "SHIFT-OUT #1 -> ATE",     en: 1, si: 0, gold: [0, 1, 1, 1], sa0: [0, 1, 0, 1], sa1: [0, 1, 1, 1], so: { gold: 0, sa0: 0, sa1: 1 } }
  ];

  function renderDftLab() {
    const fault = dftFaultSel ? dftFaultSel.value : "none";
    const step = DFT_SEQ[dftCycle % DFT_SEQ.length];
    const vec = fault === "sa0" ? step.sa0 : fault === "sa1" ? step.sa1 : step.gold;
    const soVal = fault === "sa0" ? step.so.sa0 : fault === "sa1" ? step.so.sa1 : step.so.gold;
    const detected = fault !== "none" && (vec.join("") !== step.gold.join("") || soVal !== step.so.gold);

    if (dftStatus) {
      dftStatus.className = detected ? "sim-status err" : "sim-status ok";
      dftStatus.textContent = detected
        ? `FAULT DETECTED (${fault.toUpperCase()}): Observed scan vector [${vec.join("")}] differs from Golden [${step.gold.join("")}] during ${step.phase}!`
        : `${step.phase} • Scan Flops Q[3:0] = [${vec.join("")}]`;
    }
    if (dftSvg) {
      const cells = vec.map((bit, i) => {
        const diff = bit !== step.gold[i];
        const col = diff ? "#F87171" : (step.en ? "#22C5E5" : "#00FF66");
        return `<rect x="${24 + i * 86}" y="44" width="68" height="62" rx="7" fill="#17263A" stroke="${col}" stroke-width="2"/>
          <text x="${58 + i * 86}" y="68" fill="#F1F5F9" font-size="9.5" font-weight="700" text-anchor="middle">SDFF_${i}</text>
          <text x="${58 + i * 86}" y="90" fill="${col}" font-size="11" font-weight="700" text-anchor="middle">Q=${bit}</text>`;
      }).join("");
      dftSvg.innerHTML = `<svg viewBox="0 0 380 200" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <text x="190" y="24" fill="#F5B942" font-size="9" font-weight="700" text-anchor="middle">${step.phase}</text>
        ${cells}
        <text x="190" y="148" fill="#9AAABD" font-size="8.2" text-anchor="middle">scan_en=${step.en} (${step.en ? "SHIFT SI->Q" : "FUNC CAPTURE"}) | Fault=${fault.toUpperCase()}</text>
        <text x="190" y="172" fill="${detected ? "#F87171" : "#00FF66"}" font-size="9" font-weight="700" text-anchor="middle">${detected ? "ATE MISMATCH DETECTED!" : "SCAN SIGNATURE CLEAN"}</text>
      </svg>`;
    }
    if (dftWave && window.SilogenixWave) {
      const tl = DFT_SEQ.map((s, i) => {
        const v = fault === "sa0" ? s.sa0 : fault === "sa1" ? s.sa1 : s.gold;
        return {
          time: i * 10,
          values: {
            scan_clk: i % 2,
            scan_en: s.en,
            q_bus: parseInt(v.join(""), 2),
            fault_det: (fault !== "none" && v.join("") !== s.gold.join("")) ? 1 : 0
          }
        };
      });
      window.SilogenixWave.render(dftWave, {
        signals: [{ name: "scan_clk", width: 1 }, { name: "scan_en", width: 1 }, { name: "q_bus", width: 4 }, { name: "fault_det", width: 1 }],
        timeline: tl,
        endTime: 40
      }, { illustrative: true, cursorTime: (dftCycle % DFT_SEQ.length) * 10 });
    }
  }

  function stopDft() { clearInterval(dftTimer); dftTimer = null; if (dftPlay) dftPlay.disabled = false; if (dftPause) dftPause.disabled = true; }
  if (dftPlay) dftPlay.addEventListener("click", () => { stopDft(); dftPlay.disabled = true; if (dftPause) dftPause.disabled = false; dftTimer = setInterval(() => { dftCycle++; renderDftLab(); }, parseInt(dftSpeedSel.value, 10) || 750); });
  if (dftPause) dftPause.addEventListener("click", stopDft);
  if (dftStep) dftStep.addEventListener("click", () => { stopDft(); dftCycle++; renderDftLab(); });
  if (dftReset) dftReset.addEventListener("click", () => { stopDft(); dftCycle = 0; renderDftLab(); });
  if (dftFaultSel) dftFaultSel.addEventListener("change", renderDftLab);
  renderDftLab();

  // =========================================================================
  // 8.7 EDUCATIONAL 5-STAGE PROCESSOR PIPELINE LAB
  // =========================================================================
  const cpuFwdChk = document.getElementById("cpu-fwd");
  const cpuSpeedSel = document.getElementById("cpu-speed");
  const cpuPlay = document.getElementById("cpu-play");
  const cpuPause = document.getElementById("cpu-pause");
  const cpuStep = document.getElementById("cpu-step");
  const cpuReset = document.getElementById("cpu-reset");
  const cpuStatus = document.getElementById("cpu-status");
  const cpuSvg = document.getElementById("cpu-svg");
  const cpuWave = document.getElementById("cpu-wave");

  let cpuCyc = 0;
  let cpuTimer = null;
  const CPU_PROGRAM = [
    { if: "ADD x3,x1,x2", id: "NOP",         ex: "NOP",         mem: "NOP",         wb: "NOP",         stall: 0, fwd: 0, alu: 0 },
    { if: "SUB x4,x3,x5", id: "ADD x3,x1,x2",ex: "NOP",         mem: "NOP",         wb: "NOP",         stall: 0, fwd: 0, alu: 0 },
    { if: "LW  x6,0(x1)", id: "SUB x4,x3,x5",ex: "ADD x3,x1,x2",mem: "NOP",         wb: "NOP",         stall: 0, fwd: 0, alu: 15 },
    { if: "BEQ x4,x0,+8", id: "LW  x6,0(x1)",ex: "SUB x4,x3,x5",mem: "ADD x3=15",   wb: "NOP",         stall: 0, fwd: 1, alu: 10 },
    { if: "ADD x7,x6,x1", id: "BEQ x4,x0,+8",ex: "LW  x6,0(x1)",mem: "SUB x4=10",   wb: "WB x3=15",    stall: 0, fwd: 0, alu: 100 }
  ];

  function renderCpuLab() {
    const fwdOn = cpuFwdChk ? cpuFwdChk.checked : true;
    const st = CPU_PROGRAM[cpuCyc % CPU_PROGRAM.length];
    const extraStall = !fwdOn && st.fwd ? 1 : st.stall;
    if (cpuStatus) {
      cpuStatus.className = extraStall ? "sim-status warn" : "sim-status ok";
      cpuStatus.textContent = `Cycle ${cpuCyc % CPU_PROGRAM.length} (Educational Model): EX=${st.ex} | ${fwdOn && st.fwd ? "EX/MEM -> EX Forwarding bypassed x3 RAW hazard without stall!" : (!fwdOn && st.fwd ? "Forwarding OFF -> Hazard Stall inserted!" : (st.stall ? "Load-Use / Branch Hazard active" : "Clean 5-stage pipeline advance"))}`;
    }
    if (cpuSvg) {
      const stages = [["IF", st.if, "#22C5E5"], ["ID", st.id, "#9B87F5"], ["EX", st.ex, "#F5B942"], ["MEM", st.mem, "#4EC9B0"], ["WB", st.wb, "#00FF66"]];
      const boxes = stages.map(([nm, txt, col], i) => {
        const x = 10 + i * 74;
        return `<rect x="${x}" y="38" width="66" height="84" rx="7" fill="#17263A" stroke="${col}" stroke-width="1.8"/>
          <text x="${x + 33}" y="58" fill="${col}" font-size="10" font-weight="700" text-anchor="middle">${nm}</text>
          <text x="${x + 33}" y="86" fill="#F1F5F9" font-size="7.1" text-anchor="middle">${txt.slice(0, 12)}</text>
          ${i < 4 ? `<line x1="${x + 66}" y1="80" x2="${x + 74}" y2="80" stroke="${col}" stroke-width="2" class="vx-flow-wire"/>` : ""}`;
      }).join("");
      const fwdArc = fwdOn && st.fwd
        ? `<path d="M 272 122 Q 230 155 190 122" fill="none" stroke="#FACC15" stroke-width="2" stroke-dasharray="4 3" class="vx-flow-wire"/><text x="230" y="164" fill="#FACC15" font-size="8.2" text-anchor="middle">EX/MEM -&gt; EX RAW Forwarding Active</text>`
        : `<text x="190" y="164" fill="#9AAABD" font-size="8.2" text-anchor="middle">ALU Result = ${st.alu}  |  Stall=${extraStall}</text>`;
      cpuSvg.innerHTML = `<svg viewBox="0 0 385 200" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        ${boxes}
        ${fwdArc}
      </svg>`;
    }
    if (cpuWave && window.SilogenixWave) {
      const tl = CPU_PROGRAM.map((p, i) => ({
        time: i * 10,
        values: {
          clk: i % 2,
          pc_idx: i * 4,
          alu_out: p.alu,
          fwd_bypass: (fwdOn && p.fwd) ? 1 : 0,
          stall: (!fwdOn && p.fwd) ? 1 : p.stall
        }
      }));
      window.SilogenixWave.render(cpuWave, {
        signals: [{ name: "clk", width: 1 }, { name: "pc_idx", width: 8 }, { name: "alu_out", width: 8 }, { name: "fwd_bypass", width: 1 }, { name: "stall", width: 1 }],
        timeline: tl,
        endTime: 50
      }, { illustrative: true, cursorTime: (cpuCyc % CPU_PROGRAM.length) * 10 });
    }
  }

  function stopCpu() { clearInterval(cpuTimer); cpuTimer = null; if (cpuPlay) cpuPlay.disabled = false; if (cpuPause) cpuPause.disabled = true; }
  if (cpuPlay) cpuPlay.addEventListener("click", () => { stopCpu(); cpuPlay.disabled = true; if (cpuPause) cpuPause.disabled = false; cpuTimer = setInterval(() => { cpuCyc++; renderCpuLab(); }, parseInt(cpuSpeedSel.value, 10) || 850); });
  if (cpuPause) cpuPause.addEventListener("click", stopCpu);
  if (cpuStep) cpuStep.addEventListener("click", () => { stopCpu(); cpuCyc++; renderCpuLab(); });
  if (cpuReset) cpuReset.addEventListener("click", () => { stopCpu(); cpuCyc = 0; renderCpuLab(); });
  if (cpuFwdChk) cpuFwdChk.addEventListener("change", renderCpuLab);
  renderCpuLab();
})();
