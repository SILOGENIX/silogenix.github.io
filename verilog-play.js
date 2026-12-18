/**
 * Veltrix Central RTL Engineering Workspace (Verilog Playground + Microarchitecture + IPs)
 */
(function () {
  "use strict";

  const rtlEditor = document.getElementById("rtl-editor");
  const tbEditor = document.getElementById("tb-editor");
  const ipTreeEl = document.getElementById("vp-ip-tree");
  if (!rtlEditor || !tbEditor || !ipTreeEl || !window.VELTRIX_VP_IPS) return;

  const IPS = window.VELTRIX_VP_IPS;
  const CATS = window.VELTRIX_VP_CATEGORIES || [];

  const ipSearchEl = document.getElementById("vp-ip-search");
  const headingEl = document.getElementById("example-heading");
  const descEl = document.getElementById("example-desc");
  const archChipEl = document.getElementById("vp-arch-chip");
  const rtlFilename = document.getElementById("rtl-filename");
  const tbFilename = document.getElementById("tb-filename");
  const paramBarEl = document.getElementById("vp-param-bar");
  const diagramLabel = document.getElementById("diagram-label");
  const diagramContainer = document.getElementById("diagram-container");
  const archExplainEl = document.getElementById("vp-arch-explain");
  const docsBoxEl = document.getElementById("vp-docs-box");
  const simStatus = document.getElementById("sim-status");
  const simConsole = document.getElementById("sim-console");
  const logCount = document.getElementById("log-count");
  const waveContainer = document.getElementById("waveform-container");
  const waveRange = document.getElementById("wave-range");
  const waveHover = document.getElementById("wave-hover");

  const autoRunCheck = document.getElementById("auto-run");
  const runBtn = document.getElementById("run-btn");
  const resetBtn = document.getElementById("reset-btn");
  const saveCustomBtn = document.getElementById("save-custom-btn");
  const dlRtlBtn = document.getElementById("vp-dl-rtl");

  const animPlayBtn = document.getElementById("vp-anim-play");
  const animPauseBtn = document.getElementById("vp-anim-pause");
  const animResetBtn = document.getElementById("vp-anim-reset");
  const animStepBtn = document.getElementById("vp-anim-step");
  const animStatusEl = document.getElementById("vp-anim-status");

  const sectionTabs = document.querySelectorAll("[data-vp-tab]");
  const panelEditor = document.getElementById("vp-sec-editor");
  const panelArch = document.getElementById("vp-sec-arch");
  const panelSim = document.getElementById("vp-sec-sim");
  const panelDocs = document.getElementById("vp-sec-docs");

  try {
    const saved = JSON.parse(localStorage.getItem("veltrix_custom_rtl") || "null");
    if (saved && saved.rtl && saved.tb && IPS.custom) {
      IPS.custom.rtl = saved.rtl;
      IPS.custom.tb = saved.tb;
    }
  } catch (_) {}

  const ANIM_SCRIPTS = {
    fifo: [
      { title: "Step 0/3 • Reset & Empty", activeZone: "ctrl", note: "rst clears wptr=0, rptr=0, count=0; Empty Flag (empty=1) prevents illegal underflow reads." },
      { title: "Step 1/3 • Write Push (wr_en=1)", activeZone: "data", note: "Incoming din[7:0] writes into Storage Array[wptr], Control advances wptr+1 & increments fill count." },
      { title: "Step 2/3 • Simultaneous Push & Pop", activeZone: "both", note: "Control writes din at wptr while popping oldest slot at rptr -> occupancy count holds invariant." },
      { title: "Step 3/3 • Read Drain -> Empty Assert", activeZone: "out", note: "Consumer drains remaining slots via dout[7:0]; Control comparator detects wptr==rptr -> empty=1." }
    ],
    arbiter: [
      { title: "Step 0/3 • Idle Bus", activeZone: "ctrl", note: "No active requesters (req=0); Control resets mask/priority state and holds gnt=0." },
      { title: "Step 1/3 • Contention & Priority Resolve", activeZone: "ctrl", note: "Multiple masters assert req[i]=1; Control encoder/mask filters highest eligible requester." },
      { title: "Step 2/3 • One-Hot Grant Issued", activeZone: "data", note: "Datapath latches winning 1-hot gnt[i] onto bus while Control updates fairness/weight state." },
      { title: "Step 3/3 • Pointer Rotate / Fair Handover", activeZone: "both", note: "Control rotates mask/LRU matrix past winner so next cycle serves competing masters fairly." }
    ],
    pipeline: [
      { title: "Step 0/3 • Upstream Drive (in_valid=1)", activeZone: "ctrl", note: "Upstream asserts valid payload; Ready Control checks !skid_valid / downstream out_ready." },
      { title: "Step 1/3 • Datapath Register Capture", activeZone: "data", note: "At posedge clk, Datapath latches input payload into pipeline/skid stage cleanly." },
      { title: "Step 2/3 • Downstream Stall Backpressure", activeZone: "ctrl", note: "If out_ready drops to 0, Skid/Control holds in-flight data without dropping any beat." },
      { title: "Step 3/3 • Downstream Release & Out Valid", activeZone: "out", note: "When out_ready resumes 1, buffered data drains out_valid->out_data seamlessly." }
    ],
    handshake: [
      { title: "Step 0/3 • Bus Idle", activeZone: "ctrl", note: "Control FSM rests in IDLE; output strobe/chip-select stays inactive cleanly." },
      { title: "Step 1/3 • Setup / Address Phase", activeZone: "ctrl", note: "Master drives control qualifiers (PSEL / HTRANS / AWVALID / START) to latch address/command." },
      { title: "Step 2/3 • Active Data / Shift Phase", activeZone: "data", note: "Datapath shifts bits or reads/writes CSR bank while Control tracks wait states / counters." },
      { title: "Step 3/3 • Acknowledge & Response Complete", activeZone: "out", note: "Slave returns PREADY / HREADY / BVALID / ACK handshake completing protocol cycle." }
    ],
    fsm: [
      { title: "Step 0/3 • Reset Initialization", activeZone: "ctrl", note: "Reset initializes FSM state & registers deterministically without X-states." },
      { title: "Step 1/3 • Condition Evaluate & Transition", activeZone: "ctrl", note: "Combinational next-state logic evaluates enables, timeouts, or triggers cleanly." },
      { title: "Step 2/3 • Datapath Execution Cycle", activeZone: "data", note: "Clocked datapath increments counters, writes GPIOs, or shifts active state bits." },
      { title: "Step 3/3 • Output Event / Flag Assert", activeZone: "out", note: "Output comparator/register emits tick, IRQ, PWM, or status flag cleanly." }
    ]
  };

  let currentKey = "full_adder";
  let animIdx = 0;
  let animTimer = null;

  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderIpTree(filter = "") {
    const q = filter.trim().toLowerCase();
    ipTreeEl.innerHTML = CATS.map((cat) => {
      const items = Object.entries(IPS).filter(([k, v]) =>
        v.cat === cat.id && (!q || `${v.title} ${v.arch} ${v.desc} ${k}`.toLowerCase().includes(q))
      );
      if (!items.length) return "";
      const isOpen = q ? true : (cat.open || items.some(([k]) => k === currentKey));
      return `
        <details class="doc-cat-group" ${isOpen ? "open" : ""}>
          <summary class="doc-cat-summary">${cat.label} <span class="doc-cat-count">${items.length}</span></summary>
          <div class="doc-cat-items">
            ${items.map(([k, v]) =>
              `<button type="button" class="lp-add-btn vp-select-btn${k === currentKey ? " active" : ""}" data-example="${k}">${v.title}</button>`
            ).join("")}
          </div>
        </details>`;
    }).join("") || `<p style="font-size:0.8rem;color:var(--muted);">No matching IP blocks.</p>`;

    ipTreeEl.querySelectorAll("[data-example]").forEach((b) => {
      b.addEventListener("click", () => loadIp(b.dataset.example));
    });
  }

  function renderParams(ip) {
    if (!paramBarEl) return;
    if (!ip.params || !ip.params.length) {
      paramBarEl.innerHTML = `<span class="pane-hint">No fixed parameters on this sandbox — edit ports/logic directly below.</span>`;
      return;
    }
    paramBarEl.innerHTML = ip.params.map((p) => {
      const m = rtlEditor.value.match(new RegExp(`parameter\\s+${p.name}\\s*=\\s*(\\d+)`));
      const curVal = m ? parseInt(m[1], 10) : p.def;
      return `
        <label class="select-wrap" title="${esc(p.desc)}">
          <span>${esc(p.name)}:</span>
          <input type="number" class="vp-param-inp" data-param-name="${esc(p.name)}" value="${curVal}" min="${p.min}" max="${p.max}" style="width:54px;background:transparent;border:0;color:#22C5E5;font-weight:700;outline:none;" />
        </label>`;
    }).join("");

    paramBarEl.querySelectorAll(".vp-param-inp").forEach((inp) => {
      inp.addEventListener("input", () => {
        const pname = inp.dataset.paramName;
        const pval = Math.max(0, parseInt(inp.value, 10) || 0);
        const re = new RegExp(`(parameter\\s+${pname}\\s*=\\s*)\\d+`);
        if (re.test(rtlEditor.value)) {
          rtlEditor.value = rtlEditor.value.replace(re, `$1${pval}`);
          runSimulation();
        }
      });
    });
  }

  function renderMicroarchDiagram(ip) {
    if (!diagramContainer) return;
    const frames = ANIM_SCRIPTS[ip.anim] || ANIM_SCRIPTS.pipeline;
    const f = frames[animIdx % frames.length];
    const ctrlActive = f.activeZone === "ctrl" || f.activeZone === "both";
    const dataActive = f.activeZone === "data" || f.activeZone === "both" || f.activeZone === "out";
    const outActive = f.activeZone === "out" || f.activeZone === "both";

    const w = 640;
    const h = 235;
    const ctrlCol = ctrlActive ? "#F5B942" : "#64748B";
    const dataCol = dataActive ? "#22C5E5" : "#477BFF";
    const outCol = outActive ? "#00FF66" : "#087A42";

    const ctrlSvg = (ip.ctrlBlocks || [["Control Logic", "State / Enable"]]).map(([t, s], idx, arr) => {
      const bw = arr.length > 2 ? 124 : 158;
      const gap = 22;
      const x = 152 + idx * (bw + gap);
      const arrow = idx < arr.length - 1
        ? `<line x1="${x + bw}" y1="64" x2="${x + bw + gap}" y2="64" stroke="${ctrlCol}" stroke-width="1.8" class="${ctrlActive ? "vx-flow-wire" : "vx-flow-slow"}"/>`
        : "";
      return `
        <rect x="${x}" y="40" width="${bw}" height="48" rx="6" fill="#17263A" stroke="${ctrlCol}" stroke-width="${ctrlActive ? 2 : 1.3}"/>
        <text x="${x + bw / 2}" y="60" fill="#F1F5F9" font-size="9.5" font-weight="700" text-anchor="middle">${esc(t)}</text>
        <text x="${x + bw / 2}" y="76" fill="${ctrlActive ? "#F5B942" : "#9AAABD"}" font-size="8" text-anchor="middle">${esc(s)}</text>
        ${arrow}`;
    }).join("");

    const dataSvg = (ip.dataBlocks || [["Datapath", "Core Transform"]]).map(([t, s], idx, arr) => {
      const bw = arr.length > 2 ? 124 : 158;
      const gap = 22;
      const x = 152 + idx * (bw + gap);
      const arrow = idx < arr.length - 1
        ? `<line x1="${x + bw}" y1="158" x2="${x + bw + gap}" y2="158" stroke="${dataCol}" stroke-width="2" class="${dataActive ? "vx-flow-wire" : "vx-flow-slow"}"/>`
        : "";
      return `
        <rect x="${x}" y="132" width="${bw}" height="52" rx="6" fill="#111D2E" stroke="${dataCol}" stroke-width="${dataActive ? 2.1 : 1.4}"/>
        <text x="${x + bw / 2}" y="154" fill="#F1F5F9" font-size="9.5" font-weight="700" text-anchor="middle">${esc(t)}</text>
        <text x="${x + bw / 2}" y="170" fill="${dataActive ? "#22C5E5" : "#9AAABD"}" font-size="8" text-anchor="middle">${esc(s)}</text>
        ${arrow}`;
    }).join("");

    const portsClean = String(ip.ports || "").split("|");
    const inPortLbl = (portsClean[0] || "Inputs").replace(/Inputs:\s*/i, "").trim().slice(0, 22);
    const outPortLbl = (portsClean[1] || "Outputs").replace(/Outputs?:\s*/i, "").trim().slice(0, 22);

    diagramContainer.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;background:#080D14;border-radius:8px;font-family:var(--mono);">
        <!-- Module Boundary -->
        <rect x="122" y="14" width="388" height="196" rx="10" fill="rgba(17,29,46,0.42)" stroke="#28384C" stroke-width="1.3"/>
        <text x="136" y="28" fill="#9AAABD" font-size="8.5" font-weight="700">MODULE HIERARCHY: ${esc(ip.rtlFile)}</text>

        <!-- Control Band Enclosure -->
        <rect x="136" y="32" width="360" height="66" rx="7" fill="rgba(245,185,66,0.04)" stroke="rgba(245,185,66,0.35)" stroke-dasharray="4 3"/>
        <text x="488" y="45" fill="#F5B942" font-size="7.5" font-weight="700" text-anchor="end">CONTROL PATH</text>
        ${ctrlSvg}

        <!-- Control -> Datapath Enable Coupling -->
        <line x1="250" y1="88" x2="250" y2="132" stroke="#F5B942" stroke-width="1.6" stroke-dasharray="4 3" class="${ctrlActive ? "vx-flow-wire" : ""}"/>
        <text x="256" y="114" fill="#F5B942" font-size="7.6">ctrl_en / mux_sel</text>

        <!-- Datapath Band Enclosure -->
        <rect x="136" y="120" width="360" height="76" rx="7" fill="rgba(34,197,229,0.04)" stroke="rgba(34,197,229,0.35)" stroke-dasharray="4 3"/>
        <text x="488" y="132" fill="#22C5E5" font-size="7.5" font-weight="700" text-anchor="end">DATAPATH</text>
        ${dataSvg}

        <!-- Input Rail + Clock & Reset -->
        <rect x="10" y="44" width="96" height="44" rx="6" fill="#111D2E" stroke="#F5B942"/>
        <text x="58" y="63" fill="#F5B942" font-size="8.5" font-weight="700" text-anchor="middle">CLK / RST Rail</text>
        <text x="58" y="78" fill="#9AAABD" font-size="7.5" text-anchor="middle">posedge / async</text>
        <line x1="106" y1="64" x2="152" y2="64" stroke="#F5B942" stroke-width="1.6" class="vx-flow-slow"/>

        <rect x="10" y="134" width="96" height="48" rx="6" fill="#111D2E" stroke="#22C5E5"/>
        <text x="58" y="153" fill="#22C5E5" font-size="8.2" font-weight="700" text-anchor="middle">Input Interfaces</text>
        <text x="58" y="168" fill="#F1F5F9" font-size="7.2" text-anchor="middle">${esc(inPortLbl)}</text>
        <line x1="106" y1="158" x2="152" y2="158" stroke="#22C5E5" stroke-width="1.8" class="${dataActive ? "vx-flow-wire" : "vx-flow-slow"}"/>

        <!-- Output Interface Rail -->
        <line x1="478" y1="158" x2="524" y2="158" stroke="${outCol}" stroke-width="2" class="${outActive ? "vx-flow-wire" : "vx-flow-slow"}"/>
        <rect x="524" y="130" width="106" height="56" rx="6" fill="#0B1F16" stroke="${outCol}" stroke-width="${outActive ? 2 : 1.3}"/>
        <text x="577" y="152" fill="#00FF66" font-size="8.2" font-weight="700" text-anchor="middle">Output Bus</text>
        <text x="577" y="168" fill="#F1F5F9" font-size="7.2" text-anchor="middle">${esc(outPortLbl)}</text>

        <!-- Bottom Cycle Tag -->
        <text x="320" y="226" fill="${ctrlActive ? "#F5B942" : "#22C5E5"}" font-size="8.8" font-weight="700" text-anchor="middle">${esc(f.title)}</text>
      </svg>`;

    if (animStatusEl) animStatusEl.textContent = `${f.title} — ${f.note}`;
    if (archExplainEl) {
      archExplainEl.innerHTML = `<strong>Control vs. Datapath Separation:</strong> ${esc(ip.docs)}<br/><span style="color:#F5B942;"><strong>Active Phase (${esc(f.title)}):</strong> ${esc(f.note)}</span>`;
    }
  }

  function renderDocs(ip) {
    if (!docsBoxEl) return;
    docsBoxEl.innerHTML = `
      <div class="lint-item pass" style="margin:0 0 0.65rem;">
        <div class="lint-head"><span class="sev-badge pass">${esc(ip.arch)}</span><strong>${esc(ip.title)} Specification</strong></div>
        <p class="lint-msg">${esc(ip.docs)}</p>
        <p class="lint-fix" style="margin-top:0.45rem;"><code>${esc(ip.ports)}</code></p>
      </div>
      <div class="lint-item" style="margin:0;border-left:3px solid #F5B942;">
        <div class="lint-head"><span class="sev-badge warn">DEBUGGING &amp; VERIFICATION CHECKLIST</span></div>
        <p class="lint-msg">${esc(ip.debugTips)}</p>
      </div>`;
  }

  function runSimulation() {
    const ip = IPS[currentKey] || IPS.full_adder;
    try {
      const result = window.VeltrixVerilog.simulate(rtlEditor.value, tbEditor.value, { maxTime: 350 });
      const lines = result.logs.map((l) => l.text);
      const hasFail = lines.some((t) => /\bFAIL\b/i.test(t));
      const zeroCycle = !result.timeline || (result.timeline.length <= 1 && (result.endTime || 0) === 0);

      if (simStatus) {
        if (zeroCycle) {
          simStatus.className = "sim-status warn";
          simStatus.textContent = `Zero-cycle simulation (0 ns) — add #delay steps or clock toggles in ${result.tbName || "testbench"} to inspect edges.`;
        } else if (hasFail) {
          simStatus.className = "sim-status err";
          simStatus.textContent = `Testbench reported FAIL on ${result.dutName} — inspect console & GTKWave trace.`;
        } else {
          simStatus.className = "sim-status ok";
          simStatus.textContent = `Simulation passed — ${result.dutName} verified by ${result.tbName} (${result.timeline.length} timesteps, 0–${result.endTime} ns).`;
        }
      }

      if (waveContainer && window.VeltrixWave) {
        const totalTime = Math.max(result.endTime || 0, result.timeline.length ? result.timeline[result.timeline.length - 1].time : 0, 10);
        if (waveRange) waveRange.textContent = `0 – ${totalTime} ns`;
        window.VeltrixWave.render(waveContainer, result, {
          illustrative: false,
          maxSignals: 10,
          onHoverText: (txt) => {
            if (waveHover) waveHover.textContent = txt || "Hover or click signal row to inspect values";
          }
        });
      }

      if (simConsole) {
        if (lines.length) {
          simConsole.textContent = lines.join("\n");
        } else {
          const rows = result.timeline.map((pt) => `t=${pt.time}ns: ` + result.signals.map((s) => `${s.name}=${pt.values[s.name]}`).join(" "));
          simConsole.textContent = rows.join("\n");
        }
      }
      if (logCount) logCount.textContent = `${lines.length || result.timeline.length} lines`;
      if (diagramLabel) diagramLabel.textContent = `${ip.title} Microarchitecture`;
      renderMicroarchDiagram(ip);
    } catch (err) {
      if (simStatus) {
        simStatus.className = "sim-status err";
        simStatus.textContent = `Syntax / Parse Error: ${err.message}`;
      }
      if (simConsole) {
        simConsole.textContent = `Error: ${err.message}\n\nCheck module/endmodule, semicolons, and matching port names.`;
      }
    }
  }

  function loadIp(key) {
    currentKey = IPS[key] ? key : "full_adder";
    const ip = IPS[currentKey];
    animIdx = 0;
    rtlEditor.value = ip.rtl;
    tbEditor.value = ip.tb;
    if (headingEl) headingEl.textContent = ip.title;
    if (descEl) descEl.textContent = ip.desc;
    if (archChipEl) archChipEl.textContent = ip.arch;
    if (rtlFilename) rtlFilename.textContent = ip.rtlFile;
    if (tbFilename) tbFilename.textContent = ip.tbFile;
    renderParams(ip);
    renderDocs(ip);
    renderIpTree(ipSearchEl ? ipSearchEl.value : "");
    runSimulation();
  }

  // Internal Workspace Section Switcher
  sectionTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.vpTab;
      sectionTabs.forEach((b) => b.classList.toggle("active", b === btn));
      if (panelEditor) panelEditor.classList.toggle("hidden", tab !== "all" && tab !== "editor");
      if (panelArch) panelArch.classList.toggle("hidden", tab !== "all" && tab !== "arch");
      if (panelSim) panelSim.classList.toggle("hidden", tab !== "all" && tab !== "sim");
      if (panelDocs) panelDocs.classList.toggle("hidden", tab !== "all" && tab !== "docs");
    });
  });

  // Cycle Animation Play / Pause / Reset / Step
  function stopAnim() {
    clearInterval(animTimer);
    animTimer = null;
    if (animPlayBtn) animPlayBtn.disabled = false;
    if (animPauseBtn) animPauseBtn.disabled = true;
  }
  if (animPlayBtn) {
    animPlayBtn.addEventListener("click", () => {
      stopAnim();
      animPlayBtn.disabled = true;
      if (animPauseBtn) animPauseBtn.disabled = false;
      animTimer = setInterval(() => {
        animIdx = (animIdx + 1) % 4;
        renderMicroarchDiagram(IPS[currentKey]);
      }, 1350);
    });
  }
  if (animPauseBtn) animPauseBtn.addEventListener("click", stopAnim);
  if (animResetBtn) {
    animResetBtn.addEventListener("click", () => {
      stopAnim();
      animIdx = 0;
      renderMicroarchDiagram(IPS[currentKey]);
    });
  }
  if (animStepBtn) {
    animStepBtn.addEventListener("click", () => {
      stopAnim();
      animIdx = (animIdx + 1) % 4;
      renderMicroarchDiagram(IPS[currentKey]);
    });
  }

  let debounce = null;
  const onEdit = () => {
    if (autoRunCheck && !autoRunCheck.checked) return;
    clearTimeout(debounce);
    debounce = setTimeout(runSimulation, 240);
  };
  rtlEditor.addEventListener("input", onEdit);
  tbEditor.addEventListener("input", onEdit);
  if (runBtn) runBtn.addEventListener("click", runSimulation);
  if (resetBtn) resetBtn.addEventListener("click", () => loadIp(currentKey));
  if (saveCustomBtn) {
    saveCustomBtn.addEventListener("click", () => {
      if (IPS.custom) {
        IPS.custom.rtl = rtlEditor.value;
        IPS.custom.tb = tbEditor.value;
      }
      try {
        localStorage.setItem("veltrix_custom_rtl", JSON.stringify({ rtl: rtlEditor.value, tb: tbEditor.value }));
      } catch (_) {}
      if (simStatus) {
        simStatus.className = "sim-status ok";
        simStatus.textContent = "Saved custom RTL & Testbench to browser storage.";
      }
    });
  }
  if (dlRtlBtn) {
    dlRtlBtn.addEventListener("click", () => {
      const ip = IPS[currentKey] || IPS.full_adder;
      const blob = new Blob([rtlEditor.value + "\n\n" + tbEditor.value], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = ip.rtlFile || "design.v";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 400);
    });
  }
  if (ipSearchEl) ipSearchEl.addEventListener("input", () => renderIpTree(ipSearchEl.value));

  const queryIp = new URLSearchParams(window.location.search).get("ip");
  loadIp(queryIp && IPS[queryIp] ? queryIp : "sync_fifo");
})();
