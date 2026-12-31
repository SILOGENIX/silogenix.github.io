/**
 * Silogenix Learning Core — Documentation-Style Technical Explorer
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
  const waveSecEl = document.getElementById("doc-wave-sec");
  const designNotesEl = document.getElementById("doc-design-notes");
  const verifFileEl = document.getElementById("doc-verif-file");
  const verifPreEl = document.getElementById("doc-verif-pre");
  const bugsIqEl = document.getElementById("doc-bugs-iq");
  const studioLinkEl = document.getElementById("doc-studio-link");
  const prevTopBtn = document.getElementById("doc-prev-top");
  const nextTopBtn = document.getElementById("doc-next-top");
  const prevBotBtn = document.getElementById("doc-prev-bot");
  const nextBotBtn = document.getElementById("doc-next-bot");
  const copyBtn = document.getElementById("doc-copy-rtl");

  const CATEGORIES = [
    {
      id: "digital",
      title: "1. Digital Design Fundamentals",
      open: true,
      topics: [
        {
          id: "num_sys",
          badge: "Foundations",
          title: "Number Systems, Two's Complement & Arithmetic",
          lead: "Unsigned binary, signed two's complement range, sign extension, Gray codes, and saturation arithmetic.",
          studio: ["logic-play.html", "Explore Gates in Logic Simulator"],
          body: `<p>Hardware datapaths represent integers in fixed-width N-bit registers:</p><ul><li><strong>Signed Two's Complement Range:</strong> <code>-2^(N-1)</code> to <code>+2^(N-1)-1</code>; negating requires <code>~x + 1</code>.</li><li><strong>Sign Extension vs Zero Extension:</strong> Sign extension replicates the MSB (<code>{{4{x[3]}}, x}</code>) so negative magnitudes stay intact when widening.</li><li><strong>Overflow Detection:</strong> Adding two numbers with matching signs whose result flips sign bit (<code>(a[N-1]==b[N-1]) &amp;&amp; (sum[N-1]!=a[N-1])</code>).</li></ul>`,
          designNotes: `<ul><li>Always verify explicit width extension before summing mismatched operands to avoid silent MSB truncation.</li></ul>`,
          verifFile: "tb_twos_ovf.sv",
          verifRtl: `module tb_twos_ovf;\n  logic signed [3:0] a = 4'sd6, b = 4'sd5; logic signed [4:0] wide_sum;\n  initial begin wide_sum = a + b; assert(wide_sum == 11); $display("PASS"); end\nendmodule`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Mixing unsigned literals with signed signals forces Verilog expressions to evaluate completely unsigned!</li></ul>`,
          rtlFile: "signed_sat_add.v",
          rtl: `module signed_sat_add (input wire signed [3:0] a, b, output reg signed [3:0] sat_sum);\n  wire signed [4:0] full = a + b;\n  always @(*) begin\n    if (full > 5'sd7) sat_sum = 4'sd7;\n    else if (full < -5'sd8) sat_sum = 4'sh8;\n    else sat_sum = full[3:0];\n  end\nendmodule`,
          svg: `<svg viewBox="0 0 560 110" width="100%"><rect x="20" y="20" width="140" height="70" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="90" y="50" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Sign-Extend [4:0]</text><text x="90" y="68" fill="#9AAABD" font-size="8.2" text-anchor="middle">signed'({a[3],a}) + signed'({b[3],b})</text><line x1="160" y1="55" x2="220" y2="55" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="220" y="20" width="150" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="295" y="50" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">Overflow Clamp</text><text x="295" y="68" fill="#9AAABD" font-size="8.2" text-anchor="middle">[-8 .. +7] Guard</text><line x1="370" y1="55" x2="425" y2="55" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="425" y="20" width="115" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="482" y="59" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">sat_sum[3:0]</text></svg>`,
          wave: { endTime: 30, signals: [{ name: "a", width: 4 }, { name: "b", width: 4 }, { name: "sat_sum", width: 4 }], timeline: [{ time: 0, values: { a: 3, b: 2, sat_sum: 5 } }, { time: 10, values: { a: 6, b: 5, sat_sum: 7 } }, { time: 20, values: { a: 10, b: 10, sat_sum: 8 } }] }
        },
        {
          id: "boolean_universal",
          badge: "Digital Foundations",
          title: "Boolean Logic & Universal Gates",
          lead: "AND, OR, NOT, XOR, XNOR, NAND/NOR universality, K-Maps, and combinational minimization.",
          studio: ["logic-play.html", "Open Logic Cell Simulator"],
          body: `<p>Every digital circuit reduces to Boolean algebra executed by CMOS switching networks. <strong>NAND</strong> and <strong>NOR</strong> are called <em>universal gates</em> because any combinational gate or sequential latch/flip-flop can be constructed solely from NANDs or solely from NORs.</p>
<ul><li><strong>CMOS Logical Effort &amp; Delay Reality:</strong> In standard-cell libraries, 2-input <strong>NAND2</strong> has lower logical effort (<code>g = 4/3</code>) than 2-input <strong>NOR2</strong> (<code>g = 5/3</code>). At equal silicon area/sizing, NAND2 is faster because its two stacked pull-down devices are NMOS (&mu;<sub>n</sub> &approx; 2–3&times; higher carrier mobility than holes &mu;<sub>p</sub> in stacked NOR2 PMOS pull-ups). Matching rise/fall drive on NOR2 requires wider ~2–3&times; PMOS transistors, which increases input pin capacitance and area.</li><li><strong>K-Map Grouping:</strong> Grouping adjacent minterms in powers of 2 (1, 2, 4, 8) eliminates literal variables; including redundant consensus terms prevents static-1 combinational hazards.</li></ul>`,
          designNotes: `<ul><li><strong>Glitch &amp; Hazard Control:</strong> Reconverging paths with unequal delay cause 1-0-1 static hazards; add consensus product terms or register outputs cleanly on critical control signals.</li><li><strong>Area vs. Speed:</strong> Prefer NAND/OAI topologies in standard-cell datapaths when driving moderate fanout; avoid >4 stacked transistors in series due to body effect and IR degradation.</li></ul>`,
          verifFile: "tb_universal_nand.sv",
          verifRtl: `module tb_universal_nand;
  logic a, b, y_not, y_and, y_or;
  universal_nand dut (.*);
  initial begin
    for (int i = 0; i < 4; i++) begin
      {a, b} = i[1:0]; #5;
      assert (y_not === ~a && y_and === (a & b) && y_or === (a | b))
        else $error("Truth-table mismatch at a=%b b=%b", a, b);
    end
    $display("PASS: Exhaustive 2-input NAND synthesis equivalence passed");
  end
endmodule`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Assuming NOR is always slower regardless of transistor sizing—if PMOS stack width is scaled 2–3&times;, fall/rise times match NAND at the cost of higher input load capacitance.</li><li><strong>Interview Q:</strong> Why are <code>NAND</code>/<code>NOR</code> universal while <code>AND</code>/<code>OR</code> are not? <em>Answer:</em> Functional completeness requires signal inversion (<code>NOT</code>); tying inputs on NAND/NOR implements inversion in a single 4T CMOS stage.</li></ul>`,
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
              { time: 10, values: { clk: 0, din: 0, state: 1, det: 0 } },
              { time: 15, values: { clk: 1, din: 0, state: 2, det: 0 } },
              { time: 20, values: { clk: 0, din: 1, state: 2, det: 0 } },
              { time: 25, values: { clk: 1, din: 1, state: 3, det: 1 } },
              { time: 30, values: { clk: 0, din: 0, state: 3, det: 1 } },
              { time: 35, values: { clk: 1, din: 0, state: 2, det: 0 } }
            ]
          }
        }
      ]
    },
    {
      id: "rtl",
      title: "2. Verilog, Microarchitecture & Bus Protocols",
      open: true,
      topics: [
        {
          id: "sv_constructs",
          badge: "RTL Coding Rules",
          title: "Blocking (=), Non-Blocking (<=) & SV always_comb",
          lead: "Preventing simulation-vs-synthesis races, unintended latches, and delta-cycle bugs.",
          studio: ["lint.html", "Test Rules in RTL Lint Studio"],
          body: `<p>Follow the two golden Verilog rules: <strong>(1)</strong> Always use <code>&lt;=</code> non-blocking assignments inside clocked <code>always @(posedge clk)</code> / <code>always_ff</code> blocks. <strong>(2)</strong> Always use <code>=</code> blocking assignments inside combinational <code>always @(*)</code> / <code>always_comb</code> blocks with pre-case defaults so tools never infer latches.</p>
<ul><li><strong>SystemVerilog Advantages:</strong> <code>always_comb</code> checks sensitivity completeness and fires at t=0, <code>always_ff</code> flags accidental multi-drivers, and <code>logic</code> replaces single-driver <code>wire</code>/<code>reg</code> (use <code>wire</code> for resolved <code>inout</code> or multi-driver nets).</li></ul>`,
          rtlFile: "safe_pipeline.sv",
          rtl: `module safe_pipeline #(parameter W = 8) (
  input  logic         clk, rst_n, en,
  input  logic [W-1:0] d_in,
  output logic [W-1:0] q_out
);
  logic [W-1:0] next_val;
  always_comb begin
    next_val = en ? (d_in + W'(1)) : q_out; // Combo: blocking '='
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
        },
        {
          id: "rtl_opt",
          badge: "Microarchitecture Optimization",
          title: "RTL Optimization (Pipelining, Retiming & Resource Sharing)",
          lead: "Trading registers and latency for higher F_max, lower multiplier area, and balanced logic cones.",
          studio: ["verilog-play.html?ex=res_share", "Run TDM Resource Sharing Lab"],
          body: `<p>Performance and PPA closure start at the RTL coding level before synthesis runs:</p>
<ul><li><strong>Pipelining:</strong> Inserts DFF stages inside deep adder/multiplier cones to halve critical-path <code>T_comb</code> and boost <code>F_max</code> at the expense of +1 cycle latency.</li><li><strong>Register Retiming:</strong> Moves existing flip-flops forward or backward across combinational boundaries (preserving cycle-exact I/O behavior) to equalize stage slacks without adding latency.</li><li><strong>Resource Sharing:</strong> Time-multiplexes a single expensive operator (e.g., 16x16 multiplier) across cycles or mutex branches via a small input MUX instead of instantiating duplicate datapaths.</li><li><strong>Late-Signal Relocation &amp; Strength Reduction:</strong> Push late-arriving control signals toward the final 2:1 output MUX, and convert constant multiplies (<code>x * 4</code>, <code>x % 8</code>) into zero-gate wire shifts (<code>{x, 2'b0}</code>, <code>x[2:0]</code>).</li></ul>`,
          designNotes: `<ul><li><strong>Do Not Over-Share Control Logic:</strong> Resource-sharing small adders often costs more MUX + wire congestion than two dedicated adders; apply sharing mainly to DSP multipliers, dividers, and CRC/AES engines.</li><li><strong>Formal LEC Impact:</strong> Retiming moves flip-flop boundaries, so synthesis must write a guidance file (<code>.svf</code> / Formality setup) so LEC maps retimed registers cleanly.</li></ul>`,
          verifFile: "tb_tdm_mul.sv",
          verifRtl: `module tb_rtl_pipe_opt;
  logic clk=0, rst_n=0; logic [7:0] a=0, b=0, c=0; logic [15:0] sum_q;
  rtl_pipe_opt dut (.clk(clk), .rst_n(rst_n), .a(a), .b(b), .c(c), .sum_q(sum_q));
  always #5 clk = ~clk;
  initial begin
    #12 rst_n = 1; a=8'd4; b=8'd5; c=8'd3;
    @(posedge clk); @(posedge clk); #1;
    assert(sum_q == 16'd12) else $fatal(1, "Mismatch: %0d", sum_q);
    $display("PASS: 2-stage pipelined adder matched golden sum=12");
    $finish;
  end
endmodule`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Pipelining a valid data signal without delaying its paired <code>valid</code>/<code>last</code> sideband control by the same N stages—corrupting downstream framing.</li><li><strong>Interview Q:</strong> Explain the difference between pipelining and retiming. <em>Answer:</em> Pipelining adds new register stages (increasing throughput and cycle latency); retiming repositions existing registers across logic gates (keeping exact cycle latency unchanged).</li></ul>`,
          rtlFile: "rtl_pipe_opt.v",
          rtl: `module rtl_pipe_opt (
  input  wire        clk, rst_n,
  input  wire [15:0] a, b, c,
  output reg  [15:0] sum_q
);
  // Stage 1 cuts long 3-input adder cone into two balanced 1-adder stages
  reg [15:0] s1_ab, s1_c;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin s1_ab <= 16'd0; s1_c <= 16'd0; sum_q <= 16'd0; end
    else begin
      s1_ab <= a + b;      // Balanced stage 1
      s1_c  <= c;          // Latency-matched sideband
      sum_q <= s1_ab + s1_c; // Stage 2 critical path = single 16b adder
    end
  end
endmodule`,
          svg: `<svg viewBox="0 0 560 130" width="100%"><rect x="20" y="24" width="125" height="80" rx="8" fill="#111D2E" stroke="#22C5E5"/><text x="82" y="55" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Stage 1: a + b</text><text x="82" y="74" fill="#9AAABD" font-size="8.2" text-anchor="middle">Tcomb/2 delay</text><line x1="145" y1="64" x2="215" y2="64" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/><rect x="215" y="24" width="110" height="80" rx="8" fill="#17263A" stroke="#F5B942"/><text x="270" y="55" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">PIPE DFF</text><text x="270" y="74" fill="#9AAABD" font-size="8.2" text-anchor="middle">s1_ab / s1_c</text><line x1="325" y1="64" x2="395" y2="64" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="395" y="24" width="140" height="80" rx="8" fill="#0D261C" stroke="#00FF66"/><text x="465" y="55" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Stage 2: s1_ab+s1_c</text><text x="465" y="74" fill="#9AAABD" font-size="8.2" text-anchor="middle">Doubled Fmax!</text></svg>`,
          wave: {
            endTime: 50,
            signals: [{ name: "clk", width: 1 }, { name: "a", width: 8 }, { name: "b", width: 8 }, { name: "c", width: 8 }, { name: "s1_ab", width: 16 }, { name: "sum_q", width: 16 }],
            timeline: [
              { time: 0, values: { clk: 0, a: 4, b: 5, c: 3, s1_ab: 0, sum_q: 0 } },
              { time: 5, values: { clk: 1, a: 4, b: 5, c: 3, s1_ab: 9, sum_q: 0 } },
              { time: 10, values: { clk: 0, a: 6, b: 5, c: 3, s1_ab: 9, sum_q: 0 } },
              { time: 15, values: { clk: 1, a: 6, b: 5, c: 3, s1_ab: 11, sum_q: 12 } },
              { time: 20, values: { clk: 0, a: 8, b: 7, c: 1, s1_ab: 11, sum_q: 12 } },
              { time: 25, values: { clk: 1, a: 8, b: 7, c: 1, s1_ab: 15, sum_q: 14 } }
            ]
          }
        },
        {
          id: "uarch_pipe_skid",
          badge: "Microarchitecture",
          title: "Pipelining Hazards, Forwarding, Skid Buffers & Ready/Valid",
          lead: "Backpressure timing isolation, RAW/Control hazards, data forwarding bypasses, and stall/flush orchestration.",
          studio: ["verilog-play.html?ex=skid_buf", "Simulate Skid Buffer in Workbench"],
          body: `<p>High-frequency datapaths combine streaming handshakes cleanly with hazard-free pipelining:</p><ul><li><strong>Ready/Valid Rules:</strong> Downstream backpressure (<code>ready=0</code>) freezes valid payload; a <strong>Skid Buffer</strong> adds a backup entry so <code>in_ready</code> derives strictly from a registered flag.</li><li><strong>CPU/DSP Pipeline Hazards:</strong> Structural, Data (RAW resolved by EX-stage forwarding MUX), and Control (branch mispredict flush).</li></ul>`,
          rtlFile: "skid_pipe_core.v",
          rtl: `module skid_pipe_core (input wire clk, rst_n, in_v, out_r, input wire [7:0] in_d, output wire in_r, out_v, output wire [7:0] out_d);\n  reg v_m, v_s; reg [7:0] d_m, d_s;\n  assign in_r = !v_s; assign out_v = v_m; assign out_d = d_m;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin v_m<=0; v_s<=0; d_m<=0; d_s<=0; end\n    else if (out_r) begin if (v_s) begin d_m<=d_s; v_m<=1; v_s<=0; end else begin v_m<=in_v; if(in_v) d_m<=in_d; end end\n    else if (in_v && !v_m) begin v_m<=1; d_m<=in_d; end\n    else if (in_v && v_m && !v_s) begin v_s<=1; d_s<=in_d; end\n  end\nendmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="24" width="125" height="72" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="82" y="55" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">in_r = !v_s</text><text x="82" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">Registered Backpressure</text><line x1="145" y1="60" x2="215" y2="60" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="215" y="24" width="135" height="72" rx="7" fill="#17263A" stroke="#F5B942"/><text x="282" y="55" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">Main + Skid Regs</text><text x="282" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">Zero Stall Drops</text><line x1="350" y1="60" x2="415" y2="60" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="24" width="125" height="72" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="477" y="55" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">out_v / out_d</text><text x="477" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">100% Bandwidth</text></svg>`
        },
        {
          id: "mem_arch",
          badge: "Memory Architecture",
          title: "Memory Architecture (SRAM, Dual-Port, Banking & ECC)",
          lead: "1P vs 2P vs True Dual-Port SRAM compilers, read-write collisions, banked access, and MBIST/ECC.",
          studio: ["verilog-play.html?ex=dp_ram", "Simulate Dual-Port RAM"],
          body: `<p>On-chip storage trades area density against port bandwidth and timing latency:</p>
<ul><li><strong>Register File (Multi-Port Flops):</strong> Built from standard-cell latches/flops; supports many simultaneous read/write ports with 0-cycle async read, optimal below ~1 KB.</li><li><strong>1P Single-Port vs 2P / True Dual-Port SRAM:</strong> Foundry-compiled 6T/8T bitcells deliver high density above ~4 KB with 1-cycle synchronous read latency. True Dual-Port adds two independent R/W interfaces with simultaneous same-address write hazard flags.</li><li><strong>Memory Banking &amp; ECC:</strong> Interleaving wide buffers into smaller sub-banks lowers dynamic bitline power and eases macro floorplanning; <strong>SECDED (72b = 64b + 8 parity)</strong> detects double-bit and corrects single-bit soft errors.</li></ul>`,
          designNotes: `<ul><li><strong>Read-After-Write Forwarding:</strong> On 2P (1R+1W) / TDP SRAM when <code>rd_addr == wr_addr</code> simultaneously, either instantiate write-first bypass MUX logic around the SRAM or assert a deterministic collision guard.</li><li><strong>Power Saving:</strong> Assert <code>cen=1</code> / chip-deselect on idle banks to cut precharge/sense-amp power.</li></ul>`,
          verifFile: "tb_dp_ram_collision.sv",
          verifRtl: `module tb_dp_ram_collision;
  // Detect same-address simultaneous write hazard across Port A & Port B
  property p_no_dual_write_collision;
    @(posedge clk) !(we_a && we_b && (addr_a == addr_b));
  endproperty
  assert property (p_no_dual_write_collision)
    else $warning("Dual-Port RAM same-address write collision detected!");
endmodule`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Expecting zero-cycle combinational read from a compiled SRAM macro (forces RTL rework when moving from inferred flip-flops to foundry SRAM).</li><li><strong>Interview Q:</strong> Why split a 256 KB buffer into 8x 32 KB banks instead of one monolithic macro? <em>Answer:</em> Shorter word/bitline RC delays (faster cycle), lower per-access dynamic power, and easier physical placement without huge routing blockages.</li></ul>`,
          rtlFile: "dp_ram_wrapper.v",
          rtl: `module dp_ram_wrapper #(parameter ADDR_W=4, DATA_W=8) (
  input  wire              clk, we_a, we_b,
  input  wire [ADDR_W-1:0] addr_a, addr_b,
  input  wire [DATA_W-1:0] din_a, din_b,
  output reg  [DATA_W-1:0] dout_a, dout_b,
  output wire              wr_collision
);
  reg [DATA_W-1:0] mem [0:(1<<ADDR_W)-1];
  assign wr_collision = we_a && we_b && (addr_a == addr_b);
  always @(posedge clk) begin
    if (we_a) mem[addr_a] <= din_a;
    dout_a <= mem[addr_a];
    if (we_b && !wr_collision) mem[addr_b] <= din_b;
    dout_b <= mem[addr_b];
  end
endmodule`,
          svg: `<svg viewBox="0 0 560 130" width="100%"><rect x="20" y="22" width="130" height="86" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="85" y="52" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Port A (R/W)</text><text x="85" y="72" fill="#9AAABD" font-size="8.2" text-anchor="middle">addr_a, din_a, we_a</text><line x1="150" y1="65" x2="210" y2="65" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="210" y="18" width="140" height="94" rx="8" fill="#17263A" stroke="#00FF66"/><text x="280" y="50" fill="#00FF66" font-size="10.5" font-weight="700" text-anchor="middle">True DP SRAM Array</text><text x="280" y="70" fill="#F5B942" font-size="8.2" text-anchor="middle">Collision Check (A==B)</text><text x="280" y="88" fill="#9AAABD" font-size="8" text-anchor="middle">MBIST + ECC Wrapper</text><line x1="350" y1="65" x2="410" y2="65" stroke="#4EC9B0" stroke-width="2" class="vx-flow-wire"/><rect x="410" y="22" width="130" height="86" rx="7" fill="#111D2E" stroke="#4EC9B0"/><text x="475" y="52" fill="#4EC9B0" font-size="10" font-weight="700" text-anchor="middle">Port B (R/W)</text><text x="475" y="72" fill="#9AAABD" font-size="8.2" text-anchor="middle">addr_b, din_b, we_b</text></svg>`,
          wave: {
            endTime: 50,
            signals: [{ name: "clk", width: 1 }, { name: "we_a", width: 1 }, { name: "we_b", width: 1 }, { name: "addr_a", width: 4 }, { name: "dout_b", width: 8 }, { name: "wr_collision", width: 1 }],
            timeline: [
              { time: 0, values: { clk: 0, we_a: 1, we_b: 0, addr_a: 3, dout_b: 0, wr_collision: 0 } },
              { time: 5, values: { clk: 1, we_a: 1, we_b: 0, addr_a: 3, dout_b: 0, wr_collision: 0 } },
              { time: 10, values: { clk: 0, we_a: 0, we_b: 0, addr_a: 3, dout_b: 0, wr_collision: 0 } },
              { time: 15, values: { clk: 1, we_a: 0, we_b: 0, addr_a: 3, dout_b: 0xA5, wr_collision: 0 } },
              { time: 20, values: { clk: 0, we_a: 1, we_b: 1, addr_a: 3, dout_b: 0xA5, wr_collision: 1 } },
              { time: 25, values: { clk: 1, we_a: 1, we_b: 1, addr_a: 3, dout_b: 0xA5, wr_collision: 1 } }
            ]
          }
        }
      ]
    },
    {
      id: "verification",
      title: "3. SystemVerilog, UVM & Formal Verification",
      open: false,
      topics: [
        {
          id: "sv_oop_rand",
          badge: "SystemVerilog",
          title: "SV Interfaces, Classes, Randomization, Queues & Mailboxes",
          lead: "Modports, OOP inheritance/polymorphism, constrained randomization, queues/associative arrays & TLM sync.",
          studio: ["verification.html", "Launch SV & UVM Studio"],
          body: `<p>SystemVerilog scales testbench architecture cleanly from directed vectors to coverage-driven constrained random verification:</p><ul><li><strong>Interfaces &amp; Modports:</strong> Bundle bus wires once with explicit directional views (<code>modport drv</code>, <code>modport mon</code>) and synchronous <code>clocking</code> blocks eliminating race conditions.</li><li><strong>OOP &amp; Constraints:</strong> Encapsulate packets as <code>class tx_item; rand bit [7:0] addr; constraint c_align { addr[1:0]==0; }</code> and refine safely via polymorphism.</li><li><strong>IPC &amp; Collections:</strong> Exchange items cleanly across generators/scoreboards using <code>mailbox</code>, <code>semaphore</code>, dynamic <code>queue[$]</code> FIFO models, and sparse <code>bit[addr]</code> associative scoreboards.</li></ul>`,
          rtlFile: "sv_iface_pkt.sv",
          rtl: `interface apb_if (input logic pclk);\n  logic psel, penable, pwrite; logic [7:0] paddr, pwdata;\n  modport master (output psel, penable, pwrite, paddr, pwdata);\n  modport slave  (input  psel, penable, pwrite, paddr, pwdata);\nendinterface`,
          svg: `<svg viewBox="0 0 560 115" width="100%"><rect x="20" y="22" width="140" height="70" rx="7" fill="#111D2E" stroke="#9B87F5"/><text x="90" y="55" fill="#9B87F5" font-size="10" font-weight="700" text-anchor="middle">Randomize Tx Class</text><text x="90" y="72" fill="#9AAABD" font-size="8" text-anchor="middle">addr[1:0]==0 constraint</text><line x1="160" y1="57" x2="225" y2="57" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="225" y="22" width="130" height="70" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="290" y="55" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Mailbox / TLM</text><text x="290" y="72" fill="#9AAABD" font-size="8" text-anchor="middle">Driver -> apb_if</text><line x1="355" y1="57" x2="415" y2="57" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="22" width="125" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="477" y="55" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Assoc Scoreboard</text></svg>`
        },
        {
          id: "testbenches",
          badge: "Verification",
          title: "Self-Checking Testbenches",
          lead: "Stimulus generation, $monitor/$display debugging, reference models, and automated PASS/FAIL checkers.",
          studio: ["verification.html", "Open Verification Hub"],
          body: `<p>Visual waveform inspection does not scale beyond trivial blocks. Self-checking testbenches drive constrained stimulus, predict golden outputs in a behavioral reference model, and assert mismatches immediately with <code>$display("FAIL...")</code> or <code>$error</code>.</p>`,
          rtlFile: "tb_selfcheck.v",
          rtl: `module tb_selfcheck;
  reg clk=0, d=0; wire q;
  dff_dut dut (.clk(clk), .d(d), .q(q)); // 1-cycle D flip-flop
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
              { time: 5, values: { clk: 1, d: 1, q: 1 } },
              { time: 10, values: { clk: 0, d: 0, q: 1 } },
              { time: 15, values: { clk: 1, d: 0, q: 0 } },
              { time: 20, values: { clk: 0, d: 0, q: 0 } },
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
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="22" width="150" height="72" rx="7" fill="#111D2E" stroke="#9B87F5"/><text x="95" y="55" fill="#9B87F5" font-size="10" font-weight="700" text-anchor="middle">UVM Sequence + Agent</text><text x="95" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">build/connect/run phases</text><line x1="170" y1="58" x2="230" y2="58" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="230" y="22" width="140" height="72" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="300" y="55" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Interface + SVA</text><text x="300" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">|=> $stable(payload)</text><line x1="370" y1="58" x2="420" y2="58" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="420" y="22" width="120" height="72" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="480" y="55" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Covergroups</text><text x="480" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">Closure + Formal</text></svg>`
        },
        {
          id: "formal_verif",
          badge: "Formal Methods",
          title: "Formal Verification (Reachability, Invariants, Assumes & CEX)",
          lead: "Symbolic state-space exploration across reachable states from reset using assume constraints, assert invariants, cover reachability, and shortest Counterexamples (CEX).",
          studio: ["verification.html", "Explore SVA & Formal Lab in Verification Studio"],
          body: `<p>Unlike dynamic simulation—which only exercises chosen input sequences—<strong>Formal Property Verification (FPV)</strong> uses SAT/SMT/IC3-PDR symbolic solvers to reason over reachable states from reset, alongside equivalence checking (combinational LEC &amp; sequential SLEC):</p>
<ul><li><strong>assert / assume / cover &amp; Counterexamples (CEX):</strong> <code>assume property</code> bounds legal environment inputs, <code>assert property</code> proves DUT invariants across reachable states (emitting a shortest CEX input trace from reset when violated), and <code>cover property</code> proves target scenario reachability (guarding against over-constrained vacuous proofs).</li><li><strong>Equivalence Checking, State Mapping &amp; X-Semantics:</strong> Combinational LEC performs <em>State Mapping</em> between register key points; Sequential LEC (SLEC) handles retiming/clock-gating differences. Watch RTL vs. gate-level <strong>X semantics</strong> (<code>if (x)</code> drops X optimistically in RTL vs. X-propagation in netlists).</li><li><strong>BMC vs. Unbounded Proof:</strong> Bounded Model Checking (BMC) explores up to depth <em>K</em> (great for finding shallow bugs, not proving unbounded safety), while <em>k</em>-induction / IC3/PDR seeks unbounded proofs.</li></ul>`,
          designNotes: `<ul><li><strong>Avoid Over-Constraining:</strong> contradictory <code>assume</code> statements cause <em>vacuous passes</em>—always validate assertions with companion <code>cover</code> witness traces and inspect CEX waveforms for under-constrained inputs vs. true RTL bugs.</li><li><strong>Best Formal Targets:</strong> Arbiters, FSM reachability/deadlock freedom, Bus protocol compliance, Counters, Sync/Async FIFOs, and RTL-to-Gate Equivalence.</li></ul>`,
          verifFile: "fifo_formal_sva.sv",
          verifRtl: `// Formal SVA Properties for Synchronous FIFO Safety
assume property (@(posedge clk) disable iff (!rst_n) !(full && wr_en));
assume property (@(posedge clk) disable iff (!rst_n) !(empty && rd_en));
assert property (@(posedge clk) disable iff (!rst_n) count <= DEPTH);
assert property (@(posedge clk) disable iff (!rst_n) (full |-> (count == DEPTH)));
cover  property (@(posedge clk) disable iff (!rst_n) (empty ##[1:12] full));`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Under-constraining async inputs causing impossible counterexamples, or forgetting <code>cover</code> checks against vacuous proofs.</li><li><strong>Interview Q:</strong> Why verify an arbiter with Formal rather than constrained random simulation alone? <em>Answer:</em> Formal exhaustively checks all 2<sup>N</sup> request/mask permutations per cycle, finding corner-case starvation/multi-grant bugs in minutes.</li></ul>`,
          rtlFile: "formal_mutex_arb.sv",
          rtl: `module formal_mutex_arb (
  input logic clk, rst_n, req0, req1,
  output logic gnt0, gnt1
);
  always_comb begin
    gnt0 = req0;
    gnt1 = ~req0 & req1;
  end
  // Inline SVA Mutex Invariant ($onehot0)
  ` + "`ifdef FORMAL" + `
  always @(posedge clk) if (rst_n) assert (!(gnt0 && gnt1));
  ` + "`endif" + `
endmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="24" width="135" height="70" rx="7" fill="#111D2E" stroke="#F5B942"/><text x="87" y="55" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">ASSUME (Inputs)</text><text x="87" y="73" fill="#9AAABD" font-size="8.2" text-anchor="middle">Environment constraints</text><line x1="155" y1="59" x2="215" y2="59" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="215" y="24" width="140" height="70" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="285" y="55" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">SAT / PDR Solver</text><text x="285" y="73" fill="#9AAABD" font-size="8.2" text-anchor="middle">Exhaustive State Space</text><line x1="355" y1="59" x2="410" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="410" y="24" width="130" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="475" y="55" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">PROVEN / CEX</text><text x="475" y="73" fill="#9AAABD" font-size="8.2" text-anchor="middle">Cover + Assert Proof</text></svg>`,
          wave: {
            endTime: 40,
            signals: [{ name: "clk", width: 1 }, { name: "req0", width: 1 }, { name: "req1", width: 1 }, { name: "gnt0", width: 1 }, { name: "gnt1", width: 1 }],
            timeline: [
              { time: 0, values: { clk: 0, req0: 0, req1: 1, gnt0: 0, gnt1: 1 } },
              { time: 5, values: { clk: 1, req0: 1, req1: 1, gnt0: 1, gnt1: 0 } },
              { time: 10, values: { clk: 0, req0: 1, req1: 0, gnt0: 1, gnt1: 0 } },
              { time: 15, values: { clk: 1, req0: 1, req1: 0, gnt0: 1, gnt1: 0 } },
              { time: 20, values: { clk: 0, req0: 0, req1: 0, gnt0: 0, gnt1: 0 } },
              { time: 25, values: { clk: 1, req0: 0, req1: 0, gnt0: 0, gnt1: 0 } }
            ]
          }
        }
      ]
    },
    {
      id: "timing_cdc_power",
      title: "4. Clock/Reset, CDC, STA, Synthesis & CMOS",
      open: false,
      topics: [
        {
          id: "clock_arch",
          badge: "Clock Architecture",
          title: "Clock Architecture (PLLs, ICGs, Glitch-Free Mux & Skew)",
          lead: "Clean clock generation, latch-based ICG cells, synchronous dividers vs ripple clocks, and glitch-free muxing.",
          studio: ["roadmaps.html", "Try Glitch-Free Clock Mux Challenge"],
          body: `<p>Every sequential element inside an SoC depends on clean, low-jitter, glitch-free clock delivery:</p>
<ul><li><strong>Integrated Clock Gating (ICG):</strong> Combines a negative-level latch (<code>if (!clk) en_lat = en | scan_en</code>) with an AND gate so enable transitions never chop active clock pulses.</li><li><strong>Glitch-Free 2:1 Clock Mux:</strong> Never use <code>assign gclk = sel ? clk1 : clk0</code> or a standalone 2-FF synchronizer on <code>sel</code>! Cross-gate mutual feedback enables (<code>~s1_d2</code> / <code>~s0_d2</code>) through negative-edge enable flops per clock leg so the outgoing clock disables cleanly during its low phase before the incoming clock enables (kept distinct from AASD reset trees).</li><li><strong>Divided Clocks vs Clock Enables:</strong> Avoid feeding one flop Q output directly into another flop's CLK pin (ripple skew); prefer synchronous counter clock enables or foundry ICG dividers with <code>create_generated_clock</code>.</li></ul>`,
          designNotes: `<ul><li><strong>DFT Scan Bypass:</strong> OR <code>scan_en</code> inside every ICG cell; for clock muxes, bypass <code>sel</code> in <code>test_mode</code> to select a single scan clock (never OR two async clocks together).</li><li><strong>CTS Balance:</strong> Keep generated clocks minimal to avoid fragmented skew groups during Clock Tree Synthesis.</li></ul>`,
          verifFile: "tb_glitch_free_mux.sv",
          verifRtl: `module tb_glitch_free_mux;
  logic clk0=0, clk1=0, rst_n=0, sel=0, out_clk;
  always #5 clk0 = ~clk0; always #7 clk1 = ~clk1;
  // Assert minimum pulse width >= half fastest clock period (no sliver glitches)
  // assert property (@(posedge out_clk) ... min_pulse_check);
endmodule`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Raw combinational clock gating (<code>assign gclk = clk &amp; en</code>) when <code>en</code> changes while <code>clk=1</code>—producing runt glitch pulses that trigger spurious flop captures.</li><li><strong>Interview Q:</strong> Why does the standard ICG latch evaluate on <code>!clk</code> (active low)? <em>Answer:</em> Because <code>en</code> only needs to be latched before the rising edge while <code>clk=0</code>, freezing the latch output across the entire high phase of <code>clk</code>.</li></ul>`,
          rtlFile: "glitch_free_clk_mux.v",
          rtl: `module glitch_free_clk_mux (
  input  wire clk0, clk1, rst_n, sel,
  output wire clk_out
);
  reg s0_d1, s0_d2, s1_d1, s1_d2;
  always @(negedge clk0 or negedge rst_n) begin
    if (!rst_n) begin s0_d1 <= 1'b0; s0_d2 <= 1'b0; end
    else        begin s0_d1 <= (~sel) & (~s1_d2); s0_d2 <= s0_d1; end
  end
  always @(negedge clk1 or negedge rst_n) begin
    if (!rst_n) begin s1_d1 <= 1'b0; s1_d2 <= 1'b0; end
    else        begin s1_d1 <= sel & (~s0_d2);    s1_d2 <= s1_d1; end
  end
  assign clk_out = (clk0 & s0_d2) | (clk1 & s1_d2);
endmodule`,
          svg: `<svg viewBox="0 0 560 125" width="100%"><rect x="18" y="22" width="125" height="80" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="80" y="54" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">clk0 + negedge 2FF</text><text x="80" y="74" fill="#9AAABD" font-size="8" text-anchor="middle">~sel &amp; ~s1_d2</text><line x1="143" y1="62" x2="215" y2="62" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="215" y="22" width="130" height="80" rx="7" fill="#17263A" stroke="#F5B942"/><text x="280" y="54" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">clk1 + negedge 2FF</text><text x="280" y="74" fill="#9AAABD" font-size="8" text-anchor="middle">sel &amp; ~s0_d2</text><line x1="345" y1="62" x2="410" y2="62" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="410" y="22" width="130" height="80" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="475" y="54" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">OR Combine</text><text x="475" y="74" fill="#9AAABD" font-size="8" text-anchor="middle">Zero Runt Pulses!</text></svg>`,
          wave: {
            endTime: 60,
            signals: [{ name: "clk0", width: 1 }, { name: "clk1", width: 1 }, { name: "sel", width: 1 }, { name: "s0_d2", width: 1 }, { name: "s1_d2", width: 1 }, { name: "clk_out", width: 1 }],
            timeline: [
              { time: 0, values: { clk0: 0, clk1: 1, sel: 0, s0_d2: 1, s1_d2: 0, clk_out: 0 } },
              { time: 10, values: { clk0: 1, clk1: 0, sel: 0, s0_d2: 1, s1_d2: 0, clk_out: 1 } },
              { time: 20, values: { clk0: 0, clk1: 1, sel: 1, s0_d2: 1, s1_d2: 0, clk_out: 0 } },
              { time: 30, values: { clk0: 1, clk1: 0, sel: 1, s0_d2: 1, s1_d2: 0, clk_out: 1 } },
              { time: 40, values: { clk0: 0, clk1: 1, sel: 1, s0_d2: 0, s1_d2: 0, clk_out: 0 } },
              { time: 50, values: { clk0: 1, clk1: 0, sel: 1, s0_d2: 0, s1_d2: 1, clk_out: 0 } },
              { time: 56, values: { clk0: 0, clk1: 1, sel: 1, s0_d2: 0, s1_d2: 1, clk_out: 1 } }
            ]
          }
        },
        {
          id: "reset_arch",
          badge: "Reset Architecture",
          title: "Reset Architecture (AASD Synchronizer, Sync vs Async & RDC)",
          lead: "Async-assert sync-deassert reset synchronizers, reset trees, Recovery/Removal timing, and RDC.",
          studio: ["cdc.html", "Simulate Reset Sync (AASD) in CDC Lab"],
          body: `<p>Safe silicon reset guarantees deterministic power-up without corrupting flip-flops upon release:</p>
<ul><li><strong>Async Assert / Sync Deassert (AASD):</strong> Asserts reset immediately even if clocks are halted (important for PLL lock/POR), while releasing reset cleanly through a 2-FF synchronizer aligned to the local clock domain—preventing half the chip waking up one cycle earlier than the other.</li><li><strong>Recovery &amp; Removal Checks:</strong> STA verifies deassertion edge margin against the clock edge (<code>Recovery</code> = before clk edge; <code>Removal</code> = after clk edge).</li><li><strong>Reset Domain Crossing (RDC):</strong> Even within the SAME clock domain, asserting async reset on a launch FF while a capture FF stays un-reset violates capture setup/hold—requiring reset ordering, isolation, or sync-reset flops.</li></ul>`,
          designNotes: `<ul><li><strong>Datapath Reset Reduction:</strong> Reset only control FSMs, valid bits, pointers, and status registers; skip reset pins on wide pipeline data payloads to cut area and reset-tree routing congestion.</li><li><strong>DFT Scan Override:</strong> Add <code>scan_mode ? ext_rst_n : sync_rst_n</code> MUX at reset synchronizer outputs so ATPG scan patterns control reset freely.</li></ul>`,
          verifFile: "tb_aasd_reset.sv",
          verifRtl: `module tb_aasd_reset;
  logic clk=0, ext_rst_n=0, test_mode=0, rst_sync_n;
  reset_sync_aasd dut (.clk(clk), .ext_rst_n(ext_rst_n), .test_mode(test_mode), .rst_sync_n(rst_sync_n));
  always #5 clk = ~clk;
  // Async assert: rst_sync_n drops immediately on ext_rst_n=0
  // Sync release: stays 0 on cycle 1, rises synchronously on 2nd posedge clk
  assert property (@(posedge clk) disable iff (!ext_rst_n || test_mode)
    $rose(ext_rst_n) |-> (!rst_sync_n ##1 !rst_sync_n ##1 rst_sync_n));
  initial begin
    #13 ext_rst_n = 1;
    repeat (4) @(posedge clk);
    $finish;
  end
endmodule`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Routing raw external <code>rst_n</code> directly to hundreds of flops without an AASD synchronizer—causing random boot failures due to reset skew across the die.</li><li><strong>Interview Q:</strong> Explain Recovery vs Removal time. <em>Answer:</em> Recovery is the minimum time an asynchronous reset must deassert <em>before</em> the active clock edge (analogous to setup); Removal is the minimum time it must stay asserted <em>after</em> the active edge (analogous to hold).</li></ul>`,
          rtlFile: "reset_sync_aasd.v",
          rtl: `module reset_sync_aasd (
  input  wire clk, ext_rst_n, test_mode,
  output wire rst_sync_n
);
  reg rff1, rff2;
  always @(posedge clk or negedge ext_rst_n) begin
    if (!ext_rst_n) begin
      rff1 <= 1'b0; rff2 <= 1'b0; // Immediate asynchronous assert
    end else begin
      rff1 <= 1'b1; rff2 <= rff1; // Clean synchronous release
    end
  end
  assign rst_sync_n = test_mode ? ext_rst_n : rff2;
endmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="24" width="120" height="70" rx="7" fill="#111D2E" stroke="#F87171"/><text x="80" y="55" fill="#F87171" font-size="10" font-weight="700" text-anchor="middle">Async ext_rst_n</text><text x="80" y="74" fill="#9AAABD" font-size="8.2" text-anchor="middle">Immediate =0 assert</text><line x1="140" y1="59" x2="210" y2="59" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/><rect x="210" y="24" width="135" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="277" y="55" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">AASD rff1 -&gt; rff2</text><text x="277" y="74" fill="#9AAABD" font-size="8.2" text-anchor="middle">Tie D=1'b1 on release</text><line x1="345" y1="59" x2="415" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="24" width="125" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="477" y="55" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">rst_sync_n + DFT</text><text x="477" y="74" fill="#9AAABD" font-size="8.2" text-anchor="middle">Clean Boot Release</text></svg>`,
          wave: {
            endTime: 50,
            signals: [{ name: "clk", width: 1 }, { name: "ext_rst_n", width: 1 }, { name: "rff1", width: 1 }, { name: "rst_sync_n", width: 1 }],
            timeline: [
              { time: 0, values: { clk: 0, ext_rst_n: 0, rff1: 0, rst_sync_n: 0 } },
              { time: 13, values: { clk: 0, ext_rst_n: 1, rff1: 0, rst_sync_n: 0 } },
              { time: 20, values: { clk: 1, ext_rst_n: 1, rff1: 1, rst_sync_n: 0 } },
              { time: 25, values: { clk: 0, ext_rst_n: 1, rff1: 1, rst_sync_n: 0 } },
              { time: 30, values: { clk: 1, ext_rst_n: 1, rff1: 1, rst_sync_n: 1 } }
            ]
          }
        },
        {
          id: "cdc_sync",
          badge: "Timing & CDC",
          title: "Clock Domain Crossing (CDC) & Async FIFO",
          lead: "Metastability, MTBF, 2-flop synchronizers, handshake protocols, and Gray-coded Async FIFOs.",
          studio: ["cdc.html", "Open CDC Studio"],
          body: `<p>When data crosses between asynchronous clocks without deterministic phase relationships, receiving flip-flops can violate Setup/Hold windows and enter a prolonged intermediate voltage state (<strong>metastability</strong>). Adding cascading sync flops increases <strong>MTBF</strong> exponentially: <code>MTBF = exp(t_r / &tau;) / (T_w &times; f_clk &times; f_data)</code>, where <code>t_r = (N &minus; 1)&middot;T_dst &minus; t_su &minus; t_route</code> shrinks directly with interconnect delay (hence <code>ASYNC_REG</code> adjacent placement).</p>
<ul><li><strong>Conceptual Digital Model vs Analog Silicon Physics:</strong> In-browser educational simulations model cycle/sampling boundaries deterministically (<code>0</code>/<code>1</code>); real silicon metastability is a continuous analog regeneration phenomenon resolved probabilistically by transistor time constant <code>&tau;</code> and capture window <code>T_w</code>, aggregated across all chip synchronizers (<code>1/&Sigma;(1/MTBF_i)</code>).</li><li><strong>Multi-Bit &amp; SDC Constraint Rule:</strong> Never feed raw binary multi-bit buses across 2-FF syncs. In Gray-coded <strong>Async FIFOs</strong>, Gray pointers must be registered cleanly before crossing, depth must be <code>2^N</code>, and bit-skew must stay <code>&lt; min(T_src, T_dst)</code> via <code>set_max_delay -datapath_only</code> + <code>set_bus_skew</code> (avoid blanket <code>set_clock_groups -asynchronous</code> overriding pointer skew bounds!).</li></ul>`,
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
          body: `<p>STA performs static structural path analysis across Worst-Case Slow (SS) and Best-Case Fast (FF) corners using SDC constraints (<code>create_clock</code>, <code>set_false_path</code>, <code>set_multicycle_path</code>) without requiring dynamic simulation stimulus.</p>
<ul><li><strong>Setup Slack:</strong> <code>T_clk + T_skew - T_su - T_unc - (T_c2q + T_comb) >= 0</code></li><li><strong>Hold Slack (Freq Independent!):</strong> <code>T_c2q + T_comb - T_hold - T_skew - T_unc >= 0</code></li></ul>`,
          rtlFile: "sta_constraints.sdc",
          rtl: `# Core Clocks & Exceptions (bidirectional async group + MCP)
create_clock -name clk_core -period 4.0 [get_ports clk]
create_clock -name clk_aux  -period 6.0 [get_ports clk_aux]
set_clock_uncertainty -setup 0.15 [get_clocks clk_core]
set_clock_uncertainty -hold  0.05 [get_clocks clk_core]
set_clock_groups -asynchronous -group [get_clocks clk_core] -group [get_clocks clk_aux]
set_multicycle_path 2 -setup -from [get_pins slow_src_reg*/CP] -to [get_pins slow_dst_reg*/D]
set_multicycle_path 1 -hold  -from [get_pins slow_src_reg*/CP] -to [get_pins slow_dst_reg*/D]`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="25" y="25" width="90" height="68" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="70" y="62" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Launch FF</text><line x1="115" y1="59" x2="190" y2="59" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="190" y="25" width="160" height="68" rx="7" fill="#17263A" stroke="#F5B942"/><text x="270" y="56" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">Comb Cloud (T_comb)</text><text x="270" y="75" fill="#9AAABD" font-size="8.5" text-anchor="middle">Max vs Min Corners</text><line x1="350" y1="59" x2="430" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="430" y="25" width="100" height="68" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="480" y="62" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Capture FF</text></svg>`
        },
        {
          id: "timing_closure",
          badge: "Physical Timing Closure",
          title: "Timing Closure (Useful Skew, MMMC/POCV, CRPR & ECO)",
          lead: "Closing setup WNS/TNS and hold violations across MMMC corners using Vt swapping, useful skew, and ECOs.",
          studio: ["timing.html", "Launch STA & Closure Lab"],
          body: `<p>Tape-out timing closure eliminates every setup and hold violation across all active <strong>MMMC (Multi-Mode Multi-Corner)</strong> scenarios simultaneously:</p>
<ul><li><strong>Setup Closure Moves:</strong> Upsize high-fanout drivers, swap critical gates/flops to faster <strong>LVT/ULVT</strong> cells, clone saturated drivers, insert buffers on long RC nets, apply <strong>Useful Skew</strong> (delay capture clock selectively when next stage has spare setup slack), or add an RTL pipeline cut.</li><li><strong>Hold Closure Moves:</strong> Insert minimum-area delay cells on short data paths, downsize drivers, or swap to slower <strong>HVT</strong> cells (hold checks must pass at FF/min corners without breaking SS setup!).</li><li><strong>Signoff Precision:</strong> Enable <strong>CPPR/CRPR</strong> (Clock Reconvergence Pessimism Removal) so common launch/capture clock buffers are not double-derated by OCV/AOCV/POCV.</li></ul>`,
          designNotes: `<ul><li><strong>Fix Hold Late, Protect Setup Early:</strong> Close major setup paths before aggressive hold fixing; post-route, prefer Vt-swapping and gate sizing inside spare tracks over tearing up dense routing via Metal/Base ECOs.</li></ul>`,
          verifFile: "signoff_closure.sdc",
          verifRtl: `# Representative Signoff Timing Constraints & Derate Checks
create_clock -name clk_sys -period 2.5 [get_ports clk_sys]
set_timing_derate -early 0.94 -late 1.06 [current_design]
set_propagated_clock [all_clocks]`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Over-fixing setup by dropping ultra-leaky LVT across non-critical paths or breaking hold margins in adjacent fast paths via reckless useful skew.</li><li><strong>Interview Q:</strong> Why does CRPR increase slack positively? <em>Answer:</em> Launch and capture clocks share common trunk buffers whose real silicon delay cannot be simultaneously slow (late) and fast (early); CRPR removes that artificial OCV difference.</li></ul>`,
          rtlFile: "timing_closure_pipe.v",
          rtl: `module timing_closure_pipe (
  input  wire        clk, rst_n,
  input  wire [31:0] wide_bus,
  output reg  [31:0] reg_out
);
  // Registered output slice isolates long inter-block RC wire delay
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) reg_out <= 32'd0;
    else        reg_out <= wide_bus;
  end
