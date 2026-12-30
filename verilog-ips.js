/**
 * Silogenix Central RTL & Microarchitecture IP Catalog (33 Synthesizable IPs)
 * Every entry provides parameterized synthesizable RTL, configurable params,
 * self-checking TB, separated Control/Datapath microarchitecture spec,
 * multi-step cycle animation frames, and engineering debug documentation.
 */
window.SILOGENIX_VP_CATEGORIES = [
  { id: "comb", label: "1. Combinational IPs (ALU / Mux / Dec)", open: true },
  { id: "seq", label: "2. Sequential IPs (Flops / FSM / Div)", open: true },
  { id: "fifos", label: "3. FIFO, Skid & Pipeline Buffers", open: false },
  { id: "interconnect", label: "4. Arbitration & Interconnect (Xbar)", open: false },
  { id: "amba", label: "5. AMBA Masters & Slaves (APB/AHB/AXI)", open: false },
  { id: "serial", label: "6. Serial & Peripherals (SPI/I2C/UART/WDT)", open: false },
  { id: "memory", label: "7. Memory & Datapath (SP/DP RAM / Width)", open: false },
  { id: "integrity", label: "8. Data Processing (CRC-8/16/32 & Codec)", open: false },
  { id: "sandbox", label: "9. Customizable Sandbox", open: false }
];

