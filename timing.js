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
  const nVal = (el, d, min = 0) => {
    const v = el ? parseFloat(el.value) : NaN;
    if (!Number.isFinite(v)) return d;
    const clamped = Math.max(min, v);
    if (el && v < min) el.value = clamped;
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
        <span style="font-family:var(--mono);font-size:0.72rem;color:#9AAABD;">Launch &rarr; Capture Edges</span>
      </div>
      <div class="gtkw-scroll">
        <svg viewBox="0 0 460 185" width="100%" style="display:block;font-family:var(--mono);background:#080D14;">
          <text x="12" y="34" fill="#00FF66" font-size="9.5" font-weight="700">CLK_FF1</text>
          <path d="M 78 38 L ${xLaunch} 38 L ${xLaunch} 20 L ${sx(tclk * 0.5 + tclk1)} 20 L ${sx(tclk * 0.5 + tclk1)} 38 L ${sx(tclk + tclk1)} 38 L ${sx(tclk + tclk1)} 20 L 442 20" fill="none" stroke="#00FF66" stroke-width="1.8"/>

          <text x="12" y="76" fill="#22C5E5" font-size="9.5" font-weight="700">CLK_FF2</text>
          <path d="M 78 80 L ${xCap0} 80 L ${xCap0} 62 L ${sx(tclk * 0.5 + tclk2)} 62 L ${sx(tclk * 0.5 + tclk2)} 80 L ${xCap1} 80 L ${xCap1} 62 L 442 62" fill="none" stroke="#22C5E5" stroke-width="1.8"/>

          <rect x="${xCap0}" y="94" width="${Math.max(4, xReqHo - xCap0)}" height="32" fill="rgba(245,185,66,0.22)" stroke="#F5B942" stroke-dasharray="3 2"/>
          <text x="${(xCap0 + xReqHo) / 2}" y="140" fill="#F5B942" font-size="7.5" text-anchor="middle">Hold</text>

          <rect x="${xReqSu}" y="94" width="${Math.max(4, xCap1 - xReqSu)}" height="32" fill="rgba(248,113,113,0.2)" stroke="#F87171" stroke-dasharray="3 2"/>
          <text x="${(xReqSu + xCap1) / 2}" y="140" fill="#FCA5A5" font-size="7.5" text-anchor="middle">Setup</text>

          <text x="12" y="114" fill="${setupOk && holdOk ? "#00FF66" : "#F5B942"}" font-size="9.5" font-weight="700">DATA_D2</text>
          <path d="M 78 122 L ${xArr - 4} 122 L ${xArr + 4} 98 L 442 98" fill="none" stroke="${setupOk && holdOk ? "#00FF66" : "#F87171"}" stroke-width="2"/>
          <line x1="${xArr}" y1="18" x2="${xArr}" y2="152" stroke="#FACC15" stroke-width="1.2" stroke-dasharray="4 3"/>
          <text x="${xArr}" y="164" fill="#FACC15" font-size="8.2" text-anchor="middle" font-weight="700">Arr=${arrMax.toFixed(2)}ns</text>

          <text x="${xCap0}" y="56" fill="#F5B942" font-size="7.5" text-anchor="middle">Hold Edge</text>
          <text x="${xCap1}" y="56" fill="#F5B942" font-size="7.5" text-anchor="middle">Setup Edge</text>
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
      badge: "HOLD VIOLATED (-0.28 ns)",
      start: "u_shift/s0_q (CLK @ 0.00)",
      end: "u_shift/s1_q (CLK @ 0.00)",
      cell: "0.15 ns (direct)",
      net: "0.04 ns",
      crpr: "+0.11 ns",
      slack: "-0.28 ns (VIOLATED)",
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
  clock reconvergence pessimism     +0.11      0.79
  clock uncertainty                 +0.06      0.85
  u_shift/s1_q_reg/D hold           +0.04      0.89
  data required time                           0.89
  --------------------------------------------------
  slack (VIOLATED)                            -0.28`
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
      buggy: "set_multicycle_path 3 -setup -from [get_pins mul_a*] -to [get_pins mac_q*]\n# Missing -hold 2 -> STA moves Hold check to cycle 2 (+2*T_clk) and inserts MASSIVE fake delay buffers!",
      fixed: "set_multicycle_path 3 -setup -from [get_pins mul_a*] -to [get_pins mac_q*]\nset_multicycle_path 2 -hold  -from [get_pins mul_a*] -to [get_pins mac_q*]",
      diag: "ERROR CAUGHT: Setup MCP=3 pushes capture edge forward to T=3, and default Hold tracks 1 cycle prior (T=2 -> huge hold failure!). Adding `set_multicycle_path 2 -hold` pulls hold check cleanly back to launch edge T=0."
    },
    false_on_bus: {
      buggy: "set_false_path -from [get_clocks clk_a] -to [get_clocks clk_b]\n# Applied globally across synchronous multi-bit bus instead of explicit CDC cells!",
      fixed: "# Replace global false_path on functional crossings with Gray FIFO / max_delay:\nset_max_delay -datapath_only 3.5 -from [get_pins u_src*] -to [get_pins u_sync*]\nset_false_path -from [get_pins cfg_static_reg/Q] # Only truly static mux config pins",
      diag: "ERROR CAUGHT: Global `set_false_path` hides unconstrained CDC skew (bits arrive cycles apart!). Use `set_max_delay -datapath_only` for sync bounds."
    },
    missing_gen_clk: {
      buggy: "# Divider u_div/Q clocks downstream logic at f_pll/2, but no SDC clock defined!\ncreate_clock -name clk_pll -period 4.0 [get_ports pll_in]",
      fixed: "create_clock -name clk_pll -period 4.0 [get_ports pll_in]\ncreate_generated_clock -name clk_div2 -source [get_ports pll_in] -divide_by 2 [get_pins u_div/Q]",
      diag: "ERROR CAUGHT: Downstream flops driven by `u_div/Q` appear unconstrained (`check_timing` warning) and receive zero CTS skew balancing against `clk_pll`."
    },
    no_io_delay: {
      buggy: "# Primary I/O pins spi_miso / spi_mosi left unconstrained in block-level SDC!",
      fixed: "set_input_delay  -max 2.2 -clock clk_sys [get_ports spi_miso]\nset_output_delay -max 1.8 -clock clk_sys [get_ports spi_mosi]",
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