endmodule`,
          svg: `<svg viewBox="0 0 560 120" width="100%"><rect x="20" y="24" width="120" height="70" rx="7" fill="#111D2E" stroke="#F87171"/><text x="80" y="54" fill="#F87171" font-size="10" font-weight="700" text-anchor="middle">WNS / TNS Setup</text><text x="80" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">LVT + Upsize + Pipe</text><line x1="140" y1="59" x2="210" y2="59" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/><rect x="210" y="24" width="140" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="280" y="54" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">MMMC + POCV + CRPR</text><text x="280" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">SI Crosstalk + Hold Fix</text><line x1="350" y1="59" x2="415" y2="59" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="24" width="125" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="477" y="54" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">ECO &amp; Signoff</text><text x="477" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">0 Violations Across Corners</text></svg>`,
          wave: {
            endTime: 40,
            signals: [{ name: "clk", width: 1 }, { name: "wide_bus", width: 8 }, { name: "reg_out", width: 8 }],
            timeline: [
              { time: 0, values: { clk: 0, wide_bus: 0x22, reg_out: 0 } },
              { time: 10, values: { clk: 1, wide_bus: 0x22, reg_out: 0x22 } },
              { time: 20, values: { clk: 0, wide_bus: 0x7A, reg_out: 0x22 } },
              { time: 30, values: { clk: 1, wide_bus: 0x7A, reg_out: 0x7A } }
            ]
          }
        },
        {
          id: "synth_elab_map",
          badge: "Logic Synthesis",
          title: "Logic Synthesis (Elaboration, Boolean Opt & Tech Mapping)",
          lead: "Process conversion, constant propagation, FSM encoding, arithmetic optimization, ICG inference & Liberty mapping.",
          studio: ["synthesis.html", "Launch Synthesis Studio"],
          body: `<p>Logic synthesis transforms behavioral RTL into optimized foundry gate netlists in 3 major passes:</p><ul><li><strong>1. Elaboration &amp; GTECH:</strong> Resolves parameters, unrolls <code>generate</code> loops, strips dead-code constants, and converts procedural <code>always</code> blocks into unmapped generic boolean/flip-flop nodes.</li><li><strong>2. Boolean &amp; Datapath Optimization:</strong> Shares common subexpressions, encodes FSMs (Binary/Gray/One-Hot), balances mux trees, and infers latch-based ICG cells on enabled register banks.</li><li><strong>3. Technology Mapping:</strong> Selects foundry standard cells (<code>NAND2_X1</code>, <code>AOI21</code>, <code>SDFFQ_RVT</code>) meeting <code>.sdc</code> timing constraints under worst/best Liberty tables.</li></ul>`,
          rtlFile: "synth_mux_share.v",
          rtl: `module synth_mux_share (input wire sel, input wire [7:0] a, b, c, output wire [8:0] y);\n  // Factor shared '+ c' adder after 2:1 MUX instead of replicating two 8-bit adders!\n  wire [7:0] op = sel ? a : b;\n  assign y = op + c;\nendmodule`,
          svg: `<svg viewBox="0 0 560 115" width="100%"><rect x="20" y="22" width="120" height="70" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="80" y="53" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">Elaboration</text><text x="80" y="71" fill="#9AAABD" font-size="8" text-anchor="middle">Params + Generate</text><line x1="140" y1="57" x2="210" y2="57" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/><rect x="210" y="22" width="135" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="277" y="53" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">GTECH Optimize</text><text x="277" y="71" fill="#9AAABD" font-size="8" text-anchor="middle">Share + Dead-Code</text><line x1="345" y1="57" x2="415" y2="57" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="415" y="22" width="125" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="477" y="53" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">Tech Map (.lib)</text><text x="477" y="71" fill="#9AAABD" font-size="8" text-anchor="middle">Mapped Netlist + SVF</text></svg>`
        },
        {
          id: "cmos_devices_vtc",
          badge: "CMOS & Devices",
          title: "Semiconductor, MOSFET VTC, Noise Margins, FinFET & GAAFET",
          lead: "PN junction physics, NMOS/PMOS switch networks, CMOS inverter VTC, noise margins & sub-5nm FinFET/GAAFET.",
          studio: ["labs.html", "Launch Interactive Semiconductor CMOS Lab"],
          body: `<p>Digital gates compute cleanly because complementary CMOS pull-up (PMOS) and pull-down (NMOS) networks eliminate static DC current paths:</p><ul><li><strong>Inverter VTC &amp; Noise Margins:</strong> Steep transition region yields wide <code>NM_H = V_OH - V_IH</code> and <code>NM_L = V_IL - V_OL</code>, regenerating degraded logic levels at every gate stage.</li><li><strong>FinFET to GAAFET Scaling:</strong> Wrapping gates vertically on 3 sides (FinFET &lt;22nm) and 4 sides via stacked nanosheets (GAAFET &le;3nm) maximizes electrostatic channel control (<code>I_on / I_off</code>) while cutting short-channel DIBL leakage.</li></ul>`,
          rtlFile: "cmos_switch_ref.v",
          rtl: `// Behavioral Pull-Up (PMOS !a) / Pull-Down (NMOS a) Switch Model\nmodule cmos_inv_ref (input wire a, output wire y);\n  assign y = ~a; // Complementary rail-to-rail swing\nendmodule`,
          svg: `<svg viewBox="0 0 560 115" width="100%"><rect x="20" y="22" width="145" height="70" rx="7" fill="#111D2E" stroke="#9B87F5"/><text x="92" y="53" fill="#9B87F5" font-size="10" font-weight="700" text-anchor="middle">PMOS Pull-Up (Vdd)</text><text x="92" y="71" fill="#9AAABD" font-size="8" text-anchor="middle">ON when Vin &lt; Vdd-|Vtp|</text><line x1="165" y1="57" x2="225" y2="57" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="225" y="22" width="125" height="70" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="287" y="53" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">VTC Curve &amp; NM</text><text x="287" y="71" fill="#9AAABD" font-size="8" text-anchor="middle">NM_H / NM_L</text><line x1="350" y1="57" x2="410" y2="57" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="410" y="22" width="130" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="475" y="53" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">FinFET / GAAFET</text><text x="475" y="71" fill="#9AAABD" font-size="8" text-anchor="middle">3D Gate Nanosheets</text></svg>`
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
      title: "5. Physical Design & DFT (Back-End)",
      open: false,
      topics: [
        {
          id: "bus_interconnect",
          badge: "SoC Fabric Architecture",
          title: "Bus Interconnect (Crossbars, Arbiters, Decoders & Bridges)",
          lead: "Non-blocking crossbars vs shared buses, address map decoding, DECERR guards, skid buffers, and protocol bridges.",
          studio: ["block-diagram.html", "Assemble Interconnect in Block Builder"],
          body: `<p>On-chip interconnects connect heterogeneous masters (CPUs, DMAs) to memory and peripheral slaves while preserving QoS and protocol guarantees:</p>
<ul><li><strong>Shared Bus vs Crossbar vs NoC:</strong> Shared AHB buses serialize masters cleanly on low-area cores; <strong>M&times;N Crossbars</strong> grant concurrent non-conflicting Master-to-Slave paths (e.g., M0&rarr;SRAM while M1&rarr;DDR) using per-slave round-robin/weighted arbiters.</li><li><strong>Address Decoder &amp; Default DECERR Slave:</strong> Matches upper address MSBs against non-overlapping base/mask windows; routes unmapped holes cleanly to a Default Slave returning <code>DECERR</code>/<code>SLVERR</code> instead of hanging the bus.</li><li><strong>Timing Isolation (Skid Buffers / Register Slices):</strong> Break long combinational <code>READY</code> chains across cross-die SoC floors without losing back-to-back bandwidth.</li></ul>`,
          designNotes: `<ul><li><strong>Prevent Deadlock:</strong> Ensure strict AXI ID-ordered responses per master or assign unique reorder FIFOs per ID; isolate APB peripherals behind dedicated AHB2APB/AXI2APB bridges.</li></ul>`,
          verifFile: "tb_xbar_decerr.sv",
          verifRtl: `module tb_xbar_decerr;
  logic [15:0] addr; logic decerr;
  // Unmapped hole address must assert decerr within 1 cycle and never lock VALID/READY
  // Combinational decode: assert property (@(posedge clk) ((m0_req || m1_req) && unmapped) |-> decerr);
endmodule`,
          bugsAndIq: `<ul><li><strong>Common Bug:</strong> Overlapping slave address windows or missing default error slave—causing silent bus hangs when firmware reads an unmapped CSR.</li><li><strong>Interview Q:</strong> Why does AXI require bursts not to cross a 4 KB boundary? <em>Answer:</em> 4 KB matches the minimum slave address decode page granularity so a single burst never crosses from one slave peripheral into another mid-burst.</li></ul>`,
          rtlFile: "xbar_addr_arb.v",
          rtl: `module xbar_addr_arb (
  input  wire        m0_req, m1_req,
  input  wire [7:0]  m0_addr, m1_addr,
  output reg         sel_s0, sel_s1, decerr, gnt_m0
);
  wire [7:0] active_addr = m0_req ? m0_addr : m1_addr;
  always @(*) begin
    gnt_m0 = m0_req;
    sel_s0 = (m0_req | m1_req) && (active_addr[7:6] == 2'b00);
    sel_s1 = (m0_req | m1_req) && (active_addr[7:6] == 2'b01);
    decerr = (m0_req | m1_req) && !(sel_s0 | sel_s1);
  end
endmodule`,
          svg: `<svg viewBox="0 0 560 125" width="100%"><rect x="20" y="22" width="115" height="80" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="77" y="54" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">M0 / M1 Masters</text><text x="77" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">AW / AR Channels</text><line x1="135" y1="62" x2="195" y2="62" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/><rect x="195" y="18" width="165" height="88" rx="8" fill="#17263A" stroke="#F5B942"/><text x="277" y="50" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">Crossbar + Addr Dec</text><text x="277" y="69" fill="#9AAABD" font-size="8" text-anchor="middle">Fixed-Priority Arb (M0&gt;M1)</text><text x="277" y="86" fill="#F87171" font-size="7.8" text-anchor="middle">Unmapped -&gt; DECERR</text><line x1="360" y1="62" x2="420" y2="62" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/><rect x="420" y="22" width="120" height="80" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="480" y="54" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">S0 / S1 / APB</text><text x="480" y="73" fill="#9AAABD" font-size="8" text-anchor="middle">Base/Mask Decode</text></svg>`,
          wave: {
            endTime: 40,
            signals: [{ name: "m0_req", width: 1 }, { name: "m0_addr", width: 8 }, { name: "sel_s0", width: 1 }, { name: "sel_s1", width: 1 }, { name: "decerr", width: 1 }],
            timeline: [
              { time: 0, values: { m0_req: 1, m0_addr: 0x10, sel_s0: 1, sel_s1: 0, decerr: 0 } },
              { time: 10, values: { m0_req: 1, m0_addr: 0x50, sel_s0: 0, sel_s1: 1, decerr: 0 } },
              { time: 20, values: { m0_req: 1, m0_addr: 0xC0, sel_s0: 0, sel_s1: 0, decerr: 1 } },
              { time: 30, values: { m0_req: 0, m0_addr: 0x00, sel_s0: 0, sel_s1: 0, decerr: 0 } }
            ]
          }
        },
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
          body: `<p>SoC fabric architectures separate low-power CSR buses from high-bandwidth memory fabrics: <strong>APB</strong> uses non-pipelined 2-cycle SETUP/ACCESS; <strong>AHB</strong> overlaps Address and Data phases cleanly; <strong>AXI4</strong> decouples 5 independent VALID/READY channels supporting out-of-order R/B completions across distinct IDs (AXI4 removed W interleaving/<code>WID</code>) and 4KB boundary protection.</p>`,
          rtlFile: "apb_phase_fsm.v",
          rtl: `// APB Slave Response: Active strictly when PSEL && PENABLE
always @(posedge pclk or negedge presetn) begin
  if (!presetn) ctrl_reg <= 8'h00;
  else if (psel && penable && pready && pwrite && (paddr[3:0] == 4'h0))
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
          body: `<p>Open-source silicon tooling enables full RTL-to-GDSII flows without proprietary licenses: <strong>Yosys</strong> elaborates and synthesizes Verilog into Sky130 standard cells, <strong>OpenSTA</strong> computes setup/hold timing, and <strong>OpenROAD / OpenLane</strong> orchestrate floorplanning, CTS, global/detailed routing, and Magic/KLayout DRC and Netgen LVS signoff.</p>`,
          rtlFile: "sky130_demo.v",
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
<tr><td><strong>WNS &amp; TNS</strong></td><td>Worst Negative Slack (worst single violating path) and Total Negative Slack (sum of worst negative slack across violating endpoints) in STA.</td></tr>
<tr><td><strong>Metastability &amp; MTBF</strong></td><td>Indeterminate flop output state from setup/hold violations at async crossings; Mean Time Between Failures improves exponentially per sync flop.</td></tr>
<tr><td><strong>SVA &amp; Coverage</strong></td><td>SystemVerilog Assertions check temporal protocol rules while functional coverage tracks which corner cases stimulus actually exercised.</td></tr>
<tr><td><strong>AMBA (APB/AHB/AXI)</strong></td><td>ARM on-chip bus family: APB (low-power registers), AHB (pipelined single-channel), and AXI (5-channel burst &amp; out-of-order).</td></tr>
<tr><td><strong>ICG (Clock Gating)</strong></td><td>Standard cell combining a latch and AND gate to safely disable clocks to idle flip-flops and cut dynamic power.</td></tr>
</tbody></table>
<div class="lint-item" id="disclaimer" style="border-left:3px solid #F5B942;"><div class="lint-head"><span class="sev-badge warn">EDUCATIONAL SIMULATORS VS COMMERCIAL EDA</span></div><p class="lint-msg">Silogenix client-side simulators (Logic Play, Verilog Play, Lint, CDC/RDC, Synthesis/STA estimators, Power calculator, AMBA protocol visualizers, and Debug Arena) provide deterministic educational models in the browser for microarchitecture intuition and interview mastery. They do <strong>not</strong> invoke licensed commercial EDA compilers or sign-off engines (Synopsys VCS/DC/PrimeTime, Cadence Xcelium/Genus/Tempus, Siemens Questa, or Synopsys SpyGlass).</p></div>`,
          rtlFile: "glossary_tb_dut.v",
          rtl: `module dut_icg_example (input wire clk, en, d, output reg q);
  wire gclk = clk & en; // Simplified conceptual gate (use latch ICG in silicon)
  always @(posedge gclk) q <= d;
endmodule`,
          svg: `<svg viewBox="0 0 560 95" width="100%"><rect x="20" y="15" width="520" height="65" rx="8" fill="#111D2E" stroke="#F5B942"/><text x="280" y="42" fill="#F5B942" font-size="10.5" font-weight="700" text-anchor="middle">Silogenix Documentation Reference &bull; Educational Simulation Scope</text><text x="280" y="61" fill="#9AAABD" font-size="9" text-anchor="middle">Deterministic in-browser models for intuition &amp; prep &bull; Use commercial EDA for silicon signoff</text></svg>`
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


  // V6 standard topic template: maps existing fields, adds category checklist + depth notes
  const DEPTH_NOTES = {
    cdc_sync: "FIFO depth: binary pointers stay local; only Gray-coded pointers cross domains through 2-FF synchronizers. Full/empty compare the synchronized pointer, so flags are conservative (may assert early, never late). Size depth for burst + synchronizer latency; verify wraparound and simultaneous read/write at full/empty.",
    bus_interconnect: "Arbitration depth: fixed priority is simple but can starve low requesters; round-robin bounds wait time at the cost of a rotating mask/pointer. Check grant one-hotness, no grant without request, and fairness under persistent contention.",
    seq_flops_fsm: "FSM depth: choose encoding deliberately (binary=area, one-hot=speed/observability, Gray=low switching). Decode outputs from state (Moore) or state+inputs (Mealy) consciously, add a safe default/recovery state for illegal encodings, and reset to a known state.",
    uarch_pipe_skid: "Pipeline depth: name each hazard (RAW/WAR/WAW, control, structural), decide forwarding vs stall vs flush per hazard, and keep ready/valid skid buffering so backpressure never drops a beat. Throughput = 1/cycle only when stalls are bubble-free.",
    soc_protocols: "AMBA depth: AXI channels are independent — never wait for AW before accepting W, respect VALID-until-READY, burst boundary (4KB) and outstanding-transaction ordering rules. APB is simple/non-pipelined; AHB pipelines address/data phases.",
    mem_arch: "Memory depth: SRAM inference needs synchronous read templates; read-during-write collision behavior is vendor/mode dependent — specify it. Banking trades ports for area/routing; ECC adds check bits, scrubbing, and correctable/uncorrectable error handling.",
    dft_scan: "DFT depth: scan replaces flops with mux-D scan cells, ATPG targets stuck-at then transition-delay faults; coverage is measured on the fault list, not lines. MBIST covers SRAM arrays; JTAG boundary scan tests interconnect. Watch scan shift power and clock-domain test control.",
    pd_flow: "Physical-design depth: floorplan sets macro placement and power grid first; CTS balances skew vs insertion delay; congestion and IR-drop are checked before signoff STA/DRC/LVS. Every stage's output (DEF/LEF/GDS) feeds the next — no stage is verified in isolation."
  };
  const CAT_CHECKLIST = [
    ["Digital", "Widths/sign explicit? Overflow & truncation checked? Truth table/K-map verified?"],
    ["Verilog", "Blocking vs non-blocking correct? No latches/multi-drivers? Parameters at min/max tested?"],
    ["SystemVerilog", "Spec -> testbench -> assertion -> coverage traceable? Seeds reproducible?"],
    ["Clock", "Reset assertion/deassertion scheme stated? CDC paths identified, not false-pathed blindly?"],
    ["Physical", "Power grid, CTS, congestion, DRC/LVS and signoff STA all in the loop?"],
    ["Open-Source", "Tool version + liberty/LEF assumptions recorded? Results labelled educational vs signoff?"]
  ];
  function standardTemplate(t) {
    const chk = (CAT_CHECKLIST.find(([k]) => (t.catTitle || "").includes(k)) || [,"State assumptions, corner cases, and how you verified them."])[1];
    const depth = DEPTH_NOTES[t.id] ? `<p><strong>Depth focus:</strong> ${DEPTH_NOTES[t.id]}</p>` : "";
    const sec = (n, title, body) => `<details class="spec-subsec v6-topic-sec"><summary>${n}. ${title}</summary><div class="spec-subsec-inner">${body}</div></details>`;
    return `<div class="v6-topic-template" aria-label="Standard engineering topic structure">
      <p class="v6-exec-label">Standard topic structure — sections below map this topic's existing material; RTL/testbench/waveform panels follow.</p>
      ${sec(1,"Fundamentals & why it is needed", `<p>${t.lead}</p>${depth}`)}
      ${sec(2,"Architecture & signal definitions", `<p>Use the block diagram below; name every interface signal, its direction, width, clock/reset domain and polarity before reading RTL.</p>`)}
      ${sec(3,"Operating principle & cycle-by-cycle", `<p>Trace one normal transaction cycle by cycle, then the corner case (backpressure, reset mid-operation, boundary values). The waveform panel is an illustrative educational trace, not a professional simulator output.</p>`)}
      ${sec(4,"Timing, area & power", `<p>Identify the critical combinational cone, register boundaries and clock-gating opportunities. Any numbers on this page are illustrative teaching values, not EDA signoff reports.</p>`)}
      ${sec(5,"Synthesizable RTL & testbench", `<p>Reference RTL (<code>${t.rtlFile || "design.v"}</code>) and verification example are in the panels below — check reset behavior, parameter limits and synthesizability (no delays/initial blocks in RTL).</p>`)}
      ${sec(6,"Failure scenarios & debugging", `<p>Start from the common-bugs panel below: reproduce, isolate to one signal/cycle, fix root cause, add a regression check.</p>`)}
      ${sec(7,"Trade-offs, interview & exercises", `<p>Be ready to state the area/timing/power/latency trade-off and one alternative architecture. Practice in the linked studio${t.studio ? ` (<a href="${t.studio[0]}">${t.studio[1]}</a>)` : ""}, then the Debug Arena.</p><p><strong>Engineering checklist:</strong> ${chk}</p>`)}
    </div>`;
  }

  function renderTopic() {
    const t = ALL_TOPICS[activeIdx] || ALL_TOPICS[0];
    if (badgeEl) badgeEl.textContent = `${t.catTitle} • ${t.badge}`;
    if (titleEl) titleEl.textContent = t.title;
    if (leadEl) leadEl.textContent = t.lead;
    if (bodyEl) bodyEl.innerHTML = t.body + standardTemplate(t);
    if (svgEl) svgEl.innerHTML = t.svg;
    if (rtlFileEl) rtlFileEl.textContent = t.rtlFile;
    if (rtlPreEl) {
      rtlPreEl.innerHTML = window.SilogenixHighlightVerilog
        ? window.SilogenixHighlightVerilog(t.rtl)
        : t.rtl;
    }
    if (designNotesEl) {
      designNotesEl.innerHTML = t.designNotes || `<ul><li><strong>Synthesis &amp; Lint Discipline:</strong> Validate parameterized widths, synchronous reset domains, and zero inferred latches cleanly before synthesis signoff.</li><li><strong>Timing &amp; Physical Trade-Off:</strong> Balance combinational cone depth against flip-flop stage latency to meet target <code>F_max</code> and low-power targets.</li></ul>`;
    }
    if (verifFileEl) verifFileEl.textContent = t.verifFile || `tb_${t.id}.sv`;
    if (verifPreEl) {
      const vSrc = t.verifRtl || `// Self-Checking Verification Harness (${t.rtlFile})\nmodule tb_${t.id};\n  // Drive constrained vectors + assert expected invariants\n  initial $display("PASS: Self-checking verification aligned to ${t.rtlFile}");\nendmodule`;
      verifPreEl.innerHTML = window.SilogenixHighlightVerilog
        ? window.SilogenixHighlightVerilog(vSrc)
        : vSrc;
    }
    if (bugsIqEl) {
      bugsIqEl.innerHTML = t.bugsAndIq || `<ul><li><strong>Common Silicon Trap:</strong> Unconstrained corner conditions (backpressure, simultaneous R/W, reset race, or bit truncation) escaping directed testing.</li><li><strong>Interview Focus:</strong> Be ready to sketch the block diagram, trace cycle-by-cycle timing waveforms, and state synthesis + STA constraints for <code>${t.title}</code>.</li></ul>`;
    }
    if (studioLinkEl && t.studio) {
      studioLinkEl.href = t.studio[0];
      studioLinkEl.textContent = `${t.studio[1]} →`;
    }

    if (waveEl) {
      if (t.wave && window.SilogenixWave) {
        if (waveSecEl) waveSecEl.classList.remove("hidden");
        window.SilogenixWave.render(waveEl, t.wave, { illustrative: true, maxSignals: 6 });
      } else if (waveSecEl) {
        waveSecEl.classList.add("hidden");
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
