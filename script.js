const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

// --- Section-Specific Premium Silicon / Chip Circuitry Background ---
(function initSectionBackground() {
  const waferBg = document.querySelector(".wafer-bg");
  if (!waferBg) return;

  const file = (window.location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
  const pageKey = file === "" ? "index" : file;
  document.body.setAttribute("data-vlsi-bg", pageKey);

  const MOTIFS = {
    "index": `
      <rect x="110" y="90" width="980" height="620" rx="22" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="10 6"/>
      <rect x="180" y="150" width="360" height="220" rx="12" fill="rgba(56,189,248,0.04)" stroke="#38bdf8" stroke-width="1"/>
      <rect x="610" y="150" width="400" height="220" rx="12" fill="rgba(167,139,250,0.04)" stroke="#a78bfa" stroke-width="1"/>
      <rect x="180" y="420" width="830" height="210" rx="12" fill="rgba(74,222,128,0.03)" stroke="#4ade80" stroke-width="1"/>
      <path d="M90 220 H180 M90 300 H180 M1010 260 H1120 M540 260 H610 M360 370 V420 M810 370 V420" stroke="#38bdf8" stroke-width="1.4"/>
      <circle cx="540" cy="260" r="4" fill="#38bdf8"/><circle cx="610" cy="260" r="4" fill="#a78bfa"/>`,
    "logic-play": `
      <path d="M120 180 H260 L300 220 H440 M120 260 H260 M620 160 H740 A45 45 0 0 1 740 250 H620 Z M785 205 H980" fill="none" stroke="#4ade80" stroke-width="1.3"/>
      <rect x="340" y="420" width="120" height="140" rx="10" fill="none" stroke="#38bdf8" stroke-width="1.3"/>
      <path d="M340 530 L358 518 L340 506 M220 460 H340 M460 460 H680 L720 500 H980" fill="none" stroke="#38bdf8" stroke-width="1.2"/>
      <circle cx="785" cy="205" r="7" fill="none" stroke="#4ade80" stroke-width="1.3"/>`,
    "verilog-play": `
      <path d="M80 180 H180 V130 H280 V180 H380 V130 H480 V180 H640 V130 H760 V180 H1120" fill="none" stroke="#22d3ee" stroke-width="1.3"/>
      <path d="M80 340 H260 L300 310 H520 L560 340 H860 L900 310 H1120" fill="none" stroke="#38bdf8" stroke-width="1.4"/>
      <rect x="300" y="450" width="160" height="90" rx="8" fill="rgba(34,211,238,0.04)" stroke="#22d3ee"/>
      <rect x="640" y="450" width="160" height="90" rx="8" fill="rgba(56,189,248,0.04)" stroke="#38bdf8"/>
      <path d="M460 495 H640" stroke="#4ade80" stroke-width="1.5" stroke-dasharray="6 4"/>`,
    "lint": `
      <circle cx="600" cy="400" r="240" fill="none" stroke="#f59e0b" stroke-width="1" stroke-dasharray="8 8"/>
      <circle cx="600" cy="400" r="150" fill="none" stroke="#f87171" stroke-width="1" stroke-dasharray="4 6"/>
      <path d="M120 200 H420 M120 245 H360 M120 290 H480 M720 510 H1080 M760 555 H1080" stroke="#f59e0b" stroke-width="1.3"/>
      <path d="M580 370 L620 410 M620 370 L580 410" stroke="#f87171" stroke-width="1.8"/>`,
    "cdc": `
      <rect x="70" y="100" width="440" height="600" rx="18" fill="rgba(56,189,248,0.03)" stroke="#38bdf8" stroke-dasharray="8 6"/>
      <rect x="690" y="100" width="440" height="600" rx="18" fill="rgba(74,222,128,0.03)" stroke="#4ade80" stroke-dasharray="8 6"/>
      <line x1="600" y1="50" x2="600" y2="750" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="10 8"/>
      <path d="M360 280 H530 M670 280 H840 M360 490 H530 M670 490 H840" stroke="#a78bfa" stroke-width="1.6"/>
      <rect x="530" y="245" width="140" height="70" rx="10" fill="rgba(167,139,250,0.08)" stroke="#a78bfa"/>
      <rect x="530" y="455" width="140" height="70" rx="10" fill="rgba(74,222,128,0.08)" stroke="#4ade80"/>`,
    "synthesis": `
      <path d="M120 180 L380 300 L640 180 M120 420 L380 300 L640 420 M640 180 L900 300 L1080 300 M640 420 L900 300" fill="none" stroke="#4ade80" stroke-width="1.2"/>
      <rect x="350" y="275" width="60" height="50" rx="6" fill="none" stroke="#22d3ee" stroke-width="1.4"/>
      <rect x="610" y="155" width="60" height="50" rx="6" fill="none" stroke="#4ade80" stroke-width="1.4"/>
      <rect x="610" y="395" width="60" height="50" rx="6" fill="none" stroke="#4ade80" stroke-width="1.4"/>
      <rect x="870" y="275" width="60" height="50" rx="6" fill="none" stroke="#a78bfa" stroke-width="1.4"/>`,
    "timing": `
      <path d="M600 80 V240 H260 V140 M260 240 V340 M600 240 H940 V140 M940 240 V340" fill="none" stroke="#f59e0b" stroke-width="1.5"/>
      <path d="M260 340 H150 M260 340 H370 M940 340 H830 M940 340 H1050" fill="none" stroke="#38bdf8" stroke-width="1.3"/>
      <path d="M140 580 L320 580 L360 510 L760 510 L800 580 L1060 580" fill="none" stroke="#4ade80" stroke-width="1.4"/>
      <circle cx="600" cy="80" r="6" fill="#f59e0b"/>`,
    "power": `
      <path d="M100 160 H1100 M100 320 H1100 M100 480 H1100 M100 640 H1100 M220 80 V720 M520 80 V720 M820 80 V720 M1020 80 V720" stroke="#a78bfa" stroke-width="0.9" stroke-dasharray="6 4"/>
      <rect x="220" y="160" width="300" height="160" rx="14" fill="rgba(167,139,250,0.06)" stroke="#a78bfa" stroke-width="1.5"/>
      <rect x="520" y="320" width="300" height="160" rx="14" fill="rgba(74,222,128,0.06)" stroke="#4ade80" stroke-width="1.5"/>`,
    "basic-ips": `
      <line x1="140" y1="400" x2="1060" y2="400" stroke="#38bdf8" stroke-width="3"/>
      <rect x="180" y="160" width="170" height="110" rx="10" fill="none" stroke="#38bdf8" stroke-width="1.3"/>
      <rect x="515" y="160" width="170" height="110" rx="10" fill="none" stroke="#a78bfa" stroke-width="1.3"/>
      <rect x="850" y="160" width="170" height="110" rx="10" fill="none" stroke="#4ade80" stroke-width="1.3"/>
      <rect x="340" y="510" width="190" height="110" rx="10" fill="none" stroke="#f59e0b" stroke-width="1.3"/>
      <rect x="690" y="510" width="190" height="110" rx="10" fill="none" stroke="#22d3ee" stroke-width="1.3"/>
      <path d="M265 270 V400 M600 270 V400 M935 270 V400 M435 400 V510 M785 400 V510" stroke="#38bdf8" stroke-width="1.4"/>`,
    "verification": `
      <polygon points="600,120 900,320 600,520 300,320" fill="rgba(74,222,128,0.04)" stroke="#4ade80" stroke-width="1.4"/>
      <rect x="460" y="260" width="280" height="120" rx="12" fill="none" stroke="#a78bfa" stroke-width="1.4"/>
      <path d="M100 620 H260 V570 H360 V620 H760 V570 H880 V620 H1100" fill="none" stroke="#38bdf8" stroke-width="1.4"/>`,
    "block-diagram": `
      <rect x="140" y="120" width="920" height="560" rx="26" fill="none" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="220" y="200" width="240" height="150" rx="12" fill="none" stroke="#38bdf8"/>
      <rect x="740" y="200" width="240" height="150" rx="12" fill="none" stroke="#4ade80"/>
      <rect x="480" y="450" width="240" height="150" rx="12" fill="none" stroke="#a78bfa"/>
      <path d="M460 275 H740 M340 350 V525 H480 M860 350 V525 H720" fill="none" stroke="#f59e0b" stroke-width="1.4"/>`,
    "portfolio": `
      <rect x="280" y="140" width="640" height="520" rx="24" fill="rgba(245,158,11,0.03)" stroke="#f59e0b" stroke-width="1.3"/>
      <rect x="380" y="220" width="440" height="360" rx="14" fill="none" stroke="#38bdf8" stroke-width="1.2"/>
      <path d="M230 220 H280 M230 280 H280 M230 340 H280 M230 400 H280 M230 460 H280 M920 220 H970 M920 280 H970 M920 340 H970 M920 400 H970 M920 460 H970" stroke="#f59e0b" stroke-width="1.8"/>`,
    "interview": `
      <circle cx="600" cy="400" r="290" fill="none" stroke="#38bdf8" stroke-width="0.9" stroke-dasharray="12 8"/>
      <rect x="360" y="180" width="480" height="440" rx="18" fill="none" stroke="#a78bfa" stroke-width="1"/>
      <path d="M120 400 H360 M840 400 H1080 M600 80 V180 M600 620 V720" stroke="#f59e0b" stroke-width="1.2"/>`,
    "protocols": `
      <line x1="120" y1="220" x2="1080" y2="220" stroke="#38bdf8" stroke-width="2.2"/>
      <line x1="120" y1="380" x2="1080" y2="380" stroke="#4ade80" stroke-width="2.2"/>
      <line x1="120" y1="540" x2="1080" y2="540" stroke="#a78bfa" stroke-width="2.2"/>
      <rect x="240" y="160" width="220" height="440" rx="16" fill="rgba(56,189,248,0.04)" stroke="#38bdf8" stroke-dasharray="8 6"/>
      <rect x="740" y="160" width="220" height="440" rx="16" fill="rgba(74,222,128,0.04)" stroke="#4ade80" stroke-dasharray="8 6"/>`,
    "asic-flow": `
      <path d="M120 200 H420 L480 340 H780 L840 500 H1080" fill="none" stroke="#4ade80" stroke-width="1.8"/>
      <rect x="160" y="150" width="120" height="100" rx="10" fill="none" stroke="#38bdf8"/>
      <rect x="540" y="290" width="120" height="100" rx="10" fill="none" stroke="#f59e0b"/>
      <rect x="880" y="450" width="140" height="100" rx="10" fill="none" stroke="#a78bfa"/>`,
    "debug-arena": `
      <path d="M100 300 H280 V220 H380 V380 H480 V300 H680 V220 H820 V380 H940 V300 H1100" fill="none" stroke="#f87171" stroke-width="1.8"/>
      <circle cx="430" cy="300" r="85" fill="rgba(248,113,113,0.06)" stroke="#f87171" stroke-dasharray="6 4"/>
      <path d="M395 265 L465 335 M465 265 L395 335" stroke="#f87171" stroke-width="2"/>`,
    "challenges": `
      <rect x="200" y="160" width="800" height="480" rx="22" fill="none" stroke="#22C5E5" stroke-width="1.4"/>
      <path d="M260 280 H560 V400 H940 M260 520 H660 V400" fill="none" stroke="#00FF66" stroke-width="1.8"/>
      <circle cx="560" cy="400" r="24" fill="rgba(0,255,102,0.12)" stroke="#00FF66" stroke-width="2"/>`,
    "labs": `
      <path d="M140 520 C 340 520, 420 220, 600 220 S 860 520, 1060 220" fill="none" stroke="#22C5E5" stroke-width="1.8"/>
      <rect x="360" y="160" width="480" height="460" rx="18" fill="none" stroke="#a78bfa" stroke-width="1.2" stroke-dasharray="8 6"/>`,
    "projects": `
      <rect x="160" y="140" width="240" height="180" rx="14" fill="none" stroke="#38bdf8" stroke-width="1.6"/>
      <rect x="480" y="140" width="240" height="180" rx="14" fill="none" stroke="#4ade80" stroke-width="1.6"/>
      <rect x="800" y="140" width="240" height="180" rx="14" fill="none" stroke="#f59e0b" stroke-width="1.6"/>
      <rect x="320" y="440" width="560" height="180" rx="16" fill="none" stroke="#22C5E5" stroke-width="1.5"/>
      <path d="M280 320 V440 M600 320 V440 M920 320 V440" fill="none" stroke="#22C5E5" stroke-width="1.5"/>
      <circle cx="280" cy="440" r="5" fill="#38bdf8" class="sgx-node-pulse"/>
      <circle cx="600" cy="440" r="5" fill="#4ade80" class="sgx-node-pulse d2"/>
      <circle cx="920" cy="440" r="5" fill="#f59e0b" class="sgx-node-pulse d3"/>`,
    "vcd-viewer": `
      <path d="M60 170 H180 V115 H310 V170 H440 V115 H570 V170 H700 V115 H830 V170 H960 V115 H1140" fill="none" stroke="#22d3ee" stroke-width="1.6" class="sgx-trace-flow"/>
      <path d="M60 310 H240 V255 H520 V310 H780 V255 H1020 V310 H1140" fill="none" stroke="#4ade80" stroke-width="1.6" class="sgx-trace-flow slow"/>
      <rect x="140" y="410" width="220" height="58" rx="8" fill="rgba(56,189,248,0.06)" stroke="#38bdf8" stroke-width="1.3"/>
      <rect x="380" y="410" width="260" height="58" rx="8" fill="rgba(167,139,250,0.06)" stroke="#a78bfa" stroke-width="1.3"/>
      <rect x="660" y="410" width="280" height="58" rx="8" fill="rgba(34,211,238,0.06)" stroke="#22d3ee" stroke-width="1.3"/>
      <path d="M60 580 H320 V530 H480 V580 H840 V530 H960 V580 H1140" fill="none" stroke="#f59e0b" stroke-width="1.5" class="sgx-trace-flow rev"/>
      <line x1="200" y1="70" x2="200" y2="730" stroke="#f59e0b" stroke-width="1.8" opacity="0.65" class="sgx-scan-x"/>`,
    "report-analyzer": `
      <rect x="140" y="120" width="920" height="560" rx="18" fill="rgba(56,189,248,0.02)" stroke="#38bdf8" stroke-width="1.1" stroke-dasharray="10 6"/>
      <path d="M210 220 H690 M210 290 H860 M210 360 H540 M210 430 H920 M210 500 H760 M210 570 H620" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" class="sgx-trace-flow"/>
      <circle cx="885" cy="290" r="8" fill="#f59e0b" class="sgx-node-pulse"/>
      <circle cx="945" cy="430" r="8" fill="#f87171" class="sgx-node-pulse d2"/>
      <circle cx="785" cy="500" r="8" fill="#4ade80" class="sgx-node-pulse d3"/>
      <line x1="160" y1="150" x2="1040" y2="150" stroke="#22d3ee" stroke-width="2" opacity="0.55" class="sgx-scan-y"/>`,
    "roadmaps": `
      <path d="M120 560 C 280 560, 280 400, 440 400 S 600 240, 760 240 S 920 180, 1080 180" fill="none" stroke="#22d3ee" stroke-width="2" stroke-dasharray="10 8" class="sgx-trace-flow"/>
      <circle cx="120" cy="560" r="14" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.8" class="sgx-node-pulse"/>
      <circle cx="440" cy="400" r="14" fill="rgba(74,222,128,0.12)" stroke="#4ade80" stroke-width="1.8" class="sgx-node-pulse d2"/>
      <circle cx="760" cy="240" r="14" fill="rgba(167,139,250,0.12)" stroke="#a78bfa" stroke-width="1.8" class="sgx-node-pulse d3"/>
      <circle cx="1080" cy="180" r="16" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="2" class="sgx-node-pulse d4"/>`,
    "topics": `
      <rect x="140" y="130" width="260" height="160" rx="14" fill="rgba(56,189,248,0.04)" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="470" y="130" width="260" height="160" rx="14" fill="rgba(74,222,128,0.04)" stroke="#4ade80" stroke-width="1.2"/>
      <rect x="800" y="130" width="260" height="160" rx="14" fill="rgba(167,139,250,0.04)" stroke="#a78bfa" stroke-width="1.2"/>
      <rect x="140" y="470" width="920" height="180" rx="16" fill="rgba(34,211,238,0.03)" stroke="#22d3ee" stroke-width="1.2" stroke-dasharray="10 6"/>
      <path d="M270 290 V470 M600 290 V470 M930 290 V470 M400 210 H470 M730 210 H800" fill="none" stroke="#38bdf8" stroke-width="1.5" class="sgx-trace-flow"/>
      <circle cx="270" cy="380" r="5" fill="#38bdf8" class="sgx-node-pulse"/>
      <circle cx="600" cy="380" r="5" fill="#4ade80" class="sgx-node-pulse d2"/>
      <circle cx="930" cy="380" r="5" fill="#a78bfa" class="sgx-node-pulse d3"/>`
  };

  const inner = MOTIFS[pageKey] || MOTIFS["index"];
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "wafer-chip-svg wafer-anim-" + pageKey);
  svg.setAttribute("viewBox", "0 0 1200 800");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = inner;

  // Automatically tag paths/lines for subtle silicon signal-flow animation
  svg.querySelectorAll("path, line, polyline").forEach((el, i) => {
    if (!el.classList.contains("sgx-scan-x") && !el.classList.contains("sgx-scan-y")) {
      el.classList.add("sgx-trace-flow");
      if (i % 3 === 1) el.classList.add("slow");
      else if (i % 3 === 2) el.classList.add("rev");
    }
  });
  // Gently pulse die-via circles
  svg.querySelectorAll("circle").forEach((el, i) => {
    if (!el.classList.contains("sgx-node-pulse")) {
      el.classList.add("sgx-node-pulse");
      if (i % 4 === 1) el.classList.add("d2");
      else if (i % 4 === 2) el.classList.add("d3");
      else if (i % 4 === 3) el.classList.add("d4");
    }
  });

  // Add subtle ambient chip-flow packet dots on index/asic-flow/cdc/timing/protocols
  if (["index", "asic-flow", "cdc", "timing", "protocols", "verilog-play", "synthesis"].includes(pageKey)) {
    const flowLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    flowLayer.setAttribute("class", "sgx-ambient-packets");
    flowLayer.innerHTML = `
      <line x1="0" y1="220" x2="1200" y2="220" stroke="url(#sgxBeam)" stroke-width="2" class="sgx-beam-h"/>
      <line x1="0" y1="540" x2="1200" y2="540" stroke="url(#sgxBeam2)" stroke-width="1.6" class="sgx-beam-h slow"/>
      <defs>
        <linearGradient id="sgxBeam" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#22d3ee" stop-opacity="0"/>
          <stop offset="50%" stop-color="#22d3ee" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="sgxBeam2" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#4ade80" stop-opacity="0"/>
          <stop offset="50%" stop-color="#4ade80" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#4ade80" stop-opacity="0"/>
        </linearGradient>
      </defs>`;
    svg.appendChild(flowLayer);
  }

  waferBg.appendChild(svg);
})();

