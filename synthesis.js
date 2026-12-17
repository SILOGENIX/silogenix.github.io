/**
 * Veltrix Synthesis — Real-time RTL-to-Hardware diagram generator & cell estimator.
 */
(function () {
  "use strict";

  const editor = document.getElementById("syn-editor");
  const diagramEl = document.getElementById("syn-diagram");
  const reportEl = document.getElementById("syn-report");
  if (!editor || !diagramEl || !reportEl) return;

  const headingEl = document.getElementById("syn-heading");
  const descEl = document.getElementById("syn-desc");
  const fileEl = document.getElementById("syn-file");
  const goalEl = document.getElementById("syn-goal");
  const clkEl = document.getElementById("syn-clk");
  const badgeEl = document.getElementById("syn-cells-badge");
  const slackHintEl = document.getElementById("syn-slack-hint");
  const statusEl = document.getElementById("syn-status");
  const runBtn = document.getElementById("syn-run");
  const presetBtns = document.querySelectorAll("[data-syn]");
  const toolSelect = document.getElementById("syn-tool");
  const icgCheck = document.getElementById("syn-icg-opt");
  const tclOut = document.getElementById("syn-tcl-out");
  const tclName = document.getElementById("syn-tcl-name");
  const tclHint = document.getElementById("syn-tcl-hint");
  const copyTclBtn = document.getElementById("syn-copy-tcl");
  const dlTclBtn = document.getElementById("syn-dl-tcl");
  const dlRptBtn = document.getElementById("syn-dl-rpt");
  let lastSyn = null;

  const SYN_PRESETS = {
    full_adder: {
      title: "Full Adder Synthesis",
      desc: "Behavioral XOR/AND/OR equations mapped to standard library cells.",
      file: "full_adder.v",
      code: `module full_adder (
  input  wire a, b, cin,
  output wire sum, cout
);
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule`
    },
    mux_tree: {
      title: "Mux & Priority Logic",
      desc: "Case / ternary operators synthesize into balanced MUX2 trees vs. priority chains.",
      file: "mux4.v",
      code: `module mux4 (
  input  wire [1:0] sel,
  input  wire       d0, d1, d2, d3,
  output reg        y
);
  always @(*) begin
    case (sel)
      2'b00: y = d0;
      2'b01: y = d1;
      2'b10: y = d2;
      default: y = d3;
    endcase
  end
endmodule`
    },
    counter_en: {
      title: "4-Bit Counter with Enable",
      desc: "Clocked register with incrementer (+1) and feedback MUX2 cells.",
      file: "counter4.v",
      code: `module counter4 (
  input  wire       clk, rst, en,
  output reg  [3:0] count
);
  always @(posedge clk or posedge rst) begin
    if (rst) count <= 4'b0000;
    else if (en) count <= count + 4'd1;
  end
endmodule`
    },
    icg: {
      title: "Clock Gating Transformation (ICG)",
      desc: "Enable-controlled flip-flops allow synthesis to insert an Integrated Clock Gating cell.",
      file: "icg_reg.v",
      code: `module icg_reg (
  input  wire       clk, en,
  input  wire [7:0] d,
  output reg  [7:0] q
);
  always @(posedge clk) begin
    if (en) q <= d;
  end
endmodule`
    }
  };

  let currentKey = "full_adder";

  function synthesizeRtl(src, goal, targetClkNs) {
    const clean = src.replace(/\/\/.*$/gm, "");
    const counts = {
      XOR2: (clean.match(/\^/g) || []).length,
      AND2: (clean.match(/(?<![&])&(?![&])/g) || []).length,
      OR2:  (clean.match(/(?<![|])\|(?![|])/g) || []).length,
      INV:  (clean.match(/~|!/g) || []).length,
      MUX2: (clean.match(/\?|\bif\b|\bcase\b/g) || []).length,
      ADD:  (clean.match(/\+/g) || []).length,
      DFF:  0,
      ICG:  0
    };

    const isSeq = /always(?:_ff)?\s*@\s*\([^)]*(?:posedge|negedge)/.test(clean);
    if (isSeq) {
      const regDecls = [...clean.matchAll(/\b(?:output\s+)?reg\b(?:\s*\[(\d+):(\d+)\])?\s+([^;)]+)/g)];
      let flops = 0;
      regDecls.forEach((m) => {
        const w = m[1] !== undefined ? Math.abs(parseInt(m[1], 10) - parseInt(m[2], 10)) + 1 : 1;
        const names = m[3].split(",").filter((x) => x.trim()).length;
        flops += w * Math.max(1, names);
      });
      counts.DFF = Math.max(1, flops);
      if (/\bif\s*\(\s*en\s*\)/.test(clean) && counts.DFF >= 4) {
        counts.ICG = 1;
      }
    }

    if (goal === "area") {
      counts.AND2 = Math.max(0, counts.AND2 - 1);
    }

    const totalCells = Object.values(counts).reduce((a, b) => a + b, 0);
    const combDepth = Math.max(
      1,
      Math.min(12, counts.XOR2 + counts.AND2 + counts.OR2 + counts.MUX2 + counts.ADD * 2)
    );
    const gateDelayNs = Number((combDepth * (goal === "speed" ? 0.32 : goal === "area" ? 0.48 : 0.4)).toFixed(2));
    const slackNs = Number((targetClkNs - gateDelayNs).toFixed(2));

    // Extract module name & ports for real-time hardware SVG replication
    const modM = clean.match(/module\s+([a-zA-Z_]\w*)/);
    const modName = modM ? modM[1] : "rtl_design";
    const inputs = [];
    const outputs = [];
    clean.split(/\r?\n/).forEach((ln) => {
      const inM = ln.match(/\binput\b(?:\s+(?:wire|reg|logic))?(?:\s*\[[^\]]+\])?\s+([^;)]+)/);
      if (inM) inM[1].split(",").forEach((s) => { const n = s.trim(); if (n) inputs.push(n); });
      const outM = ln.match(/\boutput\b(?:\s+(?:wire|reg|logic))?(?:\s*\[[^\]]+\])?\s+([^;)]+)/);
      if (outM) outM[1].split(",").forEach((s) => { const n = s.trim(); if (n) outputs.push(n); });
    });

    return { modName, inputs, outputs, counts, totalCells, combDepth, gateDelayNs, slackNs };
  }

  function renderHardwareDiagram(res) {
    const { inputs, outputs, counts } = res;
    const stages = [];
    if (counts.ICG > 0) stages.push({ name: `ICG (${counts.ICG})`, color: "#f59e0b", kind: "icg" });
    if (counts.ADD > 0) stages.push({ name: `ADD (${counts.ADD})`, color: "#a78bfa", kind: "comb" });
    if (counts.XOR2 > 0) stages.push({ name: `XOR2 x${counts.XOR2}`, color: "#a78bfa", kind: "xor" });
    if (counts.AND2 > 0) stages.push({ name: `AND2 x${counts.AND2}`, color: "#38bdf8", kind: "and" });
    if (counts.OR2 > 0) stages.push({ name: `OR2 x${counts.OR2}`, color: "#38bdf8", kind: "or" });
    if (counts.INV > 0) stages.push({ name: `INV x${counts.INV}`, color: "#38bdf8", kind: "inv" });
    if (counts.MUX2 > 0) stages.push({ name: `MUX2 x${counts.MUX2}`, color: "#f59e0b", kind: "mux" });
    if (counts.DFF > 0) stages.push({ name: `DFF x${counts.DFF}`, color: "#4ade80", kind: "dff" });

    if (!stages.length) {
      diagramEl.innerHTML = `<p style="color:#94a3b8;font-size:0.85rem;">Add combinational operators or clocked always blocks to visualize synthesized hardware.</p>`;
      return;
    }

    const w = 420;
    const h = 185;
    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:420px;font-family:ui-monospace,Menlo,monospace;">`;

    // Left input pins
    const shownIn = inputs.slice(0, 4);
    shownIn.forEach((p, idx) => {
      const y = 36 + idx * 34;
      svg += `<text x="10" y="${y + 4}" fill="#38bdf8" font-size="10.5" font-weight="700">${p}</text>`;
      svg += `<line x1="54" y1="${y}" x2="88" y2="${y}" stroke="#38bdf8" stroke-width="1.6"/>`;
    });
    svg += `<line x1="88" y1="30" x2="88" y2="${Math.max(50, 36 + (shownIn.length - 1) * 34)}" stroke="#38bdf8" stroke-width="1.8"/>`;

    // Middle synthesized hardware blocks (up to 4 columns)
    const shownStages = stages.slice(0, 4);
    const startX = 108;
    const stepX = Math.min(72, Math.floor(215 / shownStages.length));
    let prevX = 88;
    shownStages.forEach((st, i) => {
      const cx = startX + i * stepX;
      svg += `<line x1="${prevX}" y1="90" x2="${cx}" y2="90" stroke="#94a3b8" stroke-width="1.6"/>`;
      if (st.kind === "mux") {
        svg += `<polygon points="${cx},58 ${cx + 52},68 ${cx + 52},112 ${cx},122" fill="#111b2e" stroke="${st.color}" stroke-width="1.8"/>`;
      } else if (st.kind === "and") {
        svg += `<path d="M ${cx} 64 L ${cx + 28} 64 A 26 26 0 0 1 ${cx + 28} 116 L ${cx} 116 Z" fill="#111b2e" stroke="${st.color}" stroke-width="1.8"/>`;
      } else if (st.kind === "or" || st.kind === "xor") {
        svg += `<path d="M ${cx} 64 Q ${cx + 10} 90 ${cx} 116 L ${cx + 28} 116 Q ${cx + 46} 116 ${cx + 54} 90 Q ${cx + 46} 64 ${cx + 28} 64 Z" fill="#111b2e" stroke="${st.color}" stroke-width="1.8"/>`;
      } else {
        svg += `<rect x="${cx}" y="62" width="54" height="56" rx="7" fill="#111b2e" stroke="${st.color}" stroke-width="1.8"/>`;
      }
      svg += `<text x="${cx + 27}" y="138" fill="${st.color}" font-size="8.8" text-anchor="middle" font-weight="700">${st.name}</text>`;
      prevX = cx + 54;
    });

    // Right output pins
    const shownOut = outputs.slice(0, 3);
    const busX = prevX + 16;
    svg += `<line x1="${prevX}" y1="90" x2="${busX}" y2="90" stroke="#4ade80" stroke-width="1.8"/>`;
    if (shownOut.length > 1) {
      svg += `<line x1="${busX}" y1="48" x2="${busX}" y2="${48 + (shownOut.length - 1) * 40}" stroke="#4ade80" stroke-width="1.8"/>`;
    }
    shownOut.forEach((p, idx) => {
      const y = shownOut.length === 1 ? 90 : 48 + idx * 40;
      svg += `<line x1="${busX}" y1="${y}" x2="${busX + 24}" y2="${y}" stroke="#4ade80" stroke-width="1.8"/>`;
      svg += `<text x="${busX + 30}" y="${y + 4}" fill="#4ade80" font-size="10.5" font-weight="700">${p}</text>`;
    });

    svg += `</svg>`;
    diagramEl.innerHTML = svg;
  }

  function runSynthesis() {
    const goal = goalEl ? goalEl.value : "balanced";
    const targetClk = Math.max(1, parseFloat(clkEl ? clkEl.value : "5") || 5);
    const res = synthesizeRtl(editor.value, goal, targetClk);
    lastSyn = { res, goal, targetClk };

    renderHardwareDiagram(res);

    const rows = Object.entries(res.counts)
      .filter(([, count]) => count > 0)
      .map(([cell, count]) => `<tr><td>${cell}</td><td>${count}</td><td>${cell === "DFF" ? "Sequential" : cell === "ICG" ? "Clock Gate" : "Combinational"}</td></tr>`)
      .join("");

    const slackOk = res.slackNs >= 0;
    if (badgeEl) badgeEl.textContent = `${res.totalCells} cells`;
    if (slackHintEl) slackHintEl.textContent = `Est. Slack: ${res.slackNs >= 0 ? "+" : ""}${res.slackNs} ns`;

    reportEl.innerHTML = `
      <table class="mini-table" style="margin-top:0;">
        <thead><tr><th>Standard Cell</th><th>Count</th><th>Class</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="3">No synthesizable cells detected</td></tr>'}</tbody>
      </table>
      <div class="lint-item ${slackOk ? "pass" : "err"}" style="margin-top:0.4rem;">
        <div class="lint-head">
          <span class="sev-badge ${slackOk ? "pass" : "err"}">${slackOk ? "MET" : "VIOL"}</span>
          <strong>Path Depth: ${res.combDepth} levels (~${res.gateDelayNs} ns)</strong>
        </div>
        <p class="lint-fix">Target Clock: ${targetClk} ns &bull; Optimization: ${goal}</p>
      </div>`;

    if (statusEl) {
      statusEl.className = slackOk ? "sim-status ok" : "sim-status err";
      statusEl.textContent = `Synthesized ${res.totalCells} estimated cell(s) for ${res.modName} — critical path ~${res.gateDelayNs} ns (slack ${res.slackNs >= 0 ? "+" : ""}${res.slackNs} ns).`;
    }

    renderTclScript(res.modName, goal, targetClk);
  }

  function renderTclScript(modName, goal, targetClk) {
    if (!tclOut) return;
    const tool = toolSelect ? toolSelect.value : "genus";
    const useIcg = icgCheck ? icgCheck.checked : true;
    const fileLabel = fileEl ? fileEl.textContent : `${modName}.v`;
    const effort = goal === "speed" ? "high" : goal === "area" ? "low" : "medium";

    if (tclName) tclName.textContent = tool === "genus" ? "run_genus.tcl" : "run_dc.tcl";

    if (tool === "genus") {
      tclOut.textContent = `# Cadence Genus Synthesis Script — ${modName}
set_db init_lib_search_path ./libs
set_db library stdcell_tt.lib
${useIcg ? "set_db lp_insert_clock_gating true" : "# Clock gating disabled"}

read_hdl -sv ${fileLabel}
elaborate ${modName}
read_sdc ${modName}.sdc

set_db syn_generic_effort ${effort}
set_db syn_map_effort ${effort}
set_db syn_opt_effort ${effort}

syn_generic
syn_map
syn_opt

report_timing > reports/timing.rpt
report_qor    > reports/qor.rpt
report_area   > reports/area.rpt
report_power  > reports/power.rpt
${useIcg ? "report_clock_gating > reports/cg.rpt\n" : ""}
write_hdl > outputs/${modName}_netlist.v
write_sdc > outputs/${modName}_mapped.sdc
write_sdf > outputs/${modName}.sdf`;
    } else {
      tclOut.textContent = `# Synopsys Design Compiler (DC) Script — ${modName}
set target_library "stdcell_tt.db"
set link_library   "* \$target_library"

analyze -format sverilog ${fileLabel}
elaborate ${modName}
current_design ${modName}
link

create_clock -name clk -period ${targetClk} [get_ports clk]
source ${modName}.sdc
check_design
check_timing

compile_ultra ${useIcg ? "-gate_clock" : ""} ${goal === "area" ? "-area_high_effort_script" : ""}

report_timing -max_paths 10 > reports/timing.rpt
report_qor                  > reports/qor.rpt
report_area                 > reports/area.rpt
report_power                > reports/power.rpt
${useIcg ? "report_clock_gating         > reports/cg.rpt\n" : ""}
write -format verilog -hierarchy -output outputs/${modName}_netlist.v
write_sdc outputs/${modName}_mapped.sdc
write_sdf outputs/${modName}.sdf`;
    }
  }

  function loadPreset(key) {
    currentKey = SYN_PRESETS[key] ? key : "full_adder";
    const p = SYN_PRESETS[currentKey];
    editor.value = p.code;
    if (headingEl) headingEl.textContent = p.title;
    if (descEl) descEl.textContent = p.desc;
    if (fileEl) fileEl.textContent = p.file;
    presetBtns.forEach((b) => b.classList.toggle("active", b.dataset.syn === currentKey));
    runSynthesis();
  }

  if (runBtn) runBtn.addEventListener("click", runSynthesis);
  if (goalEl) goalEl.addEventListener("change", runSynthesis);
  if (clkEl) clkEl.addEventListener("input", runSynthesis);
  if (toolSelect) toolSelect.addEventListener("change", runSynthesis);
  if (icgCheck) icgCheck.addEventListener("change", runSynthesis);
  if (copyTclBtn) {
    copyTclBtn.addEventListener("click", async () => {
      if (!tclOut) return;
      try {
        await navigator.clipboard.writeText(tclOut.textContent);
        if (tclHint) tclHint.textContent = "Copied to clipboard";
      } catch (_) {
        if (tclHint) tclHint.textContent = "Select & copy from box";
      }
    });
  }
  if (dlTclBtn) {
    dlTclBtn.addEventListener("click", () => {
      if (!tclOut) return;
      const blob = new Blob([tclOut.textContent], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = tclName ? tclName.textContent : "run_synth.tcl";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    });
  }
  if (dlRptBtn) {
    dlRptBtn.addEventListener("click", () => {
      if (!lastSyn) return;
      const { res, goal, targetClk } = lastSyn;
      const cellLines = Object.entries(res.counts)
        .filter(([, c]) => c > 0)
        .map(([k, c]) => `  ${k.padEnd(8)} : ${c}`)
        .join("\n");
      const rpt = `============================================================
Veltrix Estimated Synthesis Timing & QoR Report
Design       : ${res.modName}
Target Clock : ${targetClk.toFixed(2)} ns
Optimization : ${goal}
============================================================
Critical Path Logic Depth : ${res.combDepth} levels
Estimated Data Arrival    : ${res.gateDelayNs.toFixed(2)} ns
Clock Period Required     : ${targetClk.toFixed(2)} ns
Estimated Slack           : ${res.slackNs >= 0 ? "+" : ""}${res.slackNs.toFixed(2)} ns (${res.slackNs >= 0 ? "MET" : "VIOLATED"})

Leaf Cell Breakdown (Total: ${res.totalCells}):
${cellLines || "  (none)"}
============================================================\n`;
      const blob = new Blob([rpt], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${res.modName}_timing.rpt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    });
  }
  editor.addEventListener("input", runSynthesis);
  presetBtns.forEach((b) => b.addEventListener("click", () => loadPreset(b.dataset.syn)));

  loadPreset("full_adder");
})();
