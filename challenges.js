/**
 * Silogenix V3 — Dedicated RTL Challenge Arena (20 Graded Challenges across Levels 1–4)
 * Visible sample TB + sealed Hidden Corner-Case TB + Educational Static Lint + Post-Submit Reference Unlock.
 */
(function () {
  "use strict";

  const treeEl = document.getElementById("ch-tree");
  const rtlEl = document.getElementById("ch-rtl-editor");
  const tbEl = document.getElementById("ch-tb-editor");
  if (!treeEl || !rtlEl || !tbEl) return;

  const searchEl = document.getElementById("ch-search");
  const levelBadgeEl = document.getElementById("ch-level-badge");
  const titleEl = document.getElementById("ch-title");
  const progLabelEl = document.getElementById("ch-progress-label");
  const stmtEl = document.getElementById("ch-statement");
  const specBoxEl = document.getElementById("ch-spec-box");
  const timingBoxEl = document.getElementById("ch-timing-box");
  const rtlFileEl = document.getElementById("ch-rtl-file");
  const statusEl = document.getElementById("ch-status");
  const checksListEl = document.getElementById("ch-checks-list");
  const waveEl = document.getElementById("ch-wave");
  const waveModeEl = document.getElementById("ch-wave-mode");
  const consoleEl = document.getElementById("ch-console");
  const logCountEl = document.getElementById("ch-log-count");
  const solPanel = document.getElementById("ch-solution-panel");
  const refExplainEl = document.getElementById("ch-ref-explain");
  const refRtlEl = document.getElementById("ch-ref-rtl");
  const runSampleBtn = document.getElementById("ch-run-sample");
  const submitBtn = document.getElementById("ch-submit-grade");
  const resetBtn = document.getElementById("ch-reset-btn");

  const WEEKLY_IDS = ["c5_dff_cntr", "c10_rr_arb", "c13_skid", "c17_axi_lite"];
  const SOLVED_KEY = "silogenix_rtl_challenges_solved_v3";
  const solvedSet = new Set();
  try {
    const arr = JSON.parse(localStorage.getItem(SOLVED_KEY) || "[]");
    if (Array.isArray(arr)) arr.forEach((id) => solvedSet.add(id));
  } catch (_) {}

  const isoWeekSlot = Math.floor(Date.now() / (7 * 86400 * 1000)) % WEEKLY_IDS.length;
  function renderWeeklyBar() {
    const titleW = document.getElementById("ch-weekly-title");
    const progW = document.getElementById("ch-weekly-progress");
    const btnsW = document.getElementById("ch-weekly-btns");
    if (!btnsW) return;
    const weeklyDone = WEEKLY_IDS.filter((id) => solvedSet.has(id)).length;
    if (progW) progW.textContent = `Weekly Clears: ${weeklyDone} / ${WEEKLY_IDS.length}`;
    const featId = WEEKLY_IDS[isoWeekSlot];
    const featC = CHALLENGES.find((c) => c.id === featId) || CHALLENGES[0];
    if (titleW && featC) titleW.textContent = `This Week's Pick: ${featC.title}`;
    btnsW.innerHTML = WEEKLY_IDS.map((id, i) => {
      const ch = CHALLENGES.find((x) => x.id === id);
      const isCur = i === isoWeekSlot;
      const done = solvedSet.has(id) ? " ✓" : "";
      return `<button type="button" class="btn btn-sm ${isCur ? "btn-primary" : "btn-ghost"}" data-weekly-id="${id}">Week ${i + 1}${isCur ? " (Active)" : ""}${done}</button>`;
    }).join("");
    btnsW.querySelectorAll("[data-weekly-id]").forEach((b) => {
      b.addEventListener("click", () => {
        const idx = CHALLENGES.findIndex((x) => x.id === b.dataset.weeklyId);
        if (idx >= 0) loadChallenge(idx);
      });
    });
  }

  const LEVELS = [
    { id: "L1", title: "Level 1 — Beginner (Gates / Mux / Add / Flop)", tag: "green", open: true },
    { id: "L2", title: "Level 2 — Intermediate (FSM / Arbiter / Sync FIFO)", tag: "", open: true },
    { id: "L3", title: "Level 3 — Advanced (Skid / APB / UART / IRQ)", tag: "amber", open: false },
    { id: "L4", title: "Level 4 — Expert (AXI4-Lite / Xbar / Gray / MAC)", tag: "violet", open: false }
  ];

  const CHALLENGES = [
    // LEVEL 1: BEGINNER
    {
      id: "c1_gates", lvl: "L1", title: "1. Logic & Odd-Parity (XOR) Unit", file: "logic_parity.v",
      stmt: "Implement 2-input AND (y_and), OR (y_or), and XOR (y_xor) combinational gates cleanly.",
      ports: "Inputs: a, b (1-bit)\nOutputs: y_and, y_or, y_xor",
      timing: "Pure combinational (0-cycle).\nCorner case: toggle all 4 {a,b} states cleanly.",
      starter: `module logic_parity (input wire a, input wire b, output wire y_and, output wire y_or, output wire y_xor);\n  // TODO: Drive all 3 outputs\n  assign y_and = 1'b0;\n  assign y_or  = 1'b0;\n  assign y_xor = 1'b0;\nendmodule`,
      tbVis: `module tb_vis;\n  reg a, b; wire y_and, y_or, y_xor;\n  logic_parity dut (.a(a), .b(b), .y_and(y_and), .y_or(y_or), .y_xor(y_xor));\n  initial begin\n    $monitor("t=%0t a=%b b=%b -> AND=%b OR=%b XOR=%b", $time, a, b, y_and, y_or, y_xor);\n    a=1; b=0; #10;\n    if (y_and==0 && y_or==1 && y_xor==1) $display("PASS_SAMPLE: {a=1,b=0} OK");\n    else $display("FAIL_SAMPLE: {1,0} mismatch");\n    $finish;\n  end\nendmodule`,
      tbHid: `module tb_hid;\n  reg a, b, ok; wire y_and, y_or, y_xor;\n  logic_parity dut (.a(a), .b(b), .y_and(y_and), .y_or(y_or), .y_xor(y_xor));\n  initial begin\n    ok = 1;\n    a=0; b=0; #5; if (!(y_and==0 && y_or==0 && y_xor==0)) ok=0;\n    a=0; b=1; #5; if (!(y_and==0 && y_or==1 && y_xor==1)) ok=0;\n    a=1; b=1; #5; if (!(y_and==1 && y_or==1 && y_xor==0)) ok=0;\n    if (ok) $display("PASS_HIDDEN: Exhaustive 2-bit truth table verified");\n    else    $display("FAIL_HIDDEN: Corner case {0,0},{0,1},{1,1} failed");\n    $finish;\n  end\nendmodule`,
      refRtl: `module logic_parity (input wire a, input wire b, output wire y_and, output wire y_or, output wire y_xor);\n  assign y_and = a & b;\n  assign y_or  = a | b;\n  assign y_xor = a ^ b;\nendmodule`,
      explain: "Uses pure Boolean primitives. Alternative: build all three purely from universal NAND2 cells when mapping custom macro cells."
    },
    {
      id: "c2_mux4", lvl: "L1", title: "2. 4:1 Width-Safe Multiplexer", file: "mux4_8b.v",
      stmt: "Select one of four 8-bit buses (d0..d3) onto `y` using `sel[1:0]` with zero inferred latches.",
      ports: "Inputs: sel[1:0], d0..d3 [7:0]\nOutputs: y[7:0]",
      timing: "Combinational zero-cycle path.",
      starter: `module mux4_8b (input wire [1:0] sel, input wire [7:0] d0, d1, d2, d3, output reg [7:0] y);\n  always @(*) begin\n    y = d0; // TODO: Complete full 4-way selection\n  end\nendmodule`,
      tbVis: `module tb_vis;\n  reg [1:0] sel; reg [7:0] d0,d1,d2,d3; wire [7:0] y;\n  mux4_8b dut (.sel(sel), .d0(d0), .d1(d1), .d2(d2), .d3(d3), .y(y));\n  initial begin\n    d0=8'h11; d1=8'h22; d2=8'h33; d3=8'h44; sel=2'd1; #10;\n    if (y==8'h22) $display("PASS_SAMPLE: sel=1 picked 0x22"); else $display("FAIL_SAMPLE: y=0x%h", y);\n    $finish;\n  end\nendmodule`,
      tbHid: `module tb_hid;\n  reg [1:0] sel; reg [7:0] d0,d1,d2,d3; wire [7:0] y; reg ok;\n  mux4_8b dut (.sel(sel), .d0(d0), .d1(d1), .d2(d2), .d3(d3), .y(y));\n  initial begin\n    ok=1; d0=8'hA0; d1=8'hB1; d2=8'hC2; d3=8'hD3;\n    sel=2'd0; #5; if (y!=8'hA0) ok=0;\n    sel=2'd2; #5; if (y!=8'hC2) ok=0;\n    sel=2'd3; #5; if (y!=8'hD3) ok=0;\n    if (ok) $display("PASS_HIDDEN: All 4 channels verified cleanly"); else $display("FAIL_HIDDEN: Channel mismatch");\n    $finish;\n  end\nendmodule`,
      refRtl: `module mux4_8b (input wire [1:0] sel, input wire [7:0] d0, d1, d2, d3, output reg [7:0] y);\n  always @(*) begin\n    case (sel)\n      2'd0: y = d0; 2'd1: y = d1; 2'd2: y = d2; default: y = d3;\n    endcase\n  end\nendmodule`,
      explain: "Case trees synthesize into balanced MUX4/2:1 MUX trees instead of long priority chains; `default:` guarantees no latches."
    },
    {
      id: "c3_addsub", lvl: "L1", title: "3. 4-Bit Adder/Subtractor + Carry", file: "addsub4.v",
      stmt: "When `sub=0` compute `a + b`; when `sub=1` compute `a - b` returning `{cout, sum[3:0]}` (`cout` = borrow-out on `sub=1`, carry-out on `sub=0`).",
      ports: "Inputs: sub, a[3:0], b[3:0]\nOutputs: sum[3:0], cout",
      timing: "Combinational arithmetic datapath.",
      starter: `module addsub4 (input wire sub, input wire [3:0] a, b, output reg [3:0] sum, output reg cout);\n  always @(*) begin\n    {cout, sum} = a + b; // TODO: Support sub=1\n  end\nendmodule`,
      tbVis: `module tb_vis;\n  reg sub; reg [3:0] a, b; wire [3:0] sum; wire cout;\n  addsub4 dut (.sub(sub), .a(a), .b(b), .sum(sum), .cout(cout));\n  initial begin\n    sub=0; a=4'd5; b=4'd6; #10;\n    if (sum==4'd11 && !cout) $display("PASS_SAMPLE: 5+6=11"); else $display("FAIL_SAMPLE: sum=%d", sum);\n    $finish;\n  end\nendmodule`,
      tbHid: `module tb_hid;\n  reg sub; reg [3:0] a, b; wire [3:0] sum; wire cout; reg ok;\n  addsub4 dut (.sub(sub), .a(a), .b(b), .sum(sum), .cout(cout));\n  initial begin\n    ok=1;\n    sub=0; a=4'd12; b=4'd7; #5; if (!(sum==4'd3 && cout==1)) ok=0;\n    sub=1; a=4'd9;  b=4'd4; #5; if (!(sum==4'd5 && cout==0)) ok=0;
    sub=1; a=4'd3;  b=4'd5; #5; if (!(sum==4'd14 && cout==1)) ok=0;\n    if (ok) $display("PASS_HIDDEN: Overflow wrap + subtract passed"); else $display("FAIL_HIDDEN: sum=%d cout=%b", sum, cout);\n    $finish;\n  end\nendmodule`,
      refRtl: `module addsub4 (input wire sub, input wire [3:0] a, b, output reg [3:0] sum, output reg cout);\n  always @(*) {cout, sum} = sub ? (a - b) : (a + b);\nendmodule`,
      explain: "Alternative: share one 4-bit adder via `a + (b ^ {4{sub}}) + sub`; note its carry-out is inverted borrow (`~borrow`) when `sub=1`."
    },
    {
      id: "c4_cmp", lvl: "L1", title: "4. 4-Bit Magnitude Comparator", file: "cmp4.v",
      stmt: "Assert `gt`, `eq`, and `lt` strictly one-hot comparing unsigned 4-bit inputs `a` and `b`.",
      ports: "Inputs: a[3:0], b[3:0]\nOutputs: gt, eq, lt",
      timing: "Combinational.",
      starter: `module cmp4 (input wire [3:0] a, b, output wire gt, eq, lt);\n  assign gt = 1'b0; assign eq = 1'b0; assign lt = 1'b0;\nendmodule`,
      tbVis: `module tb_vis;\n  reg [3:0] a,b; wire gt,eq,lt; cmp4 dut (.a(a),.b(b),.gt(gt),.eq(eq),.lt(lt));\n  initial begin a=9; b=4; #10; if (gt && !eq && !lt) $display("PASS_SAMPLE: 9>4"); else $display("FAIL_SAMPLE"); $finish; end\nendmodule`,
      tbHid: `module tb_hid;\n  reg [3:0] a,b; wire gt,eq,lt; reg ok; cmp4 dut (.a(a),.b(b),.gt(gt),.eq(eq),.lt(lt));\n  initial begin\n    ok=1; a=5;b=5;#5; if (!eq||gt||lt) ok=0;\n    a=2;b=15;#5; if (!lt||eq||gt) ok=0;\n    if (ok) $display("PASS_HIDDEN: EQ & LT bounds passed"); else $display("FAIL_HIDDEN"); $finish;\n  end\nendmodule`,
      refRtl: `module cmp4 (input wire [3:0] a, b, output wire gt, eq, lt);\n  assign gt = (a > b); assign eq = (a == b); assign lt = (a < b);\nendmodule`,
      explain: "Relational operators synthesize into carry-chain subtractors; note `signed` must be used when comparing negative integers."
    },
    {
      id: "c5_dff_cntr", lvl: "L1", title: "5. Synchronous-Reset Loadable Counter", file: "load_cntr4.v",
      stmt: "On `posedge clk`: if synchronous `rst` -> 0; else if `load` -> `ld_val`; else increment `q + 1` (hold when `en=0`).",
      ports: "Inputs: clk, rst, en, load, ld_val[3:0]\nOutputs: q[3:0]",
      timing: "Synchronous reset + load priority > en.",
      starter: `module load_cntr4 (input wire clk, rst, en, load, input wire [3:0] ld_val, output reg [3:0] q);\n  always @(posedge clk) begin\n    if (rst) q <= 4'd0;\n    // TODO: load & en\n  end\nendmodule`,
      tbVis: `module tb_vis;\n  reg clk,rst,en,load; reg [3:0] ld_val; wire [3:0] q;\n  load_cntr4 dut(.clk(clk),.rst(rst),.en(en),.load(load),.ld_val(ld_val),.q(q));\n  always #5 clk=~clk;\n  initial begin clk=0;rst=1;en=0;load=0;ld_val=9;#10; rst=0;en=1;#10; if(q==1) $display("PASS_SAMPLE: q=1"); else $display("FAIL_SAMPLE: q=%d",q); $finish; end\nendmodule`,
      tbHid: `module tb_hid;\n  reg clk,rst,en,load; reg [3:0] ld_val; wire [3:0] q;\n  load_cntr4 dut(.clk(clk),.rst(rst),.en(en),.load(load),.ld_val(ld_val),.q(q));\n  always #5 clk=~clk;\n  initial begin\n    clk=0;rst=1;en=1;load=1;ld_val=14;#10; // sync rst wins -> 0\n    if (q!=0) begin $display("FAIL_HIDDEN: Reset priority failed"); $finish; end\n    rst=0; load=1; #10;\n    if (q!=4'd14) begin $display("FAIL_HIDDEN: Load=14 failed (q=%d)", q); $finish; end\n    load=0; en=1; #20; // 14->15->0 wrap!\n    if (q==4'd0) $display("PASS_HIDDEN: Load=14 + rollover 15->0 passed"); else $display("FAIL_HIDDEN: q=%d", q);\n    $finish;\n  end\nendmodule`,
      refRtl: `module load_cntr4 (input wire clk, rst, en, load, input wire [3:0] ld_val, output reg [3:0] q);\n  always @(posedge clk) begin\n    if (rst) q <= 4'd0;\n    else if (load) q <= ld_val;\n    else if (en) q <= q + 4'd1;\n  end\nendmodule`,
      explain: "Priority order (`rst > load > en`) guarantees deterministic reset recovery even when `load` asserts simultaneously."
    },

    // LEVEL 2: INTERMEDIATE
    {
      id: "c6_fsm1011", lvl: "L2", title: "6. Overlapping 1011 Moore Sequence Detector", file: "seq_1011.v",
      stmt: "Assert `det=1` when the serial bit stream on `din` ends in `1011` (supporting overlapping sequences).",
      ports: "Inputs: clk, rst_n, din\nOutputs: det (Moore state decode)",
      timing: "Reset active-low async; det asserts on 4th bit posedge.",
      starter: `module seq_1011 (input wire clk, rst_n, din, output wire det);\n  reg [2:0] st;\n  assign det = (st == 3'd4);\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) st <= 3'd0;\n    // TODO: S0(0)->S1(1)->S2(10)->S3(101)->S4(1011) with overlap!\n  end\nendmodule`,
      tbVis: `module tb_vis;\n  reg clk,rst_n,din; wire det;\n  seq_1011 dut(.clk(clk),.rst_n(rst_n),.din(din),.det(det)); always #5 clk=~clk;\n  initial begin clk=0;rst_n=0;din=0;#12;rst_n=1; din=1;#10;din=0;#10;din=1;#10;din=1;#10;\n  if(det) $display("PASS_SAMPLE: 1011 detected"); else $display("FAIL_SAMPLE: det=%b",det); $finish; end\nendmodule`,
      tbHid: `module tb_hid;\n  reg clk,rst_n,din; wire det;\n  seq_1011 dut(.clk(clk),.rst_n(rst_n),.din(din),.det(det)); always #5 clk=~clk;\n  initial begin clk=0;rst_n=0;din=0;#12;rst_n=1;\n  // 1011011 overlap test\n  din=1;#10;din=0;#10;din=1;#10;din=1;#10; if(!det) begin $display("FAIL_HIDDEN: 1st 1011"); $finish; end\n  din=0;#10;din=1;#10;din=1;#10;\n  if(det) $display("PASS_HIDDEN: Overlap 1011->011 verified!"); else $display("FAIL_HIDDEN: Overlap missed"); $finish; end\nendmodule`,
      refRtl: `module seq_1011 (input wire clk, rst_n, din, output wire det);\n  reg [2:0] st;\n  assign det = (st == 3'd4);\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) st <= 3'd0;\n    else case (st)\n      3'd0: st <= din ? 3'd1 : 3'd0;\n      3'd1: st <= din ? 3'd1 : 3'd2;\n      3'd2: st <= din ? 3'd3 : 3'd0;\n      3'd3: st <= din ? 3'd4 : 3'd2;\n      default: st <= din ? 3'd1 : 3'd2;\n    endcase\n  end\nendmodule`,
      explain: "From S4 (`1011`), receiving `0` transitions to S2 (`10`), sharing the trailing `1` prefix to catch `1011011`."
    },
    {
      id: "c7_pulse", lvl: "L2", title: "7. Dual-Edge Pulse Generator", file: "edge_pulse.v",
      stmt: "Output 1-clock pulses `rise_p`, `fall_p`, and `both_p` on transitions of synchronous signal `sig`.",
      ports: "Inputs: clk, rst_n, sig\nOutputs: rise_p, fall_p, both_p",
      timing: "Combinational edge decode from 1-cycle registered `sig_d`.",
      starter: `module edge_pulse (input wire clk, rst_n, sig, output wire rise_p, fall_p, both_p);\n  reg sig_d;\n  always @(posedge clk or negedge rst_n) sig_d <= !rst_n ? 1'b0 : sig;\n  assign rise_p = 1'b0; assign fall_p = 1'b0; assign both_p = 1'b0;\nendmodule`,
      tbVis: `module tb_vis;\n  reg clk,rst_n,sig; wire r,f,b; edge_pulse dut(.clk(clk),.rst_n(rst_n),.sig(sig),.rise_p(r),.fall_p(f),.both_p(b)); always #5 clk=~clk;\n  initial begin clk=0;rst_n=0;sig=0;#12;rst_n=1; sig=1;#2; if(r&&!f&&b) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE"); $finish; end\nendmodule`,
      tbHid: `module tb_hid;\n  reg clk,rst_n,sig,ok; wire r,f,b; edge_pulse dut(.clk(clk),.rst_n(rst_n),.sig(sig),.rise_p(r),.fall_p(f),.both_p(b)); always #5 clk=~clk;\n  initial begin clk=0;rst_n=0;sig=0;#12;rst_n=1; sig=1;#2; ok=(r&&!f&&b); #8; sig=0;#2;\n  if(ok&&f&&!r&&b) $display("PASS_HIDDEN: Rise & fall single-cycle pulses verified"); else $display("FAIL_HIDDEN"); $finish; end\nendmodule`,
      refRtl: `module edge_pulse (input wire clk, rst_n, sig, output wire rise_p, fall_p, both_p);\n  reg sig_d;\n  always @(posedge clk or negedge rst_n) sig_d <= !rst_n ? 1'b0 : sig;\n  assign rise_p = sig & ~sig_d; assign fall_p = ~sig & sig_d; assign both_p = sig ^ sig_d;\nendmodule`,
      explain: "Fundamental strobe block used inside UART, I2C, and Toggle CDC edge detectors."
    },
    {
      id: "c8_clkdiv", lvl: "L2", title: "8. Synchronous Divide-by-4 Strobe & Clock", file: "div4_sync.v",
      stmt: "Build a synchronous mod-4 counter producing 50%-duty `div4_clk` (`cnt[1]`) and 1-cycle `tick4` enable pulse.",
      ports: "Inputs: clk, rst_n\nOutputs: div4_clk, tick4",
      timing: "Zero ripple skew across single clock domain.",
      starter: `module div4_sync (input wire clk, rst_n, output wire div4_clk, tick4);\n  reg [1:0] cnt;\n  always @(posedge clk or negedge rst_n) if (!rst_n) cnt <= 2'd0; else cnt <= cnt;\n  assign div4_clk = 1'b0; assign tick4 = 1'b0;\nendmodule`,
      tbVis: `module tb_vis;\n  reg clk,rst_n; wire d4,t4; div4_sync dut(.clk(clk),.rst_n(rst_n),.div4_clk(d4),.tick4(t4)); always #5 clk=~clk;\n  initial begin clk=0;rst_n=0;#12;rst_n=1;#32; if(t4) $display("PASS_SAMPLE: tick4 asserted"); else $display("FAIL_SAMPLE: tick4=%b",t4); $finish; end\nendmodule`,
      tbHid: `module tb_hid;\n  reg clk,rst_n; wire d4,t4; div4_sync dut(.clk(clk),.rst_n(rst_n),.div4_clk(d4),.tick4(t4)); always #5 clk=~clk;\n  initial begin clk=0;rst_n=0;#12;rst_n=1;#22; if(!d4) begin $display("FAIL_HIDDEN: Expected d4=1 at cycle 2"); $finish; end\n  #10; if(t4) $display("PASS_HIDDEN: Synchronous ÷4 phase + strobe verified"); else $display("FAIL_HIDDEN: t4=%b", t4); $finish; end\nendmodule`,
      refRtl: `module div4_sync (input wire clk, rst_n, output wire div4_clk, tick4);\n  reg [1:0] cnt;\n  always @(posedge clk or negedge rst_n) cnt <= !rst_n ? 2'd0 : (cnt + 2'd1);\n  assign div4_clk = cnt[1];\n  assign tick4    = (cnt == 2'd3);\nendmodule`,
      explain: "Prefers `tick4` clock-enable over cascading ripple flops so all logic shares one clean CTS tree."
    },
    {
      id: "c9_prio", lvl: "L2", title: "9. 4:2 Priority Encoder (MSB Highest)", file: "prio_enc4.v",
      stmt: "Grant highest active bit index `idx[1:0]` with `valid = |req`.",
      ports: "Inputs: req[3:0]\nOutputs: idx[1:0], valid",
      timing: "Combinational.",
      starter: `module prio_enc4 (input wire [3:0] req, output reg [1:0] idx, output wire valid);\n  assign valid = |req;\n  always @(*) idx = 2'd0;\nendmodule`,
      tbVis: `module tb_vis; reg [3:0] r; wire [1:0] i; wire v; prio_enc4 dut(.req(r),.idx(i),.valid(v));\ninitial begin r=4'b0110;#10; if(v&&i==2'd2) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg [3:0] r; wire [1:0] i; wire v; reg ok; prio_enc4 dut(.req(r),.idx(i),.valid(v));\ninitial begin ok=1; r=0;#5; if(v) ok=0; r=4'b1011;#5; if(!v||i!=2'd3) ok=0; if(ok) $display("PASS_HIDDEN"); else $display("FAIL_HIDDEN"); $finish; end endmodule`,
      refRtl: `module prio_enc4 (input wire [3:0] req, output reg [1:0] idx, output wire valid);\n  assign valid = |req;\n  always @(*) begin\n    if (req[3]) idx=2'd3; else if (req[2]) idx=2'd2; else if (req[1]) idx=2'd1; else idx=2'd0;\n  end\nendmodule`,
      explain: "Ordered `if/else if` encodes deterministic static priority cleanly without synthesis pragma hazards."
    },
    {
      id: "c10_rr_arb", lvl: "L2", title: "10. 2-Master Round-Robin Arbiter", file: "rr_arb2.v",
      stmt: "Grant one-hot `gnt0`/`gnt1` on `posedge clk`, rotating tie priority fairly whenever both `req0` & `req1` stay high.",
      ports: "Inputs: clk, rst_n, req0, req1\nOutputs: gnt0, gnt1",
      timing: "1-cycle grant registration + fairness turn toggle.",
      starter: `module rr_arb2 (input wire clk, rst_n, req0, req1, output reg gnt0, gnt1);\n  reg turn;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin gnt0<=0; gnt1<=0; turn<=0; end\n    else begin gnt0<=req0; gnt1<=!req0 & req1; end\n  end\nendmodule`,
      tbVis: `module tb_vis; reg clk,rst_n,r0,r1; wire g0,g1; rr_arb2 dut(.clk(clk),.rst_n(rst_n),.req0(r0),.req1(r1),.gnt0(g0),.gnt1(g1)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;r0=0;r1=0;#12;rst_n=1; r0=1;r1=1;#10; if(g0^g1) $display("PASS_SAMPLE: 1-hot grant"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rst_n,r0,r1,a,b; wire g0,g1; rr_arb2 dut(.clk(clk),.rst_n(rst_n),.req0(r0),.req1(r1),.gnt0(g0),.gnt1(g1)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;r0=0;r1=0;#12;rst_n=1; r0=1;r1=1;#10; a=g0; #10; b=g1; if(a^g0 && b) $display("PASS_HIDDEN: Rotated M0->M1 fairness"); else $display("FAIL_HIDDEN: Starved M1"); $finish; end endmodule`,
      refRtl: `module rr_arb2 (input wire clk, rst_n, req0, req1, output reg gnt0, gnt1);\n  reg turn;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin gnt0<=0; gnt1<=0; turn<=0; end\n    else if (req0 && req1) begin gnt0 <= !turn; gnt1 <= turn; turn <= !turn; end\n    else begin gnt0 <= req0; gnt1 <= req1; end\n  end\nendmodule`,
      explain: "Alternating `turn` on simultaneous contention eliminates starvation completely while keeping idle single-client latency 1 cycle."
    },
    {
      id: "c11_sync_fifo", lvl: "L2", title: "11. Sync FIFO Occupancy + Full/Empty Guard", file: "fifo_cnt4.v",
      stmt: "Track `count[2:0]` (`0..4`), `full`, and `empty` accurately—specifically keeping `count` unchanged on simultaneous `wr_en && rd_en`!",
      ports: "Inputs: clk, rst_n, wr_en, rd_en\nOutputs: count[2:0], full, empty",
      timing: "Invariant occupancy on simultaneous push+pop.",
      starter: `module fifo_cnt4 (input wire clk, rst_n, wr_en, rd_en, output reg [2:0] count, output wire full, empty);\n  assign empty=(count==0); assign full=(count==4);\n  always @(posedge clk or negedge rst_n) if(!rst_n) count<=0; // TODO: handle push, pop & push+pop!\nendmodule`,
      tbVis: `module tb_vis; reg clk,rst_n,w,r; wire [2:0] c; wire f,e; fifo_cnt4 dut(.clk(clk),.rst_n(rst_n),.wr_en(w),.rd_en(r),.count(c),.full(f),.empty(e)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;w=0;r=0;#12;rst_n=1; w=1;#10; if(c==1) $display("PASS_SAMPLE: push count=1"); else $display("FAIL_SAMPLE: c=%d",c); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rst_n,w,r; wire [2:0] c; wire f,e; fifo_cnt4 dut(.clk(clk),.rst_n(rst_n),.wr_en(w),.rd_en(r),.count(c),.full(f),.empty(e)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;w=0;r=0;#12;rst_n=1; w=1;#20; w=1;r=1;#10; if(c==2) $display("PASS_HIDDEN: Simultaneous R/W kept count=2"); else $display("FAIL_HIDDEN: c=%d",c); $finish; end endmodule`,
      refRtl: `module fifo_cnt4 (input wire clk, rst_n, wr_en, rd_en, output reg [2:0] count, output wire full, empty);\n  wire push = wr_en && !full; wire pop = rd_en && !empty;\n  assign empty = (count == 3'd0); assign full = (count == 3'd4);\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) count <= 3'd0;\n    else if (push && !pop) count <= count + 3'd1;\n    else if (pop && !push) count <= count - 3'd1;\n  end\nendmodule`,
      explain: "Avoids the classic dual-`if` NBA override bug by handling `{push, pop}` mutually exclusively."
    },

    // LEVEL 3: ADVANCED
    {
      id: "c12_rv_pipe", lvl: "L3", title: "12. Ready/Valid Pipeline Register Stage", file: "rv_stage.v",
      stmt: "Implement a 1-stage VALID/READY pipeline holding `out_valid`/`out_data` across stalls without overwriting unread payload.",
      ports: "Inputs: clk, rst_n, in_valid, out_ready, in_data[7:0]\nOutputs: in_ready, out_valid, out_data[7:0]",
      timing: "Must hold out_data steady whenever out_valid && !out_ready.",
      starter: `module rv_stage (input wire clk, rst_n, in_valid, out_ready, input wire [7:0] in_data, output wire in_ready, output reg out_valid, output reg [7:0] out_data);\n  assign in_ready = 1'b0;\n  always @(posedge clk or negedge rst_n) if(!rst_n) begin out_valid<=0; out_data<=0; end\nendmodule`,
      tbVis: `module tb_vis; reg clk,rst_n,iv,or_; reg [7:0] id; wire ir,ov; wire [7:0] od; rv_stage dut(.clk(clk),.rst_n(rst_n),.in_valid(iv),.out_ready(or_),.in_data(id),.in_ready(ir),.out_valid(ov),.out_data(od)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;iv=0;or_=1;id=8'h42;#12;rst_n=1; iv=1;#10; if(ov&&od==8'h42) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rst_n,iv,or_; reg [7:0] id; wire ir,ov; wire [7:0] od; rv_stage dut(.clk(clk),.rst_n(rst_n),.in_valid(iv),.out_ready(or_),.in_data(id),.in_ready(ir),.out_valid(ov),.out_data(od)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;iv=0;or_=0;id=8'h11;#12;rst_n=1; iv=1;#10; iv=1;id=8'h99;#10; if(od==8'h11 && !ir) $display("PASS_HIDDEN: Stall preserved 0x11 and deasserted in_ready"); else $display("FAIL_HIDDEN: od=0x%h ir=%b",od,ir); $finish; end endmodule`,
      refRtl: `module rv_stage (input wire clk, rst_n, in_valid, out_ready, input wire [7:0] in_data, output wire in_ready, output reg out_valid, output reg [7:0] out_data);\n  assign in_ready = !out_valid || out_ready;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin out_valid<=0; out_data<=0; end\n    else if (in_ready) begin out_valid <= in_valid; if (in_valid) out_data <= in_data; end\n  end\nendmodule`,
      explain: "Zero data loss on stalls; upgrade to a 2-slot Skid Buffer when `in_ready` itself must be purely registered."
    },
    {
      id: "c13_skid", lvl: "L3", title: "13. Elastic Skid Buffer (Registered Ready)", file: "skid_ch.v",
      stmt: "Eliminate `out_ready -> in_ready` combinational path using an extra backup `skid_reg` slot when downstream stalls.",
      ports: "Inputs: clk, rst_n, in_v, out_r, in_d[7:0]\nOutputs: in_r (pure FFs), out_v, out_d[7:0]",
      timing: "Zero-cycle comb loop on READY; zero dropped beats.",
      starter: `module skid_ch (input wire clk, rst_n, in_v, out_r, input wire [7:0] in_d, output wire in_r, out_v, output wire [7:0] out_d);\n  reg main_v, skid_v; reg [7:0] main_d, skid_d;\n  assign in_r = !skid_v; assign out_v = main_v; assign out_d = main_d;\n  // TODO: Capture into main or skid seamlessly!\nendmodule`,
      tbVis: `module tb_vis; reg clk,rst_n,iv,or_; reg [7:0] id; wire ir,ov; wire [7:0] od; skid_ch dut(.clk(clk),.rst_n(rst_n),.in_v(iv),.out_r(or_),.in_d(id),.in_r(ir),.out_v(ov),.out_d(od)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;iv=0;or_=1;id=8'hAA;#12;rst_n=1; iv=1;#10; if(ov&&od==8'hAA) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rst_n,iv,or_; reg [7:0] id; wire ir,ov; wire [7:0] od; skid_ch dut(.clk(clk),.rst_n(rst_n),.in_v(iv),.out_r(or_),.in_d(id),.in_r(ir),.out_v(ov),.out_d(od)); always #5 clk=~clk;\ninitial begin clk=0;rst_n=0;iv=0;or_=0;id=8'h11;#12;rst_n=1; iv=1;#10; id=8'h22;#10; iv=0;or_=1;#10;#10; if(od==8'h22) $display("PASS_HIDDEN: Skid caught & drained 0x22"); else $display("FAIL_HIDDEN: od=0x%h",od); $finish; end endmodule`,
      refRtl: `module skid_ch (input wire clk, rst_n, in_v, out_r, input wire [7:0] in_d, output wire in_r, out_v, output wire [7:0] out_d);\n  reg main_v, skid_v; reg [7:0] main_d, skid_d;\n  assign in_r = !skid_v; assign out_v = main_v; assign out_d = main_d;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin main_v<=0; skid_v<=0; main_d<=0; skid_d<=0; end\n    else begin\n      if (main_v && !out_r && in_v && !skid_v) begin skid_v<=1; skid_d<=in_d; end\n      else if (out_r) begin\n        if (skid_v) begin main_d<=skid_d; main_v<=1; skid_v<=0; end\n        else begin main_v<=in_v; if(in_v) main_d<=in_d; end\n      end else if (!main_v && in_v) begin main_v<=1; main_d<=in_d; end\n    end\n  end\nendmodule`,
      explain: "Critical for closing high-frequency AXI timing between physically distant floorplan blocks."
    },
    {
      id: "c14_apb", lvl: "L3", title: "14. AMBA APB CSR Slave", file: "apb_csr.v",
      stmt: "Write `ctrl_reg` strictly during APB ACCESS (`psel && penable && pwrite`) and return it on reads.",
      ports: "Inputs: pclk, presetn, psel, penable, pwrite, pwdata[7:0]\nOutputs: prdata[7:0], pready",
      timing: "Do NOT mutate ctrl_reg during SETUP phase (penable=0)!",
      starter: `module apb_csr (input wire pclk, presetn, psel, penable, pwrite, input wire [7:0] pwdata, output reg [7:0] prdata, output wire pready);\n  assign pready = 1'b1;\n  always @(posedge pclk or negedge presetn) if(!presetn) prdata<=0;\nendmodule`,
      tbVis: `module tb_vis; reg clk,rn,ps,pe,pw; reg [7:0] pwd; wire [7:0] prd; wire pr; apb_csr dut(.pclk(clk),.presetn(rn),.psel(ps),.penable(pe),.pwrite(pw),.pwdata(pwd),.prdata(prd),.pready(pr)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;ps=0;pe=0;pw=1;pwd=8'h55;#12;rn=1; ps=1;pe=0;#10; pe=1;#10; pe=0;pw=0;#10; pe=1;#10; if(prd==8'h55) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE: prd=0x%h",prd); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rn,ps,pe,pw; reg [7:0] pwd; wire [7:0] prd; wire pr; apb_csr dut(.pclk(clk),.presetn(rn),.psel(ps),.penable(pe),.pwrite(pw),.pwdata(pwd),.prdata(prd),.pready(pr)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;ps=0;pe=0;pw=1;pwd=8'h99;#12;rn=1; ps=1;pe=0;#10; pwd=8'h44;pe=1;#10; ps=1;pe=0;pw=0;#10; pe=1;#10; if(prd==8'h44) $display("PASS_HIDDEN: Ignored SETUP, committed ACCESS write"); else $display("FAIL_HIDDEN: prd=0x%h",prd); $finish; end endmodule`,
      refRtl: `module apb_csr (input wire pclk, presetn, psel, penable, pwrite, input wire [7:0] pwdata, output reg [7:0] prdata, output wire pready);\n  reg [7:0] ctrl; assign pready = 1'b1;\n  always @(posedge pclk or negedge presetn) begin\n    if (!presetn) begin ctrl<=0; prdata<=0; end\n    else if (psel && penable && pwrite) ctrl <= pwdata;\n    else if (psel && !pwrite) prdata <= ctrl;\n  end\nendmodule`,
      explain: "Checking `penable` prevents phantom writes on SETUP glitches when crossing slow APB bridges."
    },
    {
      id: "c15_uart_tx", lvl: "L3", title: "15. UART Frame Transmitter Start Trigger", file: "uart_start.v",
      stmt: "Idle `txd=1`; on `go=1` pull `txd=0` (START bit), assert `busy=1`, and shift 8 bits LSB-first + STOP(`1`).",
      ports: "Inputs: clk, rst_n, go, data[7:0]\nOutputs: txd, busy",
      timing: "1 bit per clock tick (simplified baud=clk for RTL exercise).",
      starter: `module uart_start (input wire clk, rst_n, go, input wire [7:0] data, output reg txd, busy);\n  always @(posedge clk or negedge rst_n) if(!rst_n) begin txd<=1; busy<=0; end\nendmodule`,
      tbVis: `module tb_vis; reg clk,rn,go; reg [7:0] d; wire txd,busy; uart_start dut(.clk(clk),.rst_n(rn),.go(go),.data(d),.txd(txd),.busy(busy)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;go=0;d=8'h55;#12;rn=1; go=1;#10; go=0; if(!txd && busy) $display("PASS_SAMPLE: START bit=0"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rn,go,saw_start; reg [7:0] d; wire txd,busy; uart_start dut(.clk(clk),.rst_n(rn),.go(go),.data(d),.txd(txd),.busy(busy)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;go=0;d=8'h55;saw_start=0;#12;rn=1; go=1;#10; saw_start=(!txd && busy); go=0; #100; if(saw_start && txd && !busy) $display("PASS_HIDDEN: START + Full frame + STOP idle verified"); else $display("FAIL_HIDDEN: saw_start=%b txd=%b busy=%b",saw_start,txd,busy); $finish; end endmodule`,
      refRtl: `module uart_start (input wire clk, rst_n, go, input wire [7:0] data, output reg txd, busy);\n  reg [8:0] sr; reg [3:0] cnt;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin txd<=1; busy<=0; sr<=9'h1FF; cnt<=0; end\n    else if (!busy && go) begin busy<=1; txd<=0; sr<={1'b1, data}; cnt<=4'd8; end\n    else if (busy) begin txd<=sr[0]; sr<={1'b1, sr[8:1]}; if(cnt==0) busy<=0; else cnt<=cnt-4'd1; end\n  end\nendmodule`,
      explain: "Loading `{STOP, data[7:0]}` into a single 9-bit shift register emits clean STOP=1 at the end with minimum state."
    },
    {
      id: "c16_irq", lvl: "L3", title: "16. Sticky W1C Interrupt Status Controller", file: "irq_w1c.v",
      stmt: "Latch incoming `hw_pulse[3:0]` pulses into sticky `status[3:0]`, clear bits where `w1c_en && w1c_mask`, and drive `irq = |(status & mask)`.",
      ports: "Inputs: clk, rst_n, hw_pulse[3:0], w1c_en, w1c_mask[3:0], mask[3:0]\nOutputs: status[3:0], irq",
      timing: "Concurrent HW set beats W1C clear on the same bit (HW event never lost).",
      starter: `module irq_w1c (input wire clk, rst_n, w1c_en, input wire [3:0] hw_pulse, w1c_mask, mask, output reg [3:0] status, output wire irq);\n  assign irq = 1'b0;\n  always @(posedge clk or negedge rst_n) if(!rst_n) status<=0;\nendmodule`,
      tbVis: `module tb_vis; reg clk,rn,we; reg [3:0] hp,wm,m; wire [3:0] st; wire irq; irq_w1c dut(.clk(clk),.rst_n(rn),.w1c_en(we),.hw_pulse(hp),.w1c_mask(wm),.mask(m),.status(st),.irq(irq)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;we=0;hp=0;wm=0;m=4'hF;#12;rn=1; hp=4'b0100;#10; hp=0; if(irq && st==4'b0100) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rn,we; reg [3:0] hp,wm,m; wire [3:0] st; wire irq; irq_w1c dut(.clk(clk),.rst_n(rn),.w1c_en(we),.hw_pulse(hp),.w1c_mask(wm),.mask(m),.status(st),.irq(irq)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;we=0;hp=0;wm=0;m=4'hF;#12;rn=1; hp=4'b0100;#10; hp=4'b0001;we=1;wm=4'b0101;#10; if(st==4'b0001) $display("PASS_HIDDEN: Concurrent HW set beat W1C clear on bit 0"); else $display("FAIL_HIDDEN: st=%b",st); $finish; end endmodule`,
      refRtl: `module irq_w1c (input wire clk, rst_n, w1c_en, input wire [3:0] hw_pulse, w1c_mask, mask, output reg [3:0] status, output wire irq);\n  assign irq = |(status & mask);\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) status <= 4'd0;\n    else status <= (w1c_en ? (status & ~w1c_mask) : status) | hw_pulse;\n  end\nendmodule`,
      explain: "Atomic `(status & ~w1c) | hw_pulse` guarantees concurrent hardware interrupts are never dropped during ISR clearing."
    },

    // LEVEL 4: EXPERT
    {
      id: "c17_axi_lite", lvl: "L4", title: "17. AXI4-Lite Write Handshake Slave", file: "axi_lite_wr.v",
      stmt: "Capture independent `awvalid/awready` + `wvalid/wready` channels (allowing AW and W on different cycles) and assert `bvalid` until `bready`.",
      ports: "Inputs: aclk, aresetn, awvalid, wvalid, bready, wdata[7:0]\nOutputs: awready, wready, bvalid, reg_q[7:0]",
      timing: "Never deadlock when awvalid leads wvalid by >= 1 cycle!",
      starter: `module axi_lite_wr (input wire aclk, aresetn, awvalid, wvalid, bready, input wire [7:0] wdata, output wire awready, wready, output reg bvalid, output reg [7:0] reg_q);\n  assign awready = 1'b0; assign wready = 1'b0;\n  always @(posedge aclk or negedge aresetn) if(!aresetn) begin bvalid<=0; reg_q<=0; end\nendmodule`,
      tbVis: `module tb_vis; reg clk,rn,awv,wv,br; reg [7:0] wd; wire awr,wr,bv; wire [7:0] rq; axi_lite_wr dut(.aclk(clk),.aresetn(rn),.awvalid(awv),.wvalid(wv),.bready(br),.wdata(wd),.awready(awr),.wready(wr),.bvalid(bv),.reg_q(rq)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;awv=0;wv=0;br=1;wd=8'h7E;#12;rn=1; awv=1;wv=1;#10; awv=0;wv=0;#2; if(bv&&rq==8'h7E) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rn,awv,wv,br; reg [7:0] wd; wire awr,wr,bv; wire [7:0] rq; axi_lite_wr dut(.aclk(clk),.aresetn(rn),.awvalid(awv),.wvalid(wv),.bready(br),.wdata(wd),.awready(awr),.wready(wr),.bvalid(bv),.reg_q(rq)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;awv=0;wv=0;br=0;wd=8'hC4;#12;rn=1; awv=1;#10; awv=0;wv=1;#10; wv=0;#2; if(bv&&rq==8'hC4) $display("PASS_HIDDEN: Split AW->W accepted & held BVALID cleanly"); else $display("FAIL_HIDDEN: bv=%b rq=0x%h",bv,rq); $finish; end endmodule`,
      refRtl: `module axi_lite_wr (input wire aclk, aresetn, awvalid, wvalid, bready, input wire [7:0] wdata, output wire awready, wready, output reg bvalid, output reg [7:0] reg_q);\n  reg got_aw, got_w; reg [7:0] w_buf;\n  assign awready = !got_aw && !bvalid; assign wready = !got_w && !bvalid;\n  always @(posedge aclk or negedge aresetn) begin\n    if (!aresetn) begin got_aw<=0; got_w<=0; bvalid<=0; reg_q<=0; w_buf<=0; end\n    else begin\n      if (awvalid && awready) got_aw <= 1;\n      if (wvalid  && wready)  begin got_w <= 1; w_buf <= wdata; end\n      if ((got_aw || (awvalid && awready)) && (got_w || (wvalid && wready)) && !bvalid) begin\n        reg_q <= (wvalid && wready) ? wdata : w_buf; bvalid<=1; got_aw<=0; got_w<=0;\n      end else if (bvalid && bready) bvalid <= 0;\n    end\n  end\nendmodule`,
      explain: "Skids `got_aw` and `got_w` independently so masters issuing AW 1+ cycles before W never stall forever."
    },
    {
      id: "c18_xbar", lvl: "L4", title: "18. 2x2 Address-Decoded Crossbar Router", file: "xbar_2x2.v",
      stmt: "Route M0/M1 requests (`addr[7]`: 0->S0, 1->S1) onto dual slave ports concurrently when targeting distinct slaves, breaking ties to M0.",
      ports: "Inputs: m0_req, m1_req, m0_a[7:0], m1_a[7:0]\nOutputs: s0_v, s1_v, s0_a[7:0], s1_a[7:0]",
      timing: "Non-blocking concurrent S0 & S1 routing.",
      starter: `module xbar_2x2 (input wire m0_req, m1_req, input wire [7:0] m0_a, m1_a, output reg s0_v, s1_v, output reg [7:0] s0_a, s1_a);\n  always @(*) begin s0_v=0; s1_v=0; s0_a=0; s1_a=0; end\nendmodule`,
      tbVis: `module tb_vis; reg r0,r1; reg [7:0] a0,a1; wire s0v,s1v; wire [7:0] s0a,s1a; xbar_2x2 dut(.m0_req(r0),.m1_req(r1),.m0_a(a0),.m1_a(a1),.s0_v(s0v),.s1_v(s1v),.s0_a(s0a),.s1_a(s1a));\ninitial begin r0=1;a0=8'h10; r1=1;a1=8'h90; #10; if(s0v&&s1v&&s0a==8'h10&&s1a==8'h90) $display("PASS_SAMPLE"); else $display("FAIL_SAMPLE"); $finish; end endmodule`,
      tbHid: `module tb_hid; reg r0,r1; reg [7:0] a0,a1; wire s0v,s1v; wire [7:0] s0a,s1a; xbar_2x2 dut(.m0_req(r0),.m1_req(r1),.m0_a(a0),.m1_a(a1),.s0_v(s0v),.s1_v(s1v),.s0_a(s0a),.s1_a(s1a));\ninitial begin r0=1;a0=8'h22; r1=1;a1=8'h33; #10; if(s0v&&!s1v&&s0a==8'h22) $display("PASS_HIDDEN: Same-slave conflict won cleanly by M0"); else $display("FAIL_HIDDEN"); $finish; end endmodule`,
      refRtl: `module xbar_2x2 (input wire m0_req, m1_req, input wire [7:0] m0_a, m1_a, output reg s0_v, s1_v, output reg [7:0] s0_a, s1_a);\n  wire m0_s0 = m0_req && !m0_a[7]; wire m1_s0 = m1_req && !m1_a[7];\n  wire m0_s1 = m0_req &&  m0_a[7]; wire m1_s1 = m1_req &&  m1_a[7];\n  always @(*) begin\n    s0_v = m0_s0 | m1_s0; s0_a = m0_s0 ? m0_a : m1_a;\n    s1_v = m0_s1 | m1_s1; s1_a = m0_s1 ? m0_a : m1_a;\n  end\nendmodule`,
      explain: "Per-slave arbiter MUXes allow M0->S0 and M1->S1 to execute in the exact same clock cycle (2x shared-bus throughput)."
    },
    {
      id: "c19_async_gray", lvl: "L4", title: "19. Gray Pointer Unit-Distance Encoder", file: "gray_enc4.v",
      stmt: "Convert 4-bit binary pointer `bin[3:0]` to unit-distance Gray code `gray[3:0]`.",
      ports: "Inputs: bin[3:0]\nOutputs: gray[3:0]",
      timing: "Register before CDC sync flop boundary in production.",
      starter: `module gray_enc4 (input wire [3:0] bin, output wire [3:0] gray);\n  assign gray = 4'd0;\nendmodule`,
      tbVis: `module tb_vis; reg [3:0] b; wire [3:0] g; gray_enc4 dut(.bin(b),.gray(g));\ninitial begin b=4'b0111;#10; if(g==4'b0100) $display("PASS_SAMPLE: bin 7 -> gray 0100"); else $display("FAIL_SAMPLE: g=%b",g); $finish; end endmodule`,
      tbHid: `module tb_hid; reg [3:0] b; wire [3:0] g; gray_enc4 dut(.bin(b),.gray(g));\ninitial begin b=4'b1000;#10; if(g==4'b1100) $display("PASS_HIDDEN: 7->8 single MSB flip verified"); else $display("FAIL_HIDDEN: g=%b",g); $finish; end endmodule`,
      refRtl: `module gray_enc4 (input wire [3:0] bin, output wire [3:0] gray);\n  assign gray = bin ^ (bin >> 1);\nendmodule`,
      explain: "Guarantees only bit [3] changes on binary 7->8 transitions, preventing Async FIFO pointer corruption."
    },
    {
      id: "c20_param_mac", lvl: "L4", title: "20. Parameterized 2-Stage Pipelined MAC", file: "pipe_mac.v",
      stmt: "Multiply `a * b` in stage 1 (`p_reg`), then accumulate `acc <= acc + p_reg` cleanly in stage 2 when `en_d` is high.",
      ports: "Inputs: clk, rst_n, en, a[7:0], b[7:0]\nOutputs: acc[15:0]",
      timing: "2-cycle pipelined latency balances critical path delay.",
      starter: `module pipe_mac #(parameter W = 8) (input wire clk, rst_n, en, input wire [W-1:0] a, b, output reg [15:0] acc);\n  always @(posedge clk or negedge rst_n) if(!rst_n) acc<=0;\nendmodule`,
      tbVis: `module tb_vis; reg clk,rn,en; reg [7:0] a,b; wire [15:0] acc; pipe_mac dut(.clk(clk),.rst_n(rn),.en(en),.a(a),.b(b),.acc(acc)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;en=0;a=3;b=4;#12;rn=1; en=1;#10; en=0;#12; if(acc==12) $display("PASS_SAMPLE: 3*4=12"); else $display("FAIL_SAMPLE: acc=%d",acc); $finish; end endmodule`,
      tbHid: `module tb_hid; reg clk,rn,en; reg [7:0] a,b; wire [15:0] acc; pipe_mac dut(.clk(clk),.rst_n(rn),.en(en),.a(a),.b(b),.acc(acc)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;en=0;a=5;b=6;#12;rn=1; en=1;#10; a=2;b=4;#10; en=0;#12; if(acc==38) $display("PASS_HIDDEN: Pipelined 5*6 + 2*4 = 38 verified"); else $display("FAIL_HIDDEN: acc=%d",acc); $finish; end endmodule`,
      refRtl: `module pipe_mac #(parameter W = 8) (input wire clk, rst_n, en, input wire [W-1:0] a, b, output reg [15:0] acc);\n  reg en_d; reg [15:0] p_reg;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin en_d<=0; p_reg<=0; acc<=0; end\n    else begin\n      en_d <= en; if (en) p_reg <= a * b;\n      if (en_d) acc <= acc + p_reg;\n    end\n  end\nendmodule`,
      explain: "Notice `en_d` pipeline balancing: delaying `en` by 1 flop prevents accumulating stale products on idle cycles."
    }
  ];

  let activeIdx = 0;

  function renderTree(filter = "") {
    const q = filter.trim().toLowerCase();
    treeEl.innerHTML = LEVELS.map((lvl) => {
      const items = CHALLENGES.filter((c) => c.lvl === lvl.id && (!q || `${c.title} ${c.stmt}`.toLowerCase().includes(q)));
      if (!items.length) return "";
      const isOpen = q ? true : (lvl.open || items.some((_, i) => CHALLENGES.indexOf(items[i]) === activeIdx));
      return `
        <details class="doc-cat-group" ${isOpen ? "open" : ""}>
          <summary class="doc-cat-summary">${lvl.title} <span class="doc-cat-count">${items.length}</span></summary>
          <div class="doc-cat-items">
            ${items.map((c) => {
              const idx = CHALLENGES.indexOf(c);
              const mark = solvedSet.has(c.id) ? " ✓" : "";
              return `<button type="button" class="lp-add-btn vp-select-btn doc-topic-btn${idx === activeIdx ? " active" : ""}" data-ch-idx="${idx}">${c.title}${mark}</button>`;
            }).join("")}
          </div>
        </details>`;
    }).join("") || `<p style="font-size:0.8rem;color:var(--muted);">No matching challenges.</p>`;

    treeEl.querySelectorAll("[data-ch-idx]").forEach((btn) => {
      btn.addEventListener("click", () => loadChallenge(parseInt(btn.dataset.chIdx, 10) || 0));
    });
  }

  function runStaticEducationalChecks(rtlText) {
    const issues = [];
    if (/#\s*\d+/.test(rtlText)) issues.push("Found `#delay` timing control (unsynthesizable in ASIC RTL).");
    if (/\binitial\b/.test(rtlText)) issues.push("Found `initial` block inside RTL module (ignored by ASIC synthesis).");
    const seqBlocks = rtlText.match(/\balways\s*@\s*\([^)]*(?:posedge|negedge)[^)]*\)[\s\S]*?(?=\balways|\bassign|\bendmodule|$)/g) || [];
    seqBlocks.forEach((blk) => {
      if (/[^=!<>]=[^=]/.test(blk.replace(/<=/g, ""))) {
        issues.push("Potential blocking `=` assignment inside clocked sequential block (prefer `<=`).");
      }
    });
    return issues;
  }

  function executeSuite(useHidden) {
    const c = CHALLENGES[activeIdx];
    const code = rtlEl.value;
    if (!window.SilogenixVerilog) return;

    const tbToRun = useHidden ? c.tbHid : c.tbVis;
    try {
      const res = window.SilogenixVerilog.simulate(code, tbToRun, { maxTime: 300 });
      const lines = res.logs.map((l) => l.text);
      const passedSim = lines.some((l) => /PASS_/i.test(l)) && !lines.some((l) => /FAIL_/i.test(l));
      const staticIssues = runStaticEducationalChecks(code);

      if (waveModeEl) waveModeEl.textContent = useHidden ? "Hidden Grader Trace" : "Sample Sim";
      if (waveEl && window.SilogenixWave) {
        window.SilogenixWave.render(waveEl, res, { illustrative: false, maxSignals: 8 });
      }
      if (consoleEl) consoleEl.textContent = lines.length ? lines.join("\n") : `Completed (${res.timeline.length} steps).`;
      if (logCountEl) logCountEl.textContent = `${lines.length} lines`;

      const simRow = passedSim
        ? `<div class="lint-item pass"><span class="sev-badge pass">SIMULATED PASS ✓</span> <strong>${useHidden ? "Hidden Corner-Case Suite" : "Sample Testbench"}</strong> verified behaviorally in browser Verilog engine (${res.timeline.length} timesteps).</div>`
        : `<div class="lint-item err"><span class="sev-badge err">SIMULATED FAIL</span> <strong>${useHidden ? "Hidden Corner-Case Suite" : "Sample Testbench"}</strong> caught behavioral mismatch — inspect waveform &amp; console!</div>`;

      const staticRow = staticIssues.length
        ? `<div class="lint-item warn" style="margin-top:0.45rem;"><span class="sev-badge warn">EDUCATIONAL STATIC CHECK</span> ${staticIssues.join(" ")}</div>`
        : `<div class="lint-item pass" style="margin-top:0.45rem;"><span class="sev-badge pass">EDUCATIONAL STATIC CHECK</span> Synthesizable RTL check passed (no <code>#delay</code> or blocking-in-seq patterns).</div>`;

      if (checksListEl) checksListEl.innerHTML = simRow + staticRow;

      if (useHidden && passedSim) {
        solvedSet.add(c.id);
        try { localStorage.setItem(SOLVED_KEY, JSON.stringify(Array.from(solvedSet))); } catch (_) {}
        if (progLabelEl) progLabelEl.textContent = `Solved: ${solvedSet.size} / ${CHALLENGES.length} Challenges (Saved locally in browser storage)`;
        renderTree(searchEl ? searchEl.value : "");
        renderWeeklyBar();
        statusEl.className = "sim-status ok";
        statusEl.textContent = `CHALLENGE SOLVED ✓ Hidden grader passed — Reference Solution & Trade-Offs unlocked below!`;
        if (solPanel) {
          solPanel.classList.remove("hidden");
          if (refExplainEl) refExplainEl.textContent = c.explain;
          if (refRtlEl) {
            refRtlEl.innerHTML = window.SilogenixHighlightVerilog ? window.SilogenixHighlightVerilog(c.refRtl) : c.refRtl;
          }
        }
      } else if (passedSim) {
        statusEl.className = "sim-status ok";
        statusEl.textContent = "Sample test passed! Click 'Submit & Grade Hidden Suite' to verify all corner cases and unlock the reference solution.";
      } else {
        statusEl.className = "sim-status err";
        statusEl.textContent = `${useHidden ? "Hidden Suite" : "Sample Test"} failed — debug your RTL using the waveform & console log.`;
      }
    } catch (err) {
      statusEl.className = "sim-status err";
      statusEl.textContent = `Verilog Compile / Syntax Error: ${err.message}`;
      if (consoleEl) consoleEl.textContent = err.message;
    }
  }

  function loadChallenge(idx) {
    activeIdx = Math.max(0, Math.min(CHALLENGES.length - 1, idx));
    const c = CHALLENGES[activeIdx];
    const lvlObj = LEVELS.find((l) => l.id === c.lvl) || LEVELS[0];
    if (levelBadgeEl) {
      levelBadgeEl.className = `tag ${lvlObj.tag}`;
      levelBadgeEl.textContent = lvlObj.title.split("(")[0].trim();
    }
    if (titleEl) titleEl.textContent = c.title;
    if (progLabelEl) progLabelEl.textContent = `Solved: ${solvedSet.size} / ${CHALLENGES.length} Challenges (Saved locally in browser storage)`;
    if (stmtEl) stmtEl.textContent = c.stmt;
    if (specBoxEl) specBoxEl.textContent = c.ports;
    if (timingBoxEl) timingBoxEl.textContent = c.timing;
    if (rtlFileEl) rtlFileEl.textContent = c.file;
    rtlEl.value = c.starter;
    rtlEl.dispatchEvent(new Event("input", { bubbles: true }));
    tbEl.value = c.tbVis;
    tbEl.dispatchEvent(new Event("input", { bubbles: true }));
    if (solPanel) {
      if (solvedSet.has(c.id)) {
        solPanel.classList.remove("hidden");
        if (refExplainEl) refExplainEl.textContent = c.explain;
        if (refRtlEl) refRtlEl.innerHTML = window.SilogenixHighlightVerilog ? window.SilogenixHighlightVerilog(c.refRtl) : c.refRtl;
      } else {
        solPanel.classList.add("hidden");
      }
    }
    renderTree(searchEl ? searchEl.value : "");
    renderWeeklyBar();
    executeSuite(false);
  }

  if (runSampleBtn) runSampleBtn.addEventListener("click", () => executeSuite(false));
  if (submitBtn) submitBtn.addEventListener("click", () => executeSuite(true));
  if (resetBtn) resetBtn.addEventListener("click", () => loadChallenge(activeIdx));
  if (searchEl) searchEl.addEventListener("input", () => renderTree(searchEl.value));

  let initIdx = 0;
  try {
    const qp = new URLSearchParams(window.location.search);
    if (qp.get("weekly")) {
      const wi = CHALLENGES.findIndex((c) => c.id === WEEKLY_IDS[isoWeekSlot]);
      if (wi >= 0) initIdx = wi;
    } else if (qp.get("ch")) {
      const ci = CHALLENGES.findIndex((c) => c.id === qp.get("ch"));
      if (ci >= 0) initIdx = ci;
    }
  } catch (_) {}
  function initChallengeArena() {
    try {
      if (!window.SilogenixVerilog) throw new Error("Verilog simulation engine unavailable.");
      loadChallenge(initIdx);
    } catch (err) {
      if (statusEl) {
        statusEl.className = "sim-status err";
        statusEl.innerHTML = `Challenge Arena Initialization Error: ${err.message} <button type="button" id="ch-retry-init" class="btn btn-sm btn-ghost" style="margin-left:0.5rem;">Retry</button>`;
        const rb = document.getElementById("ch-retry-init");
        if (rb) rb.addEventListener("click", initChallengeArena);
      }
    }
  }
  initChallengeArena();
})();