// --- Silogenix V2 Phase 1: Unified Grouped Navigation, Breadcrumbs, Progress & Footers ---
(function initV2UnifiedChrome() {
  const file = (window.location.pathname.split("/").pop() || "index.html") || "index.html";
  const pageKey = file.replace(".html", "") || "index";

  const PAGE_META = {
    "index": { cat: "Home", title: "Silogenix V5 Workstation", sim: false },
    "topics": { cat: "Learn", title: "26-Topic Engineering Documentation", sim: false },
    "roadmaps": { cat: "Learn", title: "Learning Tracks, Progress & Weekly Labs", sim: false },
    "logic-play": { cat: "Design & Simulate", title: "Logic Simulator", sim: true },
    "verilog-play": { cat: "Design & Simulate", title: "Verilog RTL Workbench & IP Library", sim: true },
    "basic-ips": { cat: "Design & Simulate", title: "Basic IPs Quick Launch", sim: true },
    "block-diagram": { cat: "Design & Simulate", title: "SoC Block Diagram Builder", sim: true },
    "labs": { cat: "Design & Simulate", title: "Interactive Visual Labs (CMOS, Clk/Rst, DFT, CPU)", sim: true },
    "debug-arena": { cat: "Practice", title: "Silicon Debug Arena (14 Scenarios)", sim: true },
    "cdc": { cat: "Debug & Analyze", title: "CDC & RDC Studio", sim: true },
    "timing": { cat: "Debug & Analyze", title: "Static Timing Analysis & Closure", sim: true },
    "synthesis": { cat: "Debug & Analyze", title: "Synthesis & RTL Optimization Lab", sim: true },
    "lint": { cat: "Debug & Analyze", title: "RTL Lint Studio", sim: true },
    "power": { cat: "Debug & Analyze", title: "Low Power Design & UPF Studio", sim: true },
    "protocols": { cat: "Design & Simulate", title: "AMBA AXI4, AHB & APB Studio", sim: true },
    "vcd-viewer": { cat: "Debug & Analyze", title: "Waveform Debugging Studio (VCD)", sim: true },
    "report-analyzer": { cat: "Debug & Analyze", title: "Engineering Report Analyzer", sim: true },
    "asic-flow": { cat: "Debug & Analyze", title: "RTL-to-GDSII Physical Design & DFT Flow", sim: false },
    "challenges": { cat: "Practice", title: "RTL Challenge Arena (Levels 1–4)", sim: true },
    "verification": { cat: "Practice", title: "Verification, SystemVerilog, SVA & UVM Studio", sim: true },
    "interview": { cat: "Practice", title: "Interview Preparation & Technical Quizzes", sim: false },
    "projects": { cat: "Build Projects", title: "5 Guided End-to-End Silicon Projects", sim: true },
    "portfolio": { cat: "Build Projects", title: "IP Showcase & Portfolio", sim: false },
    "real-time-projects": { cat: "Build Projects", title: "Real-Time Projects (10 Industry Scenarios)", sim: false }
  };

  const NAV_GROUPS = [
    {
      label: "Learn",
      keys: ["topics", "roadmaps"],
      items: [
        ["topics.html", "Complete Engineering Curriculum (1–6)", "Digital, Verilog, Microarch, AMBA, SV/UVM, Clock/Reset, STA, Power & PD/DFT"],
        ["roadmaps.html", "Structured Learning Tracks (9 Tracks)", "Prerequisites, ordered modules, local progress & weekly challenges"]
      ]
    },
    {
      label: "Design & Simulate",
      keys: ["logic-play", "verilog-play", "protocols", "block-diagram", "labs"],
      items: [
        ["logic-play.html", "Drag-and-Drop Logic Simulator", "Gates, Universal NAND/NOR, D/JK/T flops, adjustable clock & RTL export"],
        ["verilog-play.html", "Verilog RTL Workbench (60+ IPs)", "Categorized IP catalog, params, Control/Datapath & GTKWave waveforms"],
        ["protocols.html", "AMBA & SoC Interconnect Studio", "AXI4, AXI4-Lite, AXI-Stream, Full AHB vs AHB-Lite & APB bridges"],
        ["ucie-lab.html", "UCIe & Serial Protocols Lab", "Flagship chiplet D2D (FDI/RDI, flits, CRC, retry, LTSSM) + SPI/I2C/UART"],
        ["uarch-studio.html", "Microarchitecture Studio (12 IPs)", "Arbiter, FIFO, DMA, IRQ, scheduler, mem/cache, xbar, retry, CRC, UCIe"],
        ["riscv-academy.html", "RISC-V Processor Academy (18 Lessons)", "RV32I formats, decode, ALU, single-cycle, 5-stage pipe, hazards & forwarding"],
        ["block-diagram.html", "SoC Block Diagram Builder", "Explicit interfaces, address map decode, CDC checks & top RTL/TB sim"],
        ["labs.html", "Interactive Visual Engineering Labs", "Semiconductor CMOS, Clock/Reset, DFT Scan/Fault & 5-Stage CPU Pipeline"]
      ]
    },
    {
      label: "Debug & Analyze",
      keys: ["lint", "cdc", "synthesis", "timing", "power", "vcd-viewer", "report-analyzer", "asic-flow"],
      items: [
        ["lint.html", "RTL Lint & SpyGlass Engine", "Latch inference, blocking hazards, combo loops & SpyGlass flows"],
        ["cdc.html", "CDC & RDC Studio", "Single/Multi-bit synchronizers, Gray FIFO, reset sync & live wave"],
        ["synthesis.html", "Logic Synthesis & Netlist Lab", "Elaboration, GTECH, standard-cell mapping, Genus/DC reports & Tcl"],
        ["timing.html", "STA & Timing Closure Lab", "Setup/Hold math, Launch/Capture visualizer, MMMC/CRPR & SDC debugger"],
        ["power.html", "Low Power & UPF Studio", "Dynamic/leakage power, ICG, Multi-Vt, DVFS & IEEE 1801 UPF generator"],
        ["vcd-viewer.html", "Waveform Debugging Studio (VCD)", "Client-side VCD import, radix display, zoom & cursor inspection"],
        ["report-analyzer.html", "Engineering Report Analyzer", "Parse Lint, Synth, STA, CDC & Formal sample reports cleanly"],
        ["asic-flow.html", "16-Stage Physical Design & DFT", "Floorplan, CTS, IR Drop, Scan/ATPG/MBIST, LVS/DRC & ECO closure"]
      ]
    },
    {
      label: "Practice",
      keys: ["challenges", "debug-arena", "verification", "interview"],
      items: [
        ["challenges.html", "RTL Challenge Arena (Levels 1–4)", "Beginner-to-Expert coding tasks with hidden grader tests & waveforms"],
        ["debug-arena.html", "Silicon Debug Arena (14 Cases)", "Buggy RTL, testbench reproduction, failing waveforms & verified fixes"],
        ["sv-academy.html", "SystemVerilog Academy (22 Topics)", "Types, interfaces, clocking blocks, OOP, constraints, queues & coverage"],
        ["verification.html", "SystemVerilog, SVA & UVM Hub", "Data types, OOP, randomization, assertions & coverage generator"],
        ["formal-lab.html", "Formal Verification Lab (10 Projects)", "Safety/liveness, invariants, assume-guarantee & precomputed CEX traces"],
        ["interview.html", "Interview Prep & Mastery Quiz", "Curated VLSI Q&A across 8 interview categories, mock tracks & diagnostics"]
      ]
    },
    {
      label: "Build Projects",
      keys: ["projects", "portfolio", "real-time-projects"],
      items: [
        ["projects.html", "5 Guided End-to-End Projects", "Educational RISC-V CPU, Memory, AMBA Periph, RV Datapath & Clk/Rst"],
        ["real-time-projects.html", "Real-Time Projects (10 Industry Scenarios)", "AXI DMA, camera FIFO, peripherals, image pipeline, sensor hub, BIST & more"],
        ["portfolio.html", "IP Showcase & Portfolio Builder", "Export structured VLSI projects to PORTFOLIO.md, JSON, or PDF"]
      ]
    }
  ];

  // Progress & Bookmarks Store
  const PROG_KEY = "silogenix_progress_v2";
  const BM_KEY = "silogenix_bookmarks_v2";
  function readStore(k) {
    try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch (_) { return []; }
  }
  function writeStore(k, arr) {
    try { localStorage.setItem(k, JSON.stringify(Array.from(new Set(arr)))); } catch (_) {}
  }
  window.SilogenixProgress = {
    getCompleted: () => readStore(PROG_KEY),
    getBookmarks: () => readStore(BM_KEY),
    toggleComplete: (id) => {
      const list = readStore(PROG_KEY);
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      writeStore(PROG_KEY, next);
      return next.includes(id);
    },
    toggleBookmark: (id) => {
      const list = readStore(BM_KEY);
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      writeStore(BM_KEY, next);
      return next.includes(id);
    }
  };

  // Upgrade Header Navigation into clean 6-Group Dropdown Bar
  const nav = document.querySelector(".nav-links");
  if (nav) {
    nav.innerHTML = "";
    NAV_GROUPS.forEach((grp) => {
      const isActiveGroup = grp.keys.includes(pageKey);
      const wrap = document.createElement("div");
      wrap.className = "nav-dropdown";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-drop-btn" + (isActiveGroup ? " active" : "");
      btn.setAttribute("aria-expanded", "false");
      btn.innerHTML = `${grp.label} <span class="nav-drop-caret">&#9662;</span>`;

      const menu = document.createElement("div");
      menu.className = "nav-drop-menu";
      grp.items.forEach(([href, title, desc]) => {
        const a = document.createElement("a");
        a.href = href;
        if (href.split("#")[0] === file) a.classList.add("active");
        a.innerHTML = `${title}<small>${desc}</small>`;
        menu.appendChild(a);
      });

      let closeTimer = null;
      let hoverOpenedAt = 0;

      const openThisMenu = (viaHover) => {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
        document.querySelectorAll(".nav-dropdown.open").forEach((d) => {
          if (d !== wrap) {
            d.classList.remove("open");
            const b = d.querySelector(".nav-drop-btn");
            if (b) b.setAttribute("aria-expanded", "false");
          }
        });
        wrap.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
        if (viaHover) hoverOpenedAt = Date.now();
      };

      const scheduleClose = () => {
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
          wrap.classList.remove("open");
          btn.setAttribute("aria-expanded", "false");
        }, 360);
      };

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const wasOpen = wrap.classList.contains("open");
        if (wasOpen && (Date.now() - hoverOpenedAt < 650)) {
          return; // Keep menu open if already revealed on hover
        }
        document.querySelectorAll(".nav-dropdown.open").forEach((d) => {
          d.classList.remove("open");
          const b = d.querySelector(".nav-drop-btn");
          if (b) b.setAttribute("aria-expanded", "false");
        });
        if (!wasOpen) openThisMenu(false);
      });

      wrap.addEventListener("pointerenter", () => openThisMenu(true));
      wrap.addEventListener("mouseenter", () => openThisMenu(true));
      menu.addEventListener("pointerenter", () => openThisMenu(true));
      menu.addEventListener("mouseenter", () => openThisMenu(true));
      wrap.addEventListener("pointerleave", scheduleClose);
      wrap.addEventListener("mouseleave", scheduleClose);

      wrap.appendChild(btn);
      wrap.appendChild(menu);
      nav.appendChild(wrap);
    });

    document.addEventListener("click", () => {
      document.querySelectorAll(".nav-dropdown.open").forEach((d) => {
        d.classList.remove("open");
        const b = d.querySelector(".nav-drop-btn");
        if (b) b.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Auto-Breadcrumbs, Topic Completion/Bookmark & Educational Simulation Note on sub-pages
  const heroContainer = document.querySelector(".page-hero .container");
  const meta = PAGE_META[pageKey];
  if (heroContainer && meta && pageKey !== "index") {
    const bc = document.createElement("nav");
    bc.className = "silogenix-breadcrumb";
    bc.setAttribute("aria-label", "Breadcrumb");
    bc.innerHTML = `<a href="index.html">Home</a> <span aria-hidden="true">&rsaquo;</span> <span>${meta.cat}</span> <span aria-hidden="true">&rsaquo;</span> <strong style="color:var(--text);">${meta.title}</strong>`;
    heroContainer.insertBefore(bc, heroContainer.firstChild);

    const progBar = document.createElement("div");
    progBar.style.cssText = "display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.85rem;";
    const compBtn = document.createElement("button");
    compBtn.type = "button";
    compBtn.className = "btn btn-sm btn-ghost";
    const bmBtn = document.createElement("button");
    bmBtn.type = "button";
    bmBtn.className = "btn btn-sm btn-ghost";

    const syncBtns = () => {
      const done = window.SilogenixProgress.getCompleted().includes(pageKey);
      const saved = window.SilogenixProgress.getBookmarks().includes(pageKey);
      compBtn.textContent = done ? "✓ Completed Topic" : "Mark Topic Complete";
      compBtn.style.borderColor = done ? "var(--green)" : "";
      compBtn.style.color = done ? "var(--green)" : "";
      bmBtn.textContent = saved ? "★ Bookmarked" : "☆ Bookmark Page";
      bmBtn.style.borderColor = saved ? "var(--amber)" : "";
      bmBtn.style.color = saved ? "var(--amber)" : "";
    };
    compBtn.addEventListener("click", () => { window.SilogenixProgress.toggleComplete(pageKey); syncBtns(); });
    bmBtn.addEventListener("click", () => { window.SilogenixProgress.toggleBookmark(pageKey); syncBtns(); });
    syncBtns();
    progBar.appendChild(compBtn);
    progBar.appendChild(bmBtn);
    heroContainer.appendChild(progBar);

    if (meta.sim) {
      const note = document.createElement("div");
      note.className = "edu-disclaimer";
      note.innerHTML = "<strong>Educational Simulator &amp; Local Storage Notice:</strong> Interactive waveforms, lint patterns, synthesis estimates, and CDC/STA calculations run deterministically in-browser for learning—not invoking licensed commercial EDA binaries. Saved progress, bookmarks, and portfolio items reside locally in browser <code>localStorage</code> (no cloud account sync).";
      heroContainer.appendChild(note);
    }
  }

  // Standardize Footer Links Across V2 Pages
  const footerLinks = document.querySelector(".footer-links");
  if (footerLinks) {
    footerLinks.innerHTML = `
      <a href="about.html">About Silogenix</a>
      <a href="topics.html">Documentation</a>
      <a href="debug-arena.html">Silicon Debug Arena</a>
      <a href="vcd-viewer.html">VCD Viewer</a>
      <a href="report-analyzer.html">Report Analyzer</a>
      <a href="asic-flow.html">ASIC Flow</a>
      <a href="roadmaps.html">Roadmaps</a>
      <a href="concepts/silicon-motion.html">Motion Studio</a>
      <a href="https://github.com/silogenix/silogenix.github.io" target="_blank" rel="noopener">GitHub</a>
      <a href="careers.html">Careers</a>
      <a href="lessons.html">Lessons</a>
      <a href="micro-lessons.html">Micro-Lessons</a>
      <a href="real-time-projects.html">Real-Time Projects</a>
      <a href="judge.html">Judge</a>
      <a href="search.html">Search</a>
      <a href="flashcards.html">Flashcards</a>
      <a href="cheat-sheets.html">Cheat Sheets</a>
      <a href="weekly.html">Weekly Challenge</a>
      <a href="changelog.html">Changelog</a>
      <a href="https://github.com/SILOGENIX/silogenix.github.io/issues/new" target="_blank" rel="noopener">Report an error</a>
      <a href="topics.html#disclaimer">Disclaimer</a>
    `;
  }
})();

// Mobile navigation toggle
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// --- Shared GVim-Style Verilog Syntax Highlighter ---
window.SilogenixHighlightVerilog = function (source) {
  const esc = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const text = String(source || "");
  const tokenRe = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|`[a-zA-Z_]\w*|\$[a-zA-Z_]\w*|\b\d+'[bBdDhHoO][0-9a-fA-FxXzZ_]+\b|\b\d+\b|\b(?:module|endmodule|input|output|inout|parameter|localparam|genvar|generate|endgenerate|assign|always|always_ff|always_comb|always_latch|initial|begin|end|if|else|case|casex|casez|endcase|default|for|while|repeat|function|endfunction|task|endtask|posedge|negedge|or|and|not|nand|nor|xor|xnor|property|endproperty|assert|cover|assume|disable|iff|typedef|struct|enum|union|class|endclass|interface|endinterface|modport|clocking|endclocking|import|export|package|endpackage|constraint|rand|randc|return|new)\b|\b(?:wire|reg|logic|bit|byte|int|integer|shortint|longint|signed|unsigned|real|time|string|void|supply0|supply1|tri)\b/g;
  const kwRe = /^(?:module|endmodule|input|output|inout|parameter|localparam|genvar|generate|endgenerate|assign|always|always_ff|always_comb|always_latch|initial|begin|end|if|else|case|casex|casez|endcase|default|for|while|repeat|function|endfunction|task|endtask|posedge|negedge|or|and|not|nand|nor|xor|xnor|property|endproperty|assert|cover|assume|disable|iff|typedef|struct|enum|union|class|endclass|interface|endinterface|modport|clocking|endclocking|import|export|package|endpackage|constraint|rand|randc|return|new)$/;
  const tyRe = /^(?:wire|reg|logic|bit|byte|int|integer|shortint|longint|signed|unsigned|real|time|string|void|supply0|supply1|tri)$/;

  let out = "";
  let last = 0;
  let m;
  while ((m = tokenRe.exec(text)) !== null) {
    if (m.index > last) out += esc(text.slice(last, m.index));
    const tok = m[0];
    let cls = "";
    if (tok.startsWith("//") || tok.startsWith("/*")) cls = "gv-cmt";
    else if (tok.startsWith('"')) cls = "gv-str";
    else if (tok.startsWith("`")) cls = "gv-dir";
    else if (tok.startsWith("$")) cls = "gv-sys";
    else if (/^\d/.test(tok)) cls = "gv-num";
    else if (kwRe.test(tok)) cls = "gv-kw";
    else if (tyRe.test(tok)) cls = "gv-ty";
    out += cls ? `<span class="${cls}">${esc(tok)}</span>` : esc(tok);
    last = m.index + tok.length;
  }
  if (last < text.length) out += esc(text.slice(last));
  return out + (text.endsWith("\n") ? " " : "");
};

// --- Automatic Line Numbers & GVim Syntax Highlighting for RTL & Testbench Editors ---
(function initCodeLineNumbers() {
  const editors = document.querySelectorAll("textarea.code-editor");
  const protoDesc = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
  const NON_VERILOG_IDS = new Set(["pf-md-preview", "upf-code", "sta-rpt-text"]);

  editors.forEach((ta) => {
    if (!ta.parentElement || ta.parentElement.classList.contains("code-stage")) return;
    const isVerilog = !NON_VERILOG_IDS.has(ta.id) && ta.dataset.lang !== "plain";
    const wrap = document.createElement("div");
    wrap.className = "code-wrap";
    const gutter = document.createElement("div");
    gutter.className = "code-gutter";
    gutter.setAttribute("aria-hidden", "true");

    const stage = document.createElement("div");
    stage.className = "code-stage";
    let hlPre = null;
    if (isVerilog) {
      hlPre = document.createElement("pre");
      hlPre.className = "code-hl";
      hlPre.setAttribute("aria-hidden", "true");
      ta.classList.add("has-gvim-hl");
      stage.appendChild(hlPre);
    }

    ta.parentElement.insertBefore(wrap, ta);
    wrap.appendChild(gutter);
    wrap.appendChild(stage);
    stage.appendChild(ta);

    const updateView = () => {
      const text = protoDesc ? protoDesc.get.call(ta) : ta.value;
      const lineCount = Math.max(1, text.split("\n").length);
      let nums = "";
      for (let i = 1; i <= lineCount; i++) {
        nums += (i === 1 ? "" : "\n") + i;
      }
      gutter.textContent = nums;
      gutter.style.height = ta.style.height || "";
      if (hlPre) {
        hlPre.innerHTML = window.SilogenixHighlightVerilog(text);
        hlPre.scrollTop = ta.scrollTop;
        hlPre.scrollLeft = ta.scrollLeft;
      }
    };

    if (protoDesc) {
      Object.defineProperty(ta, "value", {
        get() { return protoDesc.get.call(this); },
        set(v) {
          protoDesc.set.call(this, v);
          updateView();
        }
      });
    }

    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !ta.readOnly) {
        e.preventDefault();
        const start = ta.selectionStart, end = ta.selectionEnd;
        const val = protoDesc ? protoDesc.get.call(ta) : ta.value;
        if (e.shiftKey && start === end) {
          const lineStart = val.lastIndexOf("\n", start - 1) + 1;
          if (val.slice(lineStart, lineStart + 2) === "  ") {
            const nv = val.slice(0, lineStart) + val.slice(lineStart + 2);
            if (protoDesc) protoDesc.set.call(ta, nv); else ta.value = nv;
            ta.selectionStart = ta.selectionEnd = Math.max(lineStart, start - 2);
            updateView();
            ta.dispatchEvent(new Event("input", { bubbles: true }));
          }
        } else {
          const nv = val.slice(0, start) + "  " + val.slice(end);
          if (protoDesc) protoDesc.set.call(ta, nv); else ta.value = nv;
          ta.selectionStart = ta.selectionEnd = start + 2;
          updateView();
          ta.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    });
    ta.addEventListener("input", updateView);
    ta.addEventListener("scroll", () => {
      gutter.scrollTop = ta.scrollTop;
      if (hlPre) {
        hlPre.scrollTop = ta.scrollTop;
        hlPre.scrollLeft = ta.scrollLeft;
      }
    });
    updateView();
  });
})();

