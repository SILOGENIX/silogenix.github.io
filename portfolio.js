/* Silogenix — IP Showcase & Engineering Portfolio Builder */
(function () {
  const STORAGE_KEY = "silogenix_ip_portfolio_v1";
  const gridEl = document.getElementById("pf-grid");
  const mdArea = document.getElementById("pf-md-preview");
  const form = document.getElementById("pf-form");
  const filterBtns = document.querySelectorAll("[data-pf-role]");
  const exportMdBtn = document.getElementById("pf-export-md");
  const exportJsonBtn = document.getElementById("pf-export-json");
  const copyMdBtn = document.getElementById("pf-copy-md");
  const printBtn = document.getElementById("pf-print");
  const resetBtn = document.getElementById("pf-reset");

  if (!gridEl || !form) return;

  const DEFAULT_PROJECTS = [
    {
      id: "ip_pmbus",
      title: "PMBus / SMBus Controller on CPUSS APB",
      role: "RTL Design",
      proto: "APB, PMBus, SMBus, I2C",
      clk: "100 MHz PCLK / 400 kHz SCL",
      tools: "SpyGlass Lint & CDC, Design Compiler, QuestaSim",
      metric: "0 CDC/Lint Errors • 100% Command Pass",
      summary: "Designed CPUSS APB-interfaced PMBus/SMBus slave & master controller supporting STATUS_WORD and VOUT_IN commands. Implemented oversampled SCL/SDA START/STOP edge detectors with async rst_n reset release, Toggle Pulse Synchronizer (100M->400k), and APB wait-state PREADY handshaking."
    },
    {
      id: "ip_axi_ahb_fifo",
      title: "AXI4-to-AHB Width Converter & Async Gray FIFO",
      role: "Lint / CDC / STA",
      proto: "AXI4, AHB-Lite (SPLIT/RETRY), Gray Async FIFO",
      clk: "300 MHz AXI / 150 MHz AHB",
      tools: "SpyGlass, Genus, Tempus / PrimeTime, Conformal LEC",
      metric: "0 Setup/Hold Violations • 100% LEC Mapped",
      summary: "Architected 64-to-32 bit AXI4/AHB bridge using a 64-entry Gray Async FIFO, narrow/unaligned WSTRB byte-lane steering, and 4KB/1KB burst boundary splitters. Resolved post-synth hold violations cleanly and achieved 100% golden-vs-revised LEC equivalence."
    },
    {
      id: "ip_satcom_ptp",
      title: "SatCom Receiver & IEEE 1588 PTP HW Timestamping",
      role: "FPGA / PTP",
      proto: "GMII/RGMII Ethernet, AXI4-Stream, PTP",
      clk: "300 MHz DSP / 125 MHz GMII / 100 MHz AXI",
      tools: "Xilinx Vivado Block Design, SDK/Vitis, ILA / ChipScope",
      metric: "< 8 ns Timestamp Precision • Board Verified",
      summary: "Integrated CPUSS subsystem with Tri-Mode Ethernet MAC and hardware Start-of-Frame Delimiter (SFD) timestamp capture unit at GMII boundary. Built baremetal C SDK validation sequences and debugged live hardware crossings using Vivado ILA probes."
    },
    {
      id: "ip_uvm_arb",
      title: "Multi-Master AHB Arbiter & UVM Scoreboard",
      role: "DV / UVM",
      proto: "AHB (16 Masters, HLOCK, HSPLITx)",
      clk: "200 MHz HCLK",
      tools: "VCS / Questa UVM 1.2, SVA, Verdi",
      metric: "99.1% Code & Functional Coverage",
      summary: "Built reusable UVM Verification Environment with randomized HBUSREQ/HLOCK sequences, passive bus monitor, golden reference scoreboard, and SVA assertions covering 2-cycle ERROR/SPLIT/RETRY envelopes and early burst termination."
    }
  ];

  let projects = [];
  let activeRole = "all";

  function loadProjects() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      projects = saved ? JSON.parse(saved) : [...DEFAULT_PROJECTS];
      if (!Array.isArray(projects) || !projects.length) projects = [...DEFAULT_PROJECTS];
    } catch (_) {
      projects = [...DEFAULT_PROJECTS];
    }
  }

  function saveProjects() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(projects)); } catch (_) {}
  }

  function updateMarkdown() {
    const md = [
      "# VLSI IP & SoC Engineering Portfolio",
      `_Generated via Silogenix (silogenix.github.io) — ${projects.length} Documented Projects_`,
      ""
    ];
    projects.forEach((p, idx) => {
      md.push(`## ${idx + 1}. ${p.title} (${p.role})`);
      md.push(`- **Protocols / Interfaces:** ${p.proto}`);
      md.push(`- **Clock Domains & F_max:** ${p.clk}`);
      md.push(`- **EDA Flow & Tools:** ${p.tools}`);
      md.push(`- **Verification / Signoff:** ${p.metric}`);
      md.push(`- **Summary:** ${p.summary}`);
      md.push("");
    });
    mdArea.value = md.join("\n");
    mdArea.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function render() {
    const shown = activeRole === "all" ? projects : projects.filter((p) => p.role === activeRole);
    gridEl.innerHTML = shown.map((p) => `
      <article class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.5rem;">
          <span class="tag">${p.role}</span>
          <button type="button" class="btn btn-sm btn-ghost" data-pf-del="${p.id}" aria-label="Delete project ${p.title}">Remove</button>
        </div>
        <h3>${p.title}</h3>
        <div class="chip-row" style="margin:0.55rem 0;">
          <span class="mini-chip">${p.proto}</span>
          <span class="mini-chip">${p.clk}</span>
        </div>
        <p style="margin-bottom:0.6rem;">${p.summary}</p>
        <div class="formula-box">Tools: ${p.tools}\nSignoff: ${p.metric}</div>
      </article>
    `).join("") || `<p style="color:var(--muted);">No projects match this filter yet. Add one below!</p>`;

    gridEl.querySelectorAll("[data-pf-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        projects = projects.filter((p) => p.id !== btn.dataset.pfDel);
        saveProjects();
        render();
      });
    });

    updateMarkdown();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const item = {
      id: `ip_${Date.now()}`,
      title: document.getElementById("pf-title").value.trim(),
      role: document.getElementById("pf-role").value,
      proto: document.getElementById("pf-proto").value.trim(),
      clk: document.getElementById("pf-clk").value.trim(),
      tools: document.getElementById("pf-tools").value.trim(),
      metric: document.getElementById("pf-metric").value.trim(),
      summary: document.getElementById("pf-summary").value.trim()
    };
    projects.unshift(item);
    saveProjects();
    form.reset();
    render();
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeRole = btn.dataset.pfRole;
      render();
    });
  });

  exportMdBtn.addEventListener("click", () => {
    const blob = new Blob([mdArea.value], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "SILOGENIX_IP_PORTFOLIO.md";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  exportJsonBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(projects, null, 2)], { type: "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "silogenix_portfolio.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  copyMdBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(mdArea.value); copyMdBtn.textContent = "Copied!"; setTimeout(() => { copyMdBtn.textContent = "Copy Markdown"; }, 1400); } catch (_) {}
  });

  printBtn.addEventListener("click", () => window.print());

  resetBtn.addEventListener("click", () => {
    projects = [...DEFAULT_PROJECTS];
    saveProjects();
    render();
  });

  loadProjects();
  render();
})();
