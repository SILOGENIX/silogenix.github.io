/**
 * Silogenix Timing (STA) — Interactive Setup/Hold calculator, visual launch/capture
 * path schematic, and timing waveform diagram.
 */
(function () {
  "use strict";

  const presetEl = document.getElementById("sta-preset");
  const resetBtn = document.getElementById("sta-reset");
  const resultsEl = document.getElementById("sta-results");
  const pathSvgEl = document.getElementById("sta-path-svg");
  const waveSvgEl = document.getElementById("sta-wave-svg");
  if (!resultsEl || !pathSvgEl || !waveSvgEl) return;

  const fmaxChip = document.getElementById("sta-fmax-chip");
  const skewHint = document.getElementById("sta-skew-hint");
  const verdictChip = document.getElementById("sta-verdict-chip");
  const statusEl = document.getElementById("sta-status");

  const inputs = {
    tclk:   document.getElementById("sta-tclk"),
    uncert: document.getElementById("sta-uncert"),
    tclk1:  document.getElementById("sta-tclk1"),
    tclk2:  document.getElementById("sta-tclk2"),
    tc2q:   document.getElementById("sta-tc2q"),
    tcomb:  document.getElementById("sta-tcomb"),
    tsetup: document.getElementById("sta-tsetup"),
    thold:  document.getElementById("sta-thold")
  };

  const STA_PRESETS = {
    nominal: { tclk: 5.0, uncert: 0.15, tclk1: 0.40, tclk2: 0.60, tc2q: 0.35, tcomb: 3.50, tsetup: 0.25, thold: 0.18 },
    setup_fail: { tclk: 4.0, uncert: 0.20, tclk1: 0.50, tclk2: 0.40, tc2q: 0.35, tcomb: 3.65, tsetup: 0.25, thold: 0.15 },
    hold_fail: { tclk: 5.0, uncert: 0.10, tclk1: 0.30, tclk2: 0.65, tc2q: 0.20, tcomb: 0.10, tsetup: 0.20, thold: 0.20 },
    neg_skew: { tclk: 5.0, uncert: 0.15, tclk1: 0.70, tclk2: 0.35, tc2q: 0.30, tcomb: 3.10, tsetup: 0.25, thold: 0.18 }
  };

  const fmt = (n) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}`;
  const nVal = (el, d, min = 0) => {
    const v = el ? parseFloat(el.value) : NaN;
    if (!Number.isFinite(v)) return d;
    const clamped = Math.max(min, v);
    if (el && v < min) { el.value = clamped; el.title = `Adjusted to minimum ${min} ns`; el.setAttribute("aria-invalid","true"); } else if (el) { el.removeAttribute("aria-invalid"); }
    return clamped;
  };

  function calculateAndRender() {
    const tclk = nVal(inputs.tclk, 5.0, 0.5);
    const uncert = nVal(inputs.uncert, 0.15, 0);
    const tclk1 = nVal(inputs.tclk1, 0.40, 0);
    const tclk2 = nVal(inputs.tclk2, 0.60, 0);
    const tc2q = nVal(inputs.tc2q, 0.35, 0);
    const tcomb = nVal(inputs.tcomb, 3.50, 0);
    const tsetup = nVal(inputs.tsetup, 0.25, 0);
    const thold = nVal(inputs.thold, 0.18, 0);

    const skew = tclk2 - tclk1;
    const arrMax = tclk1 + tc2q + tcomb;
    const reqSetup = tclk + tclk2 - tsetup - uncert;
    const setupSlack = reqSetup - arrMax;

    const arrMin = tclk1 + tc2q + tcomb;
    const reqHold = tclk2 + thold + uncert;
    const holdSlack = arrMin - reqHold;

    const minPeriod = Math.max(0.1, tc2q + tcomb + tsetup + uncert - skew);
    const fmaxMHz = 1000 / minPeriod;

    const setupOk = setupSlack >= -1e-9;
    const holdOk = holdSlack >= -1e-9;

    if (skewHint) skewHint.textContent = `Skew (Tclk2 - Tclk1) = ${fmt(skew)} ns`;
    if (fmaxChip) fmaxChip.textContent = `Fmax: ${fmaxMHz.toFixed(1)} MHz`;
    if (verdictChip) {
      verdictChip.textContent = setupOk && holdOk ? "BOTH MET" : !setupOk && !holdOk ? "BOTH VIOLATED" : !setupOk ? "SETUP VIOL" : "HOLD VIOL";
    }

    resultsEl.innerHTML = `
      <div class="lint-item ${setupOk ? "pass" : "err"}">
        <div class="lint-head">
          <span class="sev-badge ${setupOk ? "pass" : "err"}">${setupOk ? "SETUP MET" : "SETUP VIOL"}</span>
          <strong>Slack = ${fmt(setupSlack)} ns</strong>
          <span class="lint-line">Next Edge (${tclk.toFixed(2)} ns)</span>
        </div>
        <p class="lint-msg">Arrival = ${tclk1.toFixed(2)} + ${tc2q.toFixed(2)} + ${tcomb.toFixed(2)} = <strong>${arrMax.toFixed(2)} ns</strong> &nbsp;|&nbsp; Required = ${tclk.toFixed(2)} + ${tclk2.toFixed(2)} - ${tsetup.toFixed(2)} - ${uncert.toFixed(2)} = <strong>${reqSetup.toFixed(2)} ns</strong></p>
      </div>
      <div class="lint-item ${holdOk ? "pass" : "err"}">
        <div class="lint-head">
          <span class="sev-badge ${holdOk ? "pass" : "err"}">${holdOk ? "HOLD MET" : "HOLD VIOL"}</span>
          <strong>Slack = ${fmt(holdSlack)} ns</strong>
          <span class="lint-line">Same Edge (0.00 ns)</span>
        </div>
        <p class="lint-msg">Arrival = ${tclk1.toFixed(2)} + ${tc2q.toFixed(2)} + ${tcomb.toFixed(2)} = <strong>${arrMin.toFixed(2)} ns</strong> &nbsp;|&nbsp; Required = ${tclk2.toFixed(2)} + ${thold.toFixed(2)} + ${uncert.toFixed(2)} = <strong>${reqHold.toFixed(2)} ns</strong></p>
      </div>`;

    if (statusEl) {
      if (setupOk && holdOk) {
        statusEl.className = "sim-status ok";
        statusEl.textContent = `Timing clean — Setup Slack ${fmt(setupSlack)} ns and Hold Slack ${fmt(holdSlack)} ns (Fmax = ${fmaxMHz.toFixed(1)} MHz).`;
      } else {
        statusEl.className = "sim-status err";
        statusEl.textContent = `Timing Violation! Setup Slack: ${fmt(setupSlack)} ns (${setupOk ? "MET" : "FAIL"}), Hold Slack: ${fmt(holdSlack)} ns (${holdOk ? "MET" : "FAIL"}).`;
      }
    }

    const sColor = setupOk ? "#4ade80" : "#f87171";
    const hColor = holdOk ? "#4ade80" : "#f87171";
    pathSvgEl.innerHTML = `<svg viewBox="0 0 460 165" width="100%" style="max-width:460px;font-family:ui-monospace,Menlo,monospace;">
      <text x="14" y="20" fill="#94a3b8" font-size="9.5" font-weight="700">LAUNCH-TO-CAPTURE PATH SCHEMATIC (Tclk=${tclk.toFixed(2)}ns, Skew=${fmt(skew)}ns)</text>
      <rect x="20" y="34" width="84" height="58" rx="8" fill="#111b2e" stroke="#38bdf8" stroke-width="1.8"/>
      <text x="62" y="57" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">FF1 Launch</text>
      <text x="62" y="74" fill="#38bdf8" font-size="8.5" text-anchor="middle">Tc2q=${tc2q.toFixed(2)}ns</text>
      <polygon points="20,70 30,76 20,82" fill="none" stroke="#f59e0b" stroke-width="1.5"/>

      <line x1="104" y1="56" x2="158" y2="56" stroke="#38bdf8" stroke-width="2"/>
      <rect x="158" y="32" width="136" height="62" rx="20" fill="#111b2e" stroke="#a78bfa" stroke-width="1.8"/>
      <text x="226" y="58" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">COMBO LOGIC</text>
      <text x="226" y="75" fill="#c4b5fd" font-size="8.5" text-anchor="middle">Tcomb=${tcomb.toFixed(2)} ns</text>

      <line x1="294" y1="56" x2="348" y2="56" stroke="${setupOk && holdOk ? "#4ade80" : "#f87171"}" stroke-width="2"/>
      <rect x="348" y="34" width="92" height="58" rx="8" fill="#111b2e" stroke="${setupOk && holdOk ? "#4ade80" : "#f87171"}" stroke-width="1.8"/>
      <text x="394" y="54" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">FF2 Capture</text>
      <text x="394" y="69" fill="#86efac" font-size="8" text-anchor="middle">Tsu=${tsetup.toFixed(2)} | Th=${thold.toFixed(2)}</text>
      <polygon points="348,70 358,76 348,82" fill="none" stroke="#f59e0b" stroke-width="1.5"/>

      <line x1="62" y1="122" x2="62" y2="92" stroke="#f59e0b" stroke-width="1.6"/>
      <line x1="394" y1="122" x2="394" y2="92" stroke="#f59e0b" stroke-width="1.6"/>
      <line x1="62" y1="122" x2="394" y2="122" stroke="#f59e0b" stroke-width="1.6"/>
      <circle cx="226" cy="122" r="4" fill="#f59e0b"/>
      <text x="62" y="138" fill="#fde68a" font-size="8.5" text-anchor="middle">Tclk1=${tclk1.toFixed(2)}</text>
      <text x="226" y="138" fill="#f59e0b" font-size="8.5" text-anchor="middle" font-weight="700">CLK SOURCE</text>
      <text x="394" y="138" fill="#fde68a" font-size="8.5" text-anchor="middle">Tclk2=${tclk2.toFixed(2)}</text>

      <text x="125" y="158" fill="${sColor}" font-size="9.5" font-weight="700" text-anchor="middle">Setup: ${fmt(setupSlack)} ns</text>
      <text x="335" y="158" fill="${hColor}" font-size="9.5" font-weight="700" text-anchor="middle">Hold: ${fmt(holdSlack)} ns</text>
    </svg>`;

    // Timing waveform diagram (scaled cleanly to window)
    const maxT = Math.max(tclk + tclk2 + 1.2, arrMax + 0.8, 3.0);
    const sx = (t) => 78 + Math.max(0, Math.min(365, (t / maxT) * 355));
    const xLaunch = sx(tclk1);
    const xCap0 = sx(tclk2);
    const xCap1 = sx(tclk + tclk2);
    const xArr = sx(arrMax);
    const xReqSu = sx(reqSetup);
    const xReqHo = sx(reqHold);

    waveSvgEl.innerHTML = `<div class="gtkw-panel">
      <div class="gtkw-toolbar">
        <span class="gtkw-badge concept"><span class="dot amber" style="width:7px;height:7px;"></span>ILLUSTRATIVE STA WINDOW</span>
        <span style="font-family:var(--mono);font-size:0.72rem;color:var(--wave-muted);">Launch &rarr; Capture Edges</span>
      </div>
      <div class="gtkw-scroll">
        <svg class="gtkw-svg" viewBox="0 0 460 185" width="100%" style="display:block;font-family:var(--mono);background:var(--wave-bg);">
          <text x="12" y="34" fill="var(--wave-hi)" font-size="9.5" font-weight="700">CLK_FF1</text>
          <path d="M 78 38 L ${xLaunch} 38 L ${xLaunch} 20 L ${sx(tclk * 0.5 + tclk1)} 20 L ${sx(tclk * 0.5 + tclk1)} 38 L ${sx(tclk + tclk1)} 38 L ${sx(tclk + tclk1)} 20 L 442 20" fill="none" stroke="var(--wave-hi)" stroke-width="1.8"/>

          <text x="12" y="76" fill="var(--wave-accent)" font-size="9.5" font-weight="700">CLK_FF2</text>
          <path d="M 78 80 L ${xCap0} 80 L ${xCap0} 62 L ${sx(tclk * 0.5 + tclk2)} 62 L ${sx(tclk * 0.5 + tclk2)} 80 L ${xCap1} 80 L ${xCap1} 62 L 442 62" fill="none" stroke="var(--wave-accent)" stroke-width="1.8"/>

          <rect x="${xCap0}" y="94" width="${Math.max(4, xReqHo - xCap0)}" height="32" fill="var(--wave-warn-fill)" stroke="var(--wave-x)" stroke-dasharray="3 2"/>
          <text x="${(xCap0 + xReqHo) / 2}" y="140" fill="var(--wave-x)" font-size="7.5" text-anchor="middle">Hold</text>

          <rect x="${xReqSu}" y="94" width="${Math.max(4, xCap1 - xReqSu)}" height="32" fill="var(--wave-err-fill)" stroke="var(--wave-err)" stroke-dasharray="3 2"/>
          <text x="${(xReqSu + xCap1) / 2}" y="140" fill="var(--wave-err-text)" font-size="7.5" text-anchor="middle">Setup</text>

          <text x="12" y="114" fill="${setupOk && holdOk ? "var(--wave-hi)" : "var(--wave-x)"}" font-size="9.5" font-weight="700">DATA_D2</text>
          <path d="M 78 122 L ${xArr - 4} 122 L ${xArr + 4} 98 L 442 98" fill="none" stroke="${setupOk && holdOk ? "var(--wave-hi)" : "var(--wave-err)"}" stroke-width="2"/>
          <line x1="${xArr}" y1="18" x2="${xArr}" y2="152" stroke="var(--wave-sel)" stroke-width="1.2" stroke-dasharray="4 3"/>
          <text x="${xArr}" y="164" fill="var(--wave-sel)" font-size="8.2" text-anchor="middle" font-weight="700">Arr=${arrMax.toFixed(2)}ns</text>

          <text x="${xCap0}" y="56" fill="var(--wave-x)" font-size="7.5" text-anchor="middle">Hold Edge</text>
          <text x="${xCap1}" y="56" fill="var(--wave-x)" font-size="7.5" text-anchor="middle">Setup Edge</text>
        </svg>
      </div>
    </div>`;
  }

  function loadPreset(key) {
    const p = STA_PRESETS[key] || STA_PRESETS.nominal;
    Object.keys(p).forEach((k) => {
      if (inputs[k]) inputs[k].value = p[k];
    });
    if (presetEl && STA_PRESETS[key]) presetEl.value = key;
    calculateAndRender();
  }

  Object.values(inputs).forEach((el) => {
    if (el) el.addEventListener("input", calculateAndRender);
  });
  if (presetEl) presetEl.addEventListener("change", () => loadPreset(presetEl.value));
  if (resetBtn) resetBtn.addEventListener("click", () => loadPreset(presetEl ? presetEl.value : "nominal"));

  const staSpecMount = document.getElementById("sta-spec-doc");
  if (staSpecMount && window.SilogenixRenderSpecDoc) {
    window.SilogenixRenderSpecDoc(staSpecMount, {
      searchPlaceholder: "Search Setup, Hold, LVT, PVT...",
      onRenderItem: (_it, contentEl) => {
        contentEl.querySelectorAll("[data-sta-load]").forEach((btn) => {
          btn.addEventListener("click", () => {
            loadPreset(btn.dataset.staLoad);
            const h = document.getElementById("sta-lab");
            if (h) h.scrollIntoView({ behavior: "auto", block: "start" });
          });
        });
      },
      categories: [
        {
          title: "Core Setup & Hold Equations",
          open: true,
          items: [
            {
              id: "sta_setup_eq",
              badge: "Max Delay Check",
              title: "Setup Time (T_setup) & F_max Equations",
              summary: "Checked on late/worst-case (SS) paths across one clock period T_clk between Launch FF1 and Capture FF2.",
              sections: [
                {
                  heading: "1. Timing Budget Equations & F_max",
                  open: true,
                  html: `<p><strong>Definition:</strong> Minimum time data must remain stable <em>before</em> the capture clock rising edge so FF2 samples cleanly.</p><div class="formula-box">Clock Skew:  T_skew = T_clk2 - T_clk1\nArrival (Max): T_arr_max = T_clk1 + T_c2q(max) + T_comb(max)\nRequired (Setup): T_req_setup = T_clk + T_clk2 - T_setup - T_uncert\nSetup Slack = T_req_setup - T_arr_max  (&ge; 0 to PASS)</div><div class="formula-box">Max Clock Frequency:\nF_max = 1 / (T_c2q(max) + T_comb(max) + T_setup + T_uncert - T_skew)</div>`
                },
                {
                  heading: "2. Design Fixes & Signoff Notes",
                  open: false,
                  html: `<p><strong>Fixes:</strong> Lower frequency (increase <code>T_clk</code>), pipeline long combo logic, swap to faster LVT cells, upsize high-fanout buffers, or apply useful positive skew.</p>`
                }
              ]
            },
            {
              id: "sta_hold_eq",
              badge: "Min Delay Check",
              title: "Hold Time (T_hold) Equations (Freq-Independent)",
              summary: "Checked on early/best-case (FF) paths on the same launching clock edge — independent of T_clk!",
              sections: [
                {
                  heading: "1. Hold Arrival vs Required Equations",
                  open: true,
                  html: `<p><strong>Definition:</strong> Minimum time data must stay stable <em>after</em> the capture clock edge so the new launch bit does not overwrite the prior bit.</p><div class="formula-box">Clock Skew:  T_skew = T_clk2 - T_clk1\nArrival (Min): T_arr_min = T_clk1 + T_c2q(min) + T_comb(min)\nRequired (Hold): T_req_hold = T_clk2 + T_hold + T_uncert\nHold Slack = T_arr_min - T_req_hold  (&ge; 0 to PASS)</div><div class="formula-box">Simplified Hold Requirement:\nT_c2q(min) + T_comb(min) &ge; T_hold + T_skew + T_uncert</div>`
                },
                {
                  heading: "2. Hold Fixes & Silicon Risks",
                  open: false,
                  html: `<p><strong>Fixes:</strong> Insert delay buffers on the fast data path, downsize drivers / swap to slower HVT cells, or reduce positive capture clock skew. Note that hold failures break silicon at ANY frequency!</p>`
                }
              ]
            }
          ]
        },
        {
          title: "Worked Calculation Examples",
          open: true,
          items: [
            {
              id: "sta_ex_setup",
              badge: "Worked Example 1",
              title: "Register-to-Register Setup Calculation (200 MHz)",
              summary: "Step-by-step arrival, required, and +0.95 ns positive slack calculation with launch/capture path diagram.",
              sections: [
                {
                  heading: "1. Path Diagram & Numerical Calculation",
                  open: true,
                  html: `<p>Given: <code>T_clk = 5.0 ns</code>, <code>T_clk1 = 0.40 ns</code>, <code>T_clk2 = 0.60 ns</code> (<code>T_skew = +0.20 ns</code>), <code>T_c2q = 0.35 ns</code>, <code>T_comb = 3.50 ns</code>, <code>T_setup = 0.25 ns</code>, <code>T_uncert = 0.15 ns</code>.</p><svg viewBox="0 0 420 135" width="100%" style="margin:0.5rem 0;font-family:ui-monospace,Menlo,monospace;" aria-label="Setup time calculation path diagram"><rect x="8" y="24" width="76" height="50" rx="7" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/><text x="46" y="47" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">FF1</text><text x="46" y="62" fill="#38bdf8" font-size="8" text-anchor="middle">Tc2q=0.35</text><line x1="84" y1="48" x2="146" y2="48" stroke="#38bdf8" stroke-width="1.8"/><rect x="146" y="22" width="122" height="54" rx="22" fill="#111b2e" stroke="#a78bfa" stroke-width="1.6"/><text x="207" y="47" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">COMBO CLOUD</text><text x="207" y="62" fill="#c4b5fd" font-size="8" text-anchor="middle">Tcomb=3.50 ns</text><line x1="268" y1="48" x2="332" y2="48" stroke="#4ade80" stroke-width="1.8"/><rect x="332" y="24" width="78" height="50" rx="7" fill="#111b2e" stroke="#4ade80" stroke-width="1.6"/><text x="371" y="47" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">FF2</text><text x="371" y="62" fill="#86efac" font-size="8" text-anchor="middle">Tsu=0.25</text><text x="46" y="102" fill="#f59e0b" font-size="8.5" text-anchor="middle">Tclk1=0.40</text><line x1="46" y1="90" x2="46" y2="74" stroke="#f59e0b" stroke-width="1.5"/><text x="371" y="102" fill="#f59e0b" font-size="8.5" text-anchor="middle">Tclk2=0.60</text><line x1="371" y1="90" x2="371" y2="74" stroke="#f59e0b" stroke-width="1.5"/><text x="210" y="124" fill="#86efac" font-size="9" text-anchor="middle" font-weight="700">Arr = 4.25 ns  |  Req = 5.20 ns  |  Slack = +0.95 ns (MET)</text></svg><div class="formula-box">1) Arrival Time  = 0.40 + 0.35 + 3.50 = 4.25 ns\n2) Required Time = 5.00 + 0.60 - 0.25 - 0.15 = 5.20 ns\n3) Setup Slack   = 5.20 - 4.25 = +0.95 ns  --&gt; PASS (MET)</div><button type="button" class="btn btn-sm btn-primary" data-sta-load="nominal">Load in Calculator &uarr;</button>`
                }
              ]
            },
            {
              id: "sta_ex_hold",
              badge: "Worked Example 2",
              title: "Short Path Hold Violation & Buffer Fix (T_comb = 0.10 ns)",
              summary: "Back-to-back flops suffering -0.35 ns hold violation from +0.35 ns positive capture skew.",
              sections: [
                {
                  heading: "1. Path Diagram & Hold Slack Fix",
                  open: true,
                  html: `<p>Back-to-back flops with minimal routing: <code>T_clk1 = 0.30 ns</code>, <code>T_clk2 = 0.65 ns</code> (<code>T_skew = +0.35 ns</code>), <code>T_c2q(min) = 0.20 ns</code>, <code>T_comb(min) = 0.10 ns</code>, <code>T_hold = 0.20 ns</code>, <code>T_uncert = 0.10 ns</code>.</p><svg viewBox="0 0 420 135" width="100%" style="margin:0.5rem 0;font-family:ui-monospace,Menlo,monospace;" aria-label="Hold time violation and buffer fix diagram"><rect x="8" y="24" width="76" height="50" rx="7" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/><text x="46" y="47" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">FF1</text><text x="46" y="62" fill="#38bdf8" font-size="8" text-anchor="middle">Tc2q=0.20</text><line x1="84" y1="48" x2="152" y2="48" stroke="#f87171" stroke-width="1.8"/><rect x="152" y="28" width="110" height="40" rx="8" fill="rgba(248,113,113,0.1)" stroke="#f87171" stroke-dasharray="4 3"/><text x="207" y="46" fill="#fca5a5" font-size="8.5" text-anchor="middle" font-weight="700">FAST WIRE (0.10)</text><text x="207" y="59" fill="#fde68a" font-size="7.5" text-anchor="middle">+ Add Delay Buf Fix</text><line x1="262" y1="48" x2="332" y2="48" stroke="#f87171" stroke-width="1.8"/><rect x="332" y="24" width="78" height="50" rx="7" fill="#111b2e" stroke="#f87171" stroke-width="1.6"/><text x="371" y="47" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">FF2</text><text x="371" y="62" fill="#fca5a5" font-size="8" text-anchor="middle">Thold=0.20</text><text x="46" y="102" fill="#f59e0b" font-size="8.5" text-anchor="middle">Tclk1=0.30</text><line x1="46" y1="90" x2="46" y2="74" stroke="#f59e0b" stroke-width="1.5"/><text x="371" y="102" fill="#f59e0b" font-size="8.5" text-anchor="middle">Tclk2=0.65 (+skew)</text><line x1="371" y1="90" x2="371" y2="74" stroke="#f59e0b" stroke-width="1.5"/><text x="210" y="124" fill="#fca5a5" font-size="9" text-anchor="middle" font-weight="700">Arr = 0.60 ns  |  Req = 0.95 ns  |  Slack = -0.35 ns (VIOL)</text></svg><div class="formula-box">1) Arrival(min) = 0.30 + 0.20 + 0.10 = 0.60 ns\n2) Required(hold)= 0.65 + 0.20 + 0.10 = 0.95 ns\n3) Hold Slack    = 0.60 - 0.95 = -0.35 ns --&gt; VIOLATION (Add &gt;= 0.35 ns buf delay!)</div><button type="button" class="btn btn-sm btn-primary" data-sta-load="hold_fail">Load Violation in Calculator &uarr;</button>`
                }
              ]
            }
          ]
        },
        {
          title: "Cell Delays & PVT Corners",
          open: false,
          items: [
            {
              id: "sta_gates_combo",
              badge: "Relative Ratios",
              title: "Single-Stage Gates & Multi-Gate Combo Delays",
              summary: "Normalized delay budgets across INV, NAND2, NOR2, MUX, Adders, and arithmetic datapaths.",
              sections: [
                {
                  heading: "1. Basic Gates vs Combinational Macro Cells (28nm/16nm Ref)",
                  open: true,
                  html: `<div class="grid-2"><table class="mini-table" style="text-align:left;"><thead><tr><th>Cell Type</th><th>Pin Arc</th><th>Rel. Ratio</th><th>Typ Delay (SS)</th></tr></thead><tbody><tr><td><code>INV_X1</code></td><td><code>A &rarr; Y</code></td><td>1.0&times;</td><td>0.030 ns</td></tr><tr><td><code>NAND2_X1</code></td><td><code>A/B &rarr; Y</code></td><td>1.3&times;</td><td>0.040 ns</td></tr><tr><td><code>NOR2_X1</code></td><td><code>A/B &rarr; Y</code></td><td>1.7&times;</td><td>0.052 ns</td></tr><tr><td><code>AND2_X1</code></td><td><code>A/B &rarr; Y</code></td><td>2.0&times;</td><td>0.060 ns</td></tr><tr><td><code>OR2_X1</code></td><td><code>A/B &rarr; Y</code></td><td>2.2&times;</td><td>0.066 ns</td></tr><tr><td><code>XOR2_X1</code></td><td><code>A/B &rarr; Y</code></td><td>3.6&times;</td><td>0.110 ns</td></tr><tr><td><code>XNOR2_X1</code></td><td><code>A/B &rarr; Y</code></td><td>3.7&times;</td><td>0.112 ns</td></tr></tbody></table><table class="mini-table" style="text-align:left;"><thead><tr><th>Combo Part</th><th>Structure</th><th>Logic Lvls</th><th>Typ Delay (SS)</th></tr></thead><tbody><tr><td><code>AOI21_X1</code></td><td>AND-OR-Invert</td><td>1 complex</td><td>0.055 ns</td></tr><tr><td><code>MUX2_X1</code></td><td>2:1 Select Mux</td><td>2 levels</td><td>0.105 ns</td></tr><tr><td><code>MUX4_X1</code></td><td>4:1 Mux Tree</td><td>4 levels</td><td>0.195 ns</td></tr><tr><td><code>HA_1b</code></td><td>XOR + AND2</td><td>2 levels</td><td>0.130 ns</td></tr><tr><td><code>FA_1b</code></td><td>2 XOR + AOI</td><td>3 levels</td><td>0.220 ns</td></tr><tr><td><code>DEC_3to8</code></td><td>3:8 Address Dec</td><td>3 levels</td><td>0.175 ns</td></tr><tr><td><code>ADD_32b</code></td><td>Prefix Kogge-Stone</td><td>8–10 lvls</td><td>0.650 ns</td></tr></tbody></table></div>`
                }
              ]
            },
            {
              id: "sta_flops_pvt",
              badge: "Sequential & Corners",
              title: "Flop Clock-to-Q Categories & PVT Signoff Corners",
              summary: "LVT/RVT/HVT sequential cells alongside SS Setup and FF Hold PVT signoff bounds.",
              sections: [
                {
                  heading: "1. Flip-Flop Vt Families & Corner Matrix",
                  open: true,
                  html: `<table class="mini-table" style="text-align:left;margin-bottom:0.85rem;"><thead><tr><th>Flop Category</th><th><code>T_c2q</code></th><th><code>T_setup</code></th><th><code>T_hold</code></th></tr></thead><tbody><tr><td><code>DFFQ_LVT</code> (Ultra-Fast)</td><td>0.14 ns</td><td>0.08 ns</td><td>0.04 ns</td></tr><tr><td><code>DFFQ_RVT</code> (Balanced)</td><td>0.19 ns</td><td>0.11 ns</td><td>0.05 ns</td></tr><tr><td><code>DFFQ_HVT</code> (Low-Power)</td><td>0.28 ns</td><td>0.16 ns</td><td>0.07 ns</td></tr><tr><td><code>SDFFQ_RVT</code> (Scan DFT)</td><td>0.22 ns</td><td>0.15 ns</td><td>0.06 ns</td></tr><tr><td><code>DFFRPQ</code> (Async Reset)</td><td>0.21 ns</td><td>0.12 ns</td><td>0.05 ns</td></tr><tr><td><code>SYNC2_DFF</code> (CDC Meta)</td><td>0.24 ns</td><td>0.12 ns</td><td>0.06 ns</td></tr><tr><td><code>ICG_X1</code> (Clk Gate)</td><td>0.09 ns*</td><td>0.14 ns</td><td>0.05 ns</td></tr></tbody></table><table class="mini-table" style="text-align:left;"><thead><tr><th>Check Type</th><th>PVT Corner</th><th>Delay Bound Used</th><th>Clock Period Impact</th><th>Derate / Margin Applied</th></tr></thead><tbody><tr><td><strong>Setup (Max Path)</strong></td><td>Slow-Slow (SS), 0.9&times;Vdd, High/Cold Temp</td><td>Max Cell + Max RC Wire (<code>late</code>)</td><td>Directly depends on <code>T_clk</code></td><td>Late launch (+AOCV/OCV) vs early capture</td></tr><tr><td><strong>Hold (Min Path)</strong></td><td>Fast-Fast (FF), 1.1&times;Vdd, Low Temp</td><td>Min Cell + Min RC Wire (<code>early</code>)</td><td>Independent of <code>T_clk</code></td><td>Early launch vs late capture + hold uncertainty</td></tr></tbody></table>`
                }
              ]
            }
          ]
        }
      ]
    });
  }

  document.querySelectorAll("[data-sta-load]").forEach((link) => {
    link.addEventListener("click", () => loadPreset(link.dataset.staLoad));
  });

  loadPreset("nominal");

  // --- Interactive STA Report Analyzer ---
  const rptSel = document.getElementById("sta-rpt-select");
  const rptText = document.getElementById("sta-rpt-text");
  const rptBadge = document.getElementById("sta-rpt-badge");
  const rptBreakdown = document.getElementById("sta-rpt-breakdown");

  const SAMPLE_REPORTS = {
    setup_fail: {
      badge: "SETUP VIOLATED (-0.64 ns)",
      start: "u_alu/reg_a_q[15] (CLK @ 0.00)",
      end: "u_alu/mac_out_q[31] (CLK @ 4.00)",
      cell: "3.12 ns (72%)",
      net: "1.21 ns (28%)",
      crpr: "+0.18 ns",
      slack: "-0.64 ns (VIOLATED)",
      fix: "Deep 16x16 booth + adder cone dominates Cell Delay (72%). Fix by inserting a 1-stage pipeline register (retiming), swapping bottleneck cells to LVT, or buffering high-fanout carry nets.",
      body: `Startpoint: u_alu/reg_a_q_reg[15] (rising edge-triggered FF clocked by clk_sys)
Endpoint:   u_alu/mac_out_q_reg[31] (rising edge-triggered FF clocked by clk_sys)
Path Group: clk_sys | Path Type: max (Setup, Corner: SS_0p81v_m40c)

  Point                              Incr      Path
  --------------------------------------------------
  clock clk_sys (rise edge)          0.00      0.00
  clock network delay (propagated)   0.62      0.62
  u_alu/reg_a_q_reg[15]/CK -> Q      0.24      0.86
  U_BOOTH_MUX_14/Y (Cell)            1.38      2.24
  net n_pp_sum[22] (fanout=12, Net)  0.74      2.98
  U_CSA_ADD_8/CO (Cell)              1.50      4.48
  net n_mac_d[31] (Net)              0.47      4.95
  data arrival time                            4.95

  clock clk_sys (rise edge)          4.00      4.00
  clock network delay (propagated)   0.56      4.56
  clock reconvergence pessimism     +0.18      4.74
  clock uncertainty                 -0.25      4.49
  u_alu/mac_out_q_reg[31]/D setup   -0.18      4.31
  data required time                           4.31
  --------------------------------------------------
  slack (VIOLATED)                            -0.64`
    },
    hold_fail: {
      badge: "HOLD VIOLATED (-0.06 ns)",
      start: "u_shift/s0_q (CLK @ 0.00)",
      end: "u_shift/s1_q (CLK @ 0.00)",
      cell: "0.15 ns (direct)",
      net: "0.04 ns",
      crpr: "-0.11 ns",
      slack: "-0.06 ns (VIOLATED)",
      fix: "Zero combinational logic between s0 and s1 plus +0.26 ns positive CTS skew to capture flop causes data to overtake hold check. Insert DELBUF / HVT delay buffer on s0_q -> s1_d data path!",
      body: `Startpoint: u_shift/s0_q_reg (rising edge-triggered FF clocked by clk_sys)
Endpoint:   u_shift/s1_q_reg (rising edge-triggered FF clocked by clk_sys)
Path Group: clk_sys | Path Type: min (Hold, Corner: FF_0p99v_125c)

  Point                              Incr      Path
  --------------------------------------------------
  clock clk_sys (rise edge)          0.00      0.00
  clock network delay (propagated)   0.42      0.42
  u_shift/s0_q_reg/CK -> Q (Cell)    0.15      0.57
  net n_shift_d (fanout=1, Net)      0.04      0.61
  data arrival time                            0.61

  clock clk_sys (rise edge)          0.00      0.00
  clock network delay (propagated)   0.68      0.68
  clock reconvergence pessimism     -0.11      0.57
  clock uncertainty                 +0.06      0.63
  u_shift/s1_q_reg/D hold           +0.04      0.67
  data required time                           0.67
  --------------------------------------------------
  slack (VIOLATED)                            -0.06`
    },
    crpr_pass: {
      badge: "SIGNOFF PASS (+0.42 ns)",
      start: "u_apb/paddr_q[7] (PCLK @ 0.00)",
      end: "u_pmbus/cmd_q[7] (PCLK @ 10.00)",
      cell: "2.40 ns",
      net: "0.85 ns",
      crpr: "+0.22 ns",
      slack: "+0.42 ns (MET)",
      fix: "Clean timing signoff! Notice CRPR (+0.22 ns) recovered artificial derate pessimism along the common clock spine shared by u_apb and u_pmbus.",
      body: `Startpoint: u_apb/paddr_q_reg[7] (PCLK)
Endpoint:   u_pmbus/cmd_q_reg[7] (PCLK)
Path Type:  max (Setup, 100 MHz PCLK = 10.00 ns)

  data arrival time                            9.14
  data required time (incl CRPR +0.22)         9.56
  --------------------------------------------------
  slack (MET)                                 +0.42`
    }
  };

  function renderStaReport() {
    if (!rptSel || !rptText) return;
    const r = SAMPLE_REPORTS[rptSel.value] || SAMPLE_REPORTS.setup_fail;
    rptBadge.textContent = r.badge;
    rptText.value = r.body;
    rptText.dispatchEvent(new Event("input", { bubbles: true }));
    rptBreakdown.innerHTML = `
      <ul style="margin:0 0 0 1.1rem;color:var(--muted);">
        <li><strong>Startpoint / Endpoint:</strong> <code>${r.start}</code> &rarr; <code>${r.end}</code></li>
        <li><strong>Cell vs. Net Delay:</strong> Cell = <code>${r.cell}</code> | Net RC = <code>${r.net}</code> | CRPR Credit = <code>${r.crpr}</code></li>
        <li><strong>Slack Verdict:</strong> <strong>${r.slack}</strong></li>
      </ul>
      <p style="margin-top:0.55rem;"><strong>Diagnosis &amp; Engineering Fix:</strong> ${r.fix}</p>`;
  }

  if (rptSel) {
    rptSel.addEventListener("change", renderStaReport);
    renderStaReport();
  }

  // --- Interactive SDC Constraint Exercise ---
  const sdcSel = document.getElementById("sdc-bug-select");
  const sdcCheckBtn = document.getElementById("sdc-check-btn");
  const sdcFixBtn = document.getElementById("sdc-fix-btn");
  const sdcCodeBox = document.getElementById("sdc-code-box");
  const sdcDiagOut = document.getElementById("sdc-diag-out");

  const SDC_CASES = {
    mcp_no_hold: {
      buggy: "set_multicycle_path 3 -setup -from [get_pins mul_a_reg*/CP] -to [get_pins mac_q_reg*/D]\n# Missing -hold 2 -> STA moves Hold check to cycle 2 (+2*T_clk) and inserts MASSIVE fake delay buffers!",
      fixed: "set_multicycle_path 3 -setup -from [get_pins mul_a_reg*/CP] -to [get_pins mac_q_reg*/D]\nset_multicycle_path 2 -hold  -from [get_pins mul_a_reg*/CP] -to [get_pins mac_q_reg*/D]",
      diag: "ERROR CAUGHT: Setup MCP=3 pushes capture edge forward to T=3, and default Hold tracks 1 cycle prior (T=2 -> huge hold failure!). Adding `set_multicycle_path 2 -hold` pulls hold check cleanly back to launch edge T=0."
    },
    false_on_bus: {
      buggy: "set_clock_groups -asynchronous -group {clk_a} -group {clk_b}\n# Overrides set_max_delay and disables skew checks on Gray FIFO pointers too!",
      fixed: "# Isolate static/1-bit synced paths only; bound Gray-bus CDC skew explicitly:\n# Vivado XDC (-datapath_only / set_bus_skew); in PrimeTime use set_max_delay -ignore_clock_latency (< min T_clk):\nset_max_delay 3.5 -datapath_only -from [get_pins u_src_gray*/C] -to [get_pins u_sync*/D]\nset_bus_skew  3.5 -from [get_pins u_src_gray*/C] -to [get_pins u_sync*/D]\nset_false_path -from [get_pins cfg_static_reg/Q] # Only truly static config pins",
      diag: "ERROR CAUGHT: Blanket `set_clock_groups -asynchronous` or `set_false_path` cuts ALL timing checks and overrides `set_max_delay`! Constrain Gray FIFO buses with `set_max_delay -datapath_only` + `set_bus_skew` (< min period)."
    },
    missing_gen_clk: {
      buggy: "# Divider u_div/Q clocks downstream logic at f_pll/2, but no SDC clock defined!\ncreate_clock -name clk_pll -period 4.0 [get_ports pll_in]",
      fixed: "create_clock -name clk_pll -period 4.0 [get_ports pll_in]\ncreate_generated_clock -name clk_div2 -source [get_ports pll_in] -divide_by 2 [get_pins u_div/Q]",
      diag: "ERROR CAUGHT: Downstream flops driven by `u_div/Q` appear unconstrained (`check_timing` warning) and receive zero CTS skew balancing against `clk_pll`."
    },
    no_io_delay: {
      buggy: "# Primary I/O pins spi_miso / spi_mosi left unconstrained in block-level SDC!",
      fixed: "set_input_delay  -max 2.2 -clock clk_sys [get_ports spi_miso]\nset_input_delay  -min 0.4 -clock clk_sys [get_ports spi_miso]\nset_output_delay -max 1.8 -clock clk_sys [get_ports spi_mosi]\nset_output_delay -min -0.2 -clock clk_sys [get_ports spi_mosi]",
      diag: "ERROR CAUGHT: Unconstrained boundary I/O masks slow PCB/adjacent-block timing budgets and breaks external capture/launch STA."
    }
  };

  function renderSdcCase(showFix) {
    if (!sdcSel || !sdcCodeBox || !sdcDiagOut) return;
    const item = SDC_CASES[sdcSel.value] || SDC_CASES.mcp_no_hold;
    sdcCodeBox.textContent = showFix ? item.fixed : item.buggy;
    sdcDiagOut.className = showFix ? "sim-status ok" : "sim-status err";
    sdcDiagOut.textContent = showFix
      ? "FIXED SDC APPLIED: Timing paths and clock relationships properly constrained."
      : item.diag;
  }

  if (sdcSel) {
    sdcSel.addEventListener("change", () => renderSdcCase(false));
    if (sdcCheckBtn) sdcCheckBtn.addEventListener("click", () => renderSdcCase(false));
    if (sdcFixBtn) sdcFixBtn.addEventListener("click", () => renderSdcCase(true));
    renderSdcCase(false);
  }
})();