// --- Global Static RTL / Testbench Syntax Highlighting Helper (Dark + Light Themes) ---
window.SilogenixHighlightStaticRtl = function (rootEl) {
  const scope = rootEl || document;
  if (!window.SilogenixHighlightVerilog) return;
  const verilogHintRe = /\b(?:module|endmodule|always|always_ff|always_comb|assign|wire|reg|logic|posedge|negedge|endcase)\b/;

  scope.querySelectorAll("pre.code-block, pre[data-lang='verilog'], #daily-sol").forEach((el) => {
    if (el.dataset.gvDone === "1" && !el.dataset.gvDynamic) return;
    const raw = el.textContent || "";
    if (!raw.trim()) return;
    el.innerHTML = window.SilogenixHighlightVerilog(raw);
    el.classList.add("vx-rtl-pre");
    el.dataset.gvDone = "1";
  });

  scope.querySelectorAll(".formula-box").forEach((el) => {
    if (el.dataset.gvDone === "1" || el.children.length > 0) return;
    const raw = el.textContent || "";
    if (!verilogHintRe.test(raw)) return;
    el.innerHTML = window.SilogenixHighlightVerilog(raw);
    el.classList.add("vx-rtl-pre");
    el.dataset.gvDone = "1";
  });
};
window.SilogenixHighlightStaticRtl(document);

// --- Silogenix Shared GTKWave-Inspired Digital Waveform Viewer + Collapsible Workspace Helper ---
window.SilogenixExportVCD = function (result, name) {
  if (!result || !result.signals || !result.timeline || !result.timeline.length) return "";
  const idChars = "!#$%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuvwxyz{|}~";
  const idFor = (i) => {
    let n = i, s = "";
    do { s = idChars[n % idChars.length] + s; n = Math.floor(n / idChars.length); } while (n > 0);
    return s;
  };
  const lines = [
    "$date", "  Silogenix RTL Playground VCD Export", "$end",
    "$version", "  Silogenix Client-Side Verilog Sim", "$end",
    "$timescale 1ns $end",
    `$scope module ${name || result.dutName || "top"} $end`
  ];
  const ids = {};
  result.signals.forEach((sig, i) => {
    const code = idFor(i);
    ids[sig.name] = { code, width: sig.width || 1 };
    lines.push(`$var wire ${sig.width || 1} ${code} ${sig.name} $end`);
  });
  lines.push("$upscope $end", "$enddefinitions $end");
  const prev = {};
  result.timeline.forEach((pt, idx) => {
    lines.push(`#${Math.round(pt.time || 0)}`);
    if (idx === 0) lines.push("$dumpvars");
    for (const sig of result.signals) {
      const val = pt.values[sig.name];
      const info = ids[sig.name];
      const str = (val === "x" || val === "X" || val === "z" || val === "Z")
        ? String(val).toLowerCase()
        : (info.width === 1 ? (val ? "1" : "0") : ((val >>> 0).toString(2).padStart(info.width, "0")));
      if (idx === 0 || prev[sig.name] !== str) {
        prev[sig.name] = str;
        lines.push(info.width === 1 ? `${str}${info.code}` : `b${str} ${info.code}`);
      }
    }
    if (idx === 0) lines.push("$end");
  });
  return lines.join("\n") + "\n";
};

window.SilogenixWave = (function () {
  const esc = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function render(container, result, opts = {}) {
    if (!container) return;
    const allSignals = (result && result.signals ? result.signals : []).slice(0, opts.maxSignals || 16);
    const classifyGroup = (s) => {
      if (s.group) return s.group;
      const n = s.name.toLowerCase();
      if (/^(clk|pclk|wclk|rclk|aclk|bck|sck|scl|rst|reset|arst|preset|srst)|_clk$|_rst|_rst_n$/.test(n)) return "clk";
      return (s.width || 1) > 1 ? "bus" : "ctrl";
    };
    const timeline = (result && result.timeline) || [];
    if (!allSignals.length || !timeline.length || (timeline.length <= 1 && (result.endTime || 0) === 0)) {
      container.innerHTML = `<div class="gtkw-panel"><div class="gtkw-toolbar"><span class="gtkw-badge concept">NO MULTI-CYCLE TRACE</span></div><div style="padding:1rem;background:var(--wave-bg);color:var(--wave-muted);font-size:0.84rem;font-family:var(--mono);">No multi-cycle signal transitions recorded. Add <code>#delay</code> steps or clock toggles in the testbench to trace waveforms.</div></div>`;
      return;
    }

    const totalTime = Math.max(result.endTime || 0, timeline[timeline.length - 1].time || 0, 10);
    let zoom = opts.zoom || 1;
    let radix = opts.radix || "hex";
    let groupFilter = "all";
    const fmtBus = (val, width) => {
      if (typeof val === "string") return val.toUpperCase();
      const u = val >>> 0;
      if (radix === "bin") return "b" + u.toString(2).padStart(Math.min(width || 4, 16), "0");
      if (radix === "dec") return String(u);
      return "0x" + u.toString(16).toUpperCase();
    };
    let selectedSig = allSignals[0] ? allSignals[0].name : null;
    let cursorTime = typeof opts.cursorTime === "number" ? opts.cursorTime : (timeline[0].time || 0);
    const isIllustrative = Boolean(opts.illustrative);

    function draw() {
      const signals = groupFilter === "all" ? allSignals : allSignals.filter((s) => classifyGroup(s) === groupFilter);
      if (!signals.length) { groupFilter = "all"; return draw(); }
      const labelW = 112;
      const baseChartW = 540;
      const chartW = Math.round(baseChartW * zoom);
      const rowH = 34;
      const topPad = 24;
      const svgW = labelW + chartW + 18;
      const svgH = topPad + signals.length * rowH + 10;
      const xAt = (t) => labelW + (t / totalTime) * chartW;

      const ticks = Math.min(16, Math.max(6, Math.round(8 * zoom)));
      let gridSvg = "";
      for (let i = 0; i <= ticks; i++) {
        const t = Math.round((i / ticks) * totalTime);
        const x = xAt(t);
        gridSvg += `<line x1="${x.toFixed(1)}" y1="${topPad - 4}" x2="${x.toFixed(1)}" y2="${svgH - 6}" stroke="var(--wave-grid)" stroke-dasharray="3 3"/>`;
        gridSvg += `<text x="${x.toFixed(1)}" y="14" fill="var(--wave-muted)" font-size="9.5" text-anchor="middle">${t}ns</text>`;
      }

      let rowsSvg = "";
      signals.forEach((sig, rowIdx) => {
        const yTop = topPad + rowIdx * rowH;
        const yHigh = yTop + 6;
        const yLow = yTop + rowH - 7;
        const yMid = (yHigh + yLow) / 2;
        const isSel = sig.name === selectedSig;

        rowsSvg += `<rect class="gtkw-row-hit" data-sig="${esc(sig.name)}" x="0" y="${yTop}" width="${svgW}" height="${rowH}" fill="${isSel ? "var(--wave-sel-bg)" : (rowIdx % 2 === 0 ? "var(--wave-row-alt)" : "transparent")}" style="cursor:pointer;"/>`;
        if (isSel) {
          rowsSvg += `<rect x="0" y="${yTop}" width="3" height="${rowH}" fill="var(--wave-sel)"/>`;
        }
        rowsSvg += `<text class="gtkw-row-hit" data-sig="${esc(sig.name)}" x="8" y="${yMid + 3.5}" fill="${isSel ? "var(--wave-sel)" : "var(--wave-text)"}" font-size="10.5" font-weight="${isSel ? "700" : "600"}" style="cursor:pointer;">${esc(sig.name)}${sig.width > 1 ? `[${sig.width - 1}:0]` : ""}</text>`;

        if (sig.width === 1) {
          for (let i = 0; i < timeline.length; i++) {
            const rawVal = timeline[i].values[sig.name];
            const nextT = i + 1 < timeline.length ? timeline[i + 1].time : totalTime;
            const x1 = xAt(timeline[i].time);
            const x2 = xAt(nextT);
            const strVal = typeof rawVal === "string" ? rawVal.toUpperCase() : null;

            if (strVal === "X" || rawVal === "x") {
              rowsSvg += `<rect x="${x1.toFixed(1)}" y="${yHigh}" width="${Math.max(2, x2 - x1).toFixed(1)}" height="${yLow - yHigh}" fill="var(--wave-x-fill)" stroke="var(--wave-x)" stroke-width="1.3"/>`;
              if (x2 - x1 > 16) rowsSvg += `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${yMid + 3}" fill="var(--wave-x)" font-size="8.5" text-anchor="middle">X</text>`;
            } else if (strVal === "Z" || rawVal === "z") {
              rowsSvg += `<line x1="${x1.toFixed(1)}" y1="${yMid.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${yMid.toFixed(1)}" stroke="var(--wave-z)" stroke-width="2" stroke-dasharray="4 2"/>`;
              if (x2 - x1 > 16) rowsSvg += `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${yMid - 3}" fill="var(--wave-z-text)" font-size="8" text-anchor="middle">Z</text>`;
            } else {
              const bit = rawVal ? 1 : 0;
              const y = bit ? yHigh : yLow;
              const strokeCol = isSel ? "var(--wave-sel)" : (bit ? "var(--wave-hi)" : "var(--wave-lo)");
              if (bit && x2 > x1) {
                rowsSvg += `<rect x="${x1.toFixed(1)}" y="${yHigh}" width="${(x2 - x1).toFixed(1)}" height="${yLow - yHigh}" fill="var(--wave-hi-fill)"/>`;
              }
              rowsSvg += `<line x1="${x1.toFixed(1)}" y1="${y}" x2="${x2.toFixed(1)}" y2="${y}" stroke="${strokeCol}" stroke-width="${bit ? "2.1" : "1.8"}"/>`;
              if (i > 0) {
                const prevRaw = timeline[i - 1].values[sig.name];
                const prevBit = typeof prevRaw === "string" ? null : (prevRaw ? 1 : 0);
                if (prevBit !== null && prevBit !== bit) {
                  rowsSvg += `<line x1="${x1.toFixed(1)}" y1="${yHigh}" x2="${x1.toFixed(1)}" y2="${yLow}" stroke="${isSel ? "var(--wave-sel)" : "var(--wave-hi)"}" stroke-width="1.4"/>`;
                }
              }
            }
          }
        } else {
          for (let i = 0; i < timeline.length; i++) {
            const rawVal = timeline[i].values[sig.name];
            let endIdx = i;
            while (endIdx + 1 < timeline.length && timeline[endIdx + 1].values[sig.name] === rawVal) endIdx++;
            const nextT = endIdx + 1 < timeline.length ? timeline[endIdx + 1].time : totalTime;
            const x1 = xAt(timeline[i].time);
            const x2 = xAt(nextT);
            const w = Math.max(2, x2 - x1);
            const isX = typeof rawVal === "string" && /x/i.test(rawVal);
            const isZ = typeof rawVal === "string" && /z/i.test(rawVal);
            const strokeCol = isX ? "var(--wave-x)" : (isZ ? "var(--wave-z)" : (isSel ? "var(--wave-sel)" : "var(--wave-hi)"));
            const fillCol = isX ? "var(--wave-x-fill)" : (isZ ? "var(--wave-z-fill)" : "var(--wave-bus-fill)");
            const labelTxt = typeof rawVal === "string" ? rawVal.toUpperCase() : "0x" + ((rawVal ?? 0) >>> 0).toString(16).toUpperCase();
            rowsSvg += `<rect class="gtkw-row-hit" data-sig="${esc(sig.name)}" x="${x1.toFixed(1)}" y="${yHigh}" width="${w.toFixed(1)}" height="${yLow - yHigh}" rx="2.5" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.25" style="cursor:pointer;"/>`;
            if (w > 24) {
              rowsSvg += `<text class="gtkw-row-hit" data-sig="${esc(sig.name)}" x="${(x1 + w / 2).toFixed(1)}" y="${yMid + 3.5}" fill="var(--wave-text)" font-size="9.5" text-anchor="middle" style="cursor:pointer;">${esc(labelTxt)}</text>`;
            }
            i = endIdx;
          }
        }
      });

      const curX = xAt(cursorTime).toFixed(1);
      let curSnap = timeline[0];
      for (const pt of timeline) {
        if (pt.time <= cursorTime) curSnap = pt;
        else break;
      }
      const selObj = signals.find((s) => s.name === selectedSig) || signals[0];
      const selRaw = curSnap && selObj ? (curSnap.values[selObj.name] ?? 0) : 0;
      const selValStr = typeof selRaw === "string" ? selRaw.toUpperCase() : (selObj && selObj.width > 1 ? fmtBus(selRaw, selObj.width) : `${selRaw ? 1 : 0}`);

      container.innerHTML = `
        <div class="gtkw-panel">
          <div class="gtkw-toolbar">
            <span class="gtkw-badge ${isIllustrative ? "concept" : "live"}">
              <span class="dot ${isIllustrative ? "amber" : "green"}" style="width:7px;height:7px;"></span>
              ${isIllustrative ? "ILLUSTRATIVE WAVEFORM" : "LIVE SIMULATED OUTPUT"}
            </span>
            <div class="gtkw-controls">
              <select class="gtkw-btn" data-wave-radix aria-label="Waveform radix" title="Display radix">
                <option value="hex"${radix === "hex" ? " selected" : ""}>HEX</option>
                <option value="bin"${radix === "bin" ? " selected" : ""}>BIN</option>
                <option value="dec"${radix === "dec" ? " selected" : ""}>DEC</option>
              </select>
              <select class="gtkw-btn" data-wave-group aria-label="Signal group filter" title="Filter signal group">
                <option value="all"${groupFilter === "all" ? " selected" : ""}>All (${allSignals.length})</option>
                <option value="clk"${groupFilter === "clk" ? " selected" : ""}>Clk/Rst</option>
                <option value="ctrl"${groupFilter === "ctrl" ? " selected" : ""}>1-bit</option>
                <option value="bus"${groupFilter === "bus" ? " selected" : ""}>Buses</option>
              </select>
              <button type="button" class="gtkw-btn" data-wave-act="prev" title="Previous sample point">&larr; Edge</button>
              <button type="button" class="gtkw-btn" data-wave-act="next" title="Next sample point">Edge &rarr;</button>
              <button type="button" class="gtkw-btn" data-wave-act="zoom-out" title="Zoom out">-</button>
              <button type="button" class="gtkw-btn" data-wave-act="zoom-fit" title="Reset zoom">${Math.round(zoom * 100)}%</button>
              <button type="button" class="gtkw-btn" data-wave-act="zoom-in" title="Zoom in">+</button>
              ${!isIllustrative ? `<button type="button" class="gtkw-btn" data-wave-act="export-vcd" title="Export IEEE 1364 VCD">.VCD</button>` : ""}
            </div>
          </div>
          <div class="gtkw-scroll">
            <svg class="gtkw-svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" style="display:block;font-family:var(--mono);">
              <rect x="0" y="0" width="${svgW}" height="${svgH}" fill="var(--wave-bg)"/>
              <line x1="${labelW}" y1="0" x2="${labelW}" y2="${svgH}" stroke="var(--wave-divider)" stroke-width="1"/>
              ${gridSvg}
              ${rowsSvg}
              <line id="gtkw-cursor-line" x1="${curX}" y1="${topPad - 4}" x2="${curX}" y2="${svgH - 6}" stroke="var(--wave-sel)" stroke-width="1.35" stroke-dasharray="3 2"/>
            </svg>
          </div>
          <div class="gtkw-footer">
            <span id="gtkw-readout" style="color:var(--wave-sel);">Selected: ${esc(selObj ? selObj.name : "-")} = ${esc(selValStr)} @ ${Math.round(cursorTime)}ns</span>
            <div class="gtkw-legend">
              <span class="gtkw-leg-item"><span class="gtkw-swatch" style="background:var(--wave-hi);"></span>1 HIGH</span>
              <span class="gtkw-leg-item"><span class="gtkw-swatch" style="background:var(--wave-lo);"></span>0 LOW</span>
              <span class="gtkw-leg-item"><span class="gtkw-swatch" style="background:var(--wave-x);"></span>X</span>
              <span class="gtkw-leg-item"><span class="gtkw-swatch" style="background:var(--wave-z);"></span>Z</span>
              <span class="gtkw-leg-item"><span class="gtkw-swatch" style="background:var(--wave-sel);"></span>SEL</span>
            </div>
          </div>
        </div>`;

      container.querySelectorAll(".gtkw-row-hit").forEach((el) => {
        el.addEventListener("click", (ev) => {
          selectedSig = el.dataset.sig;
          const svgEl = container.querySelector(".gtkw-scroll svg");
          if (svgEl) {
            const rect = svgEl.getBoundingClientRect();
            const sx = (ev.clientX - rect.left) * (svgW / rect.width);
            if (sx >= labelW && sx <= labelW + chartW) {
              cursorTime = Math.max(0, Math.min(totalTime, ((sx - labelW) / chartW) * totalTime));
            }
          }
          draw();
        });
      });

      const svgEl = container.querySelector(".gtkw-scroll svg");
      const cursorLine = container.querySelector("#gtkw-cursor-line");
      const readoutEl = container.querySelector("#gtkw-readout");
      if (svgEl && cursorLine) {
        svgEl.addEventListener("mousemove", (ev) => {
          const rect = svgEl.getBoundingClientRect();
          const sx = (ev.clientX - rect.left) * (svgW / rect.width);
          if (sx < labelW || sx > labelW + chartW) return;
          const t = ((sx - labelW) / chartW) * totalTime;
          cursorLine.setAttribute("x1", sx.toFixed(1));
          cursorLine.setAttribute("x2", sx.toFixed(1));
          let snap = timeline[0];
          for (const pt of timeline) {
            if (pt.time <= t) snap = pt;
            else break;
          }
          if (snap) {
            const sObj = signals.find((s) => s.name === selectedSig) || signals[0];
            const sv = sObj ? (snap.values[sObj.name] ?? 0) : 0;
            if (readoutEl) readoutEl.textContent = `Selected: ${sObj ? sObj.name : "-"} = ${sv} @ ${Math.round(t)}ns (snap ${snap.time}ns)`;
            if (opts.onHoverText) {
              opts.onHoverText(`t=${Math.round(t)}ns (@${snap.time}ns): ` + signals.slice(0, 5).map((s) => `${s.name}=${snap.values[s.name] ?? 0}`).join("  "));
            }
          }
        });
        svgEl.addEventListener("mouseleave", () => {
          cursorLine.setAttribute("x1", xAt(cursorTime).toFixed(1));
          cursorLine.setAttribute("x2", xAt(cursorTime).toFixed(1));
          if (opts.onHoverText) opts.onHoverText("Hover or click signal row to inspect values");
        });
      }

      const rSel = container.querySelector("[data-wave-radix]");
      if (rSel) rSel.addEventListener("change", () => { radix = rSel.value; draw(); });
      const gSel = container.querySelector("[data-wave-group]");
      if (gSel) gSel.addEventListener("change", () => { groupFilter = gSel.value; draw(); });
      container.querySelectorAll("[data-wave-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.dataset.waveAct;
          if (act === "zoom-in") zoom = Math.min(3, +(zoom * 1.4).toFixed(2));
          else if (act === "zoom-out") zoom = Math.max(0.6, +(zoom / 1.4).toFixed(2));
          else if (act === "zoom-fit") zoom = 1;
          else if (act === "next") {
            const nextPt = timeline.find((p) => p.time > cursorTime + 0.5);
            cursorTime = nextPt ? nextPt.time : timeline[timeline.length - 1].time;
          } else if (act === "export-vcd" && window.SilogenixExportVCD) {
            const vcd = window.SilogenixExportVCD(result, result.dutName || "wave");
            if (vcd) {
              const b = new Blob([vcd], { type: "text/plain" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(b);
              a.download = `${result.dutName || "wave"}.vcd`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1500);
            }
            return;
          } else if (act === "prev") {
            const prevPts = timeline.filter((p) => p.time < cursorTime - 0.5);
            cursorTime = prevPts.length ? prevPts[prevPts.length - 1].time : timeline[0].time;
          }
          draw();
        });
      });
    }

    container._vxWaveSetTime = function (t) {
      cursorTime = Math.max(0, Math.min(totalTime, Number(t) || 0));
      draw();
    };
    draw();
  }

  return { render };
})();

