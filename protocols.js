/* Silogenix V2.1 — AMBA Protocol Studio: Interactive AXI4, AHB, APB Models & Bridge Debugger */
(function () {
  // --- 1. Interactive AMBA Protocol Models (AXI4 / AHB / APB) ---
  const protoTabs = document.querySelectorAll("[data-proto-tab]");
  const ctrlGroups = {
    axi: document.getElementById("ctrl-group-axi"),
    ahb: document.getElementById("ctrl-group-ahb"),
    apb: document.getElementById("ctrl-group-apb")
  };
  const waveTitle = document.getElementById("proto-wave-title");
  const auditTag = document.getElementById("proto-audit-tag");
  const auditTitle = document.getElementById("proto-audit-title");
  const rulesBox = document.getElementById("proto-rules-box");

  const axiDir = document.getElementById("axi-dir");
  const axiLen = document.getElementById("axi-len");
  const axiBurst = document.getElementById("axi-burst");
  const axiStall = document.getElementById("axi-stall");
  const axiAddr = document.getElementById("axi-addr");
  const axiOoo = document.getElementById("axi-ooo");

  const ahbMode = document.getElementById("ahb-mode");
  const ahbBurst = document.getElementById("ahb-burst");
  const ahbWait = document.getElementById("ahb-wait");
  const ahbResp = document.getElementById("ahb-resp");
  const ahbAddr = document.getElementById("ahb-addr");

  const apbDir = document.getElementById("apb-dir");
  const apbTxns = document.getElementById("apb-txns");
  const apbWait = document.getElementById("apb-wait");
  const apbStrb = document.getElementById("apb-strb");
  const apbSlverr = document.getElementById("apb-slverr");

  const axiStatus = document.getElementById("axi-status");
  const axiWave = document.getElementById("axi-wave");
  const axiAudit = document.getElementById("axi-audit");
  const axiLatChip = document.getElementById("axi-latency-chip");

  let activeProto = "axi";

  function renderAxi() {
    if (!axiWave) return;
    if (waveTitle) waveTitle.textContent = "AXI4 5-Channel Timing Diagram";
    if (auditTag) auditTag.textContent = "AXI4 Verification & Throughput";
    if (auditTitle) auditTitle.textContent = "Channel Audit, Burst Math & Protocol Rules";
    if (rulesBox) {
      rulesBox.textContent =
`VALID/READY Handshake Rule:
1) Source asserts VALID independently (NEVER wait for READY before asserting VALID -> avoids deadlock).
2) Once VALID=1, payload MUST remain stable until READY=1 on posedge ACLK.
3) Crossing a 4KB (0x1000) page boundary in a single burst violates AXI4 spec!`;
    }

    const mode = axiDir.value;
    const isLite = mode === "LITE";
    const isAxis = mode === "AXIS";
    const isWr = mode === "WRITE" || isLite;
    const beats = isLite ? 1 : (parseInt(axiLen.value, 10) || 4);
    const burst = isLite ? "SINGLE" : axiBurst.value;
    const stalls = parseInt(axiStall.value, 10) || 0;
    const ooo = axiOoo.checked;

    const cleanHex = axiAddr.value.replace(/[^0-9a-fA-F]/g, "") || "1000";
    const addrNum = parseInt(cleanHex, 16) >>> 0;
    const bytesPerBeat = 4;
    const span = beats * bytesPerBeat;
    const pageOffset = addrNum & 0xFFF;
    const crosses4K = !isAxis && !isLite && burst === "INCR" && (pageOffset + span > 0x1000);

    const totalCycles = isAxis ? (1 + beats * (1 + stalls) + 1) : (isWr ? (2 + beats * (1 + stalls) + 2) : (2 + beats * (1 + stalls) + 1));
    axiLatChip.textContent = `Latency: ${totalCycles} cycles • ${isAxis ? "AXI-Stream" : (isLite ? "AXI4-Lite" : `AXI4 ${isWr ? "WR" : "RD"}`)}`;

    if (crosses4K) {
      axiStatus.className = "sim-status err";
      axiStatus.textContent = `PROTOCOL VIOLATION (4KB BOUNDARY): Base 0x${addrNum.toString(16).toUpperCase()} + ${span}B crosses 0x1000 page! Split burst into two AxVALID transfers.`;
    } else if (isAxis) {
      axiStatus.className = "sim-status ok";
      axiStatus.textContent = `AXI-Stream Packet: ${beats} beat(s) streamed cleanly without address phase; TLAST asserts on beat D${beats - 1}.`;
    } else if (isLite) {
      axiStatus.className = "sim-status ok";
      axiStatus.textContent = `AXI4-Lite Single Register Transfer: Strict AWLEN=0 (1 beat), non-burst CSR access with ${stalls} wait cycle(s).`;
    } else if (stalls > 0) {
      axiStatus.className = "sim-status ok";
      axiStatus.textContent = `PASS with Backpressure: ${stalls} stall cycle(s) injected per beat; VALID held stable until READY=1.`;
    } else {
      axiStatus.className = "sim-status ok";
      axiStatus.textContent = `Zero-Wait Optimal Burst: ${beats} beat(s) (${burst}) transferring ${span} bytes cleanly.`;
    }

    const cols = Math.min(18, Math.max(10, totalCycles));
    const dx = 32;
    const x0 = 92;
    let clkPath = `M ${x0} 26`;
    for (let c = 0; c < cols; c++) {
      clkPath += ` V 12 H ${x0 + c * dx + dx / 2} V 26 H ${x0 + (c + 1) * dx}`;
    }

    const chA = isAxis ? "AXIS_PKT" : (isWr ? "AWVALID/RDY" : "ARVALID/RDY");
    const chD = isAxis ? "TVALID/TLAST" : (isWr ? "WVALID/WLAST" : "RVALID/RLAST");
    const chR = isAxis ? "TREADY" : (isWr ? "BVALID (BRESP)" : "RID / OOO");

    const beatBoxes = [];
    let curCol = 2;
    for (let b = 0; b < beats; b++) {
      const x = x0 + curCol * dx;
      const w = dx * (1 + stalls) - 3;
      const isLast = b === beats - 1;
      beatBoxes.push(`<rect x="${x}" y="68" width="${w}" height="20" rx="4" fill="${isLast ? "var(--wave-bus-fill)" : "var(--wave-accent-fill)"}" stroke="${isLast ? "var(--wave-hi)" : "var(--wave-accent)"}"/>`);
      beatBoxes.push(`<text x="${x + w / 2}" y="81" fill="var(--wave-text)" font-size="8" text-anchor="middle">${isLast ? `D${b}+LAST` : `D${b}`}</text>`);
      curCol += 1 + stalls;
    }

    const respX = x0 + curCol * dx;
    axiWave.innerHTML = `
      <div class="gtkw-panel">
        <div class="gtkw-toolbar">
          <span class="gtkw-badge concept"><span class="dot amber" style="width:7px;height:7px;"></span>ILLUSTRATIVE AXI4 TIMELINE</span>
          <span style="font-family:var(--mono);font-size:0.72rem;color:var(--wave-muted);">5-Channel Handshake &bull; 4KB Guard</span>
        </div>
        <div class="gtkw-scroll">
          <svg class="gtkw-svg" viewBox="0 0 ${x0 + cols * dx + 20} 138" width="100%" style="display:block;font-family:var(--mono);background:var(--wave-bg);">
            <text x="8" y="23" fill="var(--wave-hi)" font-size="8.5" font-weight="700">ACLK</text>
            <path d="${clkPath}" fill="none" stroke="var(--wave-hi)" stroke-width="1.6"/>
            <text x="8" y="52" fill="var(--wave-accent)" font-size="8.5" font-weight="700">${chA}</text>
            <rect x="${x0}" y="38" width="${dx * 2 - 4}" height="20" rx="3" fill="var(--wave-accent-fill)" stroke="var(--wave-accent)"/>
            <text x="${x0 + dx - 2}" y="51" fill="var(--wave-text)" font-size="8" text-anchor="middle">${isAxis ? "TVALID=1 STREAM" : burst + " LEN=" + (beats - 1)}</text>
            <text x="8" y="81" fill="var(--wave-hi)" font-size="8.5" font-weight="700">${chD}</text>
            ${beatBoxes.join("")}
            <text x="8" y="114" fill="${crosses4K ? "var(--wave-x)" : "var(--wave-hi)"}" font-size="8.5" font-weight="700">${chR}</text>
            <rect x="${isAxis ? x0 : (isWr ? respX : x0 + dx * 2)}" y="100" width="${dx * 2}" height="20" rx="3" fill="${crosses4K ? "var(--wave-warn-fill)" : "var(--wave-bus-fill)"}" stroke="${crosses4K ? "var(--wave-x)" : "var(--wave-hi)"}"/>
            <text x="${(isAxis ? x0 : (isWr ? respX : x0 + dx * 2)) + dx}" y="113" fill="var(--wave-text)" font-size="8" text-anchor="middle">${isAxis ? "TREADY=1" : (crosses4K ? "4KB ERR!" : (isWr ? "BVALID OKAY" : (ooo ? "ID=0x3 OOO" : "ID=0x0 SEQ")))}</text>
          </svg>
        </div>
      </div>`;

    const eff = Math.round((beats / totalCycles) * 100);
    axiAudit.innerHTML = `
      <ul style="margin:0 0 0 1.1rem;color:var(--muted);">
        <li><strong>Transfer Span:</strong> <code>0x${addrNum.toString(16).toUpperCase()}</code> &rarr; <code>+${span}B</code> (${beats} beats, page offset <code>0x${pageOffset.toString(16).toUpperCase()}</code>)</li>
        <li><strong>Bus Utilization:</strong> <code>${beats} / ${totalCycles}</code> cycles (${eff}% effective data throughput with ${stalls} stall cycle/beat)</li>
        <li><strong>Ordering Model:</strong> ${ooo ? "Multiple outstanding IDs allow faster slave responses to overtake slower transactions (Out-of-Order)." : "Single ID strictly enforces in-order completion across slave responses."}</li>
        <li><strong>4KB Check:</strong> ${crosses4K ? "<span style='color:var(--red)'>VIOLATED — split across 0x1000 boundary!</span>" : "<span style='color:var(--green)'>CLEAN — stays within single 4KB slave region.</span>"}</li>
      </ul>`;
  }

  function renderAhb() {
    if (!axiWave || !ahbMode) return;
    const mode = ahbMode.value;
    const burst = ahbBurst.value;
    const waits = parseInt(ahbWait.value, 10) || 0;
    const resp = ahbResp.value;
    const isFull = mode === "AHB_FULL";
    const isWr = mode !== "AHB_LITE_RD";
    const beats = burst === "SINGLE" ? 1 : 4;

    const cleanHex = (ahbAddr.value || "200003FC").replace(/[^0-9a-fA-F]/g, "") || "200003FC";
    const baseAddr = parseInt(cleanHex, 16) >>> 0;
    const offset1K = baseAddr & 0x3FF;
    const span = beats * 4;
    const crosses1K = burst === "INCR4" && (offset1K + span > 0x400);
    const illegalSplitOnLite = !isFull && (resp === "RETRY" || resp === "SPLIT");

    if (waveTitle) waveTitle.textContent = "AHB Pipelined Address / Data GTKWave Model";
    if (auditTag) auditTag.textContent = isFull ? "Full AHB Multi-Master Arbitration" : "AHB-Lite Pipelined Slave";
    if (auditTitle) auditTitle.textContent = "Address/Data Overlapping, HREADY Stalls & 1KB Check";
    if (rulesBox) {
      rulesBox.textContent =
`AHB Pipelining & Boundary Rules:
1) Address Phase N overlaps Data Phase N-1 on every HCLK posedge.
2) While HREADY=0 (slave wait), Master MUST hold HADDR, HTRANS & HWRITE steady.
3) AHB bursts MUST NOT cross 1KB (0x400) address boundaries!
4) ERROR / SPLIT / RETRY HRESP always takes 2 cycles (HREADY=0 cyc1 -> HREADY=1 cyc2).`;
    }

    const timeline = [];
    let t = 0;
    const pushCycle = (vals) => {
      timeline.push({ time: t, values: { ...vals, hclk: 1 } });
      timeline.push({ time: t + 5, values: { ...vals, hclk: 0 } });
      t += 10;
    };

    pushCycle({ hsel: 1, hready: 1, htrans: "NSEQ", haddr: `0x${(baseAddr & 0xFF).toString(16).toUpperCase().padStart(2, "0")}`, data_phase: "IDLE", hresp: "OKAY", hgrant: isFull ? 1 : 1 });

    for (let b = 0; b < beats; b++) {
      const rawNext = burst === "WRAP4" ? ((baseAddr & ~0xF) | ((baseAddr + (b + 1) * 4) & 0xF)) : (baseAddr + (b + 1) * 4);
      const aNext = b + 1 < beats ? `0x${(rawNext & 0xFF).toString(16).toUpperCase().padStart(2, "0")}` : "IDLE";
      const tNext = b + 1 < beats ? "SEQ" : "IDLE";
      const dLabel = isWr ? `W${b}` : `R${b}`;

      for (let w = 0; w < waits; w++) {
        pushCycle({ hsel: 1, hready: 0, htrans: tNext, haddr: aNext, data_phase: `${dLabel}(WAIT)`, hresp: "OKAY", hgrant: isFull ? 1 : 1 });
      }
      if (resp !== "OKAY" && b === 0) {
        pushCycle({ hsel: 1, hready: 0, htrans: tNext, haddr: aNext, data_phase: "FAULT_C1", hresp: resp, hgrant: isFull ? 1 : 1 });
        pushCycle({ hsel: isFull && resp === "SPLIT" ? 0 : 1, hready: 1, htrans: "IDLE", haddr: "CANCEL", data_phase: `${resp}_C2`, hresp: resp, hgrant: resp === "SPLIT" ? 0 : 1 });
        break;
      } else {
        pushCycle({ hsel: b + 1 < beats ? 1 : 0, hready: 1, htrans: tNext, haddr: aNext, data_phase: dLabel, hresp: "OKAY", hgrant: 1 });
      }
    }

    const totalCycles = Math.round(t / 10);
    axiLatChip.textContent = `Cycles: ${totalCycles} • ${isFull ? "Full AHB" : "AHB-Lite"} ${burst}`;

    if (illegalSplitOnLite) {
      axiStatus.className = "sim-status err";
      axiStatus.textContent = `AHB-LITE SPEC VIOLATION: ${resp} HRESP is forbidden on AHB-Lite (only OKAY/ERROR exist). Switch mode to "Full AHB" to support SPLIT/RETRY!`;
    } else if (crosses1K) {
      axiStatus.className = "sim-status err";
      axiStatus.textContent = `PROTOCOL VIOLATION (1KB BOUNDARY): 0x${baseAddr.toString(16).toUpperCase()} + ${span}B crosses 0x400 boundary! Restart with HTRANS=NONSEQ.`;
    } else if (resp !== "OKAY") {
      axiStatus.className = "sim-status warn";
      axiStatus.textContent = `2-CYCLE ${resp} ENVELOPE: Cycle 1 drives HREADY=0 + ${resp}; Master drives HTRANS=IDLE while Cycle 2 completes with HREADY=1.`;
    } else {
      axiStatus.className = "sim-status ok";
      axiStatus.textContent = `PASS (${isFull ? "Full AHB" : "AHB-Lite"}): ${beats}-beat ${burst} pipelined across ${totalCycles} HCLK cycles with ${waits} wait state(s)/beat.`;
    }

    if (window.SilogenixWave) {
      window.SilogenixWave.render(axiWave, {
        endTime: t,
        signals: [
          { name: "hclk", width: 1 },
          { name: "hsel", width: 1 },
          ...(isFull ? [{ name: "hgrant", width: 1 }] : []),
          { name: "hready", width: 1 },
          { name: "htrans", width: 2 },
          { name: "haddr", width: 8 },
          { name: isWr ? "hwdata" : "hrdata", width: 8 },
          { name: "hresp", width: 2 }
        ].map((s) => s),
        timeline: timeline.map((pt) => ({
          time: pt.time,
          values: {
            hclk: pt.values.hclk,
            hsel: pt.values.hsel,
            hgrant: pt.values.hgrant,
            hready: pt.values.hready,
            htrans: pt.values.htrans,
            haddr: pt.values.haddr,
            [isWr ? "hwdata" : "hrdata"]: pt.values.data_phase,
            hresp: pt.values.hresp
          }
        }))
      }, { illustrative: true, zoom: 1 });
    }

    axiAudit.innerHTML = `
      <ul style="margin:0 0 0 1.1rem;color:var(--muted);">
        <li><strong>Pipeline Span:</strong> 1 Address cycle + ${beats} Data cycle(s) (${totalCycles} total HCLK edges).</li>
        <li><strong>Address vs Data Alignment:</strong> Address Phase N+1 overlaps cleanly with Data Phase N; stalling <code>HREADY=0</code> stretches both simultaneously.</li>
        <li><strong>1KB Boundary Check:</strong> Offset <code>0x${offset1K.toString(16).toUpperCase()}</code> + <code>${span}B</code> &rarr; ${crosses1K ? "<span style='color:var(--red)'>CROSSES 1KB (VIOLATION)!</span>" : "<span style='color:var(--green)'>WITHIN 1KB BANK (CLEAN)</span>"}</li>
        <li><strong>Full AHB vs Lite:</strong> ${illegalSplitOnLite ? "<span style='color:var(--red)'>Invalid SPLIT/RETRY selected for AHB-Lite!</span>" : (isFull ? "Central Arbiter grants <code>HGRANT</code> &amp; masks splits via <code>HSPLITx</code>." : "Single-master AHB-Lite removes arbiter and SPLIT/RETRY logic.")}</li>
      </ul>`;
  }

  function renderApb() {
    if (!axiWave || !apbDir) return;
    const isWr = apbDir.value === "WRITE";
    const txns = parseInt(apbTxns.value, 10) || 1;
    const waits = parseInt(apbWait.value, 10) || 0;
    const strb = apbStrb.value;
    const injectErr = apbSlverr && apbSlverr.checked;

    if (waveTitle) waveTitle.textContent = "APB3 / APB4 Phase FSM GTKWave Model";
    if (auditTag) auditTag.textContent = "APB3 / APB4 Low-Power Peripheral Bus";
    if (auditTitle) auditTitle.textContent = "IDLE -> SETUP -> ACCESS State Timing & PREADY Stalls";
    if (rulesBox) {
      rulesBox.textContent =
`APB Protocol State Rules:
1) IDLE:   PSEL=0, PENABLE=0 (bus parked cleanly with zero toggling).
2) SETUP:  PSEL=1, PENABLE=0 for strictly 1 PCLK cycle (slave decodes PADDR & PWRITE).
3) ACCESS: PSEL=1, PENABLE=1; PADDR/PWRITE/PWDATA remain stable until PREADY=1!
4) APB4 adds PSTRB[3:0] (must be 4'b0000 on Read transfers!) & PPROT[2:0].`;
    }

    const timeline = [];
    let t = 0;
    const pushCycle = (vals) => {
      timeline.push({ time: t, values: { ...vals, pclk: 1 } });
      timeline.push({ time: t + 5, values: { ...vals, pclk: 0 } });
      t += 10;
    };

    pushCycle({ psel: 0, penable: 0, pwrite: 0, pready: 1, pslverr: 0, paddr: "IDLE", data: "IDLE" });
    for (let k = 0; k < txns; k++) {
      const addrHex = k === 0 ? "0x10" : "0x14";
      const dLabel = isWr ? (k === 0 ? "W_A5" : "W_3C") : (k === 0 ? "R_D0" : "R_D1");
      pushCycle({ psel: 1, penable: 0, pwrite: isWr ? 1 : 0, pready: 0, pslverr: 0, paddr: addrHex, data: isWr ? dLabel : "SETUP" });
      for (let w = 0; w < waits; w++) {
        pushCycle({ psel: 1, penable: 1, pwrite: isWr ? 1 : 0, pready: 0, pslverr: 0, paddr: addrHex, data: "WAIT" });
      }
      pushCycle({ psel: 1, penable: 1, pwrite: isWr ? 1 : 0, pready: 1, pslverr: injectErr ? 1 : 0, paddr: addrHex, data: injectErr ? "SLVERR" : dLabel });
    }
    pushCycle({ psel: 0, penable: 0, pwrite: 0, pready: 1, pslverr: 0, paddr: "IDLE", data: "DONE" });

    const cyclesPerTxn = 2 + waits;
    const totalCycles = Math.round(t / 10);
    axiLatChip.textContent = `${cyclesPerTxn} cyc/txn (${totalCycles} total PCLK)`;

    if (injectErr) {
      axiStatus.className = "sim-status warn";
      axiStatus.textContent = `PSLVERR=1 ASSERTED ON FINAL ACCESS CYCLE: Slave rejected ${isWr ? "write" : "read"} at PADDR=0x10 when PENABLE=1 & PREADY=1!`;
    } else {
      axiStatus.className = "sim-status ok";
      axiStatus.textContent = `PASS (APB4 Clean): ${txns} ${isWr ? `Write (PSTRB=${strb})` : "Read"} transfer(s) executed cleanly via SETUP (1 clk) -> ACCESS (${1 + waits} clk).`;
    }

    if (window.SilogenixWave) {
      window.SilogenixWave.render(axiWave, {
        endTime: t,
        signals: [
          { name: "pclk", width: 1 },
          { name: "psel", width: 1 },
          { name: "penable", width: 1 },
          { name: "pwrite", width: 1 },
          { name: "pready", width: 1 },
          { name: "pslverr", width: 1 },
          { name: "paddr", width: 8 },
          { name: isWr ? "pwdata" : "prdata", width: 8 }
        ],
        timeline: timeline.map((pt) => ({
          time: pt.time,
          values: {
            pclk: pt.values.pclk,
            psel: pt.values.psel,
            penable: pt.values.penable,
            pwrite: pt.values.pwrite,
            pready: pt.values.pready,
            pslverr: pt.values.pslverr,
            paddr: pt.values.paddr,
            [isWr ? "pwdata" : "prdata"]: pt.values.data
          }
        }))
      }, { illustrative: true, zoom: 1 });
    }

    axiAudit.innerHTML = `
      <ul style="margin:0 0 0 1.1rem;color:var(--muted);">
        <li><strong>Non-Pipelined Timing:</strong> Minimum <code>2 PCLK</code> cycles per transfer (1 SETUP + 1 ACCESS). Adding ${waits} wait cycle(s) extends ACCESS to ${1 + waits} cycle(s).</li>
        <li><strong>Bridge Handshake:</strong> During APB execution, an AHB2APB bridge pulls <code>HREADY=0</code> while AXI2APB holds <code>BVALID/RVALID</code> low.</li>
        <li><strong>APB4 Byte Strobe:</strong> ${isWr ? `<code>PSTRB = ${strb}</code> writes selected byte lanes cleanly.` : "<code>PSTRB</code> MUST remain <code>4'b0000</code> during APB Read transfers!"}</li>
        <li><strong>Live Testbench Link:</strong> Modify &amp; run a real Verilog APB4 Slave testbench in <a href="basic-ips.html" style="color:var(--accent);">Basic IPs &rarr; AMBA APB Slave</a>.</li>
      </ul>`;
  }

  function renderActiveProto() {
    if (activeProto === "ahb") renderAhb();
    else if (activeProto === "apb") renderApb();
    else renderAxi();
  }

  protoTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeProto = btn.dataset.protoTab || "axi";
      protoTabs.forEach((b) => b.classList.toggle("active", b === btn));
      Object.keys(ctrlGroups).forEach((k) => {
        if (ctrlGroups[k]) ctrlGroups[k].classList.toggle("hidden", k !== activeProto);
      });
      renderActiveProto();
    });
  });

  [axiDir, axiLen, axiBurst, axiStall, axiOoo].forEach((el) => el && el.addEventListener("change", renderActiveProto));
  if (axiAddr) axiAddr.addEventListener("input", renderActiveProto);

  [ahbMode, ahbBurst, ahbWait, ahbResp].forEach((el) => el && el.addEventListener("change", renderActiveProto));
  if (ahbAddr) ahbAddr.addEventListener("input", renderActiveProto);

  [apbDir, apbTxns, apbWait, apbStrb, apbSlverr].forEach((el) => el && el.addEventListener("change", renderActiveProto));

  renderActiveProto();

  // --- 2. Full AHB vs AHB-Lite, AXI4-Lite/Stream & Bridge Protocol Debugger ---
  const ambaMode = document.getElementById("amba-mode");
  const ambaFaultBtn = document.getElementById("amba-inject-fault");
  const ambaFixBtn = document.getElementById("amba-fix-fault");
  const ambaViz = document.getElementById("amba-viz");
  const ambaStatus = document.getElementById("amba-status");
  const ambaDetail = document.getElementById("amba-detail");
  const cmpBtns = document.querySelectorAll("[data-cmp]");
  const cmpInfo = document.getElementById("amba-cmp-info");

  let ambaFaultActive = false;

  const AMBA_SCENARIOS = {
    ahb_full: {
      cleanTitle: "Full AHB Multi-Master Arbitration + SPLIT/RETRY Recovery",
      faultTitle: "Protocol Fault: Slave Ignored 2-Cycle HRESP Split Sequencing!",
      cleanMsg: "PASS (Full AHB Spec): On HRESP=RETRY/SPLIT, cycle 1 drives HREADY=0 + HRESP=SPLIT so Master cancels next transfer; cycle 2 drives HREADY=1. Arbiter masks Master until HSPLIT[m]=1.",
      faultMsg: "PROTOCOL VIOLATION: Driving 1-cycle HRESP=SPLIT with HREADY=1 prevents pipelined Master from inserting IDLE on the next beat -> corrupts pipeline alignment!",
      detail: "<strong>Full AHB Only:</strong> Includes central <code>Arbiter</code> (<code>HBUSREQx</code> / <code>HGRANTx</code> / <code>HLOCKx</code> / <code>HMASTER</code>), <code>HSPLITx</code> slave-driven split mask, and 2-bit <code>HRESP</code> (<code>OKAY=00, ERROR=01, RETRY=10, SPLIT=11</code>). Note: <code>AHB-Lite</code> omits Arbiter, <code>RETRY</code>, and <code>SPLIT</code>.",
      boxesClean: ["M0 REQ -> HGRANT", "Addr Ph (NONSEQ)", "HREADY=0 SPLIT Cyc1", "IDLE + HREADY=1", "Dummy M0 / HSPLIT"],
      boxesFault: ["M0 Addr Ph", "HREADY=1 SPLIT (BAD)", "Pipeline Corrupted!", "Missing IDLE", "Bus Hang"]
    },
    ahb_lite: {
      cleanTitle: "AHB-Lite Single-Master Pipelined Bus (ARM AMBA 3/5)",
      faultTitle: "Protocol Fault: Master Changed HADDR While HREADY=0!",
      cleanMsg: "PASS (AHB-Lite): Address Phase N+1 overlaps cleanly with Data Phase N. When slave holds HREADY=0, Master freezes HADDR, HTRANS, and HWRITE until HREADY=1.",
      faultMsg: "PROTOCOL VIOLATION: Master advanced HADDR/HTRANS during wait state (HREADY=0) -> previous slave samples wrong address on data acceptance edge!",
      detail: "<strong>AHB-Lite Simplification:</strong> Designed for single-master (or external interconnect) subsystems. No <code>HBUSREQ/HGRANT</code>, <code>HRESP</code> is 1-bit (<code>0=OKAY, 1=ERROR</code>), and <code>SPLIT/RETRY</code> are completely removed in favor of simple wait states (<code>HREADY=0</code>).",
      boxesClean: ["Addr N (NONSEQ)", "Addr N+1 | Data N", "Wait HREADY=0 Hold", "Wait End HREADY=1", "Data N+1 Clean"],
      boxesFault: ["Addr N", "HREADY=0 Wait", "HADDR Mutated (BAD)", "Slave Overwrites N", "Silent Data Loss"]
    },
    axi_lite_csr: {
      cleanTitle: "AXI4-Lite Control/Status Register Access",
      faultTitle: "Protocol Fault: Invalid Burst / Cross-Channel Dependency!",
      cleanMsg: "PASS (AXI4-Lite): Strict single-beat CSR access (implicit LEN=0, fixed bus width). WSTRB enables byte writes; unmapped CSR address returns BRESP/RRESP = DECERR/SLVERR.",
      faultMsg: "PROTOCOL VIOLATION: Master waited for WREADY before asserting WVALID on CSR write while Slave waited for WVALID before raising WREADY -> permanent bus deadlock!",
      detail: "<strong>AXI4-Lite Rules:</strong> No burst signals (<code>AWLEN/ARLEN</code> absent = 1 beat), no cache/ID reordering assumptions required for simple CSR blocks, and mandatory VALID independence rule.",
      boxesClean: ["AWVALID=1 (Indep)", "WVALID=1 + WSTRB", "AW&W Shake @ACLK", "CSR Write Reg[0x10]", "BVALID OKAY"],
      boxesFault: ["Slave waits WVALID", "Master waits WREADY", "Deadlock Cycle 1", "Watchdog Timeout", "Bus Hung"]
    },
    axi_stream_keep: {
      cleanTitle: "AXI-Stream (TVALID / TREADY / TKEEP / TSTRB / TLAST)",
      faultTitle: "Protocol Fault: Null Bytes Sent Without Deasserting TKEEP!",
      cleanMsg: "PASS (AXI-Stream): Packet framed purely via TVALID/TREADY + TLAST (no AxADDR). TKEEP[3:0]=4'b0111 cleanly marks trailing unaligned byte[3] as padding.",
      faultMsg: "PROTOCOL VIOLATION: Tail packet beat left TKEEP=4'b1111 on 3-byte packet -> DMA appends garbage zero byte to Ethernet/PCIe frame!",
      detail: "<strong>TKEEP vs TSTRB:</strong> When <code>TKEEP=1, TSTRB=1</code> = normal data byte; <code>TKEEP=1, TSTRB=0</code> = position placeholder byte (keep offset alignment); <code>TKEEP=0, TSTRB=0</code> = null/padding byte dropped at stream packet end.",
      boxesClean: ["Beat0 TKEEP=F", "Beat1 TKEEP=F", "Beat2 TKEEP=7 LAST", "TUSER[0] Clean", "Exact 11B Frame"],
      boxesFault: ["Beat0 TKEEP=F", "Beat1 TKEEP=F", "Beat2 TKEEP=F (BAD)", "Extra Junk Byte!", "CRC Fail"]
    },
    apb_bridge: {
      cleanTitle: "AHB-to-APB & AXI-to-APB Bridge Transaction Translation",
      faultTitle: "Protocol Fault: PENABLE Driven High in SETUP Phase!",
      cleanMsg: "PASS (APB4 Bridge): SETUP (PSEL=1, PENABLE=0) latches PADDR/PWRITE/PWDATA for 1 PCLK, then ACCESS (PENABLE=1) waits for PREADY=1. Upstream AHB stalls via HREADY=0.",
      faultMsg: "PROTOCOL VIOLATION: Asserting PENABLE=1 simultaneously with PSEL rising skips APB SETUP cycle -> slave decodes wrong PADDR!",
      detail: "<strong>Bridge Caveat:</strong> APB is non-pipelined and takes minimum 2 PCLK cycles per access. An <strong>AXI-to-APB Bridge</strong> must reject multi-beat bursts (&gt;1 beat) with <code>SLVERR</code> or internally split them while holding <code>BVALID/RVALID</code>.",
      boxesClean: ["Up: Req Latched", "APB SETUP (EN=0)", "APB ACCESS (EN=1)", "Slave PREADY=1", "Up: Ack Returned"],
      boxesFault: ["Up: Req Latched", "PSEL=1, PENABLE=1 (BAD)", "SETUP Skipped!", "Wrong CSR Hit", "Bus Corruption"]
    }
  };

  function renderAmbaDebugger() {
    if (!ambaViz || !ambaMode) return;
    const sc = AMBA_SCENARIOS[ambaMode.value] || AMBA_SCENARIOS.ahb_full;
    const boxes = ambaFaultActive ? sc.boxesFault : sc.boxesClean;
    const stroke = ambaFaultActive ? "#f87171" : "#38bdf8";
    const fill = ambaFaultActive ? "rgba(248,113,113,0.16)" : "rgba(56,189,248,0.12)";
    const textCol = ambaFaultActive ? "#fca5a5" : "#e2e8f0";

    const w = 102;
    const nodes = boxes.map((txt, idx) => {
      const x = 6 + idx * (w + 10);
      const arrow = idx < boxes.length - 1 ? `<path d="M ${x + w + 2} 36 H ${x + w + 9}" stroke="${stroke}" stroke-width="1.8" class="${ambaFaultActive ? "vx-flow-wire vx-warn-pulse" : "vx-flow-wire"}"/>` : "";
      return `
        <rect x="${x}" y="14" width="${w}" height="44" rx="5" fill="${fill}" stroke="${stroke}"/>
        <text x="${x + w / 2}" y="39" fill="${textCol}" font-size="7.3" text-anchor="middle" font-weight="600">${txt}</text>
        ${arrow}`;
    }).join("");

    ambaViz.innerHTML = `
      <div style="font-size:0.8rem;color:${ambaFaultActive ? "var(--red)" : "var(--green)"};font-weight:700;margin-bottom:0.35rem;">${ambaFaultActive ? sc.faultTitle : sc.cleanTitle}</div>
      <svg viewBox="0 0 ${6 + boxes.length * (w + 10)} 72" width="100%" style="font-family:ui-monospace,Menlo,monospace;">
        ${nodes}
      </svg>`;

    ambaStatus.className = ambaFaultActive ? "sim-status err" : "sim-status ok";
    ambaStatus.textContent = ambaFaultActive ? sc.faultMsg : sc.cleanMsg;
    if (ambaDetail) ambaDetail.innerHTML = sc.detail;
  }

  const CMP_MAP = {
    ahb_diff: "<strong>Full AHB vs AHB-Lite — Key Interview Distinction:</strong><ul><li><strong>Full AHB:</strong> Multi-master shared bus using a central <code>Arbiter</code>, <code>HBUSREQx</code>/<code>HGRANTx</code>, <code>HMASTER[3:0]</code>, 2-bit <code>HRESP</code> with <code>RETRY</code> &amp; <code>SPLIT</code> (+<code>HSPLITx</code> slave retry lines), and Dummy Master 0 when no master is granted.</li><li><strong>AHB-Lite:</strong> Single-master subset widely used inside subsystem islands (e.g., Cortex-M). Eliminates <code>Arbiter</code>, <code>HBUSREQ</code>, <code>HSPLIT</code>, <code>SPLIT</code>, and <code>RETRY</code>; uses only <code>OKAY</code>/<code>ERROR</code> plus <code>HREADY</code> stalls.</li></ul>",
    axi_family: "<strong>AXI4 vs AXI4-Lite vs AXI-Stream:</strong><ul><li><strong>Full AXI4:</strong> Memory-mapped, up to 256-beat bursts (16 for WRAP), ID-based out-of-order/outstanding transactions, 5 decoupled channels, 4KB burst boundary rule.</li><li><strong>AXI4-Lite:</strong> Control-plane single-beat register accesses only (no burst signals, no IDs, all reads/writes complete 1 transfer per address).</li><li><strong>AXI-Stream:</strong> Unaddressed point-to-point streaming (DSP, DMA, Ethernet). Drops AW/AR/B channels; frames packets using <code>TVALID/TREADY/TLAST/TKEEP/TSTRB/TUSER</code>.</li></ul>",
    apb_bridges: "<strong>AHB-to-APB vs AXI-to-APB Bridge Design:</strong><ul><li><strong>AHB2APB Bridge:</strong> Single shared AHB phase translates to 2-cycle APB SETUP+ACCESS. Must pull <code>HREADY=0</code> to hold off incoming AHB pipelined transfers, and registers read data back onto <code>HRDATA</code> at access end.</li><li><strong>AXI2APB Bridge:</strong> Must arbitrate simultaneous AW and AR requests (since APB shares one <code>PADDR/PWRITE</code> bus!), holds <code>VALID</code> payloads stable, and splits bursts or flags <code>SLVERR</code> when <code>AxLEN &gt; 0</code>.</li></ul>",
    deadlock: "<strong>Handshake Dependency Deadlock (Top Interview Trap):</strong><ul><li><strong>Golden AXI Rule:</strong> A source MUST NEVER wait for <code>READY</code> before asserting <code>VALID</code>. A sink MAY wait for <code>VALID</code> before asserting <code>READY</code> (e.g., WVALID cannot depend combinationally on WREADY).</li><li>If Master computes <code>assign awvalid = awready && req;</code> and Slave computes <code>assign awready = awvalid && !full;</code>, both sit at <code>0</code> forever -> permanent lockup!</li></ul>",
    arbitration: "<strong>Multi-Master Arbitration &amp; Starvation:</strong><ul><li><strong>Fixed Priority:</strong> Simple priority encoder, but continuous M0 bursts starve lower-priority masters completely.</li><li><strong>Round-Robin / Weighted:</strong> Rotates grant pointer after every accepted burst/beat, guaranteeing bounded worst-case latency across N masters cleanly.</li></ul>"
  };

  if (ambaMode) ambaMode.addEventListener("change", () => { ambaFaultActive = false; renderAmbaDebugger(); });
  if (ambaFaultBtn) ambaFaultBtn.addEventListener("click", () => { ambaFaultActive = true; renderAmbaDebugger(); });
  if (ambaFixBtn) ambaFixBtn.addEventListener("click", () => { ambaFaultActive = false; renderAmbaDebugger(); });

  cmpBtns.forEach((b) => {
    b.addEventListener("click", () => {
      cmpBtns.forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      if (cmpInfo) cmpInfo.innerHTML = CMP_MAP[b.dataset.cmp] || "";
    });
  });

  const protoSpecMount = document.getElementById("proto-spec-doc");
  if (protoSpecMount && window.SilogenixRenderSpecDoc) {
    window.SilogenixRenderSpecDoc(protoSpecMount, {
      searchPlaceholder: "Search AXI, AHB, APB, PCIe, JTAG...",
      categories: [
        {
          title: "On-Chip AMBA Buses & Bridges",
          open: true,
          items: [
            {
              id: "pr_ahb",
              badge: "AMBA • AHB & AHB-Lite",
              title: "AHB Pipelined Shared Bus Specification",
              summary: "Single-cycle Address Phase overlapped with previous Data Phase across HTRANS/HBURST/HREADY/HRESP.",
              sections: [
                { heading: "1. Protocol Architecture & Signaling", open: true, html: `<p>Splits transfers into 1-cycle <strong>Address Phase</strong> overlapped with previous <strong>Data Phase</strong>. Uses <code>HTRANS</code> (IDLE, BUSY, NONSEQ, SEQ), <code>HBURST</code> (SINGLE, INCR, WRAP4/8/16), <code>HREADY</code> wait states, <code>HRESP</code> (2-cycle ERROR/SPLIT/RETRY in Full AHB; 1-bit OKAY/ERROR in AHB-Lite), 1KB boundary limit, and Dummy Master 0 for locked splits.</p>` },
                { heading: "2. Verification & Common Traps", open: false, html: `<p>When extending a wait state with <code>HREADY=0</code>, the master must hold address/control constant cleanly until <code>HREADY=1</code>.</p>` }
              ]
            },
            {
              id: "pr_apb",
              badge: "AMBA • APB3 / APB4 & Bridges",
              title: "APB Bus, AHB-to-APB & AXI-to-APB Bridges",
              summary: "Non-pipelined SETUP -> ACCESS register protocol and protocol adapter bridges.",
              sections: [
                { heading: "1. Phase Behavior & Bridge Rules", open: true, html: `<p>APB uses 2 non-pipelined phases: <strong>SETUP</strong> (<code>PSEL=1, PENABLE=0</code>) &rarr; <strong>ACCESS</strong> (<code>PENABLE=1</code>, wait via <code>PREADY</code>; fault via <code>PSLVERR</code>). <strong>AHB2APB Bridge</strong> stalls AHB with <code>HREADY=0</code> while executing SETUP+ACCESS on slow PCLK. <strong>AXI2APB Bridge</strong> decodes single-beat AW/AR transactions into sequential APB accesses and returns SLVERR on invalid lengths (&gt;1 beat).</p>` }
              ]
            },
            {
              id: "pr_ace_chi",
              badge: "Coherency",
              title: "ACE & CHI Cache-Coherent Interconnects",
              summary: "Hardware snoop channels (ACE) and packetized layered directory fabrics (CHI).",
              sections: [
                { heading: "1. Coherency Architecture", open: true, html: `<p><strong>ACE (AXI Coherency Extensions)</strong> adds 3 snoop channels (<code>AC, CR, CD</code>) atop AXI4 for hardware cache coherency across CPU clusters. <strong>CHI (Coherent Hub Interface)</strong> moves from bus channels to packetized layered RN/HN/SN directory nodes powering modern server Mesh NoCs.</p>` }
              ]
            }
          ]
        },
        {
          title: "Off-Chip, Serial & Debug Interfaces",
          open: false,
          items: [
            {
              id: "pr_pcie",
              badge: "PCIe Gen5 / Gen6",
              title: "PCIe Transaction / Data Link / PHY Layers",
              summary: "TLP routing, LCRC Ack/Nak replay DLLPs, and PAM4 FLIT / LTSSM link training.",
              sections: [
                { heading: "1. Layered Stack Specification", open: true, html: `<p><strong>Transaction Layer</strong> builds TLPs (MemRd/Wr, Cfg, Msg, Tags); <strong>Data Link Layer</strong> adds LCRC, Seq ID &amp; Ack/Nak Replay DLLPs; <strong>Physical Layer</strong> handles 8b/10b, 128b/130b or PAM4 FLIT mode, scrambling, and LTSSM Detect &rarr; Polling &rarr; Config &rarr; L0.</p>` }
              ]
            },
            {
              id: "pr_serial",
              badge: "Peripherals",
              title: "Serial Interface Protocols (SPI, I2C, UART)",
              summary: "Full-duplex 4-wire SPI, open-drain 2-wire I2C/PMBus, and async 16x-oversampled UART.",
              sections: [
                { heading: "1. Physical Framing & Modes", open: true, html: `<p><strong>SPI:</strong> Full-duplex 4-wire (<code>SCLK, MOSI, MISO, CS_N</code>) with CPOL/CPHA modes. <strong>I2C / PMBus:</strong> Open-drain 2-wire (<code>SCL, SDA</code>) with START/STOP edge detectors &amp; clock stretching. <strong>UART:</strong> Async NRZ framing (Start + 8b + Parity + Stop) oversampled at 16&times; baud.</p>` }
              ]
            },
            {
              id: "pr_jtag",
              badge: "IEEE 1149.1",
              title: "JTAG TAP Controller FSM & Boundary Scan",
              summary: "5-pin test access port driving EXTEST, SAMPLE, BYPASS, IDCODE, MBIST, and ATPG.",
              sections: [
                { heading: "1. TAP Architecture", open: true, html: `<p>5-pin test interface (<code>TCK, TMS, TDI, TDO, TRST_N</code>) driving the 16-state <strong>TAP FSM</strong> for Boundary Scan (<code>EXTEST, SAMPLE</code>), <code>BYPASS</code>, <code>IDCODE</code>, and internal MBIST/ATPG debug register access.</p>` }
              ]
            }
          ]
        }
      ]
    });
  }

  renderAmbaDebugger();
  if (cmpInfo) cmpInfo.innerHTML = CMP_MAP.ahb_diff;
})();
