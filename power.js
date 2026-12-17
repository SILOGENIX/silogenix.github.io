/**
 * Veltrix Power — Interactive CMOS Dynamic/Internal/Leakage Power Calculator
 * and stacked power budget visualizer.
 */
(function () {
  "use strict";

  const presetEl = document.getElementById("pwr-preset");
  const resetBtn = document.getElementById("pwr-reset");
  const resultsEl = document.getElementById("pwr-results");
  const chartEl = document.getElementById("pwr-chart-svg");
  const insightEl = document.getElementById("pwr-insight");
  if (!resultsEl || !chartEl) return;

  const totalChip = document.getElementById("pwr-total-chip");
  const domChip = document.getElementById("pwr-dom-chip");
  const statusEl = document.getElementById("pwr-status");

  const inputs = {
    vdd:   document.getElementById("pwr-vdd"),
    freq:  document.getElementById("pwr-freq"),
    alpha: document.getElementById("pwr-alpha"),
    cap:   document.getElementById("pwr-cap"),
    ileak: document.getElementById("pwr-ileak"),
    icg:   document.getElementById("pwr-icg")
  };

  const PWR_PRESETS = {
    nominal: { vdd: 0.90, freq: 500,  alpha: 0.18, cap: 120, ileak: 8.5,  icg: 25 },
    turbo:   { vdd: 1.10, freq: 1000, alpha: 0.25, cap: 120, ileak: 16.0, icg: 15 },
    dvfs:    { vdd: 0.72, freq: 200,  alpha: 0.16, cap: 120, ileak: 5.0,  icg: 30 },
    gated:   { vdd: 0.85, freq: 300,  alpha: 0.08, cap: 120, ileak: 2.2,  icg: 60 }
  };

  const nVal = (el, d) => {
    const v = el ? parseFloat(el.value) : NaN;
    return Number.isFinite(v) ? v : d;
  };

  function calculatePower() {
    const vdd = Math.max(0.1, nVal(inputs.vdd, 0.90));
    const freqMHz = Math.max(1, nVal(inputs.freq, 500));
    const alpha = Math.max(0.005, Math.min(1, nVal(inputs.alpha, 0.18)));
    const capPf = Math.max(0.5, nVal(inputs.cap, 120));
    const ileakMa = Math.max(0, nVal(inputs.ileak, 8.5));
    const icgPct = Math.max(0, Math.min(85, nVal(inputs.icg, 25)));

    // P_switch (mW) = alpha * C(pF)*1e-12 * V^2 * f(MHz)*1e6 * 1e3
    //              = alpha * C_pF * V^2 * f_MHz * 1e-3
    const pSwitchRaw = alpha * capPf * vdd * vdd * freqMHz * 0.001;
    const pSwitch = pSwitchRaw * (1 - icgPct / 100);
    const pInternal = pSwitch * 0.15;
    const pDynTotal = pSwitch + pInternal;
    const pLeak = vdd * ileakMa; // V * mA = mW
    const pTotal = pDynTotal + pLeak;

    const pct = (x) => (pTotal > 0 ? ((x / pTotal) * 100).toFixed(1) : "0.0");

    if (totalChip) totalChip.textContent = `Total: ${pTotal.toFixed(2)} mW`;
    if (domChip) domChip.textContent = pDynTotal >= pLeak ? "Dynamic Dominant" : "Leakage Dominant";

    resultsEl.innerHTML = `
      <div class="lint-item pass">
        <div class="lint-head"><span class="sev-badge pass">DYNAMIC</span><strong>${pDynTotal.toFixed(2)} mW (${pct(pDynTotal)}%)</strong></div>
        <p class="lint-msg">Switching: <strong>${pSwitch.toFixed(2)} mW</strong> (${pct(pSwitch)}%) &nbsp;|&nbsp; Internal/SC: <strong>${pInternal.toFixed(2)} mW</strong> (${pct(pInternal)}%)</p>
      </div>
      <div class="lint-item ${pLeak > pDynTotal ? "err" : ""}">
        <div class="lint-head"><span class="sev-badge ${pLeak > pDynTotal ? "err" : "warn"}">LEAKAGE</span><strong>${pLeak.toFixed(2)} mW (${pct(pLeak)}%)</strong></div>
        <p class="lint-msg">Static standby: Vdd (${vdd.toFixed(2)} V) &times; I_leak (${ileakMa.toFixed(1)} mA) = <strong>${pLeak.toFixed(2)} mW</strong></p>
      </div>`;

    const wSw = pTotal > 0 ? (pSwitch / pTotal) * 380 : 0;
    const wIn = pTotal > 0 ? (pInternal / pTotal) * 380 : 0;
    const wLk = Math.max(0, 380 - wSw - wIn);

    chartEl.innerHTML = `<svg viewBox="0 0 440 190" width="100%" style="max-width:440px;font-family:ui-monospace,Menlo,monospace;">
      <text x="20" y="24" fill="#94a3b8" font-size="10" font-weight="700">TOTAL CHIP POWER BUDGET: ${pTotal.toFixed(2)} mW</text>
      <rect x="20" y="38" width="380" height="32" rx="6" fill="#0f172a" stroke="#334155"/>
      <rect x="20" y="38" width="${wSw}" height="32" rx="4" fill="#38bdf8"/>
      <rect x="${20 + wSw}" y="38" width="${wIn}" height="32" fill="#f59e0b"/>
      <rect x="${20 + wSw + wIn}" y="38" width="${wLk}" height="32" rx="4" fill="#a78bfa"/>

      <rect x="20" y="92" width="12" height="12" rx="3" fill="#38bdf8"/>
      <text x="38" y="102" fill="#e2e8f0" font-size="10">Switching: ${pSwitch.toFixed(2)} mW (${pct(pSwitch)}%)</text>

      <rect x="20" y="118" width="12" height="12" rx="3" fill="#f59e0b"/>
      <text x="38" y="128" fill="#e2e8f0" font-size="10">Internal / Short-Circuit: ${pInternal.toFixed(2)} mW (${pct(pInternal)}%)</text>

      <rect x="20" y="144" width="12" height="12" rx="3" fill="#a78bfa"/>
      <text x="38" y="154" fill="#e2e8f0" font-size="10">Static Leakage: ${pLeak.toFixed(2)} mW (${pct(pLeak)}%)</text>

      <text x="20" y="180" fill="#86efac" font-size="9.5" font-weight="700">Clock Gating (${icgPct}%): saved ${(pSwitchRaw - pSwitch).toFixed(2)} mW switching power</text>
    </svg>`;

    if (insightEl) {
      const scaledP = pDynTotal * Math.pow(0.8 / vdd, 2);
      const savedPct = pDynTotal > 0 ? (((pDynTotal - scaledP) / pDynTotal) * 100).toFixed(0) : 0;
      insightEl.innerHTML = `<div class="lint-item pass">
        <div class="lint-head"><span class="sev-badge pass">DVFS TIP</span><strong>Voltage Scaling Leverage</strong></div>
        <p class="lint-msg">At ${vdd.toFixed(2)} V, dynamic power is <strong>${pDynTotal.toFixed(2)} mW</strong>. Scaling Vdd down to 0.80 V at the same frequency reduces dynamic power to <strong>${scaledP.toFixed(2)} mW</strong> (${savedPct >= 0 ? `${savedPct}% lower` : `${Math.abs(savedPct)}% higher`}).</p>
      </div>`;
    }

    if (statusEl) {
      statusEl.className = "sim-status ok";
      statusEl.textContent = `Total Estimated Power: ${pTotal.toFixed(2)} mW — Dynamic ${pDynTotal.toFixed(2)} mW (${pct(pDynTotal)}%), Static Leakage ${pLeak.toFixed(2)} mW (${pct(pLeak)}%).`;
    }
  }

  function loadPreset(key) {
    const p = PWR_PRESETS[key] || PWR_PRESETS.nominal;
    Object.keys(p).forEach((k) => {
      if (inputs[k]) inputs[k].value = p[k];
    });
    if (presetEl && PWR_PRESETS[key]) presetEl.value = key;
    calculatePower();
  }

  Object.values(inputs).forEach((el) => {
    if (el) el.addEventListener("input", calculatePower);
  });
  if (presetEl) presetEl.addEventListener("change", () => loadPreset(presetEl.value));
  if (resetBtn) resetBtn.addEventListener("click", () => loadPreset(presetEl ? presetEl.value : "nominal"));

  loadPreset("nominal");
})();