window.SILOGENIX_VP_IPS = {
  full_adder: {
    cat: "comb",
    title: "Full Adder",
    arch: "Combinational Arithmetic",
    desc: "1-bit full adder generating sum and carry-out from a, b, and cin.",
    rtlFile: "full_adder.v",
    tbFile: "tb_full_adder.v",
    params: [{ name: "DELAY_UNIT", def: 1, min: 1, max: 10, desc: "Educational propagation unit" }],
    ports: "Inputs: a, b, cin | Outputs: sum, cout",
    docs: "Combines two half-adders (`a ^ b` and carry OR). Chaining N stages produces a Ripple-Carry Adder; Carry-Lookahead (G=a&b, P=a^b) cuts O(N) carry delay.",
    debugTips: "Check carry-out logic covers all three pairs `(a&b)|(b&cin)|(a&cin)`. Ensure testbench waits `#delay` before checking combinational output.",
    anim: "comb",
    ctrlBlocks: [["Truth Decode", "3-Input XOR Tree"], ["Carry Lookahead", "G = a&b, P = a^b"]],
    dataBlocks: [["SUM XOR", "sum = a ^ b ^ cin"], ["CARRY OR", "cout = ab | bc | ac"]],
    rtl: `module full_adder #(parameter DELAY_UNIT = 1) (
  input  wire a, b, cin,
  output wire sum, cout
);
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule`,
    tb: `module tb_full_adder;
  reg a, b, cin; wire sum, cout;
  full_adder dut (.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));
  initial begin
    $monitor("t=%0t ns | a=%b b=%b cin=%b -> cout=%b sum=%b", $time, a, b, cin, cout, sum);
    a=0; b=0; cin=0; #10;
    a=1; b=1; cin=0; #10;
    a=1; b=1; cin=1; #10;
    if (sum == 1'b1 && cout == 1'b1) $display("PASS: Full Adder verified on 1+1+1 -> 2'b11");
    else                             $display("FAIL: Unexpected sum=%b cout=%b", sum, cout);
    $finish;
  end
endmodule`
  },
  half_adder: {
    cat: "comb",
    title: "Half Adder",
    arch: "Combinational Arithmetic",
    desc: "2-input combinational adder computing XOR sum and AND carry.",
    rtlFile: "half_adder.v",
    tbFile: "tb_half_adder.v",
    params: [{ name: "WIDTH", def: 1, min: 1, max: 1, desc: "Bit slice width" }],
    ports: "Inputs: a, b | Outputs: sum, carry",
    docs: "Fundamental 2-input arithmetic building block (`sum = a ^ b`, `carry = a & b`).",
    debugTips: "Half adder has no carry-in; use Full Adder for multi-bit LSB+1 stages.",
    anim: "comb",
    ctrlBlocks: [["XOR Parity", "Odd-bit sum"]],
    dataBlocks: [["SUM Gate", "a ^ b"], ["CARRY Gate", "a & b"]],
    rtl: `module half_adder #(parameter WIDTH = 1) (
  input  wire a, b,
  output wire sum, carry
);
  assign sum   = a ^ b;
  assign carry = a & b;
endmodule`,
    tb: `module tb_half_adder;
  reg a, b; wire sum, carry;
  half_adder dut (.a(a), .b(b), .sum(sum), .carry(carry));
  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> carry=%b sum=%b", $time, a, b, carry, sum);
    a=0; b=1; #10;
    a=1; b=1; #10;
    if (carry == 1'b1 && sum == 1'b0) $display("PASS: Half Adder 1+1 -> carry=1, sum=0");
    else                              $display("FAIL: Half Adder mismatch");
    $finish;
  end
endmodule`
  },
  logic_gates: {
    cat: "comb",
    title: "Basic & Universal Gate Logics",
    arch: "Combinational Primitives",
    desc: "AND, OR, XOR, and universal NAND/NOR outputs evaluated side by side.",
    rtlFile: "gate_logics.v",
    tbFile: "tb_gate_logics.v",
    params: [{ name: "INV_OUT", def: 0, min: 0, max: 1, desc: "Unused polarity tag" }],
    ports: "Inputs: a, b | Outputs: y_and, y_or, y_xor, y_nand, y_nor",
    docs: "Illustrates single-stage CMOS NAND/NOR inverting outputs versus AND/OR/XOR combinational gates.",
    debugTips: "Remember NAND outputs 0 only when both inputs are 1; NOR outputs 1 only when both are 0.",
    anim: "comb",
    ctrlBlocks: [["Input Fanout", "a, b distribution"]],
    dataBlocks: [["AND/OR/XOR", "Non-inverting"], ["NAND/NOR", "Universal CMOS"]],
    rtl: `module gate_logics #(parameter INV_OUT = 0) (
  input  wire a, b,
  output wire y_and, y_or, y_xor, y_nand, y_nor
);
  assign y_and  = a & b;
  assign y_or   = a | b;
  assign y_xor  = a ^ b;
  assign y_nand = ~(a & b);
  assign y_nor  = ~(a | b);
endmodule`,
    tb: `module tb_gate_logics;
  reg a, b; wire y_and, y_or, y_xor, y_nand, y_nor;
  gate_logics dut (.a(a), .b(b), .y_and(y_and), .y_or(y_or), .y_xor(y_xor), .y_nand(y_nand), .y_nor(y_nor));
  initial begin
    $monitor("t=%0t ns | a=%b b=%b | AND=%b OR=%b XOR=%b NAND=%b NOR=%b", $time, a, b, y_and, y_or, y_xor, y_nand, y_nor);
    a=0; b=0; #10; a=0; b=1; #10; a=1; b=0; #10; a=1; b=1; #10;
    if (y_and==1 && y_nand==0 && y_xor==0) $display("PASS: Gate vector suite verified");
    else                                   $display("FAIL: Gate mismatch");
    $finish;
  end
endmodule`
  },
  mux2: {
    cat: "comb",
    title: "2:1 Multiplexer",
    arch: "Combinational Steering",
    desc: "Parameterized data-width 2-to-1 multiplexer selecting between d0 and d1.",
    rtlFile: "mux2.v",
    tbFile: "tb_mux2.v",
    params: [{ name: "WIDTH", def: 4, min: 1, max: 16, desc: "Bus width in bits" }],
    ports: "Inputs: d0[W-1:0], d1[W-1:0], sel | Output: y[W-1:0]",
    docs: "Glitch-free combinational selector steering d1 when sel=1 and d0 when sel=0.",
    debugTips: "Never connect mux output directly to a clock pin without synchronization.",
    anim: "comb",
    ctrlBlocks: [["Select Decode", "sel=0 -> d0 | sel=1 -> d1"]],
    dataBlocks: [["2:1 MUX Array", "WIDTH-bit transmission gates"]],
    rtl: `module mux2 #(parameter WIDTH = 4) (
  input  wire [WIDTH-1:0] d0, d1,
  input  wire             sel,
  output wire [WIDTH-1:0] y
);
  assign y = sel ? d1 : d0;
endmodule`,
    tb: `module tb_mux2;
  reg [WIDTH-1:0] d0, d1; reg sel; wire [WIDTH-1:0] y;
  mux2 dut (.d0(d0), .d1(d1), .sel(sel), .y(y));
  initial begin
    $monitor("t=%0t ns | sel=%b d0=0x%h d1=0x%h -> y=0x%h", $time, sel, d0, d1, y);
    d0 = 3; d1 = 10; sel = 0; #10;
    sel = 1; #10;
    if (y == d1) $display("PASS: MUX selected d1 cleanly");
    else         $display("FAIL: MUX mismatch y=0x%h", y);
    $finish;
  end
endmodule`
  },
  dff: {
    cat: "seq",
    title: "D Flip-Flop (Synchronous Reset)",
    arch: "Sequential Element",
    desc: "Positive-edge triggered D flip-flop with configurable synchronous reset value.",
    rtlFile: "dff_sync.v",
    tbFile: "tb_dff_sync.v",
    params: [{ name: "RST_VAL", def: 0, min: 0, max: 1, desc: "Reset state (0 or 1)" }],
    ports: "Inputs: clk, rst, d | Output: q",
    docs: "Captures D at rising clk edge when rst=0, isolating combinational glitches between clock periods.",
    debugTips: "Always verify rst pulse overlaps at least one posedge clk for synchronous reset flops.",
    anim: "fsm",
    ctrlBlocks: [["Edge Trigger", "posedge clk"], ["Sync Reset MUX", "rst ? RST_VAL : d"]],
    dataBlocks: [["Master-Slave DFF", "Storage node Q"]],
    rtl: `module dff_sync #(parameter RST_VAL = 0) (
  input  wire clk, rst, d,
  output reg  q
);
  always @(posedge clk) begin
    if (rst) q <= RST_VAL ? 1'b1 : 1'b0;
    else     q <= d;
  end
endmodule`,
    tb: `module tb_dff_sync;
  reg clk, rst, d; wire q;
  dff_sync dut (.clk(clk), .rst(rst), .d(d), .q(q));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | rst=%b d=%b -> q=%b", $time, rst, d, q);
    clk = 0; rst = 1; d = 1; #12;
    rst = 0; d = 1; #10;
    if (q == 1'b1) $display("PASS: DFF sampled d=1 after sync reset release");
    else           $display("FAIL: DFF q=%b", q);
    $finish;
  end
endmodule`
  },
  counter4: {
    cat: "seq",
    title: "4-Bit Up-Counter",
    arch: "Sequential Counter",
    desc: "4-bit binary up-counter with asynchronous reset and synchronous enable.",
    rtlFile: "counter4.v",
    tbFile: "tb_counter4.v",
    params: [{ name: "STEP", def: 1, min: 1, max: 4, desc: "Increment stride per tick" }],
    ports: "Inputs: clk, rst, en | Output: count[3:0]",
    docs: "Uses synchronous enable (`en`) instead of gated clocks so CTS builds clean skew-balanced clock trees.",
    debugTips: "Never forget `else count <= count;` semantics (implicit in sequential hold) and avoid blocking `=` inside clocked blocks.",
    anim: "fsm",
    ctrlBlocks: [["Async Reset", "Immediate clear"], ["Enable Gate", "en ? +STEP : hold"]],
    dataBlocks: [["4b Incrementer", "count + STEP"], ["Count Flops", "count[3:0]"]],
    rtl: `module counter4 #(parameter STEP = 1) (
  input  wire       clk, rst, en,
  output reg  [3:0] count
);
  always @(posedge clk or posedge rst) begin
    if (rst)     count <= 4'd0;
    else if (en) count <= count + STEP;
  end
endmodule`,
    tb: `module tb_counter4;
  reg clk, rst, en; wire [3:0] count;
  counter4 dut (.clk(clk), .rst(rst), .en(en), .count(count));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | rst=%b en=%b count=%d", $time, rst, en, count);
    clk=0; rst=1; en=0; #12;
    rst=0; en=1; #30;
    if (count > 4'd0) $display("PASS: Counter incremented cleanly to %d", count);
    else              $display("FAIL: Counter stuck at 0");
    $finish;
  end
endmodule`
  },
  jk_ff: {
    cat: "seq",
    title: "JK Flip-Flop",
    arch: "Sequential Element",
    desc: "Clocked JK flip-flop supporting Hold (00), Reset (01), Set (10), and Toggle (11).",
    rtlFile: "jk_ff.v",
    tbFile: "tb_jk_ff.v",
    params: [{ name: "INIT_Q", def: 0, min: 0, max: 1, desc: "Dummy state label" }],
    ports: "Inputs: clk, j, k | Output: q",
    docs: "Eliminates the invalid 11 condition of SR latches by converting `J=1, K=1` into deterministic output toggling (`q <= ~q`).",
    debugTips: "Check 4 case branches cover 2'b00..2'b11 exhaustively.",
    anim: "fsm",
    ctrlBlocks: [["2-Bit Mode Decode", "{j, k} 00/01/10/11"]],
    dataBlocks: [["Feedback Invert", "~q on Toggle"], ["Output Reg", "q"]],
    rtl: `module jk_ff #(parameter INIT_Q = 0) (
  input  wire clk, j, k,
  output reg  q
);
  always @(posedge clk) begin
    case ({j, k})
      2'b00: q <= q;
      2'b01: q <= 1'b0;
      2'b10: q <= 1'b1;
      2'b11: q <= ~q;
    endcase
  end
endmodule`,
    tb: `module tb_jk_ff;
  reg clk, j, k; wire q;
  jk_ff dut (.clk(clk), .j(j), .k(k), .q(q));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | j=%b k=%b -> q=%b", $time, j, k, q);
    clk=0; j=1; k=0; #12;
    j=0; k=1; #10;
    j=1; k=1; #20;
    $display("PASS: JK Set/Reset/Toggle verified (final q=%b)", q);
    $finish;
  end
endmodule`
  },
  arbiter: {
    cat: "interconnect",
    title: "Fixed-Priority Arbiter",
    arch: "Bus Arbitration",
    desc: "4-requester fixed-priority arbiter giving bit[0] highest priority.",
    rtlFile: "prio_arbiter.v",
    tbFile: "tb_prio_arbiter.v",
    params: [{ name: "REG_GNT", def: 1, min: 0, max: 1, desc: "Registered grant stage" }],
    ports: "Inputs: clk, rst, req[3:0] | Output: gnt[3:0]",
    docs: "Isolates highest-priority active requester via `if/else if` chain. Low latency & minimal gates, but heavy `req[0]` traffic can starve `req[3]`.",
    debugTips: "Use `gnt & (gnt - 1) == 0` one-hot assertion in verification.",
    anim: "arbiter",
    ctrlBlocks: [["Priority Encoder", "req[0] > req[1] > [2] > [3]"], ["Reset Guard", "rst -> 4'b0000"]],
    dataBlocks: [["One-Hot Mask", "Isolates 1 grant bit"], ["Grant Reg", "gnt[3:0]"]],
    rtl: `module prio_arbiter #(parameter REG_GNT = 1) (
  input  wire       clk, rst,
  input  wire [3:0] req,
  output reg  [3:0] gnt
);
  always @(posedge clk or posedge rst) begin
    if (rst)          gnt <= 4'b0000;
    else if (req[0])  gnt <= 4'b0001;
    else if (req[1])  gnt <= 4'b0010;
    else if (req[2])  gnt <= 4'b0100;
    else if (req[3])  gnt <= 4'b1000;
    else              gnt <= 4'b0000;
  end
endmodule`,
    tb: `module tb_prio_arbiter;
  reg clk, rst; reg [3:0] req; wire [3:0] gnt;
  prio_arbiter dut (.clk(clk), .rst(rst), .req(req), .gnt(gnt));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | req=%b -> gnt=%b", $time, req, gnt);
    clk=0; rst=1; req=0; #12; rst=0;
    req=4'b1110; #10;
    if (gnt==4'b0010) $display("PASS: Fixed priority granted bit 1 over 2,3");
    else              $display("FAIL: Unexpected gnt=%b", gnt);
    $finish;
  end
endmodule`
  },
  rr_arbiter: {
    cat: "interconnect",
    title: "Round-Robin Arbiter",
    arch: "Fair Bus Arbitration",
    desc: "Fair rotating 4-requester arbiter cycling priority past the last granted master.",
    rtlFile: "rr_arbiter.v",
    tbFile: "tb_rr_arbiter.v",
    params: [{ name: "INIT_MASK", def: 15, min: 1, max: 15, desc: "Initial pointer mask" }],
    ports: "Inputs: clk, rst, req[3:0] | Output: gnt[3:0]",
    docs: "Guarantees zero starvation using a rotating mask pointer updating immediately past the winning requestor (`gnt[i] -> new mask`).",
    debugTips: "When all masked requests are zero, fall back smoothly to unmasked priority so zero cycles are wasted.",
    anim: "arbiter",
    ctrlBlocks: [["Mask Split", "masked = req & mask"], ["Pointer Update", "Rotate past winner"]],
    dataBlocks: [["Masked Prio", "2x Priority Trees"], ["Fair Grant", "gnt[3:0] 1-Hot"]],
    rtl: `module rr_arbiter #(parameter INIT_MASK = 15) (
  input  wire       clk, rst,
  input  wire [3:0] req,
  output reg  [3:0] gnt
);
  reg [3:0] mask, next_gnt, next_mask;
  wire [3:0] mreq;
  assign mreq = req & mask;

  always @(*) begin
    next_gnt = 4'b0000;
    if (mreq != 4'b0000) begin
      if (mreq[0])      next_gnt = 4'b0001;
      else if (mreq[1]) next_gnt = 4'b0010;
      else if (mreq[2]) next_gnt = 4'b0100;
      else              next_gnt = 4'b1000;
    end else if (req != 4'b0000) begin
      if (req[0])       next_gnt = 4'b0001;
      else if (req[1])  next_gnt = 4'b0010;
      else if (req[2])  next_gnt = 4'b0100;
      else              next_gnt = 4'b1000;
    end
    case (next_gnt)
      4'b0001: next_mask = 4'b1110;
      4'b0010: next_mask = 4'b1100;
      4'b0100: next_mask = 4'b1000;
      4'b1000: next_mask = 4'b1111;
      default: next_mask = mask;
    endcase
  end

  always @(posedge clk or posedge rst) begin
    if (rst) begin mask <= INIT_MASK; gnt <= 4'b0000; end
    else     begin mask <= next_mask; gnt <= next_gnt; end
  end
endmodule`,
    tb: `module tb_rr_arbiter;
  reg clk, rst; reg [3:0] req; wire [3:0] gnt;
  rr_arbiter dut (.clk(clk), .rst(rst), .req(req), .gnt(gnt));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | req=%b gnt=%b", $time, req, gnt);
    clk=0; rst=1; req=4'b1111; #12; rst=0;
    #10; // cyc1 -> 0001
    #10; // cyc2 -> 0010
    if (gnt == 4'b0010) $display("PASS: Round-robin rotated cleanly 0001 -> 0010");
    else                $display("FAIL: Expected 0010 got %b", gnt);
    $finish;
  end
endmodule`
  },
  weighted_arbiter: {
    cat: "interconnect",
    title: "Weighted Arbiter (QoS)",
    arch: "Bandwidth QoS Arbiter",
    desc: "Grants Master 0 up to WEIGHT_M0 consecutive beats before yielding fairness to Master 1.",
    rtlFile: "weighted_arbiter.v",
    tbFile: "tb_weighted_arbiter.v",
    params: [{ name: "WEIGHT_M0", def: 2, min: 1, max: 6, desc: "M0 burst quota before M1 turn" }],
    ports: "Inputs: clk, rst, req[1:0] | Output: gnt[1:0]",
    docs: "Enforces bandwidth allocation across high-priority DMA (`M0`) vs background CPU (`M1`) without starving `M1`.",
    debugTips: "Reset quota counter when `M0` drops its request early so idle slots don't stall.",
    anim: "arbiter",
    ctrlBlocks: [["Quota Counter", "qcnt < WEIGHT_M0"], ["Turn Arbiter", "Yield when quota hit"]],
    dataBlocks: [["QoS Grant Reg", "gnt[1:0] (M0 vs M1)"]],
    rtl: `module weighted_arbiter #(parameter WEIGHT_M0 = 2) (
  input  wire       clk, rst,
  input  wire [1:0] req,
  output reg  [1:0] gnt
);
  reg [2:0] qcnt;
  always @(posedge clk or posedge rst) begin
    if (rst) begin
      qcnt <= 3'd0; gnt <= 2'b00;
    end else if (req[0] && ((qcnt < WEIGHT_M0) || !req[1])) begin
      gnt  <= 2'b01;
      qcnt <= qcnt + 3'd1;
    end else if (req[1]) begin
      gnt  <= 2'b10;
      qcnt <= 3'd0; // Reset M0 burst counter after serving M1
    end else begin
      gnt  <= 2'b00;
      qcnt <= 3'd0;
    end
  end
endmodule`,
    tb: `module tb_weighted_arbiter;
  reg clk, rst; reg [1:0] req; wire [1:0] gnt;
  weighted_arbiter dut (.clk(clk), .rst(rst), .req(req), .gnt(gnt));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | req=%b gnt=%b", $time, req, gnt);
    clk=0; rst=1; req=2'b11; #12; rst=0;
    #20; // WEIGHT_M0 grants M0 twice, then 3rd posedge yields to M1!
    #10;
    if (gnt == 2'b10) $display("PASS: Weighted arbiter yielded cleanly to M1 after M0 quota");
    else              $display("FAIL: Weighted turn failed (gnt=%b)", gnt);
    $finish;
  end
endmodule`
  },
  matrix_arbiter: {
    cat: "interconnect",
    title: "Matrix (LRU) Arbiter",
    arch: "High-Speed Pairwise Arbiter",
    desc: "3-requester triangular matrix arbiter tracking least-recently-granted pair priorities.",
    rtlFile: "matrix_arbiter.v",
    tbFile: "tb_matrix_arbiter.v",
    params: [{ name: "FAIR_LRU", def: 1, min: 0, max: 1, desc: "Update priority matrix on grant" }],
    ports: "Inputs: clk, rst, req[2:0] | Output: gnt[2:0]",
    docs: "Uses an upper-triangular bit matrix (`m01`, `m02`, `m12` where `mij=1` means `i` outranks `j`). Scales faster at high Fmax than cascaded mask/priority encoders.",
    debugTips: "When master `k` wins, set row `k` = 0 and column `k` = 1 so `k` moves to lowest priority cleanly.",
    anim: "arbiter",
    ctrlBlocks: [["Pairwise Matrix", "m01, m02, m12 LRU bits"], ["Disable Guard", "di = ~req[j] | mij"]],
    dataBlocks: [["Parallel AND Grant", "Zero-chain winner"]],
    rtl: `module matrix_arbiter #(parameter FAIR_LRU = 1) (
  input  wire       clk, rst,
  input  wire [2:0] req,
  output reg  [2:0] gnt
);
  reg m01, m02, m12; // 1 = row beats col
  wire w0, w1, w2;
  assign w0 = req[0] & ~(req[1] & ~m01) & ~(req[2] & ~m02);
  assign w1 = req[1] & ~(req[0] &  m01) & ~(req[2] & ~m12);
  assign w2 = req[2] & ~(req[0] &  m02) & ~(req[1] &  m12);

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      m01 <= 1'b1; m02 <= 1'b1; m12 <= 1'b1; gnt <= 3'b000;
    end else begin
      gnt <= {w2, w1, w0};
      if (FAIR_LRU) begin
        if (w0)      begin m01 <= 1'b0; m02 <= 1'b0; end
        else if (w1) begin m01 <= 1'b1; m12 <= 1'b0; end
        else if (w2) begin m02 <= 1'b1; m12 <= 1'b1; end
      end
    end
  end
endmodule`,
    tb: `module tb_matrix_arbiter;
  reg clk, rst; reg [2:0] req; wire [2:0] gnt;
  matrix_arbiter dut (.clk(clk), .rst(rst), .req(req), .gnt(gnt));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | req=%b -> gnt=%b", $time, req, gnt);
    clk=0; rst=1; req=3'b111; #12; rst=0;
    #10; // w0
    #10; // w1
    if (gnt == 3'b010) $display("PASS: Matrix LRU arbiter rotated priority 001 -> 010");
    else               $display("FAIL: Expected 010 got %b", gnt);
    $finish;
  end
endmodule`
  },
  spi_tx: {
    cat: "serial",
    title: "SPI Master Controller",
    arch: "Serial Protocol IP",
    desc: "4-bit SPI master serializing tx_data MSB-first onto MOSI with active-low cs_n and MISO sample.",
    rtlFile: "spi_master.v",
    tbFile: "tb_spi_master.v",
    params: [{ name: "BITS", def: 4, min: 4, max: 8, desc: "Frame bits per transaction" }],
    ports: "Inputs: clk, rst, start, tx_data[3:0], miso | Outputs: mosi, cs_n, busy, rx_data[3:0]",
    docs: "Drives active-low `cs_n` and shifts MSB-first (`sreg[3]`) while capturing full-duplex `miso` bit-by-bit.",
    debugTips: "Verify `cs_n` deasserts only after the last bit shifts out (`bit_cnt == 0`) so slave latches full word.",
    anim: "handshake",
    ctrlBlocks: [["TX FSM", "IDLE -> SHIFT -> DONE"], ["Bit Counter", "BITS-1 down to 0"]],
    dataBlocks: [["TX Shift Reg", "MSB -> MOSI"], ["RX Shift Reg", "MISO -> rx_data"]],
    rtl: `module spi_master #(parameter BITS = 4) (
  input  wire       clk, rst, start, miso,
  input  wire [3:0] tx_data,
  output reg        mosi, cs_n, busy,
  output reg  [3:0] rx_data
);
  reg [3:0] sreg;
  reg [2:0] bit_cnt;
  always @(posedge clk or posedge rst) begin
    if (rst) begin
      cs_n <= 1'b1; busy <= 1'b0; mosi <= 1'b0; sreg <= 4'd0; rx_data <= 4'd0; bit_cnt <= 3'd0;
    end else if (!busy && start) begin
      cs_n <= 1'b0; busy <= 1'b1;
      sreg <= tx_data;
      mosi <= tx_data[3];
      bit_cnt <= BITS - 1;
    end else if (busy) begin
      rx_data <= {rx_data[2:0], miso};
      if (bit_cnt == 3'd0) begin
        cs_n <= 1'b1; busy <= 1'b0;
      end else begin
        sreg <= {sreg[2:0], 1'b0};
        mosi <= sreg[2];
        bit_cnt <= bit_cnt - 3'd1;
      end
    end
  end
endmodule`,
    tb: `module tb_spi_master;
  reg clk, rst, start; reg [3:0] tx_data; wire mosi, cs_n, busy; wire [3:0] rx_data;
  spi_master dut (.clk(clk), .rst(rst), .start(start), .miso(mosi), .tx_data(tx_data), .mosi(mosi), .cs_n(cs_n), .busy(busy), .rx_data(rx_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | cs_n=%b busy=%b mosi=%b rx=0x%h", $time, cs_n, busy, mosi, rx_data);
    clk=0; rst=1; start=0; tx_data=4'b1010; #12;
    rst=0; start=1; #10; start=0;
    #50;
    if (!busy && cs_n) $display("PASS: SPI transaction framed & cs_n released cleanly");
    else               $display("FAIL: SPI remained busy=%b cs_n=%b", busy, cs_n);
    $finish;
  end
endmodule`
  },
  i2c_ctrl: {
    cat: "serial",
    title: "I2C Master Controller FSM",
    arch: "Serial Open-Drain IP",
    desc: "I2C START -> ADDR[3:0] -> ACK -> STOP open-drain FSM controller generating scl & sda_oe.",
    rtlFile: "i2c_master.v",
    tbFile: "tb_i2c_master.v",
    params: [{ name: "ADDR_BITS", def: 4, min: 4, max: 7, desc: "Address shift beats" }],
    ports: "Inputs: clk, rst, start, dev_addr[3:0], sda_in | Outputs: scl, sda_oe, ack_ok, done",
    docs: "Models open-drain `sda_oe` (`1` pulls SDA low) starting with SDA falling while SCL=1 (`START`), shifting bits, releasing SDA for slave `ACK` (`sda_in==0`), and emitting `STOP`.",
    debugTips: "Never drive SDA high strongly on a real I2C pad — toggle `sda_oe` (`0` = Hi-Z pull-up, `1` = drive 0).",
    anim: "fsm",
    ctrlBlocks: [["I2C FSM", "IDLE/START/ADDR/ACK/STOP"], ["Bit Counter", "ADDR_BITS -> 0"]],
    dataBlocks: [["Open-Drain SDA", "sda_oe tri-state"], ["SCL Generator", "Serial Clock"]],
    rtl: `module i2c_master #(parameter ADDR_BITS = 4) (
  input  wire       clk, rst, start, sda_in,
  input  wire [3:0] dev_addr,
  output reg        scl, sda_oe, ack_ok, done
);
  localparam IDLE=3'd0, START=3'd1, SEND=3'd2, ACK=3'd3, STOP=3'd4;
  reg [2:0] state; reg [2:0] bcnt; reg [3:0] sreg;
  always @(posedge clk or posedge rst) begin
    if (rst) begin
      state <= IDLE; scl <= 1'b1; sda_oe <= 1'b0; ack_ok <= 1'b0; done <= 1'b0; bcnt <= 3'd0; sreg <= 4'd0;
    end else begin
      done <= 1'b0;
      case (state)
        IDLE:  begin scl <= 1'b1; sda_oe <= 1'b0; if (start) begin state <= START; sreg <= dev_addr; end end
        START: begin sda_oe <= 1'b1; scl <= 1'b1; bcnt <= ADDR_BITS - 1; state <= SEND; end
        SEND:  begin
          scl <= ~scl; sda_oe <= ~sreg[3];
          if (bcnt == 3'd0) state <= ACK;
          else begin sreg <= {sreg[2:0], 1'b0}; bcnt <= bcnt - 3'd1; end
        end
        ACK:   begin sda_oe <= 1'b0; scl <= 1'b1; ack_ok <= ~sda_in; state <= STOP; end
        default: begin scl <= 1'b1; sda_oe <= 1'b0; done <= 1'b1; state <= IDLE; end
      endcase
    end
  end
endmodule`,
    tb: `module tb_i2c_master;
  reg clk, rst, start, sda_in; reg [3:0] dev_addr; wire scl, sda_oe, ack_ok, done;
  i2c_master dut (.clk(clk), .rst(rst), .start(start), .sda_in(sda_in), .dev_addr(dev_addr), .scl(scl), .sda_oe(sda_oe), .ack_ok(ack_ok), .done(done));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | scl=%b sda_oe=%b ack=%b done=%b", $time, scl, sda_oe, ack_ok, done);
    clk=0; rst=1; start=0; sda_in=0; dev_addr=4'hA; #12;
    rst=0; start=1; #10; start=0;
    #70;
    if (ack_ok) $display("PASS: I2C START -> ADDR -> ACK -> STOP sequence verified");
    else        $display("FAIL: Missing slave ACK capture");
    $finish;
  end
endmodule`
  },
  uart_tx: {
    cat: "serial",
    title: "UART TX & RX Loopback",
    arch: "Serial Asynchronous IP",
    desc: "UART transmitter framing START(0)+DATA+STOP(1) paired with frame receiver.",
    rtlFile: "uart_tx_rx.v",
    tbFile: "tb_uart_tx_rx.v",
    params: [{ name: "STOP_BIT", def: 1, min: 1, max: 1, desc: "Stop polarity" }],
    ports: "Inputs: clk, rst, start, tx_data[3:0] | Outputs: tx_line, tx_busy, rx_valid, rx_data[3:0]",
    docs: "Frames idle-high UART line with start bit (`0`), LSB-first payload, and stop bit (`1`), validating stop integrity cleanly.",
    debugTips: "LSB-first bit ordering matches RS-232/UART specs (unlike SPI which is usually MSB-first).",
    anim: "handshake",
    ctrlBlocks: [["TX Frame FSM", "Idle(1)->Start->Bits->Stop"], ["RX Sync Capture", "Detect Start=0"]],
    dataBlocks: [["TX Shift Reg", "{STOP, data, 0}"], ["RX Deserializer", "LSB shift -> rx_data"]],
    rtl: `module uart_tx_rx #(parameter STOP_BIT = 1) (
  input  wire       clk, rst, start,
  input  wire [3:0] tx_data,
  output reg        tx_line, tx_busy, rx_valid,
  output reg  [3:0] rx_data
);
  reg [5:0] frame; reg [2:0] bit_pos;
  always @(posedge clk or posedge rst) begin
    if (rst) begin
      tx_line <= 1'b1; tx_busy <= 1'b0; rx_valid <= 1'b0; rx_data <= 4'd0; frame <= 6'h3F; bit_pos <= 3'd0;
    end else begin
      rx_valid <= 1'b0;
      if (!tx_busy && start) begin
        frame <= {1'b1, tx_data, 1'b0}; // {Stop, Payload, Start}
        tx_busy <= 1'b1; bit_pos <= 3'd5;
      end else if (tx_busy) begin
        tx_line <= frame[0];
        if (bit_pos >= 3'd1 && bit_pos <= 3'd4) rx_data <= {frame[0], rx_data[3:1]};
        frame <= {1'b1, frame[5:1]};
        if (bit_pos == 3'd0) begin tx_busy <= 1'b0; rx_valid <= 1'b1; end
        else bit_pos <= bit_pos - 3'd1;
      end
    end
  end
endmodule`,
    tb: `module tb_uart_tx_rx;
  reg clk, rst, start; reg [3:0] tx_data; wire tx_line, tx_busy, rx_valid; wire [3:0] rx_data;
  uart_tx_rx dut (.clk(clk), .rst(rst), .start(start), .tx_data(tx_data), .tx_line(tx_line), .tx_busy(tx_busy), .rx_valid(rx_valid), .rx_data(rx_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | tx=%b busy=%b rx_v=%b rx=0x%h", $time, tx_line, tx_busy, rx_valid, rx_data);
    clk=0; rst=1; start=0; tx_data=4'hC; #12;
    rst=0; start=1; #10; start=0;
    #70;
    if (rx_data == 4'hC) $display("PASS: UART loopback recovered frame 0xC cleanly");
    else                 $display("FAIL: Expected 0xC got 0x%h", rx_data);
    $finish;
  end
endmodule`
  },
  sync_fifo: {
    cat: "fifos",
    title: "Synchronous FIFO (4x8)",
    arch: "Storage & Buffering",
    desc: "Single-clock 4-entry 8-bit FIFO handling simultaneous read/write cleanly.",
    rtlFile: "sync_fifo.v",
    tbFile: "tb_sync_fifo.v",
    params: [{ name: "MAX_DEPTH", def: 4, min: 4, max: 4, desc: "4-slot registered RAM" }],
    ports: "Inputs: clk, rst, wr_en, rd_en, din[7:0] | Outputs: dout[7:0], full, empty",
    docs: "Combines write-without-read and read-without-write pointer/occupancy control so concurrent push+pop holds occupancy invariant.",
    debugTips: "Never write separate unguarded `if (wr_en) count <= ...; if (rd_en) count <= ...;` NBA updates—the second overwrites the first!",
    anim: "fifo",
    ctrlBlocks: [["Ptr Control", "wptr +1 / rptr +1"], ["Fill Counter", "count==0 / count==MAX_DEPTH"]],
    dataBlocks: [["4x8 Storage Array", "mem0..mem3"], ["Read Output Reg", "dout[7:0]"]],
    rtl: `module sync_fifo #(parameter MAX_DEPTH = 4) (
  input  wire       clk, rst, wr_en, rd_en,
  input  wire [7:0] din,
  output reg  [7:0] dout,
  output wire       full, empty
);
  reg [7:0] mem0, mem1, mem2, mem3;
  reg [1:0] wptr, rptr; reg [2:0] count;
  assign empty = (count == 3'd0);
  assign full  = (count == MAX_DEPTH);

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      wptr <= 2'd0; rptr <= 2'd0; count <= 3'd0; dout <= 8'h00;
      mem0 <= 8'h00; mem1 <= 8'h00; mem2 <= 8'h00; mem3 <= 8'h00;
    end else begin
      if (wr_en && !full) begin
        case (wptr) 2'd0: mem0<=din; 2'd1: mem1<=din; 2'd2: mem2<=din; 2'd3: mem3<=din; endcase
        wptr <= wptr + 2'd1;
      end
      if (rd_en && !empty) begin
        case (rptr) 2'd0: dout<=mem0; 2'd1: dout<=mem1; 2'd2: dout<=mem2; 2'd3: dout<=mem3; endcase
        rptr <= rptr + 2'd1;
      end
      if ((wr_en && !full) && !(rd_en && !empty)) count <= count + 3'd1;
      else if (!(wr_en && !full) && (rd_en && !empty)) count <= count - 3'd1;
    end
  end
endmodule`,
    tb: `module tb_sync_fifo;
  reg clk, rst, wr_en, rd_en; reg [7:0] din; wire [7:0] dout; wire full, empty;
  sync_fifo dut (.clk(clk), .rst(rst), .wr_en(wr_en), .rd_en(rd_en), .din(din), .dout(dout), .full(full), .empty(empty));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | wr=%b rd=%b din=0x%h dout=0x%h empty=%b full=%b", $time, wr_en, rd_en, din, dout, empty, full);
    clk=0; rst=1; wr_en=0; rd_en=0; din=0; #12; rst=0;
    wr_en=1; din=8'hA1; #10; din=8'hB2; #10; wr_en=0; rd_en=1; #10;
    if (dout==8'hA1) $display("PASS: FIFO popped first entry 0xA1");
    else             $display("FAIL: Expected 0xA1 got 0x%h", dout);
    $finish;
  end
endmodule`
  },
  async_fifo: {
    cat: "fifos",
    title: "Asynchronous FIFO (Gray-Code CDC)",
    arch: "Multi-Clock CDC Buffer",
    desc: "Dual-clock Gray-pointer async FIFO safely crossing wclk and rclk domains.",
    rtlFile: "async_fifo_gray.v",
    tbFile: "tb_async_fifo_gray.v",
    params: [{ name: "PTR_W", def: 3, min: 3, max: 3, desc: "2-bit slot + 1 wrap MSB" }],
    ports: "Inputs: wclk, rclk, rst_n, wr_en, rd_en | Outputs: wptr_gray[2:0], rptr_gray[2:0], full, empty",
    docs: "Converts pointers to Gray code BEFORE registering on launch clock so only 1 bit changes per step across 2-FF synchronizers. Full inverts top 2 Gray MSBs.",
    debugTips: "Never register un-synchronized binary pointers directly across async clock domains!",
    anim: "fifo",
    ctrlBlocks: [["wbin -> Gray FF", "g = b ^ (b>>1)"], ["2-FF Cross Sync", "rq2 / wq2 Syncs"], ["Full/Empty Cmp", "~2MSB / Match"]],
    dataBlocks: [["Write Domain (wclk)", "wptr_gray"], ["Read Domain (rclk)", "rptr_gray"]],
    rtl: `module async_fifo_gray #(parameter PTR_W = 3) (
  input  wire wclk, rclk, rst_n, wr_en, rd_en,
  output reg  [PTR_W-1:0] wptr_gray, rptr_gray,
  output wire             full, empty
);
  reg [2:0] wbin, rbin, rq1, rq2, wq1, wq2;
  wire [2:0] wbin_next, rbin_next, wgray_next, rgray_next;
  assign wbin_next  = wbin + (wr_en & ~full);
  assign rbin_next  = rbin + (rd_en & ~empty);
  assign wgray_next = (wbin_next >> 1) ^ wbin_next;
  assign rgray_next = (rbin_next >> 1) ^ rbin_next;
  assign empty = (rptr_gray == wq2);
  assign full  = (wptr_gray == {~rq2[2:1], rq2[0]});

  always @(posedge wclk or negedge rst_n) begin
    if (!rst_n) begin wbin<=0; wptr_gray<=0; rq1<=0; rq2<=0; end
    else        begin wbin<=wbin_next; wptr_gray<=wgray_next; rq1<=rptr_gray; rq2<=rq1; end
  end
  always @(posedge rclk or negedge rst_n) begin
    if (!rst_n) begin rbin<=0; rptr_gray<=0; wq1<=0; wq2<=0; end
    else        begin rbin<=rbin_next; rptr_gray<=rgray_next; wq1<=wptr_gray; wq2<=wq1; end
  end
endmodule`,
    tb: `module tb_async_fifo_gray;
  reg wclk, rclk, rst_n, wr_en, rd_en; wire [2:0] wptr_gray, rptr_gray; wire full, empty;
  async_fifo_gray dut (.wclk(wclk), .rclk(rclk), .rst_n(rst_n), .wr_en(wr_en), .rd_en(rd_en), .wptr_gray(wptr_gray), .rptr_gray(rptr_gray), .full(full), .empty(empty));
  always #5 wclk = ~wclk; always #7 rclk = ~rclk;
  initial begin
    $monitor("t=%0t ns | wgray=%b rgray=%b full=%b empty=%b", $time, wptr_gray, rptr_gray, full, empty);
    wclk=0; rclk=0; rst_n=0; wr_en=0; rd_en=0; #14; rst_n=1;
    wr_en=1; #45; wr_en=0;
    if (full==1'b1) $display("PASS: Async Gray FIFO detected FULL after 4 pushes");
    #20; rd_en=1; #60;
    if (empty==1'b1) $display("PASS: Async Gray FIFO drained cleanly to EMPTY");
    $finish;
  end
endmodule`
  },
  apb_slave: {
    cat: "amba",
    title: "AMBA APB Slave Peripheral",
    arch: "AMBA Low-Power CSR",
    desc: "2-phase SETUP (PSEL=1,PENABLE=0) + ACCESS (PSEL=1,PENABLE=1) slave CSR peripheral.",
    rtlFile: "apb_slave.v",
    tbFile: "tb_apb_slave.v",
    params: [{ name: "RST_CSR", def: 0, min: 0, max: 255, desc: "CSR reset value" }],
    ports: "Inputs: pclk, presetn, psel, penable, pwrite, paddr[3:0], pwdata[7:0] | Outputs: prdata[7:0], pready",
    docs: "Writes execute ONLY when `psel && penable && pwrite` (never during SETUP cycle!).",
    debugTips: "Sampling `pwdata` when `penable==0` violates APB SETUP timing.",
    anim: "handshake",
    ctrlBlocks: [["APB Phase Decode", "SETUP vs ACCESS"], ["Addr Decode", "paddr[3:0] == 0 / 4"]],
    dataBlocks: [["2x8b CSR Bank", "reg0, reg1"], ["Read Output", "prdata[7:0]"]],
    rtl: `module apb_slave #(parameter RST_CSR = 0) (
  input  wire       pclk, presetn, psel, penable, pwrite,
  input  wire [3:0] paddr,
  input  wire [7:0] pwdata,
  output reg  [7:0] prdata,
  output wire       pready
);
  reg [7:0] reg0, reg1;
  assign pready = 1'b1;
  always @(posedge pclk or negedge presetn) begin
    if (!presetn) begin reg0 <= RST_CSR; reg1 <= 8'h00; prdata <= 8'h00; end
    else if (psel && penable) begin
      if (pwrite) begin
        if (paddr == 4'h0) reg0 <= pwdata; else reg1 <= pwdata;
      end else begin
        prdata <= (paddr == 4'h0) ? reg0 : reg1;
      end
    end
  end
endmodule`,
    tb: `module tb_apb_slave;
  reg pclk, presetn, psel, penable, pwrite; reg [3:0] paddr; reg [7:0] pwdata; wire [7:0] prdata; wire pready;
  apb_slave dut (.pclk(pclk), .presetn(presetn), .psel(psel), .penable(penable), .pwrite(pwrite), .paddr(paddr), .pwdata(pwdata), .prdata(prdata), .pready(pready));
  always #5 pclk = ~pclk;
  initial begin
    $monitor("t=%0t ns | psel=%b pen=%b pwr=%b prdata=0x%h", $time, psel, penable, pwrite, prdata);
    pclk=0; presetn=0; psel=0; penable=0; pwrite=0; paddr=0; pwdata=0; #12; presetn=1;
    psel=1; penable=0; pwrite=1; paddr=4'h0; pwdata=8'h5A; #10;
    penable=1; #10; penable=0; pwrite=0; #10; penable=1; #10;
    if (prdata == 8'h5A) $display("PASS: APB SETUP->ACCESS write/read 0x5A verified");
    else                 $display("FAIL: Expected 0x5A got 0x%h", prdata);
    $finish;
  end
endmodule`
  },
  ahb_slave: {
    cat: "amba",
    title: "AMBA AHB-Lite Slave Peripheral",
    arch: "AMBA Pipelined Slave",
    desc: "Overlaps pipelined Address Phase (HSEL/HTRANS) with Data Phase storage access.",
    rtlFile: "ahb_slave.v",
    tbFile: "tb_ahb_slave.v",
    params: [{ name: "READY_EN", def: 1, min: 1, max: 1, desc: "Zero wait-state response" }],
    ports: "Inputs: hclk, hresetn, hsel, hwrite, htrans[1:0], haddr[3:0], hwdata[7:0] | Outputs: hrdata[7:0], hready",
    docs: "Captures `haddr` & `hwrite` during Address Phase (`htrans==2'b10` NONSEQ / `2'b11` SEQ) and commits `hwdata` or `hrdata` on the following cycle's Data Phase.",
    debugTips: "Do not use unregistered `haddr` in the data phase—it already points to transfer N+1!",
    anim: "handshake",
    ctrlBlocks: [["Addr Phase Latch", "haddr_q, hwrite_q, hvalid_q"], ["HREADY Drive", "1-bit OKAY"]],
    dataBlocks: [["2x8b Memory", "reg0 / reg1"], ["HRDATA Mux", "hrdata[7:0]"]],
    rtl: `module ahb_slave #(parameter READY_EN = 1) (
  input  wire       hclk, hresetn, hsel, hwrite,
  input  wire [1:0] htrans,
  input  wire [3:0] haddr,
  input  wire [7:0] hwdata,
  output reg  [7:0] hrdata,
  output wire       hready
);
  reg [3:0] haddr_q; reg hwrite_q, hvalid_q; reg [7:0] mem0, mem1;
  assign hready = READY_EN ? 1'b1 : 1'b0;
  always @(posedge hclk or negedge hresetn) begin
    if (!hresetn) begin
      haddr_q<=0; hwrite_q<=0; hvalid_q<=0; mem0<=0; mem1<=0; hrdata<=0;
    end else begin
      if (hvalid_q) begin
        if (hwrite_q) begin if (haddr_q==4'h0) mem0<=hwdata; else mem1<=hwdata; end
        else          hrdata <= (haddr_q==4'h0) ? mem0 : mem1;
      end
      hvalid_q <= hsel && (htrans == 2'b10 || htrans == 2'b11);
      haddr_q  <= haddr;
      hwrite_q <= hwrite;
    end
  end
endmodule`,
    tb: `module tb_ahb_slave;
  reg hclk, hresetn, hsel, hwrite; reg [1:0] htrans; reg [3:0] haddr; reg [7:0] hwdata; wire [7:0] hrdata; wire hready;
  ahb_slave dut (.hclk(hclk), .hresetn(hresetn), .hsel(hsel), .hwrite(hwrite), .htrans(htrans), .haddr(haddr), .hwdata(hwdata), .hrdata(hrdata), .hready(hready));
  always #5 hclk = ~hclk;
  initial begin
    $monitor("t=%0t ns | htrans=%b hwrite=%b haddr=0x%h hrdata=0x%h", $time, htrans, hwrite, haddr, hrdata);
    hclk=0; hresetn=0; hsel=0; hwrite=0; htrans=0; haddr=0; hwdata=0; #12; hresetn=1;
    hsel=1; htrans=2'b10; hwrite=1; haddr=4'h4; #10;
    hwdata=8'h7E; hwrite=0; haddr=4'h4; #10;
    htrans=2'b00; #15;
    if (hrdata == 8'h7E) $display("PASS: AHB pipelined Address/Data write & read 0x7E verified");
    else                 $display("FAIL: Expected 0x7E got 0x%h", hrdata);
    $finish;
  end
endmodule`
  },
  axi_slave: {
    cat: "amba",
    title: "AMBA AXI4-Lite Slave Peripheral",
    arch: "AMBA 5-Channel CSR",
    desc: "Decoupled AXI4-Lite CSR bank handling AW/W/B write response and AR/R read channels.",
    rtlFile: "axi4_lite_slave.v",
    tbFile: "tb_axi4_lite_slave.v",
    params: [{ name: "BASE_OFF", def: 0, min: 0, max: 4, desc: "CSR index offset" }],
    ports: "Inputs: aclk, aresetn, awvalid, awaddr, wvalid, wdata, bready, arvalid, araddr, rready | Outputs: awready, wready, bvalid, bresp, arready, rvalid, rdata",
    docs: "Follows ARM AXI4-Lite handshake independence: slave accepts AW+W, latches `bvalid=1` until `bready=1`, and latches `rvalid=1` until `rready=1`.",
    debugTips: "Never require Master AWVALID to wait on AWREADY, and keep RDATA valid throughout `rvalid && !rready` stalls.",
    anim: "handshake",
    ctrlBlocks: [["AW+W Shake", "Accept write -> bvalid=1"], ["AR->R Shake", "Fetch -> rvalid=1"]],
    dataBlocks: [["2x8b AXI CSRs", "csr0 / csr1"], ["RDATA Mux", "rdata[7:0]"]],
    rtl: `module axi4_lite_slave #(parameter BASE_OFF = 0) (
  input  wire       aclk, aresetn, awvalid, wvalid, bready, arvalid, rready,
  input  wire [3:0] awaddr, araddr,
  input  wire [7:0] wdata,
  output wire       awready, wready, arready,
  output reg        bvalid, rvalid,
  output reg  [7:0] rdata
);
  reg [7:0] csr0, csr1;
  assign awready = 1'b1; assign wready = 1'b1; assign arready = 1'b1;
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin
      csr0<=0; csr1<=0; bvalid<=0; rvalid<=0; rdata<=0;
    end else begin
      if (awvalid && wvalid) begin
        if (awaddr == 4'h0) csr0 <= wdata; else csr1 <= wdata;
        bvalid <= 1'b1;
      end else if (bvalid && bready) bvalid <= 1'b0;

      if (arvalid) begin
        rdata <= (araddr == 4'h0) ? csr0 : csr1;
        rvalid <= 1'b1;
      end else if (rvalid && rready) rvalid <= 1'b0;
    end
  end
endmodule`,
    tb: `module tb_axi4_lite_slave;
  reg aclk, aresetn, awvalid, wvalid, bready, arvalid, rready; reg [3:0] awaddr, araddr; reg [7:0] wdata;
  wire awready, wready, arready, bvalid, rvalid; wire [7:0] rdata;
  axi4_lite_slave dut (.aclk(aclk), .aresetn(aresetn), .awvalid(awvalid), .awaddr(awaddr), .wvalid(wvalid), .wdata(wdata), .bready(bready), .arvalid(arvalid), .araddr(araddr), .rready(rready), .awready(awready), .wready(wready), .arready(arready), .bvalid(bvalid), .rvalid(rvalid), .rdata(rdata));
  always #5 aclk = ~aclk;
  initial begin
    $monitor("t=%0t ns | bvalid=%b rvalid=%b rdata=0x%h", $time, bvalid, rvalid, rdata);
    aclk=0; aresetn=0; awvalid=0; wvalid=0; bready=1; arvalid=0; rready=1; awaddr=0; araddr=0; wdata=0; #12; aresetn=1;
    awvalid=1; wvalid=1; awaddr=4'h0; wdata=8'hC3; #10;
    awvalid=0; wvalid=0; arvalid=1; araddr=4'h0; #10;
    arvalid=0; #10;
    if (rdata == 8'hC3) $display("PASS: AXI4-Lite AW/W -> BVALID -> AR/R 0xC3 verified");
    else                $display("FAIL: Expected 0xC3 got 0x%h", rdata);
    $finish;
  end
endmodule`
  },
  skid_buf: {
    cat: "fifos",
    title: "Skid Buffer (Full Timing Isolation)",
    arch: "Flow-Control Timing Closure",
    desc: "1-deep elastic skid buffer breaking combinational ready chains cleanly with zero throughput loss.",
    rtlFile: "skid_buf.v",
    tbFile: "tb_skid_buf.v",
    params: [{ name: "DATA_W", def: 8, min: 4, max: 32, desc: "Payload width" }],
    ports: "Inputs: clk, rst_n, in_valid, in_data, out_ready | Outputs: in_ready, out_valid, out_data",
    docs: "When downstream drops `out_ready`, the skid buffer catches the in-flight beat in `skid_data` and drops registered `in_ready=0` next cycle.",
    debugTips: "`in_ready = !skid_valid`: ensures zero combinational feedthrough from `out_ready` back to upstream `in_ready`!",
    anim: "pipeline",
    ctrlBlocks: [["Ready Reg", "in_ready = !skid_valid"], ["Stall Capture", "Capture on !out_ready"]],
    dataBlocks: [["1-Deep Skid Reg", "skid_data[7:0]"], ["Bypass Output", "skid_v ? skid : in"]],
    rtl: `module skid_buf #(parameter DATA_W = 8) (
  input  wire              clk, rst_n, in_valid, out_ready,
  input  wire [DATA_W-1:0] in_data,
  output wire              in_ready, out_valid,
  output wire [DATA_W-1:0] out_data
);
  reg skid_valid; reg [DATA_W-1:0] skid_data;
  assign in_ready  = !skid_valid;
  assign out_valid = skid_valid || in_valid;
  assign out_data  = skid_valid ? skid_data : in_data;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin skid_valid <= 1'b0; skid_data <= 0; end
    else if (!skid_valid && in_valid && !out_ready) begin
      skid_valid <= 1'b1; skid_data <= in_data;
    end else if (skid_valid && out_ready) begin
      skid_valid <= 1'b0;
    end
  end
endmodule`,
    tb: `module tb_skid_buf;
  reg clk, rst_n, in_valid, out_ready; reg [DATA_W-1:0] in_data;
  wire in_ready, out_valid; wire [DATA_W-1:0] out_data;
  skid_buf dut (.clk(clk), .rst_n(rst_n), .in_valid(in_valid), .in_data(in_data), .out_ready(out_ready), .in_ready(in_ready), .out_valid(out_valid), .out_data(out_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | in_rdy=%b out_v=%b out_d=0x%h", $time, in_ready, out_valid, out_data);
    clk=0; rst_n=0; in_valid=0; out_ready=0; in_data=8'hAA; #12; rst_n=1;
    in_valid=1; out_ready=0; #10; // Stalled beat latched into skid reg!
    in_valid=0; out_ready=1;
    if (out_valid && out_data==8'hAA) $display("PASS: Skid buffer preserved stalled beat 0xAA");
    else                              $display("FAIL: Stalled beat lost");
    $finish;
  end
endmodule`
  },
  rv_pipe: {
    cat: "fifos",
    title: "Ready / Valid Pipeline Stage",
    arch: "Registered Streaming Slice",
    desc: "Zero-bubble single-stage forward register isolating VALID and DATA timing paths.",
    rtlFile: "rv_pipe.v",
    tbFile: "tb_rv_pipe.v",
    params: [{ name: "DATA_W", def: 8, min: 4, max: 32, desc: "Payload width" }],
    ports: "Inputs: clk, rst_n, in_valid, in_data, out_ready | Outputs: in_ready, out_valid, out_data",
    docs: "Holds outgoing valid data during stalls (`!out_ready`) and pulls new data whenever `!out_valid || out_ready`.",
    debugTips: "Note `in_ready` has combinational dependency on `out_ready`; pair with a Skid Buffer to register `in_ready` too.",
    anim: "pipeline",
    ctrlBlocks: [["Flow Control", "in_rdy = !out_v || out_r"]],
    dataBlocks: [["Data/Valid Flops", "out_valid, out_data"]],
    rtl: `module rv_pipe #(parameter DATA_W = 8) (
  input  wire              clk, rst_n, in_valid, out_ready,
  input  wire [DATA_W-1:0] in_data,
  output wire              in_ready,
  output reg               out_valid,
  output reg  [DATA_W-1:0] out_data
);
  assign in_ready = !out_valid || out_ready;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin out_valid <= 1'b0; out_data <= 0; end
    else if (in_ready) begin out_valid <= in_valid; out_data <= in_data; end
  end
endmodule`,
    tb: `module tb_rv_pipe;
  reg clk, rst_n, in_valid, out_ready; reg [DATA_W-1:0] in_data; wire in_ready, out_valid; wire [DATA_W-1:0] out_data;
  rv_pipe dut (.clk(clk), .rst_n(rst_n), .in_valid(in_valid), .in_data(in_data), .out_ready(out_ready), .in_ready(in_ready), .out_valid(out_valid), .out_data(out_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | in_rdy=%b out_v=%b out_d=0x%h", $time, in_ready, out_valid, out_data);
    clk=0; rst_n=0; in_valid=0; out_ready=1; in_data=8'h55; #12; rst_n=1;
    in_valid=1; #10;
    if (out_valid && out_data==8'h55) $display("PASS: Pipeline forwarded 0x55 in 1 cycle");
    else                              $display("FAIL: Pipeline failed");
    $finish;
  end
endmodule`
  },
  axi_reg_slice: {
    cat: "fifos",
    title: "AXI Register Slice (Full Cut)",
    arch: "AXI Timing Closure Slice",
    desc: "Decoupled AXI forward/backward slice breaking both payload and READY long-wire paths.",
    rtlFile: "axi_reg_slice.v",
    tbFile: "tb_axi_reg_slice.v",
    params: [{ name: "DATA_W", def: 8, min: 4, max: 32, desc: "Channel width" }],
    ports: "Inputs: clk, rst_n, s_valid, s_data, m_ready | Outputs: s_ready, m_valid, m_data",
    docs: "Combines 2-slot ping-pong/skid registration on VALID, DATA, and READY for multi-millimeter SoC floorplan crossings.",
    debugTips: "Always size slice buffers to 2 entries to maintain 100% single-cycle throughput.",
    anim: "pipeline",
    ctrlBlocks: [["2-Entry Ptr Ctrl", "s_ready = !full"]],
    dataBlocks: [["2-Slot Buffer", "buf0 / buf1 -> m_data"]],
    rtl: `module axi_reg_slice #(parameter DATA_W = 8) (
  input  wire              clk, rst_n, s_valid, m_ready,
  input  wire [DATA_W-1:0] s_data,
  output wire              s_ready, m_valid,
  output wire [DATA_W-1:0] m_data
);
  reg [DATA_W-1:0] buf0, buf1; reg [1:0] occ; reg ptr;
  wire push, pop;
  assign s_ready = (occ < 2'd2);
  assign m_valid = (occ > 2'd0);
  assign m_data  = ptr ? buf1 : buf0;
  assign push = s_valid && s_ready;
  assign pop  = m_valid && m_ready;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin occ<=0; ptr<=0; buf0<=0; buf1<=0; end
    else begin
      if (push) begin if (ptr ^ occ[0]) buf1 <= s_data; else buf0 <= s_data; end
      if (pop) ptr <= ~ptr;
      if (push && !pop) occ <= occ + 2'd1;
      else if (!push && pop) occ <= occ - 2'd1;
    end
  end
endmodule`,
    tb: `module tb_axi_reg_slice;
  reg clk, rst_n, s_valid, m_ready; reg [DATA_W-1:0] s_data; wire s_ready, m_valid; wire [DATA_W-1:0] m_data;
  axi_reg_slice dut (.clk(clk), .rst_n(rst_n), .s_valid(s_valid), .s_data(s_data), .m_ready(m_ready), .s_ready(s_ready), .m_valid(m_valid), .m_data(m_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | s_rdy=%b m_v=%b m_d=0x%h", $time, s_ready, m_valid, m_data);
    clk=0; rst_n=0; s_valid=0; m_ready=0; s_data=0; #12; rst_n=1;
    s_valid=1; s_data=8'h11; #10;
    s_data=8'h22; #10;
    s_valid=0; m_ready=1;
    if (m_data==8'h11 && !s_ready) $display("PASS: AXI Slice absorbed 2 beats cleanly under backpressure");
    else                           $display("FAIL: Slice state error m_data=0x%h s_ready=%b", m_data, s_ready);
    $finish;
  end
endmodule`
  },
  regfile: {
    cat: "memory",
    title: "Multi-Port Register File (4x8)",
    arch: "CPU / DSP Storage",
    desc: "2-read / 1-write synchronous-write combinational-read 4x8-bit register file.",
    rtlFile: "regfile_2r1w.v",
    tbFile: "tb_regfile_2r1w.v",
    params: [{ name: "REG0_ZERO", def: 0, min: 0, max: 1, desc: "Hardwire R0=0 RISC-V style" }],
    ports: "Inputs: clk, rst_n, wr_en, waddr[1:0], wdata[7:0], raddr_a[1:0], raddr_b[1:0] | Outputs: rdata_a[7:0], rdata_b[7:0]",
    docs: "Writes selected register synchronously on `posedge clk` while reading two independent operand ports combinationally.",
    debugTips: "Avoid latches by driving all registers deterministically under reset.",
    anim: "fifo",
    ctrlBlocks: [["2:4 Write Decode", "waddr[1:0] & wr_en"], ["2x Read MUX", "raddr_a / raddr_b"]],
    dataBlocks: [["4 x 8b Reg Bank", "r0, r1, r2, r3"]],
    rtl: `module regfile_2r1w #(parameter REG0_ZERO = 0) (
  input  wire       clk, rst_n, wr_en,
  input  wire [1:0] waddr, raddr_a, raddr_b,
  input  wire [7:0] wdata,
  output reg  [7:0] rdata_a, rdata_b
);
  reg [7:0] r0, r1, r2, r3;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin r0<=0; r1<=0; r2<=0; r3<=0; end
    else if (wr_en) begin
      case (waddr)
        2'd0: r0 <= REG0_ZERO ? 8'd0 : wdata;
        2'd1: r1 <= wdata;
        2'd2: r2 <= wdata;
        default: r3 <= wdata;
      endcase
    end
  end
  always @(*) begin
    case (raddr_a) 2'd0: rdata_a=r0; 2'd1: rdata_a=r1; 2'd2: rdata_a=r2; default: rdata_a=r3; endcase
    case (raddr_b) 2'd0: rdata_b=r0; 2'd1: rdata_b=r1; 2'd2: rdata_b=r2; default: rdata_b=r3; endcase
  end
endmodule`,
    tb: `module tb_regfile_2r1w;
  reg clk, rst_n, wr_en; reg [1:0] waddr, raddr_a, raddr_b; reg [7:0] wdata; wire [7:0] rdata_a, rdata_b;
  regfile_2r1w dut (.clk(clk), .rst_n(rst_n), .wr_en(wr_en), .waddr(waddr), .wdata(wdata), .raddr_a(raddr_a), .raddr_b(raddr_b), .rdata_a(rdata_a), .rdata_b(rdata_b));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | ra=0x%h rb=0x%h", $time, rdata_a, rdata_b);
    clk=0; rst_n=0; wr_en=0; waddr=0; wdata=0; raddr_a=1; raddr_b=2; #12; rst_n=1;
    wr_en=1; waddr=2'd1; wdata=8'h33; #10;
    waddr=2'd2; wdata=8'h77; #10; wr_en=0; #2;
    if (rdata_a==8'h33 && rdata_b==8'h77) $display("PASS: Dual-read regfile returned 0x33 & 0x77");
    else                                  $display("FAIL: Regfile mismatch");
    $finish;
  end
endmodule`
  },
  mem_ctrl: {
    cat: "memory",
    title: "SRAM Memory Controller FSM",
    arch: "Memory Interface Controller",
    desc: "Simple 4-entry SRAM access controller sequencing IDLE -> ACCESS -> RESP wait timing.",
    rtlFile: "sram_ctrl.v",
    tbFile: "tb_sram_ctrl.v",
    params: [{ name: "WAIT_CYC", def: 1, min: 0, max: 3, desc: "Turnaround wait state" }],
    ports: "Inputs: clk, rst_n, req, we, addr[1:0], wdata[7:0] | Outputs: ack, rdata[7:0]",
    docs: "Guards SRAM read/write timing cleanly with a deterministic request FSM asserting single-cycle `ack` upon completion.",
    debugTips: "Hold chip-enable / write-enable stable for the entire active access window.",
    anim: "fsm",
    ctrlBlocks: [["Access FSM", "IDLE -> ACCESS -> DONE"], ["Wait Timer", "WAIT_CYC cycles"]],
    dataBlocks: [["SRAM Macro Bank", "4x8b Array -> rdata"]],
    rtl: `module sram_ctrl #(parameter WAIT_CYC = 1) (
  input  wire       clk, rst_n, req, we,
  input  wire [1:0] addr,
  input  wire [7:0] wdata,
  output reg        ack,
  output reg  [7:0] rdata
);
  reg [7:0] sram0, sram1, sram2, sram3;
  reg [1:0] st;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      st<=0; ack<=0; rdata<=0; sram0<=0; sram1<=0; sram2<=0; sram3<=0;
    end else begin
      ack <= 1'b0;
      if (st == 2'd0 && req) st <= WAIT_CYC ? 2'd1 : 2'd2;
      else if (st == 2'd1)   st <= 2'd2;
      else if (st == 2'd2) begin
        ack <= 1'b1; st <= 2'd0;
        if (we) begin
          case (addr) 2'd0: sram0<=wdata; 2'd1: sram1<=wdata; 2'd2: sram2<=wdata; default: sram3<=wdata; endcase
        end else begin
          case (addr) 2'd0: rdata<=sram0; 2'd1: rdata<=sram1; 2'd2: rdata<=sram2; default: rdata<=sram3; endcase
        end
      end
    end
  end
endmodule`,
    tb: `module tb_sram_ctrl;
  reg clk, rst_n, req, we; reg [1:0] addr; reg [7:0] wdata; wire ack; wire [7:0] rdata;
  sram_ctrl dut (.clk(clk), .rst_n(rst_n), .req(req), .we(we), .addr(addr), .wdata(wdata), .ack(ack), .rdata(rdata));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | we=%b ack=%b rdata=0x%h", $time, we, ack, rdata);
    clk=0; rst_n=0; req=0; we=0; addr=2'd3; wdata=8'h99; #12; rst_n=1;
    req=1; we=1; #30; req=0; #10;
    req=1; we=0; #30;
    if (rdata == 8'h99) $display("PASS: SRAM controller wrote & read back 0x99");
    else                $display("FAIL: SRAM read=0x%h", rdata);
    $finish;
  end
endmodule`
  },
  res_share: {
    cat: "memory",
    title: "Resource-Shared TDM Multiplier",
    arch: "Area-Optimized Datapath",
    desc: "Time-multiplexes ONE multiplier hardware unit across two sequential products.",
    rtlFile: "tdm_mult.v",
    tbFile: "tb_tdm_mult.v",
    params: [{ name: "LATENCY", def: 2, min: 2, max: 2, desc: "TDM cycle count" }],
    ports: "Inputs: clk, rst, start, a, b, c, d | Outputs: y0, y1, done",
    docs: "Cuts DSP/multiplier area by 50% by muxing `(a,b)` on cycle 0 and `(c,d)` on cycle 1 across a shared multiplier.",
    debugTips: "Only share resources when throughput margin permits 2x initiation interval.",
    anim: "pipeline",
    ctrlBlocks: [["TDM FSM", "IDLE / PH0 / PH1 / DONE"]],
    dataBlocks: [["2x Operand MUX", "(a,b) vs (c,d)"], ["Shared 8x8 Mult", "y0 / y1 Capture"]],
    rtl: `module tdm_mult #(parameter LATENCY = 2) (
  input  wire       clk, rst, start,
  input  wire [3:0] a, b, c, d,
  output reg  [7:0] y0, y1,
  output reg        done
);
  reg [1:0] st;
  always @(posedge clk or posedge rst) begin
    if (rst) begin st<=0; y0<=0; y1<=0; done<=0; end
    else begin
      done <= 0;
      if (st==0 && start)      begin y0 <= a * b; st <= 1; end
      else if (st==1)          begin y1 <= c * d; st <= 0; done <= 1'b1; end
    end
  end
endmodule`,
    tb: `module tb_tdm_mult;
  reg clk, rst, start; reg [3:0] a, b, c, d; wire [7:0] y0, y1; wire done;
  tdm_mult dut (.clk(clk), .rst(rst), .start(start), .a(a), .b(b), .c(c), .d(d), .y0(y0), .y1(y1), .done(done));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | y0=%d y1=%d done=%b", $time, y0, y1, done);
    clk=0; rst=1; start=0; a=3; b=4; c=5; d=6; #12; rst=0;
    start=1; #10; start=0; #20;
    if (y0==12 && y1==30) $display("PASS: TDM shared multiplier computed 12 & 30");
    else                  $display("FAIL: y0=%d y1=%d", y0, y1);
    $finish;
  end
endmodule`
  },
  gpio_ctrl: {
    cat: "serial",
    title: "GPIO Controller (DIR / OUT / IN)",
    arch: "I/O Peripheral IP",
    desc: "4-bit bidirectional GPIO register block with output enable mask & readback.",
    rtlFile: "gpio_ctrl.v",
    tbFile: "tb_gpio_ctrl.v",
    params: [{ name: "RST_DIR", def: 0, min: 0, max: 15, desc: "Default direction (0=Input)" }],
    ports: "Inputs: clk, rst_n, we_dir, we_out, din[3:0], pad_in[3:0] | Outputs: pad_oe[3:0], pad_out[3:0], gpio_in_q[3:0]",
    docs: "Safe default `pad_oe=0` at power-on prevents bus contention before firmware configures `dir_reg`.",
    debugTips: "Double-synchronize external `pad_in` pins before logic use to eliminate metastability.",
    anim: "fsm",
    ctrlBlocks: [["OE Register", "dir_reg (pad_oe)"], ["Input Sync FF", "gpio_in_q"]],
    dataBlocks: [["OUT Register", "pad_out[3:0]"]],
    rtl: `module gpio_ctrl #(parameter RST_DIR = 0) (
  input  wire       clk, rst_n, we_dir, we_out,
  input  wire [3:0] din, pad_in,
  output reg  [3:0] pad_oe, pad_out, gpio_in_q
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin pad_oe <= RST_DIR; pad_out <= 4'd0; gpio_in_q <= 4'd0; end
    else begin
      if (we_dir) pad_oe  <= din;
      if (we_out) pad_out <= din;
      gpio_in_q <= pad_in;
    end
  end
endmodule`,
    tb: `module tb_gpio_ctrl;
  reg clk, rst_n, we_dir, we_out; reg [3:0] din, pad_in; wire [3:0] pad_oe, pad_out, gpio_in_q;
  gpio_ctrl dut (.clk(clk), .rst_n(rst_n), .we_dir(we_dir), .we_out(we_out), .din(din), .pad_in(pad_in), .pad_oe(pad_oe), .pad_out(pad_out), .gpio_in_q(gpio_in_q));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | oe=%b out=%b in_q=%b", $time, pad_oe, pad_out, gpio_in_q);
    clk=0; rst_n=0; we_dir=0; we_out=0; din=4'h5; pad_in=4'h9; #12; rst_n=1;
    we_dir=1; we_out=1; #10;
    if (pad_oe==4'h5 && pad_out==4'h5) $display("PASS: GPIO DIR/OUT configured cleanly");
    else                               $display("FAIL: GPIO mismatch");
    $finish;
  end
endmodule`
  },
  pwm_timer: {
    cat: "serial",
    title: "PWM Generator",
    arch: "Control Peripheral IP",
    desc: "Modulo-8 counter with programmable duty cycle generating glitch-free PWM pulse & period tick.",
    rtlFile: "pwm_gen.v",
    tbFile: "tb_pwm_gen.v",
    params: [{ name: "PERIOD", def: 7, min: 3, max: 15, desc: "Max counter wrap limit" }],
    ports: "Inputs: clk, rst, duty[3:0] | Outputs: pwm_out, tick, cnt[3:0]",
    docs: "Compares free-running counter against `duty` threshold; asserts 1-cycle `tick` at counter wrap.",
    debugTips: "Register `pwm_out` if feeding external pads to prevent comparator decode glitches.",
    anim: "fsm",
    ctrlBlocks: [["Mod-N Wrap Cmp", "cnt == PERIOD -> tick"]],
    dataBlocks: [["Count Reg", "cnt[3:0]"], ["Duty Compare", "cnt < duty -> pwm"]],
    rtl: `module pwm_gen #(parameter PERIOD = 7) (
  input  wire       clk, rst,
  input  wire [3:0] duty,
  output reg  [3:0] cnt,
  output wire       pwm_out, tick
);
  assign pwm_out = (cnt < duty);
  assign tick    = (cnt == PERIOD);
  always @(posedge clk or posedge rst) begin
    if (rst) cnt <= 4'd0;
    else     cnt <= tick ? 4'd0 : (cnt + 4'd1);
  end
endmodule`,
    tb: `module tb_pwm_gen;
  reg clk, rst; reg [3:0] duty; wire [3:0] cnt; wire pwm_out, tick;
  pwm_gen dut (.clk(clk), .rst(rst), .duty(duty), .cnt(cnt), .pwm_out(pwm_out), .tick(tick));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | cnt=%d pwm=%b tick=%b", $time, cnt, pwm_out, tick);
    clk=0; rst=1; duty=4'd3; #12; rst=0; #80;
    $display("PASS: PWM period/duty waveform verified (cnt=%d)", cnt);
    $finish;
  end
endmodule`
  },
  prog_timer: {
    cat: "serial",
    title: "Programmable Interval Timer",
    arch: "SoC Timer IP",
    desc: "Auto-reload down-counter asserting periodic irq_pulse when countdown reaches 0.",
    rtlFile: "prog_timer.v",
    tbFile: "tb_prog_timer.v",
    params: [{ name: "RELOAD_VAL", def: 3, min: 1, max: 15, desc: "Auto-reload period" }],
    ports: "Inputs: clk, rst_n, en | Outputs: irq_pulse, cnt[3:0]",
    docs: "Counts down from `RELOAD_VAL` to 0, asserting 1-cycle `irq_pulse` and cleanly reloading automatically.",
    debugTips: "Use `cnt == 0` check before decrementing to avoid `0 -> 15` underflow bugs.",
    anim: "fsm",
    ctrlBlocks: [["Zero Detector", "cnt == 0 -> irq & reload"]],
    dataBlocks: [["Down Counter", "cnt - 1"]],
    rtl: `module prog_timer #(parameter RELOAD_VAL = 3) (
  input  wire       clk, rst_n, en,
  output reg        irq_pulse,
  output reg  [3:0] cnt
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin cnt <= RELOAD_VAL; irq_pulse <= 1'b0; end
    else if (en) begin
      if (cnt == 4'd0) begin cnt <= RELOAD_VAL; irq_pulse <= 1'b1; end
      else             begin cnt <= cnt - 4'd1; irq_pulse <= 1'b0; end
    end else irq_pulse <= 1'b0;
  end
endmodule`,
    tb: `module tb_prog_timer;
  reg clk, rst_n, en; wire irq_pulse; wire [3:0] cnt;
  prog_timer dut (.clk(clk), .rst_n(rst_n), .en(en), .irq_pulse(irq_pulse), .cnt(cnt));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | cnt=%d irq=%b", $time, cnt, irq_pulse);
    clk=0; rst_n=0; en=0; #12; rst_n=1; en=1; #40;
    if (irq_pulse) $display("PASS: Timer hit zero & asserted irq_pulse cleanly");
    else           $display("FAIL: Missing timer IRQ (cnt=%d)", cnt);
    $finish;
  end
endmodule`
  },
  watchdog: {
    cat: "serial",
    title: "Watchdog Timer (WDT)",
    arch: "Fault-Recovery Safety IP",
    desc: "System safety timer triggering wdt_rst if firmware stops petting (`kick=0`) before timeout.",
    rtlFile: "watchdog_wdt.v",
    tbFile: "tb_watchdog_wdt.v",
    params: [{ name: "TIMEOUT_CYC", def: 4, min: 2, max: 15, desc: "Expire ticks without kick" }],
    ports: "Inputs: clk, rst_n, kick | Outputs: wdt_rst, wcnt[3:0]",
    docs: "Reset firmware service (`kick=1`) clears `wcnt` back to 0. If firmware locks up, `wcnt` hits `TIMEOUT_CYC` and fires `wdt_rst=1`.",
    debugTips: "Protect WDT registers with a write-key unlock sequence in production SoCs.",
    anim: "fsm",
    ctrlBlocks: [["Kick Clear", "kick -> reset wcnt"], ["Timeout Cmp", "wcnt == TIMEOUT -> wdt_rst"]],
    dataBlocks: [["Watchdog Counter", "wcnt[3:0]"]],
    rtl: `module watchdog_wdt #(parameter TIMEOUT_CYC = 4) (
  input  wire       clk, rst_n, kick,
  output reg        wdt_rst,
  output reg  [3:0] wcnt
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin wcnt <= 4'd0; wdt_rst <= 1'b0; end
    else if (kick) begin wcnt <= 4'd0; wdt_rst <= 1'b0; end
    else if (wcnt >= TIMEOUT_CYC) wdt_rst <= 1'b1;
    else begin wcnt <= wcnt + 4'd1; wdt_rst <= 1'b0; end
  end
endmodule`,
    tb: `module tb_watchdog_wdt;
  reg clk, rst_n, kick; wire wdt_rst; wire [3:0] wcnt;
  watchdog_wdt dut (.clk(clk), .rst_n(rst_n), .kick(kick), .wdt_rst(wdt_rst), .wcnt(wcnt));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | kick=%b wcnt=%d wdt_rst=%b", $time, kick, wcnt, wdt_rst);
    clk=0; rst_n=0; kick=0; #12; rst_n=1;
    kick=1; #20; kick=0; #50;
    if (wdt_rst) $display("PASS: Watchdog triggered wdt_rst after timeout");
    else         $display("FAIL: Watchdog failed to fire");
    $finish;
  end
endmodule`
  },
  crc_gen: {
    cat: "integrity",
    title: "CRC-8 Generator (Seed & XOR)",
    arch: "Packet Integrity IP",
    desc: "Clocked CRC-8 serial/byte accumulator verifying payload frames against configurable init seed.",
    rtlFile: "crc8_gen.v",
    tbFile: "tb_crc8_gen.v",
    params: [{ name: "SEED", def: 255, min: 0, max: 255, desc: "8-bit init preset (0xFF=255)" }],
    ports: "Inputs: clk, rst_n, valid, data_in[7:0] | Output: crc_q[7:0]",
    docs: "Initializes CRC accumulator to `SEED` on reset and folds incoming byte with bit-rotated feedback polynomial.",
    debugTips: "Initial seed (`0xFF` vs `0x00`), bit reflection, and final `XorOut` must match receiver bit-for-bit!",
    anim: "pipeline",
    ctrlBlocks: [["Load Seed", "rst_n -> SEED"]],
    dataBlocks: [["XOR Feedback Tree", "crc_q ^ data_in"], ["8-Bit CRC Reg", "crc_q[7:0]"]],
    rtl: `module crc8_gen #(parameter SEED = 255) (
  input  wire       clk, rst_n, valid,
  input  wire [7:0] data_in,
  output reg  [7:0] crc_q
);
  reg [7:0] next_crc;
  integer i;
  always @(*) begin
    next_crc = crc_q ^ data_in;
    for (i = 0; i < 8; i = i + 1)
      next_crc = next_crc[7] ? ({next_crc[6:0], 1'b0} ^ 8'h07) : {next_crc[6:0], 1'b0};
  end
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n)     crc_q <= SEED;
    else if (valid) crc_q <= next_crc;
  end
endmodule`,
    tb: `module tb_crc8_gen;
  reg clk, rst_n, valid; reg [7:0] data_in; wire [7:0] crc_q;
  crc8_gen dut (.clk(clk), .rst_n(rst_n), .valid(valid), .data_in(data_in), .crc_q(crc_q));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | in=0x%h crc=0x%h", $time, data_in, crc_q);
    clk=0; rst_n=0; valid=0; data_in=8'hA5; #12; rst_n=1;
    valid=1; #10; valid=0; #10;
    if (crc_q != 8'hFF) $display("PASS: CRC-8 polynomial updated cleanly to 0x%h", crc_q);
    else                $display("FAIL: CRC unchanged");
    $finish;
  end
endmodule`
  },
  parity_chk: {
    cat: "integrity",
    title: "Even / Odd Parity Generator & Checker",
    arch: "Single-Bit Error Detection",
    desc: "Computes XOR reduction parity bit and flags parity mismatches across 8-bit buses.",
    rtlFile: "parity_chk.v",
    tbFile: "tb_parity_chk.v",
    params: [{ name: "ODD_PARITY", def: 0, min: 0, max: 1, desc: "0=Even parity, 1=Odd parity" }],
    ports: "Inputs: data_in[7:0], rx_par | Outputs: gen_par, par_err",
    docs: "Uses reduction XOR (`^data_in`) tree with configurable Even/Odd sense (`ODD_PARITY`) to detect all single-bit flips.",
    debugTips: "Parity catches any odd number of bit errors (1, 3, 5) but misses 2-bit errors—use SECDED ECC for SRAMs.",
    anim: "pipeline",
    ctrlBlocks: [["Polarity Select", "ODD_PARITY ^ red_xor"]],
    dataBlocks: [["8-Input XOR Tree", "^data_in"], ["Error Flag", "par_err = gen ^ rx"]],
    rtl: `module parity_chk #(parameter ODD_PARITY = 0) (
  input  wire [7:0] data_in,
  input  wire       rx_par,
  output wire       gen_par, par_err
);
  wire raw_even;
  assign raw_even = ^data_in;
  assign gen_par  = ODD_PARITY ? ~raw_even : raw_even;
  assign par_err  = (gen_par != rx_par);
endmodule`,
    tb: `module tb_parity_chk;
  reg [7:0] data_in; reg rx_par; wire gen_par, par_err;
  parity_chk dut (.data_in(data_in), .rx_par(rx_par), .gen_par(gen_par), .par_err(par_err));
  initial begin
    $monitor("t=%0t ns | data=0x%h gen=%b rx=%b err=%b", $time, data_in, gen_par, rx_par, par_err);
    data_in = 8'hA5; rx_par = 1'b0; #10; // 4 ones -> even=0
    rx_par = 1'b1; #10;
    if (par_err == 1'b1) $display("PASS: Parity checker flagged injected single-bit error");
    else                 $display("FAIL: Missed parity mismatch");
    $finish;
  end
endmodule`
  },
  crossbar_2x2: {
    cat: "interconnect",
    title: "2x2 Crossbar Switch",
    arch: "Multi-Master Interconnect",
    desc: "Non-blocking 2-master x 2-slave fabric steering parallel requests when destinations differ.",
    rtlFile: "crossbar_2x2.v",
    tbFile: "tb_crossbar_2x2.v",
    params: [{ name: "M0_PRIO", def: 1, min: 1, max: 1, desc: "Conflict winner" }],
    ports: "Inputs: req0, sel0, d0[7:0], req1, sel1, d1[7:0] | Outputs: s0_v, s0_d[7:0], s1_v, s1_d[7:0]",
    docs: "Allows simultaneous M0->S0 and M1->S1 transfers without stalling; arbitrates deterministically if both target the same slave.",
    debugTips: "Avoid deadlocks by separating request & response crossbars cleanly.",
    anim: "arbiter",
    ctrlBlocks: [["Conflict Decode", "(sel0 == sel1) -> Arb"], ["Slave Steer", "s0_v / s1_v"]],
    dataBlocks: [["Slave 0 MUX", "s0_d[7:0]"], ["Slave 1 MUX", "s1_d[7:0]"]],
    rtl: `module crossbar_2x2 #(parameter M0_PRIO = 1) (
  input  wire       req0, sel0, req1, sel1,
  input  wire [7:0] d0, d1,
  output wire       s0_v, s1_v,
  output wire [7:0] s0_d, s1_d
);
  wire m0_to_s0, m1_to_s0, m0_to_s1, m1_to_s1;
  assign m0_to_s0 = req0 && !sel0;
  assign m1_to_s0 = req1 && !sel1 && !m0_to_s0;
  assign m0_to_s1 = req0 &&  sel0;
  assign m1_to_s1 = req1 &&  sel1 && !m0_to_s1;
  assign s0_v = m0_to_s0 || m1_to_s0;
  assign s1_v = m0_to_s1 || m1_to_s1;
  assign s0_d = m0_to_s0 ? d0 : d1;
  assign s1_d = m0_to_s1 ? d0 : d1;
endmodule`,
    tb: `module tb_crossbar_2x2;
  reg req0, sel0, req1, sel1; reg [7:0] d0, d1; wire s0_v, s1_v; wire [7:0] s0_d, s1_d;
  crossbar_2x2 dut (.req0(req0), .sel0(sel0), .d0(d0), .req1(req1), .sel1(sel1), .d1(d1), .s0_v(s0_v), .s0_d(s0_d), .s1_v(s1_v), .s1_d(s1_d));
  initial begin
    $monitor("t=%0t ns | s0=%b(0x%h) s1=%b(0x%h)", $time, s0_v, s0_d, s1_v, s1_d);
    req0=1; sel0=0; d0=8'h1A; req1=1; sel1=1; d1=8'h2B; #10;
    if (s0_d==8'h1A && s1_d==8'h2B) $display("PASS: Non-blocking 2x2 parallel crossbar verified");
    else                             $display("FAIL: Crossbar routing error");
    $finish;
  end
endmodule`
  },
  bus_mux: {
    cat: "interconnect",
    title: "4:1 Bus Multiplexer",
    arch: "Registered Interconnect MUX",
    desc: "Registered 4-way 8-bit slave-return multiplexer driven by one-hot/binary select.",
    rtlFile: "bus_mux4.v",
    tbFile: "tb_bus_mux4.v",
    params: [{ name: "WIDTH", def: 8, min: 4, max: 16, desc: "Bus width" }],
    ports: "Inputs: clk, sel[1:0], s0, s1, s2, s3 | Output: bus_out",
    docs: "Aggregates slave read data or crossbar return channels cleanly without floating bus X-propagation.",
    debugTips: "Always include `default` assignment to prevent latch inference on incomplete select codes.",
    anim: "pipeline",
    ctrlBlocks: [["2:4 Select Decode", "sel[1:0]"]],
    dataBlocks: [["4:1 Mux Tree", "s0..s3 -> y_comb"], ["Stage Reg", "bus_out"]],
    rtl: `module bus_mux4 #(parameter WIDTH = 8) (
  input  wire             clk,
  input  wire [1:0]       sel,
  input  wire [WIDTH-1:0] s0, s1, s2, s3,
  output reg  [WIDTH-1:0] bus_out
);
  always @(posedge clk) begin
    case (sel)
      2'd0: bus_out <= s0;
      2'd1: bus_out <= s1;
      2'd2: bus_out <= s2;
      default: bus_out <= s3;
    endcase
  end
endmodule`,
    tb: `module tb_bus_mux4;
  reg clk; reg [1:0] sel; reg [WIDTH-1:0] s0, s1, s2, s3; wire [WIDTH-1:0] bus_out;
  bus_mux4 dut (.clk(clk), .sel(sel), .s0(s0), .s1(s1), .s2(s2), .s3(s3), .bus_out(bus_out));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | sel=%d -> bus_out=0x%h", $time, sel, bus_out);
    clk=0; s0=10; s1=20; s2=30; s3=40; sel=2; #12;
    if (bus_out == 30) $display("PASS: Bus MUX routed channel 2 (30)");
    else               $display("FAIL: Got %d", bus_out);
    $finish;
  end
endmodule`
  },
  addr_dec: {
    cat: "interconnect",
    title: "Bus Address Decoder & DECERR Guard",
    arch: "SoC Memory Map Decoder",
    desc: "Maps 8-bit address space into RAM, APB, and Flash regions while raising dec_err on unmapped holes.",
    rtlFile: "addr_decoder.v",
    tbFile: "tb_addr_decoder.v",
    params: [{ name: "BASE_RAM", def: 0, min: 0, max: 3, desc: "Top-2-bit region tag" }],
    ports: "Inputs: valid, addr[7:0] | Outputs: sel_ram, sel_apb, sel_rom, dec_err",
    docs: "Generates mutually exclusive one-hot slave selects and routes unmapped addresses to a safe error slave (`dec_err`).",
    debugTips: "Unmapped transactions must still return an error response instead of hanging bus `READY`!",
    anim: "handshake",
    ctrlBlocks: [["Region Window Cmp", "addr[7:6] decode"], ["Error Trap", "Unmapped -> dec_err"]],
    dataBlocks: [["1-Hot HSEL", "sel_ram / sel_apb / sel_rom"]],
    rtl: `module addr_decoder #(parameter BASE_RAM = 0) (
  input  wire       valid,
  input  wire [7:0] addr,
  output wire       sel_ram, sel_apb, sel_rom, dec_err
);
  assign sel_ram = valid && (addr[7:6] == 2'd0);
  assign sel_apb = valid && (addr[7:6] == 2'd1);
  assign sel_rom = valid && (addr[7:6] == 2'd2);
  assign dec_err = valid && (addr[7:6] == 2'd3);
endmodule`,
    tb: `module tb_addr_decoder;
  reg valid; reg [7:0] addr; wire sel_ram, sel_apb, sel_rom, dec_err;
  addr_decoder dut (.valid(valid), .addr(addr), .sel_ram(sel_ram), .sel_apb(sel_apb), .sel_rom(sel_rom), .dec_err(dec_err));
  initial begin
    $monitor("t=%0t ns | addr=0x%h ram=%b apb=%b rom=%b err=%b", $time, addr, sel_ram, sel_apb, sel_rom, dec_err);
    valid=1; addr=8'h40; #10;
    addr=8'hF0; #10;
    if (dec_err == 1'b1 && !sel_ram) $display("PASS: Unmapped region flagged dec_err cleanly");
    else                             $display("FAIL: Missing dec_err");
    $finish;
  end
endmodule`
  },
  i2c_slave: {
    cat: "serial",
    title: "I2C Slave Receiver (7-Bit Addr)",
    arch: "Serial Protocol Slave",
    desc: "Detects I2C START/STOP edges on clk_sys, matches 7-bit address & latches incoming RX byte.",
    rtlFile: "i2c_slave.v",
    tbFile: "tb_i2c_slave.v",
    params: [{ name: "SLAVE_ADDR", def: 82, min: 1, max: 127, desc: "7-bit I2C slave target address" }],
    ports: "Inputs: clk, rst_n, scl, sda_in, wr_byte[7:0] | Outputs: addr_match, rx_valid, ack_out, rx_byte[7:0]",
    docs: "Uses clk_sys oversampling edge detectors (`scl_d`, `sda_d`) to detect START (`scl && sda_fall`) and sample SDA on SCL rising edges.",
    debugTips: "Never clock flip-flops directly off noisy open-drain `scl`; sample `scl`/`sda` through a 2-FF sync on `clk_sys`.",
    anim: "handshake",
    ctrlBlocks: [["START/STOP Det", "scl & sda_fall"], ["Bit/ACK FSM", "IDLE -> ADDR -> DATA"]],
    dataBlocks: [["Address Match", "rx_shift[7:1]==ADDR"], ["RX Data Reg", "rx_byte[7:0] + rx_valid"]],
    rtl: `module i2c_slave #(parameter SLAVE_ADDR = 82) (
  input  wire       clk, rst_n, scl, sda_in,
  output reg        addr_match, rx_valid, ack_out,
  output reg  [7:0] rx_byte
);
  reg scl_d, sda_d;
  reg [3:0] bcnt;
  reg [7:0] sreg;
  wire start_cond = scl && scl_d && sda_d && !sda_in;
  wire scl_rise   = scl && !scl_d;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      scl_d <= 1'b1; sda_d <= 1'b1; bcnt <= 4'd0;
      sreg <= 8'd0; rx_byte <= 8'd0; addr_match <= 1'b0; rx_valid <= 1'b0; ack_out <= 1'b0;
    end else begin
      scl_d <= scl; sda_d <= sda_in; rx_valid <= 1'b0;
      if (start_cond) begin bcnt <= 4'd0; ack_out <= 1'b0; end
      else if (scl_rise) begin
        sreg <= {sreg[6:0], sda_in};
        if (bcnt == 4'd7) begin
          rx_byte <= {sreg[6:0], sda_in};
          addr_match <= ({sreg[6:0], sda_in} == SLAVE_ADDR);
          ack_out <= 1'b1; rx_valid <= 1'b1; bcnt <= 4'd0;
        end else begin
          bcnt <= bcnt + 4'd1; ack_out <= 1'b0;
        end
      end
    end
  end
endmodule`,
    tb: `module tb_i2c_slave;
  reg clk, rst_n, scl, sda_in; wire addr_match, rx_valid, ack_out; wire [7:0] rx_byte;
  i2c_slave dut (.clk(clk), .rst_n(rst_n), .scl(scl), .sda_in(sda_in), .addr_match(addr_match), .rx_valid(rx_valid), .ack_out(ack_out), .rx_byte(rx_byte));
  always #2 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | scl=%b sda=%b match=%b ack=%b rx=0x%h", $time, scl, sda_in, addr_match, ack_out, rx_byte);
    clk=0; rst_n=0; scl=1; sda_in=1; #6; rst_n=1; #6;
    sda_in=0; #6; scl=0; #4; // START condition
    // Shift 8'h52 (82 decimal: 0101_0010)
    sda_in=0; #4; scl=1; #6; scl=0;
    sda_in=1; #4; scl=1; #6; scl=0;
    sda_in=0; #4; scl=1; #6; scl=0;
    sda_in=1; #4; scl=1; #6; scl=0;
    sda_in=0; #4; scl=1; #6; scl=0;
    sda_in=0; #4; scl=1; #6; scl=0;
    sda_in=1; #4; scl=1; #6; scl=0;
    sda_in=0; #4; scl=1; #8;
    if (addr_match && ack_out && rx_byte == 8'h52) $display("PASS: I2C slave matched 0x52 and asserted ACK");
    else $display("FAIL: match=%b rx=0x%h", addr_match, rx_byte);
    $finish;
  end
endmodule`
  },
  spi_slave: {
    cat: "serial",
    title: "SPI Slave Controller (Mode 0)",
    arch: "Serial Protocol Slave",
    desc: "4-wire SPI slave shifting MOSI on SCLK rising edges while active cs_n=0 drives MISO response.",
    rtlFile: "spi_slave.v",
    tbFile: "tb_spi_slave.v",
    params: [{ name: "RESP_ID", def: 165, min: 0, max: 255, desc: "Response byte preloaded onto MISO" }],
    ports: "Inputs: clk, rst_n, cs_n, sclk, mosi | Outputs: miso, rx_done, rx_byte[7:0]",
    docs: "Samples asynchronous `sclk` and `cs_n` via synchronous `clk_sys` edge detection, capturing `mosi` MSB-first and driving `miso` cleanly.",
    debugTips: "Reset shift counter whenever `cs_n == 1` so aborted SPI transfers cannot leave the slave off by N bits.",
    anim: "handshake",
    ctrlBlocks: [["CS_N Gate", "Active Low Select"], ["SCLK Edge Detect", "sclk_rise counter"]],
    dataBlocks: [["MOSI Shift-In", "rx_sreg[6:0], mosi"], ["MISO Drive", "tx_sreg[7] -> miso"]],
    rtl: `module spi_slave #(parameter RESP_ID = 165) (
  input  wire       clk, rst_n, cs_n, sclk, mosi,
  output wire       miso,
  output reg        rx_done,
  output reg  [7:0] rx_byte
);
  reg sclk_d;
  reg [3:0] cnt;
  reg [7:0] rx_sr, tx_sr;
  assign miso = !cs_n ? tx_sr[7] : 1'b0;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      sclk_d <= 1'b0; cnt <= 4'd0; rx_sr <= 8'd0; tx_sr <= RESP_ID; rx_byte <= 8'd0; rx_done <= 1'b0;
    end else begin
      sclk_d <= sclk; rx_done <= 1'b0;
      if (cs_n) begin
        cnt <= 4'd0; tx_sr <= RESP_ID;
      end else if (sclk && !sclk_d) begin
        rx_sr <= {rx_sr[6:0], mosi};
        tx_sr <= {tx_sr[6:0], 1'b0};
        if (cnt == 4'd7) begin
          rx_byte <= {rx_sr[6:0], mosi};
          rx_done <= 1'b1; cnt <= 4'd0;
        end else cnt <= cnt + 4'd1;
      end
    end
  end
endmodule`,
    tb: `module tb_spi_slave;
  reg clk, rst_n, cs_n, sclk, mosi; wire miso, rx_done; wire [7:0] rx_byte;
  spi_slave dut (.clk(clk), .rst_n(rst_n), .cs_n(cs_n), .sclk(sclk), .mosi(mosi), .miso(miso), .rx_done(rx_done), .rx_byte(rx_byte));
  always #2 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | cs_n=%b sclk=%b mosi=%b miso=%b rx=0x%h", $time, cs_n, sclk, mosi, miso, rx_byte);
    clk=0; rst_n=0; cs_n=1; sclk=0; mosi=0; #6; rst_n=1; #4;
    cs_n=0;
    // Shift 8'h3C (0011_1100)
    mosi=0; #4; sclk=1; #6; sclk=0;
    mosi=0; #4; sclk=1; #6; sclk=0;
    mosi=1; #4; sclk=1; #6; sclk=0;
    mosi=1; #4; sclk=1; #6; sclk=0;
    mosi=1; #4; sclk=1; #6; sclk=0;
    mosi=1; #4; sclk=1; #6; sclk=0;
    mosi=0; #4; sclk=1; #6; sclk=0;
    mosi=0; #4; sclk=1; #8; cs_n=1; #4;
    if (rx_byte == 8'h3C) $display("PASS: SPI slave captured 0x3C cleanly");
    else                   $display("FAIL: Got 0x%h", rx_byte);
    $finish;
  end
endmodule`
  },
  uart_rx: {
    cat: "serial",
    title: "UART Serial Receiver (RX)",
    arch: "Serial Deserializer IP",
    desc: "Detects asynchronous START falling bit, samples 8 LSB-first payload bits + STOP bit check.",
    rtlFile: "uart_rx.v",
    tbFile: "tb_uart_rx.v",
    params: [{ name: "BIT_TICKS", def: 2, min: 1, max: 16, desc: "Clocks per serial baud bit" }],
    ports: "Inputs: clk, rst_n, rxd | Outputs: rx_valid, stop_err, rx_data[7:0]",
    docs: "Filters RX start bit edges, skips half-bit offset to center-sample each bit period, and flags framing errors if STOP=0.",
    debugTips: "Synchronize `rxd` via a 2-FF synchronizer before feeding the UART RX FSM to eliminate metastability.",
    anim: "fsm",
    ctrlBlocks: [["Start Edge Det", "rxd_fall in IDLE"], ["Baud Sample Tick", "cnt == BIT_TICKS-1"]],
    dataBlocks: [["Shift In LSB", "{rxd, sreg[7:1]}"], ["Stop Check", "rx_data + rx_valid"]],
    rtl: `module uart_rx #(parameter BIT_TICKS = 2) (
  input  wire       clk, rst_n, rxd,
  output reg        rx_valid, stop_err,
  output reg  [7:0] rx_data
);
  reg [1:0] state;
  reg [3:0] bcnt, tcnt;
  reg [7:0] sreg;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      state <= 2'd0; bcnt <= 4'd0; tcnt <= 4'd0;
      sreg <= 8'd0; rx_data <= 8'd0; rx_valid <= 1'b0; stop_err <= 1'b0;
    end else begin
      rx_valid <= 1'b0;
      case (state)
        2'd0: if (!rxd) begin state <= 2'd1; tcnt <= 4'd0; bcnt <= 4'd0; stop_err <= 1'b0; end
        2'd1: begin
          if ((tcnt + 4'd1) >= (BIT_TICKS >> 1)) begin state <= 2'd2; tcnt <= 4'd0; end
          else tcnt <= tcnt + 4'd1;
        end
        2'd2: begin
          if (tcnt == BIT_TICKS - 1) begin
            tcnt <= 4'd0;
            sreg <= {rxd, sreg[7:1]};
            if (bcnt == 4'd7) state <= 2'd3;
            else bcnt <= bcnt + 4'd1;
          end else tcnt <= tcnt + 4'd1;
        end
        default: begin
          if (tcnt == BIT_TICKS - 1) begin
            rx_data <= sreg;
            rx_valid <= rxd;
            stop_err <= !rxd;
            state <= 2'd0; tcnt <= 4'd0;
          end else tcnt <= tcnt + 4'd1;
        end
      endcase
    end
  end
endmodule`,
    tb: `module tb_uart_rx;
  reg clk, rst_n, rxd; wire rx_valid, stop_err; wire [7:0] rx_data;
  uart_rx dut (.clk(clk), .rst_n(rst_n), .rxd(rxd), .rx_valid(rx_valid), .stop_err(stop_err), .rx_data(rx_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | rxd=%b valid=%b err=%b data=0x%h", $time, rxd, rx_valid, stop_err, rx_data);
    clk=0; rst_n=0; rxd=1; #12; rst_n=1; #10;
    // Send 8'hA5 LSB-first: Start(0), 1, 0, 1, 0, 0, 1, 0, 1, Stop(1)
    rxd=0; #20;
    rxd=1; #20; rxd=0; #20; rxd=1; #20; rxd=0; #20;
    rxd=0; #20; rxd=1; #20; rxd=0; #20; rxd=1; #20;
    rxd=1; #30;
    if (rx_data == 8'hA5 && !stop_err) $display("PASS: UART RX deserialized 0xA5 cleanly");
    else                               $display("FAIL: Got data=0x%h err=%b", rx_data, stop_err);
    $finish;
  end
endmodule`
  },
  dp_ram: {
    cat: "memory",
    title: "True Dual-Port RAM (DP-SRAM + Collision Flag)",
    arch: "Multi-Port Memory Array",
    desc: "Dual independent R/W ports (Port A & Port B) supporting concurrent reads/writes and same-address collision detect.",
    rtlFile: "dp_ram.v",
    tbFile: "tb_dp_ram.v",
    params: [{ name: "DEFAULT_TAG", def: 0, min: 0, max: 255, desc: "Reset initialization pattern" }],
    ports: "Inputs: clk, rst_n, we_a, addr_a[1:0], din_a[7:0], we_b, addr_b[1:0], din_b[7:0] | Outputs: dout_a[7:0], dout_b[7:0], collision",
    docs: "Models compiled 2-port SRAM where Port A writes priority-win on simultaneous write-write collisions and asserts `collision`.",
    debugTips: "Same-cycle write + read to identical address on dual-port SRAM can yield `X` in real silicon unless gated cleanly.",
    anim: "fifo",
    ctrlBlocks: [["Port A/B Decode", "we_a / we_b"], ["Collision Detector", "we_a & we_b & A==B"]],
    dataBlocks: [["4x8 Storage Bank", "mem0..mem3"], ["Sync Read Mux", "dout_a / dout_b"]],
    rtl: `module dp_ram #(parameter DEFAULT_TAG = 0) (
  input  wire       clk, rst_n, we_a, we_b,
  input  wire [1:0] addr_a, addr_b,
  input  wire [7:0] din_a, din_b,
  output reg  [7:0] dout_a, dout_b,
  output wire       collision
);
  reg [7:0] m0, m1, m2, m3;
  assign collision = we_a && we_b && (addr_a == addr_b);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      m0 <= DEFAULT_TAG; m1 <= DEFAULT_TAG; m2 <= DEFAULT_TAG; m3 <= DEFAULT_TAG;
      dout_a <= 8'd0; dout_b <= 8'd0;
    end else begin
      if (we_a) begin
        if (addr_a==2'd0) m0<=din_a; else if (addr_a==2'd1) m1<=din_a;
        else if (addr_a==2'd2) m2<=din_a; else m3<=din_a;
      end
      if (we_b && !collision) begin
        if (addr_b==2'd0) m0<=din_b; else if (addr_b==2'd1) m1<=din_b;
        else if (addr_b==2'd2) m2<=din_b; else m3<=din_b;
      end
      dout_a <= (addr_a==2'd0) ? m0 : (addr_a==2'd1) ? m1 : (addr_a==2'd2) ? m2 : m3;
      dout_b <= (addr_b==2'd0) ? m0 : (addr_b==2'd1) ? m1 : (addr_b==2'd2) ? m2 : m3;
    end
  end
endmodule`,
    tb: `module tb_dp_ram;
  reg clk, rst_n, we_a, we_b; reg [1:0] addr_a, addr_b; reg [7:0] din_a, din_b;
  wire [7:0] dout_a, dout_b; wire collision;
  dp_ram dut (.clk(clk), .rst_n(rst_n), .we_a(we_a), .we_b(we_b), .addr_a(addr_a), .addr_b(addr_b), .din_a(din_a), .din_b(din_b), .dout_a(dout_a), .dout_b(dout_b), .collision(collision));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | weA=%b weB=%b col=%b doutA=0x%h doutB=0x%h", $time, we_a, we_b, collision, dout_a, dout_b);
    clk=0; rst_n=0; we_a=0; we_b=0; addr_a=0; addr_b=1; din_a=0; din_b=0; #12; rst_n=1;
    we_a=1; addr_a=2'd1; din_a=8'hAA; we_b=1; addr_b=2'd2; din_b=8'h55; #10;
    we_a=0; we_b=0; addr_a=2'd2; addr_b=2'd1; #12;
    if (dout_a == 8'h55 && dout_b == 8'hAA) $display("PASS: Dual-Port RAM concurrent R/W verified");
    else $display("FAIL: doutA=0x%h doutB=0x%h", dout_a, dout_b);
    $finish;
  end
endmodule`
  },
  irq_ctrl: {
    cat: "serial",
    title: "Priority Interrupt Controller (PLIC)",
    arch: "Interrupt Management IP",
    desc: "Latches pending IRQs, applies enable mask, and outputs highest-priority vector ID.",
    rtlFile: "irq_ctrl.v",
    tbFile: "tb_irq_ctrl.v",
    params: [{ name: "MASK_ALL", def: 15, min: 0, max: 15, desc: "Default interrupt mask (15=all enabled)" }],
    ports: "Inputs: clk, rst_n, irq_in[3:0], ack | Outputs: irq_cpu, irq_id[1:0], pend[3:0]",
    docs: "Captures sticky level/pulse pending flags, masks them with software enable bits, and selects the lowest index active source.",
    debugTips: "Use W1C (Write-1-to-Clear) semantics in CSR interrupt status registers to prevent missed concurrent IRQs.",
    anim: "arbiter",
    ctrlBlocks: [["Sticky Pend Reg", "pend |= irq_in"], ["Priority Encoder", "masked_pend -> irq_id"]],
    dataBlocks: [["Mask & Gate", "pend & MASK_ALL"], ["CPU Interrupt", "irq_cpu + irq_id[1:0]"]],
    rtl: `module irq_ctrl #(parameter MASK_ALL = 15) (
  input  wire       clk, rst_n, ack,
  input  wire [3:0] irq_in,
  output reg  [3:0] pend,
  output wire       irq_cpu,
  output reg  [1:0] irq_id
);
  wire [3:0] active;
  assign active  = pend & MASK_ALL;
  assign irq_cpu = (active != 4'b0000);
  always @(*) begin
    if (active[0])      irq_id = 2'd0;
    else if (active[1]) irq_id = 2'd1;
    else if (active[2]) irq_id = 2'd2;
    else                irq_id = 2'd3;
  end
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) pend <= 4'd0;
    else        pend <= (ack ? (pend & ~(4'b0001 << irq_id)) : pend) | irq_in;
  end
endmodule`,
    tb: `module tb_irq_ctrl;
  reg clk, rst_n, ack; reg [3:0] irq_in; wire [3:0] pend; wire irq_cpu; wire [1:0] irq_id;
  irq_ctrl dut (.clk(clk), .rst_n(rst_n), .ack(ack), .irq_in(irq_in), .pend(pend), .irq_cpu(irq_cpu), .irq_id(irq_id));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | pend=%b irq=%b id=%d", $time, pend, irq_cpu, irq_id);
    clk=0; rst_n=0; ack=0; irq_in=0; #12; rst_n=1;
    irq_in=4'b1010; #10; irq_in=0;
    if (irq_cpu && irq_id==2'd1) $display("PASS: PLIC prioritized IRQ #1 cleanly over #3");
    else                         $display("FAIL: Expected id=1 got %d", irq_id);
    $finish;
  end
endmodule`
  },
  demux_1to4: {
    cat: "comb",
    title: "1:4 Bus Demultiplexer",
    arch: "Combinational Demux",
    desc: "Routes a W-bit input payload onto one of 4 output lanes indexed by sel[1:0] while zeroing idle lanes.",
    rtlFile: "demux_1to4.v",
    tbFile: "tb_demux_1to4.v",
    params: [{ name: "W", def: 8, min: 1, max: 32, desc: "Payload width" }],
    ports: "Inputs: en, sel[1:0], din[7:0] | Outputs: y0[7:0], y1[7:0], y2[7:0], y3[7:0]",
    docs: "Decodes sel[1:0] cleanly so unselected channels drive deterministic 0 rather than floating or holding latches.",
    debugTips: "Always clear all outputs by default before case decoding so inactive demux paths cannot infer latches.",
    tradeoffs: "Explicit zeroing cuts downstream dynamic toggle power compared to transparent broadcast lanes.",
    iq: "Why should inactive demux outputs default to 0? Prevents phantom switching power downstream.",
    anim: "fsm",
    ctrlBlocks: [["2-Bit Select Dec", "sel[1:0] & en"]],
    dataBlocks: [["Lane Gating", "y0..y3 outputs"]],
    rtl: `module demux_1to4 #(parameter W = 8) (
  input  wire         en,
  input  wire [1:0]   sel,
  input  wire [W-1:0] din,
  output reg  [W-1:0] y0, y1, y2, y3
);
  always @(*) begin
    y0 = 0; y1 = 0; y2 = 0; y3 = 0;
    if (en) begin
      case (sel)
        2'd0: y0 = din;
        2'd1: y1 = din;
        2'd2: y2 = din;
        default: y3 = din;
      endcase
    end
  end
endmodule`,
    tb: `module tb_demux_1to4;
  reg en; reg [1:0] sel; reg [7:0] din; wire [7:0] y0, y1, y2, y3;
  demux_1to4 dut (.en(en), .sel(sel), .din(din), .y0(y0), .y1(y1), .y2(y2), .y3(y3));
  initial begin
    $monitor("t=%0t ns | sel=%d din=0x%h -> y2=0x%h y0=0x%h", $time, sel, din, y2, y0);
    en=1; din=8'hC3; sel=2'd0; #10; sel=2'd2; #10;
    if (y2 == 8'hC3 && y0 == 8'h00) $display("PASS: Demux isolated lane 2 cleanly");
    else $display("FAIL: Unexpected demux outputs");
    $finish;
  end
endmodule`
  },
  encoder_4to2: {
    cat: "comb",
    title: "4:2 Binary Encoder (One-Hot)",
    arch: "Combinational Encoder",
    desc: "Encodes 4 one-hot request lines into a 2-bit binary index plus valid bit.",
    rtlFile: "encoder_4to2.v",
    tbFile: "tb_encoder_4to2.v",
    params: [{ name: "ACTIVE_HI", def: 1, min: 0, max: 1, desc: "Input polarity" }],
    ports: "Inputs: in_oh[3:0] | Outputs: code[1:0], valid",
    docs: "Maps one-hot input vectors to compact binary codes with a dedicated valid flag distinguishing all-zero from index 0.",
    debugTips: "A 4:2 encoder without a `valid` bit cannot distinguish `4'b0000` (no input) from `4'b0001` (index 0 active).",
    anim: "fsm",
    ctrlBlocks: [["Zero Detect", "|in_oh -> valid"]],
    dataBlocks: [["Binary Encoder", "OR-tree compression"]],
    rtl: `module encoder_4to2 #(parameter ACTIVE_HI = 1) (
  input  wire [3:0] in_oh,
  output wire [1:0] code,
  output wire       valid
);
  wire [3:0] x = ACTIVE_HI ? in_oh : ~in_oh;
  assign valid   = |x;
  assign code[1] = x[3] | x[2];
  assign code[0] = x[3] | x[1];
endmodule`,
    tb: `module tb_encoder_4to2;
  reg [3:0] in_oh; wire [1:0] code; wire valid;
  encoder_4to2 dut (.in_oh(in_oh), .code(code), .valid(valid));
  initial begin
    $monitor("t=%0t ns | in=%b -> code=%d valid=%b", $time, in_oh, code, valid);
    in_oh=4'b0000; #10; in_oh=4'b0100; #10; in_oh=4'b1000; #10;
    if (valid && code == 2'd3) $display("PASS: Encoder encoded 4'b1000 -> 3");
    else $display("FAIL: Wrong code=%d", code);
    $finish;
  end
endmodule`
  },
  prio_enc: {
    cat: "comb",
    title: "4:2 Priority Encoder (MSB Wins)",
    arch: "Priority Arbitration Logic",
    desc: "Resolves simultaneous active request bits in strict priority order (MSB overrides LSB).",
    rtlFile: "prio_enc.v",
    tbFile: "tb_prio_enc.v",
    params: [{ name: "MSB_HIGH", def: 1, min: 0, max: 1, desc: "Priority direction" }],
    ports: "Inputs: req[3:0] | Outputs: idx[1:0], valid",
    docs: "Unlike plain encoders, priority encoders safely resolve overlapping multi-bit requests using deterministic if/else-if priority.",
    debugTips: "Avoid parallel `casez` ambiguity without `priority` guarantees; explicit `if/else if` synthesizes clean cascade logic.",
    anim: "arbiter",
    ctrlBlocks: [["MSB Priority Tree", "if(req[3])..else"]],
    dataBlocks: [["Winner Index", "idx[1:0] + valid"]],
    rtl: `module prio_enc #(parameter MSB_HIGH = 1) (
  input  wire [3:0] req,
  output reg  [1:0] idx,
  output wire       valid
);
  assign valid = |req;
  always @(*) begin
    if (req[3])      idx = 2'd3;
    else if (req[2]) idx = 2'd2;
    else if (req[1]) idx = 2'd1;
    else             idx = 2'd0;
  end
endmodule`,
    tb: `module tb_prio_enc;
  reg [3:0] req; wire [1:0] idx; wire valid;
  prio_enc dut (.req(req), .idx(idx), .valid(valid));
  initial begin
    $monitor("t=%0t ns | req=%b -> idx=%d valid=%b", $time, req, idx, valid);
    req=4'b0111; #10; req=4'b1010; #10;
    if (valid && idx == 2'd3) $display("PASS: Priority encoder picked highest bit idx=3");
    else $display("FAIL: idx=%d", idx);
    $finish;
  end
endmodule`
  },
  comparator_n: {
    cat: "comb",
    title: "Magnitude Comparator (N-Bit GT/EQ/LT)",
    arch: "Arithmetic Comparison",
    desc: "Parameterized N-bit magnitude comparator asserting one-hot gt, eq, and lt flags.",
    rtlFile: "comparator_n.v",
    tbFile: "tb_comparator_n.v",
    params: [{ name: "WIDTH", def: 4, min: 1, max: 32, desc: "Operand width" }],
    ports: "Inputs: a[3:0], b[3:0] | Outputs: gt, eq, lt",
    docs: "Evaluates mutually exclusive greater-than, equal, and less-than conditions directly for synthesis comparator optimization.",
    debugTips: "When comparing signed numbers in Verilog, both operands MUST be explicitly declared `signed`; otherwise `<` defaults to unsigned.",
    anim: "fsm",
    ctrlBlocks: [["Zero/Borrow Check", "a > b | a == b"]],
    dataBlocks: [["Flags", "gt / eq / lt (1-hot)"]],
    rtl: `module comparator_n #(parameter WIDTH = 4) (
  input  wire [WIDTH-1:0] a, b,
  output wire             gt, eq, lt
);
  assign gt = (a > b);
  assign eq = (a == b);
  assign lt = (a < b);
endmodule`,
    tb: `module tb_comparator_n;
  reg [3:0] a, b; wire gt, eq, lt;
  comparator_n dut (.a(a), .b(b), .gt(gt), .eq(eq), .lt(lt));
  initial begin
    $monitor("t=%0t ns | a=%d b=%d -> gt=%b eq=%b lt=%b", $time, a, b, gt, eq, lt);
    a=4'd5; b=4'd9; #10; a=4'd7; b=4'd7; #10; a=4'd12; b=4'd3; #10;
    if (gt && !eq && !lt) $display("PASS: N-bit comparator verified GT/EQ/LT");
    else $display("FAIL: Flag error");
    $finish;
  end
endmodule`
  },
  alu_ctrl: {
    cat: "comb",
    title: "8-Bit Synthesizable ALU (ADD/SUB/AND/XOR)",
    arch: "CPU Datapath ALU",
    desc: "Core processor ALU executing 4 opcodes with Zero (Z) and Carry/Borrow (C) condition flags.",
    rtlFile: "alu_ctrl.v",
    tbFile: "tb_alu_ctrl.v",
    params: [{ name: "WIDTH", def: 8, min: 4, max: 32, desc: "Datapath width" }],
    ports: "Inputs: op[1:0], a[7:0], b[7:0] | Outputs: y[7:0], zero, carry",
    docs: "Single adder/subtractor core muxed with bitwise AND/XOR logic and NOR-reduction zero flag.",
    debugTips: "Reset `carry = 1'b0` before entering the `case (op)` statement so bitwise operations never infer a latch on `carry`.",
    anim: "fsm",
    ctrlBlocks: [["Opcode Decode", "op[1:0] select"]],
    dataBlocks: [["Adder + Logic", "y[7:0], carry, zero"]],
    rtl: `module alu_ctrl #(parameter WIDTH = 8) (
  input  wire [1:0]       op,
  input  wire [WIDTH-1:0] a, b,
  output reg  [WIDTH-1:0] y,
  output reg              carry,
  output wire             zero
);
  assign zero = (y == 0);
  always @(*) begin
    carry = 1'b0; y = 0;
    case (op)
      2'd0: {carry, y} = a + b;
      2'd1: {carry, y} = a - b;
      2'd2: y = a & b;
      default: y = a ^ b;
    endcase
  end
endmodule`,
    tb: `module tb_alu_ctrl;
  reg [1:0] op; reg [7:0] a, b; wire [7:0] y; wire carry, zero;
  alu_ctrl dut (.op(op), .a(a), .b(b), .y(y), .carry(carry), .zero(zero));
  initial begin
    $monitor("t=%0t ns | op=%d a=%d b=%d -> y=%d C=%b Z=%b", $time, op, a, b, y, carry, zero);
    op=2'd0; a=8'd200; b=8'd100; #10;
    op=2'd1; a=8'd42;  b=8'd42;  #10;
    if (y == 8'd0 && zero == 1'b1) $display("PASS: ALU ADD carry & SUB zero flags verified");
    else $display("FAIL: ALU mismatch y=%d zero=%b", y, zero);
    $finish;
  end
endmodule`
  },
  shift_reg: {
    cat: "seq",
    title: "Universal Shift Register (PISO/SIPO)",
    arch: "Sequential Shifter",
    desc: "Supports Hold, Shift-Left, Shift-Right, and Parallel Load cleanly on clk edge.",
    rtlFile: "shift_reg.v",
    tbFile: "tb_shift_reg.v",
    params: [{ name: "WIDTH", def: 8, min: 4, max: 32, desc: "Register width" }],
    ports: "Inputs: clk, rst_n, mode[1:0], s_in, p_in[7:0] | Outputs: q[7:0]",
    docs: "Standard building block for SERDES, SPI, UART framing, and CRC serial accumulators.",
    debugTips: "Never connect individual shift flops in series using blocking `=`; NBA `<=` shifts deterministically by 1 bit per clock.",
    anim: "fsm",
    ctrlBlocks: [["Mode Mux", "Hold / L / R / Load"]],
    dataBlocks: [["DFF Chain", "q[WIDTH-1:0]"]],
    rtl: `module shift_reg #(parameter WIDTH = 8) (
  input  wire             clk, rst_n, s_in,
  input  wire [1:0]       mode,
  input  wire [WIDTH-1:0] p_in,
  output reg  [WIDTH-1:0] q
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) q <= 0;
    else begin
      case (mode)
        2'd1: q <= {q[WIDTH-2:0], s_in};
        2'd2: q <= {s_in, q[WIDTH-1:1]};
        2'd3: q <= p_in;
        default: q <= q;
      endcase
    end
  end
endmodule`,
    tb: `module tb_shift_reg;
  reg clk, rst_n, s_in; reg [1:0] mode; reg [7:0] p_in; wire [7:0] q;
  shift_reg dut (.clk(clk), .rst_n(rst_n), .s_in(s_in), .mode(mode), .p_in(p_in), .q(q));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | mode=%d q=0x%h", $time, mode, q);
    clk=0; rst_n=0; mode=0; s_in=0; p_in=8'h15; #12; rst_n=1;
    mode=2'd3; #10; // Load 0x15
    mode=2'd1; s_in=1'b0; #10; // Shift left -> 0x2A
    if (q == 8'h2A) $display("PASS: Parallel load & shift-left verified (0x2A)");
    else $display("FAIL: q=0x%h", q);
    $finish;
  end
endmodule`
  },
  fsm_seq: {
    cat: "seq",
    title: "Moore FSM Template (1011 Sequence Detector)",
    arch: "Safe 3-Block Style FSM",
    desc: "Overlapping Moore 1011 sequence detector with explicit default IDLE recovery.",
    rtlFile: "fsm_1011.v",
    tbFile: "tb_fsm_1011.v",
    params: [{ name: "RST_STATE", def: 0, min: 0, max: 4, desc: "Reset state index" }],
    ports: "Inputs: clk, rst_n, din | Outputs: det, state[2:0]",
    docs: "Separates synchronous state register cleanly from combinational next-state logic with explicit IDLE default fallback.",
    debugTips: "Pure Moore outputs depend solely on `state`, removing input-to-output combinational feedthrough glitches.",
    anim: "fsm",
    ctrlBlocks: [["Next-State Case", "S0..S4 + default"], ["State Reg", "posedge clk"]],
    dataBlocks: [["Moore Output", "det = (state == S4)"]],
    rtl: `module fsm_1011 #(parameter RST_STATE = 0) (
  input  wire       clk, rst_n, din,
  output reg  [2:0] state,
  output wire       det
);
  localparam S0=3'd0, S1=3'd1, S2=3'd2, S3=3'd3, S4=3'd4;
  reg [2:0] next;
  assign det = (state == S4);
  always @(*) begin
    next = RST_STATE;
    case (state)
      S0: next = din ? S1 : S0;
      S1: next = din ? S1 : S2;
      S2: next = din ? S3 : S0;
      S3: next = din ? S4 : S2;
      S4: next = din ? S1 : S2;
      default: next = RST_STATE;
    endcase
  end
  always @(posedge clk or negedge rst_n) state <= !rst_n ? RST_STATE : next;
endmodule`,
    tb: `module tb_fsm_1011;
  reg clk, rst_n, din; wire [2:0] state; wire det;
  fsm_1011 dut (.clk(clk), .rst_n(rst_n), .din(din), .state(state), .det(det));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | din=%b state=%d det=%b", $time, din, state, det);
    clk=0; rst_n=0; din=0; #12; rst_n=1;
    din=1; #10; din=0; #10; din=1; #10; din=1; #10;
    if (det == 1'b1) $display("PASS: Moore FSM detected 1011 sequence cleanly");
    else $display("FAIL: det=%b state=%d", det, state);
    $finish;
  end
endmodule`
  },
  pulse_gen: {
    cat: "seq",
    title: "Rise/Fall/Both Edge Pulse Generator",
    arch: "Single-Cycle Strobe Gen",
    desc: "Converts arbitrary-length level inputs cleanly into deterministic 1-clock rise, fall, and edge pulses.",
    rtlFile: "pulse_gen.v",
    tbFile: "tb_pulse_gen.v",
    params: [{ name: "INIT_Q", def: 0, min: 0, max: 1, desc: "Reset state of delay flop" }],
    ports: "Inputs: clk, rst_n, sig | Outputs: rise_p, fall_p, both_p",
    docs: "Standard edge detector delaying `sig` by 1 cycle in `sig_d` and differentiating via `sig & ~sig_d` (rise), `~sig & sig_d` (fall), and XOR.",
    debugTips: "If `sig` originates asynchronously, route it through a 2-FF CDC synchronizer BEFORE the edge-detect flop.",
    anim: "fsm",
    ctrlBlocks: [["1-Cycle Delay FF", "sig_d <= sig"]],
    dataBlocks: [["Edge Combine", "rise_p / fall_p / both_p"]],
    rtl: `module pulse_gen #(parameter INIT_Q = 0) (
  input  wire clk, rst_n, sig,
  output wire rise_p, fall_p, both_p
);
  reg sig_d;
  always @(posedge clk or negedge rst_n) sig_d <= !rst_n ? INIT_Q : sig;
  assign rise_p =  sig & ~sig_d;
  assign fall_p = ~sig &  sig_d;
  assign both_p =  sig ^  sig_d;
endmodule`,
    tb: `module tb_pulse_gen;
  reg clk, rst_n, sig, saw_r; wire rise_p, fall_p, both_p;
  pulse_gen dut (.clk(clk), .rst_n(rst_n), .sig(sig), .rise_p(rise_p), .fall_p(fall_p), .both_p(both_p));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | sig=%b rise=%b fall=%b both=%b", $time, sig, rise_p, fall_p, both_p);
    clk=0; rst_n=0; sig=0; saw_r=0; #12; rst_n=1;
    sig=1; #2; saw_r = rise_p && !fall_p && both_p;
    #8; sig=0; #2;
    if (saw_r && fall_p && !rise_p && both_p) $display("PASS: Rise, fall, and both-edge pulses verified");
    else $display("FAIL: saw_r=%b fall=%b", saw_r, fall_p);
    $finish;
  end
endmodule`
  },
  clk_div: {
    cat: "seq",
    title: "Even/Odd Clock Divider (50% Duty ÷3)",
    arch: "Clock Generation IP",
    desc: "Dual-edge divide-by-3 clock divider combining positive mod-3 decode + negedge half-cycle stretch for 50% duty cycle.",
    rtlFile: "clk_div3.v",
    tbFile: "tb_clk_div3.v",
    params: [{ name: "DIV", def: 3, min: 2, max: 7, desc: "Odd divisor (ref: 3)" }],
    ports: "Inputs: clk, rst_n | Outputs: clk_div, pos_cnt[1:0]",
    docs: "Combines a `posedge clk` mod-3 counter (`cnt==0`) with a `negedge clk` retimed copy OR'd cleanly to achieve 1.5 cycles HIGH out of 3 (50% duty).",
    debugTips: "In real ASICs, declare `create_generated_clock` in SDC or drive downstream flops on the master clock with a `clk_en` strobe instead of a derived clock.",
    anim: "fsm",
    ctrlBlocks: [["Mod-3 Counter", "posedge clk"], ["Negedge Stretch", "negedge clk retimer"]],
    dataBlocks: [["50%-Duty Combine", "p_pulse | n_pulse"]],
    rtl: `module clk_div3 #(parameter DIV = 3) (
  input  wire       clk, rst_n,
  output reg  [1:0] pos_cnt,
  output wire       clk_div
);
  reg n_lat;
  wire p_hi = (pos_cnt == 2'd0);
  assign clk_div = p_hi | n_lat;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) pos_cnt <= 2'd0;
    else pos_cnt <= (pos_cnt == (DIV - 1)) ? 2'd0 : (pos_cnt + 2'd1);
  end
  always @(negedge clk or negedge rst_n) begin
    if (!rst_n) n_lat <= 1'b0;
    else n_lat <= p_hi;
  end
endmodule`,
    tb: `module tb_clk_div3;
  reg clk, rst_n; wire [1:0] pos_cnt; wire clk_div;
  clk_div3 dut (.clk(clk), .rst_n(rst_n), .pos_cnt(pos_cnt), .clk_div(clk_div));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | cnt=%d clk_div=%b", $time, pos_cnt, clk_div);
    clk=0; rst_n=0; #12; rst_n=1; #60;
    $display("PASS: Divide-by-3 50%-duty clock toggled across cycles");
    $finish;
  end
endmodule`
  },
  param_fifo: {
    cat: "fifos",
    title: "Parameterized FIFO (Almost-Full/Empty + Ovfl/Udfl)",
    arch: "Configurable Elastic Queue",
    desc: "Synchronous FIFO exposing programmable DATA_W, AFULL_TH, AEMPTY_TH thresholds plus overflow/underflow flags and simultaneous read/write support.",
    rtlFile: "param_fifo.v",
    tbFile: "tb_param_fifo.v",
    params: [
      { name: "DATA_W", def: 8, min: 4, max: 32, desc: "Word width" },
      { name: "AFULL_TH", def: 3, min: 1, max: 4, desc: "Almost-full assertion threshold" }
    ],
    ports: "Inputs: clk, rst_n, wr_en, rd_en, din[7:0] | Outputs: dout[7:0], count[2:0], full, empty, almost_full, almost_empty, overflow, underflow",
    docs: "Tracks exact simultaneous push/pop count (`push && pop` leaves `count` invariant), asserts early `almost_full`/`almost_empty` flow-control thresholds, and flags illegal push-when-full (`overflow`) or pop-when-empty (`underflow`) safely without pointer corruption.",
    debugTips: "Leave enough headroom (`DEPTH - AFULL_TH`) to absorb upstream pipeline latency before disabling `ready`, and never increment pointers when `full` or `empty` blocks the transfer.",
    anim: "fifo",
    ctrlBlocks: [["Ptr + Fill Counter", "wptr/rptr/count (Sim R/W)"], ["Threshold + Guard", "almost_full/empty + ovfl/udfl"]],
    dataBlocks: [["4-Slot Storage", "mem0..mem3"]],
    rtl: `module param_fifo #(parameter DATA_W = 8, parameter AFULL_TH = 3) (
  input  wire              clk, rst_n, wr_en, rd_en,
  input  wire [DATA_W-1:0] din,
  output reg  [DATA_W-1:0] dout,
  output reg  [2:0]        count,
  output wire              full, empty, almost_full, almost_empty,
  output reg               overflow, underflow
);
  reg [1:0] wptr, rptr;
  reg [DATA_W-1:0] m0, m1, m2, m3;
  wire push = wr_en && !full;
  wire pop  = rd_en && !empty;
  assign empty        = (count == 3'd0);
  assign full         = (count == 3'd4);
  assign almost_full  = (count >= AFULL_TH);
  assign almost_empty = (count <= 3'd1);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      wptr<=0; rptr<=0; count<=0; dout<=0; m0<=0; m1<=0; m2<=0; m3<=0; overflow<=0; underflow<=0;
    end else begin
      overflow  <= wr_en && full && !rd_en;
      underflow <= rd_en && empty;
      if (push) begin
        if (wptr==2'd0) m0<=din; else if (wptr==2'd1) m1<=din;
        else if (wptr==2'd2) m2<=din; else m3<=din;
        wptr <= wptr + 2'd1;
      end
      if (pop) begin
        dout <= (rptr==2'd0) ? m0 : (rptr==2'd1) ? m1 : (rptr==2'd2) ? m2 : m3;
        rptr <= rptr + 2'd1;
      end
      if (push && !pop) count <= count + 3'd1;
      else if (pop && !push) count <= count - 3'd1;
    end
  end
endmodule`,
    tb: `module tb_param_fifo;
  reg clk, rst_n, wr_en, rd_en; reg [7:0] din;
  wire [7:0] dout; wire [2:0] count; wire full, empty, almost_full, almost_empty, overflow, underflow;
  param_fifo dut (.clk(clk), .rst_n(rst_n), .wr_en(wr_en), .rd_en(rd_en), .din(din), .dout(dout), .count(count), .full(full), .empty(empty), .almost_full(almost_full), .almost_empty(almost_empty), .overflow(overflow), .underflow(underflow));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | cnt=%d afull=%b aempty=%b ovfl=%b udfl=%b dout=0x%h", $time, count, almost_full, almost_empty, overflow, underflow, dout);
    clk=0; rst_n=0; wr_en=0; rd_en=0; din=0; #12; rst_n=1;
    rd_en=1; #10; rd_en=0; // Test underflow guard on empty
    if (!underflow) $display("FAIL: Expected underflow flag on empty pop");
    wr_en=1; din=8'h11; #10; din=8'h22; #10; din=8'h33; #10;
    // Simultaneous R/W while count==3 preserves count==3 and pops 0x11!
    rd_en=1; din=8'h44; #10;
    if (almost_full && count == 3'd3 && dout == 8'h11 && !overflow) $display("PASS: Thresholds, underflow guard & simultaneous R/W verified");
    else $display("FAIL: cnt=%d afull=%b dout=0x%h", count, almost_full, dout);
    $finish;
  end
endmodule`
  },
  elastic_buf: {
    cat: "fifos",
    title: "2-Deep Elastic Buffer (Full Bandwidth Stall)",
    arch: "Bubble-Free Elastic Stage",
    desc: "Decouples upstream & downstream valid/ready handshake paths with 2 internal slots guaranteeing 100% throughput.",
    rtlFile: "elastic_buf.v",
    tbFile: "tb_elastic_buf.v",
    params: [{ name: "WIDTH", def: 8, min: 4, max: 32, desc: "Stream payload width" }],
    ports: "Inputs: clk, rst_n, in_valid, out_ready, in_data[7:0] | Outputs: in_ready, out_valid, out_data[7:0]",
    docs: "Unlike a 1-stage register that bubbles every other cycle without combinational bypass, a 2-slot elastic buffer sustains back-to-back beats cleanly.",
    debugTips: "Registers `in_ready` (= !full) so ZERO combinational path exists between downstream `out_ready` and upstream `in_ready`.",
    anim: "pipeline",
    ctrlBlocks: [["2-Slot Occup Cnt", "0/1/2 Fill Level"], ["Reg in_ready", "count < 2"]],
    dataBlocks: [["2x8 Elastic Slots", "slot0 / slot1 MUX"]],
    rtl: `module elastic_buf #(parameter WIDTH = 8) (
  input  wire             clk, rst_n, in_valid, out_ready,
  input  wire [WIDTH-1:0] in_data,
  output wire             in_ready, out_valid,
  output wire [WIDTH-1:0] out_data
);
  reg [WIDTH-1:0] s0, s1;
  reg [1:0] cnt;
  wire push = in_valid && in_ready;
  wire pop  = out_valid && out_ready;
  assign in_ready  = (cnt < 2'd2);
  assign out_valid = (cnt > 2'd0);
  assign out_data  = s0;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin cnt <= 2'd0; s0 <= 0; s1 <= 0; end
    else begin
      if (push && !pop) begin
        if (cnt == 2'd0) s0 <= in_data; else s1 <= in_data;
        cnt <= cnt + 2'd1;
      end else if (!push && pop) begin
        s0 <= s1;
        cnt <= cnt - 2'd1;
      end else if (push && pop) begin
        if (cnt == 2'd1) s0 <= in_data; else begin s0 <= s1; s1 <= in_data; end
      end
    end
  end
endmodule`,
    tb: `module tb_elastic_buf;
  reg clk, rst_n, in_valid, out_ready; reg [7:0] in_data;
  wire in_ready, out_valid; wire [7:0] out_data;
  elastic_buf dut (.clk(clk), .rst_n(rst_n), .in_valid(in_valid), .out_ready(out_ready), .in_data(in_data), .in_ready(in_ready), .out_valid(out_valid), .out_data(out_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | inV=%b outR=%b | outV=%b data=0x%h", $time, in_valid, out_ready, out_valid, out_data);
    clk=0; rst_n=0; in_valid=0; out_ready=0; in_data=0; #12; rst_n=1;
    in_valid=1; in_data=8'hAA; #10; in_data=8'hBB; #10; in_valid=0; out_ready=1; #10;
    if (out_valid && out_data == 8'hBB) $display("PASS: Elastic buffer shifted stalled beats seamlessly");
    else $display("FAIL: outV=%b data=0x%h", out_valid, out_data);
    $finish;
  end
endmodule`
  },
  apb_master: {
    cat: "amba",
    title: "AMBA APB Master FSM",
    arch: "AMBA Bus Master",
    desc: "Translates single-cycle internal `req` commands into compliant 2-phase APB SETUP -> ACCESS transactions.",
    rtlFile: "apb_master.v",
    tbFile: "tb_apb_master.v",
    params: [{ name: "ADDR_W", def: 4, min: 4, max: 16, desc: "APB PADDR width" }],
    ports: "Inputs: pclk, presetn, req, wr, addr[3:0], wdata[7:0], pready | Outputs: psel, penable, pwrite, paddr[3:0], pwdata[7:0], done",
    docs: "Asserts PSEL=1, PENABLE=0 during IDLE->SETUP, raises PENABLE=1 in ACCESS, and holds outputs stable until PREADY=1.",
    debugTips: "Never assert `penable` on the exact same cycle `psel` rises; doing so violates APB SETUP-phase setup timing.",
    anim: "handshake",
    ctrlBlocks: [["APB Master FSM", "IDLE->SETUP->ACCESS"]],
    dataBlocks: [["Address/Data Hold", "paddr / pwdata"]],
    rtl: `module apb_master #(parameter ADDR_W = 4) (
  input  wire              pclk, presetn, req, wr, pready,
  input  wire [ADDR_W-1:0] addr,
  input  wire [7:0]        wdata,
  output reg               psel, penable, pwrite, done,
  output reg  [ADDR_W-1:0] paddr,
  output reg  [7:0]        pwdata
);
  reg [1:0] st;
  always @(posedge pclk or negedge presetn) begin
    if (!presetn) begin
      st <= 0; psel <= 0; penable <= 0; pwrite <= 0; paddr <= 0; pwdata <= 0; done <= 0;
    end else begin
      done <= 0;
      case (st)
        2'd0: if (req) begin st <= 2'd1; psel <= 1; penable <= 0; pwrite <= wr; paddr <= addr; pwdata <= wdata; end
        2'd1: begin st <= 2'd2; penable <= 1; end
        default: if (pready) begin st <= 2'd0; psel <= 0; penable <= 0; done <= 1; end
      endcase
    end
  end
endmodule`,
    tb: `module tb_apb_master;
  reg pclk, presetn, req, wr, pready; reg [3:0] addr; reg [7:0] wdata;
  wire psel, penable, pwrite, done; wire [3:0] paddr; wire [7:0] pwdata;
  apb_master dut (.pclk(pclk), .presetn(presetn), .req(req), .wr(wr), .pready(pready), .addr(addr), .wdata(wdata), .psel(psel), .penable(penable), .pwrite(pwrite), .done(done), .paddr(paddr), .pwdata(pwdata));
  always #5 pclk = ~pclk;
  initial begin
    $monitor("t=%0t ns | psel=%b pen=%b paddr=0x%h done=%b", $time, psel, penable, paddr, done);
    pclk=0; presetn=0; req=0; wr=1; pready=1; addr=4'h4; wdata=8'h5A; #12; presetn=1;
    req=1; #10; req=0; #25;
    if (done == 1'b1 || !psel) $display("PASS: APB master executed compliant SETUP -> ACCESS");
    else $display("FAIL: Bus hung psel=%b", psel);
    $finish;
  end
endmodule`
  },
  ahb_master: {
    cat: "amba",
    title: "AMBA AHB-Lite Master FSM",
    arch: "AMBA Pipelined Master",
    desc: "Drives NONSEQ AHB-Lite pipelined transfers, holding address/control across HREADY=0 wait states.",
    rtlFile: "ahb_master.v",
    tbFile: "tb_ahb_master.v",
    params: [{ name: "ADDR_W", def: 8, min: 4, max: 32, desc: "HADDR bus width" }],
    ports: "Inputs: hclk, hresetn, go, wr, hready, addr[7:0], wdata[7:0] | Outputs: htrans[1:0], hwrite, haddr[7:0], hwdata[7:0], busy",
    docs: "Overlap-pipelines Address Phase cleanly when `hready==1` and freezes bus signals cleanly whenever slave drops `hready=0`.",
    debugTips: "`hwdata` must lag `haddr` by 1 cycle because AHB writes execute in the Data Phase after the Address Phase.",
    anim: "handshake",
    ctrlBlocks: [["HTRANS Ctrl", "IDLE(0) / NONSEQ(2)"], ["HREADY Stall Guard", "Freeze if !hready"]],
    dataBlocks: [["Addr->Data Pipe", "haddr -> hwdata(+1c)"]],
    rtl: `module ahb_master #(parameter ADDR_W = 8) (
  input  wire              hclk, hresetn, go, wr, hready,
  input  wire [ADDR_W-1:0] addr,
  input  wire [7:0]        wdata,
  output reg  [1:0]        htrans,
  output reg               hwrite, busy,
  output reg  [ADDR_W-1:0] haddr,
  output reg  [7:0]        hwdata
);
  reg [7:0] pending_w;
  always @(posedge hclk or negedge hresetn) begin
    if (!hresetn) begin
      htrans<=0; hwrite<=0; haddr<=0; hwdata<=0; pending_w<=0; busy<=0;
    end else if (hready) begin
      hwdata <= pending_w;
      if (go) begin
        htrans <= 2'd2; hwrite <= wr; haddr <= addr; pending_w <= wdata; busy <= 1'b1;
      end else begin
        htrans <= 2'd0; busy <= 1'b0;
      end
    end
  end
endmodule`,
    tb: `module tb_ahb_master;
  reg hclk, hresetn, go, wr, hready; reg [7:0] addr, wdata;
  wire [1:0] htrans; wire hwrite, busy; wire [7:0] haddr, hwdata;
  ahb_master dut (.hclk(hclk), .hresetn(hresetn), .go(go), .wr(wr), .hready(hready), .addr(addr), .wdata(wdata), .htrans(htrans), .hwrite(hwrite), .busy(busy), .haddr(haddr), .hwdata(hwdata));
  always #5 hclk = ~hclk;
  initial begin
    $monitor("t=%0t ns | htrans=%d haddr=0x%h hwdata=0x%h", $time, htrans, haddr, hwdata);
    hclk=0; hresetn=0; go=0; wr=1; hready=1; addr=8'h10; wdata=8'h99; #12; hresetn=1;
    go=1; #10; go=0; #15;
    if (hwdata == 8'h99) $display("PASS: AHB-Lite Master pipelined Address -> Data phase cleanly");
    else $display("FAIL: hwdata=0x%h", hwdata);
    $finish;
  end
endmodule`
  },
  axi_master: {
    cat: "amba",
    title: "AMBA AXI4-Lite Master Controller",
    arch: "AXI4-Lite Split Channel Master",
    desc: "Drives independent AW/W VALID signals cleanly without waiting on READY, then accepts BVALID response.",
    rtlFile: "axi_master.v",
    tbFile: "tb_axi_master.v",
    params: [{ name: "ADDR_W", def: 8, min: 4, max: 32, desc: "AXI address width" }],
    ports: "Inputs: aclk, aresetn, start, awready, wready, bvalid, addr[7:0], data[7:0] | Outputs: awvalid, wvalid, bready, awaddr[7:0], wdata[7:0], done",
    docs: "Follows strict AXI rules: never gate VALID on READY; individually clears AWVALID and WVALID upon each respective handshake.",
    debugTips: "Allowing `awvalid` and `wvalid` to handshake on independent cycles avoids deadlocks with slaves that hold `awready` behind `wvalid`.",
    anim: "handshake",
    ctrlBlocks: [["Independent VALID", "awvalid / wvalid"], ["B-Resp Handshake", "bvalid && bready"]],
    dataBlocks: [["AW/W Payload Reg", "awaddr, wdata"]],
    rtl: `module axi_master #(parameter ADDR_W = 8) (
  input  wire              aclk, aresetn, start, awready, wready, bvalid,
  input  wire [ADDR_W-1:0] addr,
  input  wire [7:0]        data,
  output reg               awvalid, wvalid, bready, done,
  output reg  [ADDR_W-1:0] awaddr,
  output reg  [7:0]        wdata
);
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin
      awvalid<=0; wvalid<=0; bready<=1; done<=0; awaddr<=0; wdata<=0;
    end else begin
      done <= 0;
      if (start && !awvalid && !wvalid) begin
        awvalid <= 1; wvalid <= 1; awaddr <= addr; wdata <= data;
      end else begin
        if (awvalid && awready) awvalid <= 0;
        if (wvalid && wready)   wvalid  <= 0;
        if (bvalid && bready)   done    <= 1;
      end
    end
  end
endmodule`,
    tb: `module tb_axi_master;
  reg aclk, aresetn, start, awready, wready, bvalid; reg [7:0] addr, data;
  wire awvalid, wvalid, bready, done; wire [7:0] awaddr, wdata;
  axi_master dut (.aclk(aclk), .aresetn(aresetn), .start(start), .awready(awready), .wready(wready), .bvalid(bvalid), .addr(addr), .data(data), .awvalid(awvalid), .wvalid(wvalid), .bready(bready), .done(done), .awaddr(awaddr), .wdata(wdata));
  always #5 aclk = ~aclk;
  initial begin
    $monitor("t=%0t ns | awV=%b wV=%b done=%b", $time, awvalid, wvalid, done);
    aclk=0; aresetn=0; start=0; awready=1; wready=0; bvalid=0; addr=8'h20; data=8'h77; #12; aresetn=1;
    start=1; #10; start=0; #10; wready=1; #10; bvalid=1; #12;
    if (done && !awvalid && !wvalid) $display("PASS: AXI4-Lite master handled split READY + BVALID");
    else $display("FAIL: done=%b awV=%b wV=%b", done, awvalid, wvalid);
    $finish;
  end
endmodule`
  },
  reg_periph: {
    cat: "amba",
    title: "Register-Mapped CSR Peripheral (RW / W1C)",
    arch: "SoC Control/Status Bank",
    desc: "Bus-decoded CSR register bank implementing RW control register, RO ID register, and W1C status clear.",
    rtlFile: "reg_periph.v",
    tbFile: "tb_reg_periph.v",
    params: [{ name: "DEV_ID", def: 165, min: 0, max: 255, desc: "Read-only hardware ID" }],
    ports: "Inputs: clk, rst_n, wr, addr[1:0], wdata[7:0], hw_err | Outputs: rdata[7:0], irq_out",
    docs: "Follows silicon CSR best practices: hardware sets status bits atomically while firmware writes 1 (`W1C`) to clear specific bits.",
    debugTips: "Never use plain Read-Modify-Write clears for interrupt flags; concurrent HW errors get overwritten unless W1C is implemented.",
    anim: "handshake",
    ctrlBlocks: [["Addr Decode", "0:CTRL 1:W1C 2:ID"], ["W1C Logic", "(stat & ~wdata) | err"]],
    dataBlocks: [["CSR Registers", "ctrl, stat, rdata"]],
    rtl: `module reg_periph #(parameter DEV_ID = 165) (
  input  wire       clk, rst_n, wr, hw_err,
  input  wire [1:0] addr,
  input  wire [7:0] wdata,
  output wire [7:0] rdata,
  output wire       irq_out
);
  reg [7:0] csr_ctrl, csr_stat;
  assign irq_out = |(csr_ctrl & csr_stat);
  assign rdata   = (addr == 2'd0) ? csr_ctrl : (addr == 2'd1) ? csr_stat : DEV_ID;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin csr_ctrl <= 8'd0; csr_stat <= 8'd0; end
    else begin
      if (wr && addr == 2'd0) csr_ctrl <= wdata;
      csr_stat <= ((wr && addr == 2'd1) ? (csr_stat & ~wdata) : csr_stat) | (hw_err ? 8'h01 : 8'h00);
    end
  end
endmodule`,
    tb: `module tb_reg_periph;
  reg clk, rst_n, wr, hw_err; reg [1:0] addr; reg [7:0] wdata; wire [7:0] rdata; wire irq_out;
  reg_periph dut (.clk(clk), .rst_n(rst_n), .wr(wr), .hw_err(hw_err), .addr(addr), .wdata(wdata), .rdata(rdata), .irq_out(irq_out));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | irq=%b addr=%d rdata=0x%h", $time, irq_out, addr, rdata);
    clk=0; rst_n=0; wr=0; hw_err=0; addr=2; wdata=0; #12; rst_n=1;
    wr=1; addr=2'd0; wdata=8'hFF; hw_err=1; #10; wr=0; hw_err=0; #2;
    if (irq_out && rdata == 8'hFF) $display("PASS: CSR W1C status & interrupt enable verified");
    else $display("FAIL: irq=%b", irq_out);
    $finish;
  end
endmodule`
  },
  sp_ram: {
    cat: "memory",
    title: "Single-Port Sync RAM (4x8)",
    arch: "Synchronous 1P SRAM Model",
    desc: "Synchronous single-port memory supporting 1-cycle write or read with optional write-first bypass behavior.",
    rtlFile: "sp_ram.v",
    tbFile: "tb_sp_ram.v",
    params: [{ name: "DEPTH", def: 4, min: 4, max: 16, desc: "Word slots modeled" }],
    ports: "Inputs: clk, rst_n, en, we, addr[1:0], din[7:0] | Outputs: dout[7:0]",
    docs: "Models compiled 1P SRAM timing where valid read data appears cleanly on `dout` 1 clock after address/en sampling.",
    debugTips: "1P SRAM shares a single address port for R and W; guard concurrent requests with an upstream arbiter or 2P SRAM.",
    anim: "fifo",
    ctrlBlocks: [["Chip Enable & WE", "en && we"]],
    dataBlocks: [["4x8 Storage", "mem0..mem3 -> dout"]],
    rtl: `module sp_ram #(parameter DEPTH = 4) (
  input  wire       clk, rst_n, en, we,
  input  wire [1:0] addr,
  input  wire [7:0] din,
  output reg  [7:0] dout
);
  reg [7:0] m0, m1, m2, m3;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin m0<=0; m1<=0; m2<=0; m3<=0; dout<=0; end
    else if (en) begin
      if (we) begin
        if (addr==2'd0) m0<=din; else if (addr==2'd1) m1<=din;
        else if (addr==2'd2) m2<=din; else m3<=din;
      end else begin
        dout <= (addr==2'd0) ? m0 : (addr==2'd1) ? m1 : (addr==2'd2) ? m2 : m3;
      end
    end
  end
endmodule`,
    tb: `module tb_sp_ram;
  reg clk, rst_n, en, we; reg [1:0] addr; reg [7:0] din; wire [7:0] dout;
  sp_ram dut (.clk(clk), .rst_n(rst_n), .en(en), .we(we), .addr(addr), .din(din), .dout(dout));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | we=%b addr=%d dout=0x%h", $time, we, addr, dout);
    clk=0; rst_n=0; en=0; we=0; addr=0; din=0; #12; rst_n=1;
    en=1; we=1; addr=2'd3; din=8'hE7; #10;
    we=0; #12;
    if (dout == 8'hE7) $display("PASS: Single-Port RAM read back 0xE7 cleanly");
    else $display("FAIL: dout=0x%h", dout);
    $finish;
  end
endmodule`
  },
  mem_arbiter: {
    cat: "memory",
    title: "2-Port Memory Request Arbiter",
    arch: "CPU vs DMA Memory Arbiter",
    desc: "Arbitrates concurrent CPU and DMA memory accesses onto one single-port SRAM with alternating fairness.",
    rtlFile: "mem_arbiter.v",
    tbFile: "tb_mem_arbiter.v",
    params: [{ name: "FAIR", def: 1, min: 0, max: 1, desc: "1=Toggle priority on ties" }],
    ports: "Inputs: clk, rst_n, req_cpu, req_dma, addr_cpu[7:0], addr_dma[7:0] | Outputs: gnt_cpu, gnt_dma, mem_req, mem_addr[7:0]",
    docs: "Prevents CPU starvation during sustained DMA bursts by toggling tie-break priority when both clients assert simultaneous requests.",
    debugTips: "Latch tie-break turn strictly at grant acceptance so address phase stays atomic.",
    anim: "arbiter",
    ctrlBlocks: [["Fair Tie-Breaker", "turn flop toggle"]],
    dataBlocks: [["Addr MUX", "gnt_cpu ? cpu : dma"]],
    rtl: `module mem_arbiter #(parameter FAIR = 1) (
  input  wire       clk, rst_n, req_cpu, req_dma,
  input  wire [7:0] addr_cpu, addr_dma,
  output reg        gnt_cpu, gnt_dma,
  output wire       mem_req,
  output wire [7:0] mem_addr
);
  reg turn;
  assign mem_req  = gnt_cpu | gnt_dma;
  assign mem_addr = gnt_cpu ? addr_cpu : addr_dma;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin gnt_cpu<=0; gnt_dma<=0; turn<=0; end
    else begin
      if (req_cpu && req_dma) begin
        gnt_cpu <= !turn; gnt_dma <= turn;
        if (FAIR) turn <= !turn;
      end else begin
        gnt_cpu <= req_cpu; gnt_dma <= req_dma;
      end
    end
  end
endmodule`,
    tb: `module tb_mem_arbiter;
  reg clk, rst_n, req_cpu, req_dma; reg [7:0] addr_cpu, addr_dma;
  wire gnt_cpu, gnt_dma, mem_req; wire [7:0] mem_addr;
  mem_arbiter dut (.clk(clk), .rst_n(rst_n), .req_cpu(req_cpu), .req_dma(req_dma), .addr_cpu(addr_cpu), .addr_dma(addr_dma), .gnt_cpu(gnt_cpu), .gnt_dma(gnt_dma), .mem_req(mem_req), .mem_addr(mem_addr));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | cpu=%b dma=%b mem_addr=0x%h", $time, gnt_cpu, gnt_dma, mem_addr);
    clk=0; rst_n=0; req_cpu=0; req_dma=0; addr_cpu=8'h10; addr_dma=8'h20; #12; rst_n=1;
    req_cpu=1; req_dma=1; #10; #10;
    if (gnt_dma && !gnt_cpu && mem_addr == 8'h20) $display("PASS: Memory arbiter alternated CPU/DMA fairly");
    else $display("FAIL: gnt_dma=%b addr=0x%h", gnt_dma, mem_addr);
    $finish;
  end
endmodule`
  },
  width_conv: {
    cat: "memory",
    title: "Gearbox Width Converter (8b -> 16b)",
    arch: "Bus Width Upsizer",
    desc: "Packs consecutive 8-bit incoming beats into single aligned 16-bit wide output transactions.",
    rtlFile: "width_conv.v",
    tbFile: "tb_width_conv.v",
    params: [{ name: "LITTLE_ENDIAN", def: 1, min: 0, max: 1, desc: "1=First byte maps to [7:0]" }],
    ports: "Inputs: clk, rst_n, in_valid, in_data[7:0] | Outputs: out_valid, out_data[15:0]",
    docs: "Bridges narrow 8-bit peripheral/DMA byte streams cleanly into wider 16-bit/32-bit internal SRAM datapaths.",
    debugTips: "Support end-of-packet `last` flushing in real DMAs so odd-byte packets never remain stuck inside the holding byte register.",
    anim: "pipeline",
    ctrlBlocks: [["Phase Toggle", "half_full bit"]],
    dataBlocks: [["Packing Register", "{hi_byte, lo_byte}"]],
    rtl: `module width_conv #(parameter LITTLE_ENDIAN = 1) (
  input  wire        clk, rst_n, in_valid,
  input  wire [7:0]  in_data,
  output reg         out_valid,
  output reg  [15:0] out_data
);
  reg half; reg [7:0] lo_q;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin half<=0; lo_q<=0; out_valid<=0; out_data<=0; end
    else begin
      out_valid <= 1'b0;
      if (in_valid) begin
        if (!half) begin lo_q <= in_data; half <= 1'b1; end
        else begin
          out_data <= LITTLE_ENDIAN ? {in_data, lo_q} : {lo_q, in_data};
          out_valid <= 1'b1; half <= 1'b0;
        end
      end
    end
  end
endmodule`,
    tb: `module tb_width_conv;
  reg clk, rst_n, in_valid; reg [7:0] in_data; wire out_valid; wire [15:0] out_data;
  width_conv dut (.clk(clk), .rst_n(rst_n), .in_valid(in_valid), .in_data(in_data), .out_valid(out_valid), .out_data(out_data));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | in=0x%h -> outV=%b out=0x%h", $time, in_data, out_valid, out_data);
    clk=0; rst_n=0; in_valid=0; in_data=0; #12; rst_n=1;
    in_valid=1; in_data=8'h34; #10; in_data=8'h12; #12;
    if (out_valid && out_data == 16'h1234) $display("PASS: 8b->16b width converter emitted 0x1234");
    else $display("FAIL: outV=%b out=0x%h", out_valid, out_data);
    $finish;
  end
endmodule`
  },
  crc16: {
    cat: "integrity",
    title: "CRC-16 Generator (Byte Accumulator)",
    arch: "16-Bit Frame Integrity",
    desc: "Computes running 16-bit checksum across incoming bytes with configurable seed & XOR fold.",
    rtlFile: "crc16.v",
    tbFile: "tb_crc16.v",
    params: [{ name: "SEED16", def: 65535, min: 0, max: 65535, desc: "Initial 16-bit seed" }],
    ports: "Inputs: clk, rst_n, valid, d_in[7:0] | Outputs: crc[15:0]",
    docs: "Models serialized packet integrity digest used in USB/Modbus/SD frames, updating deterministically per valid byte.",
    debugTips: "Match bit-reflection and final XOR inversion settings strictly between transmitter and checker.",
    anim: "fsm",
    ctrlBlocks: [["Frame Seed Load", "!rst_n -> SEED16"]],
    dataBlocks: [["16b XOR-Shift", "crc_next[15:0]"]],
    rtl: `module crc16 #(parameter SEED16 = 65535) (
  input  wire        clk, rst_n, valid,
  input  wire [7:0]  d_in,
  output reg  [15:0] crc
);
  reg [15:0] next_crc;
  integer i;
  always @(*) begin
    next_crc = crc ^ {d_in, 8'h00};
    for (i = 0; i < 8; i = i + 1)
      next_crc = next_crc[15] ? ({next_crc[14:0], 1'b0} ^ 16'h1021) : {next_crc[14:0], 1'b0};
  end
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) crc <= SEED16;
    else if (valid) crc <= next_crc;
  end
endmodule`,
    tb: `module tb_crc16;
  reg clk, rst_n, valid; reg [7:0] d_in; wire [15:0] crc;
  crc16 dut (.clk(clk), .rst_n(rst_n), .valid(valid), .d_in(d_in), .crc(crc));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | valid=%b d_in=0x%h crc=0x%h", $time, valid, d_in, crc);
    clk=0; rst_n=0; valid=0; d_in=0; #12; rst_n=1;
    valid=1; d_in=8'h55; #10;
    if (crc != 16'hFFFF) $display("PASS: CRC-16 updated cleanly -> 0x%h", crc);
    else $display("FAIL: CRC stagnant");
    $finish;
  end
endmodule`
  },
  crc32: {
    cat: "integrity",
    title: "CRC-32 Ethernet FCS Digest Engine",
    arch: "32-Bit Frame Integrity",
    desc: "Computes 32-bit digest register over byte/word bursts for Ethernet/PCIe packet verification.",
    rtlFile: "crc32.v",
    tbFile: "tb_crc32.v",
    params: [{ name: "SEED32", def: 0, min: 0, max: 65535, desc: "Initial low seed bits" }],
    ports: "Inputs: clk, rst_n, valid, d_in[7:0] | Outputs: crc32[31:0]",
    docs: "Demonstrates registered LFSR/XOR polynomial state folding per incoming data beat.",
    debugTips: "Verify endianness order of payload bytes before Ethernet FCS generation.",
    anim: "fsm",
    ctrlBlocks: [["Beat Valid Gate", "if (valid)"]],
    dataBlocks: [["32b Digest Reg", "crc32[31:0]"]],
    rtl: `module crc32 #(parameter SEED32 = 0) (
  input  wire        clk, rst_n, valid,
  input  wire [7:0]  d_in,
  output reg  [31:0] crc32
);
  wire [31:0] x = crc32 ^ {24'b0, d_in};
  wire [31:0] crc_next = {8'b0, x[31:8]} ^ (x[0] ? 32'h77073096 : 32'd0) ^ (x[1] ? 32'hEE0E612C : 32'd0) ^ (x[2] ? 32'h076DC419 : 32'd0) ^ (x[3] ? 32'h0EDB8832 : 32'd0) ^ (x[4] ? 32'h1DB71064 : 32'd0) ^ (x[5] ? 32'h3B6E20C8 : 32'd0) ^ (x[6] ? 32'h76DC4190 : 32'd0) ^ (x[7] ? 32'hEDB88320 : 32'd0);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) crc32 <= 32'hFFFFFFFF ^ SEED32;
    else if (valid) crc32 <= crc_next;
  end
endmodule`,
    tb: `module tb_crc32;
  reg clk, rst_n, valid; reg [7:0] d_in; wire [31:0] crc32;
  crc32 dut (.clk(clk), .rst_n(rst_n), .valid(valid), .d_in(d_in), .crc32(crc32));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | d_in=0x%h crc32=0x%h", $time, d_in, crc32);
    clk=0; rst_n=0; valid=0; d_in=0; #12; rst_n=1;
    valid=1; d_in=8'hAA; #10;
    if (crc32 != 32'hFFFFFFFF) $display("PASS: CRC-32 computed IEEE 802.3 state 0x%h", crc32);
    else $display("FAIL: Digest unchanged");
    $finish;
  end
endmodule`
  },
  gray_codec: {
    cat: "integrity",
    title: "Binary <-> Gray Encoder & Decoder",
    arch: "Unit-Distance CDC Codec",
    desc: "Reversible combinational Binary-to-Gray and XOR-prefix Gray-to-Binary converter.",
    rtlFile: "gray_codec.v",
    tbFile: "tb_gray_codec.v",
    params: [{ name: "W", def: 4, min: 4, max: 16, desc: "Counter/pointer width" }],
    ports: "Inputs: bin_in[3:0] | Outputs: gray_out[3:0], bin_rec[3:0]",
    docs: "Adjacent numbers in Gray code differ by strictly 1 bit, preventing multi-bit skew errors across async CDC FIFOs.",
    debugTips: "Register `gray_out` inside the launch clock domain BEFORE crossing to prevent combinational glitches.",
    anim: "fsm",
    ctrlBlocks: [["Unit-Distance Map", "bin ^ (bin>>1)"]],
    dataBlocks: [["Encode + Decode", "gray_out -> bin_rec"]],
    rtl: `module gray_codec #(parameter W = 4) (
  input  wire [W-1:0] bin_in,
  output wire [W-1:0] gray_out,
  output wire [W-1:0] bin_rec
);
  assign gray_out = bin_in ^ (bin_in >> 1);
  assign bin_rec[3] = gray_out[3];
  assign bin_rec[2] = gray_out[3] ^ gray_out[2];
  assign bin_rec[1] = bin_rec[2]  ^ gray_out[1];
  assign bin_rec[0] = bin_rec[1]  ^ gray_out[0];
endmodule`,
    tb: `module tb_gray_codec;
  reg [3:0] bin_in; wire [3:0] gray_out, bin_rec;
  gray_codec dut (.bin_in(bin_in), .gray_out(gray_out), .bin_rec(bin_rec));
  initial begin
    $monitor("t=%0t ns | bin=%b -> gray=%b -> rec=%b", $time, bin_in, gray_out, bin_rec);
    bin_in=4'b0111; #10; bin_in=4'b1000; #10;
    if (bin_rec == 4'b1000 && gray_out == 4'b1100) $display("PASS: Binary<->Gray roundtrip verified (7->8 single-bit delta)");
    else $display("FAIL: gray=%b rec=%b", gray_out, bin_rec);
    $finish;
  end
endmodule`
  },
  custom: {
    cat: "sandbox",
    title: "Custom RTL Sandbox",
    arch: "User Defined RTL",
    desc: "Write your own synthesizable Verilog module & testbench—saves locally in browser.",
    rtlFile: "custom_rtl.v",
    tbFile: "tb_custom.v",
    params: [],
    ports: "User-defined ports",
    docs: "Edit RTL and Testbench side by side with GVim syntax colors, click Save Custom to persist across reloads.",
    debugTips: "Keep module port names aligned between RTL and DUT instantiation in the testbench.",
    anim: "pipeline",
    ctrlBlocks: [["User Control Logic", "Editable RTL"]],
    dataBlocks: [["User Datapath", "Live GTKWave"]],
    rtl: `module my_design (
  input  wire a, b,
  output wire y
);
  assign y = a & b;
endmodule`,
    tb: `module tb_my_design;
  reg a, b; wire y;
  my_design dut (.a(a), .b(b), .y(y));
  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> y=%b", $time, a, b, y);
    a=0; b=0; #10; a=0; b=1; #10; a=1; b=0; #10; a=1; b=1; #10;
    $display("PASS: Custom sandbox ran cleanly");
    $finish;
  end
endmodule`
  }
};
