/* Veltrix V2.1 — AMBA Protocol Studio: AXI4, AXI4-Lite, AXI-Stream, Full AHB vs AHB-Lite & APB Bridges */
(function () {
  // --- 1. Interactive AXI4 Visualizer ---
  const axiDir = document.getElementById("axi-dir");
  const axiLen = document.getElementById("axi-len");
  const axiBurst = document.getElementById("axi-burst");
  const axiStall = document.getElementById("axi-stall");
  const axiAddr = document.getElementById("axi-addr");
  const axiOoo = document.getElementById("axi-ooo");
  const axiStatus = document.getElementById("axi-status");
  const axiWave = document.getElementById("axi-wave");
  const axiAudit = document.getElementById("axi-audit");
  const axiLatChip = document.getElementById("axi-latency-chip");

  function renderAxi() {
    if (!axiWave) return;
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
      beatBoxes.push(`<rect x="${x}" y="68" width="${w}" height="20" rx="4" fill="${isLast ? "rgba(74,222,128,0.22)" : "rgba(56,189,248,0.18)"}" stroke="${isLast ? "#4ade80" : "#38bdf8"}"/>`);
      beatBoxes.push(`<text x="${x + w / 2}" y="81" fill="#e2e8f0" font-size="8" text-anchor="middle">${isLast ? `D${b}+LAST` : `D${b}`}</text>`);
      curCol += 1 + stalls;
    }

    const respX = x0 + curCol * dx;
    axiWave.innerHTML = `
      <div class="gtkw-panel">
        <div class="gtkw-toolbar">
          <span class="gtkw-badge concept"><span class="dot amber" style="width:7px;height:7px;"></span>ILLUSTRATIVE AXI4 TIMELINE</span>
          <span style="font-family:var(--mono);font-size:0.72rem;color:#9AAABD;">5-Channel Handshake &bull; 4KB Guard</span>
        </div>
        <div class="gtkw-scroll">
          <svg viewBox="0 0 ${x0 + cols * dx + 20} 138" width="100%" style="display:block;font-family:var(--mono);background:#080D14;">
            <text x="8" y="23" fill="#00FF66" font-size="8.5" font-weight="700">ACLK</text>
            <path d="${clkPath}" fill="none" stroke="#00FF66" stroke-width="1.6"/>
            <text x="8" y="52" fill="#22C5E5" font-size="8.5" font-weight="700">${chA}</text>
            <rect x="${x0}" y="38" width="${dx * 2 - 4}" height="20" rx="3" fill="rgba(34,197,229,0.16)" stroke="#22C5E5"/>
            <text x="${x0 + dx - 2}" y="51" fill="#F1F5F9" font-size="8" text-anchor="middle">${burst} LEN=${beats - 1}</text>
            <text x="8" y="81" fill="#00FF66" font-size="8.5" font-weight="700">${chD}</text>
            ${beatBoxes.join("")}
            <text x="8" y="114" fill="${crosses4K ? "#F5B942" : "#00FF66"}" font-size="8.5" font-weight="700">${chR}</text>
            <rect x="${isWr ? respX : x0 + 4}" y="100" width="${dx * 2}" height="20" rx="3" fill="${crosses4K ? "rgba(245,185,66,0.22)" : "rgba(8,122,66,0.34)"}" stroke="${crosses4K ? "#F5B942" : "#00FF66"}"/>
            <text x="${(isWr ? respX : x0 + 4) + dx}" y="113" fill="#F1F5F9" font-size="8" text-anchor="middle">${crosses4K ? "4KB ERR!" : (isWr ? "BVALID OKAY" : (ooo ? "ID=0x3 OOO" : "ID=0x0 SEQ"))}</text>
          </svg>
        </div>
      </div>`;

    const eff = Math.round((beats / totalCycles) * 100);
    axiAudit.innerHTML = `
      <ul style="margin:0 0 0 1.1rem;color:var(--muted);">
        <li><strong>Transfer Span:</strong> <code>0x${addrNum.toString(16).toUpperCase()}</code> &rarr; <code>+${span}B</code> (${beats} beats, page offset <code>0x${pageOffset.toString(16).toUpperCase()}</code>)</li>
        <li><strong>Bus Utilization:</strong> <code>${beats} / ${totalCycles}</code> cycles (${eff}% effective data throughput with ${stalls} stall cycle/beat)</li>
        <li><strong>Ordering Model:</strong> ${ooo ? "Multiple outstanding IDs allow faster slave responses to overtake slower transactions (Out-of-Order)." : "Single ID strictly enforces in-order completion across slave responses."}</li>
        <li><strong>4KB Check:</strong> ${crosses4K ? "<span style='color:#fca5a5'>VIOLATED — split across 0x1000 boundary!</span>" : "<span style='color:#86efac'>CLEAN — stays within single 4KB slave region.</span>"}</li>
      </ul>`;
  }

  [axiDir, axiLen, axiBurst, axiStall, axiOoo].forEach((el) => el && el.addEventListener("change", renderAxi));
  if (axiAddr) axiAddr.addEventListener("input", renderAxi);
  renderAxi();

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
      const arrow = idx < boxes.length - 1 ? `<path d="M ${x + w + 2} 36 H ${x + w + 9}" stroke="${stroke}" stroke-width="1.6"/>` : "";
      return `
        <rect x="${x}" y="14" width="${w}" height="44" rx="5" fill="${fill}" stroke="${stroke}"/>
        <text x="${x + w / 2}" y="39" fill="${textCol}" font-size="7.3" text-anchor="middle" font-weight="600">${txt}</text>
        ${arrow}`;
    }).join("");

    ambaViz.innerHTML = `
      <div style="font-size:0.8rem;color:${ambaFaultActive ? "#fca5a5" : "#86efac"};font-weight:700;margin-bottom:0.35rem;">${ambaFaultActive ? sc.faultTitle : sc.cleanTitle}</div>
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

  renderAmbaDebugger();
  if (cmpInfo) cmpInfo.innerHTML = CMP_MAP.ahb_diff;
})();
