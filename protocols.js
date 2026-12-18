/* Veltrix V2 — AXI4 Transaction Visualizer & UCIe Die-to-Die Architecture Studio */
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
      <svg viewBox="0 0 ${x0 + cols * dx + 20} 138" width="100%" style="font-family:ui-monospace,Menlo,monospace;">
        <text x="8" y="23" fill="#38bdf8" font-size="8.5" font-weight="700">ACLK</text>
        <path d="${clkPath}" fill="none" stroke="#38bdf8" stroke-width="1.4"/>
        <text x="8" y="52" fill="#a78bfa" font-size="8.5" font-weight="700">${chA}</text>
        <rect x="${x0}" y="38" width="${dx * 2 - 4}" height="20" rx="4" fill="rgba(167,139,250,0.2)" stroke="#a78bfa"/>
        <text x="${x0 + dx - 2}" y="51" fill="#c4b5fd" font-size="8" text-anchor="middle">${burst} LEN=${beats - 1}</text>
        <text x="8" y="81" fill="#4ade80" font-size="8.5" font-weight="700">${chD}</text>
        ${beatBoxes.join("")}
        <text x="8" y="114" fill="#fde68a" font-size="8.5" font-weight="700">${chR}</text>
        <rect x="${isWr ? respX : x0 + 4}" y="100" width="${dx * 2}" height="20" rx="4" fill="rgba(245,158,11,0.2)" stroke="#f59e0b"/>
        <text x="${(isWr ? respX : x0 + 4) + dx}" y="113" fill="#fde68a" font-size="8" text-anchor="middle">${isWr ? "BVALID OKAY" : (ooo ? "ID=0x3 OOO" : "ID=0x0 SEQ")}</text>
      </svg>`;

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

  // --- 2. Dedicated UCIe Flit, CRC-16, Retry/Replay & LTSSM Studio ---
  const ucieMode = document.getElementById("ucie-mode");
  const uciePayload = document.getElementById("ucie-payload");
  const ucieCorrupt = document.getElementById("ucie-corrupt");
  const ucieReplay = document.getElementById("ucie-replay");
  const ucieFlitViz = document.getElementById("ucie-flit-viz");
  const ucieStatus = document.getElementById("ucie-status");
  const ltssmBtns = document.querySelectorAll("[data-ltssm]");
  const ltssmInfo = document.getElementById("ucie-ltssm-info");

  let errInjected = false;

  function crc16(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let b = 0; b < 8; b++) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
        crc &= 0xFFFF;
      }
    }
    return crc;
  }

  function renderUcie() {
    if (!ucieFlitViz) return;
    const raw = (uciePayload.value || "A5C3_F018").trim();
    const txCrc = crc16(raw);
    const rxCrc = errInjected ? (txCrc ^ 0x0041) : txCrc;
    const modeLabel = ucieMode.value === "std68" ? "68B Flit" : (ucieMode.value === "lat256" ? "256B Opt Flit" : "Raw Stream");

    ucieFlitViz.innerHTML = `
      <svg viewBox="0 0 420 74" width="100%" style="font-family:ui-monospace,Menlo,monospace;">
        <rect x="6" y="14" width="84" height="44" rx="5" fill="#111b2e" stroke="#a78bfa"/>
        <text x="48" y="34" fill="#c4b5fd" font-size="8" text-anchor="middle" font-weight="700">HDR + SEQ#</text>
        <text x="48" y="48" fill="#94a3b8" font-size="7" text-anchor="middle">${modeLabel}</text>
        <rect x="94" y="14" width="186" height="44" rx="5" fill="#111b2e" stroke="${errInjected ? "#f87171" : "#38bdf8"}"/>
        <text x="187" y="34" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">PAYLOAD: ${raw}${errInjected ? " [1b ERR]" : ""}</text>
        <text x="187" y="48" fill="#38bdf8" font-size="7" text-anchor="middle">Stored in TX Replay Buffer until ACK</text>
        <rect x="284" y="14" width="130" height="44" rx="5" fill="#111b2e" stroke="${errInjected ? "#f87171" : "#4ade80"}"/>
        <text x="349" y="34" fill="${errInjected ? "#fca5a5" : "#86efac"}" font-size="8" text-anchor="middle" font-weight="700">TX CRC: 0x${txCrc.toString(16).toUpperCase().padStart(4, "0")}</text>
        <text x="349" y="48" fill="${errInjected ? "#fca5a5" : "#86efac"}" font-size="7" text-anchor="middle">RX Calc: 0x${rxCrc.toString(16).toUpperCase().padStart(4, "0")}</text>
      </svg>`;

    if (errInjected) {
      ucieStatus.className = "sim-status err";
      ucieStatus.textContent = `CRC MISMATCH (0x${txCrc.toString(16).toUpperCase()} != 0x${rxCrc.toString(16).toUpperCase()})! Receiver issues NAK -> Click "Trigger Retry Replay" to re-transmit clean flit from Replay Buffer.`;
    } else {
      ucieStatus.className = "sim-status ok";
      ucieStatus.textContent = `CRC-16 PASS (0x${txCrc.toString(16).toUpperCase()}). Receiver returns ACK Seq#; Replay Buffer retires flit cleanly.`;
    }
  }

  const LTSSM_DESC = {
    RESET: "<strong>RESET:</strong> Sideband & Mainband drivers held disabled; Wait for Vdd supplies, clocks & sideband pin strap calibration.",
    SBINIT: "<strong>SBINIT (Sideband Init):</strong> Out-of-order 800 MHz single-ended sideband link locks, repairs spare SB lanes & exchanges adapter capabilities.",
    MBINIT: "<strong>MBINIT (Mainband Init):</strong> Parameter negotiation (voltage swing, max data rate 4–32 GT/s, lane reversal & bad lane repair).",
    MBTRAIN: "<strong>MBTRAIN (Clock/Data Training):</strong> Per-lane receiver DFE/CTLE equalization, clock-to-data Vref centering, and Tx/Rx eye sweep calibration.",
    LINKINIT: "<strong>LINKINIT:</strong> Adapter brings up RDI / FDI interfaces, negotiates Protocol ID (PCIe, CXL, Streaming) & credits before enabling traffic.",
    ACTIVE: "<strong>ACTIVE (L0 Mission Mode):</strong> Full Die-to-Die flit streaming active with continuous hardware CRC protection and Retry/Replay error recovery.",
    L1L2: "<strong>L1 / L2 Low Power:</strong> Mainband PLLs clock/power-gated for low idle leakage; sideband channel wakes link cleanly on demand."
  };

  if (ucieMode) ucieMode.addEventListener("change", renderUcie);
  if (uciePayload) uciePayload.addEventListener("input", () => { errInjected = false; renderUcie(); });
  if (ucieCorrupt) ucieCorrupt.addEventListener("click", () => { errInjected = true; renderUcie(); });
  if (ucieReplay) ucieReplay.addEventListener("click", () => { errInjected = false; renderUcie(); });

  ltssmBtns.forEach((b) => {
    b.addEventListener("click", () => {
      ltssmBtns.forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      if (ltssmInfo) ltssmInfo.innerHTML = `<p>${LTSSM_DESC[b.dataset.ltssm] || ""}</p>`;
    });
  });

  renderUcie();
  if (ltssmInfo) ltssmInfo.innerHTML = `<p>${LTSSM_DESC.RESET}</p>`;
})();
