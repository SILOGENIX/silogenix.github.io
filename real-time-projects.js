/** SILOGENIX Real-Time Projects — industry-scenario VLSI projects (educational). */
(function () {
  "use strict";
  var PHASES = [
    ["Specification", "spec.md", "Interfaces, parameters and corner cases frozen; assumptions listed"],
    ["Architecture", "arch.md", "Block diagram + clock/reset plan reviewed against spec"],
    ["RTL Implementation", "rtl/*.v", "Synthesizable RTL, lint-clean in the Lint workspace"],
    ["Testbench & Verification", "tb/*.v + sim.log", "Self-checking TB passes directed + corner cases (educational in-browser simulation)"],
    ["Lint / CDC Review", "lint-cdc-notes.md", "No unwaived lint errors; every clock crossing has a named synchronizer strategy"],
    ["Synthesis / STA (educational)", "synth-notes.md", "Educational cell/timing model reviewed — not signoff EDA results"],
    ["Final Report", "report.md", "Spec-to-evidence traceability, waveforms, limitations and lessons learned"]
  ];
  function milestones(slug) {
    return PHASES.map(function (p, i) {
      return { title: p[0], input: i === 0 ? "scenario brief" : slug + "/" + PHASES[i - 1][1],
        output: slug + "/" + p[1], validation: p[2] };
    });
  }
  var PROJECTS = [
    { id: "axi-dma", title: "AXI DMA Engine", domain: "SoC / AMBA", level: "L4", duration: "2–3 weeks",
      scenario: "A camera SoC must move frame buffers from sensor memory to DRAM without burning CPU cycles; firmware programs source, destination and length, then sleeps until an interrupt.",
      spec: "AXI4 master read/write channels, burst length up to 16 beats, 32-bit data, byte-enable handling, done/error interrupt, abort support.",
      blocks: ["CSR block (APB slave)", "Descriptor fetch FSM", "Read engine + burst splitter", "Data FIFO", "Write engine", "IRQ/status"],
      signals: ["aclk, aresetn", "APB PADDR/PWDATA/PRDATA/PREADY", "AXI AR/AW/W/B/R channels", "irq_done, irq_err"],
      skills: ["AXI handshakes", "burst boundary rules", "FSM design", "backpressure"],
      rtl: "module dma_ctrl (input wire clk, rst_n, start, rd_done, wr_done,\n  output reg rd_req, wr_req, busy, irq);\n  localparam IDLE=0, READ=1, WRITE=2, DONE=3;\n  reg [1:0] state;\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin state<=IDLE; busy<=0; irq<=0; rd_req<=0; wr_req<=0; end\n    else case (state)\n      IDLE:  begin irq<=0; if (start) begin busy<=1; rd_req<=1; state<=READ; end end\n      READ:  if (rd_done) begin rd_req<=0; wr_req<=1; state<=WRITE; end\n      WRITE: if (wr_done) begin wr_req<=0; state<=DONE; end\n      DONE:  begin busy<=0; irq<=1; state<=IDLE; end\n    endcase\nendmodule",
      tb: "AXI slave memory model with random ready delays; check data integrity across 4KB boundary, zero-length transfer, abort mid-burst, back-to-back descriptors.",
      pitfalls: ["Burst crossing 4KB boundary", "Dropping WVALID before WREADY", "IRQ asserted before final B response"],
      links: [["protocols.html","AMBA Studio"],["verilog-play.html","RTL Workbench"],["debug-arena.html","Debug Arena"]] },
    { id: "camera-async-fifo", title: "Async FIFO for Camera Sensor Interface", domain: "CDC", level: "L3", duration: "1–2 weeks",
      scenario: "A CMOS sensor streams pixels on a 74.25 MHz pixel clock while the image processor runs at 150 MHz; frames must cross domains without loss or tearing.",
      spec: "Dual-clock FIFO, 16-bit pixels, depth 64, Gray-code pointers, conservative full/empty, almost-full watermark for sensor throttling.",
      blocks: ["Write pointer (Gray)", "Dual-port RAM", "Read pointer (Gray)", "2-FF pointer synchronizers", "Flag generation"],
      signals: ["wr_clk, rd_clk, rst_n", "wr_en, din[15:0], full, almost_full", "rd_en, dout[15:0], empty"],
      skills: ["Gray code CDC", "MTBF reasoning", "flag conservatism", "reset-domain crossing"],
      rtl: "module gray_ptr #(parameter AW=6) (input wire clk, rst_n, inc,\n  output reg [AW:0] bin, output wire [AW:0] gray);\n  wire [AW:0] bin_n = bin + (inc ? 1 : 0);\n  assign gray = (bin >> 1) ^ bin;\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) bin <= 0; else bin <= bin_n;\nendmodule // full/empty compare synchronized Gray pointers with MSB inversion",
      tb: "Independent clock generators with jitter; scoreboard queue; fill-to-full, drain-to-empty, simultaneous r/w at wraparound, reset in one domain only.",
      pitfalls: ["Synchronizing binary pointers bit-by-bit", "Optimistic full flag causing overflow", "Async reset release without per-domain synchronization"],
      links: [["cdc.html","CDC Lab"],["projects.html","Connected FIFO Flow"],["timing.html","STA Lab"]] },
    { id: "peripheral-subsystem", title: "UART / SPI / I2C Peripheral Subsystem", domain: "Peripherals", level: "L3", duration: "2 weeks",
      scenario: "A microcontroller SoC needs three serial peripherals behind one APB bus for sensors, flash memory and a debug console.",
      spec: "APB register map, UART 8N1 with baud divisor, SPI master modes 0–3, I2C master with ACK handling, shared interrupt aggregator.",
      blocks: ["APB decode", "UART TX/RX + baud gen", "SPI shift engine", "I2C bit engine", "IRQ aggregator"],
      signals: ["pclk, presetn, PSEL/PENABLE/PWRITE", "uart_tx/rx", "sclk, mosi, miso, cs_n", "scl, sda (open-drain)"],
      skills: ["Serial protocols", "APB timing", "open-drain signalling", "register-map design"],
      rtl: "module uart_tx #(parameter DIV=4) (input wire clk, rst_n, start,\n  input wire [7:0] data, output reg tx, busy);\n  reg [9:0] sh; reg [15:0] cnt; reg [3:0] bits;\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin tx<=1; busy<=0; cnt<=0; bits<=0; sh<=10'h3FF; end\n    else if (!busy && start) begin tx<=1'b0; sh<={1'b1,data,1'b1}; busy<=1; cnt<=0; bits<=0; end\n    else if (busy) begin\n      if (cnt==DIV-1) begin cnt<=0;\n        if (bits==9) begin busy<=0; tx<=1'b1; end\n        else begin tx<=sh[0]; sh<={1'b1,sh[9:1]}; bits<=bits+1; end end\n      else cnt<=cnt+1;\n    end\nendmodule // DIV scaled for simulation; 868 = 100MHz/115200 in hardware",
      tb: "Loopback UART TX→RX at two baud rates; SPI slave model per mode; I2C slave ACK/NACK; APB protocol checker (setup/access phases).",
      pitfalls: ["I2C SDA driven push-pull instead of open-drain", "SPI sample edge off by half cycle", "Baud divisor rounding error budget"],
      links: [["basic-ips.html","Basic IPs"],["protocols.html","Protocol Studio"],["lint.html","Lint"]] },
    { id: "riscv-timer-irq", title: "RISC-V Timer & Interrupt Controller", domain: "CPU / SoC", level: "L3", duration: "1 week",
      scenario: "An embedded RISC-V core needs a CLINT-style machine timer and external interrupt routing for an RTOS tick and peripheral events.",
      spec: "64-bit mtime/mtimecmp, MTIP generation, 16-source priority interrupt controller with mask/claim/complete, CSR-visible registers.",
      blocks: ["mtime counter", "Compare + MTIP", "Pending/mask registers", "Priority encoder", "Claim/complete handshake"],
      signals: ["clk, rst_n", "mmio addr/wdata/rdata", "irq_src[15:0]", "mtip, meip, irq_id[3:0]"],
      skills: ["CSR/MMIO design", "priority arbitration", "level vs edge interrupts"],
      rtl: "module mtimer (input wire clk, rst_n, wr_en,\n  input wire [63:0] cmp_in, output wire mtip);\n  reg [63:0] mtime, mtimecmp;\n  assign mtip = (mtime >= mtimecmp);\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin mtime<=0; mtimecmp<=64'hFFFF_FFFF_FFFF_FFFF; end\n    else begin mtime <= mtime + 1; if (wr_en) mtimecmp <= cmp_in; end\nendmodule // RISC-V Priv Spec 3.2.1 32-bit safe update: write lo=0xFFFFFFFF, then new_hi, then new_lo",
      tb: "Tick at exact compare value; interrupt priority when multiple sources fire; claim clears pending; mask blocks delivery; mtimecmp update race.",
      pitfalls: ["Spurious interrupt during 32-bit halves update of 64-bit compare", "Lost edge interrupt while masked", "Priority inversion on claim"],
      links: [["verilog-play.html","RTL Workbench"],["judge.html","Judge"],["interview.html","Interview Prep"]] },
    { id: "image-line-buffer", title: "Image Line-Buffer & 3×3 Filter Pipeline", domain: "DSP / Imaging", level: "L4", duration: "2 weeks",
      scenario: "A drone camera pipeline applies a 3×3 sharpening filter to 1080p video in real time without storing full frames on chip.",
      spec: "Two line buffers (1920×8), sliding 3×3 window, signed kernel coefficients, valid/ready streaming, border replication policy.",
      blocks: ["Line buffer RAM ×2", "Window register array", "MAC tree", "Saturation/clamp", "Stream control"],
      signals: ["clk, rst_n", "s_valid/s_ready, s_data[7:0], s_sof, s_eol", "m_valid/m_ready, m_data[7:0]"],
      skills: ["Streaming datapaths", "SRAM inference", "fixed-point arithmetic", "throughput analysis"],
      rtl: "module mac3x3 (input wire clk, input wire [7:0] p0,p1,p2,p3,p4,p5,p6,p7,p8,\n  output reg [7:0] y);\n  wire [12:0] center9 = (p4 << 3) + p4; // 9*center, sharpen kernel\n  wire [12:0] neigh = p0+p1+p2+p3+p5+p6+p7+p8;\n  wire [12:0] diff = center9 - neigh;\n  always @(posedge clk)\n    y <= (center9 <= neigh) ? 8'd0 : (diff > 255) ? 8'd255 : diff[7:0];\nendmodule",
      tb: "Golden-model image in Python-style arrays in TB; impulse/step patterns; backpressure stalls mid-line; first/last line border behaviour.",
      pitfalls: ["Window misalignment by one pixel", "Unsigned/signed mix in MAC", "Line buffer read/write same address collision"],
      links: [["basic-ips.html","Basic IPs"],["synthesis.html","Synthesis"],["timing.html","STA Lab"]] },
    { id: "eth-mac-fifo", title: "Ethernet MAC-Lite Packet FIFO", domain: "Networking", level: "L4", duration: "2–3 weeks",
      scenario: "An industrial gateway buffers Ethernet frames between a 125 MHz GMII PHY and a slower SoC bus, dropping oversized frames cleanly.",
      spec: "Store-and-forward packet FIFO, frame length tagging, CRC-32 check, drop-on-overflow of whole frame only, min/max frame enforcement.",
      blocks: ["GMII RX capture", "CRC-32 engine", "Packet FIFO + length queue", "Drop controller", "Bus read interface"],
      signals: ["rx_clk, rx_dv, rxd[7:0], rx_er", "clk, rd_en, dout, frame_len", "drop_count, irq"],
      skills: ["CRC computation", "packet buffering", "CDC between PHY and SoC clocks"],
      rtl: "module crc32_step (input wire [31:0] crc, input wire [7:0] data,\n  output wire [31:0] crc_next);\n  // Byte-parallel IEEE 802.3 CRC-32 (reflected poly 0xEDB88320, pre-final-XOR)\n  wire [31:0] x = crc ^ {24'b0, data};\n  assign crc_next = {8'b0, x[31:8]} ^ (x[0] ? 32'h77073096 : 32'd0) ^ (x[1] ? 32'hEE0E612C : 32'd0) ^ (x[2] ? 32'h076DC419 : 32'd0) ^ (x[3] ? 32'h0EDB8832 : 32'd0) ^ (x[4] ? 32'h1DB71064 : 32'd0) ^ (x[5] ? 32'h3B6E20C8 : 32'd0) ^ (x[6] ? 32'h76DC4190 : 32'd0) ^ (x[7] ? 32'hEDB88320 : 32'd0);\nendmodule // Final FCS is ~crc after last byte ('123456789' -> 0xCBF43926)",
      tb: "Known CRC vectors (e.g. '123456789' → 0xCBF43926 with init/final XOR), runt/jumbo frame drop, back-to-back frames, FIFO-full mid-frame.",
      pitfalls: ["CRC bit ordering / init / final XOR mismatch", "Partial frame leaking to reader on overflow", "Length queue desync from data FIFO"],
      links: [["cdc.html","CDC Lab"],["debug-arena.html","Debug Arena"],["verification.html","Verification Hub"]] },
    { id: "sensor-hub-lp", title: "Low-Power Sensor Hub with Clock Gating", domain: "Low Power", level: "L3", duration: "1–2 weeks",
      scenario: "A wearable sensor hub samples accelerometer data at 100 Hz but must sip power: blocks wake on events, gate clocks when idle, and retain state in sleep.",
      spec: "Always-on wakeup timer, per-block clock gating with glitch-free ICG cells, retention registers, isolation on power-gated outputs (UPF intent described, educational).",
      blocks: ["AON wakeup controller", "Clock-gate control", "Sensor sampler", "Retention flop bank", "Isolation cells"],
      signals: ["clk_32k, clk_sys, rst_n", "wake_event, sleep_req", "gate_en[3:0], iso_en, ret_save/restore"],
      skills: ["Clock gating", "power domains", "retention/isolation concepts", "activity-based power estimation (educational)"],
      rtl: "module icg (input wire clk, en, test_en, output wire gclk);\n  reg en_lat;\n  always @(*) if (!clk) en_lat = en | test_en; // transparent low-phase latch (glitch-free ICG)\n  assign gclk = clk & en_lat;\nendmodule",
      tb: "Enable toggling near clock edges (no glitch pulses), wake latency measurement, retention save/restore sequence, isolation during power-down.",
      pitfalls: ["Gating with combinational enable → clock glitches", "Forgetting test-mode override for scan", "Outputs floating into always-on logic without isolation"],
      links: [["power.html","Power Lab"],["asic-flow.html","ASIC Flow"],["lint.html","Lint"]] },
    { id: "sram-bist", title: "SRAM Controller-Lite with BIST", domain: "Memory / DFT", level: "L4", duration: "2 weeks",
      scenario: "A cache SRAM in a mobile SoC must self-test at boot with a March algorithm and report failing addresses to firmware before the CPU starts.",
      spec: "Single-port SRAM wrapper, March C- BIST engine, fail address capture, BISR spare-row remap (simplified), normal/BIST mode muxing.",
      blocks: ["SRAM macro wrapper", "March FSM", "Comparator + fail capture", "Mode mux", "Status registers"],
      signals: ["clk, rst_n", "req, we, addr, wdata, rdata, ready", "bist_start, bist_done, bist_fail, fail_addr"],
      skills: ["March algorithms", "DFT concepts", "memory timing", "FSM sequencing"],
      rtl: "module march_fsm #(parameter AW=3) (input wire clk, rst_n, start,\n  output reg [AW-1:0] addr, output reg we, done);\n  reg [2:0] phase; // Educational 4-phase up-sweep; full March C-: w0; up(r0w1,r1w0); dn(r0w1,r1w0); r0\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin addr<=0; we<=0; done<=0; phase<=0; end\n    else if (start && !done) begin\n      we <= (phase==0 || phase==1 || phase==2);\n      if (addr == ((1 << AW) - 1)) begin addr<=0; phase<=phase+1;\n        if (phase==3) begin done<=1; we<=0; end end\n      else addr <= addr + 1;\n    end\nendmodule // educational skeleton: add read-compare + down-count phases per March C-",
      tb: "Fault injection (stuck-at-0/1 cell) must be caught with correct fail address; clean memory passes; BIST/normal mode switch isolation.",
      pitfalls: ["March element order/direction errors missing coupling faults", "Read data sampled same cycle as address (SRAM latency)", "BIST disturbing live data without save/restore plan"],
      links: [["labs.html","Visual Labs"],["basic-ips.html","Basic IPs"],["verification.html","Verification Hub"]] },
    { id: "link-layer-lite", title: "Serial Link Layer-Lite (Framing & Retry)", domain: "Networking", level: "L5", duration: "3 weeks",
      scenario: "Two chiplets on a board exchange packets over a high-speed serial link; the link layer must frame, sequence, ACK and retransmit like real interconnect protocols (generic design, no proprietary protocol).",
      spec: "Packet framing with header CRC, sequence numbers, ACK/NAK, replay buffer, credit-based flow control, link training state (simplified).",
      blocks: ["TX framer + CRC", "Replay buffer", "RX checker", "ACK/NAK generator", "Credit manager", "Link FSM"],
      signals: ["clk, rst_n", "tx_valid/ready/data", "rx_valid/data, link_up", "credits[3:0], retry_count"],
      skills: ["Reliable transport design", "flow control", "timeout/retry analysis"],
      rtl: "module seq_tracker (input wire clk, rst_n, pkt_sent, ack_rx,\n  input wire [2:0] ack_seq, output reg [2:0] next_seq, oldest_unacked);\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin next_seq<=0; oldest_unacked<=0; end\n    else begin\n      if (pkt_sent) next_seq <= next_seq + 1;\n      if (ack_rx) oldest_unacked <= ack_seq + 1;\n    end\nendmodule // replay buffer depth must cover bandwidth-delay product; document math in spec",
      tb: "Error injection (bit flips, dropped ACKs), credit exhaustion, wraparound sequence numbers, link retrain mid-transfer.",
      pitfalls: ["Replay buffer smaller than bandwidth-delay product", "ACK for already-retired sequence", "Deadlock when credits and replay interact"],
      links: [["protocols.html","Protocol Studio"],["debug-arena.html","Debug Arena"],["timing.html","STA Lab"]] },
    { id: "i2s-audio", title: "I2S Audio Interface with Sample FIFO", domain: "Peripherals", level: "L2", duration: "1 week",
      scenario: "A smart speaker streams stereo audio to a DAC over I2S; the SoC fills a sample FIFO in bursts while the DAC consumes at a constant 48 kHz.",
      spec: "I2S master TX, 16/24-bit samples, WS/BCK generation from MCLK divider, underrun detection with silence insertion.",
      blocks: ["Clock divider (MCLK→BCK/WS)", "Shift register L/R", "Sample FIFO", "Underrun monitor"],
      signals: ["mclk, rst_n", "bck, ws, sdata", "fifo_wr, din[31:0], fifo_full", "underrun_irq"],
      skills: ["Audio clocking", "serial shifting", "FIFO watermark sizing"],
      rtl: "module i2s_tx (input wire bck, rst_n, input wire [31:0] sample,\n  input wire load, output reg ws, sdata);\n  reg [31:0] sh; reg [5:0] bit_cnt;\n  always @(negedge bck or negedge rst_n)\n    if (!rst_n) begin ws<=0; sdata<=0; sh<=0; bit_cnt<=0; end\n    else begin\n      if (load && bit_cnt==0) begin sdata <= sample[31]; sh <= {sample[30:0], 1'b0}; end\n      else begin sdata <= sh[31]; sh <= {sh[30:0], 1'b0}; end\n      bit_cnt <= bit_cnt + 1;\n      if (bit_cnt==31) begin bit_cnt<=0; ws <= ~ws; end\n    end\nendmodule // educational: align WS transition one BCK before MSB per I2S spec in full design",
      tb: "Capture sdata on BCK rising edge, reconstruct L/R samples; underrun inserts zeros not stale data; 44.1 vs 48 kHz divider ratios.",
      pitfalls: ["WS/MSB alignment off by one BCK (classic I2S bug)", "Jitter from non-integer clock division", "Channel swap L/R"],
      links: [["basic-ips.html","Basic IPs"],["verilog-play.html","RTL Workbench"],["judge.html","Judge"]] }
  ];
  var SIM = {
    "axi-dma": { micro: ["FSM", ["IDLE","READ","WRITE","DONE"], "start → rd_req until rd_done → wr_req until wr_done → irq pulse; busy spans READ+WRITE."],
      tb: `module tb_dma_ctrl;
  reg clk, rst_n, start, rd_done, wr_done; wire rd_req, wr_req, busy, irq;
  dma_ctrl dut (.clk(clk),.rst_n(rst_n),.start(start),.rd_done(rd_done),.wr_done(wr_done),.rd_req(rd_req),.wr_req(wr_req),.busy(busy),.irq(irq));
  initial clk=0; always #5 clk=~clk;
  initial begin
    rst_n=0; start=0; rd_done=0; wr_done=0; #12; rst_n=1;
    #10; start=1; #10; start=0;
    #1; if (!rd_req || !busy) $display("FAIL: rd_req/busy not asserted");
    #10; rd_done=1; #10; rd_done=0;
    #1; if (!wr_req) $display("FAIL: wr_req not asserted after read");
    #10; wr_done=1; #10; wr_done=0;
    #10; #1;
    if (irq && !busy) $display("PASS: DMA READ->WRITE->DONE with irq");
    else $display("FAIL: irq=%b busy=%b", irq, busy);
    $finish;
  end
endmodule` },
    "camera-async-fifo": { micro: ["Datapath", ["Binary ptr","Gray encode","2-FF sync","Full/empty compare"], "Only Gray pointers cross domains; one bit changes per increment, flags are conservative."],
      tb: `module tb_gray_ptr;
  reg clk, rst_n, inc; wire [6:0] bin, gray;
  gray_ptr dut (.clk(clk),.rst_n(rst_n),.inc(inc),.bin(bin),.gray(gray));
  initial clk=0; always #5 clk=~clk;
  initial begin
    rst_n=0; inc=0; #12; rst_n=1; inc=1;
    #40; #1;
    if (bin==4 && gray==6) $display("PASS: bin=4 gray=110 (one-bit steps)");
    else $display("FAIL: bin=%0d gray=%0d", bin, gray);
    inc=0; #10; #1;
    if (bin==4) $display("PASS: pointer holds when inc=0");
    else $display("FAIL: pointer moved without inc");
    $finish;
  end
endmodule` },
    "peripheral-subsystem": { micro: ["FSM", ["IDLE","START bit","DATA[0..7] LSB first","STOP bit"], "Baud divider (scaled to DIV=4 here) shifts {stop,data,start}; tx idles high."],
      tb: `module tb_uart_tx;
  reg clk, rst_n, start; reg [7:0] data; wire tx, busy;
  uart_tx #(.DIV(4)) dut (.clk(clk),.rst_n(rst_n),.start(start),.data(data),.tx(tx),.busy(busy));
  initial clk=0; always #5 clk=~clk;
  initial begin
    rst_n=0; start=0; data=8'hA5; #12; rst_n=1;
    #10; start=1; #10; start=0;
    #1; if (!busy) $display("FAIL: busy not asserted");
    #540; #1;
    if (!busy && tx==1) $display("PASS: UART frame sent, tx back to idle high");
    else $display("FAIL: busy=%b tx=%b", busy, tx);
    $finish;
  end
endmodule` },
    "riscv-timer-irq": { micro: ["Datapath", ["mtime counter","mtimecmp reg","Comparator","MTIP"], "mtip asserts when mtime >= mtimecmp; firmware rewrites compare to clear/rearm."],
      tb: `module tb_mtimer;
  reg clk, rst_n, wr_en; reg [63:0] cmp_in; wire mtip;
  mtimer dut (.clk(clk),.rst_n(rst_n),.wr_en(wr_en),.cmp_in(cmp_in),.mtip(mtip));
  initial clk=0; always #5 clk=~clk;
  initial begin
    rst_n=0; wr_en=0; cmp_in=6; #12; rst_n=1;
    #10; wr_en=1; #10; wr_en=0;
    #80; #1;
    if (mtip) $display("PASS: MTIP asserted after mtime reached compare");
    else $display("FAIL: MTIP not asserted");
    cmp_in=1000; wr_en=1; #10; wr_en=0; #1;
    if (!mtip) $display("PASS: MTIP clears when compare moved ahead");
    else $display("FAIL: MTIP stuck");
    $finish;
  end
endmodule` },
    "image-line-buffer": { micro: ["Datapath", ["Line buffers","3x3 window","MAC tree 9*ctr-neighbours","Saturate 0..255"], "One pixel per clock streaming; signed MAC then clamp."],
      tb: `module tb_mac3x3;
  reg clk; reg [7:0] p0,p1,p2,p3,p4,p5,p6,p7,p8; wire [7:0] y;
  mac3x3 dut (.clk(clk),.p0(p0),.p1(p1),.p2(p2),.p3(p3),.p4(p4),.p5(p5),.p6(p6),.p7(p7),.p8(p8),.y(y));
  initial clk=0; always #5 clk=~clk;
  initial begin
    p0=10;p1=10;p2=10;p3=10;p4=10;p5=10;p6=10;p7=10;p8=10;
    #10; #1;
    if (y==10) $display("PASS: flat field passes through (y=10)");
    else $display("FAIL: flat field y=%0d", y);
    p4=100; #10; #1;
    if (y==255) $display("PASS: impulse saturates to 255");
    else $display("FAIL: impulse y=%0d", y);
    p4=0; #10; #1;
    if (y==0) $display("PASS: dark center clamps to 0");
    else $display("FAIL: clamp y=%0d", y);
    $finish;
  end
endmodule` },
    "eth-mac-fifo": { micro: ["Datapath", ["GMII RX","CRC-32 step","Length queue","Packet FIFO","Drop control"], "CRC updates per byte; whole frame dropped on overflow, never partial."],
      tb: `module tb_crc32_step;
  reg [31:0] crc; reg [7:0] data; wire [31:0] crc_next;
  crc32_step dut (.crc(crc),.data(data),.crc_next(crc_next));
  initial begin
    crc=32'hFFFFFFFF; data=8'h31; #10;
    if (crc_next==32'h7C231048) $display("PASS: CRC-32(0x31) = 0x%h", crc_next);
    else $display("FAIL: crc_next=%h expected 7C231048", crc_next);
    crc=crc_next; data=8'h32; #10;
    if (crc_next==32'hB0ACBB32) $display("PASS: CRC-32(0x31,0x32) = 0x%h", crc_next);
    else $display("FAIL: second byte crc_next=%h expected B0ACBB32", crc_next);
    $finish;
  end
endmodule` },
    "sensor-hub-lp": { micro: ["Flow", ["Wake event","Latch enable (clk low)","Gated clock runs","Idle: gate off"], "Enable latched on negedge so gclk never glitches."],
      tb: `module tb_icg;
  reg clk, en, test_en; wire gclk;
  icg dut (.clk(clk),.en(en),.test_en(test_en),.gclk(gclk));
  initial clk=0; always #5 clk=~clk;
  initial begin
    en=0; test_en=0; #22;
    if (gclk==0) $display("PASS: clock gated when en=0");
    else $display("FAIL: gclk toggling while gated");
    en=1; #35;
    if (gclk==clk) $display("PASS: gated clock follows clk when enabled");
    else $display("FAIL: gclk=%b clk=%b when enabled", gclk, clk);
    en=0; #30;
    if (gclk==0) $display("PASS: clock gated again after en=0");
    else $display("FAIL: gclk still active");
    $finish;
  end
endmodule` },
    "sram-bist": { micro: ["FSM", ["w0 up","r0/w1 up","r1/w0 up","r0 down","DONE"], "March phases sweep addresses; AW=3 (8 words) in starter, scale up for real SRAM for simulation."],
      tb: `module tb_march_fsm;
  reg clk, rst_n, start; wire [2:0] addr; wire we, done;
  march_fsm #(.AW(3)) dut (.clk(clk),.rst_n(rst_n),.start(start),.addr(addr),.we(we),.done(done));
  initial clk=0; always #5 clk=~clk;
  initial begin
    rst_n=0; start=0; #12; rst_n=1; start=1;
    #400; #1;
    if (done && !we) $display("PASS: March sweep completed, done asserted");
    else $display("FAIL: done=%b we=%b addr=%0d", done, we, addr);
    $finish;
  end
endmodule` },
    "link-layer-lite": { micro: ["Flow", ["Frame+seq","Replay buffer","ACK retire","NAK/timeout retry"], "next_seq advances on send; oldest_unacked retires on ACK."],
      tb: `module tb_seq_tracker;
  reg clk, rst_n, pkt_sent, ack_rx; reg [2:0] ack_seq;
  wire [2:0] next_seq, oldest_unacked;
  seq_tracker dut (.clk(clk),.rst_n(rst_n),.pkt_sent(pkt_sent),.ack_rx(ack_rx),.ack_seq(ack_seq),.next_seq(next_seq),.oldest_unacked(oldest_unacked));
  initial clk=0; always #5 clk=~clk;
  initial begin
    rst_n=0; pkt_sent=0; ack_rx=0; ack_seq=0; #12; rst_n=1;
    #10; pkt_sent=1; #10; #10; pkt_sent=0; #1;
    if (next_seq==2) $display("PASS: two packets sent, next_seq=2");
    else $display("FAIL: next_seq=%0d", next_seq);
    ack_seq=1; ack_rx=1; #10; ack_rx=0; #1;
    if (oldest_unacked==2) $display("PASS: ACK retired seq 0..1");
    else $display("FAIL: oldest_unacked=%0d", oldest_unacked);
    $finish;
  end
endmodule` },
    "i2s-audio": { micro: ["Flow", ["Load L/R sample","Shift MSB first","WS toggles","Underrun: silence"], "32 BCK per channel slot; WS marks left/right."],
      tb: `module tb_i2s_tx;
  reg bck, rst_n, load; reg [31:0] sample; wire ws, sdata;
  i2s_tx dut (.bck(bck),.rst_n(rst_n),.sample(sample),.load(load),.ws(ws),.sdata(sdata));
  initial bck=0; always #5 bck=~bck;
  initial begin
    rst_n=0; load=0; sample=32'h80000000; #12; rst_n=1; load=1;
    #9;
    if (sdata==1'b1) $display("PASS: MSB sdata=1 shifted out on slot start");
    else $display("FAIL: sdata=%b (expected MSB 1)", sdata);
    #330; #1;
    if (ws==1) $display("PASS: WS toggled after 32-bit slot");
    else $display("FAIL: ws=%b after slot", ws);
    #340; #1;
    if (ws==0) $display("PASS: WS toggled back for next channel");
    else $display("FAIL: ws=%b", ws);
    $finish;
  end
endmodule` }
  };
  PROJECTS.forEach(function (p) { if (SIM[p.id]) { p.tbCode = SIM[p.id].tb; p.micro = SIM[p.id].micro; } });
  PROJECTS.forEach(function (p) { p.milestones = milestones(p.id); });

  var KEY = "silogenix-rtp-progress";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

  function init() {
    var grid = document.getElementById("rtp-grid"); if (!grid) return;
    var detail = document.getElementById("rtp-detail");
    var summary = document.getElementById("rtp-summary");
    var domSel = document.getElementById("rtp-domain"), lvlSel = document.getElementById("rtp-level");
    var domains = ["All domains"].concat(PROJECTS.map(function(p){return p.domain;}).filter(function(v,i,a){return a.indexOf(v)===i;}));
    domSel.innerHTML = domains.map(function(d){return '<option>'+esc(d)+'</option>';}).join("");
    lvlSel.innerHTML = ["All levels","L2","L3","L4","L5"].map(function(d){return '<option>'+d+'</option>';}).join("");

    function progress(p, state) {
      var done = p.milestones.filter(function(_,i){return state[p.id+":"+i];}).length;
      return done + "/" + p.milestones.length;
    }
    function renderSummary(state) {
      var total = PROJECTS.reduce(function(a,p){return a+p.milestones.length;},0);
      var done = Object.keys(state).filter(function(k){return state[k];}).length;
      summary.textContent = "Milestone progress: " + done + " of " + total + " across " + PROJECTS.length +
        " projects (saved only in this browser/device — not cloud-synced).";
    }
    function renderGrid() {
      var state = load();
      var list = PROJECTS.filter(function(p){
        return (domSel.value==="All domains"||p.domain===domSel.value) &&
               (lvlSel.value==="All levels"||p.level===lvlSel.value); });
      grid.innerHTML = list.length ? list.map(function(p){
        return '<article class="card rtp-card"><span class="tag green">'+esc(p.domain)+' &bull; '+p.level+' &bull; '+esc(p.duration)+'</span>'+
          '<h3>'+esc(p.title)+'</h3><p>'+esc(p.scenario)+'</p>'+
          '<p class="rtp-meta">Milestones: '+progress(p,state)+' &bull; Skills: '+esc(p.skills.join(", "))+'</p>'+
          '<a class="btn btn-primary btn-sm" href="real-time-projects.html?project='+p.id+'">Open project &rarr;</a></article>';
      }).join("") : '<p>No projects match these filters.</p>';
      renderSummary(state);
    }
    function svgBox(x,y,w,h,label,cls){return '<g class="'+(cls||"rtp-svg-box")+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8"/><text x="'+(x+w/2)+'" y="'+(y+h/2)+'" text-anchor="middle" dominant-baseline="middle">'+esc(label)+'</text></g>';}
    function wrapLabel(s,n){var words=s.split(" "),lines=[],cur="";words.forEach(function(w){if((cur+" "+w).trim().length>n&&cur){lines.push(cur);cur=w;}else cur=(cur+" "+w).trim();});if(cur)lines.push(cur);return lines.slice(0,3);}
    function blockDiagram(p){
      var n=p.blocks.length,w=150,gap=26,W=n*(w+gap)+gap,H=190,boxes="",arrows="";
      p.blocks.forEach(function(b,i){var x=gap+i*(w+gap);
        var lines=wrapLabel(b,18).map(function(l,j,arr){return '<tspan x="'+(x+w/2)+'" dy="'+(j===0?(-(arr.length-1)*8):16)+'">'+esc(l)+'</tspan>';}).join("");
        boxes+='<g class="rtp-svg-box"><rect x="'+x+'" y="55" width="'+w+'" height="80" rx="10"/><text x="'+(x+w/2)+'" y="95" text-anchor="middle" dominant-baseline="middle">'+lines+'</text></g>';
        if(i<n-1)arrows+='<path class="rtp-svg-arrow" d="M'+(x+w+3)+' 95 H'+(x+w+gap-3)+'" marker-end="url(#rtpArr)"/>';
      });
      return '<svg class="rtp-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Top-level block diagram"><defs><marker id="rtpArr" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 z" class="rtp-svg-arrowhead"/></marker></defs>'+
        '<text class="rtp-svg-title" x="'+(W/2)+'" y="28" text-anchor="middle">'+esc(p.title)+' — top level</text>'+arrows+boxes+
        '<text class="rtp-svg-note" x="'+(W/2)+'" y="168" text-anchor="middle">Interfaces: '+esc(p.signals.join("  |  "))+'</text></svg>';
    }
    function microDiagram(p){
      var m=p.micro||["Flow",p.blocks,""];var items=m[1],n=items.length,w=170,gap=34,W=n*(w+gap)+gap,H=210,els="";
      items.forEach(function(s,i){var x=gap+i*(w+gap);
        var lines=wrapLabel(s,20).map(function(l,j,arr){return '<tspan x="'+(x+w/2)+'" dy="'+(j===0?(-(arr.length-1)*8):16)+'">'+esc(l)+'</tspan>';}).join("");
        els+='<g class="rtp-svg-state"><rect x="'+x+'" y="60" width="'+w+'" height="72" rx="36"/><text x="'+(x+w/2)+'" y="96" text-anchor="middle" dominant-baseline="middle">'+lines+'</text></g>';
        if(i<n-1)els+='<path class="rtp-svg-arrow" d="M'+(x+w+3)+' 96 H'+(x+w+gap-3)+'" marker-end="url(#rtpArr2)"/>';
      });
      return '<svg class="rtp-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Microarchitecture diagram"><defs><marker id="rtpArr2" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 z" class="rtp-svg-arrowhead"/></marker></defs>'+
        '<text class="rtp-svg-title" x="'+(W/2)+'" y="30" text-anchor="middle">Microarchitecture / '+esc(m[0])+'</text>'+els+
        '<text class="rtp-svg-note" x="'+(W/2)+'" y="172" text-anchor="middle">'+esc(m[2])+'</text></svg>';
    }
    var WAVE_COLORS=["#22d3ee","#a3e635","#fbbf24","#f472b6","#818cf8","#34d399","#fb923c","#e879f9","#38bdf8","#facc15"];
    var lastWave=null;
    function waveVal(v,w){ if(v===undefined||v===null)return "x"; return w>1?("0x"+Number(v).toString(16).toUpperCase()):String(v?1:0); }
    function waveformSvg(res,zoom){
      var sigs=(res.signals||[]).slice(0,12),tl=res.timeline||[];
      if(!tl.length||!sigs.length)return '<p>No timeline recorded.</p>';
      zoom=zoom||1;
      var tMax=Math.max(1,res.endTime||tl[tl.length-1].time),labelW=150,plotW=Math.round(720*zoom),W=labelW+plotW+16,rowH=36,rulerH=24,H=sigs.length*rowH+rulerH+8;
      var X=function(t){return labelW+8+(t/tMax)*plotW;};
      var step=Math.pow(10,Math.floor(Math.log10(tMax/8))||0); if(tMax/step>16)step*=2;
      var out='<div class="rtp-wave-tools"><button type="button" class="btn btn-ghost btn-sm" data-wave-zoom="in" aria-label="Zoom in">＋ Zoom</button>'+
        '<button type="button" class="btn btn-ghost btn-sm" data-wave-zoom="out" aria-label="Zoom out">－</button>'+
        '<button type="button" class="btn btn-ghost btn-sm" data-wave-zoom="fit">Fit</button>'+
        '<span class="rtp-wave-readout" id="rtp-wave-readout">Hover waveform for cursor values</span></div>'+
        '<div class="rtp-wave-scroll"><svg class="rtp-wave-svg" id="rtp-wave-svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Simulation waveform">';
      out+='<rect class="rtp-wave-bg" x="0" y="0" width="'+W+'" height="'+H+'"/>';
      for(var gt=0;gt<=tMax;gt+=step){var gx=X(gt);
        out+='<line class="rtp-wave-vgrid" x1="'+gx+'" y1="'+rulerH+'" x2="'+gx+'" y2="'+H+'"/><text class="rtp-wave-ruler" x="'+gx+'" y="15" text-anchor="middle">'+gt+'ns</text>';}
      sigs.forEach(function(sg,i){var y0=rulerH+i*rowH,hi=y0+6,lo=y0+rowH-8,col=WAVE_COLORS[i%WAVE_COLORS.length];
        out+='<rect class="rtp-wave-rowbg'+(i%2?" alt":"")+'" x="0" y="'+y0+'" width="'+W+'" height="'+rowH+'"/>';
        out+='<text class="rtp-wave-label" fill="'+col+'" x="8" y="'+(y0+15)+'">'+esc(sg.name)+(sg.width>1?"["+(sg.width-1)+":0]":"")+'</text>';
        out+='<text class="rtp-wave-cur" data-wave-cur="'+esc(sg.name)+'" x="8" y="'+(y0+30)+'">= '+esc(waveVal(tl[tl.length-1].values[sg.name],sg.width))+'</text>';
        if(sg.width===1){var d="",prev=null;
          tl.forEach(function(pt){var v=pt.values[sg.name]?1:0,y=v?hi:lo,x=X(pt.time);
            if(prev===null)d+="M"+x+" "+y;else d+=" H"+x+" V"+y;prev=v;});
          d+=" H"+X(tMax);out+='<path class="rtp-wave-trace" stroke="'+col+'" d="'+d+'"/>';
        }else{var last=null,lastX=X(0);
          tl.forEach(function(pt){var v=pt.values[sg.name];
            if(v!==last){if(last!==null){var mid=(lastX+X(pt.time))/2;
              out+='<path class="rtp-wave-bus" stroke="'+col+'" d="M'+lastX+' '+(y0+rowH/2)+' L'+(lastX+5)+' '+hi+' H'+(X(pt.time)-5)+' L'+X(pt.time)+' '+(y0+rowH/2)+' L'+(X(pt.time)-5)+' '+lo+' H'+(lastX+5)+' Z"/>';
              if(X(pt.time)-lastX>34)out+='<text class="rtp-wave-val" fill="'+col+'" x="'+mid+'" y="'+(y0+rowH/2)+'" text-anchor="middle" dominant-baseline="middle">'+esc(waveVal(last,sg.width))+'</text>';}
              last=v;lastX=X(pt.time);}});
          out+='<path class="rtp-wave-bus" stroke="'+col+'" d="M'+lastX+' '+(y0+rowH/2)+' L'+(lastX+5)+' '+hi+' H'+(X(tMax)-5)+' L'+X(tMax)+' '+(y0+rowH/2)+' L'+(X(tMax)-5)+' '+lo+' H'+(lastX+5)+' Z"/>';
          if(X(tMax)-lastX>34)out+='<text class="rtp-wave-val" fill="'+col+'" x="'+((lastX+X(tMax))/2)+'" y="'+(y0+rowH/2)+'" text-anchor="middle" dominant-baseline="middle">'+esc(waveVal(last,sg.width))+'</text>';
        }});
      out+='<line class="rtp-wave-cursor" id="rtp-wave-cursor" x1="-10" y1="'+rulerH+'" x2="-10" y2="'+H+'"/></svg></div>';
      return out;
    }
    function wireWave(res){
      lastWave={res:res,zoom:1};
      function render(){var host=document.getElementById("rtp-wave-host");if(!host)return;
        host.innerHTML=waveformSvg(lastWave.res,lastWave.zoom);bind();}
      function bind(){
        document.querySelectorAll("[data-wave-zoom]").forEach(function(b){b.addEventListener("click",function(){
          var a=b.getAttribute("data-wave-zoom");
          lastWave.zoom=a==="fit"?1:Math.min(8,Math.max(0.5,lastWave.zoom*(a==="in"?1.6:0.625)));render();});});
        var svg=document.getElementById("rtp-wave-svg");if(!svg)return;
        var sigs=(res.signals||[]).slice(0,12),tl=res.timeline||[],tMax=Math.max(1,res.endTime||tl[tl.length-1].time);
        svg.addEventListener("pointermove",function(e){
          var r=svg.getBoundingClientRect(),labelW=150,plotW=720*lastWave.zoom;
          var x=(e.clientX-r.left)*(svg.viewBox.baseVal.width/r.width);
          var t=Math.max(0,Math.min(tMax,(x-labelW-8)/plotW*tMax));
          var cur=document.getElementById("rtp-wave-cursor");
          if(cur){cur.setAttribute("x1",x);cur.setAttribute("x2",x);}
          var pt=tl[0];tl.forEach(function(q){if(q.time<=t)pt=q;});
          var ro=document.getElementById("rtp-wave-readout");
          if(ro)ro.textContent="t = "+Math.round(t)+" ns";
          sigs.forEach(function(sg){var el=document.querySelector('[data-wave-cur="'+sg.name+'"]');
            if(el)el.textContent="= "+waveVal(pt.values[sg.name],sg.width);});
        });
      }
      bind();
    }
    function gvimEditor(id,label,file,code){
      return '<div class="rtp-gvim"><div class="rtp-gvim-tab"><span class="rtp-gvim-dot"></span>'+esc(file)+
        '<span class="rtp-gvim-lang">Verilog · GVim</span></div>'+
        '<label class="rtp-gvim-label" for="'+id+'">'+esc(label)+'</label>'+
        '<div class="rtp-gvim-stage"><div class="rtp-gvim-gutter" aria-hidden="true">1</div>'+
        '<pre class="code-hl rtp-gvim-hl" aria-hidden="true"></pre>'+
        '<textarea id="'+id+'" class="rtp-editor code-editor has-gvim-hl" rows="16" spellcheck="false" aria-label="'+esc(label)+'">'+esc(code)+'</textarea></div></div>';
    }
    function initGvim(scope){
      (scope||document).querySelectorAll(".rtp-gvim").forEach(function(box){
        var ta=box.querySelector("textarea"),pre=box.querySelector(".rtp-gvim-hl"),gut=box.querySelector(".rtp-gvim-gutter");
        if(!ta||ta.dataset.gvim)return;ta.dataset.gvim="1";
        function sync(){
          var text=ta.value;
          pre.innerHTML=(window.SilogenixHighlightVerilog?window.SilogenixHighlightVerilog(text):esc(text))+"\n";
          var n=text.split("\n").length,nums="";
          for(var i=1;i<=n;i++)nums+=i+"\n";
          gut.textContent=nums;
          pre.scrollTop=ta.scrollTop;pre.scrollLeft=ta.scrollLeft;gut.scrollTop=ta.scrollTop;
        }
        ta.addEventListener("input",sync);
        ta.addEventListener("scroll",sync);
        ta.addEventListener("keydown",function(e){
          if(e.key==="Tab"){e.preventDefault();
            var a=ta.selectionStart;ta.setRangeText("  ",a,ta.selectionEnd,"end");sync();}
        });
        sync();
      });
    }
    function renderDetail(p) {
      var state = load();
      var idx = PROJECTS.indexOf(p);
      detail.innerHTML =
        '<p><a href="real-time-projects.html">&larr; All real-time projects</a></p>'+
        '<label>Project <select id="rtp-switch" aria-label="Select project">'+PROJECTS.map(function(q){return '<option value="'+q.id+'"'+(q.id===p.id?" selected":"")+'>'+esc(q.title)+' ('+q.level+')</option>';}).join("")+'</select></label> '+
        (idx>0?'<a class="btn btn-ghost btn-sm" href="real-time-projects.html?project='+PROJECTS[idx-1].id+'">&larr; Prev</a> ':"")+
        (idx<PROJECTS.length-1?'<a class="btn btn-ghost btn-sm" href="real-time-projects.html?project='+PROJECTS[idx+1].id+'">Next &rarr;</a>':"")+
        '<p><span class="tag green">'+esc(p.domain)+' &bull; '+p.level+' &bull; '+esc(p.duration)+'</span></p>'+
        '<h2>'+esc(p.title)+'</h2><p>'+esc(p.scenario)+'</p>'+
        '<h3>1. Top-level block diagram</h3><div class="rtp-diagram">'+blockDiagram(p)+'</div>'+
        '<h3>2. Microarchitecture / flow / FSM</h3><div class="rtp-diagram">'+microDiagram(p)+'</div>'+
        '<h3>3. RTL + testbench simulation</h3>'+
        '<p><small>Educational in-browser Verilog engine (teaching subset) — not Icarus/VCS or signoff EDA. Edit RTL or TB, then Run. Starter is a core sub-block of the full project where noted.</small></p>'+
        '<div class="rtp-sim-grid">'+gvimEditor("rtp-rtl","RTL (editable)",p.id.replace(/-/g,"_")+".v",p.rtl)+
        gvimEditor("rtp-tb","Testbench (editable — fix/extend checks here)","tb_"+p.id.replace(/-/g,"_")+".v",p.tbCode||"")+'</div>'+
        '<p><button type="button" class="btn btn-primary btn-sm" id="rtp-run">▶ Run simulation</button> '+
        '<button type="button" class="btn btn-ghost btn-sm" id="rtp-reset">Reset starter RTL/TB</button></p>'+
        '<div id="rtp-sim-out" aria-live="polite"><p class="rtp-meta">Press Run simulation to see PASS/FAIL, console output and waveform.</p></div>'+
        '<h3>4. Specification &amp; remaining details</h3>'+
        '<h4>Specification summary</h4><p>'+esc(p.spec)+'</p>'+
        '<h4>Interface signals</h4><ul>'+p.signals.map(function(s){return '<li><code>'+esc(s)+'</code></li>';}).join("")+'</ul>'+
        '<h4>Skills</h4><p>'+esc(p.skills.join(", "))+'</p>'+
        '<h4>Milestones &amp; artifacts</h4><p><small>Synthesis/STA stages use educational models in this site — not professional EDA signoff.</small></p>'+
        p.milestones.map(function(m,i){
          var k=p.id+":"+i;
          return '<label class="rtp-milestone"><input type="checkbox" data-rtp-check="'+k+'"'+(state[k]?" checked":"")+' />'+
            '<span><strong>'+(i+1)+'. '+esc(m.title)+'</strong><br/><small>Input: <code>'+esc(m.input)+'</code> &rarr; Output: <code>'+esc(m.output)+'</code><br/>Validation: '+esc(m.validation)+'</small></span></label>';
        }).join("")+
        '<h4>Deliverables</h4><p>spec.md, architecture note, synthesizable RTL, self-checking testbench, lint/CDC notes, educational synthesis/STA notes, final report with waveforms and limitations.</p>'+
        '<h4>Testbench checks to add</h4><p>'+esc(p.tb)+'</p>'+
        '<h4>Common pitfalls</h4><ul>'+p.pitfalls.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'+
        '<h4>Practice in existing workspaces</h4><p>'+p.links.map(function(l){return '<a class="btn btn-ghost btn-sm" href="'+l[0]+'">'+esc(l[1])+'</a>';}).join(" ")+'</p>';
      detail.querySelectorAll("[data-rtp-check]").forEach(function(cb){
        cb.addEventListener("change", function(){
          var s=load(); s[cb.getAttribute("data-rtp-check")]=cb.checked; save(s); renderSummary(s);
        });
      });
      document.getElementById("rtp-switch").addEventListener("change",function(e){location.search="?project="+e.target.value;});
      document.getElementById("rtp-reset").addEventListener("click",function(){
        document.getElementById("rtp-rtl").value=p.rtl;
        document.getElementById("rtp-tb").value=p.tbCode||"";
        document.getElementById("rtp-sim-out").innerHTML='<p class="rtp-meta">Starter restored. Press Run simulation.</p>';
        document.querySelectorAll(".rtp-gvim textarea").forEach(function(t){t.dispatchEvent(new Event("input"));});
      });
      document.getElementById("rtp-run").addEventListener("click",function(){
        var out=document.getElementById("rtp-sim-out");
        if(!window.SilogenixVerilog||!window.SilogenixVerilog.simulate){out.innerHTML='<p class="rtp-status err">Simulation engine not loaded — reload the page.</p>';return;}
        try{
          var res=window.SilogenixVerilog.simulate(document.getElementById("rtp-rtl").value,document.getElementById("rtp-tb").value,{maxTime:1000});
          var lines=(res.logs||[]).map(function(l){return l.text;});
          var hasFail=lines.some(function(t){return /\bFAIL\b/i.test(t);});
          var hasPass=lines.some(function(t){return /\bPASS\b/i.test(t);});
          var status=hasFail?'<p class="rtp-status err">✗ FAIL — testbench reported failures (see console)</p>':
            hasPass?'<p class="rtp-status ok">✓ PASS — all testbench checks passed ('+res.timeline.length+' timesteps, 0–'+res.endTime+' ns, educational engine)</p>':
            '<p class="rtp-status warn">Simulation finished with no PASS/FAIL checks — add $display PASS/FAIL checks in the TB.</p>';
          out.innerHTML=status+'<h4>Waveform</h4><div class="rtp-diagram rtp-wave-panel" id="rtp-wave-host">'+waveformSvg(res)+'</div>'+
            '<h4>Console output</h4><pre class="rtp-code rtp-console">'+esc(lines.join("\n")||"(no $display output)")+'</pre>';
          wireWave(res);
        }catch(e){
          out.innerHTML='<p class="rtp-status err">✗ Compile/sim error: '+esc(e.message)+'</p><p class="rtp-meta">Fix the syntax (often a missing ; or end) in RTL/TB and run again.</p>';
        }
      });
      initGvim(detail);
      grid.style.display="none";
      document.getElementById("rtp-filters").style.display="none";
    }
    var id = new URLSearchParams(location.search).get("project");
    var proj = PROJECTS.filter(function(p){return p.id===id;})[0];
    if (proj) { renderDetail(proj); renderSummary(load()); }
    else { detail.innerHTML=""; renderGrid(); }
    domSel.addEventListener("change", renderGrid);
    lvlSel.addEventListener("change", renderGrid);
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { PROJECTS: PROJECTS };
})();
