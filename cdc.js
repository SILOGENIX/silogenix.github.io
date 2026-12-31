/**
 * Silogenix CDC — Interactive multi-category (Single-Bit & Multi-Bit) CDC
 * problem + synchronizer placement lab with pass marks & auto-popup feedback.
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
  const scoreBadgeEl = document.getElementById("cdc-score-badge");
  const simStateEl = document.getElementById("cdc-sim-state");
  const statusEl = document.getElementById("cdc-status");
  const dropSlotEl = document.getElementById("cdc-drop-slot");
  const toggleInBtn = document.getElementById("cdc-toggle-in");
  const playAnimBtn = document.getElementById("cdc-play-btn");
  const pauseAnimBtn = document.getElementById("cdc-pause-btn");
  const speedAnimSel = document.getElementById("cdc-anim-speed");
  const waveEl = document.getElementById("cdc-wave");
  const srcFreqInput = document.getElementById("cdc-src-freq");
  const dstFreqInput = document.getElementById("cdc-dst-freq");
  const stepDstBtn = document.getElementById("cdc-step-dst");
  const clearSyncBtn = document.getElementById("cdc-clear-sync");
  const resetBtn = document.getElementById("cdc-reset");
  const scenarioBtns = document.querySelectorAll("[data-cdc]");
  const syncBtns = document.querySelectorAll("[data-place-sync]");
  const jumpLinks = document.querySelectorAll("[data-cdc-jump]");

  const modalEl = document.getElementById("cdc-pass-modal");
  const modalCloseBtn = document.getElementById("cdc-modal-close");
  const modalOkBtn = document.getElementById("cdc-modal-ok");
  const modalNextBtn = document.getElementById("cdc-modal-next");
  const modalTitleEl = document.getElementById("cdc-modal-title");
  const modalBodyEl = document.getElementById("cdc-modal-body");
  const modalMetaEl = document.getElementById("cdc-modal-meta");

  const SYNC_NAMES = {
    none: "No Synchronizer",
    ff2: "2-FF Synchronizer",
    ff3: "3-FF High-MTBF Sync",
    toggle: "Toggle + Edge-Detect",
    src_reg_ff2: "SRC Reg + 2-FF Sync",
    reset_sync: "Reset Sync (AASD)",
    mux_hold: "Mux-Hold + Req Sync",
    handshake: "Req/Ack Handshake",
    fifo: "Gray Async FIFO",
    gray_enc: "Gray-Code + 2-FF"
  };

  const SCENARIO_ORDER = [
    "ctrl_problem",
    "pulse_problem",
    "glitch_problem",
    "reset_problem",
    "bus_problem",
    "stream_problem",
    "gray_problem",
    "reconverge_problem"
  ];

  const SCENARIOS = {
    ctrl_problem: {
      cat: "Single-Bit Control",
      title: "1-Bit Control Level Crossing (Unsynced Hardware)",
      desc: "Single-bit steady level leaves 100 MHz domain and feeds 150 MHz domain directly without a synchronizer.",
      srcMHz: 100,
      dstMHz: 150,
      srcLabel: "CTRL_1B",
      problemTitle: "Metastability Risk on Direct 1-Bit Crossing",
      problemDesc: "Because clk_src (100 MHz) and clk_dst (150 MHz) are asynchronous, dst_ff can violate setup/hold timing and go metastable.",
      validSyncs: ["ff2", "ff3", "src_reg_ff2"],
      fitMessages: {
        ff2: "PASS! A 2-FF Synchronizer isolates metastability in FF1 and delivers a clean 1-bit level signal to DST FF (2-cycle latency).",
        ff3: "PASS! A 3-FF Synchronizer provides even higher MTBF for high-frequency or noise-critical 1-bit level crossings (3-cycle latency).",
        src_reg_ff2: "PASS! SRC Reg + 2-FF cleanly registers the source bit and safely crosses the clock domain.",
        toggle: "Mismatch: Toggle + Edge-Detect converts steady levels into single-cycle pulses; use a 2-FF or 3-FF Synchronizer.",
        mux_hold: "Overkill: Mux-Hold is for multi-bit buses rather than a single 1-bit level.",
        handshake: "Overkill: 4-phase Req/Ack adds heavy latency for a simple 1-bit control bit.",
        fifo: "Overkill: An Async FIFO is intended for continuous multi-bit data streams.",
        gray_enc: "Mismatch: Gray encoding is for multi-bit contiguous counters/pointers, not a 1-bit flag.",
        reset_sync: "Mismatch: Reset Synchronizers (AASD) are built for reset assertion/de-assertion trees."
      },
      rtlBroken: `// BROKEN HARDWARE: Direct 1-bit crossing across async clocks
always @(posedge clk_dst) begin
  dst_ctrl <= src_ctrl; // Metastability violation!
end`,
      rtlFixed: `// FIXED WITH 2-FF / 3-FF SYNCHRONIZER:
always @(posedge clk_dst or negedge rst_n) begin
  if (!rst_n) sync_ff <= 2'b00;
  else        sync_ff <= {sync_ff[0], src_ctrl};
end
assign dst_ctrl = sync_ff[1];`
    },
    pulse_problem: {
      cat: "Single-Bit Pulse",
      title: "Fast-to-Slow Pulse Crossing (250 -> 80 MHz)",
      desc: "A 1-cycle pulse in a fast 250 MHz clock domain crosses into a slower 80 MHz domain.",
      srcMHz: 250,
      dstMHz: 80,
      srcLabel: "PULSE_1B",
      problemTitle: "Fast Pulse Dropped by Slower Destination Clock",
      problemDesc: "A 4 ns pulse (250 MHz) is narrower than the 12.5 ns destination period (80 MHz). A standard 2-FF synchronizer drops pulses falling between DST clock edges.",
      validSyncs: ["toggle"],
      fitMessages: {
        toggle: "PASS! Toggle FF converts each narrow pulse into a persistent level flip, 2-FF syncs it cleanly, and XOR edge-detect outputs a 1-cycle DST pulse.",
        ff2: "Does NOT fit: A plain 2-FF synchronizer will miss narrow 250 MHz pulses between 80 MHz clock edges.",
        ff3: "Does NOT fit: Adding a 3rd FF improves MTBF but still misses fast pulses shorter than CLK_DST.",
        src_reg_ff2: "Does NOT fit: SRC pulse width is still narrower than the 80 MHz destination period.",
        fifo: "Overkill for a single-bit pulse event—use Toggle + Edge-Detect.",
        mux_hold: "Mismatch: Mux-Hold holds multi-bit data buses with req/ack.",
        handshake: "Overkill unless rate-limiting acknowledges are needed; Toggle + Edge-Detect handles single-bit pulse sync cleanly.",
        gray_enc: "Mismatch: Gray code applies to multi-bit sequential counters.",
        reset_sync: "Mismatch: Reset synchronizers do not transmit pulse events."
      },
      rtlBroken: `// BROKEN HARDWARE: Fast 250 MHz pulse into 80 MHz domain
always @(posedge clk_dst) begin
  sync_ff <= {sync_ff[0], fast_pulse}; // Can drop fast_pulse!
end`,
      rtlFixed: `// FIXED WITH TOGGLE + EDGE-DETECT SYNCHRONIZER:
always @(posedge clk_src) if (fast_pulse) tog <= ~tog;
always @(posedge clk_dst) sync <= {sync[1:0], tog};
assign dst_pulse = sync[2] ^ sync[1];`
    },
    glitch_problem: {
      cat: "Single-Bit Glitch Guard",
      title: "Combinational Gate Before CDC Crossing",
      desc: "An AND gate combines two source signals right before crossing into clk_dst.",
      srcMHz: 120,
      dstMHz: 100,
      srcLabel: "A & B",
      problemTitle: "Combinational Glitch Hazard Before Synchronizer",
      problemDesc: "Combinational logic (A & B) directly before a CDC boundary can produce narrow glitches when inputs skew—and a bare 2-FF synchronizer can latch the glitch.",
      validSyncs: ["src_reg_ff2"],
      fitMessages: {
        src_reg_ff2: "PASS! Launching from a CLK_SRC register filters all combinational glitches before the signal enters the 2-FF synchronizer.",
        ff2: "Does NOT fit safely: A bare 2-FF synchronizer can still capture combinational glitches from the upstream AND gate.",
        ff3: "Does NOT fit safely: Glitch filtering must happen with a launch flip-flop in CLK_SRC before crossing.",
        toggle: "Unsafe: Upstream gate glitches can spuriously flip the toggle flop.",
        fifo: "Wrong fix: Register the combinational output in CLK_SRC before synchronizing.",
        mux_hold: "Wrong fix: Register the control signal in CLK_SRC and 2-FF sync it.",
        handshake: "Wrong fix: Register the combinational path cleanly in CLK_SRC first.",
        gray_enc: "Mismatch: Not a multi-bit binary counter.",
        reset_sync: "Mismatch: Not an asynchronous reset tree."
      },
      rtlBroken: `// BROKEN HARDWARE: Combinational gate feeds async boundary
assign src_glitchy = sig_a & sig_b; // Glitches before crossing!
always @(posedge clk_dst) sync <= {sync[0], src_glitchy};`,
      rtlFixed: `// FIXED WITH SRC REGISTER + 2-FF SYNCHRONIZER:
always @(posedge clk_src) src_clean <= sig_a & sig_b; // Glitch-free
always @(posedge clk_dst) sync <= {sync[0], src_clean};`
    },
    reset_problem: {
      cat: "Single-Bit Reset Tree",
      title: "Asynchronous Reset Release (RDC)",
      desc: "An external async reset feeds destination registers directly without synchronized de-assertion.",
      srcMHz: 100,
      dstMHz: 100,
      srcLabel: "ASYNC_RST",
      problemTitle: "Reset Recovery / Removal Violation",
      problemDesc: "When async_rst_n releases near a clk_dst rising edge, some flops exit reset one cycle before others, corrupting state machines.",
      validSyncs: ["reset_sync"],
      fitMessages: {
        reset_sync: "PASS! Async-Assert / Sync-Deassert (AASD) asserts reset immediately (even if CLK_DST stops) and releases cleanly aligned to CLK_DST.",
        ff2: "Risky: A standard data 2-FF cannot assert reset asynchronously if clocks are gated.",
        ff3: "Risky: Standard synchronous flops require active clock edges to assert reset.",
        toggle: "Does NOT fit: Reset distribution requires AASD behavior, not edge toggles.",
        src_reg_ff2: "Does NOT fit: Asynchronous chip reset cannot rely on source clock launch.",
        mux_hold: "Mismatch: Mux-Hold synchronizes multi-bit data buses.",
        handshake: "Mismatch: Req/Ack cannot drive asynchronous reset trees.",
        fifo: "Mismatch: FIFOs transfer data words, not reset de-assertion.",
        gray_enc: "Mismatch: Not a counter crossing."
      },
      rtlBroken: `// BROKEN HARDWARE: Unsynchronized async reset release
always @(posedge clk_dst or negedge async_rst_n) begin
  if (!async_rst_n) q <= 1'b0; // Recovery timing hazard!
end`,
      rtlFixed: `// FIXED WITH RESET SYNCHRONIZER (AASD):
always @(posedge clk_dst or negedge async_rst_n) begin
  if (!async_rst_n) rst_sync <= 2'b00;
  else              rst_sync <= {rst_sync[0], 1'b1};
end`
    },
    bus_problem: {
      cat: "Multi-Bit Low-Rate Bus",
      title: "Multi-Bit Data Bus [7:0] (Config / Low-Rate)",
      desc: "An occasional 8-bit configuration or packet bus crosses from 200 MHz to 125 MHz.",
      srcMHz: 200,
      dstMHz: 125,
      srcLabel: "BUS[7:0]",
      problemTitle: "Multi-Bit Bus Coherency Skew",
      problemDesc: "Sampling 8 parallel bits directly or with independent per-bit 2-FF chains can capture mixed old/new bits on clock edges, corrupting the word.",
      validSyncs: ["mux_hold", "handshake", "fifo"],
      fitMessages: {
        mux_hold: "PASS! Mux-Hold keeps BUS[7:0] stable while a 2-FF synchronized enable/req safely latches all 8 bits coherently in DST_REG.",
        handshake: "PASS! 4-phase Req/Ack handshake holds BUS[7:0] stationary until DST acknowledges coherent capture.",
        fifo: "PASS! A Gray Async FIFO safely transfers multi-bit buses too (higher SRAM cost if data rate is low).",
        ff2: "Does NOT fit! Independent 2-FF chains on each bit still exhibit +/- 1 cycle bit-skew.",
        ff3: "Does NOT fit! Parallel 3-FF chains per bit still break multi-bit word coherency.",
        src_reg_ff2: "Does NOT fit! Still suffers independent per-bit arrival skew at DST.",
        toggle: "Does NOT fit! Single-bit pulse sync cannot guarantee 8-bit bus coherency.",
        gray_enc: "Risky: Arbitrary 8-bit data changes multiple bits per transaction (not +/-1 steps), so Gray encoding does not apply.",
        reset_sync: "Mismatch: Not a reset tree."
      },
      rtlBroken: `// BROKEN HARDWARE: 8-bit bus sampled across async clocks
always @(posedge clk_dst) begin
  dst_bus <= src_bus; // Bit skew corrupts word!
end`,
      rtlFixed: `// FIXED WITH MUX-HOLD (src holds req & bus until ack returns!):
always @(posedge clk_dst or negedge rst_dst_n) begin
  if (!rst_dst_n) {sync_en, dst_bus} <= '0;
  else begin
    sync_en <= {sync_en[1:0], src_req_held};
    if (sync_en[1] && !sync_en[2]) dst_bus <= src_bus; // Edge-capture while held!
  end
end`
    },
    stream_problem: {
      cat: "Multi-Bit Burst Stream",
      title: "High-Throughput Packet Stream [15:0]",
      desc: "Continuous every-cycle 16-bit streaming words cross from 250 MHz to 180 MHz.",
      srcMHz: 250,
      dstMHz: 180,
      srcLabel: "PKT[15:0]",
      problemTitle: "High-Rate Multi-Bit Data Loss & Overrun",
      problemDesc: "Data updates every source cycle at 250 MHz. Multi-cycle handshakes throttle throughput too severely, and bare 2-FF syncs tear words apart.",
      validSyncs: ["fifo"],
      fitMessages: {
        fifo: "PASS! A Dual-Port Gray Async FIFO buffers full-rate bursts in SRAM while synchronizing only Gray-coded read/write pointers.",
        mux_hold: "Too slow for bursts: Mux-Hold cannot accept new data every cycle while holding for 2–3 DST cycles.",
        handshake: "Too slow for continuous streaming: Req/Ack stalls 4–6 cycles per word.",
        ff2: "FAILS data coherency: Individual 2-FF per bit corrupts 16-bit packet words.",
        ff3: "FAILS data coherency: Multi-bit words cannot cross via raw multi-FF chains.",
        src_reg_ff2: "FAILS data coherency: Parallel bits still skew across clock boundaries.",
        toggle: "Does NOT fit: Single-bit pulse sync only.",
        gray_enc: "Does NOT fit: Arbitrary 16-bit payloads are non-sequential values (cannot use +/-1 Gray code).",
        reset_sync: "Mismatch: Not a reset line."
      },
      rtlBroken: `// BROKEN HARDWARE: Unbuffered 16-bit stream across async clocks
always @(posedge clk_dst) begin
  dst_pkt <= src_pkt; // Torn packets + dropped words!
end`,
      rtlFixed: `// FIXED WITH REGISTERED GRAY POINTER + 2-FF SYNC:
always @(posedge clk_src or negedge rst_src_n)
  if (!rst_src_n) wptr_gray_q <= '0;
  else            wptr_gray_q <= wptr_bin_n ^ (wptr_bin_n >> 1);
always @(posedge clk_dst or negedge rst_dst_n)
  if (!rst_dst_n) {wptr_sync2, wptr_sync1} <= '0;
  else begin wptr_sync1 <= wptr_gray_q; wptr_sync2 <= wptr_sync1; end`
    },
    gray_problem: {
      cat: "Multi-Bit Counter",
      title: "Multi-Bit Sequential Counter / Pointer [3:0]",
      desc: "A 4-bit binary counter (0111 -> 1000) crosses between independent clock domains.",
      srcMHz: 160,
      dstMHz: 110,
      srcLabel: "CNT[3:0]",
      problemTitle: "Binary Counter Multi-Bit Transition Skew",
      problemDesc: "When binary 0111 increments to 1000, all 4 bits change simultaneously. Sampling across async clocks can latch false intermediate jumps like 1111 or 0000.",
      validSyncs: ["gray_enc", "fifo"],
      fitMessages: {
        gray_enc: "PASS! Converting the counter to Gray code guarantees at most 1 bit flips per count step, eliminating multi-bit skew across 2-FF sync.",
        fifo: "PASS! Async FIFOs internally use this exact Gray-Code + 2-FF pointer technique.",
        ff2: "FAILS on binary count: All 4 binary bits toggle on 0111->1000, causing invalid sampled counts.",
        ff3: "FAILS on binary count: Adding a 3rd FF does not prevent 4-bit skew across bits.",
        src_reg_ff2: "FAILS on binary count: Still sends multi-bit binary transitions across the boundary.",
        toggle: "Does NOT fit a 4-bit counter bus.",
        mux_hold: "Works only if counter freezes during handshake; Gray-Code + 2-FF runs at full speed with zero stall!",
        handshake: "Unnecessary stall overhead for a monotonic counter.",
        reset_sync: "Mismatch: Not a reset tree."
      },
      rtlBroken: `// BROKEN HARDWARE: Binary counter sampled across async clocks
always @(posedge clk_dst) begin
  dst_cnt <= {src_cnt}; // 0111->1000 can latch 1111 or 0000!
end`,
      rtlFixed: `// FIXED WITH REGISTERED GRAY COUNTER + 2-FF SYNC:
always @(posedge clk_src or negedge rst_src_n)
  if (!rst_src_n) cnt_gray_q <= '0;
  else            cnt_gray_q <= cnt_bin_n ^ (cnt_bin_n >> 1); // 1-bit step, registered!
always @(posedge clk_dst or negedge rst_dst_n)
  if (!rst_dst_n) {cnt_sync2, cnt_sync1} <= '0;
  else begin cnt_sync1 <= cnt_gray_q; cnt_sync2 <= cnt_sync1; end`
    },
    reconverge_problem: {
      cat: "Multi-Bit Reconvergence",
      title: "Correlated Bus Bundle (Handshake / Reconvergence)",
      desc: "Paired address + valid/status fields cross together and must stay correlated at destination.",
      srcMHz: 140,
      dstMHz: 95,
      srcLabel: "REQ+BUS",
      problemTitle: "Reconvergence & Split-Path Skew Corruption",
      problemDesc: "Synchronizing correlated control+data fields on independent 2-FF chains lets one path resolve a cycle earlier than the other, corrupting downstream logic.",
      validSyncs: ["handshake", "mux_hold", "fifo"],
      fitMessages: {
        handshake: "PASS! A closed-loop Req/Ack handshake holds the entire correlated bundle steady until DST acknowledges unified capture.",
        mux_hold: "PASS! Mux-Hold gates the entire correlated bundle using one synchronized enable.",
        fifo: "PASS! Packing the correlated bundle into one wide Async FIFO entry preserves atomicity.",
        ff2: "FAILS coherency: Separate 2-FF paths suffer +/- 1 cycle reconvergence skew.",
        ff3: "FAILS coherency: Separate 3-FF paths still diverge by 1 clock cycle on metastability events.",
        src_reg_ff2: "FAILS coherency: Split synchronizers can still arrive on different DST cycles.",
        toggle: "Does NOT preserve multi-bit correlated bus payloads.",
        gray_enc: "Does NOT fit non-monotonic bundled data.",
        reset_sync: "Mismatch: Not an asynchronous reset line."
      },
      rtlBroken: `// BROKEN HARDWARE: Split 2-FF syncs reconverge in DST logic
assign err = (sync_vld != sync_cmd); // Reconvergence skew hazard!`,
      rtlFixed: `// FIXED WITH REQ/ACK HANDSHAKE (CORRELATED BUNDLE):
always @(posedge clk_dst) if (req_sync_pulse) dst_bundle <= src_bundle;`
    }
  };

  const JUMP_ALIAS = {
    unsynced: { scenario: "ctrl_problem", sync: "none" },
    multibit_bug: { scenario: "bus_problem", sync: "none" },
    comb_glitch: { scenario: "glitch_problem", sync: "none" },
    reconverge: { scenario: "reconverge_problem", sync: "none" },
    two_ff: { scenario: "ctrl_problem", sync: "ff2" },
    pulse_sync: { scenario: "pulse_problem", sync: "toggle" },
    mux_hold: { scenario: "bus_problem", sync: "mux_hold" },
    async_fifo: { scenario: "stream_problem", sync: "fifo" },
    rdc: { scenario: "reset_problem", sync: "reset_sync" }
  };

  let currentScenario = "ctrl_problem";
  let placedSync = "none";
  let simSrcVal = 1;
  let simStage1 = 0;
  let simStage2 = 0;
  let simDstVal = 0;
  let simHsPhase = 0;
  let simBinPtr = 0;
  let simStepCount = 0;
  let waveHistory = [];
  let animTimer = null;

  function recordCdcWaveSample(activeSrcMHz, activeDstMHz) {
    const tNs = simStepCount * 10;
    const dstClk = simStepCount % 2;
    const ratio = activeSrcMHz / Math.max(10, activeDstMHz);
    const srcClk = (Math.floor(simStepCount * ratio) % 2);
    const metaX = placedSync === "none" && simSrcVal !== simDstVal ? "X" : simStage1;
    const vals = {
      src_clk: srcClk,
      dst_clk: dstClk,
      src_in: simSrcVal,
      ff1_meta: metaX,
      ff2_sync: simStage2,
      dst_out: simDstVal
    };
    if (placedSync === "fifo" || placedSync === "gray_enc") {
      vals.w_gray = (simBinPtr >> 1) ^ simBinPtr;
    }
    waveHistory.push({ time: tNs, values: vals });
    if (waveHistory.length > 14) waveHistory.shift();
  }

  function renderCdcWaveform(activeSrcMHz, activeDstMHz) {
    if (!waveEl || !window.SilogenixWave) return;
    if (!waveHistory.length) {
      recordCdcWaveSample(activeSrcMHz, activeDstMHz);
    }
    const baseT = waveHistory[0].time;
    const tl = waveHistory.map((pt) => ({ time: pt.time - baseT, values: pt.values }));
    if (tl.length === 1) {
      tl.push({ time: 10, values: { ...tl[0].values, dst_clk: tl[0].values.dst_clk ^ 1 } });
    }
    const endT = Math.max(10, tl[tl.length - 1].time + 10);
    const sigs = [
      { name: "src_clk", width: 1 },
      { name: "dst_clk", width: 1 },
      { name: "src_in", width: 1 },
      { name: "ff1_meta", width: 1 },
      { name: "ff2_sync", width: 1 },
      { name: "dst_out", width: 1 }
    ];
    if (placedSync === "fifo" || placedSync === "gray_enc") {
      sigs.push({ name: "w_gray", width: 3 });
    }
    window.SilogenixWave.render(waveEl, { signals: sigs, timeline: tl, endTime: endT }, {
      illustrative: true,
      maxSignals: 7,
      cursorTime: tl[tl.length - 1].time
    });
  }
  const passedScenarios = new Set();

  const toGray3 = (b) => {
    const g = (b >> 1) ^ b;
    return g.toString(2).padStart(3, "0");
  };

  function updateMarksUi() {
    if (scoreBadgeEl) {
      scoreBadgeEl.textContent = `Marks: ${passedScenarios.size} / ${SCENARIO_ORDER.length} Passed`;
    }
    scenarioBtns.forEach((btn) => {
      btn.classList.toggle("cdc-passed", passedScenarios.has(btn.dataset.cdc));
    });
  }

  function showPassPopup(sc, syncKey) {
    if (!modalEl) return;
    if (modalTitleEl) modalTitleEl.textContent = `${SYNC_NAMES[syncKey]} — Verified Fit!`;
    if (modalBodyEl) modalBodyEl.textContent = sc.fitMessages[syncKey] || "Synchronizer passed for this crossing.";
    if (modalMetaEl) {
      modalMetaEl.textContent = `Category: ${sc.cat}   •   Total Score: ${passedScenarios.size} / ${SCENARIO_ORDER.length} Passed`;
    }
    modalEl.hidden = false;
  }

  function hidePassPopup() {
    if (modalEl) modalEl.hidden = true;
  }

  function renderAll() {
    const sc = SCENARIOS[currentScenario];
    const isNone = placedSync === "none";
    const fits = sc.validSyncs.includes(placedSync);
    const verdict = isNone ? "ERR" : fits ? "PASS" : "WARN";
    const stroke = verdict === "PASS" ? "#4ade80" : verdict === "WARN" ? "#f59e0b" : "#f87171";

    if (headingEl) headingEl.textContent = sc.title;
    if (descEl) descEl.textContent = sc.desc;
    if (placedChipEl) placedChipEl.textContent = SYNC_NAMES[placedSync] || "No Synchronizer";
    if (badgeEl) badgeEl.textContent = isNone ? "VIOLATION" : fits ? "PASS ✓" : "MISMATCH";

    if (dropSlotEl) {
      dropSlotEl.textContent = isNone
        ? "Drop or click any Single-Bit or Multi-Bit synchronizer from Section 2 to test this crossing"
        : `Placed: ${SYNC_NAMES[placedSync]} — drop/click another to swap, or click Clear Synchronizer`;
    }

    const activeSrcMHz = Math.max(10, Math.min(500, parseFloat(srcFreqInput ? srcFreqInput.value : sc.srcMHz) || sc.srcMHz));
    const activeDstMHz = Math.max(10, Math.min(500, parseFloat(dstFreqInput ? dstFreqInput.value : sc.dstMHz) || sc.dstMHz));
    if (rtlEl) {
      const code = fits ? sc.rtlFixed : sc.rtlBroken;
      if (window.SilogenixHighlightVerilog) {
        rtlEl.innerHTML = code
          .split("\n")
          .map((ln, idx) => `<span style="color:rgba(148,163,184,0.52);user-select:none;">${String(idx + 1).padStart(2, " ")} | </span>` + window.SilogenixHighlightVerilog(ln))
          .join("\n");
      } else {
        rtlEl.textContent = code
          .split("\n")
          .map((ln, idx) => `${String(idx + 1).padStart(2, " ")} | ${ln}`)
          .join("\n");
      }
    }

    problemBoxEl.innerHTML = `<div class="lint-item err">
      <div class="lint-head"><span class="sev-badge err">${sc.cat.toUpperCase()} PROBLEM</span><strong>${sc.problemTitle}</strong></div>
      <p class="lint-msg">${sc.problemDesc}</p>
    </div>`;

    if (isNone) {
      reportEl.innerHTML = `<div class="lint-item err">
        <div class="lint-head"><span class="sev-badge err">UNSYNCHRONIZED</span><strong>No Synchronizer Placed</strong></div>
        <p class="lint-msg">The crossing slot is empty. Choose a Single-Bit or Multi-Bit synchronizer on the left (click or drag) to verify whether it passes this hardware scenario.</p>
      </div>`;
      if (statusEl) {
        statusEl.className = "sim-status err";
        statusEl.textContent = `CDC Violation: ${sc.problemTitle} — place a matching synchronizer to pass.`;
      }
    } else if (fits) {
      reportEl.innerHTML = `<div class="lint-item pass">
        <div class="lint-head"><span class="sev-badge pass">PASS ✓</span><strong>${SYNC_NAMES[placedSync]}</strong></div>
        <p class="lint-msg">${sc.fitMessages[placedSync]}</p>
      </div>`;
      if (statusEl) {
        statusEl.className = "sim-status ok";
        statusEl.textContent = `PASS ✓ ${SYNC_NAMES[placedSync]} cleanly resolves ${sc.title} (${passedScenarios.size}/${SCENARIO_ORDER.length} scenarios passed).`;
      }
    } else {
      reportEl.innerHTML = `<div class="lint-item warn">
        <div class="lint-head"><span class="sev-badge warn">DOES NOT FIT</span><strong>${SYNC_NAMES[placedSync]}</strong></div>
        <p class="lint-msg">${sc.fitMessages[placedSync] || "This synchronizer does not safely resolve this CDC hazard."}</p>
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
        <line x1="94" y1="86" x2="128" y2="86" class="${simSrcVal ? "vx-flow-wire" : "vx-flow-slow"}" stroke="${simSrcVal ? stroke : "#64748b"}" stroke-width="2"/>
        <rect x="128" y="64" width="54" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="155" y="83" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">${l1}</text>
        <text x="155" y="99" fill="#38bdf8" font-size="9" text-anchor="middle">${simStage1}</text>
        <line x1="182" y1="86" x2="208" y2="86" class="${simStage1 ? "vx-flow-wire" : "vx-flow-slow"}" stroke="${simStage1 ? stroke : "#64748b"}" stroke-width="2"/>
        <rect x="208" y="64" width="54" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="235" y="83" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">${l2}</text>
        <text x="235" y="99" fill="#4ade80" font-size="9" text-anchor="middle">${simStage2}</text>
        <line x1="262" y1="86" x2="296" y2="86" class="${simStage2 ? "vx-flow-wire" : "vx-flow-slow"}" stroke="${simStage2 ? stroke : "#64748b"}" stroke-width="2"/>`;
    } else if (placedSync === "ff3") {
      innerBlocks = `
        <line x1="94" y1="86" x2="112" y2="86" class="${simSrcVal ? "vx-flow-wire" : "vx-flow-slow"}" stroke="${stroke}" stroke-width="2"/>
        <rect x="112" y="64" width="44" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.7"/>
        <text x="134" y="83" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">FF1</text>
        <text x="134" y="99" fill="#38bdf8" font-size="8.5" text-anchor="middle">${simStage1}</text>
        <line x1="156" y1="86" x2="174" y2="86" class="${simStage1 ? "vx-flow-wire" : "vx-flow-slow"}" stroke="${stroke}" stroke-width="2"/>
        <rect x="174" y="64" width="44" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.7"/>
        <text x="196" y="83" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">FF2</text>
        <text x="196" y="99" fill="#38bdf8" font-size="8.5" text-anchor="middle">${simStage2}</text>
        <line x1="218" y1="86" x2="236" y2="86" class="${simStage2 ? "vx-flow-wire" : "vx-flow-slow"}" stroke="${stroke}" stroke-width="2"/>
        <rect x="236" y="64" width="44" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.7"/>
        <text x="258" y="83" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">FF3</text>
        <text x="258" y="99" fill="#4ade80" font-size="8.5" text-anchor="middle">${simDstVal}</text>
        <line x1="280" y1="86" x2="296" y2="86" class="${simDstVal ? "vx-flow-wire" : "vx-flow-slow"}" stroke="${stroke}" stroke-width="2"/>`;
    } else if (placedSync === "src_reg_ff2" || placedSync === "gray_enc") {
      const firstLbl = placedSync === "gray_enc" ? "BIN->GRAY" : "SRC REG";
      const ptrDisp = placedSync === "gray_enc" ? `b=${simBinPtr}->g=${toGray3(simBinPtr)}` : `${simSrcVal}`;
      innerBlocks = `
        <line x1="94" y1="86" x2="114" y2="86" stroke="${stroke}" stroke-width="2" class="vx-flow-wire"/>
        <rect x="114" y="64" width="60" height="44" rx="6" fill="#111b2e" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="144" y="82" fill="#e2e8f0" font-size="8" text-anchor="middle" font-weight="700">${firstLbl}</text>
        <text x="144" y="99" fill="#38bdf8" font-size="7.8" text-anchor="middle">${ptrDisp}</text>
        <line x1="174" y1="86" x2="192" y2="86" stroke="${stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>
        <rect x="192" y="64" width="84" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="234" y="82" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">2-FF SYNC</text>
        <text x="234" y="99" fill="#4ade80" font-size="8.5" text-anchor="middle">${placedSync === "gray_enc" ? `g=${toGray3(Math.max(0, simBinPtr - 1))}` : `${simStage1}->${simStage2}`}</text>
        <line x1="276" y1="86" x2="296" y2="86" stroke="${stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>`;
    } else if (placedSync === "toggle") {
      innerBlocks = `
        <line x1="94" y1="86" x2="118" y2="86" stroke="${stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>
        <rect x="118" y="64" width="60" height="44" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="148" y="82" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">TOG+2FF</text>
        <text x="148" y="99" fill="#38bdf8" font-size="8.5" text-anchor="middle">${simStage1}->${simStage2}</text>
        <line x1="178" y1="86" x2="206" y2="86" stroke="${stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>
        <path d="M 204 68 Q 214 86 204 104" fill="none" stroke="${stroke}" stroke-width="1.7"/>
        <path d="M 211 68 Q 221 86 211 104 L 234 104 Q 252 104 262 86 Q 252 68 234 68 Z" fill="#111b2e" stroke="${stroke}" stroke-width="1.8"/>
        <text x="236" y="88" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">XOR</text>
        <text x="236" y="100" fill="#00FF66" font-size="7.5" text-anchor="middle">p=${simDstVal}</text>
        <line x1="262" y1="86" x2="296" y2="86" stroke="${stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>`;
    } else if (placedSync === "mux_hold" || placedSync === "handshake") {
      const hsLabels = ["IDLE", "REQ=1 ->", "ACK=1 <-", "CLR"];
      const reqHi = simHsPhase === 1 || simHsPhase === 2;
      const ackHi = simHsPhase === 2 || simHsPhase === 3;
      const lbl = placedSync === "handshake" ? `4-PH ${hsLabels[simHsPhase % 4]}` : `MUX-HOLD (${reqHi ? "HOLD" : "OPEN"})`;
      innerBlocks = `
        <line x1="94" y1="70" x2="296" y2="70" stroke="${reqHi ? "#00FF66" : stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>
        <text x="195" y="64" fill="#22C5E5" font-size="7.5" text-anchor="middle">REQ=${reqHi ? 1 : 0} (DATA HELD)</text>
        <rect x="130" y="78" width="130" height="32" rx="6" fill="#111b2e" stroke="${stroke}" stroke-width="1.7"/>
        <text x="195" y="98" fill="${stroke}" font-size="8.2" text-anchor="middle" font-weight="700">${lbl}</text>
        <line x1="296" y1="118" x2="94" y2="118" stroke="${ackHi ? "#F5B942" : "#64748b"}" stroke-width="1.8" class="${ackHi ? "vx-flow-wire" : "vx-flow-slow"}"/>
        <text x="195" y="130" fill="#F5B942" font-size="7.5" text-anchor="middle">ACK=${ackHi ? 1 : 0} (2-FF)</text>`;
    } else {
      const wG = toGray3(simBinPtr);
      const rG = toGray3(Math.max(0, simBinPtr - 1));
      innerBlocks = `
        <line x1="94" y1="86" x2="122" y2="86" stroke="${stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>
        <rect x="122" y="54" width="146" height="64" rx="8" fill="#111b2e" stroke="${stroke}" stroke-width="2"/>
        <text x="195" y="76" fill="${stroke}" font-size="9.5" text-anchor="middle" font-weight="700">GRAY ASYNC FIFO</text>
        <text x="195" y="92" fill="#22C5E5" font-size="8" text-anchor="middle">W_GRAY=${wG} (1-bit Δ)</text>
        <text x="195" y="107" fill="#00FF66" font-size="8" text-anchor="middle">R_GRAY=${rG}</text>
        <line x1="268" y1="86" x2="296" y2="86" stroke="${stroke}" stroke-width="2" class="${fits ? "vx-flow-wire" : "vx-warn-pulse"}"/>`;
    }

    diagramEl.innerHTML = `<svg viewBox="0 0 390 165" width="100%" style="max-width:390px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="14" y="20" width="96" height="122" rx="10" fill="rgba(56,189,248,0.06)" stroke="#38bdf8" stroke-dasharray="4 3"/>
      <text x="62" y="38" fill="#38bdf8" font-size="10" text-anchor="middle" font-weight="700">${activeSrcMHz} MHz</text>
      <rect x="28" y="64" width="66" height="44" rx="7" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="61" y="82" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">${sc.srcLabel}</text>
      <text x="61" y="99" fill="#38bdf8" font-size="9" text-anchor="middle">val=${simSrcVal}</text>

      ${innerBlocks}

      <rect x="280" y="20" width="96" height="122" rx="10" fill="rgba(74,222,128,0.06)" stroke="#4ade80" stroke-dasharray="4 3"/>
      <text x="328" y="38" fill="#4ade80" font-size="10" text-anchor="middle" font-weight="700">${activeDstMHz} MHz</text>
      <rect x="296" y="64" width="66" height="44" rx="7" fill="#111b2e" stroke="${stroke}" stroke-width="1.6" class="${!fits && placedSync === "none" ? "vx-warn-pulse" : ""}"/>
      <text x="329" y="82" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">DST FF</text>
      <text x="329" y="99" fill="#4ade80" font-size="9" text-anchor="middle">out=${simDstVal}</text>
    </svg>`;

    if (simStateEl) simStateEl.textContent = `SRC=${simSrcVal} | S1=${simStage1} | S2=${simStage2} -> DST=${simDstVal}`;
    renderCdcWaveform(activeSrcMHz, activeDstMHz);
    scenarioBtns.forEach((b) => b.classList.toggle("active", b.dataset.cdc === currentScenario));
    syncBtns.forEach((b) => b.classList.toggle("active", b.dataset.placeSync === placedSync));
    updateMarksUi();
  }

  function placeSync(syncKey) {
    placedSync = syncKey || "none";
    simStage1 = 0;
    simStage2 = 0;
    simDstVal = 0;
    const sc = SCENARIOS[currentScenario];
    const fits = sc.validSyncs.includes(placedSync);
    if (fits) {
      passedScenarios.add(currentScenario);
    }
    renderAll();
    if (fits) {
      showPassPopup(sc, placedSync);
    }
  }

  function loadScenario(key, initialSync = "none") {
    currentScenario = SCENARIOS[key] ? key : "ctrl_problem";
    const sc = SCENARIOS[currentScenario];
    if (srcFreqInput) srcFreqInput.value = String(sc.srcMHz);
    if (dstFreqInput) dstFreqInput.value = String(sc.dstMHz);
    placedSync = initialSync;
    simSrcVal = 1;
    simStage1 = 0;
    simStage2 = 0;
    simDstVal = 0;
    simHsPhase = 0;
    simBinPtr = 0;
    simStepCount = 0;
    waveHistory = [];
    recordCdcWaveSample(sc.srcMHz, sc.dstMHz);
    if (sc.validSyncs.includes(placedSync)) {
      passedScenarios.add(currentScenario);
    }
    hidePassPopup();
    renderAll();
  }

  function stepDstClock() {
    simStepCount++;
    simHsPhase = (simHsPhase + 1) % 4;
    simBinPtr = (simBinPtr + 1) % 8;
    if (placedSync === "none") {
      simDstVal = simSrcVal;
    } else if (placedSync === "reset_sync" && simSrcVal === 0) {
      simStage1 = 0;
      simStage2 = 0;
      simDstVal = 0;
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
    const activeSrcMHz = Math.max(10, Math.min(500, parseFloat(srcFreqInput ? srcFreqInput.value : 100) || 100));
    const activeDstMHz = Math.max(10, Math.min(500, parseFloat(dstFreqInput ? dstFreqInput.value : 150) || 150));
    recordCdcWaveSample(activeSrcMHz, activeDstMHz);
    renderAll();
  }

  function stopCdcAnim() {
    clearInterval(animTimer);
    animTimer = null;
    if (playAnimBtn) playAnimBtn.disabled = false;
    if (pauseAnimBtn) pauseAnimBtn.disabled = true;
  }
  function startCdcAnim() {
    stopCdcAnim();
    if (playAnimBtn) playAnimBtn.disabled = true;
    if (pauseAnimBtn) pauseAnimBtn.disabled = false;
    const ms = Math.max(250, parseInt(speedAnimSel ? speedAnimSel.value : "900", 10) || 900);
    animTimer = setInterval(stepDstClock, ms);
  }
  if (playAnimBtn) playAnimBtn.addEventListener("click", startCdcAnim);
  if (speedAnimSel) {
    speedAnimSel.addEventListener("change", () => {
      if (animTimer) startCdcAnim();
    });
  }
  if (pauseAnimBtn) pauseAnimBtn.addEventListener("click", stopCdcAnim);
  if (srcFreqInput) srcFreqInput.addEventListener("input", () => {
    const activeSrcMHz = Math.max(10, Math.min(500, parseFloat(srcFreqInput.value) || 100));
    const activeDstMHz = Math.max(10, Math.min(500, parseFloat(dstFreqInput ? dstFreqInput.value : 150) || 150));
    recordCdcWaveSample(activeSrcMHz, activeDstMHz);
    renderAll();
  });
  if (dstFreqInput) dstFreqInput.addEventListener("input", () => {
    const activeSrcMHz = Math.max(10, Math.min(500, parseFloat(srcFreqInput ? srcFreqInput.value : 100) || 100));
    const activeDstMHz = Math.max(10, Math.min(500, parseFloat(dstFreqInput.value) || 150));
    recordCdcWaveSample(activeSrcMHz, activeDstMHz);
    renderAll();
  });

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
      const activeSrcMHz = Math.max(10, Math.min(500, parseFloat(srcFreqInput ? srcFreqInput.value : 100) || 100));
      const activeDstMHz = Math.max(10, Math.min(500, parseFloat(dstFreqInput ? dstFreqInput.value : 150) || 150));
      recordCdcWaveSample(activeSrcMHz, activeDstMHz);
      renderAll();
    });
  }
  if (stepDstBtn) stepDstBtn.addEventListener("click", stepDstClock);
  if (clearSyncBtn) clearSyncBtn.addEventListener("click", () => placeSync("none"));
  if (resetBtn) resetBtn.addEventListener("click", () => loadScenario(currentScenario, "none"));

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", hidePassPopup);
  if (modalOkBtn) modalOkBtn.addEventListener("click", hidePassPopup);
  if (modalNextBtn) {
    modalNextBtn.addEventListener("click", () => {
      const idx = SCENARIO_ORDER.indexOf(currentScenario);
      const nextKey = SCENARIO_ORDER[(idx + 1) % SCENARIO_ORDER.length];
      loadScenario(nextKey, "none");
    });
  }
  if (modalEl) {
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) hidePassPopup();
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && !modalEl.hidden) hidePassPopup();
  });

  jumpLinks.forEach((a) => {
    a.addEventListener("click", () => {
      const mapped = JUMP_ALIAS[a.dataset.cdcJump];
      if (mapped) loadScenario(mapped.scenario, mapped.sync);
    });
  });

  loadScenario("ctrl_problem", "none");

  // --- Section 4: Parametric Clock-Ratio CDC Pulse Waveform Simulator ---
  const pSrcF = document.getElementById("cdc-p-srcf");
  const pDstF = document.getElementById("cdc-p-dstf");
  const pPw = document.getElementById("cdc-p-pw");
  const pType = document.getElementById("cdc-p-type");
  const pStatus = document.getElementById("cdc-p-status");
  const pWave = document.getElementById("cdc-p-wave");
  const pRatio = document.getElementById("cdc-p-ratio");

  function renderParamCdc() {
    if (!pWave) return;
    const fS = Math.max(10, Math.min(500, parseFloat(pSrcF.value) || 200));
    const fD = Math.max(10, Math.min(500, parseFloat(pDstF.value) || 50));
    const pwCycles = parseInt(pPw.value, 10) || 1;
    const mode = pType.value;

    const tS = 1000 / fS; // ns
    const tD = 1000 / fD; // ns
    const pulseNs = pwCycles * tS;
    const ratio = (fS / fD).toFixed(2);
    pRatio.textContent = `Ratio ${ratio}x (${tS.toFixed(1)}ns vs ${tD.toFixed(1)}ns)`;

    const pulseStart = tS * 1.5;
    const pulseEnd = pulseStart + pulseNs;
    const spanNs = Math.max(tD * 5.2, pulseEnd + tD * 2.5);
    let srcEdges = [];
    for (let t = 0; t <= spanNs; t += tS) srcEdges.push(t);
    let dstEdges = [];
    let capturedEdges = 0;
    for (let t = tD * 0.4; t <= spanNs; t += tD) {
      dstEdges.push(t);
      if (t >= pulseStart && t <= pulseEnd) capturedEdges++;
    }

    const can2FFMiss = mode !== "toggle" && pulseNs < 1.5 * tD;
    if (mode === "none") {
      pStatus.className = "sim-status err";
      pStatus.textContent = `METASTABILITY HAZARD: Direct capture without a synchronizer risks setup/hold violation on dst_ff!`;
    } else if (can2FFMiss) {
      pStatus.className = "sim-status err";
      pStatus.textContent = `MISSED PULSE ALERT: Pulse width (${pulseNs.toFixed(1)} ns) < Dst Period (${tD.toFixed(1)} ns) -> Plain 2-FF ${capturedEdges ? "barely grazes edge" : "COMPLETELY MISSES pulse"}! Switch to Toggle + 2-FF + XOR Sync.`;
    } else if (mode === "toggle") {
      pStatus.className = "sim-status ok";
      pStatus.textContent = `CAPTURED CLEANLY: Toggle FF captures ${pulseNs.toFixed(1)} ns pulse cleanly if consecutive src pulses are spaced >= ~1.5–2x dst_clk (${(1.5*tD).toFixed(1)}–${(2*tD).toFixed(1)} ns)!`;
    } else {
      pStatus.className = "sim-status ok";
      pStatus.textContent = `2-FF SAFE CAPTURE: Pulse width (${pulseNs.toFixed(1)} ns) exceeds Dst Period (${tD.toFixed(1)} ns), hitting ${capturedEdges} dst edge(s) cleanly.`;
    }

    if (window.SilogenixWave) {
      const sampleSet = new Set([0, Math.round(spanNs)]);
      srcEdges.slice(0, 24).forEach((t) => { sampleSet.add(+t.toFixed(1)); sampleSet.add(+(t + tS * 0.5).toFixed(1)); });
      dstEdges.slice(0, 16).forEach((t) => { sampleSet.add(+t.toFixed(1)); sampleSet.add(+(t + tD * 0.5).toFixed(1)); });
      sampleSet.add(+pulseStart.toFixed(1));
      sampleSet.add(+pulseEnd.toFixed(1));
      const xCap = dstEdges.find((t) => t >= pulseStart) || dstEdges[1] || pulseStart + tD;
      const outStart = +(xCap + (mode === "none" ? 0 : tD)).toFixed(1);
      const outEnd = +(xCap + (mode === "none" ? tD * 0.6 : tD * 2)).toFixed(1);
      if (outStart < spanNs) sampleSet.add(outStart);
      if (outEnd < spanNs) sampleSet.add(outEnd);

      const times = Array.from(sampleSet).filter((t) => t >= 0 && t <= spanNs).sort((a, b) => a - b);
      const timeline = times.map((t) => {
        const clkSrc = ((t % tS) < tS * 0.5) ? 1 : 0;
        const shiftedDst = Math.max(0, t - tD * 0.4);
        const clkDst = ((shiftedDst % tD) < tD * 0.5) ? 1 : 0;
        const srcSig = mode === "toggle" ? (t >= pulseStart ? 1 : 0) : (t >= pulseStart && t < pulseEnd ? 1 : 0);
        let dstOut = 0;
        if (mode === "none" && t >= pulseStart && t < outEnd) dstOut = "X";
        else if (!(can2FFMiss && capturedEdges === 0) && t >= outStart && t < outEnd) dstOut = 1;
        return { time: t, values: { clk_src: clkSrc, clk_dst: clkDst, [mode === "toggle" ? "tog_lvl" : "src_pls"]: srcSig, dst_out: dstOut } };
      });
      window.SilogenixWave.render(pWave, {
        endTime: +spanNs.toFixed(1),
        signals: [
          { name: "clk_src", width: 1 },
          { name: "clk_dst", width: 1 },
          { name: mode === "toggle" ? "tog_lvl" : "src_pls", width: 1 },
          { name: "dst_out", width: 1 }
        ],
        timeline
      }, { illustrative: true });
    }
  }

  [pSrcF, pDstF].forEach((el) => el && el.addEventListener("input", renderParamCdc));
  [pPw, pType].forEach((el) => el && el.addEventListener("change", renderParamCdc));
  function initCdcLab() {
    try {
      renderParamCdc();
    } catch (err) {
      if (pStatus) {
        pStatus.className = "sim-status err";
        pStatus.innerHTML = `CDC Lab Initialization Error: ${err.message} <button type="button" id="cdc-retry-btn" class="btn btn-sm btn-ghost" style="margin-left:0.5rem;">Retry</button>`;
        const rb = document.getElementById("cdc-retry-btn");
        if (rb) rb.addEventListener("click", initCdcLab);
      }
    }
  }
  initCdcLab();
})();
