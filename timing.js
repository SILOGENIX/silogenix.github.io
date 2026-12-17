/**
 * Veltrix Timing (STA) — Interactive Setup/Hold calculator, visual launch/capture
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
  const nVal = (el, d) => {
    const v = el ? parseFloat(el.value) : NaN;
    return Number.isFinite(v) ? v : d;
  };

  function calculateAndRender() {
    const tclk = Math.max(0.5, nVal(inputs.tclk, 5.0));
    const uncert = Math.max(0, nVal(inputs.uncert, 0.15));
    const tclk1 = Math.max(0, nVal(inputs.tclk1, 0.40));
    const tclk2 = Math.max(0, nVal(inputs.tclk2, 0.60));
    const tc2q = Math.max(0, nVal(inputs.tc2q, 0.35));
    const tcomb = Math.max(0, nVal(inputs.tcomb, 3.50));
    const tsetup = Math.max(0, nVal(inputs.tsetup, 0.25));
    const thold = Math.max(0, nVal(inputs.thold, 0.18));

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

    waveSvgEl.innerHTML = `<svg viewBox="0 0 460 185" width="100%" style="max-width:460px;font-family:ui-monospace,Menlo,monospace;">
      <text x="12" y="34" fill="#38bdf8" font-size="9.5" font-weight="700">CLK_FF1</text>
      <path d="M 78 38 L ${xLaunch} 38 L ${xLaunch} 20 L ${sx(tclk * 0.5 + tclk1)} 20 L ${sx(tclk * 0.5 + tclk1)} 38 L ${sx(tclk + tclk1)} 38 L ${sx(tclk + tclk1)} 20 L 442 20" fill="none" stroke="#38bdf8" stroke-width="1.8"/>

      <text x="12" y="76" fill="#f59e0b" font-size="9.5" font-weight="700">CLK_FF2</text>
      <path d="M 78 80 L ${xCap0} 80 L ${xCap0} 62 L ${sx(tclk * 0.5 + tclk2)} 62 L ${sx(tclk * 0.5 + tclk2)} 80 L ${xCap1} 80 L ${xCap1} 62 L 442 62" fill="none" stroke="#f59e0b" stroke-width="1.8"/>

      <!-- Hold & Setup exclusion windows -->
      <rect x="${xCap0}" y="94" width="${Math.max(4, xReqHo - xCap0)}" height="32" fill="rgba(245,158,11,0.22)" stroke="#f59e0b" stroke-dasharray="3 2"/>
      <text x="${(xCap0 + xReqHo) / 2}" y="140" fill="#fde68a" font-size="7.5" text-anchor="middle">Hold</text>

      <rect x="${xReqSu}" y="94" width="${Math.max(4, xCap1 - xReqSu)}" height="32" fill="rgba(248,113,113,0.18)" stroke="#f87171" stroke-dasharray="3 2"/>
      <text x="${(xReqSu + xCap1) / 2}" y="140" fill="#fca5a5" font-size="7.5" text-anchor="middle">Setup</text>

      <!-- DATA arrival trace -->
      <text x="12" y="114" fill="#4ade80" font-size="9.5" font-weight="700">DATA_D2</text>
      <path d="M 78 122 L ${xArr - 4} 122 L ${xArr + 4} 98 L 442 98" fill="none" stroke="${setupOk && holdOk ? "#4ade80" : "#f87171"}" stroke-width="2"/>
      <line x1="${xArr}" y1="18" x2="${xArr}" y2="152" stroke="#4ade80" stroke-width="1.2" stroke-dasharray="4 3"/>
      <text x="${xArr}" y="164" fill="#86efac" font-size="8.2" text-anchor="middle" font-weight="700">Arr=${arrMax.toFixed(2)}ns</text>

      <text x="${xCap0}" y="56" fill="#f59e0b" font-size="7.5" text-anchor="middle">Hold Edge</text>
      <text x="${xCap1}" y="56" fill="#f59e0b" font-size="7.5" text-anchor="middle">Setup Edge</text>
    </svg>`;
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

  document.querySelectorAll("[data-sta-load]").forEach((link) => {
    link.addEventListener("click", () => loadPreset(link.dataset.staLoad));
  });

  loadPreset("nominal");
})();
