/**
 * Silogenix Power — Interactive CMOS Dynamic/Internal/Leakage Power Calculator,
 * quick Vdd/activity toggles, and IEEE 1801 UPF Power Domain Generator.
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

  const quickVddBtns = document.querySelectorAll("[data-quick-vdd]");
  const quickAlphaBtns = document.querySelectorAll("[data-quick-alpha]");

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

  function syncQuickButtons() {
    const curV = nVal(inputs.vdd, 0.90);
    const curA = nVal(inputs.alpha, 0.18);
    quickVddBtns.forEach((b) => b.classList.toggle("active", Math.abs(parseFloat(b.dataset.quickVdd) - curV) < 0.01));
    quickAlphaBtns.forEach((b) => b.classList.toggle("active", Math.abs(parseFloat(b.dataset.quickAlpha) - curA) < 0.01));
  }

  function calculatePower() {
    syncQuickButtons();
    if (presetEl && PWR_PRESETS[presetEl.value]) {
      const pr = PWR_PRESETS[presetEl.value];
      const edited = Object.keys(pr).some((k) => Math.abs(nVal(inputs[k], pr[k]) - pr[k]) > 1e-9);
      if (edited) presetEl.value = "custom";
    }
    const vdd = Math.max(0.1, nVal(inputs.vdd, 0.90));
    const freqMHz = Math.max(1, nVal(inputs.freq, 500));
    const alpha = Math.max(0.005, Math.min(1, nVal(inputs.alpha, 0.18)));
    const capPf = Math.max(0.5, nVal(inputs.cap, 120));
    const ileakMa = Math.max(0, nVal(inputs.ileak, 8.5));
    const icgPct = Math.max(0, Math.min(85, nVal(inputs.icg, 25)));

    const pSwitchRaw = alpha * capPf * vdd * vdd * freqMHz * 0.001;
    const pSwitch = pSwitchRaw * (1 - icgPct / 100);
    const pInternal = pSwitch * 0.15;
    const pDynTotal = pSwitch + pInternal;
    const pLeak = vdd * ileakMa;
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

  quickVddBtns.forEach((b) => {
    b.addEventListener("click", () => {
      if (inputs.vdd) inputs.vdd.value = b.dataset.quickVdd;
      calculatePower();
    });
  });
  quickAlphaBtns.forEach((b) => {
    b.addEventListener("click", () => {
      if (inputs.alpha) inputs.alpha.value = b.dataset.quickAlpha;
      calculatePower();
    });
  });

  Object.values(inputs).forEach((el) => {
    if (el) el.addEventListener("input", calculatePower);
  });
  if (presetEl) presetEl.addEventListener("change", () => loadPreset(presetEl.value));
  if (resetBtn) resetBtn.addEventListener("click", () => loadPreset(presetEl ? presetEl.value : "nominal"));

  // --- Interactive UPF Power Domain Visualizer & Syntax Generator ---
  const upfDomEl = document.getElementById("upf-domain");
  const upfVddEl = document.getElementById("upf-vdd");
  const upfSwEl  = document.getElementById("upf-sw");
  const upfIsoEl = document.getElementById("upf-iso");
  const upfRetEl = document.getElementById("upf-ret");
  const upfLsEl  = document.getElementById("upf-ls");
  const upfChip  = document.getElementById("upf-cells-chip");
  const upfDiag  = document.getElementById("upf-diagram");
  const upfCode  = document.getElementById("upf-code");
  const upfCopy  = document.getElementById("upf-copy");
  const upfDl    = document.getElementById("upf-dl");

  function renderUpfSuite() {
    if (!upfCode || !upfDiag) return;
    const dom = upfDomEl ? upfDomEl.value : "PD_DSP";
    const inst = dom === "PD_GPU" ? "u_gpu" : dom === "PD_NPU" ? "u_npu" : "u_dsp";
    const vddVal = upfVddEl ? upfVddEl.value : "0.90";
    const useSw = !upfSwEl || upfSwEl.checked;
    const useIso = !upfIsoEl || upfIsoEl.checked;
    const useRet = !upfRetEl || upfRetEl.checked;
    const useLs = !upfLsEl || upfLsEl.checked;
    const needLs = useLs && vddVal !== "0.90";

    const tags = [];
    if (useSw) tags.push("SW");
    if (useIso) tags.push("ISO");
    if (useRet) tags.push("RET");
    if (needLs) tags.push("LS");
    if (upfChip) upfChip.textContent = tags.length ? tags.join(" + ") : "Basic Domain";

    const swNet = useSw ? "VDD_SW_INT" : "VDD_SUB";
    let upf = `# IEEE 1801 UPF Power Intent — Top AON + ${dom} (${vddVal}V)\n`;
    upf += `upf_version 2.1\nset_design_top soc_top\n\n`;
    upf += `# 1. Supply Ports, Nets & Supply Sets (AON=0.90V, ${dom}=${vddVal}V)\n`;
    upf += `create_supply_port VDD_AON -direction in\ncreate_supply_net VDD_AON\nconnect_supply_net VDD_AON -ports VDD_AON\n`;
    upf += `create_supply_port VDD_SUB -direction in\ncreate_supply_net VDD_SUB\nconnect_supply_net VDD_SUB -ports VDD_SUB\n`;
    if (useSw) upf += `create_supply_net ${swNet}\n`;
    upf += `create_supply_port VSS -direction in\ncreate_supply_net VSS\nconnect_supply_net VSS -ports VSS\n`;
    upf += `create_supply_set ss_aon -function {power VDD_AON} -function {ground VSS}\n`;
    upf += `create_supply_set ss_${inst} -function {power ${swNet}} -function {ground VSS}\n\n`;
    upf += `# 2. Always-On & Switched Power Domains\n`;
    upf += `create_power_domain PD_TOP -include_scope -supply {primary ss_aon}\n`;
    upf += `create_power_domain ${dom} -elements {${inst}} -supply {primary ss_${inst}}\n\n`;

    if (useSw) {
      upf += `# 3. MTCMOS Power Switch (Sleep Header)\n`;
      upf += `create_power_switch sw_${inst} -domain ${dom} \\\n`;
      upf += `  -input_supply_port  {in VDD_SUB} \\\n`;
      upf += `  -output_supply_port {out ${swNet}} \\\n`;
      upf += `  -control_port       {sleep pmu_${inst}_sleep} \\\n`;
      upf += `  -ack_port           {ack pmu_${inst}_ack} \\\n`;
      upf += `  -on_state           {ON_STATE in {!sleep}} \\\n`;
      upf += `  -off_state          {OFF_STATE {sleep}}\n\n`;
    }
    if (useIso) {
      upf += `# 4. Output Isolation Strategy (Prevents X-propagation when off)\n`;
      upf += `set_isolation iso_${inst} -domain ${dom} -applies_to outputs \\\n`;
      upf += `  -clamp_value 0 -isolation_supply_set ss_aon -location parent \\\n`;
      upf += `set_isolation_control iso_${inst} -domain ${dom} \\\n`;
      upf += `  -isolation_signal pmu_${inst}_iso_en -isolation_sense high\n\n`;
    }
    if (useRet) {
      upf += `# 5. State Retention Flip-Flops\n`;
      upf += `set_retention ret_${inst} -domain ${dom} -retention_supply_set ss_aon \\\n`;
      upf += `set_retention_control ret_${inst} -domain ${dom} \\\n`;
      upf += `  -save_signal {pmu_${inst}_save high} -restore_signal {pmu_${inst}_restore high}\n\n`;
    }
    if (needLs) {
      upf += `# 6. Level Shifter Strategy (${vddVal}V <-> 0.90V)\n`;
      upf += `set_level_shifter ls_${inst} -domain ${dom} -applies_to both -rule both -location parent\n\n`;
    }
    upf += `# 7. Power State Table\n`;
    upf += `add_power_state ss_aon -state ON  {-supply_expr {power == \`{FULL_ON, 0.90}}}\n`;
    upf += `add_power_state ss_${inst} -state RUN {-supply_expr {power == \`{FULL_ON, ${vddVal}}}}\n`;
    if (useSw) upf += `add_power_state ss_${inst} -state OFF {-supply_expr {power == \`{OFF}}}\n`;

    if (useSw && !useIso) upf = "# WARNING: switched domain without isolation \u2014 outputs float/X when powered off and can corrupt always-on logic. Enable Isolation (ISO).\n" + upf;
    if (upfChip && useSw && !useIso) upfChip.textContent += " \u26a0 NO ISO";
    upfCode.value = upf;

    const swStroke = useSw ? "#f59e0b" : "#475569";
    const isoStroke = useIso ? "#4ade80" : "#475569";
    const lsStroke = useLs ? "#a78bfa" : "#475569";
    const retStroke = useRet ? "#38bdf8" : "#475569";

    upfDiag.innerHTML = `<svg viewBox="0 0 460 235" width="100%" style="max-width:460px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="12" y="16" width="150" height="202" rx="10" fill="rgba(56,189,248,0.06)" stroke="#38bdf8" stroke-dasharray="4 3"/>
      <text x="87" y="34" fill="#38bdf8" font-size="9.5" text-anchor="middle" font-weight="700">PD_TOP (AON 0.90V)</text>
      <rect x="26" y="48" width="122" height="44" rx="6" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="87" y="68" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">PMU CONTROLLER</text>
      <text x="87" y="83" fill="#94a3b8" font-size="7.8" text-anchor="middle">sleep / iso / ret</text>
      <rect x="26" y="128" width="122" height="58" rx="6" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="87" y="154" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">AON LOGIC</text>
      <text x="87" y="170" fill="#86efac" font-size="7.8" text-anchor="middle">Receives clean bus</text>

      <!-- Switched Domain Box -->
      <rect x="224" y="16" width="224" height="202" rx="10" fill="rgba(167,139,250,0.06)" stroke="#a78bfa" stroke-width="1.6"/>
      <text x="336" y="34" fill="#c4b5fd" font-size="9.5" text-anchor="middle" font-weight="700">${dom} (${vddVal}V • ${inst})</text>

      <!-- MTCMOS Power Switch -->
      <rect x="244" y="46" width="184" height="32" rx="6" fill="#111b2e" stroke="${swStroke}" stroke-width="1.6"/>
      <text x="336" y="66" fill="${swStroke}" font-size="8.8" text-anchor="middle" font-weight="700">${useSw ? "MTCMOS POWER SWITCH (ON/OFF)" : "NO POWER SWITCH (ALWAYS ON)"}</text>
      <line x1="148" y1="62" x2="244" y2="62" stroke="${swStroke}" stroke-width="1.6" class="${useSw ? "vx-flow-slow" : ""}"/>

      <!-- Retention FF -->
      <rect x="260" y="96" width="152" height="50" rx="7" fill="#111b2e" stroke="${retStroke}" stroke-width="1.7"/>
      <text x="336" y="118" fill="${retStroke}" font-size="9" text-anchor="middle" font-weight="700">${useRet ? "RETENTION FLOPS (RET)" : "STANDARD FLOPS (VOLATILE)"}</text>
      <text x="336" y="134" fill="#94a3b8" font-size="7.6" text-anchor="middle">${useRet ? "Saves state when VDD=0" : "State lost on power-down"}</text>

      <!-- Boundary Cells: ISO + LS -->
      <line x1="260" y1="166" x2="148" y2="166" stroke="${isoStroke}" stroke-width="1.8" class="${useIso ? "vx-flow-wire" : "vx-warn-pulse"}"/>
      <rect x="206" y="148" width="56" height="36" rx="5" fill="#111b2e" stroke="${isoStroke}" stroke-width="1.7"/>
      <text x="234" y="169" fill="${isoStroke}" font-size="8.5" text-anchor="middle" font-weight="700">${useIso ? "ISO=0" : "NO ISO"}</text>

      <rect x="282" y="162" width="130" height="38" rx="6" fill="#111b2e" stroke="${lsStroke}" stroke-width="1.6"/>
      <text x="347" y="185" fill="${lsStroke}" font-size="8.4" text-anchor="middle" font-weight="700">${useLs ? `LEVEL SHIFTER (${vddVal}V)` : "NO LEVEL SHIFTER"}</text>
    </svg>`;
  }

  [upfDomEl, upfVddEl, upfSwEl, upfIsoEl, upfRetEl, upfLsEl].forEach((el) => {
    if (el) el.addEventListener("change", renderUpfSuite);
  });
  if (upfCopy && upfCode) {
    upfCopy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(upfCode.value);
        upfCopy.textContent = "Copied!";
        setTimeout(() => (upfCopy.textContent = "Copy UPF"), 1400);
      } catch (_) {
        upfCode.select();
        document.execCommand("copy");
      }
    });
  }
  if (upfDl && upfCode) {
    upfDl.addEventListener("click", () => {
      const blob = new Blob([upfCode.value], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "design.upf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    });
  }

  const pwrSpecMount = document.getElementById("pwr-spec-doc");
  if (pwrSpecMount && window.SilogenixRenderSpecDoc) {
    window.SilogenixRenderSpecDoc(pwrSpecMount, {
      searchPlaceholder: "Search ICG, Multi-Vt, DVFS, UPF, PrimeTime...",
      categories: [
        {
          title: "1. Low-Power VLSI Design Techniques",
          open: true,
          items: [
            {
              id: "pwr_icg",
              badge: "Dynamic Power",
              title: "Integrated Clock Gating (ICG)",
              summary: "Stops unnecessary toggling on clock trees and idle register banks using a negative-level latch + AND cell.",
              sections: [
                {
                  heading: "1. Architecture & Inference Rules",
                  open: true,
                  html: `<p>Uses a negative-level latch + AND gate so gated clocks stay glitch-free. <strong>Important:</strong> An enable flip-flop does <em>not</em> automatically infer an ICG cell—inference requires synthesis clock-gating directives (<code>-gate_clock</code> / <code>set_clock_gating_style</code>), a register bank width meeting tool minimum bit thresholds (e.g. &ge;4&ndash;8 bits), and positive enable setup slack.</p><pre class="vx-rtl-pre" data-lang="verilog">// Conditional FF enable (candidate ONLY—not guaranteed single-bit ICG!):
always @(posedge clk)
  if (en) q <= d; // Maps to plain MUX+DFF unless gated by synthesispolicy</pre>`
                },
                {
                  heading: "2. Verification & Common Bugs",
                  open: false,
                  html: `<p><strong>DFT Scan Bypass:</strong> Always OR <code>scan_en</code> into ICG enable so ATPG vectors clock all scan chains cleanly. Avoid raw <code>clk &amp; en</code> gates which produce runt clock glitches.</p>`
                }
              ]
            },
            {
              id: "pwr_vt",
              badge: "Leakage",
              title: "Multi-Threshold (Multi-Vt) Optimization",
              summary: "Mixes LVT on critical setup paths with RVT and low-leakage HVT where timing slack allows.",
              sections: [
                {
                  heading: "1. Threshold Voltage Trade-Offs",
                  open: true,
                  html: `<p>Combines fast, leaky <code>LVT</code> cells strictly on setup-critical paths with <code>RVT</code> balanced cells and low-leakage <code>HVT</code> cells wherever timing slack allows (nominal 10x/3x/1x leakage ratios vary strongly with PVT &amp; channel length).</p><div class="formula-box">Speed:   LVT &gt; RVT &gt; HVT\nLeakage: LVT (~10x) &gt; RVT (~3x) &gt; HVT (1x) [process-dependent]</div>`
                }
              ]
            },
            {
              id: "pwr_dvfs",
              badge: "Vdd²·f Scaling",
              title: "Dynamic Voltage & Frequency Scaling (DVFS)",
              summary: "Scales operating supply voltage and frequency dynamically by workload OPP.",
              sections: [
                {
                  heading: "1. Operating Performance Points (OPP)",
                  open: true,
                  html: `<p>Scaling from <code>1.10V@1GHz</code> to <code>0.90V@500MHz</code> reduces pure ideal switching power (<code>V&sup2;&middot;f</code>, constant <code>&alpha;&middot;C</code>) by ~67%; total chip savings depend on active leakage ratio.</p><div class="formula-box">OPP_Turbo:   1.10 V @ 1000 MHz\nOPP_Nominal: 0.90 V @  500 MHz (~67% lower P_switch)\nOPP_Sleep:   0.72 V @  200 MHz (~91% lower P_switch)</div>`
                }
              ]
            },
            {
              id: "pwr_upf",
              badge: "Standby Cut",
              title: "MTCMOS Power Gating & IEEE 1801 UPF",
              summary: "Powers down idle blocks using sleep headers/footers, isolation clamps, retention flops & level shifters.",
              sections: [
                {
                  heading: "1. UPF Domain Architecture",
                  open: true,
                  html: `<p>Shuts off entire idle blocks via header/footer sleep switches defined in <code>design.upf</code>, guarded by <strong>Isolation (ISO)</strong>, <strong>Level Shifters (LS)</strong>, and <strong>Retention (RET)</strong> flops (trades standby leakage reduction for sleep wake-up latency &amp; switch IR drop).</p><div class="formula-box">create_power_domain PD_DSP\nset_isolation iso_dsp -clamp_value 0\nset_retention ret_dsp -retention_supply AON</div>`
                }
              ]
            },
            {
              id: "pwr_opiso",
              badge: "Datapath & Glitch",
              title: "Operand Isolation, Memory Banking & Slew Control",
              summary: "Eliminates wasted switching inside idle arithmetic cones and sub-banks large SRAMs.",
              sections: [
                {
                  heading: "1. Datapath Gating & Glitch Suppression",
                  open: true,
                  html: `<p>Operand isolation gates idle multipliers/adders and balances reconverging paths + slew limits to suppress short-circuit crowbar current <code>I_sc</code>.</p><pre class="vx-rtl-pre" data-lang="verilog">// Guard idle multiplier cone:
assign op_a = mul_valid ? raw_a : 16'd0;</pre>`
                }
              ]
            }
          ]
        },
        {
          title: "2. CMOS Power Equations & Signoff Reports",
          open: false,
          items: [
            {
              id: "pwr_eqs",
              badge: "Physics",
              title: "Switching, Internal (Short-Circuit) & Leakage Formulas",
              summary: "Capacitive charging, crowbar I_sc transitions, and subthreshold leakage equations.",
              sections: [
                {
                  heading: "1. Core Power Dissipation Formulas",
                  open: true,
                  html: `<div class="formula-box">P_switch = alpha * C_load * Vdd^2 * F_clk\nP_internal = P_short_circuit + P_int_cap  (Liberty .lib table, ~10-15% dyn power)\nP_leak = Vdd * I_leak(T, Vt)\nP_total = P_switch + P_internal + P_leak</div>`
                }
              ]
            },
            {
              id: "pwr_ptpx",
              badge: "Signoff Matrix",
              title: "Trade-Off Matrix & PrimeTime PX / Voltus Files",
              summary: "Quantitative comparison table and required SAIF/VCD/UPF signoff files.",
              sections: [
                {
                  heading: "1. Technique Comparison & Signoff File Matrix",
                  open: true,
                  html: `<table class="mini-table" style="text-align:left;margin-bottom:0.85rem;"><thead><tr><th>Technique</th><th>Target</th><th>Illustrative Savings*</th><th>Area / Timing Impact</th></tr></thead><tbody><tr><td><strong>Clock Gating (ICG)</strong></td><td>Dynamic</td><td>~20–40%</td><td>Tiny (+ICG cell); enable setup check</td></tr><tr><td><strong>Multi-Vt Swapping</strong></td><td>Leakage</td><td>~35–65% leak</td><td>Zero area impact; preserves slack</td></tr><tr><td><strong>DVFS</strong></td><td>Dyn + Leak</td><td>~30–60%</td><td>Needs PMIC / Level Shifters across islands</td></tr><tr><td><strong>Power Gating (UPF)</strong></td><td>Standby</td><td>~85–95% standby</td><td>+5–10% switches/ISO/RET + wake latency</td></tr><tr><td><strong>Operand Isolation</strong></td><td>Combo Dyn</td><td>~10–25%</td><td>Small AND/MUX gate in datapath</td></tr></tbody></table><table class="mini-table" style="text-align:left;"><thead><tr><th>Artifact</th><th>Type</th><th>Contents &amp; Signoff Role</th></tr></thead><tbody><tr><td><code>activity.saif / .vcd</code></td><td>Input</td><td>Real RTL/GLS toggle counts &amp; static probabilities</td></tr><tr><td><code>stdcell.lib</code></td><td>Input</td><td>NLDM/ECSM internal energy &amp; leakage tables</td></tr><tr><td><code>design.upf / .cpf</code></td><td>Input</td><td>Power domains, supply nets, ISO &amp; RET rules</td></tr><tr><td><code>power.rpt / ir_drop.rpt</code></td><td>Output</td><td>Switching/Internal/Leakage breakdown &amp; IR drop hotspots</td></tr></tbody></table>`
                }
              ]
            }
          ]
        }
      ]
    });
  }

  loadPreset("nominal");
  renderUpfSuite();
})();
