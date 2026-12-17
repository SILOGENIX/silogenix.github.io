const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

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

// --- Verilog Play (runs on verilog-play.html) ---
const PRESETS = {
  full_adder: {
    title: "Example 1: Full Adder",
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
    title: "Example 2: Half Adder",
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
    title: "Example 3: Basic Gate Logics",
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
    title: "Example 4: D Flip-Flop (Flop Logic)",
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
    title: "Example 5: 2:1 Multiplexer",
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
    title: "Example 6: 4-Bit Up-Counter",
    desc: "Sequential 4-bit counter with asynchronous reset and clock enable.",
    rtlFile: "counter4.v",
    tbFile: "tb_counter4.v",
    rtl: `module counter4 (
  input  wire clk,
  input  wire rst,
  input  wire en,
  output reg [3:0] count
);
  always @(posedge clk or posedge rst) begin
    if (rst)
      count <= 4'b0000;
    else if (en)
      count <= count + 4'd1;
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
  }
};

const rtlEditor = document.getElementById("rtl-editor");
const tbEditor = document.getElementById("tb-editor");

if (rtlEditor && tbEditor && window.VeltrixVerilog) {
  const presetSelect = document.getElementById("preset-select");
  const exampleTabs = document.querySelectorAll(".example-tab");
  const exampleHeading = document.getElementById("example-heading");
  const exampleDesc = document.getElementById("example-desc");
  const rtlFilename = document.getElementById("rtl-filename");
  const tbFilename = document.getElementById("tb-filename");
  const runBtn = document.getElementById("run-btn");
  const resetBtn = document.getElementById("reset-btn");
  const autoRunCheckbox = document.getElementById("auto-run");
  const simStatus = document.getElementById("sim-status");
  const simConsole = document.getElementById("sim-console");
  const logCount = document.getElementById("log-count");
  const waveContainer = document.getElementById("waveform-container");
  const waveRange = document.getElementById("wave-range");
  const waveHover = document.getElementById("wave-hover");

  const escapeXml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function renderWaveform(result) {
    if (!waveContainer) return;
    const { signals, timeline, endTime } = result;
    if (!signals.length || !timeline.length) {
      waveContainer.innerHTML = "<p style='color:#94a3b8;font-size:0.86rem'>No waveform data generated.</p>";
      return;
    }

    const totalTime = Math.max(endTime, timeline[timeline.length - 1].time, 10);
    if (waveRange) waveRange.textContent = `0 – ${totalTime} ns`;

    const labelW = 92;
    const chartW = 540;
    const rowH = 38;
    const topPad = 24;
    const svgW = labelW + chartW + 18;
    const svgH = topPad + signals.length * rowH + 14;
    const xAt = (t) => labelW + (t / totalTime) * chartW;

    let svg = `<svg viewBox="0 0 ${svgW} ${svgH}" width="100%" height="${svgH}" style="min-width:560px;display:block;font-family:ui-monospace,Menlo,monospace;">`;

    for (let i = 0; i <= 8; i++) {
      const t = Math.round((i / 8) * totalTime);
      const x = xAt(t);
      svg += `<line x1="${x}" y1="${topPad - 4}" x2="${x}" y2="${svgH - 8}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 3" />`;
      svg += `<text x="${x}" y="14" fill="#94a3b8" font-size="10" text-anchor="middle">${t}ns</text>`;
    }

    signals.forEach((sig, rowIdx) => {
      const yTop = topPad + rowIdx * rowH;
      const yHigh = yTop + 7;
      const yLow = yTop + rowH - 9;
      const yMid = (yHigh + yLow) / 2;

      svg += `<rect x="0" y="${yTop}" width="${svgW}" height="${rowH}" fill="${rowIdx % 2 === 0 ? "rgba(255,255,255,0.015)" : "transparent"}" />`;
      svg += `<text x="8" y="${yMid + 4}" fill="#e2e8f0" font-size="11" font-weight="600">${escapeXml(sig.name)}${sig.width > 1 ? `[${sig.width - 1}:0]` : ""}</text>`;

      if (sig.width === 1) {
        let d = "";
        for (let i = 0; i < timeline.length; i++) {
          const curT = timeline[i].time;
          const nextT = i + 1 < timeline.length ? timeline[i + 1].time : totalTime;
          const val = timeline[i].values[sig.name] ? 1 : 0;
          const y = val ? yHigh : yLow;
          const x1 = xAt(curT);
          const x2 = xAt(nextT);
          if (i === 0) {
            d += `M ${x1} ${y}`;
          } else {
            const prevY = (timeline[i - 1].values[sig.name] ? 1 : 0) ? yHigh : yLow;
            if (prevY !== y) d += ` L ${x1} ${y}`;
          }
          d += ` L ${x2} ${y}`;
        }
        const isOutput =
          ["sum", "cout", "carry", "y", "q"].includes(sig.name) || sig.name.startsWith("y_");
        svg += `<path d="${d}" fill="none" stroke="${isOutput ? "#4ade80" : "#38bdf8"}" stroke-width="2" />`;
      } else {
        for (let i = 0; i < timeline.length; i++) {
          const curT = timeline[i].time;
          let endIdx = i;
          while (
            endIdx + 1 < timeline.length &&
            timeline[endIdx + 1].values[sig.name] === timeline[i].values[sig.name]
          ) {
            endIdx++;
          }
          const nextT = endIdx + 1 < timeline.length ? timeline[endIdx + 1].time : totalTime;
          const x1 = xAt(curT);
          const x2 = xAt(nextT);
          const w = Math.max(2, x2 - x1);
          const val = timeline[i].values[sig.name] ?? 0;
          const hex = "0x" + (val >>> 0).toString(16).toUpperCase();
          svg += `<rect x="${x1}" y="${yHigh}" width="${w}" height="${yLow - yHigh}" rx="3" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="1.3" />`;
          if (w > 26) {
            svg += `<text x="${x1 + w / 2}" y="${yMid + 4}" fill="#e2e8f0" font-size="10" text-anchor="middle">${hex}</text>`;
          }
          i = endIdx;
        }
      }
    });

    svg += `<line id="wave-cursor" x1="-10" y1="${topPad - 4}" x2="-10" y2="${svgH - 8}" stroke="#f59e0b" stroke-width="1.2" opacity="0" /></svg>`;
    waveContainer.innerHTML = svg;

    const svgEl = waveContainer.querySelector("svg");
    const cursorEl = waveContainer.querySelector("#wave-cursor");
    if (!svgEl || !cursorEl) return;

    svgEl.addEventListener("mousemove", (event) => {
      const rect = svgEl.getBoundingClientRect();
      const svgX = (event.clientX - rect.left) * (svgW / rect.width);
      if (svgX < labelW || svgX > labelW + chartW) {
        cursorEl.setAttribute("opacity", "0");
        return;
      }
      const t = ((svgX - labelW) / chartW) * totalTime;
      cursorEl.setAttribute("x1", String(svgX));
      cursorEl.setAttribute("x2", String(svgX));
      cursorEl.setAttribute("opacity", "1");

      let snap = timeline[0];
      for (const point of timeline) {
        if (point.time <= t) snap = point;
        else break;
      }
      if (waveHover && snap) {
        const summary = signals.map((s) => `${s.name}=${snap.values[s.name] ?? 0}`).join("  ");
        waveHover.textContent = `t=${Math.round(t)}ns (state @ ${snap.time}ns): ${summary}`;
      }
    });

    svgEl.addEventListener("mouseleave", () => {
      cursorEl.setAttribute("opacity", "0");
      if (waveHover) waveHover.textContent = "Hover waveform to inspect values";
    });
  }

  function runSimulation() {
    try {
      const result = window.VeltrixVerilog.simulate(rtlEditor.value, tbEditor.value, { maxTime: 300 });
      if (simStatus) {
        simStatus.className = "sim-status ok";
        simStatus.textContent = `Simulation passed — ${result.dutName} verified by ${result.tbName} (${result.timeline.length} timesteps, 0–${result.endTime} ns).`;
      }
      renderWaveform(result);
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
    const preset = PRESETS[validKey];
    rtlEditor.value = preset.rtl;
    tbEditor.value = preset.tb;
    if (exampleHeading) exampleHeading.textContent = preset.title;
    if (exampleDesc) exampleDesc.textContent = preset.desc;
    if (rtlFilename) rtlFilename.textContent = preset.rtlFile;
    if (tbFilename) tbFilename.textContent = preset.tbFile;
    if (presetSelect) presetSelect.value = validKey;
    exampleTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.example === validKey);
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
  if (resetBtn) {
    resetBtn.addEventListener("click", () => loadPreset(presetSelect ? presetSelect.value : "full_adder"));
  }
  if (presetSelect) {
    presetSelect.addEventListener("change", () => loadPreset(presetSelect.value));
  }
  exampleTabs.forEach((tab) => {
    tab.addEventListener("click", () => loadPreset(tab.dataset.example));
  });

  const params = new URLSearchParams(window.location.search);
  const initialEx = params.get("ex") || "full_adder";
  loadPreset(initialEx);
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

// --- Interactive Interview Quiz (runs on interview.html) ---
const quizOptions = document.querySelectorAll(".quiz-opt");
quizOptions.forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".quiz-card");
    if (!card) return;
    const isCorrect = btn.dataset.correct === "true";
    card.querySelectorAll(".quiz-opt").forEach((o) => {
      o.classList.remove("correct", "wrong");
      if (o.dataset.correct === "true") o.classList.add("correct");
    });
    if (!isCorrect) btn.classList.add("wrong");
    const explain = card.querySelector(".quiz-explain");
    if (explain) explain.classList.remove("hidden");
  });
});
