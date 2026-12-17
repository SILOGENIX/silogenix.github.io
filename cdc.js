/**
 * Veltrix CDC — Interactive CDC problem + synchronizer placement play lab.
 */
(function () {
  "use strict";

  const diagramEl = document.getElementById("cdc-diagram");
  const problemBoxEl = document.getElementById("cdc-problem-box");
  const reportEl = document.getElementById("cdc-report");
  const rtlEl = document.getElementById("cdc-rtl");
  if (!diagramEl || !problemBoxEl || !reportEl) return;

  const headingEl = document.getElementById("cdc-heading");
  const descEl = document.getElementById("cdc-desc");
  const badgeEl = document.getElementById("cdc-badge");
  const placedChipEl = document.getElementById("cdc-placed-chip");
  const simStateEl = document.getElementById("cdc-sim-state");
  const statusEl = document.getElementById("cdc-status");
  const dropSlotEl = document.getElementById("cdc-drop-slot");
  const toggleInBtn = document.getElementById("cdc-toggle-in");
  const stepDstBtn = document.getElementById("cdc-step-dst");
  const clearSyncBtn = document.getElementById("cdc-clear-sync");
  const resetBtn = document.getElementById("cdc-reset");
  const scenarioBtns = document.querySelectorAll("[data-cdc]");
  const syncBtns = document.querySelectorAll("[data-place-sync]");
  const jumpLinks = document.querySelectorAll("[data-cdc-jump]");

  const SYNC_NAMES = {
    none: "No Synchronizer",
    ff2: "2-FF Synchronizer",
    toggle: "Toggle + Edge-Detect",
    mux_hold: "Mux-Hold Handshake",
    fifo: "Gray Async FIFO",
    src_reg_ff2: "SRC Reg + 2-FF Sync",
    reset_sync: "Reset Sync (AASD)"
  };

  const SCENARIOS = {
    ctrl_problem: {
      title: "1-Bit Control Crossing (Unsynced Hardware)",
      desc: "Single-bit enable/flag leaves 100 MHz domain and feeds 150 MHz domain with no synchronizer.",
      srcMHz: 100,
      dstMHz: 150,
      srcLabel: "CTRL_1B",
      problemTitle: "Metastability Risk on Direct Crossing",
      problemDesc: "Because clk_src (100 MHz) and clk_dst (150 MHz) are asynchronous, dst_ff can sample ctrl_1b during setup/hold transition and go metastable.",
      validSyncs: ["ff2", "src_reg_ff2"],
      fitMessages: {
        ff2: "Fits properly! A 2-FF synchronizer isolates metastability in FF1 and delivers a clean 1-bit level signal to DST FF.",
        src_reg_ff2: "Fits properly! Adding a source flop + 2-FF synchronizer safely crosses the 1-bit control signal.",
        toggle: "Overkill / edge-only: Toggle + Edge-Detect turns a steady level into a 1-cycle pulse; use a 2-FF Synchronizer for level control signals.",
        fifo: "Overkill: An Async FIFO is designed for multi-bit data streams rather than a single control bit.",
        mux_hold: "Overkill: Mux-Hold is meant for multi-bit buses; a lightweight 2-FF Synchronizer fits best here.",
        reset_sync: "Mismatch: A reset synchronizer holds reset behavior, not a general data/control flag."
      },
      rtlBroken: `// BROKEN HARDWARE: Direct 1-bit crossing across async clocks
always @(posedge clk_dst) begin
  dst_ctrl <= src_ctrl; // Metastability violation!
end`,
      rtlFixed: `// FIXED WITH 2-FF SYNCHRONIZER:
always @(posedge clk_dst or negedge rst_n) begin
  if (!rst_n) sync_ff <= 2'b00;
  else        sync_ff <= {sync_ff[0], src_ctrl};
end
assign dst_ctrl = sync_ff[1];`
    },
    pulse_problem: {
      title: "Fast-to-Slow Pulse Crossing (250 -> 80 MHz)",
      desc: "A 1-cycle pulse in a fast 250 MHz clock domain crosses into a slower 80 MHz domain.",
      srcMHz: 250,
      dstMHz: 80,
      srcLabel: "PULSE_1B",
      problemTitle: "Fast Pulse Dropped by Slower Destination Clock",
      problemDesc: "A 4 ns pulse (250 MHz) is narrower than the 12.5 ns destination period (80 MHz). Even a standard 2-FF synchronizer can miss pulses that rise and fall between DST clock edges.",
      validSyncs: ["toggle"],
      fitMessages: {
        toggle: "Fits properly! Toggle FF stretches the fast pulse into a steady level change, syncs via 2-FF, and XOR edge-detect recovers a clean 1-cycle DST pulse.",
        ff2: "Does NOT fit reliably: A plain 2-FF synchronizer will drop narrow 250 MHz pulses between 80 MHz clock edges.",
        src_reg_ff2: "Does NOT fit reliably: SRC pulse is still narrower than the 80 MHz destination period.",
        fifo: "Overkill for a 1-bit pulse event—use Toggle + Edge-Detect.",
        mux_hold: "Requires req/ack round-trip; Toggle + Edge-Detect fits single-bit pulses cleanly.",
        reset_sync: "Mismatch: Reset synchronizers do not preserve pulse events."
      },
      rtlBroken: `// BROKEN HARDWARE: Fast 250 MHz pulse into 80 MHz domain
always @(posedge clk_dst) begin
  sync_ff <= {sync_ff[0], fast_pulse}; // Can miss fast_pulse!
end`,
      rtlFixed: `// FIXED WITH TOGGLE + EDGE-DETECT SYNCHRONIZER:
always @(posedge clk_src) if (fast_pulse) tog <= ~tog;
always @(posedge clk_dst) sync <= {sync[1:0], tog};
assign dst_pulse = sync[2] ^ sync[1];`
    },
    bus_problem: {
      title: "Multi-Bit Data Bus [7:0] Crossing",
      desc: "An 8-bit binary bus crosses directly from 200 MHz to 125 MHz.",
      srcMHz: 200,
      dstMHz: 125,
      srcLabel: "DATA[7:0]",
      problemTitle: "Multi-Bit Skew & Data Corruption",
      problemDesc: "Individual wires of an 8-bit bus have different delays and metastability resolution times. Sampling across async clocks captures torn words (mix of old and new bits).",
      validSyncs: ["fifo", "mux_hold"],
      fitMessages: {
        fifo: "Fits properly! Gray-coded pointers ensure only 1 pointer bit changes per step while data[7:0] stays stationary in dual-port FIFO RAM.",
        mux_hold: "Fits properly! Holding data[7:0] stable until a 2-FF synchronized req enables dst_reg prevents any bit skew.",
        ff2: "Does NOT fit! Putting independent 2-FF synchronizers on each bit still causes +/- 1 cycle bit-skew across the bus.",
        src_reg_ff2: "Does NOT fit! Parallel 2-FF chains per bit still suffer multi-bit coherency skew.",
        toggle: "Does NOT fit! Toggle sync only handles single-bit pulses, not an 8-bit data bus.",
        reset_sync: "Mismatch: Reset synchronizers cannot transfer multi-bit data."
      },
      rtlBroken: `// BROKEN HARDWARE: 8-bit bus sampled across async clocks
always @(posedge clk_dst) begin
  dst_bus <= src_bus; // Bits skew -> corrupted data!
end`,
      rtlFixed: `// FIXED WITH GRAY-CODED ASYNC FIFO (OR MUX-HOLD):
assign wptr_gray = wptr_bin ^ (wptr_bin >> 1);
always @(posedge clk_dst) wptr_sync <= {wptr_sync[0], wptr_gray};`
    },
    glitch_problem: {
      title: "Combinational Gate Before CDC Crossing",
      desc: "An AND gate combines two source signals right before crossing into clk_dst.",
      srcMHz: 120,
      dstMHz: 100,
      srcLabel: "A & B",
      problemTitle: "Combinational Glitch Hazard Before Synchronizer",
      problemDesc: "Combinational logic (A & B) before a clock-domain boundary can produce narrow transient glitches when A and B toggle slightly apart—and the synchronizer may latch the glitch.",
      validSyncs: ["src_reg_ff2"],
      fitMessages: {
        src_reg_ff2: "Fits properly! Registering (A & B) in CLK_SRC first filters out glitches before the clean signal enters the 2-FF synchronizer.",
        ff2: "Does NOT fully fit! A 2-FF synchronizer alone can still sample combinational glitches from the upstream AND gate.",
        toggle: "Unsafe without registering first: Upstream gate glitches can falsely flip the toggle flop.",
        fifo: "Wrong fix: First register the combinational signal in CLK_SRC before crossing.",
        mux_hold: "Wrong fix: Control/glitch paths should be registered in CLK_SRC then 2-FF synced.",
        reset_sync: "Mismatch: This is a combinational data/control glitch, not a reset line."
      },
      rtlBroken: `// BROKEN HARDWARE: Combinational gate feeds async boundary
assign src_glitchy = sig_a & sig_b; // Glitches before crossing!
always @(posedge clk_dst) sync <= {sync[0], src_glitchy};`,
      rtlFixed: `// FIXED WITH SRC REGISTER + 2-FF SYNCHRONIZER:
always @(posedge clk_src) src_clean <= sig_a & sig_b; // Glitch-free
always @(posedge clk_dst) sync <= {sync[0], src_clean};`
    },
    reset_problem: {
      title: "Asynchronous Reset Release (RDC)",
      desc: "An external async reset feeds destination registers directly without synchronized de-assertion.",
      srcMHz: 100,
      dstMHz: 100,
      srcLabel: "ASYNC_RST",
      problemTitle: "Reset Recovery / Removal Violation",
      problemDesc: "If async_rst_n de-asserts near a clk_dst rising edge, half the chip's flops can exit reset one cycle before the rest, corrupting FSM state.",
      validSyncs: ["reset_sync"],
      fitMessages: {
        reset_sync: "Fits properly! Async-Assert / Sync-Deassert forces immediate reset entry while releasing reset cleanly aligned to clk_dst.",
        ff2: "Partial / risky: A normal data 2-FF without async preset/clear cannot reset the chip when clk_dst is stopped.",
        toggle: "Does NOT fit: Reset lines need Async-Assert / Sync-Deassert (AASD), not edge-toggle pulses.",
        fifo: "Mismatch: Async FIFOs transfer data words, not global reset trees.",
        mux_hold: "Mismatch: Reset distribution requires an AASD reset synchronizer.",
        src_reg_ff2: "Does NOT fit: Normal synchronous flops cannot assert reset asynchronously."
      },
      rtlBroken: `// BROKEN HARDWARE: Unsynchronized async reset release
always @(posedge clk_dst or negedge async_rst_n) begin
  if (!async_rst_n) q <= 1'b0; // De-assertion violates recovery timing!
end`,
      rtlFixed: `// FIXED WITH RESET SYNCHRONIZER (AASD):
always @(posedge clk_dst or negedge async_rst_n) begin
  if (!async_rst_n) rst_sync <= 2'b00;
  else              rst_sync <= {rst_sync[0], 1'b1};
end`
    }
  };

  // Alias jumps from lower diagram cards to the matching scenario
  const JUMP_ALIAS = {
    unsynced: { scenario: "ctrl_problem", sync: "none" },
    multibit_bug: { scenario: "bus_problem", sync: "none" },
    comb_glitch: { scenario: "glitch_problem", sync: "none" },
    reconverge: { scenario: "bus_problem", sync: "ff2" },
    two_ff: { scenario: "ctrl_problem", sync: "ff2" },
    pulse_sync: { scenario: "pulse_problem", sync: "toggle" },
    mux_hold: { scenario: "bus_problem", sync: "mux_hold" },
    async_fifo: { scenario: "bus_problem", sync: "fifo" },
    rdc: { scenario: "reset_problem", sync: "reset_sync" }
  };

  let currentScenario = "ctrl_problem";
  let placedSync = "none";
  let simSrcVal = 1;
  let simStage1 = 0;
  let simStage2 = 0;
  let simDstVal = 0;

  function renderAll() {
    const sc = SCENARIOS[currentScenario];
    const isNone = placedSync === "none";
    const fits = sc.validSyncs.includes(placedSync);
    const verdict = isNone ? "ERR" : fits ? "PASS" : "WARN";
    const stroke = verdict === "PASS" ? "#4ade80" : verdict === "WARN" ? "#f59e0b" : "#f87171";

    if (headingEl) headingEl.textContent = sc.title;
    if (descEl) descEl.textContent = sc.desc;
    if (placedChipEl) placedChipEl.textContent = SYNC_NAMES[placedSync] || "No Synchronizer";
    if (badgeEl) badgeEl.textContent = isNone ? "VIOLATION" : fits ? "FITS" : "MISMATCH";

    if (dropSlotEl) {
      dropSlotEl.textContent = isNone
        ? "Drop or click a synchronizer from Section 2 to place it between CLK_SRC and CLK_DST"
        : `Placed: ${SYNC_NAMES[placedSync]} — drop/click another to swap, or click Clear Synchronizer`;
    }

    if (rtlEl) {
      const code = fits ? sc.rtlFixed : sc.rtlBroken;
      rtlEl.textContent = code
        .split("\n")
        .map((ln, idx) => `${String(idx + 1).padStart(2, " ")} | ${ln}`)
        .join("\n");
    }

    problemBoxEl.innerHTML = `<div class="lint-item err">
      <div class="lint-head"><span class="sev-badge err">HARDWARE PROBLEM</span><strong>${sc.problemTitle}</strong></div>
      <p class="lint-msg">${sc.problemDesc}</p>
    </div>`;

    if (isNone) {
      reportEl.innerHTML = `<div class="lint-item err">
        <div class="lint-head"><span class="sev-badge err">UNSYNCHRONIZED</span><strong>No Synchronizer Placed</strong></div>
        <p class="lint-msg">The simulation slot is empty. Choose a synchronizer from the left palette (or drag it into the schematic slot) to test whether it resolves this CDC problem.</p>
      </div>`;
      if (statusEl) {
        statusEl.className = "sim-status err";
        statusEl.textContent = `CDC Violation: ${sc.problemTitle} — place a synchronizer to test a fix.`;
      }
    } else if (fits) {
      reportEl.innerHTML = `<div class="lint-item pass">
        <div class="lint-head"><span class="sev-badge pass">FITS PROPERLY</span><strong>${SYNC_NAMES[placedSync]}</strong></div>
        <p class="lint-msg">${sc.fitMessages[placedSync]}</p>
      </div>`;
      if (statusEl) {
        statusEl.className = "sim-status ok";
        statusEl.textContent = `Verified Fit: ${SYNC_NAMES[placedSync]} cleanly resolves ${sc.title}.`;
      }
    } else {
      reportEl.innerHTML = `<div class="lint-item warn">
        <div class="lint-head"><span class="sev-badge warn">DOES NOT FIT</span><strong>${SYNC_NAMES[placedSync]}</strong></div>
        <p class="lint-msg">${sc.fitMessages[placedSync] || "This synchronizer does not resolve this hardware CDC hazard."}</p>
      </div>`;
      if (statusEl) {
        statusEl.className = "sim-status err";
        statusEl.textContent = `Synchronizer Mismatch: ${SYNC_NAMES[placedSync]} does not safely fix this crossing.`;
      }
    }

    let innerBlocks = "";
    if (placedSync === "none") {
      innerBlocks = `
        <line x1="94" y1="86" x2="296" y2="86" stroke="#f87171" stroke-width="2.3" stroke-dasharray="5 3"/>
        <rect x="142" y="64" width="106" height="42" rx="8" fill="rgba(248,113,113,0.1)" stroke="#f87171" stroke-dasharray="4 3"/>
        <text x="195" y="89" fill="#fca5a5" font-size="9" text-anchor="middle" font-weight="700">EMPTY SYNC SLOT</text>`;
    } else if (placedSync === "ff2" || placedSync === "reset_sync") {
      const l1 = placedSync === "reset_sync" ? "RST1" : "FF1";
      const l2 = placedSync === "reset_sync" ? "RST2" : "FF2";
      innerBlocks = `
        <line x1="94" y1="86" x2="128" y2="86" stroke="${simSrcVal ? stroke : "#64748b"}" stroke-width="2"/>
        <rect x="128" y="64" width="54" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="155" y="83" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">${l1}</text>
        <text x="155" y="99" fill="#38bdf8" font-size="9" text-anchor="middle">${simStage1}</text>
        <line x1="182" y1="86" x2="208" y2="86" stroke="${simStage1 ? stroke : "#64748b"}" stroke-width="2"/>
        <rect x="208" y="64" width="54" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="235" y="83" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">${l2}</text>
        <text x="235" y="99" fill="#4ade80" font-size="9" text-anchor="middle">${simStage2}</text>
        <line x1="262" y1="86" x2="296" y2="86" stroke="${simStage2 ? stroke : "#64748b"}" stroke-width="2"/>`;
    } else if (placedSync === "src_reg_ff2") {
      innerBlocks = `
        <line x1="94" y1="86" x2="114" y2="86" stroke="${stroke}" stroke-width="2"/>
        <rect x="114" y="64" width="54" height="44" rx="6" fill="#111b2e" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="141" y="83" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">SRC REG</text>
        <text x="141" y="99" fill="#38bdf8" font-size="8.5" text-anchor="middle">${simSrcVal}</text>
        <line x1="168" y1="86" x2="188" y2="86" stroke="${stroke}" stroke-width="2"/>
        <rect x="188" y="64" width="84" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="230" y="83" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">2-FF SYNC</text>
        <text x="230" y="99" fill="#4ade80" font-size="8.5" text-anchor="middle">${simStage1}->${simStage2}</text>
        <line x1="272" y1="86" x2="296" y2="86" stroke="${stroke}" stroke-width="2"/>`;
    } else if (placedSync === "toggle") {
      innerBlocks = `
        <line x1="94" y1="86" x2="120" y2="86" stroke="${stroke}" stroke-width="2"/>
        <rect x="120" y="64" width="58" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="149" y="83" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">TOG+2FF</text>
        <text x="149" y="99" fill="#38bdf8" font-size="8.5" text-anchor="middle">${simStage1}->${simStage2}</text>
        <line x1="178" y1="86" x2="206" y2="86" stroke="${stroke}" stroke-width="2"/>
        <path d="M 204 68 Q 214 86 204 104" fill="none" stroke="${stroke}" stroke-width="1.7"/>
        <path d="M 211 68 Q 221 86 211 104 L 234 104 Q 252 104 262 86 Q 252 68 234 68 Z" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="236" y="90" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">XOR</text>
        <line x1="262" y1="86" x2="296" y2="86" stroke="${stroke}" stroke-width="2"/>`;
    } else if (placedSync === "mux_hold") {
      innerBlocks = `
        <line x1="94" y1="74" x2="296" y2="74" stroke="${stroke}" stroke-width="2"/>
        <rect x="140" y="90" width="110" height="32" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.6"/>
        <text x="195" y="110" fill="${stroke}" font-size="8.8" text-anchor="middle" font-weight="700">MUX-HOLD + REQ</text>`;
    } else {
      innerBlocks = `
        <line x1="94" y1="86" x2="122" y2="86" stroke="${stroke}" stroke-width="2"/>
        <rect x="122" y="58" width="146" height="56" rx="8" fill="#111b2e" stroke="${stroke}" stroke-width="2"/>
        <text x="195" y="83" fill="${stroke}" font-size="9.5" text-anchor="middle" font-weight="700">ASYNC FIFO</text>
        <text x="195" y="100" fill="#94a3b8" font-size="8.5" text-anchor="middle">GRAY PTR 2-FF</text>
        <line x1="268" y1="86" x2="296" y2="86" stroke="${stroke}" stroke-width="2"/>`;
    }

    diagramEl.innerHTML = `<svg viewBox="0 0 390 165" width="100%" style="max-width:390px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="14" y="20" width="96" height="122" rx="10" fill="rgba(56,189,248,0.06)" stroke="#38bdf8" stroke-dasharray="4 3"/>
      <text x="62" y="38" fill="#38bdf8" font-size="10" text-anchor="middle" font-weight="700">${sc.srcMHz} MHz</text>
      <rect x="28" y="64" width="66" height="44" rx="7" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="61" y="82" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">${sc.srcLabel}</text>
      <text x="61" y="99" fill="#38bdf8" font-size="9" text-anchor="middle">val=${simSrcVal}</text>

      ${innerBlocks}

      <rect x="280" y="20" width="96" height="122" rx="10" fill="rgba(74,222,128,0.06)" stroke="#4ade80" stroke-dasharray="4 3"/>
      <text x="328" y="38" fill="#4ade80" font-size="10" text-anchor="middle" font-weight="700">${sc.dstMHz} MHz</text>
      <rect x="296" y="64" width="66" height="44" rx="7" fill="#111b2e" stroke="${stroke}" stroke-width="1.6"/>
      <text x="329" y="82" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">DST FF</text>
      <text x="329" y="99" fill="#4ade80" font-size="9" text-anchor="middle">out=${simDstVal}</text>
    </svg>`;

    if (simStateEl) simStateEl.textContent = `SRC=${simSrcVal} | S1=${simStage1} | S2=${simStage2} -> DST=${simDstVal}`;
    scenarioBtns.forEach((b) => b.classList.toggle("active", b.dataset.cdc === currentScenario));
    syncBtns.forEach((b) => b.classList.toggle("active", b.dataset.placeSync === placedSync));
  }

  function placeSync(syncKey) {
    placedSync = syncKey || "none";
    simStage1 = 0;
    simStage2 = 0;
    simDstVal = 0;
    renderAll();
  }

  function loadScenario(key, initialSync = "none") {
    currentScenario = SCENARIOS[key] ? key : "ctrl_problem";
    placedSync = initialSync;
    simSrcVal = 1;
    simStage1 = 0;
    simStage2 = 0;
    simDstVal = 0;
    renderAll();
  }

  function stepDstClock() {
    if (placedSync === "none") {
      simDstVal = simSrcVal;
    } else if (placedSync === "toggle") {
      const nextDst = simStage2 ^ simStage1;
      simStage2 = simStage1;
      simStage1 = simSrcVal;
      simDstVal = nextDst;
    } else {
      simStage2 = simStage1;
      simStage1 = simSrcVal;
      simDstVal = simStage2;
    }
    renderAll();
  }

  scenarioBtns.forEach((b) => b.addEventListener("click", () => loadScenario(b.dataset.cdc, "none")));
  syncBtns.forEach((b) => {
    b.addEventListener("click", () => placeSync(b.dataset.placeSync));
    b.addEventListener("dragstart", (e) => {
      if (e.dataTransfer) e.dataTransfer.setData("text/plain", b.dataset.placeSync);
    });
  });

  [dropSlotEl, diagramEl].forEach((target) => {
    if (!target) return;
    target.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (dropSlotEl) dropSlotEl.classList.add("drag-over");
    });
    target.addEventListener("dragleave", () => {
      if (dropSlotEl) dropSlotEl.classList.remove("drag-over");
    });
    target.addEventListener("drop", (e) => {
      e.preventDefault();
      if (dropSlotEl) dropSlotEl.classList.remove("drag-over");
      const syncKey = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
      if (SYNC_NAMES[syncKey]) placeSync(syncKey);
    });
  });

  if (toggleInBtn) {
    toggleInBtn.addEventListener("click", () => {
      simSrcVal = simSrcVal ? 0 : 1;
      renderAll();
    });
  }
  if (stepDstBtn) stepDstBtn.addEventListener("click", stepDstClock);
  if (clearSyncBtn) clearSyncBtn.addEventListener("click", () => placeSync("none"));
  if (resetBtn) resetBtn.addEventListener("click", () => loadScenario(currentScenario, "none"));

  jumpLinks.forEach((a) => {
    a.addEventListener("click", () => {
      const mapped = JUMP_ALIAS[a.dataset.cdcJump];
      if (mapped) loadScenario(mapped.scenario, mapped.sync);
    });
  });

  loadScenario("ctrl_problem", "none");
})();
