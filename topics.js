/**
 * Veltrix Learning Core — Documentation-Style Technical Explorer
 * Searchable expandable left navigation, rich SVG diagrams, GVim RTL examples,
 * GTKWave waveforms, and Previous/Next topic traversal.
 */
(function () {
  "use strict";

  const navTreeEl = document.getElementById("doc-nav-tree");
  const searchEl = document.getElementById("doc-nav-search");
  if (!navTreeEl) return;

  const badgeEl = document.getElementById("doc-badge");
  const titleEl = document.getElementById("doc-title");
  const leadEl = document.getElementById("doc-lead");
  const bodyEl = document.getElementById("doc-body");
  const svgEl = document.getElementById("doc-svg");
  const rtlPreEl = document.getElementById("doc-rtl-pre");
  const rtlFileEl = document.getElementById("doc-rtl-file");
  const waveEl = document.getElementById("doc-wave");
  const studioLinkEl = document.getElementById("doc-studio-link");
  const prevTopBtn = document.getElementById("doc-prev-top");
  const nextTopBtn = document.getElementById("doc-next-top");
  const prevBotBtn = document.getElementById("doc-prev-bot");
  const nextBotBtn = document.getElementById("doc-next-bot");
  const copyBtn = document.getElementById("doc-copy-rtl");

  const CATEGORIES = [
    {
      id: "digital",
      title: "1. Digital Logic & Fundamentals",
      open: true,
      topics: [
        {
          id: "boolean_universal",
          badge: "Digital Foundations",
          title: "Boolean Logic & Universal Gates",
          lead: "AND, OR, NOT, XOR, XNOR, NAND/NOR universality, K-Maps, and combinational minimization.",
          studio: ["logic-play.html", "Open Logic Cell Simulator"],
          body: `<p>Every digital circuit reduces to Boolean algebra executed by CMOS switching networks. <strong>NAND</strong> and <strong>NOR</strong> are called <em>universal gates</em> because any combinational gate or sequential latch/flip-flop can be constructed solely from NANDs or solely from NORs.</p>
<ul><li><strong>CMOS Sizing Reality:</strong> In standard cell libraries, a 2-input NAND is faster than an equal-area 2-input NOR because series NMOS pull-down transistors conduct with ~2–3x higher electron mobility than series PMOS pull-up transistors.</li><li><strong>K-Map Grouping:</strong> Grouping adjacent minterms in powers of 2 (1, 2, 4, 8) eliminates literal variables; including redundant consensus terms prevents static-1 combinational hazards.</li></ul>`,
          rtlFile: "universal_nand.v",
          rtl: `module universal_nand (
  input  wire a, b,
  output wire y_not, y_and, y_or
);
  wire n_ab, na, nb;
  // Build NOT, AND, OR exclusively using 2-input NAND primitives
  assign y_not = ~(a & a);      // Inverter via tied NAND inputs
  assign n_ab  = ~(a & b);
  assign y_and = ~(n_ab & n_ab);// Double-NAND = AND
  assign na    = ~(a & a);
  assign nb    = ~(b & b);
  assign y_or  = ~(na & nb);    // DeMorgan: ~((~a)&(~b)) = a | b
endmodule`,
          svg: `<svg viewBox="0 0 560 135" width="100%"><rect x="20" y="20" width="130" height="90" rx="8" fill="#111D2E" stroke="#22C5E5"/><text x="85" y="55" fill="#22C5E5" font-size="11" font-weight="700" text-anchor="middle">NAND ~(A &amp; B)</text><text x="85" y="75" fill="#9AAABD" font-size="9" text-anchor="middle">Fast series NMOS PDN</text><line x1="150" y1="65" x2="215" y2="65" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="215" y="20" width="130" height="90" rx="8" fill="#111D2E" stroke="#F5B942"/><text x="280" y="55" fill="#F5B942" font-size="11" font-weight="700" text-anchor="middle">NAND Inv</text><text x="280" y="75" fill="#9AAABD" font-size="9" text-anchor="middle">~(~(A&amp;B)) = A &amp; B</text><line x1="345" y1="65" x2="410" y2="65" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="410" y="20" width="130" height="90" rx="8" fill="#111D2E" stroke="#00FF66"/><text x="475" y="55" fill="#00FF66" font-size="11" font-weight="700" text-anchor="middle">Any Logic Function</text><text x="475" y="75" fill="#9AAABD" font-size="9" text-anchor="middle">DeMorgan + SR Latch</text></svg>`,
          wave: {
            endTime: 40,
            signals: [{ name: "a", width: 1 }, { name: "b", width: 1 }, { name: "y_not", width: 1 }, { name: "y_and", width: 1 }, { name: "y_or", width: 1 }],
            timeline: [
              { time: 0, values: { a: 0, b: 0, y_not: 1, y_and: 0, y_or: 0 } },
              { time: 10, values: { a: 0, b: 1, y_not: 1, y_and: 0, y_or: 1 } },
              { time: 20, values: { a: 1, b: 0, y_not: 0, y_and: 0, y_or: 1 } },
              { time: 30, values: { a: 1, b: 1, y_not: 0, y_and: 1, y_or: 1 } }
            ]
          }
        },
        {
          id: "adders_alu",
          badge: "Arithmetic RTL",
          title: "Half Adder, Full Adder & ALU",
          lead: "Ripple-carry vs. carry-lookahead adders, multipliers, and synthesizable Verilog datapaths.",
          studio: ["verilog-play.html", "Run in Verilog Playground"],
          body: `<p>Arithmetic datapaths dominate critical timing cones in DSPs and processors. A <strong>Half Adder</strong> sums two bits (<code>sum = a ^ b</code>, <code>cout = a &amp; b</code>), while a <strong>Full Adder</strong> chains carry-in (<code>{cout, sum} = a + b + cin</code>).</p>
<ul><li><strong>Ripple-Carry vs. Carry-Lookahead (CLA):</strong> RCA propagates carry linearly (<code>O(N)</code> gates), whereas CLA precomputes Generate (<code>G=A&amp;B</code>) and Propagate (<code>P=A^B</code>) in <code>O(log N)</code> tree depth.</li><li><strong>Two's Complement Math:</strong> Negating N-bit signed numbers equals <code>~x + 1</code>, preventing separate subtraction circuits inside ALUs.</li></ul>`,
          rtlFile: "alu_4bit.v",
          rtl: `module alu_4bit (
  input  wire [1:0] op,    // 00:ADD, 01:SUB, 10:AND, 11:XOR
  input  wire [3:0] a, b,
  output reg  [3:0] y,
  output reg        carry
);
  always @(*) begin
    carry = 1'b0;
    case (op)
      2'b00: {carry, y} = a + b;
      2'b01: {carry, y} = a - b;
      2'b10: y = a & b;
      default: y = a ^ b;
    endcase
  end
endmodule`,
          svg: `<svg viewBox="0 0 560 135" width="100%"><rect x="24" y="22" width="110" height="86" rx="8" fill="#111D2E" stroke="#22C5E5"/><text x="79" y="55" fill="#F1F5F9" font-size="10.5" font-weight="700" text-anchor="middle">A[3:0], B[3:0]</text><text x="79" y="75" fill="#22C5E5" font-size="9" text-anchor="middle">Operands</text><line x1="134" y1="65" x2="196" y2="65" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="196" y="18" width="150" height="94" rx="8" fill="#17263A" stroke="#00FF66"/><text x="271" y="52" fill="#00FF66" font-size="11" font-weight="700" text-anchor="middle">CLA / Logic Core</text><text x="271" y="72" fill="#9AAABD" font-size="8.8" text-anchor="middle">G=A&amp;B | P=A^B</text><text x="271" y="90" fill="#F5B942" font-size="8.5" text-anchor="middle">op[1:0] MUX</text><line x1="346" y1="65" x2="410" y2="65" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="410" y="22" width="126" height="86" rx="8" fill="#111D2E" stroke="#4EC9B0"/><text x="473" y="55" fill="#4EC9B0" font-size="10.5" font-weight="700" text-anchor="middle">{carry, y[3:0]}</text><text x="473" y="75" fill="#9AAABD" font-size="9" text-anchor="middle">Result + Cout</text></svg>`,
          wave: {
            endTime: 40,
            signals: [{ name: "op", width: 2 }, { name: "a", width: 4 }, { name: "b", width: 4 }, { name: "y", width: 4 }, { name: "carry", width: 1 }],
            timeline: [
              { time: 0, values: { op: 0, a: 6, b: 5, y: 11, carry: 0 } },
              { time: 10, values: { op: 0, a: 12, b: 7, y: 3, carry: 1 } },
              { time: 20, values: { op: 1, a: 9, b: 4, y: 5, carry: 0 } },
              { time: 30, values: { op: 3, a: 10, b: 3, y: 9, carry: 0 } }
            ]
          }
        },
        {
          id: "seq_flops_fsm",
          badge: "Sequential Logic",
          title: "Clocks, Latches, Flip-Flops & FSMs",
          lead: "D, JK, and T flip-flops, synchronous vs. asynchronous reset, counters, and Moore/Mealy FSMs.",
          studio: ["logic-play.html", "Step Flops in Logic Simulator"],
          body: `<p><strong>Latches</strong> are level-sensitive (transparent when enable=1) and pass upstream glitches, whereas <strong>Flip-Flops</strong> are edge-triggered (master-slave latches sampling cleanly at <code>posedge clk</code>).</p>
<ul><li><strong>Moore vs. Mealy FSM:</strong> Moore outputs depend only on current state (safe registered outputs, +1 cycle latency). Mealy outputs depend on state + inputs (zero-cycle response, risks combinational path glitches).</li><li><strong>Safe ASIC Reset:</strong> Use async assert + sync deassert (AASD) reset synchronizers so reset wakes up cleanly everywhere without Recovery/Removal failures.</li></ul>`,
          rtlFile: "moore_101_fsm.v",
          rtl: `module moore_101_fsm (
  input  wire clk, rst_n, din,
  output wire det
);
  localparam S0=2'd0, S1=2'd1, S2=2'd2, S3=2'd3;
  reg [1:0] state, next;

  always @(posedge clk or negedge rst_n)
    state <= !rst_n ? S0 : next;

  always @(*) begin
    next = S0;
    case (state)
      S0: next = din ? S1 : S0;
      S1: next = din ? S1 : S2;
      S2: next = din ? S3 : S0;
      default: next = din ? S1 : S2;
    endcase
  end
  assign det = (state == S3); // Pure Moore output
endmodule`,
          svg: `<svg viewBox="0 0 560 135" width="100%"><circle cx="80" cy="68" r="28" fill="#17263A" stroke="#22C5E5" stroke-width="1.8"/><text x="80" y="72" fill="#F1F5F9" font-size="10" font-weight="700" text-anchor="middle">S0 (0)</text><line x1="108" y1="68" x2="176" y2="68" stroke="#22C5E5" stroke-width="1.8" class="vx-flow-wire"/><circle cx="204" cy="68" r="28" fill="#17263A" stroke="#F5B942" stroke-width="1.8"/><text x="204" y="72" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">S1 (1)</text><line x1="232" y1="68" x2="300" y2="68" stroke="#F5B942" stroke-width="1.8" class="vx-flow-wire"/><circle cx="328" cy="68" r="28" fill="#17263A" stroke="#9B87F5" stroke-width="1.8"/><text x="328" y="72" fill="#9B87F5" font-size="10" font-weight="700" text-anchor="middle">S2 (10)</text><line x1="356" y1="68" x2="424" y2="68" stroke="#00FF66" stroke-width="1.8" class="vx-flow-wire"/><circle cx="456" cy="68" r="30" fill="#0D261C" stroke="#00FF66" stroke-width="2.2"/><text x="456" y="72" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">S3 (det=1)</text></svg>`,
          wave: {
            endTime: 50,
            signals: [{ name: "clk", width: 1 }, { name: "din", width: 1 }, { name: "state", width: 2 }, { name: "det", width: 1 }],
            timeline: [
              { time: 0, values: { clk: 0, din: 1, state: 0, det: 0 } },
              { time: 5, values: { clk: 1, din: 1, state: 1, det: 0 } },
              { time: 15, values: { clk: 1, din: 0, state: 2, det: 0 } },
              { time: 25, values: { clk: 1, din: 1, state: 3, det: 1 } },
              { time: 35, values: { clk: 1, din: 0, state: 2, det: 0 } }
            ]
          }
        }
      ]
    },
    {
      id: "rtl",
      title: "2. Verilog & SystemVerilog RTL",
      open: true,
      topics: [
        {
          id: "sv_constructs",
          badge: "RTL Coding Rules",
          title: "Blocking (=), Non-Blocking (<=) & SV always_comb",
          lead: "Preventing simulation-vs-synthesis races, unintended latches, and delta-cycle bugs.",
          studio: ["lint.html", "Test Rules in RTL Lint Studio"],
          body: `<p>Follow the two golden Verilog rules: <strong>(1)</strong> Always use <code>&lt;=</code> non-blocking assignments inside clocked <code>always @(posedge clk)</code> / <code>always_ff</code> blocks. <strong>(2)</strong> Always use <code>=</code> blocking assignments inside combinational <code>always @(*)</code> / <code>always_comb</code> blocks with pre-case defaults so tools never infer latches.</p>
<ul><li><strong>SystemVerilog Advantages:</strong> <code>always_comb</code> checks sensitivity completeness and fires at t=0, <code>always_ff</code> flags accidental multi-drivers, and <code>logic</code> replaces ambiguous <code>wire</code> vs <code>reg</code>.</li></ul>`,
          rtlFile: "safe_pipeline.sv",
          rtl: `module safe_pipeline #(parameter W = 8) (
  input  logic         clk, rst_n, en,
  input  logic [W-1:0] d_in,
  output logic [W-1:0] q_out
);
  logic [W-1:0] next_val;
  always_comb begin
    next_val = en ? (d_in + 8'd1) : q_out; // Combo: blocking '='
  end
  always_ff @(posedge clk or negedge rst_n) begin
    if (!rst_n) q_out <= '0;
    else        q_out <= next_val;        // Sequential: NBA '<='
  end
endmodule`,
          svg: `<svg viewBox="0 0 560 135" width="100%"><rect x="24" y="24" width="160" height="84" rx="8" fill="#111D2E" stroke="#F5B942"/><text x="104" y="55" fill="#F5B942" font-size="10.5" font-weight="700" text-anchor="middle">always_comb (=)</text><text x="104" y="75" fill="#9AAABD" font-size="8.8" text-anchor="middle">Evaluates active region</text><line x1="184" y1="66" x2="264" y2="66" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="264" y="24" width="175" height="84" rx="8" fill="#111D2E" stroke="#00FF66"/><text x="351" y="55" fill="#00FF66" font-size="10.5" font-weight="700" text-anchor="middle">always_ff (&lt;= NBA)</text><text x="351" y="75" fill="#9AAABD" font-size="8.8" text-anchor="middle">Samples RHS before update</text></svg>`,
          wave: {
            endTime: 40,
            signals: [{ name: "clk", width: 1 }, { name: "en", width: 1 }, { name: "d_in", width: 8 }, { name: "q_out", width: 8 }],
            timeline: [
              { time: 0, values: { clk: 0, en: 1, d_in: 10, q_out: 0 } },
              { time: 10, values: { clk: 1, en: 1, d_in: 10, q_out: 11 } },
              { time: 20, values: { clk: 0, en: 0, d_in: 15, q_out: 11 } },
              { time: 30, values: { clk: 1, en: 1, d_in: 20, q_out: 21 } }
            ]
          }
        }
      ]
    },
    {
      id: "verification",
      title: "3. Verification, SVA & UVM",
      open: false,
      topics: [
        {
          id: "testbenches",
          badge: "Verification",
          title: "Self-Checking Testbenches",
          lead: "Stimulus generation, $monitor/$display debugging, reference models, and automated PASS/FAIL checkers.",
          studio: ["verification.html", "Open Verification Hub"],
          body: `<p>Visual waveform inspection does not scale beyond trivial blocks. Self-checking testbenches drive constrained stimulus, predict golden outputs in a behavioral reference model, and assert mismatches immediately with <code>$display("FAIL...")</code> or <code>$error</code>.</p>`,
          rtlFile: "tb_selfcheck.v",
          rtl: `module tb_selfcheck;
  reg clk=0, d; wire q;
  always #5 clk = ~clk;
  initial begin
    d = 1'b1; @(posedge clk); #1;
    if (q === 1'b1) $display("PASS: Captured d=1 cleanly");
    else            $display("FAIL: Capture mismatch");
    $finish;
  end
endmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="25" width="115" height="68" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="77" y="63" fill="#F1F5F9" font-size="10" font-weight="700" text-anchor="middle">Driver / Stimulus</text><line x1="135" y1="59" x2="210" y2="59" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="210" y="25" width="130" height="68" rx="7" fill="#17263A" stroke="#F5B942"/><text x="275" y="63" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">DUT &amp; Ref Model</text><line x1="340" y1="59" x2="415" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="25" width="120" height="68" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="475" y="63" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Scoreboard PASS</text></svg>`,
          wave: {
            endTime: 30,
            signals: [{ name: "clk", width: 1 }, { name: "d", width: 1 }, { name: "q", width: 1 }],
            timeline: [
              { time: 0, values: { clk: 0, d: 1, q: 0 } },
              { time: 10, values: { clk: 1, d: 1, q: 1 } },
              { time: 20, values: { clk: 0, d: 0, q: 1 } },
              { time: 25, values: { clk: 1, d: 0, q: 0 } }
            ]
          }
        },
        {
          id: "sva_uvm",
          badge: "Verification",
          title: "SystemVerilog Assertions (SVA) & UVM",
          lead: "Immediate/concurrent assertions (SVA), constrained random stimulus, functional coverage, and UVM phases.",
          studio: ["verification.html", "Launch SVA & UVM Generator"],
          body: `<p><strong>SVA</strong> checks temporal protocol invariants cycle-by-cycle (such as AXI VALID stability until READY), while <strong>UVM</strong> standardizes reusable verification components (Driver, Monitor, Agent, Sequencer, Env, Scoreboard) across build, connect, run, and report phases.</p>`,
          rtlFile: "sva_handshake.sv",
          rtl: `property p_valid_hold_until_ready;
  @(posedge aclk) disable iff (!aresetn)
  (awvalid && !awready) |=> (awvalid && $stable(awaddr));
endproperty
assert property (p_valid_hold_until_ready)
  else $error("AXI4 AWVALID dropped before AWREADY!");`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="22" width="150" height="72" rx="7" fill="#111D2E" stroke="#9B87F5"/><text x="95" y="55" fill="#9B87F5" font-size="10" font-weight="700" text-anchor="middle">UVM Sequence + Agent</text><text x="95" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">build/connect/run phases</text><line x1="170" y1="58" x2="230" y2="58" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="230" y="22" width="140" height="72" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="300" y="55" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Interface + SVA</text><text x="300" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">|=> $stable(payload)</text><line x1="370" y1="58" x2="420" y2="58" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="420" y="22" width="120" height="72" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="480" y="55" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Covergroups</text><text x="480" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">Closure Goal 100%</text></svg>`
        }
      ]
    },
    {
      id: "timing_cdc_power",
      title: "4. CDC, Timing (STA) & Low Power",
      open: false,
      topics: [
        {
          id: "cdc_sync",
          badge: "Timing & CDC",
          title: "Clock Domain Crossing (CDC) & Async FIFO",
          lead: "Metastability, MTBF, 2-flop synchronizers, handshake protocols, and Gray-coded Async FIFOs.",
          studio: ["cdc.html", "Open CDC Studio"],
          body: `<p>When data crosses between asynchronous clocks without deterministic phase relationships, receiving flip-flops can violate Setup/Hold windows and enter a prolonged intermediate voltage state (<strong>metastability</strong>). Adding cascading sync flops increases <strong>MTBF</strong> exponentially.</p>
<ul><li><strong>Multi-Bit Rule:</strong> Never feed raw binary multi-bit buses across 2-FF syncs due to bit-skew divergence. Use Gray-code pointers in <strong>Async FIFOs</strong> (only 1 bit flips per step) or a 4-phase Req/Ack handshake.</li></ul>`,
          rtlFile: "ff2_sync.v",
          rtl: `module ff2_sync (
  input  wire clk_dst, rst_n, src_async,
  output wire dst_sync
);
  reg ff1, ff2;
  always @(posedge clk_dst or negedge rst_n) begin
    if (!rst_n) begin ff1 <= 1'b0; ff2 <= 1'b0; end
    else        begin ff1 <= src_async; ff2 <= ff1; end
  end
  assign dst_sync = ff2;
endmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="25" width="95" height="68" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="67" y="63" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">SRC Flop</text><line x1="115" y1="59" x2="185" y2="59" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/><rect x="185" y="25" width="110" height="68" rx="7" fill="#17263A" stroke="#F5B942"/><text x="240" y="63" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">SYNC FF1</text><line x1="295" y1="59" x2="355" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="355" y="25" width="110" height="68" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="410" y="63" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">SYNC FF2</text></svg>`,
          wave: {
            endTime: 50,
            signals: [{ name: "clk_dst", width: 1 }, { name: "src_async", width: 1 }, { name: "ff1", width: 1 }, { name: "dst_sync", width: 1 }],
            timeline: [
              { time: 0, values: { clk_dst: 0, src_async: 1, ff1: 0, dst_sync: 0 } },
              { time: 10, values: { clk_dst: 1, src_async: 1, ff1: 1, dst_sync: 0 } },
              { time: 20, values: { clk_dst: 0, src_async: 1, ff1: 1, dst_sync: 0 } },
              { time: 30, values: { clk_dst: 1, src_async: 1, ff1: 1, dst_sync: 1 } }
            ]
          }
        },
        {
          id: "sta_closure",
          badge: "Timing & Sign-Off",
          title: "Static Timing Analysis (STA)",
          lead: "Setup/hold paths, SDC constraints, clock skew, On-Chip Variation (OCV), and timing closure.",
          studio: ["timing.html", "Open STA Timing Analyzer"],
          body: `<p>STA performs exhaustive vectorless verification of 100% of timing arcs across Worst-Case Slow (SS) and Best-Case Fast (FF) corners using SDC constraints (<code>create_clock</code>, <code>set_false_path</code>, <code>set_multicycle_path</code>).</p>
<ul><li><strong>Setup Slack:</strong> <code>T_clk + T_skew - T_su - T_unc - (T_c2q + T_comb) >= 0</code></li><li><strong>Hold Slack (Freq Independent!):</strong> <code>T_c2q + T_comb - T_hold - T_skew - T_unc >= 0</code></li></ul>`,
          rtlFile: "sta_constraints.sdc",
          rtl: `# Core Clock & False/Multicycle Exceptions
create_clock -name clk_core -period 4.0 [get_ports clk]
set_clock_uncertainty -setup 0.15 [get_clocks clk_core]
set_false_path -from [get_clocks clk_a] -to [get_clocks clk_b]`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="25" y="25" width="90" height="68" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="70" y="62" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Launch FF</text><line x1="115" y1="59" x2="190" y2="59" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="190" y="25" width="160" height="68" rx="7" fill="#17263A" stroke="#F5B942"/><text x="270" y="56" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">Comb Cloud (T_comb)</text><text x="270" y="75" fill="#9AAABD" font-size="8.5" text-anchor="middle">Max vs Min Corners</text><line x1="350" y1="59" x2="430" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="430" y="25" width="100" height="68" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="480" y="62" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Capture FF</text></svg>`
        },
        {
          id: "cmos_power",
          badge: "Devices & Power",
          title: "CMOS, FinFET & Low Power Techniques",
          lead: "Inverter VTC, logical effort, CV²f dynamic power, leakage, clock gating, and MTCMOS.",
          studio: ["power.html", "Calculate Power & UPF"],
          body: `<p>Total silicon power is <code>P_total = P_dynamic + P_static + P_short_circuit</code>, where dynamic power scales quadratically with supply voltage (<code>P_dyn = alpha · C · VDD^2 · f</code>).</p>
<ul><li><strong>Low-Power Toolkit:</strong> Integrated Clock Gating (ICG) stops idle clock toggling; Multi-Vt (HVT/SVT/LVT) balances leakage vs speed; DVFS scales voltage &amp; frequency; MTCMOS power switches + UPF retention clamp inactive power domains.</li></ul>`,
          rtlFile: "icg_power_cell.v",
          rtl: `module icg_power_cell (
  input  wire clk, en, test_en,
  output wire gclk
);
  reg en_lat;
  always @(*) if (!clk) en_lat = en | test_en; // Latch prevents clk glitches
  assign gclk = clk & en_lat;
endmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="25" y="24" width="130" height="72" rx="7" fill="#111D2E" stroke="#9B87F5"/><text x="90" y="55" fill="#9B87F5" font-size="10" font-weight="700" text-anchor="middle">P_dyn = a*C*V^2*f</text><text x="90" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">ICG + DVFS Cut</text><line x1="155" y1="60" x2="225" y2="60" stroke="#9B87F5" stroke-width="2" class="vx-flow-wire"/><rect x="225" y="24" width="145" height="72" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="297" y="55" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">P_leak = VDD*Ioff</text><text x="297" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">HVT Swap + MTCMOS</text><line x1="370" y1="60" x2="430" y2="60" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="430" y="24" width="105" height="72" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="482" y="62" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">UPF Signoff</text></svg>`
        }
      ]
    },
    {
      id: "pd_protocols",
      title: "5. Physical Design, DFT & Protocols",
      open: false,
      topics: [
        {
          id: "pd_flow",
          badge: "Back-End",
          title: "RTL-to-GDSII Physical Design",
          lead: "Synthesis, floorplanning, power grid, standard-cell placement, CTS, routing, and DRC/LVS sign-off.",
          studio: ["asic-flow.html", "Explore 16-Stage ASIC Flow"],
          body: `<p>Back-end physical implementation translates a synthesized gate-level netlist into foundry masks (GDSII): <strong>Floorplanning</strong> places SRAM/PLL macros and power grids; <strong>Placement</strong> legalizes standard cells minimizing wirelength and congestion; <strong>CTS</strong> builds balanced clock trees; <strong>Routing</strong> connects metal tracks and clears DRC/LVS.</p>`,
          rtlFile: "synth_pipe_hint.v",
          rtl: `// Pipeline wide fan-in muxes before Synthesis/P&R to prevent routing hotspots
always @(posedge clk or negedge rst_n) begin
  if (!rst_n) stage1_q <= 16'd0;
  else        stage1_q <= wide_sel ? a_bus : b_bus;
end`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="26" width="100" height="68" rx="6" fill="#111D2E" stroke="#22C5E5"/><text x="70" y="63" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">Floorplan</text><line x1="120" y1="60" x2="155" y2="60" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="155" y="26" width="100" height="68" rx="6" fill="#111D2E" stroke="#F5B942"/><text x="205" y="63" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">Place + CTS</text><line x1="255" y1="60" x2="290" y2="60" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/><rect x="290" y="26" width="100" height="68" rx="6" fill="#111D2E" stroke="#9B87F5"/><text x="340" y="63" fill="#9B87F5" font-size="9.5" font-weight="700" text-anchor="middle">Route + SPEF</text><line x1="390" y1="60" x2="425" y2="60" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="425" y="26" width="110" height="68" rx="6" fill="#0D261C" stroke="#00FF66"/><text x="480" y="63" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">DRC / LVS GDSII</text></svg>`
        },
        {
          id: "dft_scan",
          badge: "DFT & Silicon",
          title: "Scan Chains, ATPG, MBIST & JTAG",
          lead: "Stuck-at/transition fault models, scan compression, March algorithms, and IEEE 1149.1 boundary scan.",
          studio: ["asic-flow.html", "Inspect DFT in ASIC Flow"],
          body: `<p>Design-for-Testability makes manufactured silicon observable and controllable on ATE testers: <strong>Scan</strong> stitches muxed SDFF flops into serial shift chains controlled by <code>scan_en</code>; <strong>ATPG</strong> generates Stuck-At (SA0/SA1) and at-speed LOC transition patterns; <strong>MBIST</strong> executes March-C checks around SRAMs; <strong>JTAG</strong> provides IEEE 1149.1 TAP boundary access.</p>`,
          rtlFile: "sdff_scan_note.v",
          rtl: `// Conceptual Muxed Scan D-Flop (SDFF) Behavior
always @(posedge clk or negedge rst_n) begin
  if (!rst_n) q <= 1'b0;
  else        q <= scan_en ? si : d; // Shift vs Functional Capture
end`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="26" width="120" height="68" rx="6" fill="#111D2E" stroke="#9B87F5"/><text x="80" y="63" fill="#9B87F5" font-size="9.5" font-weight="700" text-anchor="middle">EDT Decomp</text><line x1="140" y1="60" x2="210" y2="60" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="210" y="26" width="140" height="68" rx="6" fill="#17263A" stroke="#22C5E5"/><text x="280" y="57" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">SDFF Chain (SI->Q)</text><text x="280" y="75" fill="#9AAABD" font-size="8.2" text-anchor="middle">OCC At-Speed Capture</text><line x1="350" y1="60" x2="415" y2="60" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="26" width="120" height="68" rx="6" fill="#0D261C" stroke="#00FF66"/><text x="475" y="63" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">MISR Compactor</text></svg>`
        },
        {
          id: "soc_protocols",
          badge: "SoC Protocols",
          title: "AMBA (APB / AHB / AXI), SPI, I2C, PCIe & CXL",
          lead: "On-chip AMBA handshakes, serial buses, high-speed interconnects, and DMA/CSR integration.",
          studio: ["protocols.html", "Launch AMBA Protocol Studio"],
          body: `<p>SoC fabric architectures separate low-power CSR buses from high-bandwidth memory fabrics: <strong>APB</strong> uses non-pipelined 2-cycle SETUP/ACCESS; <strong>AHB</strong> overlaps Address and Data phases cleanly; <strong>AXI4</strong> decouples 5 independent VALID/READY channels supporting burst out-of-order execution and 4KB boundary protection.</p>`,
          rtlFile: "apb_phase_fsm.v",
          rtl: `// APB Slave Response: Active strictly when PSEL && PENABLE
always @(posedge pclk or negedge presetn) begin
  if (!presetn) ctrl_reg <= 8'h00;
  else if (psel && penable && pwrite && (paddr[3:0] == 4'h0))
    ctrl_reg <= pwdata[7:0];
end`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="25" width="125" height="68" rx="6" fill="#111D2E" stroke="#22C5E5"/><text x="82" y="62" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">AXI4 Master (5-Ch)</text><line x1="145" y1="59" x2="210" y2="59" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="210" y="25" width="135" height="68" rx="6" fill="#17263A" stroke="#F5B942"/><text x="277" y="62" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">AXI2APB Bridge</text><line x1="345" y1="59" x2="415" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="25" width="120" height="68" rx="6" fill="#0D261C" stroke="#00FF66"/><text x="475" y="62" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">APB Peripherals</text></svg>`
        }
      ]
    },
    {
      id: "eda_glossary",
      title: "6. Open-Source EDA, Glossary & Disclaimer",
      open: false,
      topics: [
        {
          id: "open_eda",
          badge: "Open-Source EDA",
          title: "Yosys, OpenROAD & OpenLane",
          lead: "Open-source RTL synthesis and automated ASIC tape-out flows on open PDKs like Sky130 and GF180.",
          studio: ["synthesis.html", "Open Synthesis Studio"],
          body: `<p>Open-source silicon tooling enables full RTL-to-GDSII flows without proprietary licenses: <strong>Yosys</strong> elaborates and synthesizes Verilog into Sky130 standard cells, <strong>OpenSTA</strong> computes setup/hold timing, and <strong>OpenROAD / OpenLane</strong> orchestrate floorplanning, CTS, global/detailed routing, and Magic/KLayout DRC/LVS signoff.</p>`,
          rtlFile: "yosys_synth.ys",
          rtl: `// Reference RTL module for Yosys Sky130 Synthesis Flow
module sky130_demo (input wire clk, rst_n, d, output reg q);
  always @(posedge clk or negedge rst_n)
    q <= !rst_n ? 1'b0 : d;
endmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="26" width="115" height="68" rx="6" fill="#111D2E" stroke="#F5B942"/><text x="77" y="63" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">Yosys Synth</text><line x1="135" y1="60" x2="205" y2="60" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/><rect x="205" y="26" width="135" height="68" rx="6" fill="#17263A" stroke="#22C5E5"/><text x="272" y="63" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">OpenROAD P&amp;R</text><line x1="340" y1="60" x2="410" y2="60" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="410" y="26" width="125" height="68" rx="6" fill="#0D261C" stroke="#00FF66"/><text x="472" y="63" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">OpenSTA + GDSII</text></svg>`
        },
        {
          id: "glossary_ref",
          badge: "VLSI Glossary",
          title: "Core Terminology & Engineering Disclaimer",
          lead: "DUT & Testbench, WNS & TNS, Metastability & MTBF, SVA & Coverage, AMBA, ICG, and Client-Side Model Scope.",
          studio: ["roadmaps.html", "Track Progress in Roadmaps"],
          body: `<table class="mini-table" style="margin-bottom:0.85rem;"><thead><tr><th>Term</th><th>Engineering Definition</th></tr></thead><tbody>
<tr><td><strong>DUT &amp; Testbench</strong></td><td>Design Under Test (the RTL module being verified) paired with a simulation wrapper driving stimulus and checking outputs.</td></tr>
<tr><td><strong>WNS &amp; TNS</strong></td><td>Worst Negative Slack (worst single violating path) and Total Negative Slack (sum of all negative path slacks) in STA.</td></tr>
<tr><td><strong>Metastability &amp; MTBF</strong></td><td>Indeterminate flop output state from setup/hold violations at async crossings; Mean Time Between Failures improves exponentially per sync flop.</td></tr>
<tr><td><strong>SVA &amp; Coverage</strong></td><td>SystemVerilog Assertions check temporal protocol rules while functional coverage tracks which corner cases stimulus actually exercised.</td></tr>
<tr><td><strong>AMBA (APB/AHB/AXI)</strong></td><td>ARM on-chip bus family: APB (low-power registers), AHB (pipelined single-channel), and AXI (5-channel burst &amp; out-of-order).</td></tr>
<tr><td><strong>ICG (Clock Gating)</strong></td><td>Standard cell combining a latch and AND gate to safely disable clocks to idle flip-flops and cut dynamic power.</td></tr>
</tbody></table>
<div class="lint-item" id="disclaimer" style="border-left:3px solid #F5B942;"><div class="lint-head"><span class="sev-badge warn">EDUCATIONAL SIMULATORS VS COMMERCIAL EDA</span></div><p class="lint-msg">Veltrix client-side simulators (Logic Play, Verilog Play, Lint, CDC/RDC, Synthesis/STA estimators, Power calculator, AMBA protocol visualizers, and Debug Arena) provide deterministic educational models in the browser for microarchitecture intuition and interview mastery. They do <strong>not</strong> invoke licensed commercial EDA compilers or sign-off engines (Synopsys VCS/DC/PrimeTime, Cadence Xcelium/Genus/Tempus, or Siemens Questa/SpyGlass).</p></div>`,
          rtlFile: "glossary_tb_dut.v",
          rtl: `module dut_icg_example (input wire clk, en, d, output reg q);
  wire gclk = clk & en; // Simplified conceptual gate (use latch ICG in silicon)
  always @(posedge gclk) q <= d;
endmodule`,
          svg: `<svg viewBox="0 0 560 95" width="100%"><rect x="20" y="15" width="520" height="65" rx="8" fill="#111D2E" stroke="#F5B942"/><text x="280" y="42" fill="#F5B942" font-size="10.5" font-weight="700" text-anchor="middle">Veltrix Documentation Reference &bull; Educational Simulation Scope</text><text x="280" y="61" fill="#9AAABD" font-size="9" text-anchor="middle">Deterministic in-browser models for intuition &amp; prep &bull; Use commercial EDA for silicon signoff</text></svg>`
        }
      ]
    }
  ];

  const ALL_TOPICS = [];
  CATEGORIES.forEach((c) => {
    c.topics.forEach((t) => ALL_TOPICS.push({ ...t, catTitle: c.title, catId: c.id }));
  });

  let activeIdx = 0;

  function renderNavTree(query = "") {
    const q = query.trim().toLowerCase();
    navTreeEl.innerHTML = CATEGORIES.map((cat) => {
      const matched = cat.topics.filter((t) =>
        !q || `${cat.title} ${t.title} ${t.lead} ${t.badge}`.toLowerCase().includes(q)
      );
      if (!matched.length) return "";
      const isOpen = q ? true : cat.open;
      return `
        <details class="doc-cat-group" data-cat-id="${cat.id}" ${isOpen ? "open" : ""}>
          <summary class="doc-cat-summary">${cat.title} <span class="doc-cat-count">${matched.length}</span></summary>
          <div class="doc-cat-items">
            ${matched.map((t) => {
              const gIdx = ALL_TOPICS.findIndex((x) => x.id === t.id);
              return `<button type="button" class="lp-add-btn vp-select-btn doc-topic-btn${gIdx === activeIdx ? " active" : ""}" data-doc-idx="${gIdx}">${t.title}</button>`;
            }).join("")}
          </div>
        </details>`;
    }).join("") || `<p style="font-size:0.8rem;color:var(--muted);padding:0.4rem;">No matching topics found.</p>`;

    navTreeEl.querySelectorAll("[data-doc-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIdx = parseInt(btn.dataset.docIdx, 10) || 0;
        renderTopic();
      });
    });
  }

  function renderTopic() {
    const t = ALL_TOPICS[activeIdx] || ALL_TOPICS[0];
    if (badgeEl) badgeEl.textContent = `${t.catTitle} • ${t.badge}`;
    if (titleEl) titleEl.textContent = t.title;
    if (leadEl) leadEl.textContent = t.lead;
    if (bodyEl) bodyEl.innerHTML = t.body;
    if (svgEl) svgEl.innerHTML = t.svg;
    if (rtlFileEl) rtlFileEl.textContent = t.rtlFile;
    if (rtlPreEl) {
      rtlPreEl.innerHTML = window.VeltrixHighlightVerilog
        ? window.VeltrixHighlightVerilog(t.rtl)
        : t.rtl;
    }
    if (studioLinkEl && t.studio) {
      studioLinkEl.href = t.studio[0];
      studioLinkEl.textContent = `${t.studio[1]} →`;
    }

    if (waveEl) {
      if (t.wave && window.VeltrixWave) {
        waveEl.parentElement.classList.remove("hidden");
        window.VeltrixWave.render(waveEl, t.wave, { illustrative: true, maxSignals: 6 });
      } else {
        waveEl.parentElement.classList.add("hidden");
      }
    }

    const prevT = activeIdx > 0 ? ALL_TOPICS[activeIdx - 1] : null;
    const nextT = activeIdx < ALL_TOPICS.length - 1 ? ALL_TOPICS[activeIdx + 1] : null;
    [prevTopBtn, prevBotBtn].forEach((b) => {
      if (!b) return;
      b.disabled = !prevT;
      if (b === prevBotBtn) b.textContent = prevT ? `← Prev: ${prevT.title}` : "← Start of Guide";
    });
    [nextTopBtn, nextBotBtn].forEach((b) => {
      if (!b) return;
      b.disabled = !nextT;
      if (b === nextBotBtn) b.textContent = nextT ? `Next: ${nextT.title} →` : "End of Guide →";
    });

    navTreeEl.querySelectorAll("[data-doc-idx]").forEach((b) => {
      const idx = parseInt(b.dataset.docIdx, 10);
      const isAct = idx === activeIdx;
      b.classList.toggle("active", isAct);
      if (isAct) {
        const det = b.closest("details");
        if (det) det.open = true;
      }
    });
  }

  [prevTopBtn, prevBotBtn].forEach((b) => b && b.addEventListener("click", () => {
    if (activeIdx > 0) { activeIdx--; renderTopic(); }
  }));
  [nextTopBtn, nextBotBtn].forEach((b) => b && b.addEventListener("click", () => {
    if (activeIdx < ALL_TOPICS.length - 1) { activeIdx++; renderTopic(); }
  }));
  if (searchEl) searchEl.addEventListener("input", () => renderNavTree(searchEl.value));
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const t = ALL_TOPICS[activeIdx] || ALL_TOPICS[0];
      try {
        await navigator.clipboard.writeText(t.rtl);
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy RTL"), 1200);
      } catch (_) {}
    });
  }

  const urlTopic = new URLSearchParams(window.location.search).get("topic");
  if (urlTopic) {
    const idx = ALL_TOPICS.findIndex((t) => t.id === urlTopic);
    if (idx >= 0) activeIdx = idx;
  }
  renderNavTree("");
  renderTopic();
})();
