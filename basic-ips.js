/**
 * Veltrix Basic IPs — Testable digital IP RTL projects & browser testbench runner.
 */
(function () {
  "use strict";

  const rtlEditor = document.getElementById("ip-rtl-editor");
  const tbEditor = document.getElementById("ip-tb-editor");
  if (!rtlEditor || !tbEditor || !window.VeltrixVerilog) return;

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
    }
  };

  let currentKey = "sync_fifo";

  function renderWave(result) {
    if (!waveEl) return;
    const { signals, timeline, endTime } = result;
    if (!signals.length || !timeline.length) return;
    const totalTime = Math.max(endTime, timeline[timeline.length - 1].time, 10);
    if (waveRangeEl) waveRangeEl.textContent = `0 – ${totalTime} ns`;

    const shown = signals.slice(0, 8);
    const labelW = 92;
    const chartW = 540;
    const rowH = 34;
    const topPad = 24;
    const svgW = labelW + chartW + 18;
    const svgH = topPad + shown.length * rowH + 12;
    const xAt = (t) => labelW + (t / totalTime) * chartW;

    let svg = `<svg viewBox="0 0 ${svgW} ${svgH}" width="100%" height="${svgH}" style="min-width:560px;display:block;font-family:ui-monospace,Menlo,monospace;">`;
    for (let i = 0; i <= 8; i++) {
      const t = Math.round((i / 8) * totalTime);
      const x = xAt(t);
      svg += `<line x1="${x}" y1="${topPad - 4}" x2="${x}" y2="${svgH - 8}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 3" />`;
      svg += `<text x="${x}" y="14" fill="#94a3b8" font-size="10" text-anchor="middle">${t}ns</text>`;
    }

    shown.forEach((sig, rowIdx) => {
      const yTop = topPad + rowIdx * rowH;
      const yHigh = yTop + 6;
      const yLow = yTop + rowH - 8;
      const yMid = (yHigh + yLow) / 2;
      svg += `<text x="8" y="${yMid + 4}" fill="#e2e8f0" font-size="10.5" font-weight="600">${sig.name}${sig.width > 1 ? `[${sig.width - 1}:0]` : ""}</text>`;

      if (sig.width === 1) {
        let d = "";
        for (let i = 0; i < timeline.length; i++) {
          const curT = timeline[i].time;
          const nextT = i + 1 < timeline.length ? timeline[i + 1].time : totalTime;
          const y = timeline[i].values[sig.name] ? yHigh : yLow;
          const x1 = xAt(curT);
          const x2 = xAt(nextT);
          if (i === 0) d += `M ${x1} ${y}`;
          else {
            const prevY = timeline[i - 1].values[sig.name] ? yHigh : yLow;
            if (prevY !== y) d += ` L ${x1} ${y}`;
          }
          d += ` L ${x2} ${y}`;
        }
        const isOut = ["full", "empty", "mosi", "cs_n", "busy", "tx_line", "tx_busy", "pready", "hready", "bvalid", "rvalid", "pwm_out", "tick"].includes(sig.name);
        svg += `<path d="${d}" fill="none" stroke="${isOut ? "#4ade80" : "#38bdf8"}" stroke-width="1.9" />`;
      } else {
        for (let i = 0; i < timeline.length; i++) {
          const curT = timeline[i].time;
          let endIdx = i;
          while (endIdx + 1 < timeline.length && timeline[endIdx + 1].values[sig.name] === timeline[i].values[sig.name]) {
            endIdx++;
          }
          const nextT = endIdx + 1 < timeline.length ? timeline[endIdx + 1].time : totalTime;
          const x1 = xAt(curT);
          const w = Math.max(2, xAt(nextT) - x1);
          const hex = "0x" + ((timeline[i].values[sig.name] ?? 0) >>> 0).toString(16).toUpperCase();
          svg += `<rect x="${x1}" y="${yHigh}" width="${w}" height="${yLow - yHigh}" rx="3" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="1.2" />`;
          if (w > 24) svg += `<text x="${x1 + w / 2}" y="${yMid + 4}" fill="#e2e8f0" font-size="9.5" text-anchor="middle">${hex}</text>`;
          i = endIdx;
        }
      }
    });
    svg += `</svg>`;
    waveEl.innerHTML = svg;
    if (waveHoverEl) waveHoverEl.textContent = `Showing top ${shown.length} signals`;
  }

  function runIpSim() {
    try {
      const res = window.VeltrixVerilog.simulate(rtlEditor.value, tbEditor.value, { maxTime: 300 });
      renderWave(res);
      const logLines = res.logs.map((l) => l.text);
      const hasFail = logLines.some((t) => /\bFAIL\b/i.test(t));
      if (consoleEl) {
        consoleEl.textContent = logLines.length
          ? logLines.join("\n")
          : res.timeline.map((pt) => `t=${pt.time}ns`).join("\n");
      }
      if (logCountEl) logCountEl.textContent = `${logLines.length} lines`;
      if (statusEl) {
        statusEl.className = hasFail ? "sim-status err" : "sim-status ok";
        statusEl.textContent = hasFail
          ? `Testbench reported FAIL — check log below.`
          : `Testbench passed — ${res.dutName} verified by ${res.tbName} (${res.timeline.length} timesteps, 0–${res.endTime} ns).`;
      }
    } catch (err) {
      if (statusEl) {
        statusEl.className = "sim-status err";
        statusEl.textContent = `Syntax / Parse Error: ${err.message}`;
      }
      if (consoleEl) consoleEl.textContent = `Error: ${err.message}`;
    }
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
      overviewEl.innerHTML = `<div class="lint-item pass">
        <div class="lint-head"><span class="sev-badge pass">IP SPEC</span><strong>${p.title}</strong></div>
        <p class="lint-msg">${p.summary}</p>
        <p class="lint-fix" style="margin-top:0.45rem;"><code>${p.ports}</code></p>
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
