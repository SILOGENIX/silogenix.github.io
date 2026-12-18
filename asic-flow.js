/* Veltrix V2 — Interactive 16-Stage ASIC Flow Explorer */
(function () {
  const grid = document.getElementById("asic-stage-grid");
  const badgeEl = document.getElementById("asic-badge");
  const titleEl = document.getElementById("asic-title");
  const descEl = document.getElementById("asic-desc");
  const ioEl = document.getElementById("asic-io");
  const respEl = document.getElementById("asic-resp");
  const impactEl = document.getElementById("asic-pd-impact");
  if (!grid) return;

  const STAGES = [
    { id: "01", name: "RTL Design", phase: "Front-End", link: "verilog-play.html", desc: "Capture microarchitecture in synthesizable Verilog/SystemVerilog with clean FSMs, valid/ready protocols & reset conventions.", inputs: "Inputs: Microarchitecture Spec, Bus Interface Docs, CSR Map", outputs: "Outputs: Synthesizable RTL (.v / .sv), Filelists (.f)", reports: "Checks: Behavioral Simulation & Code Reviews", impact: "Bad RTL structure (unregistered outputs, giant combo cones) locks in critical paths early." },
    { id: "02", name: "RTL Elaboration", phase: "Front-End", link: "synthesis.html", desc: "Compile parameters, generate loops, and resolve module hierarchy into generic unmapped GTECH logic before technology mapping.", inputs: "Inputs: RTL files, Parameter configs, `define macros", outputs: "Outputs: Elaborated generic netlist database", reports: "Reports: Unresolved instances, parameter widths, blackboxes", impact: "Parameterization typos or floating ports show up immediately as elaboration errors/warnings." },
    { id: "03", name: "Lint", phase: "Signoff Check", link: "lint.html", desc: "Static structural analysis catching inferred latches, blocking-in-seq, combo loops, width mismatches & undriven nets.", inputs: "Inputs: RTL, filelist (.f), waiver files", outputs: "Outputs: Clean signed-off RTL + approved waiver list", reports: "Reports: SpyGlass/AscentLint Fatal, Error & Warning logs", impact: "Eliminates simulation-vs-synthesis mismatches and X-propagation hazards before gate synthesis." },
    { id: "04", name: "CDC & RDC", phase: "Signoff Check", link: "cdc.html", desc: "Verify every Clock Domain Crossing and Reset Domain Crossing has legal synchronizers, no upstream glitches & zero convergence.", inputs: "Inputs: RTL, SDC clock definitions, CDC constraints", outputs: "Outputs: Verified synchronizer topology & FIFO constraints", reports: "Reports: Unsynced crossings, reset-sync, convergence checks", impact: "Avoids silicon random metastability failures that never fail zero-delay RTL simulation." },
    { id: "05", name: "Synthesis", phase: "RTL-to-Gates", link: "synthesis.html", desc: "Map generic RTL into technology standard cells (.lib) while optimizing area, timing, power, FSM encoding & retiming.", inputs: "Inputs: RTL, Target/Link .lib, SDC, UPF (if multi-power)", outputs: "Outputs: Gate-level Netlist (.v), mapped SDC, SDF, DEF/DDC", reports: "Reports: Area, QoR, Clock-gating, Timing & Check_design", impact: "High-fanout buffering and Multi-Vt (LVT/HVT) choices set initial timing vs leakage balance." },
    { id: "06", name: "Static Timing (STA)", phase: "Timing Signoff", link: "timing.html", desc: "Vectorless worst-case path analysis across Setup, Hold, Recovery/Removal, Min Pulse Width & Multi-Mode Multi-Corner (MMMC).", inputs: "Inputs: Gate Netlist, .lib (PVT corners), SDC, SPEF (post-P&R)", outputs: "Outputs: WNS/TNS Signoff Pass, Timing ECO fix lists", reports: "Reports: Setup/Hold paths, CRPR, Max Cap/Tran DRCs", impact: "Proves deterministic operation across Slow/Cold/Hot/Fast silicon corners." },
    { id: "07", name: "Low Power & UPF", phase: "Power Flow", link: "power.html", desc: "Insert Integrated Clock Gating (ICG), MTCMOS power switches, Isolation clamps, Level Shifters & Retention Flops per UPF.", inputs: "Inputs: UPF power intent, RTL/Netlist, Multi-Vt .lib", outputs: "Outputs: Power-aware Netlist, UPF' output intent", reports: "Reports: CLP / VC LP structural checks & Dynamic/Leakage PX", impact: "Controls battery life and prevents thermal throttling on SoC cores." },
    { id: "08", name: "DFT Insertion", phase: "Testability", link: "verification.html", desc: "Replace flip-flops with scan cells, stitch scan chains, add test-clock OCC muxes, ATPG compression & Memory BIST.", inputs: "Inputs: Synthesized Netlist, Scan/OCC constraints, CTL models", outputs: "Outputs: Scan-stitched Netlist, ScanDEF, ATPG STIL patterns", reports: "Reports: Stuck-at & At-speed transition fault coverage (%)", impact: "Requires scan-enable gating on async resets and generated clocks so ATE hits >99% fault coverage." },
    { id: "09", name: "Floorplanning", phase: "Physical Design", desc: "Define die/core aspect ratio, place big SRAM/PLL macros cleanly, allocate I/O pad rings, and reserve blockages.", inputs: "Inputs: Scan Netlist, LEF tech/macros, SDC, UPF", outputs: "Outputs: Floorplan DEF, Power Grid mesh plan", reports: "Reports: Macro utilization, pin density, flyline congestion", impact: "Poor macro channels choke inter-block buses and cripple timing across the die." },
    { id: "10", name: "Placement", phase: "Physical Design", desc: "Place millions of standard cells onto legal core rows while minimizing wirelength, routing congestion & setup timing.", inputs: "Inputs: Floorplan DEF, Netlist, SDC, ScanDEF", outputs: "Outputs: Placed DEF with HFNS & scan-reordered chains", reports: "Reports: Overflow congestion maps, density, setup WNS/TNS", impact: "Long high-fanout RTL decoders explode congestion; SYNC_FF cells must stay tightly co-located." },
    { id: "11", name: "Clock Tree Synth (CTS)", phase: "Physical Design", desc: "Build balanced buffer/inverter H-trees from clock roots to every flip-flop CK pin minimizing skew and insertion delay.", inputs: "Inputs: Placed DEF, Clock latency/skew targets, NDR rules", outputs: "Outputs: CTS DEF with clock shields + propagated clocks", reports: "Reports: Global/local skew, latency, clock power, Hold timing", impact: "Post-CTS Hold violations appear here because real clock skew replaces ideal pre-CTS skew assumptions!" },
    { id: "12", name: "Routing", phase: "Physical Design", desc: "Global & Detailed Metal Routing (M1..Mx) connecting all signal nets via vias while satisfying spacing, shielding & antenna rules.", inputs: "Inputs: Post-CTS DEF, Tech LEF, Antenna & Via rules", outputs: "Outputs: Fully routed DEF / GDSII / OASIS", reports: "Reports: Detailed Route DRC shorts/opens, crosstalk delta-delay", impact: "SI/crosstalk coupling on adjacent parallel nets degrades setup/hold on long buses." },
    { id: "13", name: "Parasitic Extraction", phase: "Signoff Extraction", desc: "Extract true 3D distributed Resistance (R) and Capacitance (C) of every routed metal trace & via across corners.", inputs: "Inputs: Routed DEF, Foundry ITF / QRC techfiles", outputs: "Outputs: SPEF / DSPF parasitic files", reports: "Reports: Net capacitance distribution, coupling cap ratios", impact: "Replaces rough WLMs with physical RC delays for accurate final STA & SI analysis." },
    { id: "14", name: "Physical Verification", phase: "Signoff Physical", desc: "Run foundry DRC (Design Rule Check), LVS (Layout vs Schematic), ERC, and Antenna checks on merged GDSII.", inputs: "Inputs: Merged GDSII + macro GDS, LVS Netlist, Foundry Rule Deck", outputs: "Outputs: Zero-DRC / Clean LVS database ready for Mask Shop", reports: "Reports: DRC spacing/width density, LVS compare point match", impact: "Any floating bulk well-tie, density error, or LVS short blocks tape-out!" },
    { id: "15", name: "Final Signoff", phase: "Signoff Closure", link: "timing.html", desc: "Run Multi-Corner Multi-Mode (MMMC) PrimeTime STA + SI, RedHawk/Voltus IR-Drop & EM, Formality LEC & GLS.", inputs: "Inputs: Routed Netlist, SPEF, AOCV/POCV derates, UPF", outputs: "Outputs: Tape-out Golden Signoff Approval", reports: "Reports: 0 Setup/Hold/DRCs, Dynamic/Static IR < budget, LEC PASS", impact: "Final gate before shipping GDSII masks to the semiconductor foundry." },
    { id: "16", name: "ECO (Engineering Change)", phase: "Post-Route / Silicon", desc: "Apply surgical Timing (Vt swap/sizing/buffer) or Functional fixes using spare cells (Base-frozen) or metal-only layers.", inputs: "Inputs: ECO change script, Routed DEF, Spare-cell map", outputs: "Outputs: Patched Netlist + incremental re-routed GDS", reports: "Reports: LEC equivalence + incremental STA & DRC pass", impact: "Knowing how to map combinational spare cells saves millions vs re-spinning base silicon masks!" }
  ];

  function selectStage(st) {
    grid.querySelectorAll(".vp-select-btn").forEach((b) => b.classList.toggle("active", b.dataset.stage === st.id));
    badgeEl.textContent = `Stage ${st.id} • ${st.phase}`;
    titleEl.textContent = `${st.id}. ${st.name}`;
    descEl.innerHTML = st.desc + (st.link ? ` <a href="${st.link}" style="color:var(--accent);font-weight:600;">Open ${st.name} Lab &rarr;</a>` : "");
    ioEl.textContent = `${st.inputs}\n${st.outputs}`;
    respEl.textContent = `${st.reports}`;
    impactEl.innerHTML = `<strong>RTL-to-Physical Engineering Impact:</strong> ${st.impact}`;
  }

  const phaseClass = (phase) => {
    if (/Signoff|Physical Verif|Extraction/i.test(phase)) return "phase-signoff";
    if (/Synthesis|Timing|Power|Testability/i.test(phase)) return "phase-synth";
    if (/Physical Design|Post-Route/i.test(phase)) return "phase-pd";
    return "phase-fe";
  };

  grid.innerHTML = STAGES.map((st, idx) => {
    const conn = idx < STAGES.length - 1 ? `<span class="asic-stage-connector" aria-hidden="true">&rarr;</span>` : "";
    return `
      <button type="button" class="vp-select-btn asic-stage-card ${phaseClass(st.phase)}" data-stage="${st.id}">
        <div class="asic-stage-top">
          <span class="asic-stage-num">STAGE ${st.id}</span>
          <span class="asic-stage-phase">${st.phase}</span>
        </div>
        <span class="asic-stage-name">${st.name}</span>
        ${conn}
      </button>`;
  }).join("");

  grid.querySelectorAll("[data-stage]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const st = STAGES.find((x) => x.id === btn.dataset.stage);
      if (st) selectStage(st);
    });
  });

  selectStage(STAGES[0]);
})();