// Shared Specification Document Renderer (Left Searchable Contents + Right Expandable Spec Sheet)
window.SilogenixRenderSpecDoc = function (mountEl, config) {
  if (!mountEl || !config || !Array.isArray(config.categories)) return null;
  const uid = "spec_" + Math.random().toString(36).slice(2, 8);
  const allItems = [];
  config.categories.forEach((cat) => {
    cat.items.forEach((item) => allItems.push({ ...item, catTitle: cat.title }));
  });
  if (!allItems.length) return null;

  let activeIdx = 0;
  mountEl.innerHTML = `
    <div class="spec-doc-shell">
      <aside class="spec-nav" aria-label="Specification document contents">
        <div style="margin-bottom:0.65rem;">
          <input type="search" id="${uid}_search" class="text-input" placeholder="${config.searchPlaceholder || "Search sections & specs..."}" aria-label="Search specification sections" />
        </div>
        <div id="${uid}_tree" class="doc-nav-tree"></div>
      </aside>
      <div class="spec-body">
        <div class="pd-topic-head">
          <div>
            <span id="${uid}_badge" class="tag">Specification</span>
            <h3 id="${uid}_title" style="margin:0.3rem 0 0;"></h3>
          </div>
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center;">
            <button type="button" id="${uid}_prev" class="btn btn-sm btn-ghost">&larr; Prev</button>
            <button type="button" id="${uid}_next" class="btn btn-sm btn-ghost">Next &rarr;</button>
          </div>
        </div>
        <div id="${uid}_content"></div>
      </div>
    </div>`;

  const searchEl = document.getElementById(`${uid}_search`);
  const treeEl = document.getElementById(`${uid}_tree`);
  const badgeEl = document.getElementById(`${uid}_badge`);
  const titleEl = document.getElementById(`${uid}_title`);
  const contentEl = document.getElementById(`${uid}_content`);
  const prevBtn = document.getElementById(`${uid}_prev`);
  const nextBtn = document.getElementById(`${uid}_next`);

  function renderTree(q = "") {
    const query = q.trim().toLowerCase();
    treeEl.innerHTML = config.categories.map((cat) => {
      const matched = cat.items.filter((it) => !query || `${cat.title} ${it.title} ${it.summary || ""} ${it.badge || ""}`.toLowerCase().includes(query));
      if (!matched.length) return "";
      const isOpen = query ? true : (cat.open !== false);
      return `
        <details class="doc-cat-group" ${isOpen ? "open" : ""}>
          <summary class="doc-cat-summary">${cat.title} <span class="doc-cat-count">${matched.length}</span></summary>
          <div class="doc-cat-items">
            ${matched.map((it) => {
              const idx = allItems.findIndex((x) => x.id === it.id);
              return `<button type="button" class="lp-add-btn vp-select-btn doc-topic-btn${idx === activeIdx ? " active" : ""}" data-spec-idx="${idx}">${it.title}</button>`;
            }).join("")}
          </div>
        </details>`;
    }).join("") || `<p style="font-size:0.8rem;color:var(--muted);padding:0.4rem;">No matching sections found.</p>`;

    treeEl.querySelectorAll("[data-spec-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIdx = parseInt(btn.dataset.specIdx, 10) || 0;
        renderDoc();
      });
    });
  }

  function renderDoc() {
    const it = allItems[activeIdx] || allItems[0];
    badgeEl.textContent = `${it.catTitle}${it.badge ? " • " + it.badge : ""}`;
    titleEl.textContent = it.title;

    let html = it.summary ? `<p style="margin:0.75rem 0;font-weight:500;">${it.summary}</p>` : "";
    if (Array.isArray(it.sections)) {
      html += it.sections.map((sec, sIdx) => `
        <details class="spec-subsec" ${sec.open !== false || sIdx === 0 ? "open" : ""}>
          <summary>${sec.heading}</summary>
          <div class="spec-subsec-inner">${sec.html}</div>
        </details>`).join("");
    } else if (it.html) {
      html += `<div class="spec-subsec-inner" style="padding:0.75rem 0 0;">${it.html}</div>`;
    }
    contentEl.innerHTML = html;

    if (window.SilogenixHighlightStaticRtl) window.SilogenixHighlightStaticRtl(contentEl);
    if (it.wave && window.SilogenixWave) {
      const waveHost = contentEl.querySelector("[data-spec-wave]");
      if (waveHost) window.SilogenixWave.render(waveHost, it.wave, { illustrative: true, maxSignals: 8 });
    }
    if (typeof config.onRenderItem === "function") config.onRenderItem(it, contentEl);

    prevBtn.disabled = activeIdx <= 0;
    nextBtn.disabled = activeIdx >= allItems.length - 1;
    treeEl.querySelectorAll("[data-spec-idx]").forEach((b) => {
      const act = parseInt(b.dataset.specIdx, 10) === activeIdx;
      b.classList.toggle("active", act);
      if (act) {
        const d = b.closest("details");
        if (d) d.open = true;
      }
    });
  }

  prevBtn.addEventListener("click", () => { if (activeIdx > 0) { activeIdx--; renderDoc(); } });
  nextBtn.addEventListener("click", () => { if (activeIdx < allItems.length - 1) { activeIdx++; renderDoc(); } });
  searchEl.addEventListener("input", () => renderTree(searchEl.value));

  renderTree();
  renderDoc();
  return { selectById: (id) => { const idx = allItems.findIndex((x) => x.id === id); if (idx >= 0) { activeIdx = idx; renderDoc(); } } };
};

// Shared SVG Fluid-Conduit Pipe Renderer (used on Homepage Flow & 16-Stage ASIC Flow)
window.SilogenixRenderPipes = function (wrap, svgEl, selector, activeIdx) {
  if (!wrap || !svgEl) return;
  const nodes = Array.from(wrap.querySelectorAll(selector));
  if (!nodes.length) return;
  const wr = wrap.getBoundingClientRect();
  const w = Math.max(100, wr.width);
  const h = Math.max(60, wr.height);
  svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);

  const shells = [];
  const cores = [];
  const streams = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i].getBoundingClientRect();
    const b = nodes[i + 1].getBoundingClientRect();
    const axR = a.right - wr.left;
    const ayM = a.top - wr.top + a.height / 2;
    const ayB = a.bottom - wr.top;
    const bxL = b.left - wr.left;
    const byT = b.top - wr.top;
    const byM = b.top - wr.top + b.height / 2;

    let d = "";
    if (Math.abs(a.top - b.top) < 22) {
      d = `M ${axR.toFixed(1)} ${ayM.toFixed(1)} L ${bxL.toFixed(1)} ${byM.toFixed(1)}`;
    } else {
      const yGap = ((ayB + byT) / 2).toFixed(1);
      const exitX = Math.min(w - 4, axR + 10).toFixed(1);
      const enterX = Math.max(4, bxL - 10).toFixed(1);
      d = `M ${axR.toFixed(1)} ${ayM.toFixed(1)} L ${exitX} ${ayM.toFixed(1)} L ${exitX} ${yGap} L ${enterX} ${yGap} L ${enterX} ${byM.toFixed(1)} L ${bxL.toFixed(1)} ${byM.toFixed(1)}`;
    }

    const active = typeof activeIdx === "number" ? i < activeIdx : true;
    shells.push(`<path class="asic-pipe-shell" d="${d}"/>`);
    cores.push(`<path class="asic-pipe-core" d="${d}"/>`);
    streams.push(`<path class="${active ? "asic-pipe-stream" : "asic-pipe-stream downstream"}" d="${d}"/>`);
  }
  svgEl.innerHTML = shells.join("") + cores.join("") + streams.join("");
};

(function initHomepageFlowPipes() {
  const wrap = document.getElementById("home-flow-wrap");
  const svg = document.getElementById("home-flow-pipes");
  if (!wrap || !svg) return;
  const redraw = () => window.SilogenixRenderPipes(wrap, svg, ".asic-stage-pill", 6);
  redraw();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(redraw).observe(wrap);
  window.addEventListener("resize", redraw);
})();

(function initCollapsibleWorkspaceSidebar() {
  const ws = document.querySelector(".lp-workspace");
  const labControls = document.querySelector(".lab-header .lab-controls");
  if (!ws || !labControls) return;
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "ws-sidebar-toggle";
  toggle.setAttribute("aria-expanded", "true");
  toggle.textContent = "Hide Sidebar";
  toggle.addEventListener("click", () => {
    const collapsed = ws.classList.toggle("sidebar-collapsed");
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.textContent = collapsed ? "Show Sidebar" : "Hide Sidebar";
    if (!collapsed && ws.dataset.savedCols) {
      ws.style.gridTemplateColumns = ws.dataset.savedCols;
    }
  });
  labControls.insertBefore(toggle, labControls.firstChild);
})();

// --- Universal Interactive Panel Width Resizer across Silogenix Workspaces & 2-Column Grids ---
(function initResizableSplitters() {
  const containers = document.querySelectorAll(".lp-workspace, .editor-grid, .results-grid, .grid-2");
  containers.forEach((grid) => {
    const kids = Array.from(grid.children).filter((el) => !el.classList.contains("vx-col-splitter"));
    if (kids.length !== 2) return;

    const isSidebarLayout = grid.classList.contains("lp-workspace");
    const splitter = document.createElement("div");
    splitter.className = "vx-col-splitter";
    splitter.setAttribute("role", "separator");
    splitter.setAttribute("aria-orientation", "vertical");
    splitter.title = "Drag to adjust panel width (double-click to reset)";
    grid.insertBefore(splitter, kids[1]);

    const applyDefault = () => {
      if (isSidebarLayout) {
        const cols = "250px 8px minmax(0, 1fr)";
        grid.style.gridTemplateColumns = cols;
        grid.dataset.savedCols = cols;
      } else {
        grid.style.gridTemplateColumns = "minmax(0, 1fr) 8px minmax(0, 1fr)";
      }
      grid.style.columnGap = "0.35rem";
    };
    applyDefault();

    splitter.addEventListener("dblclick", applyDefault);

    splitter.addEventListener("pointerdown", (e) => {
      if (window.innerWidth <= 960) return;
      e.preventDefault();
      splitter.setPointerCapture(e.pointerId);
      splitter.classList.add("dragging");
      document.body.classList.add("vx-resizing");
      const rect = grid.getBoundingClientRect();

      const onMove = (ev) => {
        const dx = ev.clientX - rect.left;
        if (isSidebarLayout) {
          const leftPx = Math.max(190, Math.min(rect.width * 0.48, Math.round(dx)));
          const cols = `${leftPx}px 8px minmax(0, 1fr)`;
          grid.style.gridTemplateColumns = cols;
          grid.dataset.savedCols = cols;
        } else {
          const pct = Math.max(22, Math.min(78, (dx / rect.width) * 100));
          grid.style.gridTemplateColumns = `minmax(0, ${pct.toFixed(1)}fr) 8px minmax(0, ${(100 - pct).toFixed(1)}fr)`;
        }
      };

      const onUp = () => {
        splitter.classList.remove("dragging");
        document.body.classList.remove("vx-resizing");
        splitter.removeEventListener("pointermove", onMove);
        splitter.removeEventListener("pointerup", onUp);
        splitter.removeEventListener("pointercancel", onUp);
      };

      splitter.addEventListener("pointermove", onMove);
      splitter.addEventListener("pointerup", onUp);
      splitter.addEventListener("pointercancel", onUp);
    });
  });
})();

