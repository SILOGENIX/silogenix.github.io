/**
 * Silogenix Central RTL Engineering Workspace (Verilog Playground + Microarchitecture + IPs)
 */
(function () {
  "use strict";

  const rtlEditor = document.getElementById("rtl-editor");
  const tbEditor = document.getElementById("tb-editor");
  const ipTreeEl = document.getElementById("vp-ip-tree");
  if (!rtlEditor || !tbEditor || !ipTreeEl || !window.SILOGENIX_VP_IPS) return;

  const IPS = window.SILOGENIX_VP_IPS;
  const CATS = window.SILOGENIX_VP_CATEGORIES || [];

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
  const dlVcdBtn = document.getElementById("vp-dl-vcd");
  const copyRtlBtn = document.getElementById("vp-copy-rtl");
  const compileBtn = document.getElementById("vp-compile-btn");

  const animPlayBtn = document.getElementById("vp-anim-play");
  const animPauseBtn = document.getElementById("vp-anim-pause");
  const animResetBtn = document.getElementById("vp-anim-reset");
  const animStepBtn = document.getElementById("vp-anim-step");
  const animSpeedSel = document.getElementById("vp-anim-speed");
  const animStatusEl = document.getElementById("vp-anim-status");
  let lastSimResult = null;

  const sectionTabs = document.querySelectorAll("[data-vp-tab]");
  const panelEditor = document.getElementById("vp-sec-editor");
  const panelArch = document.getElementById("vp-sec-arch");
  const panelSim = document.getElementById("vp-sec-sim");
  const panelDocs = document.getElementById("vp-sec-docs");

  try {
    const saved = JSON.parse(localStorage.getItem("silogenix_custom_rtl") || "null");
    if (saved && saved.rtl && saved.tb && IPS.custom) {
      IPS.custom.rtl = saved.rtl;
      IPS.custom.tb = saved.tb;
    }
  } catch (_) {}

  const ANIM_SCRIPTS = {
    comb: [
      { title: "Step 0/3 \u2022 Inputs Applied", activeZone: "ctrl", note: "Combinational inputs settle; there is no clock, valid, or ready handshake in this design." },
      { title: "Step 1/3 \u2022 Logic Propagates", activeZone: "data", note: "Signals ripple through the gate network (XOR/AND/OR trees) after a short propagation delay." },
      { title: "Step 2/3 \u2022 Outputs Settle", activeZone: "out", note: "Outputs reach their final values for the current input vector; glitches may appear while paths reconverge." },
      { title: "Step 3/3 \u2022 Next Vector", activeZone: "both", note: "Change any input and the outputs recompute immediately \u2014 pure combinational behaviour, no state is stored." }
    ],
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
          <span class="pane-hint">legal ${p.min}–${p.max}, default ${p.def}</span>
        </label><span class="vp-param-warn" data-warn-for="${esc(p.name)}" role="status"></span>`;
    }).join("");

    paramBarEl.querySelectorAll(".vp-param-inp").forEach((inp) => {
      inp.addEventListener("input", () => {
        const pname = inp.dataset.paramName;
        const spec = (ip.params || []).find((x) => x.name === pname) || {};
        const raw = parseInt(inp.value, 10);
        const warn = paramBarEl.querySelector(`[data-warn-for="${pname}"]`);
        const outOfRange = !Number.isFinite(raw) || raw < spec.min || raw > spec.max;
        const pval = outOfRange ? Math.min(spec.max ?? raw, Math.max(spec.min ?? 0, raw || spec.def || 0)) : raw;
        if (warn) warn.textContent = outOfRange ? `⚠ ${pname}=${inp.value} outside legal ${spec.min}–${spec.max}; using ${pval} (boundary values can break pointer/width math — test min & max).` : "";
        const re = new RegExp(`(parameter\\s+${pname}\\s*=\\s*)\\d+`);
        if (re.test(rtlEditor.value)) {
          rtlEditor.value = rtlEditor.value.replace(re, `$1${pval}`);
          runSimulation();
        }
      });
    });
  }

  function getPortLists(portsText) {
    const parts = String(portsText || "").split("|");
    const parseSide = (s, prefixRe) =>
      String(s || "").replace(prefixRe, "").split(",").map((x) => x.trim()).filter(Boolean);
    const ins = parseSide(parts[0], /^Inputs:\s*/i);
    const outs = parseSide(parts[1], /^Outputs?:\s*/i);
    const clkRst = ins.filter((p) => /^(?:clk|pclk|hclk|aclk|sclk|wr_clk|rd_clk|rst|rst_n|presetn|hresetn|aresetn)/i.test(p));
    const dataIns = ins.filter((p) => !clkRst.includes(p));
    return {
      clkRst: clkRst.length ? clkRst : ["comb (no clk)"],
      inPins: (dataIns.length ? dataIns : ins).slice(0, 4),
      outPins: outs.slice(0, 4)
    };
  }

  function syncWaveCursorFromAnim() {
    if (!lastSimResult || !lastSimResult.timeline || !lastSimResult.timeline.length) return null;
    const tl = lastSimResult.timeline;
    const idx = Math.min(tl.length - 1, Math.round((animIdx / 3) * (tl.length - 1)));
    const pt = tl[idx] || tl[0];
    if (waveContainer && typeof waveContainer._vxWaveSetTime === "function") {
      waveContainer._vxWaveSetTime(pt.time);
    }
    return pt;
  }

  function renderMicroarchDiagram(ip) {
    if (!diagramContainer) return;
    const frames = ANIM_SCRIPTS[ip.anim] || ANIM_SCRIPTS.pipeline;
    const f = frames[animIdx % frames.length];
    const ctrlActive = f.activeZone === "ctrl" || f.activeZone === "both";
    const dataActive = f.activeZone === "data" || f.activeZone === "both" || f.activeZone === "out";
    const outActive = f.activeZone === "out" || f.activeZone === "both";

    const snapPt = syncWaveCursorFromAnim();
    const fmtPinVal = (pinLabel) => {
      if (!snapPt || !snapPt.values) return "";
      const name = pinLabel.replace(/\[[^\]]+\]/g, "").trim();
      const v = snapPt.values[name];
      return v !== undefined ? `=${v}` : "";
    };

    const w = 680;
    const h = 250;
    const ctrlCol = ctrlActive ? "#F5B942" : "#64748B";
    const dataCol = dataActive ? "#22C5E5" : "#477BFF";
    const outCol = outActive ? "#00FF66" : "#087A42";

    const { clkRst, inPins, outPins } = getPortLists(ip.ports);

    const ctrlSvg = (ip.ctrlBlocks || [["Control Logic", "State / Enable"]]).map(([t, s], idx, arr) => {
      const bw = arr.length > 2 ? 114 : 152;
      const gap = 20;
      const x = 166 + idx * (bw + gap);
      const arrow = idx < arr.length - 1
        ? `<line x1="${x + bw}" y1="68" x2="${x + bw + gap}" y2="68" stroke="${ctrlCol}" stroke-width="1.8" class="${ctrlActive ? "vx-flow-wire" : "vx-flow-slow"}"/>`
        : "";
      return `
        <rect x="${x}" y="44" width="${bw}" height="46" rx="6" fill="#17263A" stroke="${ctrlCol}" stroke-width="${ctrlActive ? 2 : 1.3}"/>
        <text x="${x + bw / 2}" y="64" fill="#F1F5F9" font-size="9.2" font-weight="700" text-anchor="middle">${esc(t)}</text>
        <text x="${x + bw / 2}" y="79" fill="${ctrlActive ? "#F5B942" : "#9AAABD"}" font-size="7.8" text-anchor="middle">${esc(s)}</text>
        ${arrow}`;
    }).join("");

    const dataSvg = (ip.dataBlocks || [["Datapath", "Core Transform"]]).map(([t, s], idx, arr) => {
      const bw = arr.length > 2 ? 114 : 152;
      const gap = 20;
      const x = 166 + idx * (bw + gap);
      const arrow = idx < arr.length - 1
        ? `<line x1="${x + bw}" y1="164" x2="${x + bw + gap}" y2="164" stroke="${dataCol}" stroke-width="2" class="${dataActive ? "vx-flow-wire" : "vx-flow-slow"}"/>`
        : "";
      return `
        <rect x="${x}" y="138" width="${bw}" height="52" rx="6" fill="#111D2E" stroke="${dataCol}" stroke-width="${dataActive ? 2.1 : 1.4}"/>
        <text x="${x + bw / 2}" y="160" fill="#F1F5F9" font-size="9.2" font-weight="700" text-anchor="middle">${esc(t)}</text>
        <text x="${x + bw / 2}" y="176" fill="${dataActive ? "#22C5E5" : "#9AAABD"}" font-size="7.8" text-anchor="middle">${esc(s)}</text>
        ${arrow}`;
    }).join("");

    const inPinsSvg = inPins.map((p, i) => {
      const py = 132 + i * 19;
      return `
        <text x="12" y="${py + 3}" fill="#22C5E5" font-size="7.8" font-weight="700">${esc(p)}${esc(fmtPinVal(p))}</text>
        <line x1="108" y1="${py}" x2="152" y2="${py}" stroke="#22C5E5" stroke-width="1.6" marker-end="url(#vp-arrow-in)" class="${dataActive ? "vx-flow-wire" : "vx-flow-slow"}"/>`;
    }).join("");

    const outPinsSvg = outPins.map((p, i) => {
      const py = 132 + i * 19;
      return `
        <line x1="518" y1="${py}" x2="554" y2="${py}" stroke="${outCol}" stroke-width="1.6" marker-end="url(#vp-arrow-out)" class="${outActive ? "vx-flow-wire" : "vx-flow-slow"}"/>
        <text x="560" y="${py + 3}" fill="#00FF66" font-size="7.8" font-weight="700">${esc(p)}${esc(fmtPinVal(p))}</text>`;
    }).join("");

    const timeNote = snapPt ? ` • t=${snapPt.time}ns` : "";

    diagramContainer.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <defs>
          <marker id="vp-arrow-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#22C5E5"/>
          </marker>
          <marker id="vp-arrow-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="${outCol}"/>
          </marker>
        </defs>

        <!-- Module Boundary -->
        <rect x="148" y="14" width="372" height="202" rx="10" fill="rgba(17,29,46,0.45)" stroke="#28384C" stroke-width="1.4"/>
        <text x="160" y="29" fill="#9AAABD" font-size="8.4" font-weight="700">MODULE: ${esc(ip.rtlFile)}</text>

        <!-- Control Band Enclosure -->
        <rect x="158" y="34" width="352" height="68" rx="7" fill="rgba(245,185,66,0.04)" stroke="rgba(245,185,66,0.38)" stroke-dasharray="4 3"/>
        <text x="502" y="45" fill="#F5B942" font-size="7.5" font-weight="700" text-anchor="end">CONTROL PATH</text>
        ${ctrlSvg}

        <!-- Control -> Datapath Enable Coupling -->
        <line x1="258" y1="90" x2="258" y2="138" stroke="#F5B942" stroke-width="1.6" stroke-dasharray="4 3" class="${ctrlActive ? "vx-flow-wire" : ""}"/>
        <text x="265" y="118" fill="#F5B942" font-size="7.5">ctrl_en / mux_sel</text>

        <!-- Datapath Band Enclosure -->
        <rect x="158" y="124" width="352" height="82" rx="7" fill="rgba(34,197,229,0.04)" stroke="rgba(34,197,229,0.38)" stroke-dasharray="4 3"/>
        <text x="502" y="135" fill="#22C5E5" font-size="7.5" font-weight="700" text-anchor="end">DATAPATH</text>
        ${dataSvg}

        <!-- Explicit CLK / RST Pins + Edge Symbol -->
        <rect x="8" y="36" width="120" height="50" rx="6" fill="#111D2E" stroke="#F5B942"/>
        <polygon points="148,54 156,59 148,64" fill="#F5B942"/>
        <text x="68" y="54" fill="#F5B942" font-size="8.2" font-weight="700" text-anchor="middle">CLK &amp; RST PINS</text>
        <text x="68" y="70" fill="#F1F5F9" font-size="7.6" text-anchor="middle">${esc(clkRst.join(", ").slice(0, 22))}</text>
        <line x1="128" y1="59" x2="148" y2="59" stroke="#F5B942" stroke-width="1.8" class="vx-flow-slow"/>

        <!-- Named Input Ports (DIR: IN ->) -->
        <rect x="8" y="108" width="102" height="98" rx="6" fill="rgba(17,29,46,0.75)" stroke="#28384C"/>
        <text x="14" y="120" fill="#9AAABD" font-size="7.2" font-weight="700">INPUT PORTS (IN &rarr;)</text>
        ${inPinsSvg}

        <!-- Named Output Ports (DIR: -> OUT) -->
        <rect x="556" y="108" width="116" height="98" rx="6" fill="rgba(11,31,22,0.72)" stroke="#28384C"/>
        <text x="562" y="120" fill="#9AAABD" font-size="7.2" font-weight="700">OUTPUT PORTS (&rarr; OUT)</text>
        ${outPinsSvg}

        <!-- Bottom Cycle & Waveform Cursor Sync Tag -->
        <text x="340" y="236" fill="${ctrlActive ? "#F5B942" : "#22C5E5"}" font-size="8.8" font-weight="700" text-anchor="middle">${esc(f.title)}${esc(timeNote)}</text>
      </svg>`;

    if (animStatusEl) animStatusEl.textContent = `${f.title}${timeNote} — ${f.note}`;
    if (archExplainEl) {
      archExplainEl.innerHTML = `<strong>Control vs. Datapath Separation:</strong> ${esc(ip.docs)}<br/><span style="color:var(--amber);"><strong>Active Phase (${esc(f.title)}${esc(timeNote)}):</strong> ${esc(f.note)}</span>`;
    }
  }

  function renderDocs(ip) {
    if (!docsBoxEl) return;
    const tradeoffs = ip.tradeoffs || `Trades register pipeline/area overhead against higher operating frequency (F_max), glitch-free outputs, and simpler STA signoff margins.`;
    const iq = ip.iq || `How would you parameterize ${ip.title} cleanly across bit widths, prevent X-propagation on reset, and verify corner cases with assertions?`;
    const pl = getPortLists(ip.ports);
    const paramRows = (ip.params || []).map((p) => `<tr><td><code>${esc(p.name)}</code></td><td>${p.def}</td><td>${p.min}–${p.max}</td><td>${esc(p.desc)}</td></tr>`).join("");
    docsBoxEl.innerHTML = `
      <p class="v6-exec-label"><strong>Execution transparency:</strong> ▶ Executed simulation = SILOGENIX in-browser educational Verilog engine (teaching subset, not Icarus/VCS) · 🔍 Static inspection = lint/parse checks · 📘 Reference = docs/diagram below. Download the bundle to run a real simulator locally.</p>
      <details class="spec-subsec" open style="margin-top:0;">
        <summary>0. Structured IP Panel — spec, interface, parameters, corner cases</summary>
        <div class="spec-subsec-inner">
          <p><strong>Functional spec:</strong> ${esc(ip.desc)}</p>
          <p><strong>Interface:</strong> clock/reset <code>${esc(pl.clkRst.join(", "))}</code> · inputs <code>${esc(pl.inPins.join(", "))}</code> · outputs <code>${esc(pl.outPins.join(", "))}</code><br/><code>${esc(ip.ports)}</code></p>
          ${paramRows ? `<div class="judge-table-wrap"><table><thead><tr><th>Parameter</th><th>Default</th><th>Legal range</th><th>Meaning</th></tr></thead><tbody>${paramRows}</tbody></table></div>` : "<p>No parameters — fixed-function/sandbox IP.</p>"}
          <p><strong>Corner cases to test:</strong> reset asserted mid-operation, min/max parameter values, simultaneous input changes/backpressure, boundary counts (empty/full, wrap-around), X-propagation before first reset.</p>
          <p><strong>Common bugs & trade-offs:</strong> see debugging checklist and trade-offs sections below.</p>
        </div>
      </details>
      <details class="spec-subsec" open>
        <summary>1. Functional Specification &amp; Interface Signals (${esc(ip.arch)})</summary>
        <div class="spec-subsec-inner">
          <p style="margin:0 0 0.55rem;">${esc(ip.docs)}</p>
          <p class="lint-fix" style="margin:0;"><code>${esc(ip.ports)}</code></p>
        </div>
      </details>
      <details class="spec-subsec" open>
        <summary>2. Common Failure Scenarios &amp; Debugging Checklist</summary>
        <div class="spec-subsec-inner">${esc(ip.debugTips)}</div>
      </details>
      <details class="spec-subsec">
        <summary>3. Design Trade-Offs &amp; Synthesis Considerations</summary>
        <div class="spec-subsec-inner">${esc(tradeoffs)}</div>
      </details>
      <details class="spec-subsec">
        <summary>4. Technical Interview Questions</summary>
        <div class="spec-subsec-inner"><strong>Core Interview Prompt:</strong> ${esc(iq)}</div>
      </details>`;
  }

  function runSimulation() {
    const ip = IPS[currentKey] || IPS.full_adder;
    try {
      const result = window.SilogenixVerilog.simulate(rtlEditor.value, tbEditor.value, { maxTime: 350 });
      lastSimResult = result;
      const lines = result.logs.map((l) => l.text);
      const hasFail = lines.some((t) => /\bFAIL\b/i.test(t));
      const hasPass = lines.some((t) => /\bPASS\b/i.test(t));
      const zeroCycle = !result.timeline || (result.timeline.length <= 1 && (result.endTime || 0) === 0);

      if (simStatus) {
        if (zeroCycle) {
          simStatus.className = "sim-status warn";
          simStatus.textContent = `Zero-cycle simulation (0 ns) — add #delay steps or clock toggles in ${result.tbName || "testbench"} to inspect edges.`;
        } else if (hasFail) {
          simStatus.className = "sim-status err";
          simStatus.textContent = `Testbench reported FAIL on ${result.dutName} — inspect console & waveform trace.`;
        } else if (hasPass) {
          simStatus.className = "sim-status ok";
          simStatus.textContent = `Educational simulation passed (in-browser engine, not Icarus/VCS) — ${result.dutName} verified by ${result.tbName} (${result.timeline.length} timesteps, 0–${result.endTime} ns).`;
        } else {
          simStatus.className = "sim-status warn";
          simStatus.textContent = `Simulation finished with NO PASS/FAIL assertions (in-browser engine) — ${result.dutName} (${result.timeline.length} timesteps, 0–${result.endTime} ns).`;
        }
      }

      if (waveContainer && window.SilogenixWave) {
        const totalTime = Math.max(result.endTime || 0, result.timeline.length ? result.timeline[result.timeline.length - 1].time : 0, 10);
        if (waveRange) waveRange.textContent = `0 – ${totalTime} ns`;
        window.SilogenixWave.render(waveContainer, result, {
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
    const crumb = document.getElementById("vp-breadcrumb");
    if (crumb) { const cat = CATS.find((c) => c.id === ip.cat); crumb.textContent = `RTL Playground › ${cat ? cat.label.replace(/^\d+\.\s*/, "") : ip.cat} › ${ip.title} (${ip.rtlFile})`; }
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
  function startAnimLoop() {
    stopAnim();
    if (animPlayBtn) animPlayBtn.disabled = true;
    if (animPauseBtn) animPauseBtn.disabled = false;
    const ms = Math.max(250, parseInt(animSpeedSel ? animSpeedSel.value : "1200", 10) || 1200);
    animTimer = setInterval(() => {
      animIdx = (animIdx + 1) % 4;
      renderMicroarchDiagram(IPS[currentKey]);
    }, ms);
  }
  if (animPlayBtn) animPlayBtn.addEventListener("click", startAnimLoop);
  if (animSpeedSel) {
    animSpeedSel.addEventListener("change", () => {
      if (animTimer) startAnimLoop();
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
  if (compileBtn) compileBtn.addEventListener("click", () => {
    try {
      const mods = window.SilogenixVerilog.parse(`${rtlEditor.value}\n${tbEditor.value}`);
      const summary = mods.map((m) => `${m.name} (${(m.ports || []).length} ports)`).join(", ");
      if (simStatus) { simStatus.className = "sim-status ok"; simStatus.textContent = `Compile OK (in-browser parser): ${summary || "parsed cleanly"}`; }
      if (simConsole) simConsole.textContent = `Syntax check passed.\nModules: ${summary}`;
      if (logCount) logCount.textContent = `${mods.length} modules`;
    } catch (err) {
      if (simStatus) { simStatus.className = "sim-status err"; simStatus.textContent = `Compile Error: ${err.message}`; }
      if (simConsole) simConsole.textContent = `Compile Error: ${err.message}`;
    }
  });
  if (copyRtlBtn) copyRtlBtn.addEventListener("click", () => {
    try { navigator.clipboard.writeText(rtlEditor.value); copyRtlBtn.textContent = "Copied!"; setTimeout(() => { copyRtlBtn.textContent = "Copy RTL"; }, 1200); } catch (_) {}
  });
  if (dlVcdBtn) dlVcdBtn.addEventListener("click", () => {
    if (!lastSimResult || !window.SilogenixExportVCD) {
      if (simStatus) { simStatus.className = "sim-status warn"; simStatus.textContent = "Run a simulation first before exporting VCD."; }
      return;
    }
    const vcd = window.SilogenixExportVCD(lastSimResult, lastSimResult.dutName || "dut");
    if (!vcd) return;
    const blob = new Blob([vcd], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${lastSimResult.dutName || "sim"}.vcd`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  });
  if (resetBtn) resetBtn.addEventListener("click", () => loadIp(currentKey));
  if (saveCustomBtn) {
    saveCustomBtn.addEventListener("click", () => {
      if (IPS.custom) {
        IPS.custom.rtl = rtlEditor.value;
        IPS.custom.tb = tbEditor.value;
      }
      try {
        localStorage.setItem("silogenix_custom_rtl", JSON.stringify({ rtl: rtlEditor.value, tb: tbEditor.value }));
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

  const qs = new URLSearchParams(window.location.search);
  const queryIp = qs.get("ip") || qs.get("ex");
  loadIp(queryIp && IPS[queryIp] ? queryIp : "sync_fifo");
})();
