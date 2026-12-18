/* Veltrix V2 — Flagship Silicon Debug Arena (10 Real-World Scenarios) */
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
  const waveSvgEl = document.getElementById("dbg-wave-svg");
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
  const revealBtn = document.getElementById("dbg-reveal-btn");
  const resetBtn = document.getElementById("dbg-reset-btn");
  const progLabel = document.getElementById("dbg-progress-label");

  if (!selectorEl || !bugRtlEl) return;

  const solvedSet = new Set();
  try {
    JSON.parse(localStorage.getItem("veltrix_debug_solved") || "[]").forEach((id) => solvedSet.add(id));
  } catch (_) {}

  const SCENARIOS = [
    {
      id: "s1_fifo",
      num: "01",
      title: "FIFO Data Corruption on Simultaneous Read/Write",
      cat: "FIFO & Occupancy",
      diff: "Intermediate",
      problem: "A 16-entry synchronous FIFO intermittently drops occupancy count on cycles where wr_en and rd_en pulse simultaneously, triggering silent overwrite on later bursts.",
      expAct: "Expected: When wr_en=1 & rd_en=1 simultaneously (non-empty/non-full), count stays invariant.\nActual: Separate if(wr_en) count<=count+1 and if(rd_en) count<=count-1; second non-blocking wins -> loses 1 count!",
      arch: "WR/RD Ptrs -> SRAM[15:0] -> Separate if(wr)/if(rd) Count",
      bugFile: "buggy_fifo.v",
      bugRtl: `always @(posedge clk or negedge rst_n) begin
  if (!rst_n) count <= 0;
  else begin
    if (wr_en && !full)  count <= count + 1;
    if (rd_en && !empty) count <= count - 1; // BUG: overwrites wr_en update!
  end
end`,
      waveFail: "wr_en=1, rd_en=1 -> count drops N to N-1 instead of holding at N",
      question: "Why did simultaneous wr_en=1 and rd_en=1 corrupt count?",
      options: [
        ["The second <= statement scheduled on count overrides the first update in NBA region", true],
        ["The dual-port SRAM address decoder needs an extra wait state", false],
        ["MSB wrap comparison must use Gray code in single-clock FIFOs", false]
      ],
      fixFile: "fixed_fifo.v",
      fixRtl: `wire do_wr = wr_en && (!full || rd_en); // Optional: allow write when popping full FIFO
wire do_rd = rd_en && !empty;
always @(posedge clk or negedge rst_n) begin
  if (!rst_n) count <= 0;
  else case ({do_wr, do_rd})
    2'b10:   count <= count + 1'b1;
    2'b01:   count <= count - 1'b1;
    default: count <= count; // Hold invariant on 2'b11 and 2'b00!
  endcase
end`,
      rootCause: "In Verilog, two independent non-blocking assignments to the same `reg` inside one clock edge keep only the LAST executed NBA assignment in the NBA queue. Using `case({do_wr, do_rd})` handles `2'b11` cleanly.",
      verif: "Test Cases:\n1) Fill to depth-1, assert wr_en & rd_en together for 20 cycles -> count must hold.\n2) Push & pop simultaneously when empty/full boundaries hit.",
      lesson: "Always combine mutually affecting FIFO increment/decrement updates into one prioritized `case({do_wr, do_rd})` structure.",
      iqHref: "interview.html#iq-full-empty",
      iqText: "Async FIFO Full/Empty & Occupancy Tracking"
    },
    {
      id: "s2_axi",
      num: "02",
      title: "AXI4 Write Channel Deadlock Under Backpressure",
      cat: "AMBA AXI4",
      diff: "Advanced",
      problem: "SOC Master and Custom Slave hang permanently with AWVALID=0, AWREADY=0, WVALID=0, WREADY=0 as soon as a bridge transfer starts.",
      expAct: "Expected: Master drives AWVALID=1 regardless of AWREADY.\nActual: Master waits for (AWREADY == 1) before asserting AWVALID, while Slave waits for AWVALID before raising AWREADY!",
      arch: "AXI Master <-- Deadlock Wait Cycle --> AXI Slave",
      bugFile: "buggy_axi_master.v",
      bugRtl: `always @(posedge aclk or negedge aresetn) begin
  if (!aresetn) awvalid <= 1'b0;
  else if (start_tx && awready) // BUG: Illegal dependency on AWREADY!
    awvalid <= 1'b1;
end`,
      waveFail: "awready=0 -> master blocks awvalid=0 -> slave stays awready=0 FOREVER",
      question: "Which AXI4 handshake dependency rule was violated here?",
      options: [
        ["Master VALID must NEVER wait for Slave READY before asserting", true],
        ["Slave BVALID must arrive before WLAST completes", false],
        ["AWID must stay equal to ARID on every beat", false]
      ],
      fixFile: "fixed_axi_master.v",
      fixRtl: `always @(posedge aclk or negedge aresetn) begin
  if (!aresetn) awvalid <= 1'b0;
  else if (start_tx && !awvalid) awvalid <= 1'b1;      // Assert independently!
  else if (awvalid && awready)   awvalid <= 1'b0;      // Deassert only on handshake
end`,
      rootCause: "Per AMBA AXI4 Section A3.2.1, a source MUST assert `VALID` independently without waiting for `READY`. Once asserted, it holds `VALID=1` and stable address/data until `VALID && READY` samples high.",
      verif: "SVA Check: property p_no_deadlock: start_tx |-> ##[1:4] awvalid; + Slave VIP driving READY=0 until AWVALID=1.",
      lesson: "Decouple `VALID` assertion from slave `READY` to eliminate combinational/circular bus deadlocks.",
      iqHref: "interview.html#iq-axi-masterclass",
      iqText: "AXI4 5-Channel Rules & VALID/READY SVA"
    },
    {
      id: "s3_cdc",
      num: "03",
      title: "CDC Single-Cycle Fast Pulse Data Loss (100M -> 25M)",
      cat: "CDC Crossing",
      diff: "Intermediate",
      problem: "A 100 MHz DMA interrupt pulse (`10 ns` wide) routed through a plain 2-FF synchronizer drops 3 out of 4 events inside a `25 MHz` (`40 ns`) receiver domain.",
      expAct: "Expected: Every pulse triggers 1 clean rx_irq pulse.\nActual: Plain 2-FF only samples at posedge rx_clk (every 40 ns), missing 10 ns pulses falling between edges!",
      arch: "100MHz Pulse (10ns) -> [Plain 2-FF Only] -> 25MHz RX (40ns)",
      bugFile: "buggy_cdc_pulse.v",
      bugRtl: `// 100 MHz pulse directly enters 25 MHz 2-FF sync without toggling!
always @(posedge rx_clk_25m) begin
  s1 <= irq_pulse_100m;
  s2 <= s1; // Misses 10ns pulses whenever posedge rx_clk doesn't overlap!
end`,
      waveFail: "irq_pulse_100m=1 happens between rx_clk edges -> s2 remains flat 0",
      question: "What synchronizer architecture guarantees 100% capture from 100 MHz to 25 MHz (assuming spacing >= 2*T_rx)?",
      options: [
        ["Toggle-FF in TX + 2-FF Sync in RX + XOR Edge Detector", true],
        ["Adding a 3rd FF stage in the RX 25 MHz domain", false],
        ["Connecting rx_clk_25m directly to TX flop preset", false]
      ],
      fixFile: "fixed_toggle_pulse_sync.v",
      fixRtl: `// TX Domain (100 MHz): Convert narrow pulse into persistent Toggle level
always @(posedge tx_clk) if (!rst_n) tog_tx <= 0; else tog_tx <= tog_tx ^ irq_pulse_100m;
// RX Domain (25 MHz): 2-FF sync + XOR edge detector
always @(posedge rx_clk) {s3, s2, s1} <= {s2, s1, tog_tx};
assign rx_irq = s2 ^ s3; // Emits clean 1-cycle 25MHz pulse on every toggle`,
      rootCause: "Fast-to-slow narrow pulses violate the Nyquist/sampling condition (`pulse_width < T_dst_clk`). Converting pulse transitions into level reversals (Toggle-FF) stretches each event cleanly until sampled.",
      verif: "Test Cases: Sweep TX pulse start phase across 0..39 ns relative to rx_clk; assert 100% toggle-to-pulse recovery.",
      lesson: "Never pass single-cycle fast pulses through a plain level 2-FF synchronizer; use Toggle Sync or Gray Counter FIFO for back-to-back bursts.",
      iqHref: "interview.html#iq-toggle-pulse-sync",
      iqText: "Toggle & Pulse Synchronizers (Fast-to-Slow)"
    },
    {
      id: "s4_fsm",
      num: "04",
      title: "One-Hot FSM Stuck Permanently in Illegal State",
      cat: "FSM Safety",
      diff: "Beginner",
      problem: "Following an un-synchronized input glitch or radiation SEU bit flip, a 4-state one-hot controller freezes permanently (`next_state` stuck X/locked) until board power cycle.",
      expAct: "Expected: Any corrupted state returns smoothly to IDLE next cycle.\nActual: Case statement lacks `default:` branch and synthesis optimizes out unreachable 0000 / 1111 states!",
      arch: "State[3:0] -> case(state) [No Default!] -> Stuck State Loop",
      bugFile: "buggy_fsm.v",
      bugRtl: `always @(*) begin
  case (state) // BUG: Missing default assignment & missing unique_default!
    4'b0001: next = go ? 4'b0010 : 4'b0001;
    4'b0010: next = 4'b0100;
    4'b0100: next = 4'b1000;
    4'b1000: next = 4'b0001;
  endcase
end`,
      waveFail: "state enters 4'b0000 -> next holds 4'bxxxx (or holds 4'b0000) indefinitely",
      question: "How do you prevent permanent FSM lockup in mission-critical ASICs?",
      options: [
        ["Assign explicit pre-case default next = IDLE + safe FSM encoding attributes", true],
        ["Convert synchronous non-blocking <= into blocking =", false],
        ["Remove async reset from state flops", false]
      ],
      fixFile: "fixed_fsm.v",
      fixRtl: `always @(*) begin
  next = S_IDLE; // Guaranteed safe fallback for all 12 illegal one-hot codes!
  case (state)
    S_IDLE: next = go ? S_REQ : S_IDLE;
    S_REQ:  next = S_WAIT;
    S_WAIT: next = S_DONE;
    S_DONE: next = S_IDLE;
    default: next = S_IDLE;
  endcase
end`,
      rootCause: "Synthesis tools exploit full-case/unused states for area reduction unless safe fallback defaults (`default: next = S_IDLE`) or tool pragmas (`synopsys full_case` avoided + safe FSM encoding) force explicit recovery paths.",
      verif: "UVM / Formal test: force state = 4'b0000 or 4'b0110, clock 1 cycle, verify state == S_IDLE.",
      lesson: "Always specify explicit pre-case defaults + `default:` recovery to `IDLE`, especially on one-hot controllers.",
      iqHref: "interview.html#iq-latch",
      iqText: "FSM State Recovery & Inferred Latches"
    },
    {
      id: "s5_setup",
      num: "05",
      title: "Setup Timing Violation on Deep 32-Bit Multiplier Path",
      cat: "STA Setup",
      diff: "Intermediate",
      problem: "At `250 MHz` (`T_clk = 4.0 ns`), STA reports `-0.85 ns` Setup violation across an un-pipelined `(a * b) + c` datapath (`T_c2q=0.25, T_comb=4.35, T_su=0.15, T_unc=0.10`).",
      expAct: "Expected: Arrival <= Required (4.00 - 0.15 - 0.10 = 3.75 ns).\nActual: Arrival = 0.25 + 4.35 = 4.60 ns -> Slack = -0.85 ns!",
      arch: "FF_in -> [16b Mult + 32b Add: 4.35ns] -> FF_out (4.0ns Period)",
      bugFile: "buggy_mac.v",
      bugRtl: `always @(posedge clk) begin
  mac_q <= (a_q * b_q) + c_q; // Single-cycle 4.35ns combinational depth fails 250 MHz!
end`,
      waveFail: "DATA arrives at 4.60ns, overlapping setup aperture [3.75..4.00ns] -> corrupt!",
      question: "Which RTL architectural change yields the largest Setup margin improvement at 250 MHz?",
      options: [
        ["Pipeline the multiplier and adder across 2 stages (register prod_q)", true],
        ["Insert 2 delay buffers before FF_out.D", false],
        ["Lower VDD supply voltage by 10%", false]
      ],
      fixFile: "fixed_mac.v",
      fixRtl: `// Stage 1: Register partial product (cuts max T_comb in half!)
always @(posedge clk) prod_q <= a_q * b_q;
// Stage 2: Accumulate cleanly within 4.0ns clock cycle
always @(posedge clk) mac_q  <= prod_q + c_q;`,
      rootCause: "Chaining multiplier + wide carry-propagate adder into 1 clock creates excessive logic depth (`4.35 ns > 3.75 ns`). Pipelining cuts critical path delay nearly in half (+1 cycle latency).",
      verif: "PrimeTime STA re-run after retiming/pipelining: both Stage 1 & Stage 2 paths achieve > +1.1 ns positive setup slack.",
      lesson: "Break deep combinational datapaths at balanced pipeline boundaries rather than relying purely on LVT cell swaps.",
      iqHref: "timing.html",
      iqText: "STA Setup Math & Pipelining"
    },
    {
      id: "s6_hold",
      num: "06",
      title: "Hold Timing Violation on Zero-Combo Scan / Shift Path",
      cat: "STA Hold",
      diff: "Intermediate",
      problem: "First silicon fails functional capture even when slowing clock frequency down from 200 MHz to 1 MHz! Timing report shows `-0.35 ns` Hold violation between adjacent back-to-back flops.",
      expAct: "Expected: T_c2q + T_comb >= T_hold + T_skew.\nActual: T_c2q (0.15) + T_comb (0.00) = 0.15 ns < T_hold (0.20) + T_skew (+0.30) = 0.50 ns!",
      arch: "FF0 -> [Direct Wire Tcomb=0] -> FF1 (Clock Skew +0.30ns)",
      bugFile: "shift_path.v",
      bugRtl: `// Zero-delay back-to-back flop path + 0.30ns positive capture CTS skew:
// Even at 1 Hz clock, new Q overwrites old Q on same active edge!
always @(posedge clk) begin
  s1 <= s0;
end`,
      waveFail: "Slowing clock to 1 MHz does NOT fix Hold! New s0 overwrites s1 at capture edge",
      question: "Why does reducing the clock frequency fail to fix a Hold violation?",
      options: [
        ["Hold verifies launch and capture on the SAME clock edge, independent of T_clk", true],
        ["PLL jitter increases when frequency decreases", false],
        ["Gate resistance drops at lower switching frequency", false]
      ],
      fixFile: "fixed_hold_constraints.sdc",
      fixRtl: `// Fix Hold in Synthesis/P&R by inserting data-path delay buffers or HVT swap:
// T_c2q (0.15) + DELBUF (0.45) = 0.60 ns >= Th (0.20) + Skew (0.30) = 0.50 ns!
set_fix_hold [all_clocks]
// Or post-route ECO: insert DEL4/BUF_X1 HVT cell on s0 -> s1/D path`,
      rootCause: "Hold ensures launched data from edge `t=0` doesn't race ahead of the capture edge `t=0 + T_skew` and corrupt the previous value. Since both edges belong to the *same* cycle, `T_clk` cancels completely!",
      verif: "Verify Hold across FF (Fast-Fast) High-Voltage corner (`early` bounds) until worst Hold slack > +0.05 ns.",
      lesson: "Zero-combo back-to-back paths across high CTS clock skew must be padded with delay cells before tape-out.",
      iqHref: "interview.html#iq-hold-fatal",
      iqText: "Hold Violation Math & Why Hold Kills Silicon"
    },
    {
      id: "s7_dup",
      num: "07",
      title: "Duplicate Packet / Flit After Replay Retry Wrap",
      cat: "UCIe / PCIe Replay",
      diff: "Advanced",
      problem: "During high-rate D2D link noise injection, an ACK/NAK Replay Buffer re-transmits packets whose ACK already retired earlier, injecting duplicate packets into the receiver.",
      expAct: "Expected: ACK retires seq# up to ack_seq_q; only >= ack_seq+1 replays.\nActual: Unsigned pointer comparison breaks when 8-bit seq_id wraps from 255 -> 0!",
      arch: "TX Replay Buffer (seq 0..255) -> CRC Error -> Bad Seq Compare -> Duplicate!",
      bugFile: "buggy_replay.v",
      bugRtl: `// BUG: Direct '<=' breaks when seq_num wraps around 255 -> 0!
wire retire_flit = (flit_seq <= rx_ack_seq);`,
      waveFail: "rx_ack_seq=2 (wrapped) vs old flit_seq=254 -> 254<=2 is FALSE -> old 254 replayed twice!",
      question: "How must sliding-window replay sequence numbers be compared safely across 2^N rollover?",
      options: [
        ["Signed modular delta comparison: $signed(rx_ack_seq - flit_seq) >= 0", true],
        ["Increase flit CRC from 16 bits to 32 bits", false],
        ["Reset sequence counter to 0 every 10 packets", false]
      ],
      fixFile: "fixed_replay.v",
      fixRtl: `// Compare in modular half-window distance (valid if max unacked window < 2^(N-1)):
wire [7:0] seq_diff = rx_ack_seq - flit_seq;
wire       retire_flit = !seq_diff[7]; // Sign bit 0 means difference in [0..127]!`,
      rootCause: "Absolute integer comparison `(flit_seq <= ack_seq)` fails whenever sequence IDs wrap across `2^N`. Modular arithmetic checking `diff[MSB] == 0` handles rollover cleanly as long as outstanding window `< 2^(N-1)`.",
      verif: "Directed rollover stress test starting seq_num at `8'd250` with NAK on `8'd2` and ACK on `8'd4` -> 0 duplicates.",
      lesson: "Always use modular two's-complement delta windows (`diff[MSB] == 0`) for PCIe/UCIe sequence retiring.",
      iqHref: "protocols.html#ucie-studio",
      iqText: "UCIe Flit Replay & Sequence Recovery"
    },
    {
      id: "s8_crc",
      num: "08",
      title: "CRC-16 Mismatch Between TX Hardware & Receiver Reference",
      cat: "CRC / Data Integrity",
      diff: "Intermediate",
      problem: "A hardware LFSR CRC-16 block fails compliance against the golden software test vector even though polynomial taps look identical.",
      expAct: "Expected: CRC = 0x29B1 on ASCII '123456789'.\nActual: Hardware outputs wrong bits due to byte bit-order (LSB vs MSB first) & missing initial 0xFFFF seed!",
      arch: "Data[7:0] (Bit Order!) -> LFSR Poly (Init Seed?) -> Final XOR?",
      bugFile: "buggy_crc.v",
      bugRtl: `// BUG: Shifts LSB-first bit[0] cleanly into MSB poly expecting MSB-first Ethernet/CCITT!
// Also initializes crc_q to 16'h0000 instead of standard 16'hFFFF.
always @(posedge clk)
  if (init) crc_q <= 16'h0000;
  else      crc_q <= {crc_q[14:0], 1'b0} ^ (fb ? 16'h1021 : 16'h0);`,
      waveFail: "Seed=0000 + wrong bit reflection -> Receiver flags every packet CORRUPT!",
      question: "Which 3 parameters must match identically between RTL CRC hardware and the protocol golden model?",
      options: [
        ["Initial Seed, Input/Output Bit Reflection (LSB vs MSB), and Final XOR Mask", true],
        ["Core Clock Frequency, Setup Time, and FIFO Depth", false],
        ["Combinational vs Behavioral `assign` style only", false]
      ],
      fixFile: "fixed_crc.v",
      fixRtl: `// Match protocol parameters explicitly (e.g. CCITT-FALSE: Init=FFFF, MSB-first, XorOut=0):
always @(posedge clk or negedge rst_n)
  if (!rst_n || init) crc_q <= 16'hFFFF;
  else for (i = 7; i >= 0; i = i - 1) ... // Process MSB bit[7] down to bit[0]!`,
      rootCause: "CRC mismatch is almost always a specification mismatch in initial preset (`0xFFFF` vs `0x0000`), bit reflection order (`data[7]` first vs `data[0]` first), or missing final bitwise inversion (`~crc`).",
      verif: "Verify mandatory check value vector `123456789` against IEEE/UCIe standard table before integration.",
      lesson: "Always lock down Seed, ReflectIn, ReflectOut, Poly, and XorOut in the CRC testplan.",
      iqHref: "protocols.html#ucie-studio",
      iqText: "Protocol Flit & CRC Verification"
    },
    {
      id: "s9_rst",
      num: "09",
      title: "Asynchronous Reset De-Assertion Splits Chip State Across Flops",
      cat: "Reset Domain",
      diff: "Advanced",
      problem: "Board power-on works 95% of boots, but 5% of boots wake up with half the FSM counters counting while other flops stay frozen at 0!",
      expAct: "Expected: All flops release reset cleanly on the exact same clock edge.\nActual: External raw push-button rst_n de-asserts near posedge clk; differing routing skew lets half the flops pass Recovery while the other half misses!",
      arch: "Raw rst_n -> Skewed Tree -> FF_A releases cycle N / FF_B cycle N+1!",
      bugFile: "buggy_raw_reset.v",
      bugRtl: `// Raw external rst_n wired directly to every block flop without Reset Synchronizer!
always @(posedge clk or negedge ext_rst_n) begin
  if (!ext_rst_n) state <= 4'd0;
  else            state <= next_state; // Partial wake-up corruption on release!
end`,
      waveFail: "ext_rst_n rises right at CLK edge -> FF_A escapes to 1 while FF_B stays 0!",
      question: "What circuit solves random partial reset wake-up while preserving immediate power-on reset?",
      options: [
        ["2-FF Async-Assert / Sync-Deassert (AASD) Reset Synchronizer", true],
        ["Increasing combinational logic before state flops", false],
        ["Removing reset from datapath entirely", false]
      ],
      fixFile: "fixed_reset_sync.v",
      fixRtl: `// AASD Reset Synchronizer: asserts immediately, releases synchronously on posedge clk
reg rff1, sync_rst_n;
always @(posedge clk or negedge ext_rst_n) begin
  if (!ext_rst_n) {sync_rst_n, rff1} <= 2'b00;
  else            {sync_rst_n, rff1} <= {rff1, 1'b1};
end`,
      rootCause: "Asynchronous reset assertion needs no clock, but asynchronous de-assertion violates flip-flop Recovery/Removal timing windows whenever it moves near `posedge clk`. Re-timing reset release via `rff1/sync_rst_n` forces simultaneous synchronous release.",
      verif: "Gate-level SDF sim sweeping `ext_rst_n` rising edge in 10 ps steps across the entire `CLK` period.",
      lesson: "Every async clock domain needs its own dedicated AASD Reset Synchronizer.",
      iqHref: "interview.html#iq-reset-sync",
      iqText: "Reset Synchronizer (AASD) & Recovery/Removal"
    },
    {
      id: "s10_simsyn",
      num: "10",
      title: "Simulation PASSES Cleanly in VCS, Synthesized Silicon Fails (Sim-vs-Synth)",
      cat: "Lint & Synthesis",
      diff: "Beginner",
      problem: "RTL testbench reports 100% PASS in simulation, yet post-synthesis Gate-Level Simulation (GLS) and silicon fail completely.",
      expAct: "Expected: Pre-synth RTL matches post-synth gate netlist.\nActual: `always @(a)` omits `b` (combo works wrong in sim), `reg` initialized via `reg cnt = 0;` fails after chip power-up, & `#5` ignored by synth!",
      arch: "Incomplete Sensitivity / Latch / Init Value -> Good RTL Sim / Broken Gates",
      bugFile: "buggy_sim_vs_synth.v",
      bugRtl: `reg [3:0] cnt = 4'd0; // BUG 1: ASIC ignores inline declaration init!
always @(a) begin     // BUG 2: Missing 'b' & missing else -> Latch + Sim mismatch!
  if (en) y = a & b;
end`,
      waveFail: "RTL sim shows y=a&b cleanly on 'a' toggle; Gates treat y combinatorially + cnt starts X!",
      question: "Which tool catches incomplete sensitivity, inferred latches, and synthesis-ignored delays BEFORE tape-out?",
      options: [
        ["RTL Lint + Gate-Level Simulation (GLS) + Formality LEC", true],
        ["Only increasing testbench timeout", false],
        ["Switching from binary to one-hot state names", false]
      ],
      fixFile: "fixed_synthesizable.v",
      fixRtl: `always @(*) begin // Complete sensitivity automatically inferred by SV/Verilog-2001
  y = en ? (a & b) : 1'b0; // Both branches defined -> Zero latch!
end
always @(posedge clk or negedge rst_n)
  if (!rst_n) cnt <= 4'd0; // Explicit hardware reset instead of simulation-only init!`,
      rootCause: "Simulators execute `always @(a)` only when `a` changes and initialize `reg x = 0;` at `t=0`, whereas synthesis wires `a & b` as continuous gates and builds latches/uninitialized X states without explicit reset.",
      verif: "Run SpyGlass Lint (0 sensitivity/latch errors) + GLS zero-delay & SDF-annotated sims + LEC.",
      lesson: "Always use `always @(*)` (or `always_comb`), full `if/else` assignments, and explicit hardware reset!",
      iqHref: "lint.html",
      iqText: "RTL Lint Lab & GLS vs LEC"
    }
  ];

  let activeIdx = 0;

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

  function loadScenario() {
    const s = SCENARIOS[activeIdx];
    renderSelector();
    catBadgeEl.textContent = `Scenario ${s.num} • ${s.cat}`;
    diffBadgeEl.textContent = s.diff;
    titleEl.textContent = `${s.num}. ${s.title}`;
    problemEl.textContent = s.problem;
    expActEl.textContent = s.expAct;

    archSvgEl.innerHTML = `<svg viewBox="0 0 380 78" width="100%" style="font-family:ui-monospace,Menlo,monospace;">
      <rect x="6" y="10" width="368" height="58" rx="8" fill="#0b1220" stroke="#f87171"/>
      <text x="190" y="34" fill="#fca5a5" font-size="9.5" text-anchor="middle" font-weight="700">BLOCK ARCHITECTURE (SUSPECT)</text>
      <text x="190" y="52" fill="#e2e8f0" font-size="8.5" text-anchor="middle">${s.arch}</text>
    </svg>`;

    bugFileEl.textContent = s.bugFile;
    bugRtlEl.value = s.bugRtl;
    bugRtlEl.dispatchEvent(new Event("input", { bubbles: true }));

    waveSvgEl.innerHTML = `<svg viewBox="0 0 420 112" width="100%" style="font-family:ui-monospace,Menlo,monospace;">
      <text x="8" y="24" fill="#38bdf8" font-size="8.5" font-weight="700">CLK / REF</text>
      <path d="M 85 28 V 12 H 120 V 28 H 155 V 12 H 190 V 28 H 225 V 12 H 260 V 28 H 295 V 12 H 330 V 28 H 395" fill="none" stroke="#38bdf8" stroke-width="1.4"/>
      <text x="8" y="56" fill="#4ade80" font-size="8.5" font-weight="700">EXPECTED</text>
      <path d="M 85 60 H 155 V 42 H 260 V 60 H 395" fill="none" stroke="#4ade80" stroke-width="1.7"/>
      <text x="8" y="88" fill="#f87171" font-size="8.5" font-weight="700">ACTUAL BUG</text>
      <path d="M 85 92 H 190 V 74 H 205 V 92 H 395" fill="none" stroke="#f87171" stroke-width="1.8" stroke-dasharray="5 2"/>
      <text x="240" y="106" fill="#fca5a5" font-size="7.8" text-anchor="middle">${s.waveFail}</text>
    </svg>`;

    questionEl.textContent = s.question;
    feedbackEl.classList.add("hidden");
    solPanel.classList.add("hidden");

    optionsEl.innerHTML = s.options.map(([label, ok], idx) =>
      `<button type="button" class="quiz-opt" data-dbg-opt="${ok}">${String.fromCharCode(65 + idx)}. ${label}</button>`
    ).join("");

    optionsEl.querySelectorAll("[data-dbg-opt]").forEach((optBtn) => {
      optBtn.addEventListener("click", () => {
        const isOk = optBtn.dataset.dbgOpt === "true";
        optionsEl.querySelectorAll(".quiz-opt").forEach((b) => {
          b.classList.remove("correct", "wrong");
          if (b.dataset.dbgOpt === "true") b.classList.add("correct");
        });
        if (!isOk) optBtn.classList.add("wrong");
        feedbackEl.textContent = isOk
          ? "Spot on! You identified the exact root cause—opening the verified fix below."
          : "Not quite—check the highlighted diagnosis and inspect the root-cause breakdown below.";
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
  }

  function revealFix() {
    solPanel.classList.remove("hidden");
    solvedSet.add(SCENARIOS[activeIdx].id);
    try { localStorage.setItem("veltrix_debug_solved", JSON.stringify(Array.from(solvedSet))); } catch (_) {}
    renderSelector();
  }

  revealBtn.addEventListener("click", revealFix);
  resetBtn.addEventListener("click", loadScenario);
  loadScenario();
})();