// --- Visual SVG Block Diagrams for Verilog Play ---
const DIAGRAMS = {
  full_adder: {
    label: "1-Bit Full Adder Schematic",
    svg: `<svg viewBox="0 0 400 190" width="100%" style="max-width:400px;font-family:ui-monospace,Menlo,monospace;">
      <text x="12" y="34" fill="#38bdf8" font-size="11.5" font-weight="700">a</text>
      <text x="12" y="60" fill="#38bdf8" font-size="11.5" font-weight="700">b</text>
      <text x="12" y="138" fill="#38bdf8" font-size="11.5" font-weight="700">cin</text>

      <!-- Input wires & taps -->
      <line x1="28" y1="30" x2="94" y2="30" stroke="#38bdf8" stroke-width="1.8"/>
      <line x1="28" y1="56" x2="94" y2="56" stroke="#38bdf8" stroke-width="1.8"/>
      <line x1="56" y1="30" x2="56" y2="144" stroke="#38bdf8" stroke-width="1.5"/>
      <circle cx="56" cy="30" r="2.6" fill="#38bdf8"/>
      <line x1="56" y1="144" x2="104" y2="144" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="72" y1="56" x2="72" y2="164" stroke="#38bdf8" stroke-width="1.5"/>
      <circle cx="72" cy="56" r="2.6" fill="#38bdf8"/>
      <line x1="72" y1="164" x2="104" y2="164" stroke="#38bdf8" stroke-width="1.5"/>

      <!-- XOR1 (a ^ b) -->
      <path d="M 90 19 Q 100 43 90 67" fill="none" stroke="#a78bfa" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M 97 19 Q 107 43 97 67 L 118 67 Q 138 67 148 43 Q 138 19 118 19 Z" fill="#111b2e" stroke="#a78bfa" stroke-width="1.8"/>
      <text x="121" y="47" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">XOR1</text>

      <!-- XOR1 -> XOR2 & AND2 -->
      <line x1="148" y1="43" x2="212" y2="43" stroke="#94a3b8" stroke-width="1.7"/>
      <circle cx="172" cy="43" r="2.6" fill="#94a3b8"/>
      <line x1="172" y1="43" x2="172" y2="96" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="172" y1="96" x2="206" y2="96" stroke="#94a3b8" stroke-width="1.5"/>

      <!-- cin -> XOR2 & AND2 -->
      <line x1="38" y1="134" x2="188" y2="134" stroke="#38bdf8" stroke-width="1.6"/>
      <circle cx="188" cy="134" r="2.6" fill="#38bdf8"/>
      <line x1="188" y1="134" x2="188" y2="69" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="188" y1="69" x2="212" y2="69" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="188" y1="116" x2="206" y2="116" stroke="#38bdf8" stroke-width="1.5"/>

      <!-- XOR2 -> sum -->
      <path d="M 208 32 Q 218 56 208 80" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M 215 32 Q 225 56 215 80 L 236 80 Q 256 80 266 56 Q 256 32 236 32 Z" fill="#111b2e" stroke="#4ade80" stroke-width="1.8"/>
      <text x="239" y="60" fill="#dcfce7" font-size="9" text-anchor="middle" font-weight="700">XOR2</text>
      <line x1="266" y1="56" x2="352" y2="56" stroke="#4ade80" stroke-width="2"/>
      <text x="358" y="60" fill="#4ade80" font-size="11.5" font-weight="700">sum</text>

      <!-- AND1 (a & b) -->
      <path d="M 104 134 L 128 134 A 20 20 0 0 1 128 174 L 104 174 Z" fill="#111b2e" stroke="#38bdf8" stroke-width="1.7"/>
      <text x="124" y="157" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">AND</text>

      <!-- AND2 (xor1 & cin) -->
      <path d="M 206 86 L 230 86 A 20 20 0 0 1 230 126 L 206 126 Z" fill="#111b2e" stroke="#38bdf8" stroke-width="1.7"/>
      <text x="226" y="109" fill="#e2e8f0" font-size="8.5" text-anchor="middle" font-weight="700">AND</text>

      <!-- AND1 & AND2 -> OR -> cout -->
      <line x1="250" y1="106" x2="274" y2="106" stroke="#94a3b8" stroke-width="1.6"/>
      <line x1="274" y1="106" x2="274" y2="122" stroke="#94a3b8" stroke-width="1.6"/>
      <line x1="274" y1="122" x2="292" y2="122" stroke="#94a3b8" stroke-width="1.6"/>
      <line x1="148" y1="154" x2="274" y2="154" stroke="#94a3b8" stroke-width="1.6"/>
      <line x1="274" y1="154" x2="274" y2="144" stroke="#94a3b8" stroke-width="1.6"/>
      <line x1="274" y1="144" x2="292" y2="144" stroke="#94a3b8" stroke-width="1.6"/>

      <path d="M 288 111 Q 299 133 288 155 L 310 155 Q 332 155 344 133 Q 332 111 310 111 Z" fill="#111b2e" stroke="#f59e0b" stroke-width="1.8"/>
      <text x="315" y="136" fill="#fde68a" font-size="9" text-anchor="middle" font-weight="700">OR</text>
      <line x1="344" y1="133" x2="352" y2="133" stroke="#4ade80" stroke-width="2"/>
      <text x="358" y="137" fill="#4ade80" font-size="11.5" font-weight="700">cout</text>
    </svg>`
  },
  half_adder: {
    label: "1-Bit Half Adder Schematic",
    svg: `<svg viewBox="0 0 360 165" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <text x="16" y="42" fill="#38bdf8" font-size="12" font-weight="700">a</text>
      <text x="16" y="122" fill="#38bdf8" font-size="12" font-weight="700">b</text>
      <line x1="34" y1="38" x2="124" y2="38" stroke="#38bdf8" stroke-width="1.8"/>
      <line x1="34" y1="118" x2="124" y2="118" stroke="#38bdf8" stroke-width="1.8"/>
      <circle cx="74" cy="38" r="2.8" fill="#38bdf8"/>
      <line x1="74" y1="38" x2="74" y2="100" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="74" y1="100" x2="128" y2="100" stroke="#38bdf8" stroke-width="1.5"/>
      <circle cx="94" cy="118" r="2.8" fill="#38bdf8"/>
      <line x1="94" y1="118" x2="94" y2="62" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="94" y1="62" x2="124" y2="62" stroke="#38bdf8" stroke-width="1.5"/>

      <!-- XOR Gate -->
      <path d="M 118 24 Q 132 50 118 76" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round"/>
      <path d="M 127 24 Q 141 50 127 76 L 154 76 Q 182 76 196 50 Q 182 24 154 24 Z" fill="#111b2e" stroke="#4ade80" stroke-width="2"/>
      <text x="160" y="54" fill="#dcfce7" font-size="10.5" text-anchor="middle" font-weight="700">XOR</text>

      <!-- AND Gate -->
      <path d="M 128 88 L 160 88 A 24 24 0 0 1 160 136 L 128 136 Z" fill="#111b2e" stroke="#f59e0b" stroke-width="2"/>
      <text x="155" y="116" fill="#fde68a" font-size="10.5" text-anchor="middle" font-weight="700">AND</text>

      <line x1="196" y1="50" x2="288" y2="50" stroke="#4ade80" stroke-width="2"/>
      <line x1="184" y1="112" x2="288" y2="112" stroke="#4ade80" stroke-width="2"/>
      <text x="296" y="54" fill="#4ade80" font-size="12" font-weight="700">sum</text>
      <text x="296" y="116" fill="#4ade80" font-size="12" font-weight="700">carry</text>
    </svg>`
  },
  logic_gates: {
    label: "Basic & Universal Gate Symbols",
    svg: `<svg viewBox="0 0 380 218" width="100%" style="max-width:380px;font-family:ui-monospace,Menlo,monospace;">
      <text x="10" y="112" fill="#38bdf8" font-size="12" font-weight="700">a, b</text>
      <line x1="44" y1="108" x2="78" y2="108" stroke="#38bdf8" stroke-width="2"/>
      <line x1="78" y1="22" x2="78" y2="194" stroke="#38bdf8" stroke-width="1.8"/>

      <!-- Row 1: AND -->
      <line x1="78" y1="22" x2="128" y2="22" stroke="#38bdf8" stroke-width="1.6"/>
      <path d="M 128 8 L 156 8 A 14 14 0 0 1 156 36 L 128 36 Z" fill="#111b2e" stroke="#38bdf8" stroke-width="1.8"/>
      <text x="148" y="26" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">AND</text>
      <line x1="170" y1="22" x2="270" y2="22" stroke="#4ade80" stroke-width="1.8"/>
      <text x="278" y="26" fill="#4ade80" font-size="11" font-weight="700">y_and</text>

      <!-- Row 2: OR -->
      <line x1="78" y1="65" x2="130" y2="65" stroke="#38bdf8" stroke-width="1.6"/>
      <path d="M 126 51 Q 136 65 126 79 L 148 79 Q 168 79 178 65 Q 168 51 148 51 Z" fill="#111b2e" stroke="#38bdf8" stroke-width="1.8"/>
      <text x="151" y="69" fill="#e2e8f0" font-size="9.5" text-anchor="middle" font-weight="700">OR</text>
      <line x1="178" y1="65" x2="270" y2="65" stroke="#4ade80" stroke-width="1.8"/>
      <text x="278" y="69" fill="#4ade80" font-size="11" font-weight="700">y_or</text>

      <!-- Row 3: XOR -->
      <line x1="78" y1="108" x2="124" y2="108" stroke="#38bdf8" stroke-width="1.6"/>
      <path d="M 120 94 Q 130 108 120 122" fill="none" stroke="#a78bfa" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M 127 94 Q 137 108 127 122 L 149 122 Q 169 122 179 108 Q 169 94 149 94 Z" fill="#111b2e" stroke="#a78bfa" stroke-width="1.8"/>
      <text x="152" y="112" fill="#e2e8f0" font-size="9" text-anchor="middle" font-weight="700">XOR</text>
      <line x1="179" y1="108" x2="270" y2="108" stroke="#4ade80" stroke-width="1.8"/>
      <text x="278" y="112" fill="#4ade80" font-size="11" font-weight="700">y_xor</text>

      <!-- Row 4: NAND -->
      <line x1="78" y1="151" x2="128" y2="151" stroke="#38bdf8" stroke-width="1.6"/>
      <path d="M 128 137 L 156 137 A 14 14 0 0 1 156 165 L 128 165 Z" fill="#111b2e" stroke="#f59e0b" stroke-width="1.8"/>
      <circle cx="176" cy="151" r="4.5" fill="#111b2e" stroke="#f59e0b" stroke-width="1.8"/>
      <text x="147" y="155" fill="#fde68a" font-size="9" text-anchor="middle" font-weight="700">NAND</text>
      <line x1="181" y1="151" x2="270" y2="151" stroke="#4ade80" stroke-width="1.8"/>
      <text x="278" y="155" fill="#4ade80" font-size="11" font-weight="700">y_nand</text>

      <!-- Row 5: NOR -->
      <line x1="78" y1="194" x2="130" y2="194" stroke="#38bdf8" stroke-width="1.6"/>
      <path d="M 126 180 Q 136 194 126 208 L 148 208 Q 168 208 178 194 Q 168 180 148 180 Z" fill="#111b2e" stroke="#f59e0b" stroke-width="1.8"/>
      <circle cx="184" cy="194" r="4.5" fill="#111b2e" stroke="#f59e0b" stroke-width="1.8"/>
      <text x="151" y="198" fill="#fde68a" font-size="9" text-anchor="middle" font-weight="700">NOR</text>
      <line x1="189" y1="194" x2="270" y2="194" stroke="#4ade80" stroke-width="1.8"/>
      <text x="278" y="198" fill="#4ade80" font-size="11" font-weight="700">y_nor</text>
    </svg>`
  },
  dff: {
    label: "Edge-Triggered D Flip-Flop",
    svg: `<svg viewBox="0 0 360 175" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="118" y="34" width="124" height="106" rx="10" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>
      <text x="134" y="62" fill="#94a3b8" font-size="12" font-weight="700">D</text>
      <text x="220" y="62" fill="#4ade80" font-size="12" font-weight="700">Q</text>
      <text x="180" y="92" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">D-FF</text>
      <text x="180" y="109" fill="#94a3b8" font-size="10" text-anchor="middle">posedge clk</text>
      <polygon points="118,110 132,118 118,126" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
      <line x1="56" y1="58" x2="118" y2="58" stroke="#38bdf8" stroke-width="2"/>
      <text x="34" y="62" fill="#38bdf8" font-size="12" font-weight="700">d</text>
      <line x1="56" y1="118" x2="118" y2="118" stroke="#f59e0b" stroke-width="2"/>
      <text x="20" y="122" fill="#f59e0b" font-size="12" font-weight="700">clk</text>
      <line x1="180" y1="12" x2="180" y2="34" stroke="#a78bfa" stroke-width="1.8"/>
      <text x="188" y="22" fill="#a78bfa" font-size="11" font-weight="700">rst</text>
      <line x1="242" y1="58" x2="304" y2="58" stroke="#4ade80" stroke-width="2"/>
      <text x="312" y="62" fill="#4ade80" font-size="12" font-weight="700">q</text>
    </svg>`
  },
  mux2: {
    label: "4-Bit 2:1 Multiplexer",
    svg: `<svg viewBox="0 0 360 175" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <polygon points="130,26 230,48 230,124 130,146" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>
      <text x="144" y="62" fill="#94a3b8" font-size="11" font-weight="700">0</text>
      <text x="144" y="116" fill="#94a3b8" font-size="11" font-weight="700">1</text>
      <text x="184" y="90" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">MUX</text>
      <line x1="58" y1="58" x2="130" y2="58" stroke="#38bdf8" stroke-width="2"/>
      <text x="14" y="62" fill="#38bdf8" font-size="11.5" font-weight="700">d0[3:0]</text>
      <line x1="58" y1="112" x2="130" y2="112" stroke="#38bdf8" stroke-width="2"/>
      <text x="14" y="116" fill="#38bdf8" font-size="11.5" font-weight="700">d1[3:0]</text>
      <line x1="180" y1="136" x2="180" y2="162" stroke="#f59e0b" stroke-width="2"/>
      <text x="188" y="162" fill="#f59e0b" font-size="12" font-weight="700">sel</text>
      <line x1="230" y1="86" x2="294" y2="86" stroke="#4ade80" stroke-width="2"/>
      <text x="300" y="90" fill="#4ade80" font-size="11.5" font-weight="700">y[3:0]</text>
    </svg>`
  },
  counter4: {
    label: "4-Bit Synchronous Counter",
    svg: `<svg viewBox="0 0 380 175" width="100%" style="max-width:380px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="78" y="46" width="76" height="48" rx="8" fill="#111b2e" stroke="#a78bfa" stroke-width="1.6"/>
      <text x="116" y="74" fill="#e2e8f0" font-size="12" text-anchor="middle" font-weight="700">+ 1</text>
      <rect x="190" y="38" width="96" height="72" rx="8" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>
      <text x="238" y="70" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">REG [3:0]</text>
      <text x="238" y="88" fill="#f59e0b" font-size="10" text-anchor="middle">en / rst</text>
      <line x1="154" y1="70" x2="190" y2="70" stroke="#38bdf8" stroke-width="2"/>
      <line x1="286" y1="70" x2="340" y2="70" stroke="#4ade80" stroke-width="2"/>
      <text x="312" y="60" fill="#4ade80" font-size="11" font-weight="700">count</text>
      <path d="M 308 70 L 308 136 L 52 136 L 52 70 L 78 70" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4 2"/>
      <line x1="215" y1="110" x2="215" y2="148" stroke="#f59e0b" stroke-width="1.8"/>
      <text x="200" y="162" fill="#f59e0b" font-size="11" font-weight="700">clk</text>
      <line x1="255" y1="110" x2="255" y2="148" stroke="#a78bfa" stroke-width="1.8"/>
      <text x="245" y="162" fill="#a78bfa" font-size="11" font-weight="700">rst/en</text>
    </svg>`
  },
  jk_ff: {
    label: "Edge-Triggered JK Flip-Flop",
    svg: `<svg viewBox="0 0 360 175" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="118" y="28" width="124" height="118" rx="10" fill="#111b2e" stroke="#a78bfa" stroke-width="2"/>
      <text x="134" y="56" fill="#94a3b8" font-size="12" font-weight="700">J</text>
      <text x="134" y="126" fill="#94a3b8" font-size="12" font-weight="700">K</text>
      <text x="220" y="62" fill="#4ade80" font-size="12" font-weight="700">Q</text>
      <text x="180" y="92" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">JK-FF</text>
      <polygon points="118,80 132,88 118,96" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
      <line x1="56" y1="52" x2="118" y2="52" stroke="#38bdf8" stroke-width="2"/>
      <text x="34" y="56" fill="#38bdf8" font-size="12" font-weight="700">j</text>
      <line x1="56" y1="88" x2="118" y2="88" stroke="#f59e0b" stroke-width="2"/>
      <text x="20" y="92" fill="#f59e0b" font-size="12" font-weight="700">clk</text>
      <line x1="56" y1="122" x2="118" y2="122" stroke="#38bdf8" stroke-width="2"/>
      <text x="34" y="126" fill="#38bdf8" font-size="12" font-weight="700">k</text>
      <line x1="242" y1="58" x2="304" y2="58" stroke="#4ade80" stroke-width="2"/>
      <text x="312" y="62" fill="#4ade80" font-size="12" font-weight="700">q</text>
    </svg>`
  }
};

