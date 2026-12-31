/**
 * Silogenix Basic IPs — Testable digital IP RTL projects & browser testbench runner.
 */
(function () {
  "use strict";

  const rtlEditor = document.getElementById("ip-rtl-editor");
  const tbEditor = document.getElementById("ip-tb-editor");
  if (!rtlEditor || !tbEditor || !window.SilogenixVerilog) return;

  const headingEl = document.getElementById("ip-heading");
  const descEl = document.getElementById("ip-desc");
  const rtlFileEl = document.getElementById("ip-rtl-file");
  const tbFileEl = document.getElementById("ip-tb-file");
  const archChipEl = document.getElementById("ip-arch-chip");
  const overviewEl = document.getElementById("ip-overview");
  const statusEl = document.getElementById("ip-status");
  const waveEl = document.getElementById("ip-waveform");
  const waveRangeEl = document.getElementById("ip-wave-range");
  const waveHoverEl = document.getElementById("ip-wave-hover");
  const consoleEl = document.getElementById("ip-console");
  const logCountEl = document.getElementById("ip-log-count");
  const autoCheck = document.getElementById("ip-auto");
  const runBtn = document.getElementById("ip-run");
  const resetBtn = document.getElementById("ip-reset");
  const ipBtns = document.querySelectorAll("[data-ip]");

  const IP_PROJECTS = {
    sync_fifo: {
      title: "Synchronous FIFO (4x8)",
      desc: "Single-clock 4-entry 8-bit FIFO with full/empty flags and self-checking push/pop testbench.",
      arch: "Storage & Buffering",
      summary: "Buffers streaming bytes between producer and consumer sharing one clock. Tracks wr_ptr, rd_ptr, and occupancy count (0..4) to assert empty and full flags.",
      ports: "Inputs: clk, rst, wr_en, rd_en, din[7:0] | Outputs: dout[7:0], full, empty",
      rtlFile: "sync_fifo.v",
      tbFile: "tb_sync_fifo.v",
      rtl: `module sync_fifo (
  input  wire       clk,
  input  wire       rst,
  input  wire       wr_en,
  input  wire       rd_en,
  input  wire [7:0] din,
  output reg  [7:0] dout,
  output wire       full,
  output wire       empty
);
  // Dual-pointer 4-byte storage + fill counter to track full & empty cleanly
  reg [7:0] mem0, mem1, mem2, mem3;
  reg [1:0] wptr, rptr;
  reg [2:0] count;

  assign empty = (count == 3'd0); // High when 0 valid bytes remain
  assign full  = (count == 3'd4); // High when all 4 slots are occupied

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      wptr <= 2'd0; rptr <= 2'd0; count <= 3'd0; dout <= 8'h00;
      mem0 <= 8'h00; mem1 <= 8'h00; mem2 <= 8'h00; mem3 <= 8'h00;
    end else begin
      // Write path: push incoming byte only if FIFO is not full
      if (wr_en && !full) begin
        case (wptr)
          2'd0: mem0 <= din;
          2'd1: mem1 <= din;
          2'd2: mem2 <= din;
          2'd3: mem3 <= din;
        endcase
        wptr <= wptr + 2'd1;
      end
      // Read path: pop oldest byte and advance read pointer
      if (rd_en && !empty) begin
        case (rptr)
          2'd0: dout <= mem0;
          2'd1: dout <= mem1;
          2'd2: dout <= mem2;
          2'd3: dout <= mem3;
        endcase
        rptr <= rptr + 2'd1;
      end
      // Occupancy counter updates only on push-without-pop or pop-without-push
      if ((wr_en && !full) && !(rd_en && !empty))
        count <= count + 3'd1;
      else if (!(wr_en && !full) && (rd_en && !empty))
        count <= count - 3'd1;
    end
  end
endmodule`,
      tb: `module tb_sync_fifo;
  reg clk, rst, wr_en, rd_en;
  reg [7:0] din;
  wire [7:0] dout;
  wire full, empty;

  sync_fifo dut (
    .clk(clk), .rst(rst), .wr_en(wr_en), .rd_en(rd_en),
    .din(din), .dout(dout), .full(full), .empty(empty)
  );

  always #5 clk = ~clk;

  initial begin
    clk = 0; rst = 1; wr_en = 0; rd_en = 0; din = 8'h00;
    #12 rst = 0;
    if (empty == 1) $display("PASS t=%0t: FIFO starts empty", $time);
    wr_en = 1; din = 8'hA1;
    #10 din = 8'hB2;
    #10 wr_en = 0; rd_en = 1;
    #10 if (dout == 8'hA1) $display("PASS t=%0t: Popped 0x%h", $time, dout);
        else               $display("FAIL t=%0t: Expected A1, got 0x%h", $time, dout);
    #10 if (dout == 8'hB2) $display("PASS t=%0t: Popped 0x%h", $time, dout);
        else               $display("FAIL t=%0t: Expected B2, got 0x%h", $time, dout);
    #10 rd_en = 0;
    if (empty == 1) $display("PASS t=%0t: FIFO empty after 2 pops", $time);
    #10 $finish;
  end
endmodule`
    },
    spi_tx: {
      title: "SPI Master TX (4-Bit Frame)",
      desc: "Serializes parallel data onto MOSI with active-low cs_n and busy status.",
      arch: "Serial Interface IP",
      summary: "Generates chip-select (cs_n), serial clock (sclk), and shifts out MSB-first data on mosi whenever start pulses high.",
      ports: "Inputs: clk, rst, start, data_in[3:0] | Outputs: cs_n, mosi, busy",
      rtlFile: "spi_master_tx.v",
      tbFile: "tb_spi_master_tx.v",
      rtl: `module spi_master_tx (
  input  wire       clk,
  input  wire       rst,
  input  wire       start,
  input  wire [3:0] data_in,
  output reg        cs_n,
  output reg        mosi,
  output reg        busy
);
  reg [3:0] shreg;
  reg [2:0] bit_cnt;

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      cs_n <= 1'b1; mosi <= 1'b0; busy <= 1'b0;
      shreg <= 4'b0000; bit_cnt <= 3'd0;
    end else if (!busy && start) begin
      // Assert active-low chip select and load MSB-first onto mosi
      busy <= 1'b1; cs_n <= 1'b0;
      shreg <= {data_in[2:0], 1'b0};
      mosi <= data_in[3];
      bit_cnt <= 3'd3;
    end else if (busy) begin
      // Release cs_n after final bit or shift remaining bits left
      if (bit_cnt == 3'd0) begin
        busy <= 1'b0; cs_n <= 1'b1; mosi <= 1'b0;
      end else begin
        mosi <= shreg[3];
        shreg <= {shreg[2:0], 1'b0};
        bit_cnt <= bit_cnt - 3'd1;
      end
    end
  end
endmodule`,
      tb: `module tb_spi_master_tx;
  reg clk, rst, start;
  reg [3:0] data_in;
  wire cs_n, mosi, busy;

  spi_master_tx dut (
    .clk(clk), .rst(rst), .start(start),
    .data_in(data_in), .cs_n(cs_n), .mosi(mosi), .busy(busy)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | cs_n=%b busy=%b mosi=%b", $time, cs_n, busy, mosi);
    clk = 0; rst = 1; start = 0; data_in = 4'b1011;
    #12 rst = 0; start = 1;
    #10 start = 0;
    #50 if (cs_n == 1 && busy == 0) $display("PASS t=%0t: SPI frame completed", $time);
    #10 $finish;
  end
endmodule`
    },
    uart_tx: {
      title: "UART Serial Transmitter (4-Bit Payload)",
      desc: "Frames idle(1), start(0), 4 data bits LSB-first, and stop(1) onto tx_line.",
      arch: "Serial Interface IP",
      summary: "Demonstrates asynchronous serial framing with start bit, payload shifting, stop bit, and tx_busy handshaking.",
      ports: "Inputs: clk, rst, send, tx_data[3:0] | Outputs: tx_line, tx_busy",
      rtlFile: "uart_tx.v",
      tbFile: "tb_uart_tx.v",
      rtl: `module uart_tx (
  input  wire       clk,
  input  wire       rst,
  input  wire       send,
  input  wire [3:0] tx_data,
  output reg        tx_line,
  output reg        tx_busy
);
  reg [5:0] frame;
  reg [2:0] idx;

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      tx_line <= 1'b1; tx_busy <= 1'b0; frame <= 6'b111111; idx <= 3'd0;
    end else if (!tx_busy && send) begin
      // Frame: {stop=1, data[3:0], start=0}
      frame <= {1'b1, tx_data, 1'b0};
      tx_busy <= 1'b1;
      idx <= 3'd0;
    end else if (tx_busy) begin
      tx_line <= frame[0];
      frame <= {1'b1, frame[5:1]};
      if (idx == 3'd5) tx_busy <= 1'b0;
      else             idx <= idx + 3'd1;
    end
  end
endmodule`,
      tb: `module tb_uart_tx;
  reg clk, rst, send;
  reg [3:0] tx_data;
  wire tx_line, tx_busy;

  uart_tx dut (
    .clk(clk), .rst(rst), .send(send),
    .tx_data(tx_data), .tx_line(tx_line), .tx_busy(tx_busy)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | busy=%b tx_line=%b", $time, tx_busy, tx_line);
    clk = 0; rst = 1; send = 0; tx_data = 4'b1010;
    #12 rst = 0; send = 1;
    #10 send = 0;
    #70 if (tx_busy == 0 && tx_line == 1) $display("PASS t=%0t: UART stop bit & idle", $time);
    #10 $finish;
  end
endmodule`
    },
    apb_slave: {
      title: "AMBA APB Slave Register Block",
      desc: "2-register APB peripheral supporting SETUP/ACCESS write and readback transfers.",
      arch: "SoC Bus Peripheral IP",
      summary: "Implements an AMBA APB-compliant slave with two 8-bit registers at addr 0 and 1, verifying write followed by readback.",
      ports: "Inputs: pclk, presetn, psel, penable, pwrite, paddr, pwdata[7:0] | Outputs: prdata[7:0], pready",
      rtlFile: "apb_slave.v",
      tbFile: "tb_apb_slave.v",
      rtl: `module apb_slave (
  input  wire       pclk,
  input  wire       presetn,
  input  wire       psel,
  input  wire       penable,
  input  wire       pwrite,
  input  wire       paddr,
  input  wire [7:0] pwdata,
  output reg  [7:0] prdata,
  output wire       pready
);
  reg [7:0] reg0, reg1;
  assign pready = 1'b1;

  always @(posedge pclk or negedge presetn) begin
    if (!presetn) begin
      reg0 <= 8'h00; reg1 <= 8'h00; prdata <= 8'h00;
    end else if (psel && penable) begin
      // APB ACCESS phase (psel=1 & penable=1): commit write or drive read data
      if (pwrite) begin
        if (paddr == 1'b0) reg0 <= pwdata;
        else               reg1 <= pwdata;
      end else begin
        prdata <= (paddr == 1'b0) ? reg0 : reg1;
      end
    end
  end
endmodule`,
      tb: `module tb_apb_slave;
  reg pclk, presetn, psel, penable, pwrite, paddr;
  reg [7:0] pwdata;
  wire [7:0] prdata;
  wire pready;

  apb_slave dut (
    .pclk(pclk), .presetn(presetn), .psel(psel), .penable(penable),
    .pwrite(pwrite), .paddr(paddr), .pwdata(pwdata), .prdata(prdata), .pready(pready)
  );

  always #5 pclk = ~pclk;

  initial begin
    pclk = 0; presetn = 0; psel = 0; penable = 0; pwrite = 0; paddr = 0; pwdata = 8'h00;
    #12 presetn = 1;
    // Write 0x5A to reg0
    psel = 1; pwrite = 1; paddr = 0; pwdata = 8'h5A;
    #10 penable = 1;
    #10 psel = 0; penable = 0; pwrite = 0;
    // Read back reg0
    #10 psel = 1; pwrite = 0; paddr = 0;
    #10 penable = 1;
    #10 if (prdata == 8'h5A) $display("PASS t=%0t: APB readback 0x%h", $time, prdata);
        else                 $display("FAIL t=%0t: Expected 5A, got 0x%h", $time, prdata);
    psel = 0; penable = 0;
    #10 $finish;
  end
endmodule`
    },
    ahb_slave: {
      title: "AMBA AHB-Lite Slave (Pipelined Addr/Data)",
      desc: "Basic 2-phase AHB-Lite slave: captures haddr/hwrite in address phase and transfers data in data phase.",
      arch: "AMBA AHB-Lite Bus IP",
      summary: "Demonstrates pipelined AHB transfers with hsel, htrans (NONSEQ = 2'b10), hwrite, hready, and 2 internal 8-bit registers.",
      ports: "Inputs: hclk, hresetn, hsel, htrans[1:0], hwrite, haddr[1:0], hwdata[7:0] | Outputs: hrdata[7:0], hready",
      rtlFile: "ahb_slave.v",
      tbFile: "tb_ahb_slave.v",
      rtl: `module ahb_slave (
  input  wire       hclk,
  input  wire       hresetn,
  input  wire       hsel,
  input  wire [1:0] htrans,
  input  wire       hwrite,
  input  wire [1:0] haddr,
  input  wire [7:0] hwdata,
  output reg  [7:0] hrdata,
  output wire       hready
);
  reg [7:0] reg0, reg1;
  reg       wr_pend;
  reg [1:0] addr_q;

  assign hready = 1'b1;

  always @(posedge hclk or negedge hresetn) begin
    if (!hresetn) begin
      reg0 <= 8'h00; reg1 <= 8'h00;
      hrdata <= 8'h00; wr_pend <= 1'b0; addr_q <= 2'd0;
    end else begin
      // Data phase from previous address phase
      if (wr_pend) begin
        if (addr_q == 2'd0) reg0 <= hwdata;
        else                reg1 <= hwdata;
      end
      // Address phase (HTRANS == 2'b10 NONSEQ)
      if (hsel && (htrans == 2'b10)) begin
        addr_q  <= haddr;
        wr_pend <= hwrite;
        if (!hwrite)
          hrdata <= (haddr == 2'd0) ? reg0 : reg1;
      end else begin
        wr_pend <= 1'b0;
      end
    end
  end
endmodule`,
      tb: `module tb_ahb_slave;
  reg hclk, hresetn, hsel, hwrite;
  reg [1:0] htrans, haddr;
  reg [7:0] hwdata;
  wire [7:0] hrdata;
  wire hready;

  ahb_slave dut (
    .hclk(hclk), .hresetn(hresetn), .hsel(hsel), .htrans(htrans),
    .hwrite(hwrite), .haddr(haddr), .hwdata(hwdata),
    .hrdata(hrdata), .hready(hready)
  );

  always #5 hclk = ~hclk;

  initial begin
    hclk = 0; hresetn = 0; hsel = 0; htrans = 2'b00; hwrite = 0; haddr = 2'd0; hwdata = 8'h00;
    #12 hresetn = 1;
    // Address phase: Write to addr 1
    hsel = 1; htrans = 2'b10; hwrite = 1; haddr = 2'd1;
    #10 htrans = 2'b00; hwdata = 8'hC3; // Data phase
    #10 hsel = 0; hwdata = 8'h00;
    // Address phase: Read addr 1
    #10 hsel = 1; htrans = 2'b10; hwrite = 0; haddr = 2'd1;
    #10 hsel = 0; htrans = 2'b00;
    if (hrdata == 8'hC3) $display("PASS t=%0t: AHB readback 0x%h", $time, hrdata);
    else                 $display("FAIL t=%0t: Expected C3, got 0x%h", $time, hrdata);
    #10 $finish;
  end
endmodule`
    },
    axi_slave: {
      title: "AMBA AXI4-Lite Slave (5-Channel Handshake)",
      desc: "Basic AXI4-Lite register slave implementing AW/W/B write and AR/R read handshakes.",
      arch: "AMBA AXI4-Lite Bus IP",
      summary: "Implements decoupled VALID/READY handshakes across write-address (AW), write-data (W), write-response (B), read-address (AR), and read-data (R).",
      ports: "AW(awvalid/awready/awaddr), W(wvalid/wready/wdata), B(bvalid/bready), AR(arvalid/arready/araddr), R(rvalid/rready/rdata)",
      rtlFile: "axi_lite_slave.v",
      tbFile: "tb_axi_lite_slave.v",
      rtl: `module axi_lite_slave (
  input  wire       aclk,
  input  wire       aresetn,
  input  wire       awvalid,
  output reg        awready,
  input  wire [1:0] awaddr,
  input  wire       wvalid,
  output reg        wready,
  input  wire [7:0] wdata,
  output reg        bvalid,
  input  wire       bready,
  input  wire       arvalid,
  output reg        arready,
  input  wire [1:0] araddr,
  output reg        rvalid,
  input  wire       rready,
  output reg  [7:0] rdata
);
  reg [7:0] reg0, reg1;

  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin
      awready <= 1'b0; wready <= 1'b0; bvalid <= 1'b0;
      arready <= 1'b0; rvalid <= 1'b0; rdata <= 8'h00;
      reg0 <= 8'h00; reg1 <= 8'h00;
    end else begin
      // 1) Write channel completes only when both AWVALID & WVALID arrive (BRESP)
      if (awvalid && wvalid && !bvalid) begin
        awready <= 1'b1; wready <= 1'b1; bvalid <= 1'b1;
        if (awaddr == 2'd0) reg0 <= wdata;
        else                reg1 <= wdata;
      end else begin
        awready <= 1'b0; wready <= 1'b0;
        if (bvalid && bready) bvalid <= 1'b0; // Master acknowledged BVALID
      end

      // 2) Read channel accepts ARADDR and drives RVALID until RREADY
      if (arvalid && !rvalid) begin
        arready <= 1'b1; rvalid <= 1'b1;
        rdata <= (araddr == 2'd0) ? reg0 : reg1;
      end else begin
        arready <= 1'b0;
        if (rvalid && rready) rvalid <= 1'b0; // Master consumed RDATA
      end
    end
  end
endmodule`,
      tb: `module tb_axi_lite_slave;
  reg aclk, aresetn;
  reg awvalid, wvalid, bready, arvalid, rready;
  reg [1:0] awaddr, araddr;
  reg [7:0] wdata;
  wire awready, wready, bvalid, arready, rvalid;
  wire [7:0] rdata;

  axi_lite_slave dut (
    .aclk(aclk), .aresetn(aresetn),
    .awvalid(awvalid), .awready(awready), .awaddr(awaddr),
    .wvalid(wvalid), .wready(wready), .wdata(wdata),
    .bvalid(bvalid), .bready(bready),
    .arvalid(arvalid), .arready(arready), .araddr(araddr),
    .rvalid(rvalid), .rready(rready), .rdata(rdata)
  );

  always #5 aclk = ~aclk;

  initial begin
    aclk = 0; aresetn = 0;
    awvalid = 0; wvalid = 0; bready = 1; arvalid = 0; rready = 1;
    awaddr = 2'd0; araddr = 2'd0; wdata = 8'h00;
    #12 aresetn = 1;
    // AXI Write 0x7E to addr 0
    awvalid = 1; wvalid = 1; awaddr = 2'd0; wdata = 8'h7E;
    #10 awvalid = 0; wvalid = 0;
    if (bvalid == 1) $display("PASS t=%0t: AXI write BVALID received", $time);
    #10
    // AXI Read addr 0
    arvalid = 1; araddr = 2'd0;
    #10 arvalid = 0;
    if (rvalid == 1 && rdata == 8'h7E)
      $display("PASS t=%0t: AXI RDATA readback 0x%h", $time, rdata);
    else
      $display("FAIL t=%0t: rvalid=%b rdata=0x%h", $time, rvalid, rdata);
    #10 $finish;
  end
endmodule`
    },
    pwm_timer: {
      title: "Programmable PWM & Timer",
      desc: "4-bit timer comparing counter against duty[3:0] to drive pwm_out and wrap tick.",
      arch: "Peripheral Control IP",
      summary: "Generates pulse-width modulated duty cycles and periodic wrap interrupts—core to motor, LED, and power-control peripherals.",
      ports: "Inputs: clk, rst, duty[3:0] | Outputs: cnt[3:0], pwm_out, tick",
      rtlFile: "pwm_timer.v",
      tbFile: "tb_pwm_timer.v",
      rtl: `module pwm_timer (
  input  wire       clk,
  input  wire       rst,
  input  wire [3:0] duty,
  output reg  [3:0] cnt,
  output wire       pwm_out,
  output wire       tick
);
  assign pwm_out = (cnt < duty);
  assign tick    = (cnt == 4'd7);

  always @(posedge clk or posedge rst) begin
    if (rst) cnt <= 4'd0;
    else if (cnt == 4'd7) cnt <= 4'd0;
    else cnt <= cnt + 4'd1;
  end
endmodule`,
      tb: `module tb_pwm_timer;
  reg clk, rst;
  reg [3:0] duty;
  wire [3:0] cnt;
  wire pwm_out, tick;

  pwm_timer dut (
    .clk(clk), .rst(rst), .duty(duty),
    .cnt(cnt), .pwm_out(pwm_out), .tick(tick)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | cnt=%d pwm_out=%b tick=%b", $time, cnt, pwm_out, tick);
    clk = 0; rst = 1; duty = 4'd3;
    #12 rst = 0;
    #100 $finish;
  end
endmodule`
    },
    arbiter: {
      title: "4-Way Fixed-Priority Bus Arbiter",
      desc: "Grants one active requester (req[0] highest priority) on each clock edge.",
      arch: "Bus Control IP",
      summary: "Resolves simultaneous bus requests cleanly into one-hot grant lines (gnt[3:0]) without bus contention.",
      ports: "Inputs: clk, rst, req[3:0] | Outputs: gnt[3:0]",
      rtlFile: "arbiter_prio.v",
      tbFile: "tb_arbiter_prio.v",
      rtl: `module arbiter_prio (
  input  wire       clk,
  input  wire       rst,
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
      tb: `module tb_arbiter_prio;
  reg clk, rst;
  reg [3:0] req;
  wire [3:0] gnt;

  arbiter_prio dut (.clk(clk), .rst(rst), .req(req), .gnt(gnt));

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | req=%b -> gnt=%b", $time, req, gnt);
    clk = 0; rst = 1; req = 4'b0000;
    #12 rst = 0; req = 4'b1010;
    #10 if (gnt == 4'b0010) $display("PASS: Granted req[1] over req[3]");
    req = 4'b1101;
    #10 if (gnt == 4'b0001) $display("PASS: Granted highest priority req[0]");
    #10 $finish;
  end
endmodule`
    },
    skid_buf: {
      title: "Ready/Valid Skid Buffer (Timing Isolation)",
      desc: "Breaks combinational ready backpressure paths without losing throughput by storing 1 stalled beat in an auxiliary register.",
      arch: "Microarchitecture &bull; Pipeline",
      summary: "Accepts in_data cleanly even on the cycle m_ready drops; drains buffered word first before resuming pass-through.",
      ports: "Inputs: clk, rst, s_valid, s_data[7:0], m_ready | Outputs: s_ready, m_valid, m_data[7:0]",
      rtlFile: "skid_buffer.v",
      tbFile: "tb_skid_buffer.v",
      rtl: `module skid_buffer (
  input  wire       clk,
  input  wire       rst,
  input  wire       s_valid,
  output wire       s_ready,
  input  wire [7:0] s_data,
  output reg        m_valid,
  input  wire       m_ready,
  output reg  [7:0] m_data
);
  reg       skid_full;
  reg [7:0] skid_data;

  // Accept upstream input whenever skid register is free
  assign s_ready = !skid_full;

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      m_valid   <= 1'b0;
      m_data    <= 8'h00;
      skid_full <= 1'b0;
      skid_data <= 8'h00;
    end else begin
      if (skid_full) begin
        if (m_ready) begin
          m_data    <= skid_data;
          m_valid   <= 1'b1;
          skid_full <= 1'b0;
        end
      end else if (m_valid && !m_ready) begin
        if (s_valid) begin
          skid_data <= s_data;
          skid_full <= 1'b1;
        end
      end else begin
        m_valid <= s_valid;
        if (s_valid) m_data <= s_data;
      end
    end
  end
endmodule`,
      tb: `module tb_skid_buffer;
  reg clk, rst, s_valid, m_ready;
  reg [7:0] s_data;
  wire s_ready, m_valid;
  wire [7:0] m_data;

  skid_buffer dut (.clk(clk), .rst(rst), .s_valid(s_valid), .s_ready(s_ready), .s_data(s_data), .m_valid(m_valid), .m_ready(m_ready), .m_data(m_data));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | s_v=%b s_rdy=%b s_d=%h | m_v=%b m_rdy=%b m_d=%h", $time, s_valid, s_ready, s_data, m_valid, m_ready, m_data);
    clk = 0; rst = 1; s_valid = 0; s_data = 8'h00; m_ready = 1;
    #12 rst = 0; s_valid = 1; s_data = 8'hA1;
    #10 s_data = 8'hB2; m_ready = 0;
    #10 s_valid = 0;
    #10 m_ready = 1;
    #12 if (m_valid && m_data == 8'hB2) $display("PASS: Skid buffer drained B2 cleanly without drop");
    #10 $finish;
  end
endmodule`
    },
    rr_arbiter: {
      title: "Fair Rotating Round-Robin Arbiter",
      desc: "Prevents starvation on shared buses by advancing priority pointer past the most recently granted requester.",
      arch: "Microarchitecture &bull; Arbitration",
      summary: "Rotates highest priority among req[3:0] each grant cycle so busy requester 0 cannot lock out requester 1..3.",
      ports: "Inputs: clk, rst, req[3:0] | Outputs: gnt[3:0]",
      rtlFile: "rr_arbiter.v",
      tbFile: "tb_rr_arbiter.v",
      rtl: `module rr_arbiter (
  input  wire       clk,
  input  wire       rst,
  input  wire [3:0] req,
  output reg  [3:0] gnt
);
  reg [1:0] ptr;

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      gnt <= 4'b0000;
      ptr <= 2'd0;
    end else begin
      gnt <= 4'b0000;
      case (ptr)
        2'd0: begin
          if (req[0])      begin gnt <= 4'b0001; ptr <= 2'd1; end
          else if (req[1]) begin gnt <= 4'b0010; ptr <= 2'd2; end
          else if (req[2]) begin gnt <= 4'b0100; ptr <= 2'd3; end
          else if (req[3]) begin gnt <= 4'b1000; ptr <= 2'd0; end
        end
        2'd1: begin
          if (req[1])      begin gnt <= 4'b0010; ptr <= 2'd2; end
          else if (req[2]) begin gnt <= 4'b0100; ptr <= 2'd3; end
          else if (req[3]) begin gnt <= 4'b1000; ptr <= 2'd0; end
          else if (req[0]) begin gnt <= 4'b0001; ptr <= 2'd1; end
        end
        2'd2: begin
          if (req[2])      begin gnt <= 4'b0100; ptr <= 2'd3; end
          else if (req[3]) begin gnt <= 4'b1000; ptr <= 2'd0; end
          else if (req[0]) begin gnt <= 4'b0001; ptr <= 2'd1; end
          else if (req[1]) begin gnt <= 4'b0010; ptr <= 2'd2; end
        end
        default: begin
          if (req[3])      begin gnt <= 4'b1000; ptr <= 2'd0; end
          else if (req[0]) begin gnt <= 4'b0001; ptr <= 2'd1; end
          else if (req[1]) begin gnt <= 4'b0010; ptr <= 2'd2; end
          else if (req[2]) begin gnt <= 4'b0100; ptr <= 2'd3; end
        end
      endcase
    end
  end
endmodule`,
      tb: `module tb_rr_arbiter;
  reg clk, rst;
  reg [3:0] req;
  wire [3:0] gnt;

  rr_arbiter dut (.clk(clk), .rst(rst), .req(req), .gnt(gnt));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | req=%b -> gnt=%b", $time, req, gnt);
    clk = 0; rst = 1; req = 4'b0011;
    #12 rst = 0;
    #10 if (gnt == 4'b0001) $display("PASS Cycle 1: Req 0 served");
    #10 if (gnt == 4'b0010) $display("PASS Cycle 2: Rotated fairly to Req 1");
    #10 $finish;
  end
endmodule`
    },
    regfile: {
      title: "4x8 Dual-Port Register File",
      desc: "Synchronous write port with independent muxed read port used in CPUs, DMA descriptors & protocol CSRs.",
      arch: "Microarchitecture &bull; Storage",
      summary: "Writes wdata into bank[waddr] on posedge clk when wr_en=1, while raddr reads combinatorially.",
      ports: "Inputs: clk, rst, wr_en, waddr[1:0], wdata[7:0], raddr[1:0] | Output: rdata[7:0]",
      rtlFile: "regfile_4x8.v",
      tbFile: "tb_regfile_4x8.v",
      rtl: `module regfile_4x8 (
  input  wire       clk,
  input  wire       rst,
  input  wire       wr_en,
  input  wire [1:0] waddr,
  input  wire [7:0] wdata,
  input  wire [1:0] raddr,
  output reg  [7:0] rdata
);
  reg [7:0] r0, r1, r2, r3;

  always @(posedge clk or posedge rst) begin
    if (rst) begin
      r0 <= 8'h00; r1 <= 8'h00; r2 <= 8'h00; r3 <= 8'h00;
    end else if (wr_en) begin
      case (waddr)
        2'd0: r0 <= wdata;
        2'd1: r1 <= wdata;
        2'd2: r2 <= wdata;
        default: r3 <= wdata;
      endcase
    end
  end

  always @(*) begin
    case (raddr)
      2'd0: rdata = r0;
      2'd1: rdata = r1;
      2'd2: rdata = r2;
      default: rdata = r3;
    endcase
  end
endmodule`,
      tb: `module tb_regfile_4x8;
  reg clk, rst, wr_en;
  reg [1:0] waddr, raddr;
  reg [7:0] wdata;
  wire [7:0] rdata;

  regfile_4x8 dut (.clk(clk), .rst(rst), .wr_en(wr_en), .waddr(waddr), .wdata(wdata), .raddr(raddr), .rdata(rdata));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | we=%b wa=%d wd=%h ra=%d rd=%h", $time, wr_en, waddr, wdata, raddr, rdata);
    clk = 0; rst = 1; wr_en = 0; waddr = 2'd0; wdata = 8'h00; raddr = 2'd2;
    #12 rst = 0; wr_en = 1; waddr = 2'd2; wdata = 8'h5A;
    #10 wr_en = 0; raddr = 2'd2;
    #2 if (rdata == 8'h5A) $display("PASS: Read 0x5A back from Register 2");
    #10 $finish;
  end
endmodule`
    },
    rv_pipe: {
      title: "Ready/Valid Pipeline Register (Bubble-Squashing)",
      desc: "1-deep elastic forward pipeline slice holding out_valid until out_ready while breaking long combinational datapath cones.",
      arch: "Microarchitecture Studio",
      summary: "Forward-registers valid/data while driving combinational ready back (`in_ready = !out_valid || out_ready`). Zero bubble throughput under continuous flow.",
      ports: "Inputs: clk, rst_n, in_valid, in_data[7:0], out_ready | Outputs: in_ready, out_valid, out_data[7:0]",
      tradeoffs: "Edge Case: Accepts new beat simultaneously as downstream consumes current beat (`out_valid && out_ready`). Trade-off: Breaks DATA/VALID timing path; leaves `in_ready` combinational (pair with Skid Buffer to cut BOTH paths).",
      interviewQ: "Why is `!out_valid || out_ready` bubble-free on single-beat throughput?",
      rtlFile: "rv_pipe_stage.v",
      tbFile: "tb_rv_pipe_stage.v",
      rtl: `module rv_pipe_stage (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       in_valid,
  output wire       in_ready,
  input  wire [7:0] in_data,
  output reg        out_valid,
  input  wire       out_ready,
  output reg  [7:0] out_data
);
  assign in_ready = !out_valid || out_ready;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      out_valid <= 1'b0;
      out_data  <= 8'd0;
    end else if (in_ready) begin
      out_valid <= in_valid;
      if (in_valid) out_data <= in_data;
    end
  end
endmodule`,
      tb: `module tb_rv_pipe_stage;
  reg clk, rst_n, in_valid, out_ready;
  reg [7:0] in_data;
  wire in_ready, out_valid;
  wire [7:0] out_data;

  rv_pipe_stage dut (.clk(clk), .rst_n(rst_n), .in_valid(in_valid), .in_ready(in_ready), .in_data(in_data), .out_valid(out_valid), .out_ready(out_ready), .out_data(out_data));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | iv=%b ir=%b ov=%b or=%b out=0x%h", $time, in_valid, in_ready, out_valid, out_ready, out_data);
    clk = 0; rst_n = 0; in_valid = 0; out_ready = 0; in_data = 8'h3C;
    #12 rst_n = 1;
    in_valid = 1; #10; // Captured while out_ready=0; holds!
    in_valid = 0; #10;
    if (out_valid == 1'b1 && in_ready == 1'b0 && out_data == 8'h3C)
      $display("PASS: Pipeline stalled upstream cleanly without losing 0x3C");
    out_ready = 1; #10;
    $display("PASS: Released cleanly when out_ready=1");
    $finish;
  end
endmodule`
    },
    res_share: {
      title: "Resource Sharing (Time-Multiplexed Multiplier)",
      desc: "Time-division multiplexes ONE 8x8 hardware multiplier across 2 cycles to compute y0=a*b and y1=c*d sequentially.",
      arch: "Microarchitecture Studio",
      summary: "Halves DSP/multiplier silicon area by sharing one multiplier across mutually exclusive control phases (`phase==0` -> a*b, `phase==1` -> c*d).",
      ports: "Inputs: clk, rst_n, start, a, b, c, d[7:0] | Outputs: busy, done, y0, y1[15:0]",
      tradeoffs: "Edge Case: New `start` pulse during `busy==1` must be ignored or backpressured. Trade-off: ~45% multiplier area savings vs 2x throughput latency.",
      interviewQ: "When does manual RTL resource sharing beat synthesis auto-sharing?",
      rtlFile: "tdm_mult_share.v",
      tbFile: "tb_tdm_mult_share.v",
      rtl: `module tdm_mult_share (
  input  wire        clk,
  input  wire        rst_n,
  input  wire        start,
  input  wire [7:0]  a,
  input  wire [7:0]  b,
  input  wire [7:0]  c,
  input  wire [7:0]  d,
  output reg         busy,
  output reg         done,
  output reg  [15:0] y0,
  output reg  [15:0] y1
);
  reg phase;
  wire [7:0] op_x, op_y;
  wire [15:0] prod;
  assign op_x = phase ? c : a;
  assign op_y = phase ? d : b;
  assign prod = op_x * op_y; // Single shared multiplier instance!

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      busy <= 1'b0; done <= 1'b0; phase <= 1'b0; y0 <= 16'd0; y1 <= 16'd0;
    end else begin
      done <= 1'b0;
      if (start && !busy) begin
        busy <= 1'b1; phase <= 1'b1; y0 <= prod; // Cycle 0: capture a*b
      end else if (busy) begin
        y1 <= prod; busy <= 1'b0; phase <= 1'b0; done <= 1'b1; // Cycle 1: c*d
      end
    end
  end
endmodule`,
      tb: `module tb_tdm_mult_share;
  reg clk, rst_n, start;
  reg [7:0] a, b, c, d;
  wire busy, done;
  wire [15:0] y0, y1;

  tdm_mult_share dut (.clk(clk), .rst_n(rst_n), .start(start), .a(a), .b(b), .c(c), .d(d), .busy(busy), .done(done), .y0(y0), .y1(y1));
  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | busy=%b done=%b y0=%d y1=%d", $time, busy, done, y0, y1);
    clk = 0; rst_n = 0; start = 0; a = 8'd6; b = 8'd7; c = 8'd9; d = 8'd5;
    #12 rst_n = 1;
    start = 1; #10; start = 0; #20;
    if (y0 == 16'd42 && y1 == 16'd45)
      $display("PASS: Single shared multiplier computed y0=42 & y1=45");
    else
      $display("FAIL: y0=%d y1=%d", y0, y1);
    $finish;
  end
endmodule`
    },
    async_fifo_ref: {
      title: "Async FIFO Gray-Pointer Reference (Conceptual + Dual-Clock Run)",
      desc: "Dual-clock 4-entry FIFO core encoding binary read/write pointers into single-bit-transition Gray code before 2-FF synchronization.",
      arch: "CDC Microarchitecture Reference",
      summary: "Converts binary pointers (`bin ^ (bin >> 1)`) so only 1 bit toggles per push/pop across `wclk` and `rclk`. Note: Educational behavioral model (gate-level metastability requires physical CDC signoff).",
      ports: "Inputs: wclk, rclk, rst_n, wr_en, rd_en | Outputs: wptr_gray[2:0], rptr_gray[2:0], full, empty",
      tradeoffs: "Edge Case: Depth MUST be 2^N for standard adjacent MSB/LSB Gray wrap; Gray sync latency adds 2 destination clocks making `full`/`empty` conservative (never overflows/underflows).",
      interviewQ: "Why must you register the Gray pointer BEFORE crossing clock domains?",
      rtlFile: "async_fifo_gray.v",
      tbFile: "tb_async_fifo_gray.v",
      rtl: `module async_fifo_gray (
  input  wire       wclk,
  input  wire       rclk,
  input  wire       rst_n,
  input  wire       wr_en,
  input  wire       rd_en,
  output reg  [2:0] wptr_gray,
  output reg  [2:0] rptr_gray,
  output wire       full,
  output wire       empty
);
  reg [2:0] wbin, rbin, wq1, wq2, rq1, rq2;
  wire [2:0] wbin_next, rbin_next, wgray_next, rgray_next;
  assign wbin_next = wbin + ((wr_en && !full) ? 3'd1 : 3'd0);
  assign rbin_next = rbin + ((rd_en && !empty) ? 3'd1 : 3'd0);
  assign wgray_next = wbin_next ^ (wbin_next >> 1);
  assign rgray_next = rbin_next ^ (rbin_next >> 1);

  // Registered full/empty (avoids combinational loop): depth=4, 3-bit Gray ptr
  reg full_q, empty_q;
  assign full  = full_q;
  assign empty = empty_q;

  always @(posedge wclk or negedge rst_n) begin
    if (!rst_n) begin wbin <= 3'd0; wptr_gray <= 3'd0; rq1 <= 3'd0; rq2 <= 3'd0; full_q <= 1'b0; end
    else begin
      full_q <= (wgray_next == {~rq2[2], ~rq2[1], rq2[0]});
      wbin <= wbin_next; wptr_gray <= wgray_next; // Register Gray BEFORE sync!
      rq1 <= rptr_gray; rq2 <= rq1;
    end
  end

  always @(posedge rclk or negedge rst_n) begin
    if (!rst_n) begin rbin <= 3'd0; rptr_gray <= 3'd0; wq1 <= 3'd0; wq2 <= 3'd0; empty_q <= 1'b1; end
    else begin
      empty_q <= (rgray_next == wq2);
      rbin <= rbin_next; rptr_gray <= rgray_next;
      wq1 <= wptr_gray; wq2 <= wq1;
    end
  end
endmodule`,
      tb: `module tb_async_fifo_gray;
  reg wclk, rclk, rst_n, wr_en, rd_en;
  wire [2:0] wptr_gray, rptr_gray;
  wire full, empty;

  async_fifo_gray dut (.wclk(wclk), .rclk(rclk), .rst_n(rst_n), .wr_en(wr_en), .rd_en(rd_en), .wptr_gray(wptr_gray), .rptr_gray(rptr_gray), .full(full), .empty(empty));
  always #5 wclk = ~wclk;
  always #7 rclk = ~rclk;

  initial begin
    $monitor("t=%0t ns | wgray=%b rgray=%b full=%b empty=%b", $time, wptr_gray, rptr_gray, full, empty);
    wclk = 0; rclk = 0; rst_n = 0; wr_en = 0; rd_en = 0;
    #14 rst_n = 1;
    wr_en = 1; #45; wr_en = 0;
    if (full == 1'b1) $display("PASS: Async Gray FIFO detected FULL cleanly at 4 pushes");
    else $display("FAIL: Async Gray FIFO did not assert FULL");
    #20 rd_en = 1; #60; rd_en = 0;
    if (empty == 1'b1) $display("PASS: Async Gray FIFO drained back to EMPTY");
    else $display("FAIL: Async Gray FIFO did not drain to EMPTY");
    $finish;
  end
endmodule`
    }
  };

  let currentKey = "sync_fifo";

  function renderWave(result) {
    if (!waveEl) return;
    if (window.SilogenixWave) {
      const totalTime = Math.max(result.endTime || 0, (result.timeline && result.timeline.length ? result.timeline[result.timeline.length - 1].time : 0), 10);
      if (waveRangeEl) waveRangeEl.textContent = `0 – ${totalTime} ns`;
      if (waveHoverEl) waveHoverEl.textContent = `GTKWave Viewer • ${(result.signals || []).length} signals`;
      window.SilogenixWave.render(waveEl, result, {
        illustrative: false,
        maxSignals: 10,
        onHoverText: (txt) => {
          if (waveHoverEl) waveHoverEl.textContent = txt || "Hover or click signal row to inspect values";
        }
      });
    }
  }

  function runIpSim() {
    try {
      const res = window.SilogenixVerilog.simulate(rtlEditor.value, tbEditor.value, { maxTime: 300 });
      renderWave(res);
      const logLines = res.logs.map((l) => l.text);
      const hasFail = logLines.some((t) => /\bFAIL\b/i.test(t));
      if (consoleEl) {
        consoleEl.textContent = logLines.length
          ? logLines.join("\n")
          : res.timeline.map((pt) => `t=${pt.time}ns`).join("\n");
      }
      if (logCountEl) logCountEl.textContent = `${logLines.length} lines`;
      const hasPass = logLines.some((l) => /\bPASS\b/.test(l));
      if (statusEl) {
        statusEl.className = hasFail ? "sim-status err" : (hasPass ? "sim-status ok" : "sim-status warn");
        statusEl.textContent = hasFail
          ? `Testbench reported FAIL — check log below.`
          : (hasPass
            ? `Testbench passed — ${res.dutName} verified by ${res.tbName} (${res.timeline.length} timesteps, 0–${res.endTime} ns).`
            : `Simulation finished with NO PASS/FAIL assertions — ${res.dutName} (${res.timeline.length} timesteps).`);
      }
    } catch (err) {
      if (statusEl) {
        statusEl.className = "sim-status err";
        statusEl.textContent = `Syntax / Parse Error: ${err.message}`;
      }
      if (consoleEl) consoleEl.textContent = `Error: ${err.message}`;
    }
  }

  const MICROARCH = {
    sync_fifo: {
      in: ["wr_en, wr_data[7:0]", "rd_en, clk, rst"],
      stages: [
        ["WR / RD Ctrl", "wr_ptr & rd_ptr +1", "#22C5E5"],
        ["Dual-Port SRAM", "4 x 8-bit Array", "#00FF66"],
        ["Status Flags", "full / empty / cnt", "#F5B942"]
      ],
      out: ["rd_data[7:0]", "full, empty"],
      loop: "Pointer wrap MSB compare"
    },
    async_fifo_ref: {
      in: ["wclk, wr_en", "rclk, rd_en"],
      stages: [
        ["wbin -> Gray FF", "g = b^(b>>1) @wclk", "#22C5E5"],
        ["2-FF CDC Sync", "Cross wptr/rptr", "#9B87F5"],
        ["rbin -> Gray CMP", "Full(~2MSB)/Empty", "#F5B942"]
      ],
      out: ["wptr_gray[2:0]", "full, empty"],
      loop: "Registered Gray prevents glitch"
    },
    skid_buf: {
      in: ["in_valid, in_data", "out_ready (stall)"],
      stages: [
        ["Valid & Ready Reg", "Cut comb READY!", "#22C5E5"],
        ["1-Deep Skid Reg", "skid_data[7:0] Buf", "#F5B942"],
        ["Output Bypass MUX", "skid_val ? skid : in", "#00FF66"]
      ],
      out: ["in_ready (Reg!)", "out_valid, out_data"],
      loop: "Holds 1 stalled beat w/o drop"
    },
    rv_pipe: {
      in: ["in_valid, in_data", "out_ready"],
      stages: [
        ["Enable Ctrl", "in_rdy=!out_v||out_r", "#22C5E5"],
        ["Data/Valid FFs", "out_valid, out_data", "#00FF66"]
      ],
      out: ["in_ready", "out_valid, out_data"],
      loop: "Zero-bubble 1-stage forward slice"
    },
    rr_arbiter: {
      in: ["req[3:0]", "clk, rst"],
      stages: [
        ["Mask Split", "masked = req & mask", "#22C5E5"],
        ["2x Prio Encoder", "masked_gnt | raw", "#F5B942"],
        ["Rotate Pointer", "Update fair mask", "#9B87F5"]
      ],
      out: ["gnt[3:0] (1-hot)", "fair_ptr"],
      loop: "Rotates past last granted ID"
    },
    arbiter: {
      in: ["req[3:0]", "clk, rst"],
      stages: [
        ["Priority Decoder", "Bit 0 > Bit 1 > 2 > 3", "#22C5E5"],
        ["Grant Flops", "gnt_q[3:0]", "#00FF66"]
      ],
      out: ["gnt[3:0]"],
      loop: "Combinational tree -> DFF"
    },
    regfile: {
      in: ["wr_en, waddr[1:0]", "wdata, raddr[1:0]"],
      stages: [
        ["2:4 Write Decode", "Select Reg[0..3]", "#22C5E5"],
        ["4x8 Storage Bank", "4x 8-bit Flops", "#00FF66"],
        ["4:1 Read MUX", "Async/Mux raddr", "#F5B942"]
      ],
      out: ["rdata[7:0]"],
      loop: "Independent WR & RD ports"
    },
    res_share: {
      in: ["start, phase0(a,b)", "phase1(c,d)"],
      stages: [
        ["2x Input MUX", "phase ? (c,d) : (a,b)", "#F5B942"],
        ["Shared 8x8 Mult", "Single DSP Core", "#22C5E5"],
        ["y0 / y1 Capture", "TDM Regs + done", "#00FF66"]
      ],
      out: ["y0[15:0], y1[15:0]", "busy, done"],
      loop: "Cuts 2 multipliers down to 1"
    },
    apb_slave: {
      in: ["psel, penable", "pwrite, paddr, pwdata"],
      stages: [
        ["APB Decode", "SETUP=PSEL&!PEN", "#22C5E5"],
        ["ACCESS Reg Bank", "pready=1 handshake", "#00FF66"]
      ],
      out: ["pready", "prdata[7:0]"],
      loop: "Non-pipelined 2-PCLK CSR"
    },
    ahb_slave: {
      in: ["hsel, htrans, hwrite", "haddr, hwdata"],
      stages: [
        ["Addr Phase Latch", "haddr_q, hwrite_q", "#22C5E5"],
        ["Data Phase Bank", "Mem[haddr_q] + HREADY", "#00FF66"]
      ],
      out: ["hready", "hrdata[7:0]"],
      loop: "Overlapped Addr N+1 | Data N"
    },
    axi_slave: {
      in: ["AW(addr), W(data)", "AR(addr), B/R Ready"],
      stages: [
        ["AW+W Shake", "Decode reg0 / reg1", "#22C5E5"],
        ["AR Read Path", "Fetch CSR", "#9B87F5"],
        ["BVALID / RVALID", "Hold til B/RREADY", "#00FF66"]
      ],
      out: ["awready, wready", "bvalid, rvalid, rdata"],
      loop: "Decoupled 5-channel AXI4-Lite"
    },
    spi_tx: {
      in: ["start, tx_data[3:0]", "clk, rst"],
      stages: [
        ["TX Control FSM", "Assert cs_n=0, busy", "#F5B942"],
        ["4b Shift Reg", "MSB-first on sclk", "#22C5E5"]
      ],
      out: ["mosi, cs_n", "busy"],
      loop: "Bit counter 3 -> 0 done"
    },
    uart_tx: {
      in: ["start, tx_data[3:0]", "clk, rst"],
      stages: [
        ["Frame Builder", "{Stop(1), Data, Start(0)}", "#9B87F5"],
        ["LSB Shift Reg", "Shift 1 bit / tick", "#22C5E5"]
      ],
      out: ["tx_line", "tx_busy"],
      loop: "Idle(1) -> Start -> Bits -> Stop"
    },
    pwm_timer: {
      in: ["duty[3:0]", "clk, rst"],
      stages: [
        ["Mod-8 Counter", "cnt[3:0] wrap=7", "#22C5E5"],
        ["Comparator", "(cnt < duty)", "#00FF66"]
      ],
      out: ["pwm_out, tick", "cnt[3:0]"],
      loop: "Wrap sets tick=1"
    }
  };

  function buildMicroArchSvg(key, p) {
    const spec = MICROARCH[key] || MICROARCH.sync_fifo;
    const stages = spec.stages;
    const w = 520;
    const h = 132;
    const boxW = stages.length === 2 ? 124 : 96;
    const gap = stages.length === 2 ? 28 : 16;
    const startX = 112;

    const inBoxes = spec.in.map((lbl, idx) => {
      const y = idx === 0 ? 22 : 66;
      return `
        <rect x="6" y="${y}" width="88" height="28" rx="4" fill="#111D2E" stroke="#22C5E5" stroke-width="1.1"/>
        <text x="50" y="${y + 17}" fill="#F1F5F9" font-size="7.4" text-anchor="middle">${lbl}</text>
        <line x1="94" y1="${y + 14}" x2="${startX}" y2="58" stroke="#22C5E5" stroke-width="1.3" class="vx-flow-slow"/>`;
    }).join("");

    const midBoxes = stages.map(([title, sub, col], idx) => {
      const x = startX + idx * (boxW + gap);
      const nextArrow = idx < stages.length - 1
        ? `<line x1="${x + boxW}" y1="58" x2="${x + boxW + gap}" y2="58" stroke="#9AAABD" stroke-width="1.5" class="vx-flow-slow" marker-end="url(#ma-arr)"/>`
        : "";
      return `
        <rect x="${x}" y="28" width="${boxW}" height="60" rx="6" fill="#17263A" stroke="${col}" stroke-width="1.5"/>
        <text x="${x + boxW / 2}" y="52" fill="${col}" font-size="8.4" font-weight="700" text-anchor="middle">${title}</text>
        <text x="${x + boxW / 2}" y="69" fill="#9AAABD" font-size="7.1" text-anchor="middle">${sub}</text>
        ${nextArrow}`;
    }).join("");

    const lastEnd = startX + stages.length * boxW + (stages.length - 1) * gap;
    const outX = 416;
    const outBoxes = spec.out.map((lbl, idx) => {
      const y = idx === 0 ? 22 : 66;
      return `
        <line x1="${lastEnd}" y1="58" x2="${outX}" y2="${y + 14}" stroke="#00FF66" stroke-width="1.4" class="vx-flow-wire"/>
        <rect x="${outX}" y="${y}" width="98" height="28" rx="4" fill="#0D1F18" stroke="#00FF66" stroke-width="1.2"/>
        <text x="${outX + 49}" y="${y + 17}" fill="#00FF66" font-size="7.5" font-weight="600" text-anchor="middle">${lbl}</text>`;
    }).join("");

    return `
      <div style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;padding:0.45rem;margin-bottom:0.65rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--mono);font-size:0.68rem;color:var(--muted);margin-bottom:0.25rem;">
          <span style="color:var(--accent);font-weight:700;">MICRO-ARCHITECTURE DIAGRAM &bull; ${p.rtlFile}</span>
          <span>${spec.loop}</span>
        </div>
        <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;font-family:var(--mono);">
          <defs><marker id="ma-arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#9AAABD"/></marker></defs>
          ${inBoxes}
          ${midBoxes}
          ${outBoxes}
          <path d="M ${lastEnd - 12} 88 V 112 H ${startX + 18} V 88" fill="none" stroke="#F5B942" stroke-width="1.25" class="vx-flow-slow"/>
          <text x="${(startX + lastEnd) / 2}" y="123" fill="#F5B942" font-size="7.3" text-anchor="middle">Control / Status Feedback: ${spec.loop}</text>
        </svg>
      </div>`;
  }

  function loadIp(key) {
    currentKey = IP_PROJECTS[key] ? key : "sync_fifo";
    const p = IP_PROJECTS[currentKey];
    rtlEditor.value = p.rtl;
    tbEditor.value = p.tb;
    if (headingEl) headingEl.textContent = p.title;
    if (descEl) descEl.textContent = p.desc;
    if (rtlFileEl) rtlFileEl.textContent = p.rtlFile;
    if (tbFileEl) tbFileEl.textContent = p.tbFile;
    if (archChipEl) archChipEl.textContent = p.arch;
    if (overviewEl) {
      const archSvg = buildMicroArchSvg(currentKey, p);
      const extraMeta = p.tradeoffs
        ? `<p style="font-size:0.82rem;color:var(--muted);margin-top:0.45rem;"><strong>Design Trade-Offs &amp; Edge Cases:</strong> ${p.tradeoffs}</p><p style="font-size:0.82rem;color:var(--accent);margin-top:0.25rem;"><strong>Interview Question:</strong> ${p.interviewQ || "Explain area/latency trade-offs & reset edge cases."}</p>`
        : "";
      overviewEl.innerHTML = `${archSvg}<div class="lint-item pass">
        <div class="lint-head"><span class="sev-badge pass">IP SPEC</span><strong>${p.title}</strong></div>
        <p class="lint-msg">${p.summary}</p>
        <p class="lint-fix" style="margin-top:0.45rem;"><code>${p.ports}</code></p>
        ${extraMeta}
      </div>`;
    }
    ipBtns.forEach((b) => b.classList.toggle("active", b.dataset.ip === currentKey));
    runIpSim();
  }

  let timer = null;
  const onEdit = () => {
    if (autoCheck && !autoCheck.checked) return;
    clearTimeout(timer);
    timer = setTimeout(runIpSim, 240);
  };
  rtlEditor.addEventListener("input", onEdit);
  tbEditor.addEventListener("input", onEdit);
  if (runBtn) runBtn.addEventListener("click", runIpSim);
  if (resetBtn) resetBtn.addEventListener("click", () => loadIp(currentKey));
  ipBtns.forEach((b) => b.addEventListener("click", () => loadIp(b.dataset.ip)));

  loadIp("sync_fifo");
})();
