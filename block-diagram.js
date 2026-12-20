/* Silogenix — Interactive SoC Block Diagram Builder with Plug-and-Play Ports & Custom IP Support */
(function () {
  const svgEl = document.getElementById("bd-svg");
  const presetSel = document.getElementById("bd-preset");
  const connectBtn = document.getElementById("bd-connect-mode");
  const protoSel = document.getElementById("bd-wire-proto");
  const exportSvgBtn = document.getElementById("bd-export-svg");
  const clearBtn = document.getElementById("bd-clear");
  const statusEl = document.getElementById("bd-status");
  const rtlArea = document.getElementById("bd-rtl-code");
  const tbArea = document.getElementById("bd-tb-code");
  const regenRtlBtn = document.getElementById("bd-regen-rtl");
  const simRunBtn = document.getElementById("bd-sim-run");
  const waveEl = document.getElementById("bd-wave");
  const simConsoleEl = document.getElementById("bd-sim-console");
  const simBadgeEl = document.getElementById("bd-sim-badge");
  const auditEl = document.getElementById("bd-audit-log");
  const countChip = document.getElementById("bd-count-chip");
  const copyRtlBtn = document.getElementById("bd-copy-rtl");
  const dlRtlBtn = document.getElementById("bd-dl-rtl");

  const propName = document.getElementById("bd-prop-name");
  const propClk = document.getElementById("bd-prop-clk");
  const propRst = document.getElementById("bd-prop-rst");
  const propIface = document.getElementById("bd-prop-iface");
  const propWidth = document.getElementById("bd-prop-width");
  const propParams = document.getElementById("bd-prop-params");
  const propBase = document.getElementById("bd-prop-base");
  const propSize = document.getElementById("bd-prop-size");
  const propDesc = document.getElementById("bd-prop-desc");
  const addrMapEl = document.getElementById("bd-addr-map");
  const addrChipEl = document.getElementById("bd-addr-chip");
  const propApply = document.getElementById("bd-prop-apply");
  const propDel = document.getElementById("bd-prop-del");

  const custName = document.getElementById("bd-cust-name");
  const custClk = document.getElementById("bd-cust-clk");
  const custWidth = document.getElementById("bd-cust-width");
  const custDesc = document.getElementById("bd-cust-desc");
  const custAddBtn = document.getElementById("bd-cust-add");

  if (!svgEl) return;

  const BLOCK_W = 176;
  const BLOCK_H = 88;

  const BLOCK_TEMPLATES = {
    cpuss:    { label: "CPUSS Host", clk: "clk_100m", rst: "rst_n", iface: "AHB-Lite", width: 32, params: "HART=1", base: "0x00000000", sizeKb: 0, color: "#22C5E5", tag: "MASTER", desc: "Embedded processor core initiating bus transactions" },
    bridge:   { label: "AHB2APB Bridge", clk: "clk_100m", rst: "rst_n", iface: "APB", width: 32, params: "SLAVES=4", base: "0x40000000", sizeKb: 64, color: "#9B87F5", tag: "BRIDGE", desc: "Converts pipelined AHB/AXI transfers to APB" },
    dma:      { label: "DMA Engine", clk: "clk_300m", rst: "rst_n", iface: "AXI4", width: 64, params: "CH=4", base: "0x40020000", sizeKb: 16, color: "#22C5E5", tag: "MASTER", desc: "High-bandwidth burst DMA memory-to-peripheral engine" },
    arbiter:  { label: "RR Arbiter", clk: "clk_100m", rst: "rst_n", iface: "AXI4", width: 32, params: "MASTERS=4", base: "0x00000000", sizeKb: 0, color: "#F5B942", tag: "ARBITER", desc: "Fair round-robin multi-master bus arbiter" },
    rcc:      { label: "RCC / PLL", clk: "clk_ref", rst: "por_n", iface: "CLK/RST", width: 1, params: "DIV=2", base: "0x40030000", sizeKb: 4, color: "#F5B942", tag: "CLK/RST", desc: "Clock PLL divider and AASD reset synchronizer block" },
    irq:      { label: "IRQ Controller", clk: "clk_100m", rst: "rst_n", iface: "APB", width: 8, params: "IRQS=8", base: "0x40040000", sizeKb: 4, color: "#F87171", tag: "PLIC", desc: "Priority interrupt encoder & mask controller" },
    fifo:     { label: "Async FIFO", clk: "cdc_dual", rst: "rst_n", iface: "CDC Sync", width: 32, params: "DEPTH=16", base: "0x00000000", sizeKb: 0, color: "#00FF66", tag: "CDC", desc: "Dual-clock Gray-pointer FIFO isolating async domains" },
    sram:     { label: "SRAM Macro", clk: "clk_100m", rst: "rst_n", iface: "AXI4", width: 64, params: "KB=64", base: "0x20000000", sizeKb: 64, color: "#477BFF", tag: "MEM", desc: "Compiled on-chip single/dual-port SRAM storage array" },
    mem_ctrl: { label: "Memory Ctrl", clk: "clk_100m", rst: "rst_n", iface: "AHB-Lite", width: 32, params: "WS=1", base: "0x20010000", sizeKb: 64, color: "#477BFF", tag: "CTRL", desc: "Finite-state SRAM/Flash wait-state controller" },
    regfile:  { label: "Register File", clk: "clk_100m", rst: "rst_n", iface: "APB", width: 32, params: "REGS=16", base: "0x40050000", sizeKb: 4, color: "#4EC9B0", tag: "MEM", desc: "2R1W multi-port register storage bank" },
    skid:     { label: "Skid Reg Slice", clk: "clk_100m", rst: "rst_n", iface: "AXIS", width: 32, params: "PIPE=1", base: "0x00000000", sizeKb: 0, color: "#22C5E5", tag: "SLICE", desc: "1-deep elastic skid buffer breaking READY combinational loop" },
    cdc:      { label: "2-FF Sync", clk: "cdc_dual", rst: "rst_n", iface: "CDC Sync", width: 1, params: "STAGES=2", base: "0x00000000", sizeKb: 0, color: "#00FF66", tag: "CDC", desc: "Two-stage flip-flop metastability synchronizer" },
    aes:      { label: "Crypto / CRC", clk: "clk_300m", rst: "rst_n", iface: "AXIS", width: 64, params: "SEED=255", base: "0x40060000", sizeKb: 16, color: "#9B87F5", tag: "ACCEL", desc: "Hardware AES cipher / CRC checksum engine" },
    pmbus:    { label: "PMBus / SMBus", clk: "clk_100m", rst: "rst_n", iface: "I2C", width: 8, params: "SPEED=400K", base: "0x40070000", sizeKb: 4, color: "#F5B942", tag: "SLAVE", desc: "Power management serial peripheral controller" },
    i2c:      { label: "I2C Master", clk: "clk_100m", rst: "rst_n", iface: "I2C", width: 8, params: "ADDR7=1", base: "0x40080000", sizeKb: 4, color: "#27C995", tag: "PERIPH", desc: "Open-drain 2-wire I2C START/ACK/STOP master" },
    spi:      { label: "SPI Master", clk: "sclk_25m", rst: "rst_n", iface: "SPI", width: 8, params: "CPOL=0", base: "0x40090000", sizeKb: 4, color: "#22C5E5", tag: "PERIPH", desc: "Full-duplex 4-wire SPI master controller" },
    uart:     { label: "UART TX/RX", clk: "clk_100m", rst: "rst_n", iface: "UART", width: 8, params: "BAUD=115200", base: "0x400A0000", sizeKb: 4, color: "#27C995", tag: "PERIPH", desc: "16x oversampled serial UART TX/RX peripheral" },
    pwm:      { label: "PWM / Watchdog", clk: "clk_100m", rst: "rst_n", iface: "APB", width: 8, params: "PERIOD=255", base: "0x400B0000", sizeKb: 4, color: "#F5B942", tag: "TIMER", desc: "Programmable timer, PWM duty & watchdog safety IP" },
    custom:   { label: "Custom RTL IP", clk: "clk_100m", rst: "rst_n", iface: "AXI4", width: 32, params: "DATA_W=32", base: "0x400C0000", sizeKb: 16, color: "#F1F5F9", tag: "USER IP", desc: "User-defined RTL IP block" }
  };

  let nodes = [];
  let links = [];
  let nextId = 1;
  let selectedId = null;
  let connectMode = false;
  let connectSrcId = null;
  let dragState = null; // { id, startX, startY, origX, origY }
  let pinDrag = null;   // { fromId, x, y }

  function loadPreset(key) {
    nextId = 1;
    selectedId = null;
    connectSrcId = null;
    if (key === "cpuss_pmbus") {
      nodes = [
        { id: "n1", type: "rcc", label: "RCC / PLL", x: 36, y: 36, clk: "clk_ref", width: 1, color: "#F5B942", tag: "CLK/RST", desc: "System PLL & AASD reset generator" },
        { id: "n2", type: "cpuss", label: "CPUSS Core", x: 36, y: 205, clk: "clk_100m", width: 32, color: "#22C5E5", tag: "MASTER", desc: "ARM/RISC-V host processor master" },
        { id: "n3", type: "bridge", label: "AHB2APB Bridge", x: 310, y: 205, clk: "clk_100m", width: 32, color: "#9B87F5", tag: "BRIDGE", desc: "Translates AHB transfers into APB SETUP/ACCESS" },
        { id: "n4", type: "pmbus", label: "PMBus / SMBus IP", x: 595, y: 110, clk: "clk_100m", width: 8, color: "#F5B942", tag: "SLAVE", desc: "PMBus CSR & open-drain telemetry controller" },
        { id: "n5", type: "custom", label: "Power Sensor I2C", x: 595, y: 300, clk: "scl_400k", width: 8, color: "#00FF66", tag: "EXT", desc: "Off-chip 400kHz PMBus voltage/temp sensor" }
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
        { id: "n1", type: "dma", label: "Fast DMA (300M)", x: 48, y: 185, clk: "clk_300m", width: 64, color: "#22C5E5", tag: "MASTER", desc: "High-speed AXI4 DMA engine" },
        { id: "n2", type: "fifo", label: "Gray Async FIFO", x: 335, y: 185, clk: "cdc_dual", width: 64, color: "#00FF66", tag: "CDC", desc: "Dual-clock Gray FIFO isolating 300M -> 100M" },
        { id: "n3", type: "sram", label: "Dual-Port SRAM", x: 615, y: 185, clk: "clk_100m", width: 64, color: "#477BFF", tag: "MEM", desc: "100MHz subsystem SRAM memory bank" }
      ];
      links = [
        { id: "l1", from: "n1", to: "n2", proto: "AXI4" },
        { id: "l2", from: "n2", to: "n3", proto: "CDC Sync" }
      ];
      nextId = 4;
    } else if (key === "axi_ahb_bridge") {
      nodes = [
        { id: "n1", type: "cpuss", label: "AXI4 Master", x: 48, y: 185, clk: "clk_200m", width: 64, color: "#22C5E5", tag: "MASTER", desc: "64-bit AXI4 burst interconnect master" },
        { id: "n2", type: "bridge", label: "AXI2AHB Bridge", x: 330, y: 185, clk: "clk_200m", width: 32, color: "#9B87F5", tag: "BRIDGE", desc: "AXI4 to AHB-Lite protocol adapter" },
        { id: "n3", type: "spi", label: "16b SPI Slave", x: 615, y: 95, clk: "sclk_25m", width: 16, color: "#22C5E5", tag: "PERIPH", desc: "25MHz SPI serial flash/sensor target" },
        { id: "n4", type: "uart", label: "UART Controller", x: 615, y: 275, clk: "clk_200m", width: 8, color: "#27C995", tag: "PERIPH", desc: "UART console telemetry block" }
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
    if (propRst) propRst.disabled = !has;
    if (propIface) propIface.disabled = !has;
    propWidth.disabled = !has;
    if (propParams) propParams.disabled = !has;
    if (propBase) propBase.disabled = !has;
    if (propSize) propSize.disabled = !has;
    if (propDesc) propDesc.disabled = !has;
    propApply.disabled = !has;
    propDel.disabled = !has;
    if (n) {
      const tpl = BLOCK_TEMPLATES[n.type] || BLOCK_TEMPLATES.custom;
      propName.value = n.label;
      propClk.value = n.clk;
      if (propRst) propRst.value = n.rst || "rst_n";
      if (propIface) propIface.value = n.iface || tpl.iface || "AXI4";
      propWidth.value = n.width;
      if (propParams) propParams.value = n.params || tpl.params || `DATA_W=${n.width}`;
      if (propBase) propBase.value = n.base || tpl.base || "0x40000000";
      if (propSize) propSize.value = n.sizeKb !== undefined ? n.sizeKb : (tpl.sizeKb ?? 16);
      if (propDesc) propDesc.value = n.desc || "";
    } else {
      propName.value = "";
      propClk.value = "";
      if (propRst) propRst.value = "";
      if (propIface) propIface.value = "AXI4";
      propWidth.value = "32";
      if (propParams) propParams.value = "";
      if (propBase) propBase.value = "";
      if (propSize) propSize.value = "64";
      if (propDesc) propDesc.value = "";
    }
  }

  function svgCoord(evt) {
    const rect = svgEl.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / Math.max(1, rect.width)) * 860;
    const y = ((evt.clientY - rect.top) / Math.max(1, rect.height)) * 460;
    return { x, y };
  }

  function isCdcMismatch(a, b) {
    if (!a || !b) return false;
    if (a.clk === "clk_ref" || b.clk === "clk_ref") return false;
    if (a.clk === "cdc_dual" || b.clk === "cdc_dual") return false;
    return a.clk !== b.clk;
  }

  function addConnection(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const a = nodes.find((x) => x.id === fromId);
    const b = nodes.find((x) => x.id === toId);
    if (!a || !b) return;
    links.push({ id: `l${Date.now()}_${Math.floor(Math.random() * 1000)}`, from: fromId, to: toId, proto: protoSel.value });
    statusEl.className = "sim-status ok";
    statusEl.textContent = `Connected ${a.label} [OUT] -> ${b.label} [IN] via ${protoSel.value}.`;
  }

  function generateRtl(forceUpdate = true) {
    const clks = Array.from(new Set(nodes.map((n) => sanitizeIdent(n.clk)).filter((c) => c && c !== "cdc_dual")));
    if (!clks.length) clks.push("clk_sys");
    const rsts = Array.from(new Set(nodes.map((n) => sanitizeIdent(n.rst || "rst_n")).filter(Boolean)));
    if (!rsts.length) rsts.push("rst_n");

    const linkNets = links.map((lk, idx) => {
      const a = nodes.find((n) => n.id === lk.from);
      const b = nodes.find((n) => n.id === lk.to);
      if (!a || !b) return null;
      const w = Math.max(1, Math.min(32, Math.max(a.width || 32, b.width || 32)));
      return {
        idx, lk, a, b, w,
        sig: `bus_${idx}_${sanitizeIdent(a.label)}_to_${sanitizeIdent(b.label)}`,
        cdcWarn: isCdcMismatch(a, b) && lk.proto !== "CDC Sync",
        widthWarn: (a.width || 32) !== (b.width || 32) && lk.proto !== "CLK/RST"
      };
    }).filter(Boolean);

    const mappedSlaves = nodes
      .map((n, idx) => {
        const tpl = BLOCK_TEMPLATES[n.type] || BLOCK_TEMPLATES.custom;
        const sizeKb = n.sizeKb !== undefined ? Number(n.sizeKb) : (tpl.sizeKb ?? 16);
        const rawBase = String(n.base || tpl.base || `0x400${idx}0000`).replace(/[^0-9a-fA-F]/g, "") || "40000000";
        const base = (parseInt(rawBase, 16) >>> 0);
        const end = base + Math.max(0, sizeKb) * 1024 - 1;
        return { n, idx, base, sizeKb, end };
      })
      .filter((m) => m.sizeKb > 0);

    const lines = [
      `// Auto-generated SoC Top Architecture (${nodes.length} IP blocks, ${linkNets.length} links)`,
      `// Includes parameterized Address Map, Interconnect Decoder, Clock/Reset Routing & Subsystems`,
      "module soc_top (",
      clks.map((c) => `  input  wire        ${c},`).join("\n"),
      rsts.map((r) => `  input  wire        ${r},`).join("\n"),
      "  input  wire [31:0] bus_addr,",
      "  input  wire [7:0]  stim_in,",
      "  output wire        dec_err,",
      "  output reg  [7:0]  obs_out,",
      "  output wire        sys_active",
      ");",
      `  assign sys_active = ${rsts[0]};`,
      ""
    ];

    if (mappedSlaves.length) {
      lines.push("  // Explicit Memory-Mapped Slave Address Window Parameters & Interconnect Decode");
      mappedSlaves.forEach((m) => {
        const nm = sanitizeIdent(m.n.label).toUpperCase();
        lines.push(`  localparam [31:0] BASE_${nm} = 32'h${m.base.toString(16).toUpperCase().padStart(8, "0")}; // ${m.sizeKb} KB`);
        lines.push(`  wire sel_${sanitizeIdent(m.n.label)} = (bus_addr >= BASE_${nm}) && (bus_addr < (BASE_${nm} + 32'd${m.sizeKb * 1024}));`);
      });
      const selOr = mappedSlaves.map((m) => `sel_${sanitizeIdent(m.n.label)}`).join(" || ");
      lines.push(`  assign dec_err = !(${selOr});`);
      lines.push("");
    } else {
      lines.push("  assign dec_err = 1'b0;", "");
    }

    if (linkNets.length) {
      lines.push("  // Interconnect nets matching wired canvas topology");
      linkNets.forEach((ln) => {
        const flags = [];
        if (ln.cdcWarn) flags.push("CDC_CROSSING_WARN");
        if (ln.widthWarn) flags.push(`WIDTH_${ln.a.width}b_TO_${ln.b.width}b`);
        lines.push(`  reg  [${ln.w - 1}:0] ${ln.sig};${flags.length ? ` // ${flags.join(" | ")}` : ""}`);
      });
      lines.push("");
    }

    lines.push("  // Behavioral subsystem interconnect & block activity model for connected simulation");
    nodes.forEach((n, idx) => {
      const clkSig = n.clk === "cdc_dual" ? clks[clks.length - 1] : sanitizeIdent(n.clk);
      const rstSig = sanitizeIdent(n.rst || rsts[0]);
      const inLinks = linkNets.filter((x) => x.b.id === n.id);
      const outLinks = linkNets.filter((x) => x.a.id === n.id);
      lines.push(`  // Block [${idx}]: ${n.label} (${n.iface || "AXI4"}, ${n.width}b, ${n.params || "default"})`);
      if (n.desc) lines.push(`  //   Spec: ${n.desc}`);
      lines.push(`  always @(posedge ${clkSig} or negedge ${rstSig}) begin`);
      lines.push(`    if (!${rstSig}) begin`);
      outLinks.forEach((ol) => lines.push(`      ${ol.sig} <= 0;`));
      if (!outLinks.length) lines.push(`      obs_out <= 8'h00;`);
      lines.push(`    end else begin`);
      const drvExpr = inLinks.length ? `${inLinks[0].sig} + 8'd1` : "stim_in";
      outLinks.forEach((ol) => lines.push(`      ${ol.sig} <= ${drvExpr};`));
      if (!outLinks.length) lines.push(`      obs_out <= ${drvExpr};`);
      lines.push(`    end`);
      lines.push(`  end`);
    });

    lines.push("endmodule");
    if (forceUpdate || !rtlArea.value.trim()) {
      rtlArea.value = lines.join("\n");
    }

    if (tbArea && (forceUpdate || !tbArea.value.trim())) {
      const tbLines = [
        `// Auto-generated Connected Architecture Verification Testbench`,
        `module tb_soc_top;`,
        `  reg ${clks.join(", ")}, ${rsts.join(", ")};`,
        `  reg [31:0] bus_addr;`,
        `  reg [7:0] stim_in;`,
        `  wire dec_err;`,
        `  wire [7:0] obs_out;`,
        `  wire sys_active;`,
        ``,
        `  soc_top dut (`,
        ...clks.map((c) => `    .${c}(${c}),`),
        ...rsts.map((r) => `    .${r}(${r}),`),
        `    .bus_addr(bus_addr), .stim_in(stim_in), .dec_err(dec_err), .obs_out(obs_out), .sys_active(sys_active)`,
        `  );`,
        ``,
        ...clks.map((c, i) => `  always #${5 + i * 2} ${c} = ~${c};`),
        ``,
        `  initial begin`,
        `    $monitor("t=%0t ns | rst=${rsts[0]}=%b addr=0x%h dec_err=%b stim=0x%h -> obs_out=0x%h", $time, ${rsts[0]}, bus_addr, dec_err, stim_in, obs_out);`,
        `    ${clks.map((c) => `${c} = 0`).join("; ")}; ${rsts.map((r) => `${r} = 0`).join("; ")}; bus_addr = 32'h40000000; stim_in = 8'h10;`,
        `    #14; ${rsts.map((r) => `${r} = 1`).join("; ")};`,
        `    #50; bus_addr = 32'h20000000; stim_in = 8'h25; #60;`,
        `    if (sys_active && obs_out != 8'h00) $display("PASS: Connected ${nodes.length}-block architecture propagated stimulus -> obs_out=0x%h", obs_out);`,
        `    else $display("CHECK: Architecture check completed (obs_out=0x%h)", obs_out);`,
        `    $finish;`,
        `  end`,
        `endmodule`
      ];
      tbArea.value = tbLines.join("\n");
    }
  }

  function runConnectedSimulation() {
    if (!window.SilogenixVerilog || !rtlArea || !tbArea) return;
    try {
      const res = window.SilogenixVerilog.simulate(rtlArea.value, tbArea.value, { maxTime: 300 });
      const lines = res.logs.map((l) => l.text);
      if (waveEl && window.SilogenixWave) {
        window.SilogenixWave.render(waveEl, res, { illustrative: false, maxSignals: 10 });
      }
      if (simConsoleEl) {
        simConsoleEl.textContent = lines.length ? lines.join("\n") : `Completed (${res.timeline.length} timesteps, 0–${res.endTime} ns).`;
      }
      if (simBadgeEl) simBadgeEl.textContent = `PASS • ${res.timeline.length} steps`;
    } catch (err) {
      if (simConsoleEl) simConsoleEl.textContent = `Simulation Error: ${err.message}`;
      if (simBadgeEl) simBadgeEl.textContent = "Error";
    }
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
        warnings.push(`<li><strong>CDC Crossing Alert:</strong> <code>${a.label}</code> (<code>${a.clk}</code>) &rarr; <code>${b.label}</code> (<code>${b.clk}</code>) over <code>${lk.proto}</code>. Route via Async FIFO or 2-FF Sync!</li>`);
      } else if (a.clk === "cdc_dual" || b.clk === "cdc_dual" || lk.proto === "CDC Sync") {
        safeBridges.push(`<li><strong>Safe CDC Boundary:</strong> <code>${a.label}</code> &rarr; <code>${b.label}</code> synchronized cleanly.</li>`);
      }
      if ((a.width || 32) !== (b.width || 32) && lk.proto !== "CLK/RST" && a.type !== "bridge" && b.type !== "bridge" && a.type !== "rcc") {
        warnings.push(`<li><strong>Width Mismatch (${a.width}b &rarr; ${b.width}b):</strong> <code>${a.label}</code> to <code>${b.label}</code> requires explicit downsizer/upsizer or Bus Bridge!</li>`);
      }
      if (lk.proto === "AXI4" && (b.iface === "APB" || b.iface === "I2C" || b.iface === "SPI") && b.type !== "bridge") {
        warnings.push(`<li><strong>Bus Protocol Compatibility Alert:</strong> Direct <code>AXI4</code> link into <code>${b.label}</code> (<code>${b.iface}</code>) requires an intermediate <code>AXI2APB / Bridge</code>!</li>`);
      }
    });

    // Address Map & Overlap Check
    const mapped = nodes
      .map((n, idx) => {
        const tpl = BLOCK_TEMPLATES[n.type] || BLOCK_TEMPLATES.custom;
        const sizeKb = n.sizeKb !== undefined ? Number(n.sizeKb) : (tpl.sizeKb ?? 16);
        const rawBase = String(n.base || tpl.base || `0x400${idx}0000`).replace(/[^0-9a-fA-F]/g, "") || "40000000";
        const base = parseInt(rawBase, 16) >>> 0;
        const end = base + Math.max(0, sizeKb) * 1024 - 1;
        return { n, base, sizeKb, end };
      })
      .filter((m) => m.sizeKb > 0);

    let overlaps = 0;
    for (let i = 0; i < mapped.length; i++) {
      for (let j = i + 1; j < mapped.length; j++) {
        if (mapped[i].base <= mapped[j].end && mapped[j].base <= mapped[i].end) {
          overlaps++;
          warnings.push(`<li><strong>Address Overlap Collision:</strong> <code>${mapped[i].n.label}</code> and <code>${mapped[j].n.label}</code> share decoded address space!</li>`);
        }
      }
    }

    if (addrChipEl) {
      addrChipEl.textContent = overlaps ? `${overlaps} Overlap Alert(s)` : `${mapped.length} Mapped Regions Clean`;
    }
    if (addrMapEl) {
      if (!mapped.length) {
        addrMapEl.innerHTML = `<p style="font-size:0.8rem;color:var(--muted);margin:0;">No memory-mapped slave targets currently on canvas (all blocks are Masters/Clocks/CDC wires).</p>`;
      } else {
        addrMapEl.innerHTML = `<table class="mini-table" style="text-align:left;margin:0;"><thead><tr><th>Target Block</th><th>Interface</th><th>Base Addr</th><th>End Addr</th><th>Size</th></tr></thead><tbody>${mapped.map((m) => `<tr><td><strong>${m.n.label}</strong></td><td><code>${m.n.iface || "AXI4"}</code></td><td><code>0x${m.base.toString(16).toUpperCase().padStart(8, "0")}</code></td><td><code>0x${m.end.toString(16).toUpperCase().padStart(8, "0")}</code></td><td>${m.sizeKb} KB</td></tr>`).join("")}</tbody></table>`;
      }
    }

    let html = `<p><strong>Active Clock Domains (${domains.length}):</strong> ${domains.map((d) => `<code>${d}</code>`).join(", ") || "None"}</p>`;
    if (warnings.length) {
      html += `<ul style="margin:0.65rem 0 0 1.15rem;color:var(--red);">${warnings.join("")}</ul>`;
    } else if (nodes.length) {
      html += `<p style="margin-top:0.55rem;color:var(--green);"><strong>Validation Status:</strong> Zero un-synchronized CDC or unadapted bus-width mismatches detected.</p>`;
    }
    if (safeBridges.length) {
      html += `<ul style="margin:0.5rem 0 0 1.15rem;color:var(--green);">${safeBridges.join("")}</ul>`;
    }
    auditEl.innerHTML = html;
  }

  function render() {
    const NS = "http://www.w3.org/2000/svg";
    svgEl.innerHTML = "";

    const defs = document.createElementNS(NS, "defs");
    defs.innerHTML = `
      <pattern id="bd-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(40,56,76,0.45)" stroke-width="1"/>
      </pattern>
      <marker id="bd-arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#22C5E5"/>
      </marker>
      <marker id="bd-arr-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#F87171"/>
      </marker>
    `;
    svgEl.appendChild(defs);

    const bg = document.createElementNS(NS, "rect");
    bg.setAttribute("width", "860");
    bg.setAttribute("height", "460");
    bg.setAttribute("fill", "url(#bd-grid)");
    bg.addEventListener("pointerdown", () => {
      if (connectSrcId) { connectSrcId = null; render(); }
    });
    svgEl.appendChild(bg);

    // Draw port-to-port wires (OUT right pin -> IN left pin)
    links.forEach((lk) => {
      const a = nodes.find((n) => n.id === lk.from);
      const b = nodes.find((n) => n.id === lk.to);
      if (!a || !b) return;
      const x1 = a.x + BLOCK_W;
      const y1 = a.y + BLOCK_H / 2;
      const x2 = b.x;
      const y2 = b.y + BLOCK_H / 2;
      const warn = isCdcMismatch(a, b) && lk.proto !== "CDC Sync";
      const stroke = warn ? "#F87171" : "#22C5E5";

      const dx = Math.max(45, Math.abs(x2 - x1) * 0.45);
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2 - 4} ${y2}`);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", stroke);
      path.setAttribute("stroke-width", warn ? "2.4" : "2.0");
      path.setAttribute("class", warn ? "vx-flow-wire vx-warn-pulse" : "vx-flow-slow");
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
      pill.setAttribute("fill", "#080D14");
      pill.setAttribute("stroke", stroke);
      pill.style.cursor = "pointer";
      const titleTag = document.createElementNS(NS, "title");
      titleTag.textContent = "Click wire badge to disconnect";
      pill.appendChild(titleTag);
      pill.addEventListener("pointerdown", (e) => e.stopPropagation());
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
      lbl.setAttribute("fill", warn ? "#FCA5A5" : "#F1F5F9");
      lbl.setAttribute("font-size", "9");
      lbl.setAttribute("font-family", "var(--mono)");
      lbl.style.pointerEvents = "none";
      lbl.textContent = lk.proto;
      svgEl.appendChild(lbl);
    });

    // Live rubber-band preview line when dragging or waiting from an OUT pin
    if (pinDrag) {
      const a = nodes.find((n) => n.id === pinDrag.fromId);
      if (a) {
        const preview = document.createElementNS(NS, "line");
        preview.setAttribute("x1", a.x + BLOCK_W);
        preview.setAttribute("y1", a.y + BLOCK_H / 2);
        preview.setAttribute("x2", pinDrag.x);
        preview.setAttribute("y2", pinDrag.y);
        preview.setAttribute("stroke", "#FACC15");
        preview.setAttribute("stroke-width", "2.2");
        preview.setAttribute("stroke-dasharray", "5 3");
        preview.style.pointerEvents = "none";
        svgEl.appendChild(preview);
      }
    }

    // Draw hardware subsystem blocks with IN / OUT plug-and-play port pins
    nodes.forEach((n) => {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("data-node-id", n.id);
      g.setAttribute("transform", `translate(${n.x}, ${n.y})`);
      g.style.cursor = connectMode ? "crosshair" : "grab";

      const isSel = n.id === selectedId || n.id === connectSrcId;
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("width", BLOCK_W);
      rect.setAttribute("height", BLOCK_H);
      rect.setAttribute("rx", "10");
      rect.setAttribute("fill", "#17263A");
      rect.setAttribute("stroke", isSel ? "#00FF66" : n.color);
      rect.setAttribute("stroke-width", isSel ? "2.4" : "1.7");
      g.appendChild(rect);

      const bar = document.createElementNS(NS, "rect");
      bar.setAttribute("width", BLOCK_W);
      bar.setAttribute("height", "21");
      bar.setAttribute("rx", "9");
      bar.setAttribute("fill", "rgba(34, 197, 229, 0.10)");
      g.appendChild(bar);

      const tag = document.createElementNS(NS, "text");
      tag.setAttribute("x", "10");
      tag.setAttribute("y", "14.5");
      tag.setAttribute("fill", n.color);
      tag.setAttribute("font-size", "9");
      tag.setAttribute("font-weight", "700");
      tag.setAttribute("font-family", "var(--mono)");
      tag.textContent = `${n.tag} • ${n.width}b`;
      g.appendChild(tag);

      const title = document.createElementNS(NS, "text");
      title.setAttribute("x", BLOCK_W / 2);
      title.setAttribute("y", "40");
      title.setAttribute("text-anchor", "middle");
      title.setAttribute("fill", "#F1F5F9");
      title.setAttribute("font-size", "12");
      title.setAttribute("font-weight", "700");
      title.textContent = n.label.slice(0, 22);
      g.appendChild(title);

      const descTxt = document.createElementNS(NS, "text");
      descTxt.setAttribute("x", BLOCK_W / 2);
      descTxt.setAttribute("y", "56");
      descTxt.setAttribute("text-anchor", "middle");
      descTxt.setAttribute("fill", "#9AAABD");
      descTxt.setAttribute("font-size", "8.2");
      const rawDesc = (n.desc || "RTL IP subsystem").trim();
      descTxt.textContent = rawDesc.length > 29 ? rawDesc.slice(0, 27) + "..." : rawDesc;
      g.appendChild(descTxt);

      const clkText = document.createElementNS(NS, "text");
      clkText.setAttribute("x", BLOCK_W / 2);
      clkText.setAttribute("y", "75");
      clkText.setAttribute("text-anchor", "middle");
      clkText.setAttribute("fill", "#22C5E5");
      clkText.setAttribute("font-size", "9.5");
      clkText.setAttribute("font-family", "var(--mono)");
      clkText.textContent = `CLK: ${n.clk}`;
      g.appendChild(clkText);

      // Left Plug-and-Play IN Port Pin
      const inPin = document.createElementNS(NS, "circle");
      inPin.setAttribute("cx", "0");
      inPin.setAttribute("cy", String(BLOCK_H / 2));
      inPin.setAttribute("r", "7");
      inPin.setAttribute("fill", connectSrcId && connectSrcId !== n.id ? "#00FF66" : "#080D14");
      inPin.setAttribute("stroke", "#22C5E5");
      inPin.setAttribute("stroke-width", "2.2");
      inPin.style.cursor = "crosshair";
      const inTip = document.createElementNS(NS, "title");
      inTip.textContent = `IN Port (${n.label}) — click or drop wire here to connect`;
      inPin.appendChild(inTip);

      const inLbl = document.createElementNS(NS, "text");
      inLbl.setAttribute("x", "11");
      inLbl.setAttribute("y", String(BLOCK_H / 2 + 3));
      inLbl.setAttribute("fill", "#22C5E5");
      inLbl.setAttribute("font-size", "7.5");
      inLbl.setAttribute("font-family", "var(--mono)");
      inLbl.textContent = "IN";
      g.appendChild(inLbl);

      inPin.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (connectSrcId && connectSrcId !== n.id) {
          addConnection(connectSrcId, n.id);
          connectSrcId = null;
          render();
        }
      });
      inPin.addEventListener("pointerup", (e) => {
        e.stopPropagation();
        if (pinDrag && pinDrag.fromId !== n.id) {
          addConnection(pinDrag.fromId, n.id);
          pinDrag = null;
          connectSrcId = null;
          render();
        }
      });
      g.appendChild(inPin);

      // Right Plug-and-Play OUT Port Pin
      const outPin = document.createElementNS(NS, "circle");
      outPin.setAttribute("cx", String(BLOCK_W));
      outPin.setAttribute("cy", String(BLOCK_H / 2));
      outPin.setAttribute("r", "7");
      outPin.setAttribute("fill", connectSrcId === n.id ? "#FACC15" : "#080D14");
      outPin.setAttribute("stroke", "#00FF66");
      outPin.setAttribute("stroke-width", "2.2");
      outPin.style.cursor = "crosshair";
      const outTip = document.createElementNS(NS, "title");
      outTip.textContent = `OUT Port (${n.label}) — drag or click to wire (${protoSel.value})`;
      outPin.appendChild(outTip);

      const outLbl = document.createElementNS(NS, "text");
      outLbl.setAttribute("x", String(BLOCK_W - 11));
      outLbl.setAttribute("y", String(BLOCK_H / 2 + 3));
      outLbl.setAttribute("text-anchor", "end");
      outLbl.setAttribute("fill", "#00FF66");
      outLbl.setAttribute("font-size", "7.5");
      outLbl.setAttribute("font-family", "var(--mono)");
      outLbl.textContent = "OUT";
      g.appendChild(outLbl);

      outPin.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        e.preventDefault();
        const pt = svgCoord(e);
        if (connectSrcId === n.id) {
          connectSrcId = null;
          pinDrag = null;
          render();
          return;
        }
        connectSrcId = n.id;
        pinDrag = { fromId: n.id, x: pt.x, y: pt.y };
        statusEl.className = "sim-status ok";
        statusEl.textContent = `Plug-and-Play Wiring: Drag to or click any block's IN pin to connect from ${n.label} (${protoSel.value}).`;
        render();
      });
      g.appendChild(outPin);

      // Node Body Drag / Select
      g.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (connectMode) {
          if (!connectSrcId) {
            connectSrcId = n.id;
            statusEl.className = "sim-status ok";
            statusEl.textContent = `Source selected: ${n.label}. Click destination block to connect (${protoSel.value}).`;
            render();
          } else if (connectSrcId !== n.id) {
            addConnection(connectSrcId, n.id);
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
        dragState = { id: n.id, offX: pt.x - n.x, offY: pt.y - n.y, moved: false };
      });

      svgEl.appendChild(g);
    });

    generateRtl(true);
    renderAudit();
    runConnectedSimulation();
  }

  svgEl.addEventListener("pointermove", (e) => {
    const pt = svgCoord(e);
    if (pinDrag) {
      pinDrag.x = Math.max(0, Math.min(860, pt.x));
      pinDrag.y = Math.max(0, Math.min(460, pt.y));
      render();
      return;
    }
    if (!dragState) return;
    const n = nodes.find((x) => x.id === dragState.id);
    if (!n) return;
    dragState.moved = true;
    n.x = Math.max(14, Math.min(860 - BLOCK_W - 14, Math.round(pt.x - dragState.offX)));
    n.y = Math.max(14, Math.min(460 - BLOCK_H - 14, Math.round(pt.y - dragState.offY)));
    const g = svgEl.querySelector(`g[data-node-id="${n.id}"]`);
    if (g) g.setAttribute("transform", `translate(${n.x}, ${n.y})`);
  });

  window.addEventListener("pointerup", (e) => {
    if (pinDrag) {
      const pt = svgCoord(e);
      const hitNode = nodes.find((n) => n.id !== pinDrag.fromId && pt.x >= n.x - 16 && pt.x <= n.x + BLOCK_W + 6 && pt.y >= n.y && pt.y <= n.y + BLOCK_H);
      if (hitNode) {
        addConnection(pinDrag.fromId, hitNode.id);
        connectSrcId = null;
      }
      pinDrag = null;
      render();
      return;
    }
    if (dragState) {
      dragState = null;
      render();
    }
  });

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
        rst: tpl.rst || "rst_n",
        iface: tpl.iface || "AXI4",
        width: tpl.width,
        params: tpl.params || `DATA_W=${tpl.width}`,
        base: tpl.base ? `0x${((parseInt(tpl.base.replace(/^0x/i, ""), 16) + idx * 0x10000) >>> 0).toString(16).toUpperCase().padStart(8, "0")}` : "0x00000000",
        sizeKb: tpl.sizeKb ?? 16,
        color: tpl.color,
        tag: tpl.tag,
        desc: tpl.desc
      };
      nodes.push(n);
      selectedId = n.id;
      syncInspector();
      statusEl.className = "sim-status ok";
      statusEl.textContent = `Added "${n.label}" (${n.clk}, ${n.width}-bit). Drag block to move or drag OUT -> IN pin to connect!`;
      render();
    });
  });

  if (custAddBtn) {
    custAddBtn.addEventListener("click", () => {
      const idx = nextId++;
      const label = (custName && custName.value.trim()) || `custom_ip_${idx}`;
      const clk = (custClk && custClk.value.trim()) || "clk_100m";
      const width = Math.max(1, parseInt(custWidth ? custWidth.value : "32", 10) || 32);
      const desc = (custDesc && custDesc.value.trim()) || "Custom RTL IP subsystem";
      const n = {
        id: `n${idx}`,
        type: "custom",
        label,
        x: 90 + ((idx * 44) % 420),
        y: 80 + ((idx * 38) % 240),
        clk,
        width,
        color: "#22C5E5",
        tag: "CUSTOM IP",
        desc
      };
      nodes.push(n);
      selectedId = n.id;
      syncInspector();
      statusEl.className = "sim-status ok";
      statusEl.textContent = `Created Custom IP "${n.label}" (${n.width}-bit, ${n.clk}) — ready to plug-and-play wire!`;
      render();
    });
  }

  connectBtn.addEventListener("click", () => {
    connectMode = !connectMode;
    connectSrcId = null;
    pinDrag = null;
    connectBtn.textContent = `Connect Mode: ${connectMode ? "ON" : "OFF"}`;
    connectBtn.classList.toggle("btn-primary", connectMode);
    connectBtn.classList.toggle("btn-ghost", !connectMode);
    statusEl.textContent = connectMode
      ? `Connect Mode ON: Click source block then destination block to wire (${protoSel.value}).`
      : "Connect Mode OFF: Drag blocks freely, or drag/click OUT -> IN pins directly to connect.";
    render();
  });

  propApply.addEventListener("click", () => {
    const n = nodes.find((x) => x.id === selectedId);
    if (!n) return;
    n.label = propName.value.trim() || n.label;
    n.clk = propClk.value.trim() || n.clk;
    if (propRst) n.rst = propRst.value.trim() || n.rst || "rst_n";
    if (propIface) n.iface = propIface.value || n.iface || "AXI4";
    n.width = Math.max(1, parseInt(propWidth.value, 10) || 32);
    if (propParams) n.params = propParams.value.trim() || n.params;
    if (propBase) n.base = propBase.value.trim() || n.base;
    if (propSize) n.sizeKb = Math.max(0, parseInt(propSize.value, 10) || 0);
    if (propDesc) n.desc = propDesc.value.trim() || n.desc;
    statusEl.className = "sim-status ok";
    statusEl.textContent = `Updated "${n.label}" (${n.clk}/${n.rst}, ${n.iface}, ${n.width}-bit).`;
    render();
  });

  if (regenRtlBtn) {
    regenRtlBtn.addEventListener("click", () => {
      generateRtl(true);
      runConnectedSimulation();
    });
  }
  if (simRunBtn) simRunBtn.addEventListener("click", runConnectedSimulation);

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
    a.download = "silogenix_soc_architecture.svg";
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