// --- Verilog Play (runs on verilog-play.html) ---
const PRESETS = {
  full_adder: {
    title: "Full Adder",
    desc: "3-input combinational adder generating sum and carry-out.",
    rtlFile: "full_adder.v",
    tbFile: "tb_full_adder.v",
    rtl: `module full_adder (
  input  wire a,
  input  wire b,
  input  wire cin,
  output wire sum,
  output wire cout
);
  // Try editing the equations or using: assign {cout, sum} = a + b + cin;
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule`,
    tb: `module tb_full_adder;
  reg a;
  reg b;
  reg cin;
  wire sum;
  wire cout;

  full_adder dut (
    .a(a),
    .b(b),
    .cin(cin),
    .sum(sum),
    .cout(cout)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b cin=%b -> sum=%b cout=%b", $time, a, b, cin, sum, cout);
    a = 0; b = 0; cin = 0;
    #10 a = 0; b = 0; cin = 1;
    #10 a = 0; b = 1; cin = 0;
    #10 a = 0; b = 1; cin = 1;
    #10 a = 1; b = 0; cin = 0;
    #10 a = 1; b = 0; cin = 1;
    #10 a = 1; b = 1; cin = 0;
    #10 a = 1; b = 1; cin = 1;
    #10 $finish;
  end
endmodule`
  },
  half_adder: {
    title: "Half Adder",
    desc: "2-input combinational adder computing sum (XOR) and carry (AND).",
    rtlFile: "half_adder.v",
    tbFile: "tb_half_adder.v",
    rtl: `module half_adder (
  input  wire a,
  input  wire b,
  output wire sum,
  output wire carry
);
  assign sum   = a ^ b;
  assign carry = a & b;
endmodule`,
    tb: `module tb_half_adder;
  reg a;
  reg b;
  wire sum;
  wire carry;

  half_adder dut (
    .a(a),
    .b(b),
    .sum(sum),
    .carry(carry)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> sum=%b carry=%b", $time, a, b, sum, carry);
    a = 0; b = 0;
    #10 a = 0; b = 1;
    #10 a = 1; b = 0;
    #10 a = 1; b = 1;
    #10 $finish;
  end
endmodule`
  },
  logic_gates: {
    title: "Basic Gate Logics",
    desc: "AND, OR, XOR, NAND, and NOR gates evaluated across all 2-bit inputs.",
    rtlFile: "logic_gates.v",
    tbFile: "tb_logic_gates.v",
    rtl: `module logic_gates (
  input  wire a,
  input  wire b,
  output wire y_and,
  output wire y_or,
  output wire y_xor,
  output wire y_nand,
  output wire y_nor
);
  assign y_and  = a & b;
  assign y_or   = a | b;
  assign y_xor  = a ^ b;
  assign y_nand = ~(a & b);
  assign y_nor  = ~(a | b);
endmodule`,
    tb: `module tb_logic_gates;
  reg a;
  reg b;
  wire y_and, y_or, y_xor, y_nand, y_nor;

  logic_gates dut (
    .a(a),
    .b(b),
    .y_and(y_and),
    .y_or(y_or),
    .y_xor(y_xor),
    .y_nand(y_nand),
    .y_nor(y_nor)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> AND=%b OR=%b XOR=%b NAND=%b NOR=%b",
             $time, a, b, y_and, y_or, y_xor, y_nand, y_nor);
    a = 0; b = 0;
    #10 a = 0; b = 1;
    #10 a = 1; b = 0;
    #10 a = 1; b = 1;
    #10 $finish;
  end
endmodule`
  },
  dff: {
    title: "D Flip-Flop (Flop Logic)",
    desc: "Positive-edge-triggered D flip-flop with synchronous active-high reset.",
    rtlFile: "dff_sync.v",
    tbFile: "tb_dff_sync.v",
    rtl: `module dff_sync (
  input  wire clk,
  input  wire rst,
  input  wire d,
  output reg  q
);
  // Try changing to: always @(posedge clk or posedge rst) for async reset
  always @(posedge clk) begin
    if (rst)
      q <= 1'b0;
    else
      q <= d;
  end
endmodule`,
    tb: `module tb_dff_sync;
  reg clk;
  reg rst;
  reg d;
  wire q;

  dff_sync dut (
    .clk(clk),
    .rst(rst),
    .d(d),
    .q(q)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | clk=%b rst=%b d=%b -> q=%b", $time, clk, rst, d, q);
    clk = 0; rst = 1; d = 0;
    #12 rst = 0; d = 1;
    #20 d = 0;
    #20 d = 1;
    #15 $finish;
  end
endmodule`
  },
  mux2: {
    title: "2:1 Multiplexer",
    desc: "4-bit 2-to-1 multiplexer selecting between d0 and d1 using sel.",
    rtlFile: "mux2.v",
    tbFile: "tb_mux2.v",
    rtl: `module mux2 (
  input  wire [3:0] d0,
  input  wire [3:0] d1,
  input  wire sel,
  output wire [3:0] y
);
  assign y = sel ? d1 : d0;
endmodule`,
    tb: `module tb_mux2;
  reg [3:0] d0;
  reg [3:0] d1;
  reg sel;
  wire [3:0] y;

  mux2 dut (
    .d0(d0),
    .d1(d1),
    .sel(sel),
    .y(y)
  );

  initial begin
    $monitor("t=%0t ns | sel=%b d0=%h d1=%h -> y=%h", $time, sel, d0, d1, y);
    d0 = 4'h3; d1 = 4'hA; sel = 0;
    #10 sel = 1;
    #10 d1 = 4'hE;
    #10 sel = 0; d0 = 4'h7;
    #10 $finish;
  end
endmodule`
  },
  counter4: {
    title: "4-Bit Up-Counter",
    desc: "Sequential 4-bit counter with asynchronous reset and clock enable.",
    rtlFile: "counter4.v",
    tbFile: "tb_counter4.v",
    rtl: `module counter4 (
  input  wire clk,
  input  wire rst,
  input  wire en,
  output reg [3:0] count
);
  // Synchronous increment with asynchronous active-high reset
  always @(posedge clk or posedge rst) begin
    if (rst)
      count <= 4'b0000;        // Clear counter immediately when rst=1
    else if (en)
      count <= count + 4'd1;   // Count up on clock edge when enabled
  end
endmodule`,
    tb: `module tb_counter4;
  reg clk;
  reg rst;
  reg en;
  wire [3:0] count;

  counter4 dut (
    .clk(clk),
    .rst(rst),
    .en(en),
    .count(count)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | clk=%b rst=%b en=%b -> count=%d (4'b%b)", $time, clk, rst, en, count, count);
    clk = 0; rst = 1; en = 0;
    #12 rst = 0; en = 1;
    #50 en = 0;
    #20 rst = 1;
    #10 $finish;
  end
endmodule`
  },
  jk_ff: {
    title: "JK Flip-Flop",
    desc: "Clocked JK flip-flop supporting Hold (00), Reset (01), Set (10), and Toggle (11).",
    rtlFile: "jk_ff.v",
    tbFile: "tb_jk_ff.v",
    rtl: `module jk_ff (
  input  wire clk,
  input  wire j,
  input  wire k,
  output reg  q
);
  // Positive-edge JK truth table: Hold / Reset / Set / Toggle
  always @(posedge clk) begin
    case ({j, k})
      2'b00: q <= q;    // Hold previous state
      2'b01: q <= 1'b0; // Synchronous reset
      2'b10: q <= 1'b1; // Synchronous set
      2'b11: q <= ~q;   // Toggle output
    endcase
  end
endmodule`,
    tb: `module tb_jk_ff;
  reg clk, j, k;
  wire q;

  jk_ff dut (
    .clk(clk),
    .j(j),
    .k(k),
    .q(q)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | clk=%b j=%b k=%b -> q=%b", $time, clk, j, k, q);
    clk = 0; j = 1; k = 0;
    #12 j = 0; k = 0;
    #10 j = 0; k = 1;
    #10 j = 1; k = 1;
    #30 $finish;
  end
endmodule`
  },
  custom: {
    title: "Custom RTL Sandbox",
    desc: "Write your own Verilog module and testbench—click Save Custom to keep your edits locally.",
    rtlFile: "custom_rtl.v",
    tbFile: "tb_custom.v",
    rtl: `module my_design (
  input  wire a,
  input  wire b,
  output wire y
);
  // Customize your Verilog RTL here
  assign y = a & b;
endmodule`,
    tb: `module tb_my_design;
  reg a, b;
  wire y;

  my_design dut (
    .a(a),
    .b(b),
    .y(y)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> y=%b", $time, a, b, y);
    a = 0; b = 0;
    #10 a = 0; b = 1;
    #10 a = 1; b = 0;
    #10 a = 1; b = 1;
    #10 $finish;
  end
endmodule`
  }
};

const rtlEditor = document.getElementById("rtl-editor");
const tbEditor = document.getElementById("tb-editor");

if (rtlEditor && tbEditor && window.SilogenixVerilog && !rtlEditor.dataset.vpWorkspace) {
  const presetSelect = document.getElementById("preset-select");
  const selectButtons = document.querySelectorAll(".vp-select-btn");
  const exampleHeading = document.getElementById("example-heading");
  const exampleDesc = document.getElementById("example-desc");
  const rtlFilename = document.getElementById("rtl-filename");
  const tbFilename = document.getElementById("tb-filename");
  const diagramLabel = document.getElementById("diagram-label");
  const diagramContainer = document.getElementById("diagram-container");
  const saveCustomBtn = document.getElementById("save-custom-btn");
  const runBtn = document.getElementById("run-btn");
  const resetBtn = document.getElementById("reset-btn");
  const autoRunCheckbox = document.getElementById("auto-run");
  const simStatus = document.getElementById("sim-status");
  const simConsole = document.getElementById("sim-console");
  const logCount = document.getElementById("log-count");
  const waveContainer = document.getElementById("waveform-container");
  const waveRange = document.getElementById("wave-range");
  const waveHover = document.getElementById("wave-hover");
  let currentKey = "full_adder";

  try {
    const saved = localStorage.getItem("silogenix_custom_rtl");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.rtl && parsed.tb) {
        PRESETS.custom.rtl = parsed.rtl;
        PRESETS.custom.tb = parsed.tb;
      }
    }
  } catch (_) {}

  function buildCustomBlockSvg(rtlText) {
    const modMatch = rtlText.match(/module\s+([a-zA-Z_]\w*)/);
    const modName = modMatch ? modMatch[1] : "custom";
    const inputs = [];
    const outputs = [];
    const lines = rtlText.split(/\r?\n/);
    for (const ln of lines) {
      const inM = ln.match(/\binput\b(?:\s+(?:wire|reg|logic))?(?:\s*\[[^\]]+\])?\s+([^;)]+)/);
      if (inM) inM[1].split(",").forEach((s) => { const n = s.trim(); if (n) inputs.push(n); });
      const outM = ln.match(/\boutput\b(?:\s+(?:wire|reg|logic))?(?:\s*\[[^\]]+\])?\s+([^;)]+)/);
      if (outM) outM[1].split(",").forEach((s) => { const n = s.trim(); if (n) outputs.push(n); });
    }
    const maxPins = Math.max(inputs.length, outputs.length, 2);
    const h = Math.max(135, 44 + maxPins * 28);
    let svg = `<svg viewBox="0 0 360 ${h}" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">`;
    svg += `<rect x="112" y="18" width="136" height="${h - 36}" rx="10" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>`;
    svg += `<text x="180" y="${h / 2 + 4}" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">${modName}</text>`;
    inputs.slice(0, 6).forEach((p, idx) => {
      const y = 38 + idx * 26;
      svg += `<line x1="60" y1="${y}" x2="112" y2="${y}" stroke="#38bdf8" stroke-width="1.8"/>`;
      svg += `<text x="54" y="${y + 4}" fill="#38bdf8" font-size="11" text-anchor="end">${p}</text>`;
    });
    outputs.slice(0, 6).forEach((p, idx) => {
      const y = 38 + idx * 26;
      svg += `<line x1="248" y1="${y}" x2="300" y2="${y}" stroke="#4ade80" stroke-width="1.8"/>`;
      svg += `<text x="306" y="${y + 4}" fill="#4ade80" font-size="11">${p}</text>`;
    });
    svg += `</svg>`;
    return svg;
  }

  const escapeXml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function renderWaveform(result) {
    if (!waveContainer || !window.SilogenixWave) return;
    if (!result || !result.signals || !result.signals.length) {
      waveContainer.innerHTML = "<p style='color:#9AAABD;font-size:0.86rem;padding:0.75rem;'>No waveform data generated.</p>";
      return;
    }
    const totalTime = Math.max(result.endTime || 0, (result.timeline && result.timeline.length ? result.timeline[result.timeline.length - 1].time : 0), 10);
    if (waveRange) waveRange.textContent = `0 – ${totalTime} ns`;
    window.SilogenixWave.render(waveContainer, result, {
      illustrative: false,
      title: `${result.dutName || "DUT"} Simulation Waves`,
      onHoverText: (txt) => {
        if (waveHover) waveHover.textContent = txt || "Hover or click waveform to inspect values";
      }
    });
  }

  function runSimulation() {
    try {
      const result = window.SilogenixVerilog.simulate(rtlEditor.value, tbEditor.value, { maxTime: 300 });
      if (simStatus) {
        if (!result.timeline || result.timeline.length <= 1 && (result.endTime || 0) === 0) {
          simStatus.className = "sim-status warn";
          simStatus.textContent = `Zero-cycle simulation (0 ns) — add #delay steps or clock toggles in ${result.tbName || "the testbench"} to trace transitions.`;
        } else {
          simStatus.className = "sim-status ok";
          simStatus.textContent = `Simulation passed — ${result.dutName} verified by ${result.tbName} (${result.timeline.length} timesteps, 0–${result.endTime} ns).`;
        }
      }
      renderWaveform(result);
      if (currentKey === "custom" && diagramLabel && diagramContainer) {
        diagramLabel.textContent = `${result.dutName} Port Block`;
        diagramContainer.innerHTML = buildCustomBlockSvg(rtlEditor.value);
      }
      if (simConsole) {
        if (result.logs.length) {
          simConsole.textContent = result.logs.map((l) => l.text).join("\n");
        } else {
          const header = result.signals.map((s) => s.name).join(" | ");
          const rows = result.timeline.map(
            (pt) => `t=${pt.time}ns: ` + result.signals.map((s) => `${s.name}=${pt.values[s.name]}`).join(" ")
          );
          simConsole.textContent = `${header}\n${"-".repeat(header.length)}\n${rows.join("\n")}`;
        }
      }
      if (logCount) logCount.textContent = `${result.logs.length || result.timeline.length} lines`;
    } catch (err) {
      if (simStatus) {
        simStatus.className = "sim-status err";
        simStatus.textContent = `Syntax / Parse Error: ${err.message}`;
      }
      if (simConsole) {
        simConsole.textContent = `Error: ${err.message}\n\nTip: Check module/endmodule, semicolons (;), and port names matching the testbench.`;
      }
    }
  }

  function loadPreset(key) {
    const validKey = PRESETS[key] ? key : "full_adder";
    currentKey = validKey;
    const preset = PRESETS[validKey];
    const diagram = DIAGRAMS[validKey];
    rtlEditor.value = preset.rtl;
    tbEditor.value = preset.tb;
    if (exampleHeading) exampleHeading.textContent = preset.title;
    if (exampleDesc) exampleDesc.textContent = preset.desc;
    if (rtlFilename) rtlFilename.textContent = preset.rtlFile;
    if (tbFilename) tbFilename.textContent = preset.tbFile;
    if (diagramLabel && diagramContainer) {
      if (diagram) {
        diagramLabel.textContent = diagram.label;
        diagramContainer.innerHTML = diagram.svg;
      } else {
        diagramLabel.textContent = "Custom Module View";
        diagramContainer.innerHTML = buildCustomBlockSvg(preset.rtl);
      }
    }
    if (presetSelect) presetSelect.value = validKey;
    selectButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.example === validKey);
    });
    runSimulation();
  }

  let debounceTimer = null;
  const scheduleAutoRun = () => {
    if (!autoRunCheckbox || !autoRunCheckbox.checked) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runSimulation, 240);
  };

  rtlEditor.addEventListener("input", scheduleAutoRun);
  tbEditor.addEventListener("input", scheduleAutoRun);
  if (runBtn) runBtn.addEventListener("click", runSimulation);
  if (saveCustomBtn) {
    saveCustomBtn.addEventListener("click", () => {
      PRESETS.custom.rtl = rtlEditor.value;
      PRESETS.custom.tb = tbEditor.value;
      try {
        localStorage.setItem("silogenix_custom_rtl", JSON.stringify({ rtl: rtlEditor.value, tb: tbEditor.value }));
      } catch (_) {}
      if (simStatus) {
        simStatus.className = "sim-status ok";
        simStatus.textContent = "Saved current RTL & Testbench to Custom RTL Sandbox.";
      }
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => loadPreset(currentKey || "full_adder"));
  }
  if (presetSelect) {
    presetSelect.addEventListener("change", () => loadPreset(presetSelect.value));
  }
  selectButtons.forEach((btn) => {
    btn.addEventListener("click", () => loadPreset(btn.dataset.example));
  });

  const params = new URLSearchParams(window.location.search);
  loadPreset(params.get("ex") || "full_adder");
}

// --- Topics Directory search & filter (runs on topics.html) ---
const topicSearch = document.getElementById("topic-search");
const topicFilters = document.querySelectorAll("[data-topic-filter]");
const topicCards = document.querySelectorAll("[data-topic-cat]");

if (topicCards.length) {
  let activeCat = "all";
  const applyTopicFilters = () => {
    const query = (topicSearch ? topicSearch.value : "").trim().toLowerCase();
    topicCards.forEach((card) => {
      const catMatch = activeCat === "all" || card.dataset.topicCat === activeCat;
      const textMatch = !query || card.textContent.toLowerCase().includes(query);
      card.classList.toggle("hidden", !(catMatch && textMatch));
    });
  };

  topicFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.topicFilter || "all";
      topicFilters.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyTopicFilters();
    });
  });

  if (topicSearch) topicSearch.addEventListener("input", applyTopicFilters);
}

// --- Interview Questions tier filter & search (runs on interview.html) ---
const iqSearch = document.getElementById("iq-search");
const tierFilters = document.querySelectorAll("[data-tier-filter]");
const iqCards = document.querySelectorAll("[data-tier]");

if (iqCards.length) {
  let activeTier = "all";
  const applyTierFilters = () => {
    const query = (iqSearch ? iqSearch.value : "").trim().toLowerCase();
    iqCards.forEach((card) => {
      const tierMatch = activeTier === "all" || card.dataset.tier === activeTier;
      const textMatch = !query || card.textContent.toLowerCase().includes(query);
      card.classList.toggle("hidden", !(tierMatch && textMatch));
    });
    document.querySelectorAll(".iq-category-block").forEach((sec) => {
      const hasVisible = sec.querySelector("[data-tier]:not(.hidden)");
      sec.classList.toggle("hidden", !hasVisible);
    });
  };

  tierFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTier = btn.dataset.tierFilter || "all";
      tierFilters.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyTierFilters();
    });
  });

  if (iqSearch) iqSearch.addEventListener("input", applyTierFilters);
}

// --- Interactive Interview Quiz with Score & Accurate Feedback ---
const quizOptions = document.querySelectorAll(".quiz-opt");
const quizScoreEl = document.getElementById("quiz-score");
const quizCertEl = document.getElementById("quiz-cert-badge");
const totalQuizCards = document.querySelectorAll(".quiz-card").length;

