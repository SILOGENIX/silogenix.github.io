/* Silogenix V2.1 — Interactive 16-Stage ASIC Flow Explorer (In-Card Hover Expansion + Animated Flow Pipes) */
(function () {
  const wrap = document.getElementById("asic-flow-wrap");
  const pipesSvg = document.getElementById("asic-flow-pipes");
  const grid = document.getElementById("asic-stage-grid");
  if (!grid || !wrap) return;

  const STAGES = [
    { id: "01", name: "RTL Design", phase: "Front-End", link: "verilog-play.html", desc: "Capture microarchitecture in synthesizable Verilog/SystemVerilog with clean FSMs, valid/ready protocols & reset conventions.", inputs: "Inputs: Microarchitecture Spec, Bus Interface Docs, CSR Map", outputs: "Outputs: Synthesizable RTL (.v / .sv), Filelists (.f)", reports: "Checks: Behavioral Simulation & Code Reviews", impact: "Bad RTL structure (unregistered outputs, giant combo cones) locks in critical paths early." },
    { id: "02", name: "RTL Elaboration", phase: "Front-End", link: "synthesis.html", desc: "Compile parameters, generate loops, and resolve module hierarchy into generic unmapped GTECH logic before technology mapping.", inputs: "Inputs: RTL files, Parameter configs, `define macros", outputs: "Outputs: Elaborated generic netlist database", reports: "Reports: Unresolved instances, parameter widths, blackboxes", impact: "Parameterization typos or floating ports show up immediately as elaboration errors/warnings." },
    { id: "03", name: "Lint", phase: "Signoff Check", link: "lint.html", desc: "Static structural analysis catching inferred latches, blocking-in-seq, combo loops, width mismatches & undriven nets.", inputs: "Inputs: RTL, filelist (.f), waiver files", outputs: "Outputs: Clean signed-off RTL + approved waiver list", reports: "Reports: SpyGlass/AscentLint Fatal, Error & Warning logs", impact: "Eliminates simulation-vs-synthesis mismatches and X-propagation hazards before gate synthesis." },
    { id: "04", name: "CDC & RDC", phase: "Signoff Check", link: "cdc.html", desc: "Verify every Clock Domain Crossing and Reset Domain Crossing has legal synchronizers, no upstream glitches & zero convergence.", inputs: "Inputs: RTL, SDC clock definitions, CDC constraints", outputs: "Outputs: Verified synchronizer topology & FIFO constraints", reports: "Reports: Unsynced crossings, reset-sync, convergence checks", impact: "Avoids silicon random metastability failures that never fail zero-delay RTL simulation." },
    { id: "05", name: "Synthesis", phase: "RTL-to-Gates", link: "synthesis.html", desc: "Map generic RTL into technology standard cells (.lib) while optimizing area, timing, power, FSM encoding & retiming.", inputs: "Inputs: RTL, Target/Link .lib, SDC, UPF (if multi-power)", outputs: "Outputs: Gate-level Netlist (.v), mapped SDC, SDF, DEF/DDC", reports: "Reports: Area, QoR, Clock-gating, Timing & Check_design", impact: "High-fanout buffering and Multi-Vt (LVT/HVT) choices set initial timing vs leakage balance." },
    { id: "06", name: "Static Timing (STA)", phase: "Timing Signoff", link: "timing.html", desc: "Vectorless worst-case path analysis across Setup, Hold, Recovery/Removal, Min Pulse Width & Multi-Mode Multi-Corner (MMMC).", inputs: "Inputs: Gate Netlist, .lib (PVT corners), SDC, SPEF (post-P&R)", outputs: "Outputs: WNS/TNS Signoff Pass, Timing ECO fix lists", reports: "Reports: Setup/Hold paths, CRPR, Max Cap/Tran DRCs", impact: "Proves deterministic operation across Slow/Cold/Hot/Fast silicon corners." },
    { id: "07", name: "Low Power & UPF", phase: "Power Flow", link: "power.html", desc: "Insert Integrated Clock Gating (ICG), MTCMOS power switches, Isolation clamps, Level Shifters & Retention Flops per UPF.", inputs: "Inputs: UPF power intent, RTL/Netlist, Multi-Vt .lib", outputs: "Outputs: Power-aware Netlist, UPF' output intent", reports: "Reports: CLP / VC LP structural checks & Dynamic/Leakage PX", impact: "Controls battery life and prevents thermal throttling on SoC cores." },
    { id: "08", name: "DFT Insertion", phase: "Testability", link: "verification.html", desc: "Replace flip-flops with scan cells, stitch scan chains, add test-clock OCC muxes, ATPG compression & Memory BIST.", inputs: "Inputs: Synthesized Netlist, Scan/OCC constraints, CTL models", outputs: "Outputs: Scan-stitched Netlist, ScanDEF, ATPG STIL patterns", reports: "Reports: Stuck-at & At-speed transition fault coverage (%)", impact: "Requires test_mode (not scan_en!) gating/bypass on async resets and generated clocks so ATE hits >99% fault coverage." },
    { id: "09", name: "Floorplanning", phase: "Physical Design", desc: "Define die/core aspect ratio, place big SRAM/PLL macros cleanly, allocate I/O pad rings, and reserve blockages.", inputs: "Inputs: Scan Netlist, LEF tech/macros, SDC, UPF", outputs: "Outputs: Floorplan DEF, Power Grid mesh plan", reports: "Reports: Macro utilization, pin density, flyline congestion", impact: "Poor macro channels choke inter-block buses and cripple timing across the die." },
    { id: "10", name: "Placement", phase: "Physical Design", desc: "Place millions of standard cells onto legal core rows while minimizing wirelength, routing congestion & setup timing.", inputs: "Inputs: Floorplan DEF, Netlist, SDC, ScanDEF", outputs: "Outputs: Placed DEF with HFNS & scan-reordered chains", reports: "Reports: Overflow congestion maps, density, setup WNS/TNS", impact: "Long high-fanout RTL decoders explode congestion; SYNC_FF cells must stay tightly co-located." },
    { id: "11", name: "Clock Tree Synth (CTS)", phase: "Physical Design", desc: "Build balanced buffer/inverter H-trees from clock roots to every flip-flop CK pin minimizing skew and insertion delay.", inputs: "Inputs: Placed DEF, Clock latency/skew targets, NDR rules", outputs: "Outputs: CTS DEF with clock shields + propagated clocks", reports: "Reports: Global/local skew, latency, clock power, Hold timing", impact: "Post-CTS Hold violations appear here because real clock skew replaces ideal pre-CTS skew assumptions!" },
    { id: "12", name: "Routing", phase: "Physical Design", desc: "Global & Detailed Metal Routing (M1..Mx) connecting all signal nets via vias while satisfying spacing, shielding & antenna rules.", inputs: "Inputs: Post-CTS DEF, Tech LEF, Antenna & Via rules", outputs: "Outputs: Fully routed DEF / GDSII / OASIS", reports: "Reports: Detailed Route DRC shorts/opens, crosstalk delta-delay", impact: "SI/crosstalk coupling on adjacent parallel nets degrades setup/hold on long buses." },
    { id: "13", name: "Parasitic Extraction", phase: "Signoff Extraction", desc: "Extract true 3D distributed Resistance (R) and Capacitance (C) of every routed metal trace & via across corners.", inputs: "Inputs: Routed DEF, Foundry ITF / QRC techfiles", outputs: "Outputs: SPEF / DSPF parasitic files", reports: "Reports: Net capacitance distribution, coupling cap ratios", impact: "Replaces rough WLMs with physical RC delays for accurate final STA & SI analysis." },
    { id: "14", name: "Physical Verification", phase: "Signoff Physical", desc: "Run foundry DRC (Design Rule Check), LVS (Layout vs Schematic), ERC, and Antenna checks on merged GDSII.", inputs: "Inputs: Merged GDSII + macro GDS, LVS Netlist, Foundry Rule Deck", outputs: "Outputs: Zero-DRC / Clean LVS database ready for Mask Shop", reports: "Reports: DRC spacing/width density, LVS compare point match", impact: "Any floating bulk well-tie, density error, or LVS short blocks tape-out!" },
    { id: "15", name: "Final Signoff", phase: "Signoff Closure", link: "timing.html", desc: "Run Multi-Corner Multi-Mode (MMMC) PrimeTime STA + SI, RedHawk/Voltus IR-Drop & EM, Formality LEC & GLS.", inputs: "Inputs: Routed Netlist, SPEF, AOCV/POCV derates, UPF", outputs: "Outputs: Tape-out Golden Signoff Approval", reports: "Reports: 0 Setup/Hold/DRCs, Dynamic/Static IR < budget, LEC PASS", impact: "Final gate before shipping GDSII masks to the semiconductor foundry." },
    { id: "16", name: "ECO (Engineering Change)", phase: "Post-Route / Silicon", desc: "Apply surgical Timing (Vt swap/sizing/buffer) or Functional fixes using spare cells (Base-frozen) or metal-only layers.", inputs: "Inputs: ECO change script, Routed DEF, Spare-cell map", outputs: "Outputs: Patched Netlist + incremental re-routed GDS", reports: "Reports: LEC equivalence + incremental STA & DRC pass", impact: "Knowing how to map combinational spare cells saves millions vs re-spinning base silicon masks!" }
  ];

  let activeIdx = 0;

  const phaseClass = (phase) => {
    if (/Signoff|Physical Verif|Extraction/i.test(phase)) return "phase-signoff";
    if (/Synthesis|Timing|Power|Testability/i.test(phase)) return "phase-synth";
    if (/Physical Design|Post-Route/i.test(phase)) return "phase-pd";
    return "phase-fe";
  };

  grid.innerHTML = STAGES.map((st, idx) => `
    <div class="vp-select-btn asic-stage-card ${phaseClass(st.phase)}" data-stage="${st.id}" data-idx="${idx}" tabindex="0" role="group" aria-label="Stage ${st.id}: ${st.name}">
      <div class="asic-stage-top">
        <span class="asic-stage-num">STAGE ${st.id}</span>
        <span class="asic-stage-phase">${st.phase}</span>
      </div>
      <span class="asic-stage-name">${st.name}</span>
      <div class="asic-card-details" aria-hidden="true">
        <p class="asic-card-desc">${st.desc}</p>
        <div class="asic-card-meta">${st.inputs}\n${st.outputs}\n${st.reports}</div>
        <p class="asic-card-impact"><strong>Impact:</strong> ${st.impact}</p>
        ${st.link ? `<a href="${st.link}" class="btn btn-sm btn-primary asic-card-lab-link">Open ${st.name} Lab &rarr;</a>` : ""}
      </div>
    </div>
  `).join("");

  function drawFlowPipes() {
    if (window.SilogenixRenderPipes) {
      window.SilogenixRenderPipes(wrap, pipesSvg, ".asic-stage-card", activeIdx);
    }
  }

  let pinnedIdx = null;

  function expandStage(idx, pinToggle) {
    if (pinToggle) {
      pinnedIdx = pinnedIdx === idx ? null : idx;
    }
    const targetIdx = idx !== null ? idx : pinnedIdx;
    if (typeof targetIdx === "number") {
      activeIdx = Math.max(0, Math.min(STAGES.length - 1, targetIdx));
    }
    grid.querySelectorAll(".asic-stage-card").forEach((card, i) => {
      const isExpanded = targetIdx !== null && i === targetIdx;
      card.classList.toggle("active", i === activeIdx);
      card.classList.toggle("expanded", isExpanded);
      const det = card.querySelector(".asic-card-details");
      if (det) det.setAttribute("aria-hidden", isExpanded ? "false" : "true");
    });
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(drawFlowPipes);
    setTimeout(drawFlowPipes, 180);
  }

  grid.querySelectorAll(".asic-stage-card").forEach((card, idx) => {
    card.addEventListener("mouseenter", () => expandStage(idx, false));
    card.addEventListener("focusin", () => expandStage(idx, false));
    card.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      expandStage(idx, true);
    });
  });

  grid.addEventListener("mouseleave", () => {
    expandStage(pinnedIdx, false);
  });

  drawFlowPipes();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(drawFlowPipes).observe(wrap);
  }
  window.addEventListener("resize", drawFlowPipes);

  /* --- Section 2: Interactive PD & DFT Left-List / Right-Inspector Explorer --- */
  const PD_TOPICS = {
    congestion: {
      tag: "Placement & Congestion",
      tagCls: "amber",
      title: "Wide MUXes & High Fanout Nets",
      link: "synthesis.html",
      linkText: "Explore in Synthesis Lab →",
      desc: "Massive 64:1 crossbars or giant un-pipelined priority decoders force hundreds of wires through the same Metal tracks during Placement & Global Routing, causing overflow shorts, crosstalk delta-delay spikes, and severe timing degradation.",
      specs: "Root Cause Signals:\n• Un-pipelined 32:1 / 64:1 MUX trees\n• High-fanout decode buses (>32 sinks)\n• SRAM pin-channel Pin-Density bursts",
      fix: "RTL & PD Remedies:\n• Break wide fan-in cones into 2-stage pipelines\n• Replicate fanout-heavy control registers\n• Add partial placement blockages & SRAM halos",
      svg: `
        <rect x="14" y="18" width="286" height="128" rx="8" fill="#080D14" stroke="rgba(245,158,11,0.4)"/>
        <text x="157" y="36" fill="#fbbf24" font-size="10" font-weight="700" text-anchor="middle">UN-PIPELINED 64:1 CROSSBAR (CONGESTED)</text>
        <rect x="28" y="52" width="54" height="72" rx="5" fill="#111b2e" stroke="#64748b"/><text x="55" y="91" fill="#cbd5e1" font-size="9" text-anchor="middle">64 Inputs</text>
        <polygon points="150,48 205,66 205,112 150,130" fill="#111b2e" stroke="#ef4444" stroke-width="1.6"/>
        <text x="177" y="92" fill="#fca5a5" font-size="9" font-weight="700" text-anchor="middle">MUX64</text>
        <line x1="82" y1="62" x2="150" y2="72" class="vx-warn-pulse" stroke="#ef4444" stroke-width="1.8"/>
        <line x1="82" y1="88" x2="150" y2="88" class="vx-warn-pulse" stroke="#ef4444" stroke-width="2.2"/>
        <line x1="82" y1="114" x2="150" y2="104" class="vx-warn-pulse" stroke="#ef4444" stroke-width="1.8"/>
        <line x1="205" y1="89" x2="282" y2="89" stroke="#ef4444" stroke-width="1.8"/>
        <text x="245" y="79" fill="#fca5a5" font-size="8.5" text-anchor="middle">Hotspot Overflow</text>
        <rect x="326" y="18" width="300" height="128" rx="8" fill="#080D14" stroke="rgba(74,222,128,0.4)"/>
        <text x="476" y="36" fill="#4ade80" font-size="10" font-weight="700" text-anchor="middle">BALANCED 2-STAGE PIPELINE (CLEAN ROUTE)</text>
        <rect x="340" y="54" width="46" height="66" rx="5" fill="#111b2e" stroke="#38bdf8"/><text x="363" y="90" fill="#93c5fd" font-size="8.5" text-anchor="middle">Stage 1</text>
        <rect x="424" y="64" width="38" height="46" rx="5" fill="#111b2e" stroke="#22c5e5"/><text x="443" y="91" fill="#22c5e5" font-size="9" font-weight="700" text-anchor="middle">FF</text>
        <rect x="502" y="54" width="52" height="66" rx="5" fill="#111b2e" stroke="#4ade80"/><text x="528" y="90" fill="#86efac" font-size="8.5" text-anchor="middle">MUX Stage2</text>
        <line x1="386" y1="87" x2="424" y2="87" class="vx-flow-wire" stroke="#38bdf8" stroke-width="2"/>
        <line x1="462" y1="87" x2="502" y2="87" class="vx-flow-wire" stroke="#4ade80" stroke-width="2"/>
        <line x1="554" y1="87" x2="612" y2="87" class="vx-flow-wire" stroke="#4ade80" stroke-width="2"/>`
    },
    cts: {
      tag: "Clock Tree Synthesis (CTS)",
      tagCls: "violet",
      title: "Ripple Clocks & Scattered Synchronizers",
      link: "cdc.html",
      linkText: "Explore in CDC Studio →",
      desc: "Derived divider flip-flops driving downstream clock pins force CTS to balance split skew groups and multiply on-chip variation (OCV) pessimism. Worse, scattered CDC FF1/FF2 stages lengthen interconnect trace delay and slash MTBF.",
      specs: "CTS Failure Modes:\n• Generated ripple clocks break balanced H-tree\n• Scattered FF1 -> FF2 routes invite hold/MTBF loss\n• Glitchy combinational muxes on clk pins",
      fix: "Preferred Architecture:\n• Use synchronous clock-enable (ICG) pulses\n• Apply ASYNC_REG / dont_touch on FF1+FF2\n• Lock CDC pair placement within <2µm distance",
      svg: `
        <rect x="14" y="18" width="290" height="128" rx="8" fill="#080D14" stroke="rgba(239,68,68,0.4)"/>
        <text x="159" y="36" fill="#fca5a5" font-size="10" font-weight="700" text-anchor="middle">BROKEN: RIPPLE CLOCK + FAR-APART SYNC</text>
        <rect x="30" y="60" width="54" height="44" rx="5" fill="#111b2e" stroke="#f59e0b"/><text x="57" y="85" fill="#fde68a" font-size="8.5" text-anchor="middle">DIV FF</text>
        <line x1="84" y1="82" x2="148" y2="82" class="vx-warn-pulse" stroke="#ef4444" stroke-width="2"/>
        <text x="116" y="74" fill="#fca5a5" font-size="8" text-anchor="middle">Derived clk!</text>
        <rect x="148" y="60" width="44" height="44" rx="5" fill="#111b2e" stroke="#ef4444"/><text x="170" y="85" fill="#fca5a5" font-size="8.5" text-anchor="middle">FF1</text>
        <line x1="192" y1="82" x2="246" y2="82" stroke-dasharray="4 3" stroke="#ef4444" stroke-width="1.8"/>
        <rect x="246" y="60" width="44" height="44" rx="5" fill="#111b2e" stroke="#ef4444"/><text x="268" y="85" fill="#fca5a5" font-size="8.5" text-anchor="middle">FF2</text>
        <rect x="326" y="18" width="300" height="128" rx="8" fill="#080D14" stroke="rgba(34,197,229,0.45)"/>
        <text x="476" y="36" fill="#22c5e5" font-size="10" font-weight="700" text-anchor="middle">CLEAN: ICG ENABLE + BOUND ASYNC_REG PAIR</text>
        <rect x="342" y="60" width="58" height="44" rx="5" fill="#111b2e" stroke="#22c5e5"/><text x="371" y="85" fill="#22c5e5" font-size="8.5" font-weight="700" text-anchor="middle">PLL ICG</text>
        <line x1="400" y1="82" x2="458" y2="82" class="vx-flow-wire" stroke="#22c5e5" stroke-width="2"/>
        <rect x="458" y="54" width="144" height="56" rx="7" fill="rgba(74,222,128,0.08)" stroke="#4ade80" stroke-dasharray="3 2"/>
        <text x="530" y="49" fill="#4ade80" font-size="8" font-weight="700" text-anchor="middle">Co-Located ASYNC_REG Group</text>
        <rect x="468" y="64" width="50" height="36" rx="5" fill="#111b2e" stroke="#4ade80"/><text x="493" y="86" fill="#86efac" font-size="8.5" text-anchor="middle">FF1</text>
        <line x1="518" y1="82" x2="540" y2="82" class="vx-flow-wire" stroke="#4ade80" stroke-width="2"/>
        <rect x="540" y="64" width="50" height="36" rx="5" fill="#111b2e" stroke="#4ade80"/><text x="565" y="86" fill="#86efac" font-size="8.5" text-anchor="middle">FF2</text>`
    },
    irdrop: {
      tag: "IR Drop & Electromigration (EM)",
      tagCls: "green",
      title: "Simultaneous Switching Activity",
      link: "power.html",
      linkText: "Explore in Power Studio →",
      desc: "Waking entire 512-bit datapaths simultaneously on reset release or ungated clocks spikes instantaneous di/dt current. Dynamic VDD droop slows CTS clock buffers (causing surprise setup fails), while thin M1/M2 rails suffer electromigration.",
      specs: "Physical Stress Metrics:\n• Dynamic IR Drop = ΔI · R_mesh + L · (dI/dt)\n• Local VDD sag slows cells by 8–18%\n• M1/M2 current density > EM foundry limit",
      fix: "Low-Power Mitigations:\n• Gate idle banks with fine-grain ICG cells\n• Sequence power-switch wake-up (daisy chain)\n• Reinforce upper-metal PDN straps & decap cells",
      svg: `
        <rect x="14" y="18" width="612" height="128" rx="8" fill="#080D14" stroke="rgba(39,201,149,0.4)"/>
        <text x="320" y="36" fill="#27C995" font-size="10" font-weight="700" text-anchor="middle">PDN RAIL: SIMULTANEOUS WAKE DROOP vs. STAGGERED ICG CONTROL</text>
        <line x1="40" y1="56" x2="600" y2="56" stroke="#22c5e5" stroke-width="2.5"/>
        <text x="44" y="50" fill="#93c5fd" font-size="8.5">Nominal VDD (0.85V)</text>
        <path d="M 40 72 L 150 72 L 175 120 L 205 118 L 235 72 L 340 72" fill="none" stroke="#ef4444" stroke-width="2.2" class="vx-warn-pulse"/>
        <text x="188" y="135" fill="#fca5a5" font-size="8.5" text-anchor="middle">Massive Unstaggered Droop (-140mV)</text>
        <path d="M 355 72 L 430 72 L 445 86 L 470 72 L 505 84 L 530 72 L 600 72" fill="none" stroke="#4ade80" stroke-width="2.2" class="vx-flow-wire"/>
        <text x="485" y="135" fill="#86efac" font-size="8.5" text-anchor="middle">Staggered ICG + MTCMOS Wake (<25mV)</text>`
    },
    scan: {
      tag: "Scan Chains & Compression",
      tagCls: "",
      title: "SDFF Conversion & EDT Compression",
      link: "verification.html",
      linkText: "Explore in Verification Hub →",
      desc: "DFT insertion swaps every mission D-Flip-Flop into a Scan Flip-Flop (SDFF) with a front-end 2:1 mux controlled by scan_en. Serial chains stitch Q → SI across core blocks, fed by On-Die EDT Decompressors and Compactors to cut ATE pin count 10–50x.",
      specs: "Structural Chain Rules:\n• scan_en = 1: Serial shift via SI -> Q\n• scan_en = 0: Functional capture via D -> Q\n• Async resets & clock gates must stay DFT-controllable",
      fix: "Physical Closure Needs:\n• Reorder chains post-Placement via ScanDEF\n• Insert lockup latches across clock-domain boundaries\n• Close Hold strictly on zero-combo shift paths!",
      svg: `
        <rect x="14" y="18" width="612" height="128" rx="8" fill="#080D14" stroke="rgba(56,189,248,0.4)"/>
        <text x="320" y="36" fill="#38bdf8" font-size="10" font-weight="700" text-anchor="middle">MUXED-D SCAN FLIP-FLOP CHAIN + LOCKUP LATCH</text>
        <rect x="34" y="58" width="68" height="48" rx="6" fill="#111b2e" stroke="#22c5e5"/><text x="68" y="85" fill="#e2e8f0" font-size="9" font-weight="700" text-anchor="middle">EDT Decomp</text>
        <line x1="102" y1="82" x2="152" y2="82" class="vx-flow-wire" stroke="#22c5e5" stroke-width="2"/>
        <rect x="152" y="56" width="84" height="52" rx="6" fill="#111b2e" stroke="#38bdf8"/><text x="194" y="79" fill="#93c5fd" font-size="9" font-weight="700" text-anchor="middle">SDFF_0</text><text x="194" y="95" fill="#94a3b8" font-size="8" text-anchor="middle">D / SI MUX</text>
        <line x1="236" y1="82" x2="290" y2="82" class="vx-flow-wire" stroke="#4ade80" stroke-width="2"/>
        <rect x="290" y="62" width="70" height="40" rx="6" fill="#111b2e" stroke="#f59e0b"/><text x="325" y="85" fill="#fde68a" font-size="8.5" font-weight="700" text-anchor="middle">Lockup Latch</text>
        <line x1="360" y1="82" x2="412" y2="82" class="vx-flow-slow" stroke="#4ade80" stroke-width="2"/>
        <rect x="412" y="56" width="84" height="52" rx="6" fill="#111b2e" stroke="#38bdf8"/><text x="454" y="79" fill="#93c5fd" font-size="9" font-weight="700" text-anchor="middle">SDFF_1</text><text x="454" y="95" fill="#94a3b8" font-size="8" text-anchor="middle">CLK2 Domain</text>
        <line x1="496" y1="82" x2="544" y2="82" class="vx-flow-wire" stroke="#22c5e5" stroke-width="2"/>
        <rect x="544" y="58" width="66" height="48" rx="6" fill="#111b2e" stroke="#22c5e5"/><text x="577" y="85" fill="#e2e8f0" font-size="9" font-weight="700" text-anchor="middle">MISR / Comp</text>`
    },
    atpg: {
      tag: "ATPG (Stuck-At & At-Speed)",
      tagCls: "amber",
      title: "Transition Fault Testing & OCC",
      link: "timing.html",
      linkText: "Explore in Timing Lab →",
      desc: "Automatic Test Pattern Generation verifies static SA0/SA1 shorts as well as real-speed delay defects (Transition Faults). An On-Chip Clock Controller (OCC) cleanly fires back-to-back PLL capture pulses after slow ATE scan shifting.",
      specs: "ATPG Pattern Phases:\n• Shift Phase (slow 10–50MHz ATE clock)\n• Launch-on-Capture (LOC): 2 fast PLL pulses\n• Target >99% Stuck-At & >94% Transition coverage",
      fix: "Common Coverage Traps:\n• Uncontrolled async sets/resets -> tie with test_mode\n• False-path X-sources masking MISR compactor\n• Multi-cycle paths failing naive at-speed capture",
      svg: `
        <rect x="14" y="18" width="612" height="128" rx="8" fill="#080D14" stroke="rgba(245,185,66,0.4)"/>
        <text x="320" y="36" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">ATPG LAUNCH-ON-CAPTURE (LOC) VIA ON-CHIP CLOCK CONTROLLER</text>
        <path d="M 36 108 L 70 108 L 70 84 L 104 84 L 104 108 L 138 108 L 138 84 L 172 84 L 172 108 L 280 108" fill="none" stroke="#93c5fd" stroke-width="2"/>
        <text x="115" y="128" fill="#93c5fd" font-size="8.5" text-anchor="middle">Slow ATE Shift Clock</text>
        <path d="M 280 108 L 315 108 L 315 62 L 328 62 L 328 108 L 341 108 L 341 62 L 354 62 L 354 108 L 410 108" fill="none" stroke="#4ade80" stroke-width="2.4" class="vx-flow-wire"/>
        <text x="335" y="54" fill="#4ade80" font-size="8.5" font-weight="700" text-anchor="middle">OCC 2x Fast PLL Pulses (Launch + Capture)</text>
        <path d="M 410 108 L 450 108 L 450 84 L 484 84 L 484 108 L 518 108 L 518 84 L 552 84 L 552 108 L 600 108" fill="none" stroke="#93c5fd" stroke-width="2"/>
        <text x="505" y="128" fill="#93c5fd" font-size="8.5" text-anchor="middle">Slow Unload Phase</text>`
    },
    bist: {
      tag: "MBIST & LBIST",
      tagCls: "violet",
      title: "Memory & Logic Built-In Self-Test",
      link: "asic-flow.html",
      linkText: "Jump to Stage 08 DFT ↑",
      desc: "MBIST embeds dedicated collar controllers around dense SRAMs running March-C/Checkerboard patterns to catch coupling/stuck cells. LBIST uses on-chip PRPG pseudo-random pattern generators and MISR signatures for automotive ISO-26262 safety diagnostics.",
      specs: "MBIST vs. LBIST:\n• MBIST: March C- (W0/R0W1/R1W0) + redundancy fuse repair\n• LBIST: LFSR PRPG stimulus -> Scan Chains -> MISR CRC\n• Critical X-masking mandatory on uninitialized SRAM reads",
      fix: "SoC Integration Checks:\n• Isolate external SRAM paths cleanly during BIST\n• Tie off floating outputs so LBIST MISR never goes X\n• Verify BIST clock domain isolation in CDC",
      svg: `
        <rect x="14" y="18" width="292" height="128" rx="8" fill="#080D14" stroke="rgba(167,139,250,0.45)"/>
        <text x="160" y="36" fill="#c4b5fd" font-size="10" font-weight="700" text-anchor="middle">MBIST (MEMORY COLLAR & REPAIR)</text>
        <rect x="30" y="58" width="84" height="50" rx="6" fill="#111b2e" stroke="#a78bfa"/><text x="72" y="86" fill="#e2e8f0" font-size="8.5" font-weight="700" text-anchor="middle">MBIST FSM</text>
        <line x1="114" y1="83" x2="176" y2="83" class="vx-flow-wire" stroke="#a78bfa" stroke-width="2"/>
        <rect x="176" y="54" width="110" height="58" rx="6" fill="#111b2e" stroke="#22c5e5"/><text x="231" y="79" fill="#93c5fd" font-size="9" font-weight="700" text-anchor="middle">SRAM Macro</text><text x="231" y="96" fill="#4ade80" font-size="8" text-anchor="middle">March-C + BIRA</text>
        <rect x="326" y="18" width="300" height="128" rx="8" fill="#080D14" stroke="rgba(34,197,229,0.45)"/>
        <text x="476" y="36" fill="#22c5e5" font-size="10" font-weight="700" text-anchor="middle">LBIST (AUTONOMOUS FIELD SELF-TEST)</text>
        <rect x="340" y="60" width="66" height="46" rx="5" fill="#111b2e" stroke="#22c5e5"/><text x="373" y="86" fill="#93c5fd" font-size="8.5" font-weight="700" text-anchor="middle">PRPG LFSR</text>
        <line x1="406" y1="83" x2="438" y2="83" class="vx-flow-wire" stroke="#22c5e5" stroke-width="2"/>
        <rect x="438" y="60" width="76" height="46" rx="5" fill="#111b2e" stroke="#4ade80"/><text x="476" y="86" fill="#86efac" font-size="8.5" font-weight="700" text-anchor="middle">Core Scan</text>
        <line x1="514" y1="83" x2="546" y2="83" class="vx-flow-wire" stroke="#4ade80" stroke-width="2"/>
        <rect x="546" y="60" width="66" height="46" rx="5" fill="#111b2e" stroke="#f59e0b"/><text x="579" y="86" fill="#fde68a" font-size="8.5" font-weight="700" text-anchor="middle">MISR CRC</text>`
    },
    tradeoff: {
      tag: "PD Closure Trade-Off Matrix",
      tagCls: "",
      title: "Timing vs. Area vs. Congestion & Power",
      link: "timing.html",
      linkText: "Simulate in STA / Power Labs →",
      desc: "Every physical timing fix shifts another silicon KPI. Closing late Setup with LVT swaps drives up standby leakage; fixing Hold with delay buffers eats routing tracks; exceeding ~75% utilization triggers catastrophic wire detours.",
      specs: "Closure Action Matrix:\nSetup Boost (LVT / Upsize)   -> +Leakage Power & Pin Cap\nHold Fix (DELBUF / HVT)      -> +Cell Area & Congestion\nUseful Skew Borrowing        -> +WNS Gain; -Upstream Hold & -Downstream Setup\nHigher Utilization (>75%)    -> -Die Area; +Detour & IR Drop\nMulti-Bit Flops (MBFF)       -> -CTS Dynamic Power; -FF Spread",
      fix: "Balanced Signoff Strategy:\n• Reserve LVT (<15%) strictly for failing Setup paths\n• Target 62–72% initial placement density\n• Group flops into MBFF only after timing criticality check",
      svg: `
        <rect x="14" y="18" width="612" height="128" rx="8" fill="#080D14" stroke="rgba(56,189,248,0.4)"/>
        <text x="320" y="36" fill="#38bdf8" font-size="10" font-weight="700" text-anchor="middle">PPA SIGNOFF BALANCE: SETUP (WNS) &lt;-&gt; HOLD &lt;-&gt; LEAKAGE &lt;-&gt; CONGESTION</text>
        <rect x="44" y="54" width="122" height="72" rx="6" fill="#111b2e" stroke="#ef4444"/><text x="105" y="78" fill="#fca5a5" font-size="9.5" font-weight="700" text-anchor="middle">uLVT / LVT Cells</text><text x="105" y="96" fill="#94a3b8" font-size="8" text-anchor="middle">Fast Setup (-18% Delay)</text><text x="105" y="112" fill="#fca5a5" font-size="8" text-anchor="middle">High Static Leakage</text>
        <line x1="166" y1="90" x2="254" y2="90" class="vx-flow-wire" stroke="#22c5e5" stroke-width="2"/>
        <rect x="254" y="54" width="132" height="72" rx="6" fill="#111b2e" stroke="#22c5e5"/><text x="320" y="78" fill="#22c5e5" font-size="9.5" font-weight="700" text-anchor="middle">SVT Balanced Core</text><text x="320" y="96" fill="#94a3b8" font-size="8" text-anchor="middle">Default Bulk Placement</text><text x="320" y="112" fill="#4ade80" font-size="8" text-anchor="middle">Optimal PPA Sweetspot</text>
        <line x1="386" y1="90" x2="474" y2="90" class="vx-flow-slow" stroke="#4ade80" stroke-width="2"/>
        <rect x="474" y="54" width="122" height="72" rx="6" fill="#111b2e" stroke="#4ade80"/><text x="535" y="78" fill="#86efac" font-size="9.5" font-weight="700" text-anchor="middle">HVT + MBFF Banks</text><text x="535" y="96" fill="#94a3b8" font-size="8" text-anchor="middle">-35% Clock/Leakage</text><text x="535" y="112" fill="#86efac" font-size="8" text-anchor="middle">Natural Hold Padding</text>`
    },
    interview: {
      tag: "PD & DFT Interview Focus",
      tagCls: "green",
      title: "Key Physical Design & Test Questions",
      link: "interview.html",
      linkText: "Open 101+ Interview Q&As →",
      desc: "Top semiconductor interview questions bridging RTL design, Synthesis/CTS timing closure, IR drop droop, and ATPG scan shift verification.",
      specs: "Q1: Scan Shift vs. Mission Hold?\n-> Shift connects Q->SI back-to-back with ZERO combo logic,\n   requiring strict slow-to-fast corner Hold signoff.\nQ2: Dynamic IR Drop vs. Clock Skew?\n-> Local VDD sag weakens CTS buffers, delaying Launch/Capture.",
      fix: "Q3: Preventing SRAM Routing Congestion?\n-> Surround SRAM macros with keepout halos and soft/partial\n   placement blockages so std cells never choke pin channels.",
      svg: `
        <rect x="14" y="18" width="612" height="128" rx="8" fill="#080D14" stroke="rgba(74,222,128,0.4)"/>
        <text x="320" y="36" fill="#4ade80" font-size="10" font-weight="700" text-anchor="middle">ZERO-COMBO SCAN SHIFT PATH vs. CLOCK SKEW HOLD HAZARD</text>
        <rect x="52" y="58" width="90" height="52" rx="6" fill="#111b2e" stroke="#38bdf8"/><text x="97" y="82" fill="#93c5fd" font-size="9.5" font-weight="700" text-anchor="middle">SDFF_A</text><text x="97" y="98" fill="#94a3b8" font-size="8" text-anchor="middle">Launch Q</text>
        <line x1="142" y1="84" x2="262" y2="84" class="vx-warn-pulse" stroke="#ef4444" stroke-width="2.2"/>
        <text x="202" y="74" fill="#fca5a5" font-size="8.5" font-weight="700" text-anchor="middle">Direct Wire (0 Combo!)</text>
        <rect x="262" y="64" width="110" height="40" rx="6" fill="#111b2e" stroke="#f59e0b"/><text x="317" y="88" fill="#fde68a" font-size="8.5" font-weight="700" text-anchor="middle">+ Hold Buffer Fix</text>
        <line x1="372" y1="84" x2="482" y2="84" class="vx-flow-wire" stroke="#4ade80" stroke-width="2"/>
        <rect x="482" y="58" width="90" height="52" rx="6" fill="#111b2e" stroke="#4ade80"/><text x="527" y="82" fill="#86efac" font-size="9.5" font-weight="700" text-anchor="middle">SDFF_B</text><text x="527" y="98" fill="#94a3b8" font-size="8" text-anchor="middle">Capture SI</text>`
    }
  };

  const pdBtns = Array.from(document.querySelectorAll("[data-pd-topic]"));
  const pdTagEl = document.getElementById("pd-topic-tag");
  const pdTitleEl = document.getElementById("pd-topic-title");
  const pdDescEl = document.getElementById("pd-topic-desc");
  const pdSvgEl = document.getElementById("pd-topic-svg");
  const pdSpecsEl = document.getElementById("pd-topic-specs");
  const pdFixEl = document.getElementById("pd-topic-fix");
  const pdLinkEl = document.getElementById("pd-topic-link");

  function renderPdTopic(key) {
    const t = PD_TOPICS[key] || PD_TOPICS.congestion;
    pdBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-pd-topic") === key));
    if (pdTagEl) {
      pdTagEl.className = `tag ${t.tagCls}`.trim();
      pdTagEl.textContent = t.tag;
    }
    if (pdTitleEl) pdTitleEl.textContent = t.title;
    if (pdDescEl) pdDescEl.textContent = t.desc;
    if (pdSvgEl) pdSvgEl.innerHTML = t.svg;
    if (pdSpecsEl) pdSpecsEl.textContent = t.specs;
    if (pdFixEl) pdFixEl.textContent = t.fix;
    if (pdLinkEl) {
      pdLinkEl.href = t.link;
      pdLinkEl.textContent = t.linkText;
    }
  }

  pdBtns.forEach((btn) => {
    const k = btn.getAttribute("data-pd-topic");
    btn.addEventListener("mouseenter", () => renderPdTopic(k));
    btn.addEventListener("focus", () => renderPdTopic(k));
    btn.addEventListener("click", () => renderPdTopic(k));
  });
  if (pdBtns.length) renderPdTopic("congestion");
})();
