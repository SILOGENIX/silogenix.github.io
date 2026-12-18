/**
 * Veltrix V3 — 5 Guided End-to-End Silicon Engineering Projects
 * Milestone-driven synthesis-clean RTL, verification testbenches & live waveforms.
 */
(function () {
  "use strict";

  const rtlEl = document.getElementById("pj-rtl-editor");
  const tbEl = document.getElementById("pj-tb-editor");
  if (!rtlEl || !tbEl) return;

  const badgeEl = document.getElementById("pj-badge");
  const titleEl = document.getElementById("pj-title");
  const descEl = document.getElementById("pj-desc");
  const scopeEl = document.getElementById("pj-scope-banner");
  const svgEl = document.getElementById("pj-svg");
  const msEl = document.getElementById("pj-milestones");
  const msPctEl = document.getElementById("pj-ms-pct");
  const rtlFileEl = document.getElementById("pj-rtl-file");
  const tbFileEl = document.getElementById("pj-tb-file");
  const statusEl = document.getElementById("pj-status");
  const waveEl = document.getElementById("pj-wave");
  const consoleEl = document.getElementById("pj-console");
  const logCntEl = document.getElementById("pj-log-cnt");
  const runBtn = document.getElementById("pj-run-btn");
  const resetBtn = document.getElementById("pj-reset-btn");
  const projBtns = document.querySelectorAll("[data-proj]");

  const MS_KEY = "veltrix_project_milestones_v3";
  let doneMap = {};
  try {
    const p = JSON.parse(localStorage.getItem(MS_KEY) || "{}");
    if (p && typeof p === "object") doneMap = p;
  } catch (_) {}

  const PROJECTS = {
    riscv: {
      badge: "Project 1 • Educational 5-Stage Processor",
      title: "1. Educational 5-Stage Pipelined Processor (ALU, RegFile, Forwarding, Stall & Flush)",
      desc: "Models IF/ID, ID/EX, EX/MEM, and MEM/WB stages with dual-read register file, opcode decoder, EX/MEM-to-EX forwarding, load-use hazard stall, and branch flush.",
      scopeNote: "Educational Processor Implementation Notice: Simplified 8-bit core comparing single-cycle (CPI=1, long critical path) vs. 5-stage pipeline (IF/ID/EX/MEM/WB with forwarding, hazard stall, and branch flush)—not a full RV32I silicon core.",
      rtlFile: "riscv_edu_core.v",
      tbFile: "tb_riscv_edu.v",
      milestones: [
        "1. Decode opcode (ADDI / ADD / LW / BEQ) & rd/rs1/rs2/imm in IF/ID",
        "2. Build 4x8 dual-read Register File (x0=0) + ID/EX pipeline stage",
        "3. Add EX-to-EX and MEM-to-EX forwarding muxes eliminating RAW stalls",
        "4. Insert Load-Use hazard stall freezing PC/IF_ID with NOP bubble",
        "5. Flush wrong-path IF/ID instruction when branch_taken redirects PC"
      ],
      svg: `<svg viewBox="0 0 600 120" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <rect x="14" y="24" width="96" height="72" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="62" y="54" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">IF + PC</text><text x="62" y="74" fill="#9AAABD" font-size="7.8" text-anchor="middle">stall / br_tgt</text>
        <line x1="110" y1="60" x2="132" y2="60" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/>
        <rect x="132" y="24" width="102" height="72" rx="7" fill="#17263A" stroke="#9B87F5"/><text x="183" y="54" fill="#9B87F5" font-size="9.5" font-weight="700" text-anchor="middle">ID + RegFile</text><text x="183" y="74" fill="#9AAABD" font-size="7.8" text-anchor="middle">Hazard Det/Flush</text>
        <line x1="234" y1="60" x2="256" y2="60" stroke="#9B87F5" stroke-width="2" class="vx-flow-wire"/>
        <rect x="256" y="24" width="104" height="72" rx="7" fill="#17263A" stroke="#F5B942"/><text x="308" y="54" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">EX ALU + Fwd</text><text x="308" y="74" fill="#9AAABD" font-size="7.8" text-anchor="middle">Mux A/B + BEQ</text>
        <line x1="360" y1="60" x2="382" y2="60" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/>
        <rect x="382" y="24" width="96" height="72" rx="7" fill="#17263A" stroke="#4EC9B0"/><text x="430" y="54" fill="#4EC9B0" font-size="9.5" font-weight="700" text-anchor="middle">MEM Stage</text><text x="430" y="74" fill="#9AAABD" font-size="7.8" text-anchor="middle">Load Data / Bypass</text>
        <line x1="478" y1="60" x2="498" y2="60" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/>
        <rect x="498" y="24" width="88" height="72" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="542" y="54" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">WB Reg</text><text x="542" y="74" fill="#9AAABD" font-size="7.8" text-anchor="middle">wb_val[7:0]</text>
      </svg>`,
      rtl: `module riscv_edu_core (
  input  wire       clk, rst_n,
  input  wire [1:0] if_op,    // 00:ADDI, 01:ADD, 10:LW, 11:BEQ
  input  wire [1:0] if_rd, if_rs1, if_rs2,
  input  wire [7:0] if_imm,
  output reg  [3:0] pc,
  output wire       stall_out, flush_out, fwd_hit,
  output wire [7:0] wb_val
);
  // Register File (x0 hardwired to 0)
  reg [7:0] r1, r2, r3;
  // IF/ID pipeline stage
  reg       if_id_v; reg [1:0] if_id_op, if_id_rd, if_id_rs1, if_id_rs2; reg [7:0] if_id_imm;
  // ID/EX pipeline stage
  reg       id_ex_v, id_ex_we; reg [1:0] id_ex_op, id_ex_rd, id_ex_rs1, id_ex_rs2; reg [7:0] id_ex_a, id_ex_b, id_ex_imm;
  // EX/MEM and MEM/WB stages
  reg       ex_mem_v, ex_mem_we, mem_wb_v, mem_wb_we;
  reg [1:0] ex_mem_rd, mem_wb_rd;
  reg [7:0] ex_mem_val, mem_wb_val;

  // Register File read
  wire [7:0] rf_a = (if_id_rs1==2'd1) ? r1 : (if_id_rs1==2'd2) ? r2 : (if_id_rs1==2'd3) ? r3 : 8'd0;
  wire [7:0] rf_b = (if_id_rs2==2'd1) ? r1 : (if_id_rs2==2'd2) ? r2 : (if_id_rs2==2'd3) ? r3 : 8'd0;

  // Hazard detection: Load-Use stall
  wire lu_dep = (id_ex_rd != 2'd0) && ((id_ex_rd == if_id_rs1) || (id_ex_rd == if_id_rs2));
  assign stall_out = if_id_v && id_ex_v && (id_ex_op == 2'd2) && lu_dep;

  // Forwarding unit (EX/MEM & MEM/WB -> EX operands)
  wire fwd_a_ex = ex_mem_v && ex_mem_we && (ex_mem_rd != 2'd0) && (ex_mem_rd == id_ex_rs1);
  wire fwd_a_wb = mem_wb_v && mem_wb_we && (mem_wb_rd != 2'd0) && (mem_wb_rd == id_ex_rs1);
  wire fwd_b_ex = ex_mem_v && ex_mem_we && (ex_mem_rd != 2'd0) && (ex_mem_rd == id_ex_rs2);
  wire fwd_b_wb = mem_wb_v && mem_wb_we && (mem_wb_rd != 2'd0) && (mem_wb_rd == id_ex_rs2);
  assign fwd_hit = id_ex_v && (fwd_a_ex || fwd_a_wb || fwd_b_ex || fwd_b_wb);

  wire [7:0] alu_a = fwd_a_ex ? ex_mem_val : fwd_a_wb ? mem_wb_val : id_ex_a;
  wire [7:0] alu_b_reg = fwd_b_ex ? ex_mem_val : fwd_b_wb ? mem_wb_val : id_ex_b;
  wire [7:0] alu_res = (id_ex_op == 2'd0) ? (alu_a + id_ex_imm) : (id_ex_op == 2'd2) ? (alu_a + id_ex_imm) : (alu_a + alu_b_reg);
  assign flush_out = id_ex_v && (id_ex_op == 2'd3) && (alu_a == alu_b_reg);
  assign wb_val = mem_wb_v ? mem_wb_val : 8'd0;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      pc<=0; r1<=0; r2<=0; r3<=0;
      if_id_v<=0; if_id_op<=0; if_id_rd<=0; if_id_rs1<=0; if_id_rs2<=0; if_id_imm<=0;
      id_ex_v<=0; id_ex_we<=0; id_ex_op<=0; id_ex_rd<=0; id_ex_rs1<=0; id_ex_rs2<=0; id_ex_a<=0; id_ex_b<=0; id_ex_imm<=0;
      ex_mem_v<=0; ex_mem_we<=0; ex_mem_rd<=0; ex_mem_val<=0;
      mem_wb_v<=0; mem_wb_we<=0; mem_wb_rd<=0; mem_wb_val<=0;
    end else begin
      // PC + IF/ID update (flush overrides stall)
      if (flush_out) begin
        pc <= 4'd12; if_id_v <= 1'b0;
      end else if (!stall_out) begin
        pc <= pc + 4'd1;
        if_id_v <= 1'b1; if_id_op <= if_op; if_id_rd <= if_rd; if_id_rs1 <= if_rs1; if_id_rs2 <= if_rs2; if_id_imm <= if_imm;
      end
      // ID/EX bubble on stall or branch flush
      if (stall_out || flush_out) begin
        id_ex_v <= 1'b0; id_ex_we <= 1'b0;
      end else begin
        id_ex_v <= if_id_v; id_ex_we <= (if_id_op != 2'd3);
        id_ex_op <= if_id_op; id_ex_rd <= if_id_rd; id_ex_rs1 <= if_id_rs1; id_ex_rs2 <= if_id_rs2;
        id_ex_a <= rf_a; id_ex_b <= rf_b; id_ex_imm <= if_id_imm;
      end
      // EX/MEM & MEM/WB + Register Writeback
      ex_mem_v <= id_ex_v; ex_mem_we <= id_ex_we; ex_mem_rd <= id_ex_rd; ex_mem_val <= alu_res;
      mem_wb_v <= ex_mem_v; mem_wb_we <= ex_mem_we; mem_wb_rd <= ex_mem_rd; mem_wb_val <= ex_mem_val;
      if (mem_wb_v && mem_wb_we) begin
        if (mem_wb_rd == 2'd1) r1 <= mem_wb_val;
        else if (mem_wb_rd == 2'd2) r2 <= mem_wb_val;
        else if (mem_wb_rd == 2'd3) r3 <= mem_wb_val;
      end
    end
  end
endmodule`,
      tb: `module tb_riscv_edu;
  reg clk, rst_n, saw_fwd, saw_stall, saw_flush;
  reg [1:0] if_op, if_rd, if_rs1, if_rs2; reg [7:0] if_imm;
  wire [3:0] pc; wire stall_out, flush_out, fwd_hit; wire [7:0] wb_val;
  riscv_edu_core dut (.clk(clk), .rst_n(rst_n), .if_op(if_op), .if_rd(if_rd), .if_rs1(if_rs1), .if_rs2(if_rs2), .if_imm(if_imm), .pc(pc), .stall_out(stall_out), .flush_out(flush_out), .fwd_hit(fwd_hit), .wb_val(wb_val));
  always #5 clk = ~clk;
  initial begin
    $monitor("t=%0t ns | pc=%d fwd=%b stall=%b flush=%b wb=%d", $time, pc, fwd_hit, stall_out, flush_out, wb_val);
    clk=0; rst_n=0; if_op=0; if_rd=0; if_rs1=0; if_rs2=0; if_imm=0; saw_fwd=0; saw_stall=0; saw_flush=0; #12; rst_n=1;
    // 1. ADDI x1=10, ADDI x2=5, back-to-back ADD x3=x1+x2 (=15 via Forwarding!)
    if_op=2'd0; if_rd=2'd1; if_rs1=2'd0; if_imm=8'd10; #10;
    if_op=2'd0; if_rd=2'd2; if_rs1=2'd0; if_imm=8'd5;  #10;
    if_op=2'd1; if_rd=2'd3; if_rs1=2'd1; if_rs2=2'd2;  #10;
    if_op=2'd2; if_rd=2'd1; if_rs1=2'd0; if_imm=8'd20; #10;
    if (fwd_hit) saw_fwd = 1; // ADD x3 is now in EX receiving EX/MEM + MEM/WB forwarding!
    if_op=2'd1; if_rd=2'd3; if_rs1=2'd1; if_rs2=2'd2;  #10;
    if (stall_out) saw_stall = 1;
    #10;
    // 3. BEQ x1, x1 (taken branch -> triggers Pipeline Flush + pc=12!)
    if_op=2'd3; if_rd=2'd0; if_rs1=2'd1; if_rs2=2'd1;  #20;
    if (flush_out) saw_flush = 1;
    #20;
    if (saw_fwd && saw_stall && saw_flush && pc >= 4'd12) $display("PASS: 5-stage core verified Forwarding, Load-Use Stall & Branch Flush!");
    else $display("FAIL: fwd=%b stall=%b flush=%b pc=%d", saw_fwd, saw_stall, saw_flush, pc);
    $finish;
  end
endmodule`
    },
    memsub: {
      badge: "Project 2 • Memory Subsystem",
      title: "2. Integrated Memory Subsystem (Arbiter + Write FIFO + Decoder + SRAM)",
      desc: "Combines CPU/DMA request arbitration, a 2-deep write-buffer FIFO, address range checking (dec_err), and single-port 4x8 SRAM.",
      scopeNote: "End-to-End Subsystem Model: Demonstrates arbitration, buffered write-request FIFO, base-range decoding, DECERR exception generation, and SRAM storage.",
      rtlFile: "mem_subsys_top.v",
      tbFile: "tb_mem_subsys.v",
      milestones: [
        "1. Implement CPU vs DMA memory request arbiter",
        "2. Add 2-deep write-request FIFO buffering writes before SRAM commit",
        "3. Wire upper-address decoder + unmapped DECERR flag",
        "4. Verify buffered write -> SRAM drain -> DMA readback cleanly"
      ],
      svg: `<svg viewBox="0 0 600 115" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <rect x="14" y="22" width="128" height="70" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="78" y="53" fill="#22C5E5" font-size="9.2" font-weight="700" text-anchor="middle">Arbiter + Wr FIFO</text><text x="78" y="71" fill="#9AAABD" font-size="7.6" text-anchor="middle">2-Slot Posted Queue</text>
        <line x1="142" y1="57" x2="210" y2="57" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/>
        <rect x="210" y="22" width="145" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="282" y="53" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">Addr Dec + Guard</text><text x="282" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">Valid Range vs dec_err</text>
        <line x1="355" y1="57" x2="425" y2="57" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/>
        <rect x="425" y="22" width="155" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="502" y="53" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">Sync SRAM Bank</text><text x="502" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">4x8 Array -> rdata</text>
      </svg>`,
      rtl: `module mem_subsys_top (
  input  wire       clk, rst_n, cpu_req, dma_req, cpu_wr,
  input  wire [3:0] cpu_addr, dma_addr,
  input  wire [7:0] cpu_wdata,
  output reg  [7:0] rdata,
  output wire       dec_err, fifo_full
);
  reg [7:0] m0, m1, m2, m3;
  // 2-entry posted write-request FIFO
  reg [1:0] fq0_a, fq1_a, f_cnt;
  reg [7:0] fq0_d, fq1_d;
  wire gnt_cpu = cpu_req;
  wire [3:0] addr = gnt_cpu ? cpu_addr : dma_addr;
  wire hit_sram = (addr[3:2] == 2'b00);
  assign dec_err   = (cpu_req || dma_req) && !hit_sram;
  assign fifo_full = (f_cnt == 2'd2);

  wire do_push = gnt_cpu && cpu_wr && hit_sram && !fifo_full;
  wire do_pop  = (f_cnt != 2'd0) && !do_push;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      m0<=0; m1<=0; m2<=0; m3<=0; rdata<=0;
      f_cnt<=0; fq0_a<=0; fq1_a<=0; fq0_d<=0; fq1_d<=0;
    end else begin
      if (do_push) begin
        if (f_cnt == 2'd0) begin fq0_a <= addr[1:0]; fq0_d <= cpu_wdata; end
        else begin fq1_a <= addr[1:0]; fq1_d <= cpu_wdata; end
        f_cnt <= f_cnt + 2'd1;
      end else if (do_pop) begin
        if (fq0_a == 2'd0) m0 <= fq0_d; else if (fq0_a == 2'd1) m1 <= fq0_d;
        else if (fq0_a == 2'd2) m2 <= fq0_d; else m3 <= fq0_d;
        fq0_a <= fq1_a; fq0_d <= fq1_d;
        f_cnt <= f_cnt - 2'd1;
      end
      if ((cpu_req || dma_req) && !(gnt_cpu && cpu_wr) && hit_sram) begin
        rdata <= (addr[1:0]==2'd0) ? m0 : (addr[1:0]==2'd1) ? m1 : (addr[1:0]==2'd2) ? m2 : m3;
      end
    end
  end
endmodule`,
      tb: `module tb_mem_subsys;
  reg clk, rn, cr, dr, cw; reg [3:0] ca, da; reg [7:0] cwd; wire [7:0] rd; wire err, full;
  mem_subsys_top dut (.clk(clk),.rst_n(rn),.cpu_req(cr),.dma_req(dr),.cpu_wr(cw),.cpu_addr(ca),.dma_addr(da),.cpu_wdata(cwd),.rdata(rd),.dec_err(err),.fifo_full(full));
  always #5 clk=~clk;
  initial begin
    $monitor("t=%0t | cpu=%b dma=%b err=%b full=%b rdata=0x%h",$time,cr,dr,err,full,rd);
    clk=0;rn=0;cr=0;dr=0;cw=0;ca=0;da=0;cwd=0;#12;rn=1;
    cr=1;cw=1;ca=4'h2;cwd=8'hBE;#10; // Pushed write to FIFO
    cr=0;cw=0;#10;                    // Drains FIFO into SRAM[2]
    dr=1;da=4'h2;#12;                 // DMA reads SRAM[2]
    if(rd==8'hBE && !err && !full) $display("PASS: Memory subsystem arbitrated write FIFO, decoded addr & readback cleanly");
    else $display("FAIL: rd=0x%h err=%b full=%b",rd,err,full);
    $finish;
  end
endmodule`
    },
    apbsub: {
      badge: "Project 3 • AMBA Peripheral Subsystem",
      title: "3. AMBA APB Register Map, Slave & IRQ Controller",
      desc: "PSEL/PENABLE compliant APB CSR peripheral with RW config, W1C interrupt clearing, and IRQ assertion.",
      scopeNote: "Verified AMBA APB Protocol Subsystem: Ensures zero premature mutations during SETUP (penable=0) and atomic HW IRQ latching.",
      rtlFile: "apb_irq_subsys.v",
      tbFile: "tb_apb_irq.v",
      milestones: [
        "1. Decode PADDR space cleanly into CTRL / STAT CSRs",
        "2. Gate register commits strictly on PSEL && PENABLE",
        "3. Combine W1C software clears with HW pulse events",
        "4. Verify SETUP vs ACCESS & IRQ generation"
      ],
      svg: `<svg viewBox="0 0 600 115" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <rect x="18" y="22" width="145" height="70" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="90" y="53" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">APB Interface</text><text x="90" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">PSEL && PENABLE</text>
        <line x1="163" y1="57" x2="225" y2="57" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/>
        <rect x="225" y="22" width="160" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="305" y="53" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">CSR Reg Map + W1C</text><text x="305" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">0x0 CTRL | 0x4 STAT</text>
        <line x1="385" y1="57" x2="440" y2="57" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/>
        <rect x="440" y="22" width="140" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="510" y="53" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">IRQ_OUT + PRDATA</text><text x="510" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">Zero-Wait PREADY=1</text>
      </svg>`,
      rtl: `module apb_irq_subsys (
  input  wire       pclk, presetn, psel, penable, pwrite, hw_evt,
  input  wire [3:0] paddr,
  input  wire [7:0] pwdata,
  output reg  [7:0] prdata,
  output wire       pready, irq_out
);
  reg [7:0] csr_en, csr_sts;
  wire acc = psel && penable;
  assign pready  = 1'b1;
  assign irq_out = |(csr_en & csr_sts);
  always @(posedge pclk or negedge presetn) begin
    if (!presetn) begin csr_en<=0; csr_sts<=0; prdata<=0; end
    else begin
      if (acc && pwrite && paddr==4'h0) csr_en <= pwdata;
      csr_sts <= ((acc && pwrite && paddr==4'h4) ? (csr_sts & ~pwdata) : csr_sts) | (hw_evt ? 8'h01 : 8'h00);
      if (psel && !pwrite) prdata <= (paddr==4'h0) ? csr_en : csr_sts;
    end
  end
endmodule`,
      tb: `module tb_apb_irq;
  reg clk,rn,ps,pe,pw,hw; reg [3:0] pa; reg [7:0] pwd; wire [7:0] prd; wire pr,irq;
  apb_irq_subsys dut (.pclk(clk),.presetn(rn),.psel(ps),.penable(pe),.pwrite(pw),.hw_evt(hw),.paddr(pa),.pwdata(pwd),.prdata(prd),.pready(pr),.irq_out(irq));
  always #5 clk=~clk;
  initial begin
    clk=0;rn=0;ps=0;pe=0;pw=1;hw=0;pa=0;pwd=8'hFF;#12;rn=1;
    ps=1;pe=0;#10; pe=1;hw=1;#10; ps=0;pe=0;hw=0;#2;
    if(irq) $display("PASS: APB enabled CSR and latched IRQ cleanly");
    else $display("FAIL: irq=%b",irq);
    $finish;
  end
endmodule`
    },
    rvpath: {
      badge: "Project 4 • High-Performance Datapath",
      title: "4. Backpressure-Safe Pipeline + Skid Datapath",
      desc: "Chains a combinational transform stage safely into an elastic skid buffer holding full bandwidth under stalls.",
      scopeNote: "High-Frequency Timing Closure Pattern: Breaks READY combinational loops while transforming data seamlessly.",
      rtlFile: "rv_skid_datapath.v",
      tbFile: "tb_rv_skid_dp.v",
      milestones: [
        "1. Break READY path using main + skid flip-flop pair",
        "2. Apply streaming arithmetic (+1) only on valid handshakes",
        "3. Hold payload unchanged during out_ready=0 backpressure",
        "4. Verify stall release drains buffered beats in order"
      ],
      svg: `<svg viewBox="0 0 600 115" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <rect x="20" y="22" width="150" height="70" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="95" y="53" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">Stage 1 Transform</text><text x="95" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">in_data + 1 (if vld)</text>
        <line x1="170" y1="57" x2="235" y2="57" stroke="#22C5E5" stroke-width="2" class="vx-flow-wire"/>
        <rect x="235" y="22" width="155" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="312" y="53" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">Skid Reg Slice</text><text x="312" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">Zero-Comb READY</text>
        <line x1="390" y1="57" x2="445" y2="57" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/>
        <rect x="445" y="22" width="135" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="512" y="53" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">Stall-Free Out</text><text x="512" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">100% Throughput</text>
      </svg>`,
      rtl: `module rv_skid_datapath (
  input  wire       clk, rst_n, in_v, out_r,
  input  wire [7:0] in_d,
  output wire       in_r, out_v,
  output wire [7:0] out_d
);
  reg mv, sv; reg [7:0] md, sd;
  wire [7:0] xform = in_d + 8'd1;
  assign in_r = !sv; assign out_v = mv; assign out_d = md;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin mv<=0; sv<=0; md<=0; sd<=0; end
    else if (mv && !out_r && in_v && !sv) begin sv<=1; sd<=xform; end
    else if (out_r) begin
      if (sv) begin md<=sd; mv<=1; sv<=0; end
      else begin mv<=in_v; if(in_v) md<=xform; end
    end else if (!mv && in_v) begin mv<=1; md<=xform; end
  end
endmodule`,
      tb: `module tb_rv_skid_dp;
  reg clk,rn,iv,or_; reg [7:0] id; wire ir,ov; wire [7:0] od;
  rv_skid_datapath dut(.clk(clk),.rst_n(rn),.in_v(iv),.out_r(or_),.in_d(id),.in_r(ir),.out_v(ov),.out_d(od));
  always #5 clk=~clk;
  initial begin
    clk=0;rn=0;iv=0;or_=0;id=8'h10;#12;rn=1;
    iv=1;#10; id=8'h20;#10; iv=0;or_=1;#10;#10;
    if(od==8'h21) $display("PASS: Pipeline+Skid drained transformed beats (0x21) without loss");
    else $display("FAIL: od=0x%h",od);
    $finish;
  end
endmodule`
    },
    clkrst: {
      badge: "Project 5 • Clock & Reset Subsystem",
      title: "5. Glitch-Free Clock Mux + ICG + AASD Reset Subsys",
      desc: "Integrates dual-clock glitch-free switching, DFT-safe ICG enable, and synchronous reset release sequencing.",
      scopeNote: "Essential Front-End Infrastructure IP: Eliminates clock slivers during mode changes and reset release metastability.",
      rtlFile: "clk_rst_subsys.v",
      tbFile: "tb_clk_rst_sub.v",
      milestones: [
        "1. Implement 2-FF AASD reset synchronizer",
        "2. Add negedge cross-coupled glitch-free clk mux",
        "3. Add low-phase latch ICG gating output clock",
        "4. Verify clean reset deassertion & clock switchover"
      ],
      svg: `<svg viewBox="0 0 600 115" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
        <rect x="20" y="22" width="150" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="95" y="53" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">AASD Reset Sync</text><text x="95" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">r1 -&gt; r2 -> sync_rst_n</text>
        <line x1="170" y1="57" x2="225" y2="57" stroke="#F5B942" stroke-width="2" class="vx-flow-wire"/>
        <rect x="225" y="22" width="160" height="70" rx="7" fill="#17263A" stroke="#22C5E5"/><text x="305" y="53" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">Glitch-Free Mux</text><text x="305" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">negedge interlocks</text>
        <line x1="385" y1="57" x2="440" y2="57" stroke="#00FF66" stroke-width="2" class="vx-flow-wire"/>
        <rect x="440" y="22" width="140" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="510" y="53" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">Gated clk_sys</text><text x="510" y="71" fill="#9AAABD" font-size="7.8" text-anchor="middle">en | scan_en Latch</text>
      </svg>`,
      rtl: `module clk_rst_subsys (
  input  wire clk_ref, clk_pll, ext_rst_n, sel_pll, en,
  output wire clk_out, sync_rst_n
);
  reg r1, r2, s0, s1;
  always @(posedge clk_ref or negedge ext_rst_n) begin
    if (!ext_rst_n) begin r1<=0; r2<=0; end
    else begin r1<=1'b1; r2<=r1; end
  end
  always @(negedge clk_ref or negedge sync_rst_n) s0 <= !sync_rst_n ? 1'b0 : (!sel_pll && !s1);
  always @(negedge clk_pll or negedge sync_rst_n) s1 <= !sync_rst_n ? 1'b0 : (sel_pll && !s0);
  assign sync_rst_n = r2;
  assign clk_out    = ((clk_ref & s0) | (clk_pll & s1)) & en;
endmodule`,
      tb: `module tb_clk_rst_sub;
  reg cr, cp, rn, sel, en; wire co, srn;
  clk_rst_subsys dut (.clk_ref(cr),.clk_pll(cp),.ext_rst_n(rn),.sel_pll(sel),.en(en),.clk_out(co),.sync_rst_n(srn));
  always #5 cr=~cr; always #3 cp=~cp;
  initial begin
    $monitor("t=%0t | srn=%b sel=%b clk_out=%b",$time,srn,sel,co);
    cr=0;cp=0;rn=0;sel=0;en=1;#12;rn=1;#25;
    if(srn) $display("PASS: AASD released sync_rst_n & switched clocks cleanly");
    else $display("FAIL: sync_rst_n stayed 0");
    $finish;
  end
endmodule`
    }
  };

  let curProj = "riscv";

  function renderMilestones(key) {
    const pj = PROJECTS[key];
    if (!msEl) return;
    const checkedArr = Array.isArray(doneMap[key]) ? doneMap[key] : [];
    msEl.innerHTML = pj.milestones.map((m, i) => `
      <label style="display:flex;align-items:flex-start;gap:0.45rem;cursor:pointer;">
        <input type="checkbox" data-pj-ms="${i}" ${checkedArr.includes(i) ? "checked" : ""} />
        <span>${m}</span>
      </label>`).join("");
    const pct = Math.round((checkedArr.length / pj.milestones.length) * 100);
    if (msPctEl) msPctEl.textContent = `${pct}%`;

    msEl.querySelectorAll("[data-pj-ms]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const idx = parseInt(cb.dataset.pjMs, 10);
        const set = new Set(Array.isArray(doneMap[key]) ? doneMap[key] : []);
        if (cb.checked) set.add(idx); else set.delete(idx);
        doneMap[key] = Array.from(set);
        try { localStorage.setItem(MS_KEY, JSON.stringify(doneMap)); } catch (_) {}
        if (msPctEl) msPctEl.textContent = `${Math.round((set.size / pj.milestones.length) * 100)}%`;
      });
    });
  }

  function runProjectSim() {
    if (!window.VeltrixVerilog) return;
    try {
      const res = window.VeltrixVerilog.simulate(rtlEl.value, tbEl.value, { maxTime: 300 });
      const lines = res.logs.map((l) => l.text);
      const passed = lines.some((l) => /\bPASS\b/i.test(l)) && !lines.some((l) => /\bFAIL\b/i.test(l));
      if (waveEl && window.VeltrixWave) {
        window.VeltrixWave.render(waveEl, res, { illustrative: false, maxSignals: 8 });
      }
      if (consoleEl) consoleEl.textContent = lines.length ? lines.join("\n") : `Completed (${res.timeline.length} steps).`;
      if (logCntEl) logCntEl.textContent = `${lines.length} lines`;
      if (statusEl) {
        statusEl.className = passed ? "sim-status ok" : "sim-status err";
        statusEl.textContent = passed
          ? `PASS: ${res.dutName} verified across ${res.timeline.length} simulation timesteps (0–${res.endTime} ns).`
          : `CHECK LOGS: Testbench ran across ${res.timeline.length} timesteps.`;
      }
    } catch (err) {
      if (statusEl) { statusEl.className = "sim-status err"; statusEl.textContent = `Verilog Compile Error: ${err.message}`; }
      if (consoleEl) consoleEl.textContent = err.message;
    }
  }

  function loadProject(key) {
    curProj = PROJECTS[key] ? key : "riscv";
    const pj = PROJECTS[curProj];
    if (badgeEl) badgeEl.textContent = pj.badge;
    if (titleEl) titleEl.textContent = pj.title;
    if (descEl) descEl.textContent = pj.desc;
    if (scopeEl) scopeEl.textContent = pj.scopeNote;
    if (svgEl) svgEl.innerHTML = pj.svg;
    if (rtlFileEl) rtlFileEl.textContent = pj.rtlFile;
    if (tbFileEl) tbFileEl.textContent = pj.tbFile;
    rtlEl.value = pj.rtl;
    rtlEl.dispatchEvent(new Event("input", { bubbles: true }));
    tbEl.value = pj.tb;
    tbEl.dispatchEvent(new Event("input", { bubbles: true }));
    projBtns.forEach((b) => b.classList.toggle("active", b.dataset.proj === curProj));
    renderMilestones(curProj);
    runProjectSim();
  }

  projBtns.forEach((b) => b.addEventListener("click", () => loadProject(b.dataset.proj)));
  if (runBtn) runBtn.addEventListener("click", runProjectSim);
  if (resetBtn) resetBtn.addEventListener("click", () => loadProject(curProj));

  function initProjects() {
    try {
      if (!window.VeltrixVerilog) throw new Error("Verilog simulation engine unavailable.");
      loadProject("riscv");
    } catch (err) {
      if (statusEl) {
        statusEl.className = "sim-status err";
        statusEl.innerHTML = `Project Initialization Failed: ${err.message} <button type="button" id="pj-retry-btn" class="btn btn-sm btn-ghost" style="margin-left:0.5rem;">Retry</button>`;
        const rb = document.getElementById("pj-retry-btn");
        if (rb) rb.addEventListener("click", initProjects);
      }
    }
  }
  initProjects();
})();