function updateQuizScore() {
  if (!quizScoreEl) return;
  const correctCount = document.querySelectorAll('.quiz-card[data-score="1"]').length;
  quizScoreEl.textContent = `Score: ${correctCount} / ${totalQuizCards}`;
  if (quizCertEl) {
    const mastered = totalQuizCards > 0 && correctCount >= Math.ceil(totalQuizCards * 0.8);
    quizCertEl.className = `sev-badge ${mastered ? "pass" : "warn"}`;
    quizCertEl.textContent = mastered
      ? `CERTIFIED MASTER ✓ (${correctCount}/${totalQuizCards})`
      : `Mastery Need ${Math.ceil(totalQuizCards * 0.8)}/${totalQuizCards}`;
  }
}

quizOptions.forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".quiz-card");
    if (!card) return;
    const isCorrect = btn.dataset.correct === "true";
    card.dataset.score = isCorrect ? "1" : "0";
    card.querySelectorAll(".quiz-opt").forEach((o) => {
      o.classList.remove("correct", "wrong");
      if (o.dataset.correct === "true") o.classList.add("correct");
    });
    if (!isCorrect) btn.classList.add("wrong");

    const explain = card.querySelector(".quiz-explain");
    if (explain) {
      const reason = explain.dataset.reason || "";
      explain.textContent = isCorrect ? `Correct! ${reason}` : `Not quite — ${reason}`;
      explain.classList.remove("hidden");
    }
    updateQuizScore();
  });
});

// --- Global Persistent Search Bar & Ctrl+K Topic Finder (All Pages) ---
(function initGlobalSearch() {
  const navInner = document.querySelector(".nav-inner");
  if (!navInner) return;

  const INDEX = [
    { title: "RTL Challenge Arena (Levels 1–4 Beginner to Expert)", desc: "Write synthesizable RTL, pass sample + hidden corner-case tests, inspect waveforms & solutions", tag: "Practice", url: "challenges.html" },
    { title: "Interactive Visual Labs (CMOS, Clk/Rst, DFT, RISC-V CPU)", desc: "VTC CMOS inverter, Glitch-free clock/reset lab, Scan/Stuck-at DFT lab & 5-stage pipeline visualizer", tag: "Visual Labs", url: "labs.html" },
    { title: "Guided End-to-End Silicon Projects (5 Projects)", desc: "Connected 11-stage Async FIFO plus RISC-V CPU, Memory, APB, Ready/Valid & Clk/Rst Subsystems", tag: "Projects", url: "projects.html" },
    { title: "Real-Time Projects (10 Industry-Scenario VLSI Projects)", desc: "AXI DMA, camera async FIFO, UART/SPI/I2C, RISC-V timer, image pipeline, Ethernet MAC-lite, low-power sensor hub, SRAM BIST, link layer, I2S audio", tag: "Projects", url: "real-time-projects.html" },
    { title: "Silicon Debug Arena (14 Real Failure Cases)", desc: "Debug FIFO overflow/underflow, reset release, CDC pulse loss, FSM stuck, Ready/Valid deadlock & signedness", tag: "Debug Arena", url: "debug-arena.html" },
    { title: "Waveform Debugging Studio (VCD Viewer)", desc: "Client-side VCD subset parser, Async FIFO sample trace, signal selection, Hex/Bin/Dec radix, zoom & cursor", tag: "V5 Tool", url: "vcd-viewer.html" },
    { title: "Engineering Report Analyzer", desc: "Deterministic parser for Lint, Synthesis, STA, CDC & Formal text reports with severity counts & guidance", tag: "V5 Tool", url: "report-analyzer.html" },
    { title: "AMBA Protocol Studio (AXI4, AHB, APB)", desc: "Interactive AXI4/Lite/Stream visualizer, Full AHB SPLIT/RETRY vs AHB-Lite, APB bridges & deadlock debugger", tag: "AMBA Protocols", url: "protocols.html" },
    { title: "SystemVerilog Academy (22 Topics)", desc: "Data types, packed/unpacked arrays, interfaces, clocking blocks, OOP, constraints, queues, SVA & coverage", tag: "SV Academy", url: "sv-academy.html" },
    { title: "Formal Verification Lab (10 Projects)", desc: "Safety vs liveness, invariants, assume-guarantee, BMC vs proof & precomputed CEX traces", tag: "Formal Lab", url: "formal-lab.html" },
    { title: "UCIe Die-to-Die & Serial Protocol Lab", desc: "FDI/RDI, 68B/256B flits, CRC, retry/replay, sideband, LTSSM training, recovery + SPI/I2C/UART", tag: "UCIe Lab", url: "ucie-lab.html" },
    { title: "Microarchitecture Design Studio (12 IPs)", desc: "Spec-to-RTL blueprints: arbiter, FIFO, regfile, DMA, IRQ, scheduler, DDR, cache, AXI xbar, retry, CRC, UCIe", tag: "uArch Studio", url: "uarch-studio.html" },
    { title: "RISC-V RV32I Processor Design Academy", desc: "18 progressive lessons from instruction formats to 5-stage pipeline, forwarding, hazards & verification", tag: "RISC-V", url: "riscv-academy.html" },
    { title: "SystemVerilog Verification Studio", desc: "SV data types, interfaces, OOP, constrained randomization, SVA, functional coverage & verification labs", tag: "Verification", url: "verification.html" },
    { title: "RTL Microarchitecture Studio", desc: "Sync/Async FIFO, Round-Robin Arbiter, Skid Buffer, Ready/Valid pipeline & resource sharing labs", tag: "Design Labs", url: "basic-ips.html" },
    { title: "16-Stage ASIC Design Flow & PD Studio", desc: "Clickable RTL-to-GDSII flow from elaboration & synthesis through CTS, IR drop & ECO", tag: "ASIC Flow", url: "asic-flow.html" },
    { title: "Simulate Logic Cells", desc: "Drag gates, NAND/NOR, XOR/XNOR, D/JK/T flops, truth tables & Verilog export", tag: "Section 1", url: "logic-play.html" },
    { title: "Verilog Play (RTL & Testbench)", desc: "Interactive Half/Full Adder, MUX, Decoders, Counters, waveforms & live code editing", tag: "Section 2", url: "verilog-play.html" },
    { title: "Lint Checker & SpyGlass Guide", desc: "Auto-detect latches, blocking-in-sequential, combo loops, fatal rules & SpyGlass reports", tag: "Section 3", url: "lint.html" },
    { title: "CDC Crossing & Synchronizer Lab", desc: "Interactive single-bit & multi-bit synchronizers, Toggle/Pulse, Mux, Gray FIFO placement", tag: "Section 4", url: "cdc.html" },
    { title: "Synthesis Workspace (Genus / DC)", desc: "Real-time RTL-to-Hardware synthesis visualizer, inputs/outputs & Tcl script generator", tag: "Section 5", url: "synthesis.html" },
    { title: "Static Timing Analysis (Timing)", desc: "Setup & Hold time calculators, C2Q delays, skew formulas & launch/capture waveforms", tag: "Section 6", url: "timing.html" },
    { title: "VLSI Power & UPF Domains", desc: "Dynamic V^2*f*C calculator, Low-Power techniques (ICG, Multi-Vt, DVFS, MTCMOS) & UPF", tag: "Section 7", url: "power.html" },
    { title: "Basic IPs & AMBA Protocols", desc: "Testable FIFO, SPI, UART, I2C, PWM, APB, AHB, and AXI4 RTL + self-checking testbenches", tag: "Section 8", url: "basic-ips.html" },
    { title: "Interactive Block Diagram Builder", desc: "Wire CPUSS, Bridges, DMA, Async FIFO, PMBus visually, audit CDC & generate soc_top.v", tag: "CAD Studio", url: "block-diagram.html" },
    { title: "Verification Hub (UVM & SVA)", desc: "Generate UVM agent/scoreboard templates, SVA assertions & functional covergroups", tag: "DV Hub", url: "verification.html" },
    { title: "IP Showcase & Portfolio Builder", desc: "Document RTL/SoC/CDC/UVM projects & export Markdown PORTFOLIO.md, JSON, or PDF", tag: "Portfolio", url: "portfolio.html" },
    { title: "Interview Prep Hub (103 Q&As)", desc: "All 8 categories + 32 SVG diagrams + Mastery Quiz (Samsung, Qualcomm, ADI, Rambus)", tag: "103 Q&As", url: "interview.html" },
    { title: "VLSI Topics & A-Z Glossary", desc: "Complete front-end/back-end topic directory and searchable VLSI glossary", tag: "Glossary", url: "topics.html" },
    { title: "VLSI Learning Roadmaps", desc: "9 structured learning tracks from digital gates to signoff & verification", tag: "Roadmap", url: "roadmaps.html" },
    { title: "AXI4 5 Channels, OOO, Narrow/Unaligned & 4KB Limit", desc: "AW/W/B/AR/R channels, VALID/READY SVA, ARID/AWID, WSTRB lanes & Q-Channel clock gating", tag: "AMBA Q&A", url: "interview.html#iq-axi-masterclass" },
    { title: "AHB Multi-Master, SPLIT vs RETRY & 1KB Wrap", desc: "Dummy/Default master, HSPLITx, 2-cycle ERROR response, early termination & wrap boundary", tag: "AMBA Q&A", url: "interview.html#iq-ahb-deep-ocp" },
    { title: "APB PSEL vs PENABLE 1-Clock Delay & Timing", desc: "SETUP phase vs ACCESS phase waveform, HREADY/PREADY wait-state protocol", tag: "AMBA Q&A", url: "interview.html#iq-apb-timing" },
    { title: "PMBus / SMBus / I2C & Start/Stop Bit Detection", desc: "CPUSS APB bridging, SDA falling/rising on SCL=1 edge detector & async rst_n clearing", tag: "Serial IP", url: "interview.html#iq-i2c-pmbus-startstop" },
    { title: "Divide-by-3 (50% Duty) & Divide-by-5 Clocks", desc: "Mod-3/Mod-5 counter + negedge half-cycle stretch + OR timing diagram & Verilog RTL", tag: "Clock RTL", url: "interview.html#iq-div3-50" },
    { title: "Divide-by-4 Ripple Skew vs Synchronous Counter", desc: "Why cascading Q->CLK fails STA and how synchronous counters eliminate skew", tag: "Clock RTL", url: "interview.html#iq-div4-ripple" },
    { title: "Toggle & Pulse Synchronizer (Fast-to-Slow)", desc: "300 MHz -> 100 MHz T-FF + 2-FF + XOR edge detector + MUX high duration rule", tag: "CDC Q&A", url: "interview.html#iq-toggle-pulse-sync" },
    { title: "10-Bit / 8-Bit Mux Recirculation & Handshake Sync", desc: "Closed-loop Req/Ack multi-bit CDC crossing without Async FIFO", tag: "CDC Q&A", url: "interview.html#iq-mux-recirc" },
    { title: "Asynchronous FIFO Architecture, Depth & Non-2^N (Depth 6 / 33)", desc: "Dual-port SRAM, Gray pointer wrap bit, FWFT fall-through & offset-Gray non-2^N sizing", tag: "FIFO Q&A", url: "interview.html#iq-async-fifo" },
    { title: "MTBF Formula, Tau & Hardened SYNC_FF Placement", desc: "Resolution time, flip-flop capacity, ASYNC_REG/set_max_delay proximity constraints", tag: "CDC Q&A", url: "interview.html#iq-mtbf-capacity" },
    { title: "Setup/Hold Violation Math & Post-Silicon Fixes", desc: "Tcomb=0 / Th=2ns hold violation, why hold kills silicon, VDD/temp/skew post-Si fixes", tag: "STA Q&A", url: "interview.html#iq-hold-fatal" },
    { title: "Recovery/Removal Time, Negative Setup/Hold & Skew", desc: "Async reset de-assertion checks, internal FF path delays & capture skew effects", tag: "STA Q&A", url: "interview.html#iq-rec-rem-skew" },
    { title: "Clock Muxes, Logically vs Physically Exclusive & MCP", desc: "10M/100M/Func/Test constraints, set_clock_groups, multicycle setup/hold shifts & CRPR", tag: "SDC Q&A", url: "interview.html#iq-sdc-clkmux-excl" },
    { title: "Reset Synchronizer (Async Assert / Sync De-assert)", desc: "2-FF AASD circuit eliminating recovery/removal metastability on reset release", tag: "Reset Q&A", url: "interview.html#iq-reset-sync" },
    { title: "Temperature Inversion (<28nm), LVT/HVT & WLM", desc: "Why SS + cold (-40C) can be worst setup in FinFET & LVT leakage tradeoff", tag: "Tech Q&A", url: "interview.html#iq-pvt-tempinv-div2" },
    { title: "Single-Port vs Dual-Port SRAM & 32x64 Expansion", desc: "Double-pumped TDM emulation and cascading two 32x32 SRAMs to build 32x64", tag: "Memory", url: "interview.html#iq-adder32-memexp" },
    { title: "3-Tap FIR Parallel vs 1-Multiplier Folded & CIC", desc: "Time-multiplexed single-MAC DSP datapath and multiplierless CIC decimation", tag: "DSP", url: "interview.html#iq-fir-cic" },
    { title: "Verilog == vs ===, Timescale, Task vs Function & Wire Trap", desc: "Continuous assign vs procedural error, LHS!=RHS lint width warning & synthesis rules", tag: "Verilog", url: "interview.html#iq-eq-task-func" },
    { title: "FPGA BRAM vs Distributed RAM vs LUT3 MUX & IEEE 1588 PTP", desc: "FDCE vs FDRE, Vivado Block Design, ILA debug, and MAC GMII hardware timestamping", tag: "FPGA/PTP", url: "interview.html#iq-fpga-bram-lut" }
  ];

  // Auto-index live page Interview Q&A headings if present
  document.querySelectorAll("article.card[data-tier][id]").forEach((card) => {
    const h3 = card.querySelector("h3");
    if (!h3) return;
    const id = card.id;
    if (INDEX.some((item) => item.url && item.url.endsWith("#" + id))) return;
    INDEX.push({
      title: h3.textContent.trim(),
      desc: "Jump straight to this Q&A card on the current Interview Prep page",
      tag: (card.dataset.tier || "Q&A").toUpperCase(),
      url: "#" + id
    });
  });

  const actionsWrap = document.createElement("div");
  actionsWrap.className = "silogenix-nav-actions";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "silogenix-nav-search-btn";
  btn.className = "silogenix-search-btn";
  btn.setAttribute("aria-label", "Search all Silogenix topics");
  btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><span>Search</span><span class="silogenix-search-kbd">Ctrl+K</span>`;

  // Dark Silicon theme only.
  document.documentElement.removeAttribute("data-theme");
  try { localStorage.removeItem("silogenix_theme"); } catch (_) {}

  actionsWrap.appendChild(btn);
  navInner.appendChild(actionsWrap);

  const modal = document.createElement("div");
  modal.id = "silogenix-search-modal";
  modal.className = "silogenix-search-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Global Silogenix topic search");
  modal.innerHTML = `
    <div class="silogenix-search-dialog">
      <div class="silogenix-search-head">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input type="search" id="silogenix-search-input" class="silogenix-search-input" placeholder="Search any VLSI topic (e.g. PMBus, AXI4, Div-by-3, Setup/Hold, CDC, UVM)..." autocomplete="off" />
        <button type="button" id="silogenix-search-close" class="btn btn-sm btn-ghost">Esc</button>
      </div>
      <div id="silogenix-search-results" class="silogenix-search-results"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const inp = document.getElementById("silogenix-search-input");
  const resultsEl = document.getElementById("silogenix-search-results");
  const closeBtn = document.getElementById("silogenix-search-close");
  let activeIdx = 0;
  let currentMatches = INDEX.slice(0, 10);

  function renderResults(query) {
    const q = (query || "").trim().toLowerCase();
    currentMatches = q
      ? INDEX.filter((item) => (item.title + " " + item.desc + " " + item.tag).toLowerCase().includes(q)).slice(0, 12)
      : INDEX.slice(0, 12);
    activeIdx = 0;
    if (!currentMatches.length) {
      resultsEl.innerHTML = `<p style="padding:1rem;color:var(--muted);text-align:center;font-size:0.86rem;">No exact match found. Try <a href="interview.html" style="color:var(--accent);">Interview Prep (103 Q&amp;As)</a> or <a href="topics.html" style="color:var(--accent);">Topics &amp; Glossary</a>.</p>`;
      return;
    }
    resultsEl.innerHTML = currentMatches.map((m, i) => `
      <a href="${m.url || "#"}" data-action="${m.action || ""}" class="silogenix-search-item${i === activeIdx ? " active" : ""}">
        <div>
          <strong>${m.title}</strong>
          <small>${m.desc}</small>
        </div>
        <span class="silogenix-search-badge">${m.tag}</span>
      </a>
    `).join("");

  }

  function openSearch() {
    modal.classList.add("open");
    inp.value = "";
    renderResults("");
    setTimeout(() => inp.focus(), 20);
  }

  function closeSearch() {
    modal.classList.remove("open");
  }

  btn.addEventListener("click", openSearch);
  closeBtn.addEventListener("click", closeSearch);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeSearch();
  });
  inp.addEventListener("input", () => renderResults(inp.value));

  inp.addEventListener("keydown", (e) => {
    const items = resultsEl.querySelectorAll(".silogenix-search-item");
    if (e.key === "ArrowDown" && items.length) {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % items.length;
      items.forEach((el, i) => el.classList.toggle("active", i === activeIdx));
      items[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp" && items.length) {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + items.length) % items.length;
      items.forEach((el, i) => el.classList.toggle("active", i === activeIdx));
      items[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && items[activeIdx]) {
      e.preventDefault();
      if (items[activeIdx].dataset.action) {
        items[activeIdx].click();
      } else {
        closeSearch();
        window.location.href = items[activeIdx].getAttribute("href");
      }
    } else if (e.key === "Escape") {
      closeSearch();
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal.classList.contains("open")) closeSearch();
      else openSearch();
    } else if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      e.preventDefault();
      openSearch();
    } else if (e.key === "Escape" && modal.classList.contains("open")) {
      closeSearch();
    }
  });
})();

