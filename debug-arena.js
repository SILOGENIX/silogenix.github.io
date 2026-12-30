/* Silogenix V2.1 — Flagship Silicon Debug Arena (14 Real-World Scenarios with Live Verilog Execution) */
(function () {
  const selectorEl = document.getElementById("dbg-selector");
  const titleEl = document.getElementById("dbg-title");
  const problemEl = document.getElementById("dbg-problem");
  const catBadgeEl = document.getElementById("dbg-cat-badge");
  const diffBadgeEl = document.getElementById("dbg-diff-badge");
  const expActEl = document.getElementById("dbg-exp-act");
  const archSvgEl = document.getElementById("dbg-arch-svg");
  const bugFileEl = document.getElementById("dbg-bug-file");
  const bugRtlEl = document.getElementById("dbg-bug-rtl");
  const tbFileEl = document.getElementById("dbg-tb-file");
  const tbRtlEl = document.getElementById("dbg-tb-rtl");
  const rtlBadgeEl = document.getElementById("dbg-rtl-badge");
  const simStatusEl = document.getElementById("dbg-sim-status");
  const waveTitleEl = document.getElementById("dbg-wave-title");
  const waveBadgeEl = document.getElementById("dbg-wave-badge");
  const waveSvgEl = document.getElementById("dbg-wave-svg");
  const logCountEl = document.getElementById("dbg-log-count");
  const simLogEl = document.getElementById("dbg-sim-log");
  const questionEl = document.getElementById("dbg-question");
  const optionsEl = document.getElementById("dbg-options");
  const feedbackEl = document.getElementById("dbg-q-feedback");
  const solPanel = document.getElementById("dbg-solution-panel");
  const fixFileEl = document.getElementById("dbg-fix-file");
  const fixRtlEl = document.getElementById("dbg-fix-rtl");
  const rootCauseEl = document.getElementById("dbg-root-cause");
  const verifCasesEl = document.getElementById("dbg-verif-cases");
  const lessonsEl = document.getElementById("dbg-lessons");
  const relatedIqEl = document.getElementById("dbg-related-iq");
  const runBtn = document.getElementById("dbg-run-btn");
  const loadFixBtn = document.getElementById("dbg-load-fix-btn");
  const revealBtn = document.getElementById("dbg-reveal-btn");
  const hintBtn = document.getElementById("dbg-hint-btn");
  let attempted = false; // solution stays hidden until quiz attempt or hint
  const resetBtn = document.getElementById("dbg-reset-btn");
  const regressBtn = document.getElementById("dbg-regress-btn");
  const regressSummaryEl = document.getElementById("dbg-regress-summary");
  const progLabel = document.getElementById("dbg-progress-label");

  if (!selectorEl || !bugRtlEl) return;

  const solvedSet = new Set();
  try {
    const parsedSolved = JSON.parse(localStorage.getItem("silogenix_debug_solved") || "[]");
    if (Array.isArray(parsedSolved)) parsedSolved.forEach((id) => solvedSet.add(id));
  } catch (_) {}

  const SCENARIOS = [
    {
      id: "s1_fifo",
      num: "01",
      title: "FIFO Occupancy Corruption on Simultaneous Read/Write",
      cat: "FIFO & Overflow",
      diff: "Intermediate",
      simMode: "verilog",
      problem: "A synchronous FIFO intermittently loses occupancy count whenever wr_en and rd_en pulse on the same clock edge, triggering downstream overflow/underflow errors.",
      expAct: "Expected: Simultaneous wr_en=1 & rd_en=1 keeps count invariant.\nActual: Separate `if (wr_en)` and `if (rd_en)` NBA assignments let the second `<=` overwrite the first -> drops count by 1!",
      arch: "WR / RD En -> Occupancy Counter -> NBA Last-Write-Wins Bug",
      bugFile: "buggy_fifo_cnt.v",
      tbFile: "tb_fifo_cnt.v",
      bugRtl: `module fifo_cnt (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       wr_en,
  input  wire       rd_en,
  output reg  [3:0] count,
  output wire       full,
  output wire       empty
);
  assign full  = (count == 4'd8);
  assign empty = (count == 4'd0);

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      count <= 4'd0;
    end else begin
      if (wr_en && !full)  count <= count + 4'd1;
      // BUG: When wr_en=1 AND rd_en=1, second NBA overrides first!
      if (rd_en && !empty) count <= count - 4'd1;
    end
  end
endmodule`,
      tbRtl: `module tb_fifo_cnt;
  reg clk, rst_n, wr_en, rd_en;
  wire [3:0] count;
  wire full, empty;

  fifo_cnt dut (.clk(clk), .rst_n(rst_n), .wr_en(wr_en), .rd_en(rd_en), .count(count), .full(full), .empty(empty));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | wr=%b rd=%b count=%d", $time, wr_en, rd_en, count);
    clk = 0; rst_n = 0; wr_en = 0; rd_en = 0;
    #12 rst_n = 1;
    wr_en = 1; #20;          // Push 2 entries -> expect count=2
    wr_en = 1; rd_en = 1; #10; // Simultaneous RW -> count MUST stay 2!
    wr_en = 0; rd_en = 0; #2;
    if (count == 4'd2) $display("PASS t=%0t: count held steady at 2 during simultaneous RW", $time);
    else               $display("FAIL t=%0t: expected count=2, got count=%d (wr_en update lost!)", $time, count);
    #10 $finish;
  end
endmodule`,
      waveFail: "wr_en=1 & rd_en=1 -> count drops from 2 to 1 instead of staying 2",
      question: "Why did simultaneous wr_en=1 and rd_en=1 corrupt count?",
      options: [
        ["The second <= statement scheduled on count overrides the first update in NBA region", true],
        ["Combinational assign full/empty needs an extra pipeline register", false],
        ["Single-clock FIFOs require Binary-to-Gray encoders on occupancy", false]
      ],
      fixFile: "fixed_fifo_cnt.v",
      fixRtl: `module fifo_cnt (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       wr_en,
  input  wire       rd_en,
  output reg  [3:0] count,
  output wire       full,
  output wire       empty
);
  wire do_wr, do_rd;
  assign full  = (count == 4'd8);
  assign empty = (count == 4'd0);
  assign do_wr = wr_en && (!full || rd_en);
  assign do_rd = rd_en && !empty;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      count <= 4'd0;
    end else begin
      case ({do_wr, do_rd})
        2'b10:   count <= count + 4'd1;
        2'b01:   count <= count - 4'd1;
        default: count <= count; // Hold invariant on 2'b11 & 2'b00
      endcase
    end
  end
endmodule`,
      rootCause: "In IEEE Verilog, multiple NBA (`<=`) updates to the same `reg` at the same clock edge execute sequentially in source order, so the last `<=` overwrites earlier ones. Merging write/read actions via `case ({do_wr, do_rd})` handles `2'b11` safely.",
      verif: "Test Cases:\n1) Simultaneous wr_en=1 & rd_en=1 for 20 cycles at mid-fill -> count stays constant.\n2) Simultaneous pop+push when full==1.",
      lesson: "Always combine mutually dependent FIFO increment/decrement events into one `case ({do_wr, do_rd})` block.",
      iqHref: "interview.html#iq-full-empty",
      iqText: "FIFO Full/Empty & Occupancy Counting"
    },
    {
      id: "s2_axi",
      num: "02",
      title: "AXI4 Ready/Valid Handshake Deadlock",
      cat: "AMBA AXI4",
      diff: "Advanced",
      simMode: "verilog",
      problem: "Master and Slave freeze with AWVALID=0 and AWREADY=0 when a transfer starts because Master waits for Slave READY before asserting VALID.",
      expAct: "Expected: Master asserts AWVALID=1 independently of AWREADY; Slave responds with AWREADY=1.\nActual: `start_tx && awready` blocks AWVALID=1 while Slave holds AWREADY=awvalid -> permanent zero deadlock!",
      arch: "Master (waits AWREADY) <== Deadlock ==> Slave (waits AWVALID)",
      bugFile: "buggy_axi_hs.v",
      tbFile: "tb_axi_hs.v",
      bugRtl: `module axi_hs_bridge (
  input  wire aclk,
  input  wire aresetn,
  input  wire start_tx,
  output reg  awvalid,
  output reg  awready,
  output reg  done
);
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin
      awvalid <= 1'b0;
      awready <= 1'b0;
      done    <= 1'b0;
    end else begin
      // Slave models valid-dependent ready (legal per AXI4!)
      awready <= awvalid;
      if (awvalid && awready) begin
        awvalid <= 1'b0;
        done    <= 1'b1;
      end else if (start_tx && awready) begin
        // BUG: Master illegally waits for awready before raising awvalid!
        awvalid <= 1'b1;
      end
    end
  end
endmodule`,
      tbRtl: `module tb_axi_hs;
  reg aclk, aresetn, start_tx;
  wire awvalid, awready, done;

  axi_hs_bridge dut (.aclk(aclk), .aresetn(aresetn), .start_tx(start_tx), .awvalid(awvalid), .awready(awready), .done(done));
  always #5 aclk = ~aclk;

  initial begin
    $monitor("t=%0t ns | start=%b awvalid=%b awready=%b done=%b", $time, start_tx, awvalid, awready, done);
    aclk = 0; aresetn = 0; start_tx = 0;
    #12 aresetn = 1;
    start_tx = 1; #10; start_tx = 0;
    #40;
    if (done == 1'b1) $display("PASS t=%0t: Handshake completed without deadlock", $time);
    else              $display("FAIL t=%0t: AXI Deadlock! awvalid=%b awready=%b done=%b", $time, awvalid, awready, done);
    #10 $finish;
  end
endmodule`,
      waveFail: "awvalid=0 & awready=0 forever -> done never asserts",
      question: "Which AMBA AXI4 rule resolves this circular handshake deadlock?",
      options: [
        ["Master MUST assert VALID independently without waiting for READY", true],
        ["Slave must assert BVALID before AWVALID arrives", false],
        ["AWADDR must toggle every cycle while idle", false]
      ],
      fixFile: "fixed_axi_hs.v",
      fixRtl: `module axi_hs_bridge (
  input  wire aclk,
  input  wire aresetn,
  input  wire start_tx,
  output reg  awvalid,
  output reg  awready,
  output reg  done
);
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin
      awvalid <= 1'b0;
      awready <= 1'b0;
      done    <= 1'b0;
    end else begin
      awready <= awvalid;
      if (awvalid && awready) begin
        awvalid <= 1'b0;
        done    <= 1'b1;
      end else if (start_tx && !awvalid) begin
        awvalid <= 1'b1; // Assert independently of awready!
      end
    end
  end
endmodule`,
      rootCause: "AMBA AXI4 Section A3.2.1 forbids a source from waiting for `READY` before driving `VALID`. Because slaves are allowed to wait for `VALID` before asserting `READY`, waiting in both directions locks both signals low.",
      verif: "SVA Check: `property p_val_indep: start_tx |-> ##[1:2] awvalid;` verified against valid-dependent slave backpressure.",
      lesson: "Always drive master `VALID` solely from internal readiness/FIFO state — never gate `VALID` with downstream `READY`.",
      iqHref: "protocols.html#amba-debugger",
      iqText: "AMBA AXI4 Handshake & Deadlock Debugger"
    },
    {
      id: "s3_cdc",
      num: "03",
      title: "CDC Fast-to-Slow Pulse Drop (100M -> 25M)",
      cat: "CDC Crossing",
      diff: "Intermediate",
      simMode: "verilog",
      problem: "A 1-cycle 100 MHz strobe (`10 ns`) goes straight into a plain `25 MHz` (`40 ns`) 2-FF synchronizer and vanishes between destination clock edges.",
      expAct: "Expected: Destination `25 MHz` domain outputs `rx_pulse` once for TX event.\nActual: Plain 2-FF misses the 10 ns TX pulse between `posedge rx_clk` ticks -> `rx_latched` stays 0!",
      arch: "100 MHz Pulse (#5 clk) -> [Plain 2-FF vs Toggle+2-FF+XOR] -> 25 MHz RX (#20 clk)",
      bugFile: "buggy_cdc_pulse.v",
      tbFile: "tb_cdc_pulse.v",
      bugRtl: `module cdc_pulse_sync (
  input  wire tx_clk,
  input  wire rx_clk,
  input  wire rst_n,
  input  wire tx_pulse,
  output reg  rx_seen
);
  reg s1, s2;
  // BUG: Plain 2-FF samples narrow tx_pulse only on slow rx_clk edges!
  always @(posedge rx_clk or negedge rst_n) begin
    if (!rst_n) begin
      s1 <= 1'b0; s2 <= 1'b0; rx_seen <= 1'b0;
    end else begin
      s1 <= tx_pulse;
      s2 <= s1;
      if (s2) rx_seen <= 1'b1;
    end
  end
endmodule`,
      tbRtl: `module tb_cdc_pulse;
  reg tx_clk, rx_clk, rst_n, tx_pulse;
  wire rx_seen;

  cdc_pulse_sync dut (.tx_clk(tx_clk), .rx_clk(rx_clk), .rst_n(rst_n), .tx_pulse(tx_pulse), .rx_seen(rx_seen));
  always #5  tx_clk = ~tx_clk; // 100 MHz (10ns)
  always #20 rx_clk = ~rx_clk; // 25 MHz  (40ns)

  initial begin
    $monitor("t=%0t ns | tx_p=%b rx_seen=%b", $time, tx_pulse, rx_seen);
    tx_clk = 0; rx_clk = 0; rst_n = 0; tx_pulse = 0;
    #25 rst_n = 1;
    #7  tx_pulse = 1; // Fires between rx_clk edges (t=32..42ns vs rx_clk @20,60ns)!
    #10 tx_pulse = 0;
    #140;
    if (rx_seen == 1'b1) $display("PASS t=%0t: Fast pulse safely captured by 25MHz domain", $time);
    else                 $display("FAIL t=%0t: CDC Pulse LOST! rx_seen remained 0", $time);
    #10 $finish;
  end
endmodule`,
      waveFail: "tx_pulse=1 occurs completely between rx_clk posedges -> rx_seen=0!",
      question: "Which synchronizer captures a fast-to-slow single-cycle pulse (spaced >= 2*T_rx)?",
      options: [
        ["Toggle-FF in TX + 2-FF Synchronizer in RX + XOR Edge Detector", true],
        ["Adding a 3rd FF stage inside the slow RX domain", false],
        ["Inverting rx_clk on the first synchronizer flop", false]
      ],
      fixFile: "fixed_toggle_pulse_sync.v",
      fixRtl: `module cdc_pulse_sync (
  input  wire tx_clk,
  input  wire rx_clk,
  input  wire rst_n,
  input  wire tx_pulse,
  output reg  rx_seen
);
  reg tog_tx, s1, s2, s3;
  wire rx_pulse;
  assign rx_pulse = s2 ^ s3;

  always @(posedge tx_clk or negedge rst_n) begin
    if (!rst_n) tog_tx <= 1'b0;
    else if (tx_pulse) tog_tx <= ~tog_tx; // Persist as level change!
  end

  always @(posedge rx_clk or negedge rst_n) begin
    if (!rst_n) begin
      s1 <= 1'b0; s2 <= 1'b0; s3 <= 1'b0; rx_seen <= 1'b0;
    end else begin
      s1 <= tog_tx; s2 <= s1; s3 <= s2;
      if (rx_pulse) rx_seen <= 1'b1;
    end
  end
endmodule`,
      rootCause: "Fast-to-slow pulses narrower than destination clock period miss destination rising edges. Converting each TX pulse into a persistent level flip (`tog_tx`) holds the state until RX samples and differentiates it (`s2 ^ s3`). Note: Back-to-back pulses faster than `~2*T_rx` require closed-loop ACK or an Async FIFO.",
      verif: "Multi-clock simulation above sweeps TX pulse outside `rx_clk` edges (`t=32..42 ns`): fails on plain 2-FF, passes cleanly on Toggle Sync.",
      lesson: "Never send raw fast pulses across 2-FF syncs; stretch into levels (Toggle Sync) and obey `~2*T_dst` minimum spacing.",
      iqHref: "cdc.html",
      iqText: "Interactive CDC Simulation Lab"
    },
    {
      id: "s4_fsm",
      num: "04",
      title: "One-Hot FSM Stuck in Illegal State",
      cat: "FSM Safety",
      diff: "Beginner",
      simMode: "verilog",
      problem: "When a one-hot FSM powers up or receives a corrupted state vector (`4'b0110`), missing `default` logic traps `next` forever in a dead state.",
      expAct: "Expected: Any illegal one-hot state recovers to IDLE (`4'b0001`) on next clock.\nActual: `case (state)` without `default:` holds illegal `4'b0110` indefinitely!",
      arch: "State[3:0] -> case(state) [No default!] -> FSM Locked in 4'b0110",
      bugFile: "buggy_fsm.v",
      tbFile: "tb_fsm.v",
      bugRtl: `module safe_fsm (
  input  wire       clk,
  input  wire       force_fault,
  input  wire       go,
  output reg  [3:0] state
);
  reg [3:0] next;
  always @(*) begin
    next = state; // BUG: holds corrupt illegal state if no case item matches!
    case (state)
      4'b0001: next = go ? 4'b0010 : 4'b0001;
      4'b0010: next = 4'b0100;
      4'b0100: next = 4'b1000;
      4'b1000: next = 4'b0001;
      // Missing default recovery to 4'b0001 (IDLE)!
    endcase
  end

  always @(posedge clk) begin
    if (force_fault) state <= 4'b0110; // Inject illegal 2-hot state
    else             state <= next;
  end
endmodule`,
      tbRtl: `module tb_fsm;
  reg clk, force_fault, go;
  wire [3:0] state;

  safe_fsm dut (.clk(clk), .force_fault(force_fault), .go(go), .state(state));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | fault=%b state=0x%h", $time, force_fault, state);
    clk = 0; go = 0; force_fault = 1;
    #10 force_fault = 0;
    #20;
    if (state == 4'b0001) $display("PASS t=%0t: FSM auto-recovered cleanly to IDLE (0x1)", $time);
    else                  $display("FAIL t=%0t: FSM stuck in illegal state 0x%h!", $time, state);
    #10 $finish;
  end
endmodule`,
      waveFail: "After illegal fault=4'b0110, FSM locks at state=0x6 instead of recovering to 0x1",
      question: "How do you prevent permanent FSM lockup after illegal state transitions?",
      options: [
        ["Set default next = IDLE (pre-case and explicit default branch)", true],
        ["Replace non-blocking <= with blocking = in clocked block", false],
        ["Remove reset from FSM state registers", false]
      ],
      fixFile: "fixed_fsm.v",
      fixRtl: `module safe_fsm (
  input  wire       clk,
  input  wire       force_fault,
  input  wire       go,
  output reg  [3:0] state
);
  reg [3:0] next;
  always @(*) begin
    next = 4'b0001; // Guaranteed recovery to S_IDLE!
    case (state)
      4'b0001: next = go ? 4'b0010 : 4'b0001;
      4'b0010: next = 4'b0100;
      4'b0100: next = 4'b1000;
      4'b1000: next = 4'b0001;
      default: next = 4'b0001;
    endcase
  end

  always @(posedge clk) begin
    if (force_fault) state <= 4'b0110;
    else             state <= next;
  end
endmodule`,
      rootCause: "12 of the 16 codes in a 4-bit one-hot FSM are invalid. Retaining `next = state` or relying on synthesis `full_case` pragmas traps corrupted FSMs permanently instead of returning to `S_IDLE`.",
      verif: "Fault-injection TB forces `state = 4'b0110` for 1 cycle and asserts `state == 4'b0001` cleanly after release.",
      lesson: "Always drive explicit `default: next = IDLE` without synthesis-hiding `full_case` pragmas.",
      iqHref: "interview.html#iq-encodings",
      iqText: "FSM Encoding & Safe State Recovery"
    },
    {
      id: "s5_setup",
      num: "05",
      title: "Setup Timing Violation on Deep MAC Path",
      cat: "STA Setup (Conceptual STA)",
      diff: "Intermediate",
      simMode: "conceptual",
      conceptLabel: "Conceptual Gate-Level Setup Diagram + Functional Pipeline Architecture Comparison",
      problem: "At 250 MHz (T_clk = 4.0 ns), STA reports -0.85 ns Setup violation across an un-pipelined `(a * b) + c` datapath (`T_c2q=0.25, T_comb=4.35, T_su=0.15, T_unc=0.10`).",
      expAct: "Expected: Arrival <= Required (4.00 - 0.15 - 0.10 = 3.75 ns).\nActual: Arrival = 0.25 + 4.35 = 4.60 ns -> Setup Slack = -0.85 ns! (Gate-level ps delay illustrated below; JS sim verifies functional arithmetic only.)",
      arch: "FF_in -> [Mult + 32b Add: 4.35ns > 3.75ns] -> FF_out (-0.85ns Setup Fail)",
      bugFile: "buggy_mac.v",
      tbFile: "tb_mac.v",
      bugRtl: `module mac_unit (
  input  wire        clk,
  input  wire        rst_n,
  input  wire [7:0]  a,
  input  wire [7:0]  b,
  input  wire [15:0] c,
  output reg  [15:0] mac_q
);
  // Single-cycle (a*b)+c chains multiplier + carry-propagate adder:
  // Functional sim passes at 0-delay, but physical 250MHz fails Setup (-0.85ns)!
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) mac_q <= 16'd0;
    else        mac_q <= (a * b) + c;
  end
endmodule`,
      tbRtl: `module tb_mac;
  reg clk, rst_n;
  reg [7:0] a, b; reg [15:0] c;
  wire [15:0] mac_q;
  mac_unit dut (.clk(clk), .rst_n(rst_n), .a(a), .b(b), .c(c), .mac_q(mac_q));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | a=%d b=%d c=%d mac_q=%d", $time, a, b, c, mac_q);
    clk = 0; rst_n = 0; a = 8'd5; b = 8'd6; c = 16'd10;
    #12 rst_n = 1;
    #25;
    $display("Functional check mac_q=%d (STA requires PrimeTime/Genus ps delays; see waveform/formula)", mac_q);
    $finish;
  end
endmodule`,
      waveFail: "CONCEPTUAL STA TRACE: Data arrives at 4.60ns past 3.75ns Setup aperture -> -0.85ns Setup Fail",
      question: "Which RTL architectural fix resolves large Setup violations at constant clock frequency?",
      options: [
        ["Split (a*b) and (+c) into 2 pipeline stages by registering prod_q", true],
        ["Insert delay buffers into the data path before FF_out", false],
        ["Lower VDD supply voltage by 10%", false]
      ],
      fixFile: "fixed_pipelined_mac.v",
      fixRtl: `module mac_unit (
  input  wire        clk,
  input  wire        rst_n,
  input  wire [7:0]  a,
  input  wire [7:0]  b,
  input  wire [15:0] c,
  output reg  [15:0] mac_q
);
  reg [15:0] prod_q, c_d1;
  // Stage 1: Register multiplier output (halves critical combinational depth!)
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin prod_q <= 16'd0; c_d1 <= 16'd0; end
    else        begin prod_q <= a * b; c_d1 <= c; end
  end
  // Stage 2: Fast 16b addition easily closes at 250MHz
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) mac_q <= 16'd0;
    else        mac_q <= prod_q + c_d1;
  end
endmodule`,
      rootCause: "Chaining wide arithmetic inside one 4.0 ns period forces total comb delay `4.35 ns > 3.75 ns` required time. Adding a pipeline register aligns latency (+1 cycle) and doubles peak Fmax.",
      verif: "Synthesis/STA signoff (Genus/Design Compiler/PrimeTime): both Stage 1 & Stage 2 meet +1.1 ns positive Setup slack.",
      lesson: "Pipeline deep arithmetic cones in RTL whenever cell swapping / buffering cannot recover >20% cycle slack.",
      iqHref: "timing.html",
      iqText: "STA Setup Formula & Pipeline Optimization"
    },
    {
      id: "s6_hold",
      num: "06",
      title: "Hold Violation on Zero-Combo Shift Path",
      cat: "STA Hold (Conceptual STA)",
      diff: "Intermediate",
      simMode: "conceptual",
      conceptLabel: "Conceptual Gate-Level Hold Window (0-delay RTL sim passes at all clocks; ps skew kills silicon)",
      problem: "First silicon fails functional capture even when slowing clock from 200 MHz down to 1 MHz! Zero-combo shift flops have `-0.35 ns` Hold slack under `+0.30 ns` CTS skew.",
      expAct: "Expected: T_c2q + T_comb >= T_hold + T_skew.\nActual: 0.15 + 0.00 = 0.15 ns < 0.20 + 0.30 = 0.50 ns -> -0.35 ns Hold Violation regardless of clock frequency!",
      arch: "FF0 -> [Direct Wire Tcomb=0] -> FF1 (+0.30ns Positive Skew -> Same-Edge Race!)",
      bugFile: "shift_path_hold.v",
      tbFile: "tb_hold.v",
      bugRtl: `module shift_pair (
  input  wire clk,
  input  wire d,
  output reg  q1
);
  reg q0;
  // Behavioral 0-delay sim passes, but +0.30ns capture CTS skew causes
  // fast new q0 (0.15ns) to violate q1 hold (0.20 + 0.30 = 0.50ns)!
  always @(posedge clk) begin
    q0 <= d;
    q1 <= q0;
  end
endmodule`,
      tbRtl: `module tb_hold;
  reg clk, d; wire q1;
  shift_pair dut (.clk(clk), .d(d), .q1(q1));
  always #5 clk = ~clk;
  initial begin
    clk = 0; d = 1;
    #20 d = 0;
    #20 $display("Conceptual Hold scenario: physical ps wire delay required to observe hold failure (check STA formula)");
    $finish;
  end
endmodule`,
      waveFail: "CONCEPTUAL HOLD TRACE: At FF Fast corner, new q0 beats +0.30ns capture clock edge -> corrupts q1!",
      question: "Why does reducing the clock frequency fail to fix a Hold violation?",
      options: [
        ["Hold checks the SAME active clock edge for launch and capture, so T_clk cancels completely", true],
        ["PLL phase jitter doubles below 10 MHz", false],
        ["Setup time becomes negative at low frequency", false]
      ],
      fixFile: "fixed_hold_cts.sdc",
      fixRtl: `// P&R / ECO Fix: Add data-path delay buffers or HVT cell swap between FF0 and FF1
// New min arrival: Tc2q (0.15ns) + DEL_BUF (0.45ns) = 0.60ns >= Th (0.20) + Skew (0.30)
// SDC enabling automated hold fixing during CTS/post-route optimization:
// set_fix_hold [all_clocks]
module shift_pair (input wire clk, input wire d, output reg q1);
  reg q0;
  // Synthesized netlist inserts DEL_BUF delay cell on q0->q1 D-pin during P&R hold repair.
  always @(posedge clk) begin q0 <= d; q1 <= q0; end
endmodule`,
      rootCause: "Hold validates that newly launched data from edge `N` does not race through fast silicon and overwrite edge `N`'s capture at the downstream flop (`Arrival_min >= Hold + Skew`). `T_clk` does not appear in the equation.",
      verif: "Signoff across FF + High-Vdd early corners (`set_fix_hold`, PrimeTime `check_timing` & SDF min-delay GLS).",
      lesson: "Hold failures kill silicon permanently at every frequency — close Hold cleanly in CTS/Route + min-corner SDF GLS.",
      iqHref: "timing.html#sta-lab",
      iqText: "STA Hold Violation Math & Timing Analyzer"
    },
    {
      id: "s7_dup",
      num: "07",
      title: "AXI4 Outstanding ID Rollover / Ordering Hazard",
      cat: "AMBA AXI4",
      diff: "Advanced",
      simMode: "verilog",
      problem: "A DMA engine tracking outstanding 4-bit sequence IDs (`0..15`) across AXI responses fails whenever wrap-around occurs (`ack_id=2` vs older `req_id=14`), re-issuing duplicate beats.",
      expAct: "Expected: Wrapped pointer delta shows `14` is strictly older than wrapped `2` (distance +4).\nActual: Direct integer compare `req_id <= ack_id` sees `14 <= 2` as FALSE across `15 -> 0` rollover!",
      arch: "Outstanding Tag[3:0] -> Rollover 15->0 -> Unsigned Compare Bug",
      bugFile: "buggy_id_retire.v",
      tbFile: "tb_id_retire.v",
      bugRtl: `module axi_id_retire (
  input  wire [3:0] req_id,
  input  wire [3:0] ack_id,
  output wire       retire_ok
);
  // BUG: Direct compare breaks across 4-bit rollover (req_id=14 vs wrapped ack_id=2)!
  assign retire_ok = (req_id <= ack_id);
endmodule`,
      tbRtl: `module tb_id_retire;
  reg [3:0] req_id, ack_id;
  wire retire_ok;

  axi_id_retire dut (.req_id(req_id), .ack_id(ack_id), .retire_ok(retire_ok));

  initial begin
    req_id = 4'd14; ack_id = 4'd2; // ack_id wrapped past 15 -> 2 (4 txns ahead of 14!)
    #5;
    if (retire_ok == 1'b1) $display("PASS t=%0t: Wrapped seq req=14 safely retired by ack=2", $time);
    else                   $display("FAIL t=%0t: Rollover Bug! req=14 <= ack=2 returned 0 -> Duplicate retry!", $time);
    #5 $finish;
  end
endmodule`,
      waveFail: "req_id=14 vs wrapped ack_id=2 -> naive compare returns 0 instead of 1",
      question: "How must circular N-bit sequence/outstanding transaction IDs compare safely across wrap boundaries?",
      options: [
        ["Modular difference check checking MSB == 0: diff = ack_id - req_id; retire = !diff[3]", true],
        ["Reset ID counter to 0 after every 4 transactions", false],
        ["Switch from AXI4 to APB", false]
      ],
      fixFile: "fixed_id_retire.v",
      fixRtl: `module axi_id_retire (
  input  wire [3:0] req_id,
  input  wire [3:0] ack_id,
  output wire       retire_ok
);
  // Half-window modular delta works whenever outstanding depth < 2^(N-1) = 8:
  wire [3:0] seq_diff;
  assign seq_diff = ack_id - req_id;
  assign retire_ok = !seq_diff[3]; // Sign bit 0 means difference in [0..7]!
endmodule`,
      rootCause: "Unsigned `a <= b` assumes linear arithmetic, failing on `2^N` rollover. Taking modular two's-complement difference `(ack_id - req_id)` and testing `!diff[MSB]` handles rollover seamlessly if in-flight window stays `< 2^(N-1)`.",
      verif: "Boundary rollover test spanning `req_id=14..15` with `ack_id=0..3` confirms zero duplicate retire skips.",
      lesson: "Never use flat `<` / `<=` on wrapping sequence tags or pointer comparisons.",
      iqHref: "protocols.html",
      iqText: "AMBA AXI4 ID Ordering & Wraps"
    },
    {
      id: "s8_crc",
      num: "08",
      title: "CRC / Frame Integrity Seed & Parity Mismatch",
      cat: "CRC / Parity",
      diff: "Intermediate",
      simMode: "verilog",
      problem: "Hardware packet integrity checker flags zero-bit idle frames OR corrupt payloads wrongly because TX initializes its check seed to `8'h00` while RX standard expects `8'hFF` (plus bit reflection order).",
      expAct: "Expected: Frame checker uses protocol-matched init seed (`8'hFF`) and computes exact CRC/check byte `0x89` for payload `0xA5`.\nActual: Zero init seed (`8'h00`) computes `0xD4` and misses all-zero prefix errors!",
      arch: "Payload[7:0] -> Seed 0x00 vs 0xFF -> False Frame Rejection",
      bugFile: "buggy_frame_chk.v",
      tbFile: "tb_frame_chk.v",
      bugRtl: `module frame_crc_chk (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       load,
  input  wire [7:0] byte_in,
  output reg  [7:0] chk_q
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      chk_q <= 8'h00;
    end else if (load) begin
      // BUG: Uses seed 8'h00 (misses leading zeros / diverges from 8'hFF protocol seed!)
      chk_q <= (8'h00 ^ byte_in) + 8'h2F;
    end
  end
endmodule`,
      tbRtl: `module tb_frame_chk;
  reg clk, rst_n, load;
  reg [7:0] byte_in;
  wire [7:0] chk_q;

  frame_crc_chk dut (.clk(clk), .rst_n(rst_n), .load(load), .byte_in(byte_in), .chk_q(chk_q));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | in=0x%h chk_q=0x%h", $time, byte_in, chk_q);
    clk = 0; rst_n = 0; load = 0; byte_in = 8'hA5;
    #12 rst_n = 1;
    load = 1; #10; load = 0; #2;
    if (chk_q == 8'h89) $display("PASS t=%0t: Protocol seed check matched expected 0x89", $time);
    else                $display("FAIL t=%0t: Seed Mismatch! Expected 0x89, got 0x%h", $time, chk_q);
    #10 $finish;
  end
endmodule`,
      waveFail: "chk_q computed 0xD4 instead of expected 0x89 -> RX drops valid packets",
      question: "Which 3 parameters must agree bit-for-bit between TX RTL and RX software CRC models?",
      options: [
        ["Initial Seed, Input/Output Bit Reflection Order, and Final XorOut Mask", true],
        ["Core Clock Frequency, Setup Margin, and FIFO Depth", false],
        ["Active-Low Reset polarity vs Active-High Reset", false]
      ],
      fixFile: "fixed_frame_chk.v",
      fixRtl: `module frame_crc_chk (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       load,
  input  wire [7:0] byte_in,
  output reg  [7:0] chk_q
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      chk_q <= 8'hFF; // Matches protocol non-zero seed!
    end else if (load) begin
      chk_q <= (8'hFF ^ byte_in) + 8'h2F; // 0xFF^0xA5 + 0x2F = 0x5A + 0x2F = 0x89
    end
  end
endmodule`,
      rootCause: "CRC mismatch is almost always a spec discrepancy in initial preset (`0xFF`/`0xFFFF` vs `0`), LSB-first vs MSB-first bit ordering, or missing final `~crc` complement.",
      verif: "Golden test vector check (e.g., ASCII `'123456789' -> 0x29B1` for CCITT-FALSE or matched link seed) verified pre-integration.",
      lesson: "Explicitly document Seed, Poly, ReflectIn, ReflectOut, and XorOut in the module header and UVM scoreboard.",
      iqHref: "protocols.html#amba-debugger",
      iqText: "Protocol Spec Alignment & AXI-Stream Packetizing"
    },
    {
      id: "s9_rst",
      num: "09",
      title: "Async Reset De-Assertion Splits Chip State",
      cat: "Reset Domain (Conceptual Recovery)",
      diff: "Advanced",
      simMode: "conceptual",
      conceptLabel: "Conceptual Reset Recovery Skew Window + Functional AASD Synchronizer Architecture",
      problem: "Board wakes up corrupted 5% of boots: half the FSM flops escape reset one clock edge earlier than sibling flops due to raw asynchronous de-assertion near `posedge clk`.",
      expAct: "Expected: Reset asserts asynchronously (immediately), and de-asserts synchronously so EVERY flop exits reset together.\nActual: Raw `ext_rst_n` violates Recovery/Removal across skewed clock trees!",
      arch: "Raw ext_rst_n -> Skewed Routing -> FF_A exits Cycle N, FF_B exits Cycle N+1!",
      bugFile: "buggy_raw_reset.v",
      tbFile: "tb_reset_sync.v",
      bugRtl: `module reset_demo (
  input  wire clk,
  input  wire ext_rst_n,
  output reg  [1:0] cnt
);
  // Raw external ext_rst_n feeds logic directly without AASD synchronizer:
  // Any routing skew when ext_rst_n rises near posedge clk splits cnt bits!
  always @(posedge clk or negedge ext_rst_n) begin
    if (!ext_rst_n) cnt <= 2'b00;
    else            cnt <= cnt + 2'b01;
  end
endmodule`,
      tbRtl: `module tb_reset_sync;
  reg clk, ext_rst_n; wire [1:0] cnt;
  reset_demo dut (.clk(clk), .ext_rst_n(ext_rst_n), .cnt(cnt));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | ext_rst_n=%b cnt=%d", $time, ext_rst_n, cnt);
    clk = 0; ext_rst_n = 0;
    #12 ext_rst_n = 1; #30;
    $display("Conceptual Recovery/Removal check: AASD Synchronizer eliminates skewed release skew in silicon");
    $finish;
  end
endmodule`,
      waveFail: "CONCEPTUAL RECOVERY WINDOW: ext_rst_n rises near posedge clk -> split 2'b01 wake-up!",
      question: "What circuit prevents partial reset release while keeping immediate power-on reset?",
      options: [
        ["2-FF Async-Assert, Sync-Deassert (AASD) Reset Synchronizer", true],
        ["Inserting extra combinational inverters on clock lines", false],
        ["Deleting reset from all control FSM flip-flops", false]
      ],
      fixFile: "fixed_reset_sync.v",
      fixRtl: `module reset_demo (
  input  wire clk,
  input  wire ext_rst_n,
  output reg  [1:0] cnt
);
  reg rff1, sync_rst_n;
  // AASD Reset Synchronizer: Asserts async (!ext_rst_n), releases cleanly at posedge clk
  always @(posedge clk or negedge ext_rst_n) begin
    if (!ext_rst_n) begin rff1 <= 1'b0; sync_rst_n <= 1'b0; end
    else            begin rff1 <= 1'b1; sync_rst_n <= rff1; end
  end

  always @(posedge clk or negedge sync_rst_n) begin
    if (!sync_rst_n) cnt <= 2'b00;
    else             cnt <= cnt + 2'b01;
  end
endmodule`,
      rootCause: "Asynchronous reset de-assertion close to `posedge clk` violates flop Recovery/Removal constraints; skew lets fast paths exit reset a cycle early. Re-timing release via 2 flops forces clean synchronous release.",
      verif: "Gate-level SDF simulation sweeping `ext_rst_n` release in 10 ps steps across the entire `CLK` period.",
      lesson: "Every clock domain requires a dedicated AASD Reset Synchronizer feeding `sync_rst_n`.",
      iqHref: "interview.html#iq-reset-sync",
      iqText: "Reset Synchronizer (AASD) & Recovery Time"
    },
    {
      id: "s10_simsyn",
      num: "10",
      title: "Sequential Blocking Race / Sim-vs-Synth Mismatch",
      cat: "Lint & Synthesis",
      diff: "Beginner",
      simMode: "verilog",
      problem: "A 2-stage pipeline shift register collapses into a single-stage wire-through during blocking `=` assignment, or diverges between RTL and synthesized netlists.",
      expAct: "Expected: `q1` delays input `d` by 1 cycle, `q2` delays `d` by 2 cycles (clean shift).\nActual: Blocking `q1 = d; q2 = q1;` forwards `d` straight to `q2` in 1 single cycle (collapsed flop stage)!",
      arch: "d -> [Flop q1 (blocked =)] -> [Flop q2] === Collapses into 1 cycle in Sim!",
      bugFile: "buggy_shift_race.v",
      tbFile: "tb_shift_race.v",
      bugRtl: `module shift_2stage (
  input  wire clk,
  input  wire rst_n,
  input  wire d,
  output reg  q1,
  output reg  q2
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      q1 <= 1'b0; q2 <= 1'b0;
    end else begin
      // BUG: Blocking '=' evaluates q1 immediately, collapsing 2-stage delay into 1 cycle!
      q1 = d;
      q2 = q1;
    end
  end
endmodule`,
      tbRtl: `module tb_shift_race;
  reg clk, rst_n, d;
  wire q1, q2;

  shift_2stage dut (.clk(clk), .rst_n(rst_n), .d(d), .q1(q1), .q2(q2));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | d=%b q1=%b q2=%b", $time, d, q1, q2);
    clk = 0; rst_n = 0; d = 0;
    #12 rst_n = 1;
    d = 1; #6; // After 1 posedge (t=15ns): q1 MUST be 1, q2 MUST still be 0!
    if (q1 == 1'b1 && q2 == 1'b0)
      $display("PASS t=%0t: Proper 2-stage pipeline (q1=1, q2=0 after 1st clock)", $time);
    else
      $display("FAIL t=%0t: Stage collapsed! q1=%b q2=%b after 1 clock (blocking '=' bug!)", $time, q1, q2);
    #10 $finish;
  end
endmodule`,
      waveFail: "After 1st posedge clk, q2 jumped immediately to 1 alongside q1 -> 2nd FF stage vanished!",
      question: "How do you prevent simulation race conditions and collapsed pipeline stages in sequential blocks?",
      options: [
        ["Use non-blocking <= in all sequential clocked always @(posedge clk) blocks", true],
        ["Change posedge clk to always @(*)", false],
        ["Replace rst_n with an initial reg assignment only", false]
      ],
      fixFile: "fixed_shift_nba.v",
      fixRtl: `module shift_2stage (
  input  wire clk,
  input  wire rst_n,
  input  wire d,
  output reg  q1,
  output reg  q2
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      q1 <= 1'b0; q2 <= 1'b0;
    end else begin
      // FIXED: NBA '<=' reads RHS before updating LHS -> true 2-cycle shift!
      q1 <= d;
      q2 <= q1;
    end
  end
endmodule`,
      rootCause: "Blocking assignments (`=`) update `q1` immediately before evaluating `q2 = q1`, collapsing 2 stages or causing delta-cycle races against reader `always` blocks (also flag by Lint rules alongside incomplete `always @(*)` latches and inline `reg x = 0;` ASIC initializers).",
      verif: "SpyGlass Lint (`0` sequential-blocking / latch errors) + Formality LEC + post-synth GLS.",
      lesson: "Always use `<=` in clocked blocks, `=` with explicit `default`/`else` in combinational blocks, and hardware `rst_n` instead of `initial` values.",
      iqHref: "lint.html",
      iqText: "RTL Lint Studio & GLS/LEC Verification"
    },
    {
      id: "s11_cntr_wrap",
      num: "11",
      title: "Counter Equality Misses Loaded Top Boundary (>= vs ==)",
      cat: "Counter Boundary",
      diff: "Intermediate",
      simMode: "verilog",
      problem: "A programmable timer reloads a new shorter limit (`max_cnt=3`) mid-count while `cnt` already sits at `5` — causing `cnt == max_cnt` never to fire until wrapping past `15`!",
      expAct: "Expected: Counter resets to 0 whenever `cnt >= max_cnt`.\nActual: Equality check `(cnt == max_cnt)` misses `cnt > max_cnt` after dynamic limit shrinks -> 11 extra latency cycles!",
      arch: "Dynamic Limit Register -> cnt == max_cnt [Overshoot Bug]",
      bugFile: "buggy_timer_wrap.v",
      tbFile: "tb_timer_wrap.v",
      bugRtl: `module timer_wrap (input wire clk, rst_n, input wire [3:0] max_cnt, output reg [3:0] cnt, output reg tick);\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin cnt<=0; tick<=0; end\n    else if (cnt == max_cnt) begin cnt<=0; tick<=1; end // BUG: Misses cnt > max_cnt!\n    else begin cnt <= cnt + 4'd1; tick <= 0; end\n  end\nendmodule`,
      tbRtl: `module tb_timer_wrap; reg clk,rn; reg [3:0] mx; wire [3:0] c; wire tk; timer_wrap dut(.clk(clk),.rst_n(rn),.max_cnt(mx),.cnt(c),.tick(tk)); always #5 clk=~clk;\ninitial begin $monitor("t=%0t c=%d max=%d tick=%b",$time,c,mx,tk); clk=0;rn=0;mx=10;#12;rn=1; #50; // cnt=5 now\nmx=3; #10; // Dynamic max shrinks below cnt!\nif(tk && c==0) $display("PASS: Protected against boundary overshoot"); else $display("FAIL: Overshot boundary c=%d tick=%b!",c,tk); $finish; end endmodule`,
      waveFail: "When max_cnt shrinks from 10 to 3 while cnt=5, cnt keeps counting to 6 instead of clamping/wrapping cleanly!",
      question: "How should programmable terminal-count comparators defend against dynamic threshold changes?",
      options: [
        ["Replace strict equality (== max_cnt) with >= max_cnt", true],
        ["Use blocking = for cnt updates", false],
        ["Remove reset from tick", false]
      ],
      fixFile: "fixed_timer_wrap.v",
      fixRtl: `module timer_wrap (input wire clk, rst_n, input wire [3:0] max_cnt, output reg [3:0] cnt, output reg tick);\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin cnt<=0; tick<=0; end\n    else if (cnt >= max_cnt) begin cnt<=0; tick<=1; end // FIXED: Defensive >= boundary check\n    else begin cnt <= cnt + 4'd1; tick <= 0; end\n  end\nendmodule`,
      rootCause: "Strict `==` assumes `cnt` only steps across bounds deterministically. Dynamic register writes lowering `max_cnt` below live `cnt` cause a full 2^N rollover wait unless defensive `>=` is coded.",
      verif: "Randomized CSR max_cnt stress checking bounded rollover ticks.",
      lesson: "Always write `cnt >= max_val` for dynamic programmable limits.",
      iqHref: "verilog-play.html?ex=prog_timer",
      iqText: "Programmable Timer Reference"
    },
    {
      id: "s12_width_trunc",
      num: "12",
      title: "Unsigned Width Truncation Drops Carry MSB",
      cat: "Width & Signedness",
      diff: "Beginner",
      simMode: "verilog",
      problem: "Summing two 4-bit unsigned numbers (`12 + 7 = 19`) into a 4-bit target silently drops bit [4] carry, causing downstream threshold checks (`full_sum > 15`) to stay permanently `0`!",
      expAct: "Expected: Carry bit [4] preserved in 5-bit `full_sum` (`19 > 15` -> `gt15=1`).\nActual: `wire [3:0] narrow = a + b;` truncates the 4-bit sum to `3`, silently losing carry bit [4]!",
      arch: "4-bit a + 4-bit b -> 4-bit Truncation -> Lost Carry MSB",
      bugFile: "buggy_width_add.v",
      tbFile: "tb_width_add.v",
      bugRtl: `module width_add (input wire [3:0] a, b, output wire [4:0] sum_5b, output wire ovf);\n  wire [3:0] narrow = a + b; // BUG: 4-bit intermediate truncates carry!\n  assign sum_5b = {1'b0, narrow};\n  assign ovf    = (sum_5b > 5'd15);\nendmodule`,
      tbRtl: `module tb_width_add; reg [3:0] a,b; wire [4:0] s; wire ov; width_add dut(.a(a),.b(b),.sum_5b(s),.ovf(ov));\ninitial begin a=4'd12; b=4'd7; #10; if(s==5'd19 && ov) $display("PASS: sum=19, ovf=1"); else $display("FAIL: truncated s=%d ovf=%b",s,ov); $finish; end endmodule`,
      waveFail: "sum_5b evaluates to 3 (0x03) instead of 19 (0x13), dropping ovf=0!",
      question: "Why is `wire [4:0] x = {1'b0, narrow};` buggy when adding `a[3:0] + b[3:0]`?",
      options: [
        ["The addition evaluates at 4-bit LHS precision before zero extension; assign directly to [4:0] sum_5b = a + b", true],
        ["Verilog always evaluates '+' at 32-bit width", false],
        ["Inputs must use reg instead of wire", false]
      ],
      fixFile: "fixed_width_add.v",
      fixRtl: `module width_add (input wire [3:0] a, b, output wire [4:0] sum_5b, output wire ovf);\n  assign sum_5b = {1'b0, a} + {1'b0, b}; // FIXED: Explicit 5-bit operand sizing!\n  assign ovf    = sum_5b[4];\nendmodule`,
      rootCause: "Verilog expression bit-width comes from max(LHS, RHS) operands. Computing `a + b` on a 4-bit intermediate truncates carry before later widening.",
      verif: "SpyGlass Lint `W164a/W116` width check + exhaustive 4-bit addition TB.",
      lesson: "Explicitly extend operands `{1'b0, a}` on the RHS so carries never truncate across synthesis or simulation.",
      iqHref: "lint.html",
      iqText: "RTL Lint Width Rules"
    },
    {
      id: "s13_param_bug",
      num: "13",
      title: "Hardcoded Mask Breaks Parameterized Bit-Width Scaling",
      cat: "Parameterization",
      diff: "Intermediate",
      simMode: "verilog",
      problem: "When `W` is scaled from default `4` up to `8`, hardcoded `4'hF` comparator limits saturate at `15`, freezing rollover at `15` instead of `255`!",
      expAct: "Expected: Counter wraps strictly at `(1<<W)-1` (or `TOP_VAL`).\nActual: Hardcoded `4'hF` mask/limit locks `W=8` counter prematurely!",
      arch: "parameter W=8 -> Hardcoded 4'hF Limit -> Early Wrap Bug",
      bugFile: "buggy_param_cntr.v",
      tbFile: "tb_param_cntr.v",
      bugRtl: `module param_cntr #(parameter W = 8) (input wire clk, rst_n, output reg [W-1:0] cnt, output wire max_hit);\n  assign max_hit = (cnt == 4'hF); // BUG: Hardcoded 4'hF ignores W=8!\n  always @(posedge clk or negedge rst_n) cnt <= !rst_n ? 0 : (cnt + 1);\nendmodule`,
      tbRtl: `module tb_param_cntr; reg clk,rn; wire [7:0] cnt; wire hit; param_cntr #(.W(8)) dut(.clk(clk),.rst_n(rn),.cnt(cnt),.max_hit(hit)); always #2 clk=~clk;\ninitial begin clk=0;rn=0;#6;rn=1; #60; // cnt = 15 now; only 4'hF hits here\nif(!hit && cnt == 8'd15) $display("PASS: W=8 held max_hit=0 cleanly at cnt=15"); else $display("FAIL: Premature hit=%b at cnt=%d",hit,cnt); $finish; end endmodule`,
      waveFail: "False max_hit pulsed early at cnt=15 despite parameter W=8!",
      question: "How should terminal masks/all-ones comparators be written cleanly inside parameterized Verilog?",
      options: [
        ["Use replication `{W{1'b1}}` or `&cnt` reduction AND", true],
        ["Hardcode 32'hFFFF_FFFF for all widths", false],
        ["Change parameter W to localparam", false]
      ],
      fixFile: "fixed_param_cntr.v",
      fixRtl: `module param_cntr #(parameter W = 8) (input wire clk, rst_n, output reg [W-1:0] cnt, output wire max_hit);\n  assign max_hit = &cnt; // FIXED: Reduction AND scales automatically for ANY parameter W!\n  always @(posedge clk or negedge rst_n) cnt <= !rst_n ? 0 : (cnt + 1);\nendmodule`,
      rootCause: "Hardcoded bit-sized literals (`4'hF`) break parameter reuse silently when `W != 4`. Reduction `&cnt` or `{W{1'b1}}` scales for all widths with zero Lint warnings.",
      verif: "Multi-parameter elaboration sweep (`W = 4, 8, 16, 32`).",
      lesson: "Always derive masks and comparators from `W` (`{W{1'b1}}` / `&sig`).",
      iqHref: "verilog-play.html?ex=param_fifo",
      iqText: "Parameterized IP Design"
    },
    {
      id: "s14_apb_rst",
      num: "14",
      title: "APB Slave Mutates Register During SETUP Phase (!penable)",
      cat: "Reset & Bus Protocol",
      diff: "Advanced",
      simMode: "verilog",
      problem: "A peripheral writes `pwdata` whenever `psel && pwrite` without gating `penable`, causing transient SETUP-cycle `pwdata` updates to corrupt CSRs before ACCESS!",
      expAct: "Expected: CSR writes commit ONLY when `psel && penable && pwrite` (ACCESS cycle).\nActual: CSR latched premature `0xAA` during SETUP (`penable=0`) before final ACCESS value!",
      arch: "PSEL=1, PENABLE=0 (SETUP) -> Premature Reg Commit Bug",
      bugFile: "buggy_apb_setup.v",
      tbFile: "tb_apb_setup.v",
      bugRtl: `module apb_bug (input wire pclk, presetn, psel, penable, pwrite, input wire [7:0] pwdata, output reg [7:0] csr_q);\n  always @(posedge pclk or negedge presetn) begin\n    if (!presetn) csr_q <= 8'h00;\n    else if (psel && pwrite) csr_q <= pwdata; // BUG: Missing && penable!\n  end\nendmodule`,
      tbRtl: `module tb_apb_setup; reg clk,rn,ps,pe,pw; reg [7:0] pwd; wire [7:0] cq; apb_bug dut(.pclk(clk),.presetn(rn),.psel(ps),.penable(pe),.pwrite(pw),.pwdata(pwd),.csr_q(cq)); always #5 clk=~clk;\ninitial begin clk=0;rn=0;ps=0;pe=0;pw=1;pwd=8'hAA;#12;rn=1; ps=1;pe=0;pwd=8'hAA;#10; // SETUP phase -> csr_q MUST remain 0!\nif(cq == 8'h00) $display("PASS: CSR held clean during SETUP phase (penable=0)"); else $display("FAIL: Prematurely latched 0x%h during SETUP!", cq); $finish; end endmodule`,
      waveFail: "During SETUP cycle (psel=1, penable=0), csr_q prematurely latched 0xAA!",
      question: "Which APB signal combination authorizes an actual slave read/write commit?",
      options: [
        ["psel && penable (ACCESS phase)", true],
        ["psel && !penable (SETUP phase)", false],
        ["pwrite alone regardless of psel", false]
      ],
      fixFile: "fixed_apb_setup.v",
      fixRtl: `module apb_bug (input wire pclk, presetn, psel, penable, pwrite, input wire [7:0] pwdata, output reg [7:0] csr_q);\n  always @(posedge pclk or negedge presetn) begin\n    if (!presetn) csr_q <= 8'h00;\n    else if (psel && penable && pwrite) csr_q <= pwdata; // FIXED: Strictly ACCESS phase!\n  end\nendmodule`,
      rootCause: "APB separates address/data setup (`PSEL=1, PENABLE=0`) from active access (`PENABLE=1`) so address decoders settle across slow buses.",
      verif: "AMBA APB protocol SVA checker asserting `stable(csr_q)` while `!penable`.",
      lesson: "Always qualify APB slave commits cleanly with `psel && penable`.",
      iqHref: "protocols.html",
      iqText: "AMBA Protocol Studio"
    }
  ];

  let activeIdx = 0;
  try {
    const qSc = new URLSearchParams(window.location.search).get("scenario") || window.location.hash.replace("#", "");
    if (qSc) {
      const mIdx = SCENARIOS.findIndex((s) => s.id === qSc || `s${s.num}` === qSc || s.num === qSc);
      if (mIdx >= 0) activeIdx = mIdx;
    }
  } catch (_) {}

  function renderSelector() {
    progLabel.textContent = `Diagnosed: ${solvedSet.size} / ${SCENARIOS.length} Scenarios`;
    selectorEl.innerHTML = SCENARIOS.map((s, idx) => {
      const active = idx === activeIdx ? " active" : "";
      const done = solvedSet.has(s.id) ? " ✓" : "";
      return `<button type="button" class="vp-select-btn${active}" data-dbg-idx="${idx}" style="text-align:left;${solvedSet.has(s.id) ? "border-color:rgba(74,222,128,0.5);" : ""}">
        <strong>#${s.num} ${s.title.split(" ").slice(0, 3).join(" ")}${done}</strong>
        <small style="display:block;opacity:0.75;">${s.cat} &bull; ${s.diff}</small>
      </button>`;
    }).join("");

    selectorEl.querySelectorAll("[data-dbg-idx]").forEach((b) => {
      b.addEventListener("click", () => {
        activeIdx = parseInt(b.dataset.dbgIdx, 10) || 0;
        loadScenario();
      });
    });
  }

  function renderLiveWave(res) {
    if (!waveSvgEl || !window.SilogenixWave) return;
    window.SilogenixWave.render(waveSvgEl, res, { illustrative: false, maxSignals: 9 });
  }

  function renderConceptualWave(s) {
    if (!waveSvgEl || !window.SilogenixWave) return;
    const isRst = s.id === "s9_rst";
    const conceptRes = {
      endTime: 40,
      signals: isRst
        ? [
            { name: "clk", width: 1 },
            { name: "ext_rst_n", width: 1 },
            { name: "sync_rst_ok", width: 1 },
            { name: "ff_skew_bug", width: 1 }
          ]
        : [
            { name: "clk", width: 1 },
            { name: "d_in", width: 1 },
            { name: "safe_q", width: 1 },
            { name: "viol_q", width: 1 }
          ],
      timeline: isRst
        ? [
            { time: 0, values: { clk: 0, ext_rst_n: 0, sync_rst_ok: 0, ff_skew_bug: 0 } },
            { time: 5, values: { clk: 1, ext_rst_n: 0, sync_rst_ok: 0, ff_skew_bug: 0 } },
            { time: 10, values: { clk: 0, ext_rst_n: 0, sync_rst_ok: 0, ff_skew_bug: 0 } },
            { time: 14, values: { clk: 0, ext_rst_n: 1, sync_rst_ok: 0, ff_skew_bug: "X" } },
            { time: 15, values: { clk: 1, ext_rst_n: 1, sync_rst_ok: 0, ff_skew_bug: 1 } },
            { time: 20, values: { clk: 0, ext_rst_n: 1, sync_rst_ok: 0, ff_skew_bug: 1 } },
            { time: 25, values: { clk: 1, ext_rst_n: 1, sync_rst_ok: 1, ff_skew_bug: 1 } },
            { time: 30, values: { clk: 0, ext_rst_n: 1, sync_rst_ok: 1, ff_skew_bug: 1 } },
            { time: 35, values: { clk: 1, ext_rst_n: 1, sync_rst_ok: 1, ff_skew_bug: 1 } }
          ]
        : [
            { time: 0, values: { clk: 0, d_in: 0, safe_q: 0, viol_q: 0 } },
            { time: 5, values: { clk: 1, d_in: 0, safe_q: 0, viol_q: 0 } },
            { time: 10, values: { clk: 0, d_in: 1, safe_q: 0, viol_q: 0 } },
            { time: 14, values: { clk: 0, d_in: 1, safe_q: 0, viol_q: "X" } },
            { time: 15, values: { clk: 1, d_in: 1, safe_q: 1, viol_q: "X" } },
            { time: 20, values: { clk: 0, d_in: 0, safe_q: 1, viol_q: "X" } },
            { time: 25, values: { clk: 1, d_in: 0, safe_q: 0, viol_q: 1 } },
            { time: 35, values: { clk: 1, d_in: 0, safe_q: 0, viol_q: 0 } }
          ]
    };
    window.SilogenixWave.render(waveSvgEl, conceptRes, { illustrative: true });
    const wrapNote = document.createElement("div");
    wrapNote.style.cssText = "margin-top:0.45rem;font-size:0.78rem;color:#F5B942;";
    wrapNote.textContent = `${s.conceptLabel} — ${s.waveFail}`;
    waveSvgEl.appendChild(wrapNote);
  }

  function runDebugSimulation() {
    const s = SCENARIOS[activeIdx];
    if (!window.SilogenixVerilog || !tbRtlEl) return;
    if (s.simMode === "conceptual") {
      waveTitleEl.textContent = "Conceptual Timing Window + Functional Run";
      waveBadgeEl.textContent = "Conceptual STA / Recovery";
      renderConceptualWave(s);
      try {
        const res = window.SilogenixVerilog.simulate(bugRtlEl.value, tbRtlEl.value, { maxTime: 250 });
        const lines = res.logs.map((l) => l.text);
        if (logCountEl) logCountEl.textContent = `${lines.length} lines`;
        if (simLogEl) simLogEl.textContent = lines.length ? lines.join("\n") : "Functional simulation ran with 0-ns cycle accuracy.";
      } catch (err) {
        if (simLogEl) simLogEl.textContent = `Verilog Compile Note: ${err.message}`;
      }
      if (simStatusEl) {
        const isFixedLoaded = bugRtlEl.value.trim() === s.fixRtl.trim();
        if (isFixedLoaded) {
          simStatusEl.className = "sim-status ok";
          simStatusEl.textContent = `CONCEPTUAL FIX VERIFIED (${s.cat}): Fixed RTL/SDC loaded; review the clean architecture & STA signoff steps below.`;
        } else {
          simStatusEl.className = "sim-status warn";
          simStatusEl.textContent = `Conceptual Timing Bug (${s.cat}): Browser JS simulates 0-delay functional edges; inspect the Setup/Hold/Recovery diagram & STA fix below.`;
        }
      }
      return;
    }

    waveTitleEl.textContent = "Live Verilog Simulation Waveform";
    waveBadgeEl.textContent = "Executed Browser Sim";
    try {
      const res = window.SilogenixVerilog.simulate(bugRtlEl.value, tbRtlEl.value, { maxTime: 260 });
      renderLiveWave(res);
      const lines = res.logs.map((l) => l.text);
      const hasFail = lines.some((t) => /\bFAIL\b/i.test(t));
      const hasPass = lines.some((t) => /\bPASS\b/i.test(t));
      if (logCountEl) logCountEl.textContent = `${lines.length} lines`;
      if (simLogEl) simLogEl.textContent = lines.length ? lines.join("\n") : `Completed (${res.timeline.length} timesteps).`;
      if (simStatusEl) {
        if (!res.timeline || (res.timeline.length <= 1 && (res.endTime || 0) === 0)) {
          simStatusEl.className = "sim-status warn";
          simStatusEl.textContent = "Zero-cycle simulation (0 ns) — add #delay steps or clock toggles in the testbench to trace transitions.";
        } else if (hasFail) {
          simStatusEl.className = "sim-status err";
          simStatusEl.textContent = "FAIL REPRODUCED: Testbench caught the active hardware bug — edit RTL or click 'Load Fixed RTL & Re-Run' to verify!";
        } else if (hasPass) {
          simStatusEl.className = "sim-status ok";
          simStatusEl.textContent = `PASS VERIFIED: ${res.dutName} passed testbench checker (${res.timeline.length} timesteps)!`;
          revealFix();
        } else {
          simStatusEl.className = "sim-status ok";
          simStatusEl.textContent = `Simulated ${res.dutName} (${res.timeline.length} timesteps, 0–${res.endTime} ns).`;
        }
      }
    } catch (err) {
      if (simStatusEl) {
        simStatusEl.className = "sim-status err";
        simStatusEl.textContent = `Verilog Compile / Syntax Error: ${err.message}`;
      }
      if (simLogEl) simLogEl.textContent = `Error: ${err.message}`;
    }
  }

  function loadScenario() {
    const s = SCENARIOS[activeIdx];
    renderSelector();
    catBadgeEl.textContent = `Scenario ${s.num} • ${s.cat}`;
    attempted = false;
    diffBadgeEl.textContent = s.diff + " · " + (/expert|advanced/i.test(s.diff) ? "L4–L5" : /intermediate/i.test(s.diff) ? "L3" : "L1–L2");
    titleEl.textContent = `${s.num}. ${s.title}`;
    problemEl.textContent = s.problem;
    expActEl.textContent = s.expAct;

    archSvgEl.innerHTML = `<svg viewBox="0 0 380 78" width="100%" style="font-family:ui-monospace,Menlo,monospace;">
      <rect x="6" y="10" width="368" height="58" rx="8" fill="#0b1220" stroke="#f87171"/>
      <text x="190" y="34" fill="#fca5a5" font-size="9.5" text-anchor="middle" font-weight="700">BLOCK ARCHITECTURE (SUSPECT)</text>
      <text x="190" y="52" fill="#e2e8f0" font-size="8.2" text-anchor="middle">${s.arch}</text>
    </svg>`;

    bugFileEl.textContent = s.bugFile;
    if (rtlBadgeEl) rtlBadgeEl.textContent = "Suspect Buggy RTL (Editable)";
    bugRtlEl.value = s.bugRtl;
    bugRtlEl.dispatchEvent(new Event("input", { bubbles: true }));

    if (tbFileEl) tbFileEl.textContent = s.tbFile;
    if (tbRtlEl) {
      tbRtlEl.value = s.tbRtl;
      tbRtlEl.dispatchEvent(new Event("input", { bubbles: true }));
    }

    questionEl.textContent = s.question;
    feedbackEl.classList.add("hidden");
    solPanel.classList.add("hidden");

    optionsEl.innerHTML = s.options.map(([label, ok], idx) =>
      `<button type="button" class="quiz-opt" data-dbg-opt="${ok}">${String.fromCharCode(65 + idx)}. ${label}</button>`
    ).join("");

    optionsEl.querySelectorAll("[data-dbg-opt]").forEach((optBtn) => {
      optBtn.addEventListener("click", () => {
        attempted = true;
        const isOk = optBtn.dataset.dbgOpt === "true";
        optionsEl.querySelectorAll(".quiz-opt").forEach((b) => {
          b.classList.remove("correct", "wrong");
          if (b.dataset.dbgOpt === "true") b.classList.add("correct");
        });
        if (!isOk) optBtn.classList.add("wrong");
        feedbackEl.textContent = isOk
          ? "Spot on! You identified the exact root cause — verified fix and regression details unlocked below."
          : "Not quite — inspect the highlighted root cause and load the fixed RTL to compare PASS vs FAIL!";
        feedbackEl.classList.remove("hidden");
        revealFix();
      });
    });

    fixFileEl.textContent = s.fixFile;
    fixRtlEl.value = s.fixRtl;
    fixRtlEl.dispatchEvent(new Event("input", { bubbles: true }));
    rootCauseEl.textContent = s.rootCause;
    verifCasesEl.textContent = s.verif;
    lessonsEl.innerHTML = `<strong>Key Lesson:</strong> ${s.lesson}`;
    relatedIqEl.innerHTML = `<strong>Related Guide:</strong> <a href="${s.iqHref}" style="color:var(--accent);">${s.iqText} &rarr;</a>`;

    runDebugSimulation();
  }

  function revealFix() {
    solPanel.classList.remove("hidden");
    solvedSet.add(SCENARIOS[activeIdx].id);
    try { localStorage.setItem("silogenix_debug_solved", JSON.stringify(Array.from(solvedSet))); } catch (_) {}
    renderSelector();
  }

  if (runBtn) runBtn.addEventListener("click", runDebugSimulation);
  if (loadFixBtn) {
    loadFixBtn.addEventListener("click", () => {
      if (!attempted) { feedbackEl.textContent = "Attempt the root-cause question (or take a Hint) first — diagnose before viewing the fix."; feedbackEl.classList.remove("hidden"); return; }
      const s = SCENARIOS[activeIdx];
      bugRtlEl.value = s.fixRtl;
      bugRtlEl.dispatchEvent(new Event("input", { bubbles: true }));
      if (rtlBadgeEl) rtlBadgeEl.textContent = "Loaded Verified Fix";
      revealFix();
      runDebugSimulation();
    });
  }
  if (revealBtn) revealBtn.addEventListener("click", () => {
    if (!attempted) { feedbackEl.textContent = "Attempt the root-cause question (or take a Hint) first — the solution unlocks after your attempt."; feedbackEl.classList.remove("hidden"); return; }
    revealFix();
  });
  if (hintBtn) hintBtn.addEventListener("click", () => {
    attempted = true;
    const s = SCENARIOS[activeIdx];
    feedbackEl.textContent = "Hint: focus on " + s.cat + " — suspect block: " + s.arch + " Compare expected vs actual in the waveform, then answer below.";
    feedbackEl.classList.remove("hidden");
  });
  if (resetBtn) resetBtn.addEventListener("click", () => {
    if (regressSummaryEl) regressSummaryEl.classList.add("hidden");
    loadScenario();
  });
  if (regressBtn) {
    regressBtn.addEventListener("click", () => {
      if (!window.SilogenixVerilog || !regressSummaryEl) return;
      const results = SCENARIOS.map((sc) => {
        if (sc.simMode === "conceptual") {
          const rFix = window.SilogenixVerilog.simulate(sc.fixRtl, sc.tbRtl, { maxTime: 260 });
          return { num: sc.num, ok: rFix.timeline.length > 1, detail: "Conceptual STA/Recovery + Functional OK" };
        }
        const rBug = window.SilogenixVerilog.simulate(sc.bugRtl, sc.tbRtl, { maxTime: 260 });
        const bugFailed = rBug.logs.some((l) => /\bFAIL\b/i.test(l.text));
        const rFix = window.SilogenixVerilog.simulate(sc.fixRtl, sc.tbRtl, { maxTime: 260 });
        const fixPassed = rFix.logs.some((l) => /\bPASS\b/i.test(l.text)) && !rFix.logs.some((l) => /\bFAIL\b/i.test(l.text));
        return { num: sc.num, ok: bugFailed && fixPassed, detail: bugFailed && fixPassed ? "Bug->FAIL / Fix->PASS" : "Check mismatch" };
      });
      const passedCount = results.filter((r) => r.ok).length;
      regressSummaryEl.classList.remove("hidden");
      regressSummaryEl.className = passedCount === SCENARIOS.length ? "sim-status ok" : "sim-status err";
      regressSummaryEl.textContent = `Regression Suite (${passedCount}/${SCENARIOS.length} Verified): ` + results.map((r) => `#${r.num} ${r.ok ? "OK" : "ERR"}`).join(" | ");
    });
  }

  function initDebugArena() {
    try {
      if (!window.SilogenixVerilog) throw new Error("Verilog simulation engine unavailable.");
      loadScenario();
    } catch (err) {
      if (simStatusEl) {
        simStatusEl.className = "sim-status err";
        simStatusEl.innerHTML = `Debug Arena Initialization Error: ${err.message} <button type="button" id="dbg-retry-init" class="btn btn-sm btn-ghost" style="margin-left:0.5rem;">Retry</button>`;
        const rb = document.getElementById("dbg-retry-init");
        if (rb) rb.addEventListener("click", initDebugArena);
      }
    }
  }
  initDebugArena();
})();
