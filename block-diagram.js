/* Veltrix — Interactive SoC Block Diagram Builder */
(function () {
  const svgEl = document.getElementById("bd-svg");
  const presetSel = document.getElementById("bd-preset");
  const connectBtn = document.getElementById("bd-connect-mode");
  const protoSel = document.getElementById("bd-wire-proto");
  const exportSvgBtn = document.getElementById("bd-export-svg");
  const clearBtn = document.getElementById("bd-clear");
  const statusEl = document.getElementById("bd-status");
  const rtlArea = document.getElementById("bd-rtl-code");
  const auditEl = document.getElementById("bd-audit-log");
  const countChip = document.getElementById("bd-count-chip");
  const copyRtlBtn = document.getElementById("bd-copy-rtl");
  const dlRtlBtn = document.getElementById("bd-dl-rtl");

  const propName = document.getElementById("bd-prop-name");
  const propClk = document.getElementById("bd-prop-clk");
  const propWidth = document.getElementById("bd-prop-width");
  const propApply = document.getElementById("bd-prop-apply");
  const propDel = document.getElementById("bd-prop-del");

  if (!svgEl) return;

  const BLOCK_TEMPLATES = {
    cpuss: { label: "CPUSS Host", clk: "clk_100m", width: 32, color: "#38bdf8", tag: "MASTER" },
    bridge: { label: "AHB2APB Bridge", clk: "clk_100m", width: 32, color: "#a78bfa", tag: "BRIDGE" },
    dma: { label: "DMA Engine", clk: "clk_300m", width: 64, color: "#38bdf8", tag: "MASTER" },
    rcc: { label: "RCC / PLL", clk: "clk_ref", width: 1, color: "#f59e0b", tag: "CLK/RST" },
    fifo: { label: "Async FIFO", clk: "cdc_dual", width: 32, color: "#4ade80", tag: "CDC" },
    sram: { label: "SRAM Macro", clk: "clk_100m", width: 64, color: "#22d3ee", tag: "MEM" },
    cdc: { label: "2-FF Sync", clk: "cdc_dual", width: 1, color: "#4ade80", tag: "CDC" },
    aes: { label: "AES / Crypto", clk: "clk_300m", width: 128, color: "#a78bfa", tag: "ACCEL" },
    pmbus: { label: "PMBus / SMBus", clk: "scl_400k", width: 8, color: "#f59e0b", tag: "SLAVE" },
    spi: { label: "SPI Master", clk: "sclk_25m", width: 8, color: "#38bdf8", tag: "PERIPH" },
    uart: { label: "UART TX/RX", clk: "clk_100m", width: 8, color: "#4ade80", tag: "PERIPH" },
    custom: { label: "Custom RTL IP", clk: "clk_100m", width: 32, color: "#e2e8f0", tag: "USER IP" }
  };

  let nodes = [];
  let links = [];
  let nextId = 1;
  let selectedId = null;
  let connectMode = false;
  let connectSrcId = null;
  let dragState = null;

  function loadPreset(key) {
    nextId = 1;
    selectedId = null;
    connectSrcId = null;
    if (key === "cpuss_pmbus") {
      nodes = [
        { id: "n1", type: "rcc", label: "RCC / PLL", x: 38, y: 40, clk: "clk_ref", width: 1, color: "#f59e0b", tag: "CLK/RST" },
        { id: "n2", type: "cpuss", label: "CPUSS Core", x: 38, y: 200, clk: "clk_100m", width: 32, color: "#38bdf8", tag: "MASTER" },
        { id: "n3", type: "bridge", label: "AHB2APB Bridge", x: 290, y: 200, clk: "clk_100m", width: 32, color: "#a78bfa", tag: "BRIDGE" },
        { id: "n4", type: "pmbus", label: "PMBus / SMBus IP", x: 560, y: 120, clk: "clk_100m", width: 8, color: "#f59e0b", tag: "SLAVE" },
        { id: "n5", type: "custom", label: "Power Sensor I2C", x: 560, y: 310, clk: "scl_400k", width: 8, color: "#4ade80", tag: "EXT" }
      ];
      links = [
        { id: "l1", from: "n1", to: "n2", proto: "CLK/RST" },
        { id: "l2", from: "n2", to: "n3", proto: "AHB-Lite" },
        { id: "l3", from: "n3", to: "n4", proto: "APB" },
        { id: "l4", from: "n4", to: "n5", proto: "PMBus/I2C" }
      ];
      nextId = 6;
    } else if (key === "dma_async_fifo") {
      nodes = [
        { id: "n1", type: "dma", label: "Fast DMA (300M)", x: 48, y: 185, clk: "clk_300m", width: 64, color: "#38bdf8", tag: "MASTER" },
        { id: "n2", type: "fifo", label: "Gray Async FIFO", x: 335, y: 185, clk: "cdc_dual", width: 64, color: "#4ade80", tag: "CDC" },
        { id: "n3", type: "sram", label: "Dual-Port SRAM", x: 615, y: 185, clk: "clk_100m", width: 64, color: "#22d3ee", tag: "MEM" }
      ];
      links = [
        { id: "l1", from: "n1", to: "n2", proto: "AXI4" },
        { id: "l2", from: "n2", to: "n3", proto: "CDC Sync" }
      ];
      nextId = 4;
    } else if (key === "axi_ahb_bridge") {
      nodes = [
        { id: "n1", type: "cpuss", label: "AXI4 Master", x: 48, y: 185, clk: "clk_200m", width: 64, color: "#38bdf8", tag: "MASTER" },
        { id: "n2", type: "bridge", label: "AXI2AHB Bridge", x: 330, y: 185, clk: "clk_200m", width: 32, color: "#a78bfa", tag: "BRIDGE" },
        { id: "n3", type: "spi", label: "16b SPI Slave", x: 615, y: 95, clk: "sclk_25m", width: 16, color: "#38bdf8", tag: "PERIPH" },
        { id: "n4", type: "uart", label: "UART Controller", x: 615, y: 275, clk: "clk_200m", width: 8, color: "#4ade80", tag: "PERIPH" }
      ];
      links = [
        { id: "l1", from: "n1", to: "n2", proto: "AXI4" },
        { id: "l2", from: "n2", to: "n3", proto: "AHB-Lite" },
        { id: "l3", from: "n2", to: "n4", proto: "AHB-Lite" }
      ];
      nextId = 5;
    } else {
      nodes = [];
      links = [];
    }
    syncInspector();
    render();
  }

  function sanitizeIdent(str) {
    return (str || "ip_blk").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "ip_blk";
  }

  function syncInspector() {
    const n = nodes.find((x) => x.id === selectedId);
    const has = Boolean(n);
    propName.disabled = !has;
    propClk.disabled = !has;
    propWidth.disabled = !has;
    propApply.disabled = !has;
    propDel.disabled = !has;
    if (n) {
      propName.value = n.label;
      propClk.value = n.clk;
      propWidth.value = n.width;
    } else {
      propName.value = "";
      propClk.value = "";
      propWidth.value = "32";
    }
  }

  function svgCoord(evt) {
    const rect = svgEl.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / rect.width) * 860;
    const y = ((evt.clientY - rect.top) / rect.height) * 460;
    return { x, y };
  }

  function isCdcMismatch(a, b) {
    if (!a || !b) return false;
    if (a.clk === "clk_ref" || b.clk === "clk_ref") return false;
    if (a.clk === "cdc_dual" || b.clk === "cdc_dual") return false;
    return a.clk !== b.clk;
  }

  function generateRtl() {
    const clks = Array.from(new Set(nodes.map((n) => sanitizeIdent(n.clk)).filter((c) => c && c !== "cdc_dual")));
    if (!clks.length) clks.push("clk_sys");

    const lines = [
      "// Auto-generated SoC Architectural Top Wrapper (Veltrix Block Diagram Builder)",
      "module soc_top (",
      clks.map((c) => `  input  wire ${c},`).join("\n"),
      "  input  wire rst_n,",
      "  output wire sys_active",
      ");",
      "  assign sys_active = rst_n;",
      ""
    ];

    if (links.length) {
      lines.push("  // Interconnect bus bundles generated from canvas wires");
      links.forEach((lk, idx) => {
        const a = nodes.find((n) => n.id === lk.from);
        const b = nodes.find((n) => n.id === lk.to);
        if (!a || !b) return;
        const w = Math.max(a.width || 32, b.width || 32);
        const sig = `bus_${idx}_${sanitizeIdent(a.label)}_to_${sanitizeIdent(b.label)}`;
        const tag = isCdcMismatch(a, b) ? " // CDC WARNING: Insert Sync/Async FIFO!" : "";
        lines.push(`  wire [${w - 1}:0] ${sig};${tag}`);
      });
      lines.push("");
    }

    lines.push("  // Subsystem IP instantiations with valid clock port wiring");
    nodes.forEach((n, idx) => {
      const mod = `veltrix_${sanitizeIdent(n.type)}`;
      const inst = `u_${sanitizeIdent(n.label)}_${idx}`;
      lines.push(`  ${mod} #(.DATA_W(${n.width})) ${inst} (`);
      if (n.clk === "cdc_dual") {
        lines.push(`    .wclk  (${clks[0]}),`);
        lines.push(`    .rclk  (${clks[clks.length - 1]}),`);
      } else {
        lines.push(`    .clk   (${sanitizeIdent(n.clk)}),`);
      }
      lines.push(`    .rst_n (rst_n)`);
      lines.push(`  );`);
    });

    lines.push("endmodule");
    rtlArea.value = lines.join("\n");
    rtlArea.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function renderAudit() {
    countChip.textContent = `${nodes.length} Blocks • ${links.length} Links`;
    const domains = Array.from(new Set(nodes.map((n) => n.clk)));
    const warnings = [];
    const safeBridges = [];

    links.forEach((lk) => {
      const a = nodes.find((n) => n.id === lk.from);
      const b = nodes.find((n) => n.id === lk.to);
      if (!a || !b) return;
      if (isCdcMismatch(a, b) && lk.proto !== "CDC Sync") {
        warnings.push(`<li><strong>CDC Boundary Alert:</strong> <code>${a.label}</code> (<code>${a.clk}</code>) &rarr; <code>${b.label}</code> (<code>${b.clk}</code>) over <code>${lk.proto}</code>. Insert a Gray Async FIFO or 2-FF/Toggle Synchronizer!</li>`);
      } else if (a.clk === "cdc_dual" || b.clk === "cdc_dual" || lk.proto === "CDC Sync") {
        safeBridges.push(`<li><strong>Safe CDC Boundary:</strong> Synchronizer / Async FIFO bridges <code>${a.label}</code> &rarr; <code>${b.label}</code> cleanly.</li>`);
      }
    });

    let html = `<p><strong>Active Clock Domains (${domains.length}):</strong> ${domains.map((d) => `<code>${d}</code>`).join(", ") || "None"}</p>`;
    if (warnings.length) {
      html += `<ul style="margin:0.65rem 0 0 1.15rem;color:#fca5a5;">${warnings.join("")}</ul>`;
    } else if (nodes.length) {
      html += `<p style="margin-top:0.55rem;color:#86efac;"><strong>Signoff Status:</strong> Zero un-synchronized CDC crossings detected on wired links.</p>`;
    }
    if (safeBridges.length) {
      html += `<ul style="margin:0.5rem 0 0 1.15rem;color:#86efac;">${safeBridges.join("")}</ul>`;
    }
    html += `<p style="margin-top:0.75rem;color:var(--muted);font-size:0.8rem;">Tip: Click any block to adjust its Clock Domain (e.g. <code>clk_300m</code> vs <code>clk_100m</code>) and watch the CDC detector &amp; Verilog wrapper update immediately.</p>`;
    auditEl.innerHTML = html;
  }

  function render() {
    const NS = "http://www.w3.org/2000/svg";
    svgEl.innerHTML = "";

    const defs = document.createElementNS(NS, "defs");
    defs.innerHTML = `
      <pattern id="bd-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" stroke-width="1"/>
      </pattern>
      <marker id="bd-arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
      </marker>
      <marker id="bd-arr-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#f87171"/>
      </marker>
    `;
    svgEl.appendChild(defs);

    const bg = document.createElementNS(NS, "rect");
    bg.setAttribute("width", "860");
    bg.setAttribute("height", "460");
    bg.setAttribute("fill", "url(#bd-grid)");
    svgEl.appendChild(bg);

    // Draw wires
    links.forEach((lk) => {
      const a = nodes.find((n) => n.id === lk.from);
      const b = nodes.find((n) => n.id === lk.to);
      if (!a || !b) return;
      const x1 = a.x + 88;
      const y1 = a.y + 42;
      const x2 = b.x + 88;
      const y2 = b.y + 42;
      const warn = isCdcMismatch(a, b) && lk.proto !== "CDC Sync";
      const stroke = warn ? "#f87171" : "#38bdf8";

      const midX = (x1 + x2) / 2;
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", stroke);
      path.setAttribute("stroke-width", warn ? "2.5" : "2.1");
      if (warn) path.setAttribute("stroke-dasharray", "6 4");
      path.setAttribute("marker-end", warn ? "url(#bd-arr-warn)" : "url(#bd-arr-ok)");
      svgEl.appendChild(path);

      const pill = document.createElementNS(NS, "rect");
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      pill.setAttribute("x", mx - 38);
      pill.setAttribute("y", my - 11);
      pill.setAttribute("width", "76");
      pill.setAttribute("height", "20");
      pill.setAttribute("rx", "10");
      pill.setAttribute("fill", "#0c1322");
      pill.setAttribute("stroke", stroke);
      pill.style.cursor = "pointer";
      pill.title = "Click wire badge to remove link";
      pill.addEventListener("click", (e) => {
        e.stopPropagation();
        links = links.filter((x) => x.id !== lk.id);
        render();
      });
      svgEl.appendChild(pill);

      const lbl = document.createElementNS(NS, "text");
      lbl.setAttribute("x", mx);
      lbl.setAttribute("y", my + 3);
      lbl.setAttribute("text-anchor", "middle");
      lbl.setAttribute("fill", warn ? "#fca5a5" : "#e2e8f0");
      lbl.setAttribute("font-size", "9.5");
      lbl.setAttribute("font-family", "ui-monospace,Menlo,monospace");
      lbl.style.pointerEvents = "none";
      lbl.textContent = lk.proto;
      svgEl.appendChild(lbl);
    });

    // Draw nodes
    nodes.forEach((n) => {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("transform", `translate(${n.x}, ${n.y})`);
      g.style.cursor = connectMode ? "crosshair" : "grab";

      const isSel = n.id === selectedId || n.id === connectSrcId;
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("width", "176");
      rect.setAttribute("height", "84");
      rect.setAttribute("rx", "10");
      rect.setAttribute("fill", "#111b2e");
      rect.setAttribute("stroke", isSel ? "#4ade80" : n.color);
      rect.setAttribute("stroke-width", isSel ? "2.6" : "1.8");
      g.appendChild(rect);

      const bar = document.createElementNS(NS, "rect");
      bar.setAttribute("width", "176");
      bar.setAttribute("height", "22");
      bar.setAttribute("rx", "10");
      bar.setAttribute("fill", "rgba(56,189,248,0.12)");
      g.appendChild(bar);

      const tag = document.createElementNS(NS, "text");
      tag.setAttribute("x", "10");
      tag.setAttribute("y", "15");
      tag.setAttribute("fill", n.color);
      tag.setAttribute("font-size", "9.5");
      tag.setAttribute("font-weight", "700");
      tag.setAttribute("font-family", "ui-monospace,Menlo,monospace");
      tag.textContent = `${n.tag} • ${n.width}b`;
      g.appendChild(tag);

      const title = document.createElementNS(NS, "text");
      title.setAttribute("x", "88");
      title.setAttribute("y", "47");
      title.setAttribute("text-anchor", "middle");
      title.setAttribute("fill", "#e2e8f0");
      title.setAttribute("font-size", "12.5");
      title.setAttribute("font-weight", "700");
      title.textContent = n.label;
      g.appendChild(title);

      const clkText = document.createElementNS(NS, "text");
      clkText.setAttribute("x", "88");
      clkText.setAttribute("y", "68");
      clkText.setAttribute("text-anchor", "middle");
      clkText.setAttribute("fill", "#94a3b8");
      clkText.setAttribute("font-size", "10");
      clkText.setAttribute("font-family", "ui-monospace,Menlo,monospace");
      clkText.textContent = `CLK: ${n.clk}`;
      g.appendChild(clkText);

      g.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        if (connectMode) {
          if (!connectSrcId) {
            connectSrcId = n.id;
            statusEl.className = "sim-status ok";
            statusEl.textContent = `Source selected: ${n.label}. Now click destination block to wire (${protoSel.value}).`;
            render();
          } else if (connectSrcId !== n.id) {
            links.push({ id: `l${Date.now()}`, from: connectSrcId, to: n.id, proto: protoSel.value });
            statusEl.className = "sim-status ok";
            statusEl.textContent = `Connected ${nodes.find((x) => x.id === connectSrcId).label} -> ${n.label} via ${protoSel.value}.`;
            connectSrcId = null;
            render();
          } else {
            connectSrcId = null;
            render();
          }
          return;
        }
        selectedId = n.id;
        syncInspector();
        const pt = svgCoord(e);
        dragState = { id: n.id, offX: pt.x - n.x, offY: pt.y - n.y };
        render();
      });

      svgEl.appendChild(g);
    });

    generateRtl();
    renderAudit();
  }

  window.addEventListener("mousemove", (e) => {
    if (!dragState) return;
    const pt = svgCoord(e);
    const n = nodes.find((x) => x.id === dragState.id);
    if (!n) return;
    n.x = Math.max(12, Math.min(672, Math.round(pt.x - dragState.offX)));
    n.y = Math.max(12, Math.min(364, Math.round(pt.y - dragState.offY)));
    render();
  });

  window.addEventListener("mouseup", () => { dragState = null; });

  document.querySelectorAll("[data-bd-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tpl = BLOCK_TEMPLATES[btn.dataset.bdAdd] || BLOCK_TEMPLATES.custom;
      const idx = nextId++;
      const n = {
        id: `n${idx}`,
        type: btn.dataset.bdAdd,
        label: tpl.label,
        x: 60 + ((idx * 42) % 420),
        y: 60 + ((idx * 36) % 240),
        clk: tpl.clk,
        width: tpl.width,
        color: tpl.color,
        tag: tpl.tag
      };
      nodes.push(n);
      selectedId = n.id;
      syncInspector();
      statusEl.className = "sim-status ok";
      statusEl.textContent = `Added block "${n.label}" (${n.clk}, ${n.width}-bit). Drag to position or wire with Connect Mode.`;
      render();
    });
  });

  connectBtn.addEventListener("click", () => {
    connectMode = !connectMode;
    connectSrcId = null;
    connectBtn.textContent = `Connect Mode: ${connectMode ? "ON" : "OFF"}`;
    connectBtn.classList.toggle("btn-primary", connectMode);
    connectBtn.classList.toggle("btn-ghost", !connectMode);
    statusEl.textContent = connectMode
      ? `Connect Mode ON: Click a source block, then a destination block to draw a ${protoSel.value} link.`
      : "Connect Mode OFF: Drag blocks freely or click any block to inspect.";
    render();
  });

  propApply.addEventListener("click", () => {
    const n = nodes.find((x) => x.id === selectedId);
    if (!n) return;
    n.label = propName.value.trim() || n.label;
    n.clk = propClk.value.trim() || n.clk;
    n.width = Math.max(1, parseInt(propWidth.value, 10) || 32);
    render();
  });

  propDel.addEventListener("click", () => {
    if (!selectedId) return;
    nodes = nodes.filter((n) => n.id !== selectedId);
    links = links.filter((l) => l.from !== selectedId && l.to !== selectedId);
    selectedId = null;
    syncInspector();
    render();
  });

  presetSel.addEventListener("change", () => loadPreset(presetSel.value));
  clearBtn.addEventListener("click", () => {
    presetSel.value = "blank";
    loadPreset("blank");
  });

  exportSvgBtn.addEventListener("click", () => {
    const src = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([src], { type: "image/svg+xml;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "veltrix_soc_architecture.svg";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  copyRtlBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(rtlArea.value); copyRtlBtn.textContent = "Copied!"; setTimeout(() => { copyRtlBtn.textContent = "Copy Verilog"; }, 1400); } catch (_) {}
  });

  dlRtlBtn.addEventListener("click", () => {
    const blob = new Blob([rtlArea.value], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "soc_top.v";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  loadPreset("cpuss_pmbus");
})();