// --- Option 2 & 3: Glassmorphism Cursor Trace-Glow + Hero Tapeout Flow Preview ---
(function initGlassAndTapeout() {
  document.addEventListener("mousemove", (e) => {
    const card = e.target && e.target.closest ? e.target.closest(".card") : null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }, { passive: true });

  const track = document.getElementById("tapeout-track");
  const caption = document.getElementById("tapeout-caption");
  if (!track || !caption) return;
  const nodes = track.querySelectorAll(".tapeout-node");
  nodes.forEach((node) => {
    const activate = () => {
      nodes.forEach((n) => n.classList.remove("active"));
      node.classList.add("active");
      caption.innerHTML = `<strong>${node.textContent.trim()}:</strong> ${node.dataset.stage || ""}`;
    };
    node.addEventListener("mouseenter", activate);
    node.addEventListener("focus", activate);
  });
})();

// --- Homepage live GTKWave cursor & ASIC pipeline stage pulse ---
(function initHeroLiveAnimations() {
  const cursor = document.getElementById("hero-wave-cursor");
  const readout = document.getElementById("hero-wave-readout");
  const toggleBtn = document.getElementById("hero-wave-toggle");
  const cntBoxes = [
    document.getElementById("hero-cnt-0"),
    document.getElementById("hero-cnt-1"),
    document.getElementById("hero-cnt-2")
  ];
  const stagePills = Array.from(document.querySelectorAll("#home-flow-wrap .asic-stage-pill"));
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!cursor && !stagePills.length) return;

  const START_X = 78;
  const END_X = 350;
  const SPAN_X = END_X - START_X;
  const DURATION_NS = 60;
  const SWEEP_MS = 6000;

  let playing = !reducedMotion;
  let hoverFlow = false;
  let elapsed = 0;
  let lastTs = null;
  let stageIdx = 0;
  let stageTimer = 0;

  function renderWave(progress) {
    if (!cursor) return;
    const x = START_X + progress * SPAN_X;
    cursor.setAttribute("transform", "translate(" + x.toFixed(1) + ", 0)");
    const tNs = Math.round(progress * DURATION_NS);
    let activeIdx = 0;
    let cntLabel = "0x0";
    if (x >= 186) {
      activeIdx = 2;
      cntLabel = "0x2 (HOLD)";
    } else if (x >= 132) {
      activeIdx = 1;
      cntLabel = "0x1";
    }
    if (readout) {
      readout.textContent = "t=" + tNs + " ns \u2022 cnt=" + cntLabel;
    }
    cntBoxes.forEach((box, i) => {
      if (box) box.setAttribute("data-active", String(i === activeIdx));
    });
  }

  function renderStagePulse(idx) {
    stagePills.forEach((pill, i) => {
      pill.classList.toggle("pulse-active", i === idx);
    });
  }

  function updateToggleUI() {
    if (!toggleBtn) return;
    toggleBtn.textContent = playing ? "Pause" : "Play";
    toggleBtn.setAttribute("aria-label", playing ? "Pause waveform animation" : "Play waveform animation");
    toggleBtn.setAttribute("aria-pressed", String(!playing));
  }

  if (toggleBtn) {
    updateToggleUI();
    toggleBtn.addEventListener("click", () => {
      playing = !playing;
      lastTs = null;
      updateToggleUI();
    });
  }

  stagePills.forEach((pill) => {
    pill.addEventListener("mouseenter", () => { hoverFlow = true; });
    pill.addEventListener("mouseleave", () => { hoverFlow = false; });
  });

  renderWave(0);
  if (stagePills.length) renderStagePulse(0);

  function tick(ts) {
    if (lastTs === null) lastTs = ts;
    const dt = Math.min(ts - lastTs, 100);
    lastTs = ts;

    if (playing) {
      elapsed = (elapsed + dt) % SWEEP_MS;
      renderWave(elapsed / SWEEP_MS);

      if (stagePills.length && !hoverFlow) {
        stageTimer += dt;
        if (stageTimer >= 1100) {
          stageTimer = 0;
          stageIdx = (stageIdx + 1) % stagePills.length;
          renderStagePulse(stageIdx);
        }
      }
    }
    window.requestAnimationFrame(tick);
  }

  window.requestAnimationFrame(tick);
})();
// --- Homepage Unified Single Panel (Foundation, Engineering Workspaces & Practice/Build) ---
(function initHomeHubPanel() {
  const panel = document.getElementById("hub-panel");
  if (!panel) return;
  const triggers = Array.from(panel.querySelectorAll("[data-hub-target]"));
  const panes = {
    foundation: document.getElementById("foundation"),
    workspaces: document.getElementById("engineering-studios"),
    practice: document.getElementById("practice-build")
  };

  function openPane(key, shouldScroll) {
    Object.keys(panes).forEach((k) => {
      const el = panes[k];
      if (!el) return;
      el.hidden = (k !== key);
    });
    triggers.forEach((btn) => {
      const active = btn.getAttribute("data-hub-target") === key;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-expanded", String(active));
    });
    if (shouldScroll && key && panes[key]) {
      panes[key].scrollIntoView({ behavior: "auto", block: "start" });
    }
  }

  triggers.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-hub-target");
      const isAlreadyOpen = panes[target] && !panes[target].hidden;
      if (isAlreadyOpen) {
        openPane(null, false);
      } else {
        openPane(target, true);
      }
    });
  });

  panel.querySelectorAll("[data-hub-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openPane(null, false);
      panel.scrollIntoView({ behavior: "auto", block: "start" });
    });
  });

  // Live progress badges on Foundation & Practice cards
  const foundBadge = document.getElementById("hub-found-badge");
  const foundFill = document.getElementById("hub-found-fill");
  const fpText = document.getElementById("fp-overall-text");
  const fpFill = document.getElementById("fp-overall-fill");
  const chalBadge = document.getElementById("hub-chal-badge");
  const chalFill = document.getElementById("hub-chal-fill");

  function syncFoundationProgress() {
    if (fpText && foundBadge) {
      foundBadge.textContent = fpText.textContent.trim();
    }
    if (fpFill && foundFill) {
      foundFill.style.width = fpFill.style.width || "0%";
    }
  }

  function syncChallengeProgress() {
    if (!chalBadge && !chalFill) return;
    let solved = 0;
    try {
      const arr = JSON.parse(localStorage.getItem("silogenix_rtl_challenges_solved_v3") || "[]");
      if (Array.isArray(arr)) solved = Math.min(arr.length, 20);
    } catch (_) {}
    if (chalBadge) chalBadge.textContent = solved + " / 20 solved";
    if (chalFill) chalFill.style.width = Math.round((solved / 20) * 100) + "%";
  }

  syncFoundationProgress();
  syncChallengeProgress();

  if (typeof MutationObserver !== "undefined" && fpText) {
    new MutationObserver(syncFoundationProgress).observe(fpText, { childList: true, characterData: true, subtree: true });
  }
  if (typeof MutationObserver !== "undefined" && fpFill) {
    new MutationObserver(syncFoundationProgress).observe(fpFill, { attributes: true, attributeFilter: ["style"] });
  }
  window.addEventListener("storage", () => {
    syncFoundationProgress();
    syncChallengeProgress();
  });

  // Honor direct hash links
  const hash = (window.location.hash || "").replace("#", "");
  if (hash === "foundation") openPane("foundation", false);
  else if (hash === "engineering-studios") openPane("workspaces", false);
  else if (hash === "practice-build") openPane("practice", false);
})();
// --- Homepage ASIC Flow Hover/Focus Substages (short labels) ---
(function initHomeFlowSubstages() {
  const wrap = document.getElementById("home-flow-wrap");
  const subbar = document.getElementById("home-flow-subbar");
  const subTitle = document.getElementById("home-flow-sub-title");
  const subChips = document.getElementById("home-flow-sub-chips");
  if (!wrap || !subbar || !subTitle || !subChips) return;

  const SUBSTAGES = {
    rtl: { label: "RTL", items: ["Spec", "Block Diagram", "Microarch", "RTL Coding", "Smoke Test", "Code Review"] },
    verification: { label: "Verification", items: ["Verif Plan", "Directed TB", "UVM", "SVA", "Coverage", "Regression"] },
    lint: { label: "Lint", items: ["Latches", "Blocking", "Width", "Multi-Drive", "Combo Loops", "SpyGlass"] },
    cdc: { label: "CDC", items: ["Domains", "2-FF / Pulse", "Async FIFO", "MTBF", "Glitch", "RDC"] },
    synthesis: { label: "Synthesis", items: ["Elaboration", "SDC", "GTECH", "Tech Map", "DFT Scan", "Netlist & Rpt"] },
    sta: { label: "STA", items: ["Launch/Capture", "Setup / Hold", "Skew / Jitter", "MMMC", "OCV / CRPR", "ECO"] },
    power: { label: "Power", items: ["Dyn / Leak", "ICG", "Multi-Vt", "UPF", "DVFS / Ret", "IR / EM"] },
    pd: { label: "PD", items: ["Floorplan", "Power Plan", "Placement", "CTS", "Routing", "DRC / LVS / GDS"] }
  };

  function showStage(key) {
    const info = SUBSTAGES[key];
    if (!info) return;
    subTitle.textContent = info.label + " \u2192";
    subChips.innerHTML = info.items
      .map((name) => `<span class="asic-sub-chip">${name}</span>`)
      .join("");
    subbar.hidden = false;
  }

  function hideStages() {
    subbar.hidden = true;
  }

  wrap.querySelectorAll(".asic-stage-pill[data-stage]").forEach((pill) => {
    const key = pill.getAttribute("data-stage");
    pill.addEventListener("mouseenter", () => showStage(key));
    pill.addEventListener("focus", () => showStage(key));
  });

  wrap.addEventListener("mouseleave", hideStages);
  wrap.addEventListener("focusout", (e) => {
    if (!wrap.contains(e.relatedTarget)) hideStages();
  });
})();

// --- Cinematic Silicon Universe: Subtle Hero Parallax & Scroll Storytelling Reveals ---
(function initCinematicExperience() {
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.getElementById("cine-hero");
  const dieStage = document.getElementById("cine-die-stage");

  // Desktop-only mouse parallax on the hero silicon die
  if (hero && dieStage && !reduced && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    let rafId = null;
    let tx = 0, ty = 0;
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => {
          dieStage.style.setProperty("--px", tx.toFixed(3));
          dieStage.style.setProperty("--py", ty.toFixed(3));
          rafId = null;
        });
      }
    });
    hero.addEventListener("mouseleave", () => {
      dieStage.style.setProperty("--px", "0");
      dieStage.style.setProperty("--py", "0");
    });
  }

  // Smooth IntersectionObserver reveals for the 5 homepage narrative scenes
  const scenes = Array.from(document.querySelectorAll(".cine-scene"));
  if (!scenes.length) return;
  if (reduced || typeof IntersectionObserver === "undefined") {
    scenes.forEach((s) => s.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.16 });
  scenes.forEach((s) => io.observe(s));
})();

// --- Auto-load topic-matched Living Silicon Universe 3D background across all pages ---
(function autoLoadSilogenix3D() {
  if (window.__SGX_3D_INIT) return;
  if (document.querySelector('script[src*="sgx-3d-bg.js"]')) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  const s = document.createElement("script");
  s.src = "sgx-3d-bg.js?v=20261228h";
  s.defer = true;
  document.body.appendChild(s);
})();
// Reading mode (light theme) toggle, persisted locally
(function () {
  try {
    if (localStorage.getItem("silogenix-reading-mode") === "light") document.body.classList.add("reading-mode");
  } catch (e) {}
  const nav = document.querySelector(".nav-inner");
  if (!nav || document.getElementById("reading-mode-toggle")) return;
  const btn = document.createElement("button");
  btn.id = "reading-mode-toggle"; btn.type = "button"; btn.className = "theme-bulb-switch";
  btn.innerHTML = '<span class="bulb-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.7 1 1.5 1 2.5h6c0-1 .2-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg></span><span class="bulb-track" aria-hidden="true"><span class="bulb-knob"></span></span><span class="bulb-label">Light</span>';
  const applyBg = () => { const on = document.body.classList.contains("reading-mode"); document.querySelectorAll(".sgx-3d-layer").forEach(el => { el.style.display = on ? "none" : ""; }); document.body.style.backgroundColor = on ? "#F4F8FC" : ""; };
  const sync = () => { applyBg(); const on = document.body.classList.contains("reading-mode"); btn.querySelector(".bulb-label").textContent = on ? "Dark" : "Light"; btn.setAttribute("aria-pressed", String(on)); btn.setAttribute("aria-label", on ? "Switch to dark theme" : "Switch to light theme"); btn.title = on ? "Switch to dark theme" : "Switch to light theme"; };
  btn.addEventListener("click", () => { const on = document.body.classList.toggle("reading-mode"); try { localStorage.setItem("silogenix-reading-mode", on ? "light" : "dark"); } catch (e) {} sync(); });
  sync(); nav.appendChild(btn);
})();

// Light-theme VLSI backdrop: topic-tinted chip / power-grid / transistor scene
(function () {
  if (document.querySelector(".vlsi-light-bg")) return;
  var page = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
  var groups = {
    power: ["#d97706", "POWER GRID · VDD/VSS MESH"], timing: ["#7c3aed", "STA · CLOCK TREE"],
    cdc: ["#db2777", "CDC · DUAL CLOCK DOMAINS"], protocols: ["#0891b2", "AMBA BUS · AXI/AHB/APB"],
    synthesis: ["#059669", "SYNTHESIS · STANDARD CELLS"], lint: ["#dc2626", "RTL LINT · RULE CHECKS"],
    verification: ["#2563eb", "UVM · SCOREBOARD"], "asic-flow": ["#0f766e", "ASIC FLOW · RTL TO GDSII"],
    "verilog-play": ["#0284c7", "RTL · MODULES & TESTBENCH"], "logic-play": ["#65a30d", "LOGIC GATES · TRUTH TABLES"],
    "basic-ips": ["#9333ea", "IP BLOCKS · FIFO/UART/SPI"], "block-diagram": ["#ea580c", "SoC · BLOCK DIAGRAM"]
  };
  var g = groups[page] || ["#2563eb", "SILOGENIX · ASIC DESIGN"];
  var c = g[0];
  var pins = "", grid = "", traces = "", mos = "", cells = "";
  for (var i = 0; i < 12; i++) { var p = 90 + i * 34;
    pins += '<line x1="' + p + '" y1="60" x2="' + p + '" y2="96"/><line x1="' + p + '" y1="404" x2="' + p + '" y2="440"/><line x1="54" y1="' + (p - 30) + '" x2="90" y2="' + (p - 30) + '"/><line x1="510" y1="' + (p - 30) + '" x2="546" y2="' + (p - 30) + '"/>'; }
  for (var x = 0; x <= 1200; x += 80) grid += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="800"/>';
  for (var y = 0; y <= 800; y += 80) grid += '<line x1="0" y1="' + y + '" x2="1200" y2="' + y + '"/>';
  for (var t = 0; t < 9; t++) { var ty = 70 + t * 82;
    traces += '<path d="M0 ' + ty + ' H' + (260 + t * 60) + ' l40 40 H1200"/><circle cx="' + (300 + t * 60) + '" cy="' + (ty + 40) + '" r="5"/>'; }
  for (var m = 0; m < 5; m++) { var mx = 720 + m * 92, my = 560 + (m % 2) * 90;
    mos += '<g transform="translate(' + mx + ' ' + my + ')"><line x1="0" y1="-34" x2="0" y2="34"/><line x1="0" y1="0" x2="-34" y2="0"/><line x1="14" y1="-26" x2="14" y2="26"/><line x1="14" y1="-26" x2="44" y2="-26"/><line x1="14" y1="26" x2="44" y2="26"/><text x="-6" y="-42">G</text><text x="48" y="-22">D</text><text x="48" y="30">S</text></g>'; }
  for (var r = 0; r < 4; r++) for (var q = 0; q < 5; q++)
    cells += '<rect x="' + (130 + q * 74) + '" y="' + (140 + r * 62) + '" width="58" height="42" rx="5"/>';
  var el = document.createElement("div");
  el.className = "vlsi-light-bg"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">'
    + '<g class="vlsi-grid" stroke="' + c + '">' + grid + '</g>'
    + '<g class="vlsi-traces" stroke="' + c + '" fill="' + c + '">' + traces + '</g>'
    + '<g class="vlsi-chip" stroke="' + c + '"><rect x="90" y="96" width="420" height="308" rx="18"/><rect x="112" y="118" width="376" height="264" rx="12"/>' + pins + '</g>'
    + '<g class="vlsi-cells" stroke="' + c + '">' + cells + '</g>'
    + '<g class="vlsi-mos" stroke="' + c + '" fill="' + c + '">' + mos + '</g>'
    + '<path class="vlsi-wave" stroke="' + c + '" d="M660 150 h70 v-56 h70 v56 h70 v-56 h70 v56 h70 v-56 h70"/>'
    + '<text class="vlsi-label" x="112" y="478" fill="' + c + '">' + g[1] + '</text>'
    + '<text class="vlsi-label2" x="700" y="520" fill="' + c + '">MOSFET · NMOS/PMOS</text></svg>';
  document.body.prepend(el);
  // Cinematic light mode: signal pulses travelling the traces + mouse parallax (subtle)
  try {
    var svg = el.querySelector("svg");
    var NS = "http://www.w3.org/2000/svg";
    for (var k = 0; k < 7; k++) {
      var dot = document.createElementNS(NS, "circle");
      dot.setAttribute("r", "4.5"); dot.setAttribute("fill", c); dot.setAttribute("class", "vlsi-pulse");
      var anim = document.createElementNS(NS, "animateMotion");
      var ty = 70 + k * 82;
      anim.setAttribute("path", "M0 " + ty + " H" + (260 + k * 60) + " l40 40 H1200");
      anim.setAttribute("dur", (7 + k) + "s"); anim.setAttribute("begin", (-k * 1.7) + "s");
      anim.setAttribute("repeatCount", "indefinite");
      dot.appendChild(anim); svg.appendChild(dot);
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var raf = null;
      document.addEventListener("pointermove", function (e) {
        if (!document.body.classList.contains("reading-mode") || raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          var dx = (e.clientX / window.innerWidth - 0.5), dy = (e.clientY / window.innerHeight - 0.5);
          svg.style.transform = "translate(" + (dx * -14) + "px," + (dy * -10) + "px) scale(1.04)";
        });
      }, { passive: true });
    }
  } catch (e) {}
})();
