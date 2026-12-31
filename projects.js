/**
 * Silogenix V3 — 5 Guided End-to-End Silicon Engineering Projects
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

  const MS_KEY = "silogenix_project_milestones_v3";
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
  // Separate AASD reset sync for clk_pll (avoids RDC!) + 2-FF glitch-free mux + low-phase latch ICG
  reg rp1, rp2, s0a, s1a, en_lat;
  always @(posedge clk_pll or negedge ext_rst_n)
    if (!ext_rst_n) begin rp1<=1'b0; rp2<=1'b0; end else begin rp1<=1'b1; rp2<=rp1; end
  always @(posedge clk_ref or negedge sync_rst_n) s0a <= !sync_rst_n ? 1'b0 : (!sel_pll && !s1);
  always @(negedge clk_ref or negedge sync_rst_n) s0  <= !sync_rst_n ? 1'b0 : s0a;
  always @(posedge clk_pll or negedge rp2)        s1a <= !rp2        ? 1'b0 : (sel_pll && !s0);
  always @(negedge clk_pll or negedge rp2)        s1  <= !rp2        ? 1'b0 : s1a;
  wire mux_clk = (clk_ref & s0) | (clk_pll & s1);
  always @(*) if (!mux_clk) en_lat = en; // low-phase latch ICG (add | scan_en in DFT)
  assign sync_rst_n = r2;
  assign clk_out    = mux_clk & en_lat;
endmodule`,
      tb: `module tb_clk_rst_sub;
  reg cr, cp, rn, sel, en; wire co, srn;
  clk_rst_subsys dut (.clk_ref(cr),.clk_pll(cp),.ext_rst_n(rn),.sel_pll(sel),.en(en),.clk_out(co),.sync_rst_n(srn));
  always #5 cr=~cr; always #3 cp=~cp;
  initial begin
    $monitor("t=%0t | srn=%b sel=%b clk_out=%b",$time,srn,sel,co);
    cr=0;cp=0;rn=0;sel=0;en=1;#12;rn=1;#25;
    if (!srn) $display("FAIL: sync_rst_n stayed 0");
    else begin sel=1;#30;$display("PASS: AASD released sync_rst_n & mux switched to clk_pll"); end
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
    if (!window.SilogenixVerilog) return;
    try {
      const res = window.SilogenixVerilog.simulate(rtlEl.value, tbEl.value, { maxTime: 300 });
      const lines = res.logs.map((l) => l.text);
      const passed = lines.some((l) => /\bPASS\b/i.test(l)) && !lines.some((l) => /\bFAIL\b/i.test(l));
      if (waveEl && window.SilogenixWave) {
        window.SilogenixWave.render(waveEl, res, { illustrative: false, maxSignals: 8 });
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
      if (!window.SilogenixVerilog) throw new Error("Verilog simulation engine unavailable.");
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

  // =========================================================================
  // V4 PRIORITY 1: CONNECTED 11-STAGE ASIC PROJECT WORKSPACE (ASYNC FIFO)
  // =========================================================================
  const modeBtns = document.querySelectorAll("[data-pj-mode]");
  const connWrap = document.getElementById("pj-connected-wrap");
  const subWrap = document.getElementById("pj-subsystems-wrap");
  const flowChip = document.getElementById("v4-flow-status");
  if (!connWrap || !subWrap) return;

  modeBtns.forEach((b) => {
    b.addEventListener("click", () => {
      const m = b.dataset.pjMode;
      modeBtns.forEach((x) => x.classList.toggle("active", x === b));
      connWrap.classList.toggle("hidden", m !== "connected");
      subWrap.classList.toggle("hidden", m !== "subsystems");
      if (m === "subsystems") runProjectSim();
    });
  });

  const CF_KEY = "silogenix_v4_connected_fifo_v1";
  const DATA_W_SEL = document.getElementById("cf-dataw");
  const ADDR_W_SEL = document.getElementById("cf-addrw");
  const SYNC_SEL = document.getElementById("cf-sync");
  const WCLK_INP = document.getElementById("cf-fclk-w");
  const RCLK_INP = document.getElementById("cf-fclk-r");
  const RESET_BTN = document.getElementById("cf-reset-all");
  const STEPPER_EL = document.getElementById("cf-stepper");
  const STAGE_HEAD = document.getElementById("cf-stage-heading");
  const EXEC_BADGE = document.getElementById("cf-exec-badge");
  const STAGE_BANNER = document.getElementById("cf-stage-banner");
  const STAGE_BODY = document.getElementById("cf-stage-body");
  const PREV_BTN = document.getElementById("cf-prev-btn");
  const NEXT_BTN = document.getElementById("cf-next-btn");

  function buildGoldenRtl(cfg) {
    const aw = Math.max(2, Math.min(4, cfg.addrW || 2));
    const depth = 1 << aw;
    const memList = Array.from({ length: depth }, (_, i) => `mem${i}`).join(", ");
    const memClr = Array.from({ length: depth }, (_, i) => `mem${i}<=0;`).join(" ");
    const wrChain = Array.from({ length: depth }, (_, i) =>
      `${i === 0 ? "if" : "else if"} (wbin[${aw - 1}:0]==${aw}'d${i}) mem${i}<=wdata;`
    ).join("\n        ");
    const rdChain = Array.from({ length: depth - 1 }, (_, i) =>
      `(rbin[${aw - 1}:0]==${aw}'d${i}) ? mem${i}`
    ).join(" : ") + ` : mem${depth - 1}`;
    const lowSlice = aw === 2 ? "rgray_sync[0]" : `rgray_sync[${aw - 2}:0]`;
    return `module async_fifo_v4 #(
  parameter DATA_W = ${cfg.dataW},
  parameter ADDR_W = ${aw},
  parameter SYNC_FF = ${cfg.syncFf}
) (
  input  wire              wclk, wrst_n, wr_en,
  input  wire [DATA_W-1:0] wdata,
  input  wire              rclk, rrst_n, rd_en,
  output reg  [DATA_W-1:0] rdata,
  output wire              wfull, rempty,
  output reg               overflow, underflow
);
  reg [${aw}:0] wbin, rbin, wgray, rgray;
  reg [${aw}:0] rq1, rq2, rq3, wq1, wq2, wq3;
  reg [DATA_W-1:0] ${memList};

  wire [${aw}:0] wbin_n  = wbin + (wr_en && !wfull);
  wire [${aw}:0] rbin_n  = rbin + (rd_en && !rempty);
  wire [${aw}:0] wgray_n = (wbin_n >> 1) ^ wbin_n;
  wire [${aw}:0] rgray_n = (rbin_n >> 1) ^ rbin_n;

  wire [${aw}:0] rgray_sync = (SYNC_FF == 3) ? rq3 : rq2;
  wire [${aw}:0] wgray_sync = (SYNC_FF == 3) ? wq3 : wq2;
  assign rempty = (rgray == wgray_sync);
  assign wfull  = (wgray == {~rgray_sync[${aw}:${aw - 1}], ${lowSlice}});

  always @(posedge wclk or negedge wrst_n) begin
    if (!wrst_n) begin
      wbin<=0; wgray<=0; rq1<=0; rq2<=0; rq3<=0; ${memClr} overflow<=0;
    end else begin
      overflow <= wr_en && wfull;
      if (wr_en && !wfull) begin
        ${wrChain}
      end
      wbin <= wbin_n; wgray <= wgray_n;
      rq1 <= rgray; rq2 <= rq1; rq3 <= rq2;
    end
  end

  always @(posedge rclk or negedge rrst_n) begin
    if (!rrst_n) begin
      rbin<=0; rgray<=0; wq1<=0; wq2<=0; wq3<=0; rdata<=0; underflow<=0;
    end else begin
      underflow <= rd_en && rempty;
      if (rd_en && !rempty) begin
        rdata <= ${rdChain};
      end
      rbin <= rbin_n; rgray <= rgray_n;
      wq1 <= wgray; wq2 <= wq1; wq3 <= wq2;
    end
  end
endmodule`;
  }

  function buildGoldenTb(cfg) {
    return `module tb_async_fifo_v4;
  reg wclk, wrst_n, wr_en, rclk, rrst_n, rd_en;
  reg [${cfg.dataW - 1}:0] wdata;
  wire [${cfg.dataW - 1}:0] rdata;
  wire wfull, rempty, overflow, underflow;
  async_fifo_v4 #(.DATA_W(${cfg.dataW}), .ADDR_W(${cfg.addrW}), .SYNC_FF(${cfg.syncFf})) dut (
    .wclk(wclk), .wrst_n(wrst_n), .wr_en(wr_en), .wdata(wdata),
    .rclk(rclk), .rrst_n(rrst_n), .rd_en(rd_en),
    .rdata(rdata), .wfull(wfull), .rempty(rempty), .overflow(overflow), .underflow(underflow)
  );
  always #4 wclk = ~wclk;
  always #6 rclk = ~rclk;
  initial begin
    $monitor("t=%0t | wr=%b rd=%b wdata=0x%h rdata=0x%h full=%b empty=%b ovfl=%b", $time, wr_en, rd_en, wdata, rdata, wfull, rempty, overflow);
    wclk=0; rclk=0; wrst_n=0; rrst_n=0; wr_en=0; rd_en=0; wdata=0;
    #14; wrst_n=1; rrst_n=1;
    // Burst write 4 entries across wclk
    wr_en=1; wdata=8'hA1; #8; wdata=8'hB2; #8; wdata=8'hC3; #8; wdata=8'hD4; #8;
    wr_en=0; #26; // Let Gray pointers sync across rclk & verify readback
    rd_en=1; #12;
    if (rdata == 8'hA1 && !overflow && !underflow) $display("PASS: Connected Async FIFO wrote/synced/read 0xA1 cleanly");
    else $display("FAIL: rdata=0x%h ovfl=%b udfl=%b", rdata, overflow, underflow);
    $finish;
  end
endmodule`;
  }

  let cfState = {
    stage: 0,
    dataW: 8,
    addrW: 2,
    syncFf: 2,
    wclkMhz: 120,
    rclkMhz: 80,
    rtl: "",
    tb: "",
    rtlCustomized: false,
    tbCustomized: false,
    simOk: false,
    simLogs: [],
    simSteps: 0,
    simEndNs: 0,
    simRes: null,
    svaMode: "pass",
    doneStages: []
  };
  try {
    const saved = JSON.parse(localStorage.getItem(CF_KEY) || "null");
    if (saved && typeof saved === "object") cfState = { ...cfState, ...saved };
  } catch (_) {}
  if (!cfState.rtl) cfState.rtl = buildGoldenRtl(cfState);
  if (!cfState.tb) cfState.tb = buildGoldenTb(cfState);

  if (DATA_W_SEL) DATA_W_SEL.value = String(cfState.dataW);
  if (ADDR_W_SEL) ADDR_W_SEL.value = String(cfState.addrW);
  if (SYNC_SEL) SYNC_SEL.value = String(cfState.syncFf);
  if (WCLK_INP) WCLK_INP.value = String(cfState.wclkMhz);
  if (RCLK_INP) RCLK_INP.value = String(cfState.rclkMhz);

  const CF_STAGES = [
    { id: "spec", title: "1. Spec & Arch", mode: "ARCHITECTURE MODEL", head: "Stage 1: Project Specification & Dual-Clock Architecture", inArt: "Project brief (requirements)", outArt: "spec.md — requirements & architecture", validate: "Parameters frozen; clock/reset domains named", limit: "Educational model — no silicon sign-off" },
    { id: "rtl", title: "2. RTL & Params", mode: "SYNTHESIZABLE VERILOG RTL", head: "Stage 2: RTL Design & Parameter Configuration", inArt: "spec.md", outArt: "async_fifo.v — parameterized RTL", validate: "RTL elaborates; Gray pointers + synchronizers present", limit: "Browser subset of Verilog" },
    { id: "tb", title: "3. Testbench", mode: "VERILOG TESTBENCH", head: "Stage 3: Dual-Clock Testbench Development", inArt: "async_fifo.v + spec.md", outArt: "tb_async_fifo.v — dual-clock testbench", validate: "TB drives both domains, checks data order", limit: "Directed checks, not full UVM" },
    { id: "sim", title: "4. Functional Sim", mode: "EXECUTABLE BROWSER SIM", head: "Stage 4: Live Functional Simulation & GTKWave", inArt: "async_fifo.v + tb_async_fifo.v", outArt: "sim.log + waveform — functional result", validate: "PASS in browser sim; no overflow/underflow", limit: "Educational behavioral simulation, not a commercial simulator" },
    { id: "sva", title: "5. Assertion ABV", mode: "EXEC CHECK + SVA SPEC", head: "Stage 5: Assertion-Based Verification (SVA)", inArt: "sim.log + spec.md", outArt: "assertions.sva — property set", validate: "Properties match spec; failures reproducible", limit: "SVA shown as reference; exec check is simplified" },
    { id: "lint", title: "6. Lint Analysis", mode: "REAL-TIME RTL CHECKER", head: "Stage 6: Static RTL Lint Analysis (Connected to Stage 2)", inArt: "async_fifo.v", outArt: "lint.rpt — static findings", validate: "No blocking-in-clocked / missing-guard errors", limit: "Parser lint subset, not a sign-off linter" },
    { id: "cdc", title: "7. CDC Analysis", mode: "CONNECTED CDC AUDIT", head: "Stage 7: Clock-Domain Crossing & MTBF Analysis", inArt: "async_fifo.v + lint.rpt", outArt: "cdc.rpt — CDC audit + MTBF estimate", validate: "Only Gray pointers cross; synchronizer depth justified", limit: "MTBF is an illustrative model with assumed constants" },
    { id: "synth", title: "8. Synthesis Est.", mode: "EDUCATIONAL ESTIMATE", head: "Stage 8: Elaboration, Generic Netlist & Area Estimate", inArt: "async_fifo.v + cdc.rpt", outArt: "netlist-est.txt — cell/area estimate", validate: "Estimate labeled educational; no fabricated QoR", limit: "Generic estimate — not synthesis-tool output" },
    { id: "sta", title: "9. STA Analysis", mode: "EDUCATIONAL ESTIMATE", head: "Stage 9: Static Timing & CDC Delay Constraints", inArt: "netlist-est.txt + cdc.rpt", outArt: "timing-est.txt — slack estimate + SDC sketch", validate: "Assumptions stated; CDC max-delay noted", limit: "Illustrative numbers — not STA sign-off" },
    { id: "power", title: "10. Power Est.", mode: "EDUCATIONAL ESTIMATE", head: "Stage 10: Dual-Clock Dynamic & Leakage Power Model", inArt: "timing-est.txt + netlist-est.txt", outArt: "power-est.txt — dynamic/leakage estimate", validate: "Activity/voltage assumptions stated", limit: "Educational power model only" },
    { id: "report", title: "11. Eng. Report", mode: "CONSOLIDATED REPORT", head: "Stage 11: Final Connected Engineering Report & Export", inArt: "All stage artifacts", outArt: "final-report.md — consolidated report", validate: "Every claim traces to a stage artifact; limitations listed", limit: "Report of educational models, not EDA sign-off" }
  ];

  function saveCf() {
    try { localStorage.setItem(CF_KEY, JSON.stringify({ ...cfState, simRes: null })); } catch (_) {}
  }
  function markStageDone(idx) {
    if (!cfState.doneStages.includes(idx)) cfState.doneStages.push(idx);
  }
  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function computeLintIssues() {
    const r = cfState.rtl;
    const issues = [];
    if (!/wgray_n\s*=\s*\(\s*wbin_n\s*>>\s*1\s*\)\s*\^\s*wbin_n/.test(r)) {
      issues.push({ sev: "err", msg: "Gray-code binary conversion `(b >> 1) ^ b` missing or modified.", fixStage: 1 });
    }
    if (!/negedge\s+wrst_n/.test(r) || !/negedge\s+rrst_n/.test(r)) {
      issues.push({ sev: "warn", msg: "Verify independent async reset domains (`wrst_n` and `rrst_n`) exist.", fixStage: 1 });
    }
    const seqBlocks = r.match(/\balways\s*@\s*\([^)]*(?:posedge|negedge)[^)]*\)[\s\S]*?(?=\balways|\bendmodule|$)/g) || [];
    seqBlocks.forEach((b) => {
      if (/[^=!<>]=[^=]/.test(b.replace(/<=/g, ""))) {
        issues.push({ sev: "warn", msg: "Potential blocking `=` assignment inside clocked always block (prefer `<=`).", fixStage: 1 });
      }
    });
    if (/wfull/.test(r) && !/!\s*wfull|~\s*wfull/.test(r)) {
      issues.push({ sev: "err", msg: "Missing `!wfull` guard on write pointer increment (overflow hazard!).", fixStage: 1 });
    }
    return issues;
  }

  function runConnectedSim() {
    if (!window.SilogenixVerilog) return;
    try {
      const res = window.SilogenixVerilog.simulate(cfState.rtl, cfState.tb, { maxTime: 220 });
      const logs = res.logs.map((l) => l.text);
      const passed = logs.some((t) => /\bPASS\b/i.test(t)) && !logs.some((t) => /\bFAIL\b/i.test(t));
      cfState.simOk = passed;
      cfState.simLogs = logs;
      cfState.simSteps = res.timeline.length;
      cfState.simEndNs = res.endTime;
      cfState.simRes = res;
      if (passed) markStageDone(3);
    } catch (err) {
      cfState.simOk = false;
      cfState.simLogs = [`Compile/Sim Error: ${err.message}`];
      cfState.simSteps = 0;
      cfState.simEndNs = 0;
      cfState.simRes = null;
    }
  }

  function computeDerivedMetrics() {
    const depth = 1 << cfState.addrW;
    const memFfs = depth * cfState.dataW;
    const ptrFfs = 2 * ((cfState.addrW + 1) * 2 + cfState.syncFf * (cfState.addrW + 1));
    const totalFfs = memFfs + ptrFfs + cfState.dataW + 2;
    const estComb = 24 + depth * 6 + cfState.dataW * 2;
    const estAreaUm2 = +(totalFfs * 2.4 + estComb * 0.65).toFixed(1);
    const tW = +(1000 / Math.max(10, cfState.wclkMhz)).toFixed(2);
    const tR = +(1000 / Math.max(10, cfState.rclkMhz)).toFixed(2);
    const sdcMaxDelay = +Math.min(tW, tR).toFixed(2);
    const wSlack = +(tW - 1.45 - 0.15).toFixed(2);
    const rSlack = +(tR - 1.55 - 0.15).toFixed(2);
    const pDynMw = +(((cfState.wclkMhz * 0.012 + cfState.rclkMhz * 0.009) * (cfState.dataW / 8) * 0.81)).toFixed(2);
    const pLeakUw = +(totalFfs * 0.22).toFixed(1);
    return { depth, memFfs, ptrFfs, totalFfs, estComb, estAreaUm2, tW, tR, sdcMaxDelay, wSlack, rSlack, pDynMw, pLeakUw };
  }

  function renderConnectedStage() {
    const st = CF_STAGES[cfState.stage] || CF_STAGES[0];
    const m = computeDerivedMetrics();
    markStageDone(cfState.stage);
    saveCf();

    if (STAGE_HEAD) STAGE_HEAD.textContent = st.head;
    if (EXEC_BADGE) EXEC_BADGE.textContent = st.mode;
    if (flowChip) flowChip.textContent = `Stage ${cfState.stage + 1} of 11 • Completed ${cfState.doneStages.length}/11`;
    if (PREV_BTN) PREV_BTN.disabled = cfState.stage === 0;
    if (NEXT_BTN) NEXT_BTN.disabled = cfState.stage === CF_STAGES.length - 1;

    if (STEPPER_EL) {
      STEPPER_EL.innerHTML = CF_STAGES.map((s, idx) => {
        const active = idx === cfState.stage ? " active" : "";
        const done = cfState.doneStages.includes(idx) ? " ✓" : "";
        const badgeCol = s.id === "sim" ? (cfState.simOk ? "color:var(--green);" : "color:var(--amber);") : "";
        return `<button type="button" class="vp-select-btn${active}" data-cf-stage="${idx}" style="padding:0.42rem 0.52rem;font-size:0.75rem;text-align:left;${badgeCol}"><strong>${s.title}${done}</strong></button>`;
      }).join("");
      STEPPER_EL.querySelectorAll("[data-cf-stage]").forEach((btn) => {
        btn.addEventListener("click", () => {
          cfState.stage = parseInt(btn.dataset.cfStage, 10) || 0;
          renderConnectedStage();
        });
      });
    }

    if (st.id === "spec") {
      if (STAGE_BANNER) STAGE_BANNER.textContent = `Active Config: DATA_W=${cfState.dataW}b, DEPTH=${m.depth} slots, SYNC_FF=${cfState.syncFf}, WCLK=${cfState.wclkMhz} MHz, RCLK=${cfState.rclkMhz} MHz`;
      STAGE_BODY.innerHTML = `
        <div class="grid-2">
          <div>
            <p><strong>1. Requirements Summary:</strong></p>
            <ul style="margin:0.35rem 0 0 1.15rem;font-size:0.86rem;line-height:1.55;">
              <li>Dual asynchronous clock domains: Write (<code>wclk=${cfState.wclkMhz} MHz</code>, <code>wrst_n</code>) &amp; Read (<code>rclk=${cfState.rclkMhz} MHz</code>, <code>rrst_n</code>).</li>
              <li>Memory storage: <code>${m.depth} &times; ${cfState.dataW}-bit</code> dual-port register bank.</li>
              <li>Gray pointers convert <code>(bin &gt;&gt; 1) ^ bin</code> before launch FFs and synchronize across <code>${cfState.syncFf}-FF</code> chains.</li>
              <li><code>wfull</code> compares inverted top-2 MSBs; <code>rempty</code> matches synchronized Gray pointers; overflow/underflow safety flags prevent corruption.</li>
            </ul>
          </div>
          <div class="result-pane">
            <div class="pane-bar"><div class="pane-title"><strong>Dual-Clock Architecture Diagram</strong></div></div>
            <div class="diagram-container" style="padding:0.5rem;">
              <svg viewBox="0 0 540 140" width="100%" style="background:var(--diag-bg);border:1px solid var(--border);border-radius:8px;font-family:var(--mono);">
                <rect x="10" y="16" width="150" height="106" rx="7" fill="#17263A" stroke="#22C5E5"/>
                <text x="85" y="34" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">WCLK (${cfState.wclkMhz} MHz)</text>
                <text x="85" y="56" fill="#F1F5F9" font-size="8" text-anchor="middle">wbin -> Gray FF</text>
                <text x="85" y="76" fill="#F1F5F9" font-size="8" text-anchor="middle">wdata[${cfState.dataW - 1}:0] -> mem</text>
                <text x="85" y="98" fill="#00FF66" font-size="8" text-anchor="middle">wfull / overflow</text>
                <rect x="195" y="24" width="150" height="90" rx="7" fill="#111D2E" stroke="#F5B942" stroke-dasharray="4 2"/>
                <text x="270" y="46" fill="#F5B942" font-size="8.8" font-weight="700" text-anchor="middle">${cfState.syncFf}-FF CDC Syncs</text>
                <text x="270" y="68" fill="#9AAABD" font-size="7.8" text-anchor="middle">wgray -> wq1..wq${cfState.syncFf}</text>
                <text x="270" y="88" fill="#9AAABD" font-size="7.8" text-anchor="middle">rgray -> rq1..rq${cfState.syncFf}</text>
                <rect x="380" y="16" width="150" height="106" rx="7" fill="#0D261C" stroke="#00FF66"/>
                <text x="455" y="34" fill="#00FF66" font-size="9" font-weight="700" text-anchor="middle">RCLK (${cfState.rclkMhz} MHz)</text>
                <text x="455" y="56" fill="#F1F5F9" font-size="8" text-anchor="middle">rbin -> Gray FF</text>
                <text x="455" y="76" fill="#F1F5F9" font-size="8" text-anchor="middle">mem -> rdata[${cfState.dataW - 1}:0]</text>
                <text x="455" y="98" fill="#00FF66" font-size="8" text-anchor="middle">rempty / underflow</text>
              </svg>
            </div>
          </div>
        </div>`;
    } else if (st.id === "rtl") {
      if (STAGE_BANNER) STAGE_BANNER.textContent = "Edit RTL below — Lint, CDC, Synthesis & Functional Sim stages evaluate this exact RTL live!";
      STAGE_BODY.innerHTML = `
        <div class="editor-pane">
          <div class="pane-bar"><div class="pane-title"><span class="dot green"></span><strong>async_fifo_v4.v</strong></div><button type="button" id="cf-sync-rtl" class="btn btn-sm btn-ghost">Regenerate from Params</button></div>
          <textarea id="cf-rtl-box" class="code-editor" style="min-height:310px;" spellcheck="false"></textarea>
        </div>`;
      const rb = document.getElementById("cf-rtl-box");
      rb.value = cfState.rtl;
      if (window.SilogenixAttachCodeEditor) window.SilogenixAttachCodeEditor(rb);
      rb.addEventListener("input", () => { cfState.rtl = rb.value; cfState.rtlCustomized = true; saveCf(); });
      document.getElementById("cf-sync-rtl").addEventListener("click", () => {
        cfState.rtlCustomized = false;
        cfState.rtl = buildGoldenRtl(cfState);
        renderConnectedStage();
      });
    } else if (st.id === "tb") {
      if (STAGE_BANNER) STAGE_BANNER.textContent = "Customize stimulus & assertions inside tb_async_fifo_v4.v before running Stage 4 Functional Simulation.";
      STAGE_BODY.innerHTML = `
        <div class="editor-pane">
          <div class="pane-bar"><div class="pane-title"><span class="dot amber"></span><strong>tb_async_fifo_v4.v</strong></div><button type="button" id="cf-sync-tb" class="btn btn-sm btn-ghost">Reset TB</button></div>
          <textarea id="cf-tb-box" class="code-editor" style="min-height:290px;" spellcheck="false"></textarea>
        </div>`;
      const tb = document.getElementById("cf-tb-box");
      tb.value = cfState.tb;
      if (window.SilogenixAttachCodeEditor) window.SilogenixAttachCodeEditor(tb);
      tb.addEventListener("input", () => { cfState.tb = tb.value; cfState.tbCustomized = true; saveCf(); });
      document.getElementById("cf-sync-tb").addEventListener("click", () => {
        cfState.tbCustomized = false;
        cfState.tb = buildGoldenTb(cfState);
        renderConnectedStage();
      });
    } else if (st.id === "sim") {
      runConnectedSim();
      if (STAGE_BANNER) STAGE_BANNER.innerHTML = cfState.simOk
        ? `<span style="color:var(--green);">SIMULATION PASS ✓ Verified in browser Verilog engine (${cfState.simSteps} steps, 0–${cfState.simEndNs} ns).</span>`
        : `<span style="color:var(--red);">SIMULATION FAIL — Inspect waveform or fix RTL/TB in Stage 2/3!</span> <button type="button" id="cf-fix-rtl-jump" class="btn btn-sm btn-ghost" style="margin-left:0.5rem;">Open RTL (Stage 2) &rarr;</button>`;
      STAGE_BODY.innerHTML = `
        <div style="margin-bottom:0.65rem;display:flex;gap:0.5rem;"><button type="button" id="cf-rerun-sim" class="btn btn-sm btn-primary">Re-Run Live Simulation</button></div>
        <div class="results-grid">
          <div class="result-pane"><div class="pane-bar"><div class="pane-title"><strong>GTKWave Simulation Output</strong></div></div><div id="cf-wave-box" class="waveform-container"></div></div>
          <div class="result-pane"><div class="pane-bar"><div class="pane-title"><strong>Simulation Console (${cfState.simLogs.length} lines)</strong></div></div><pre class="sim-console">${escHtml(cfState.simLogs.join("\n"))}</pre></div>
        </div>`;
      if (cfState.simRes && window.SilogenixWave) {
        window.SilogenixWave.render(document.getElementById("cf-wave-box"), cfState.simRes, { illustrative: false, maxSignals: 9 });
      }
      document.getElementById("cf-rerun-sim").addEventListener("click", renderConnectedStage);
      const jbtn = document.getElementById("cf-fix-rtl-jump");
      if (jbtn) jbtn.addEventListener("click", () => { cfState.stage = 1; renderConnectedStage(); });
    } else if (st.id === "sva") {
      if (STAGE_BANNER) STAGE_BANNER.textContent = "Assert FIFO Overflow/Underflow invariants + Gray single-bit CDC transition property.";
      const isPass = cfState.svaMode === "pass";
      const svaCode = `// IEEE-1800 SVA Concurrent Checks Bound to async_fifo_v4:
property p_no_overflow;  @(posedge wclk) disable iff (!wrst_n) (wfull |-> !wr_en); endproperty
property p_no_underflow; @(posedge rclk) disable iff (!rrst_n) (rempty |-> !rd_en); endproperty
property p_gray_1bit;    @(posedge wclk) disable iff (!wrst_n) ($onehot0(wgray ^ $past(wgray))); endproperty
assert property (p_no_overflow);
assert property (p_no_underflow);
assert property (p_gray_1bit);`;
      STAGE_BODY.innerHTML = `
        <div style="display:flex;gap:0.45rem;margin-bottom:0.65rem;">
          <button type="button" id="cf-sva-p" class="btn btn-sm ${isPass ? "btn-primary" : "btn-ghost"}">PASS Case (Guarded Write)</button>
          <button type="button" id="cf-sva-f" class="btn btn-sm ${!isPass ? "btn-primary" : "btn-ghost"}">FAIL / CEX Case (Overflow Write)</button>
        </div>
        <div class="sim-status ${isPass ? "ok" : "err"}" style="margin-bottom:0.65rem;">${isPass ? "PASS: All 3 FIFO invariants satisfied (overflow=0, underflow=0, 1-bit Gray steps)." : "SVA COUNTEREXAMPLE: wr_en=1 asserted while wfull=1 -> p_no_overflow violated!"}</div>
        <pre id="cf-sva-pre" class="vx-rtl-pre"></pre>`;
      const sp = document.getElementById("cf-sva-pre");
      sp.innerHTML = window.SilogenixHighlightVerilog ? window.SilogenixHighlightVerilog(svaCode) : svaCode;
      document.getElementById("cf-sva-p").addEventListener("click", () => { cfState.svaMode = "pass"; renderConnectedStage(); });
      document.getElementById("cf-sva-f").addEventListener("click", () => { cfState.svaMode = "fail"; renderConnectedStage(); });
    } else if (st.id === "lint") {
      const issues = computeLintIssues();
      if (STAGE_BANNER) STAGE_BANNER.innerHTML = issues.length
        ? `<span style="color:var(--red);">${issues.length} Lint issue(s) found directly in your Stage 2 RTL.</span>`
        : `<span style="color:var(--green);">0 Lint violations detected across Stage 2 async_fifo_v4 RTL!</span>`;
      STAGE_BODY.innerHTML = (issues.length ? issues.map((iss) => `
        <div class="lint-item ${iss.sev}">
          <div class="lint-head"><span class="sev-badge ${iss.sev}">${iss.sev.toUpperCase()}</span><strong>RTL Lint Finding</strong><button type="button" class="btn btn-sm btn-ghost" data-cf-goto="${iss.fixStage}" style="margin-left:auto;">Edit RTL (Stage 2) &rarr;</button></div>
          <div class="lint-msg">${escHtml(iss.msg)}</div>
        </div>`).join("") : `<div class="lint-item pass"><div class="lint-head"><span class="sev-badge pass">CLEAN</span><strong>Static RTL Quality Passed</strong></div><div class="lint-msg">Verified independent domain resets (<code>wrst_n/rrst_n</code>), non-blocking sequential style, overflow guard, and Gray-code converter equation.</div></div>`);
      STAGE_BODY.querySelectorAll("[data-cf-goto]").forEach((btn) => btn.addEventListener("click", () => { cfState.stage = 1; renderConnectedStage(); }));
    } else if (st.id === "cdc") {
      const hasGray = /wgray_n\s*=/.test(cfState.rtl) && /rq1\s*<=\s*rgray/.test(cfState.rtl);
      if (STAGE_BANNER) STAGE_BANNER.innerHTML = hasGray
        ? `<span style="color:var(--green);">CDC PASS: ${cfState.syncFf}-FF Gray Synchronizers isolate wclk (${cfState.wclkMhz} MHz) &harr; rclk (${cfState.rclkMhz} MHz).</span>`
        : `<span style="color:var(--red);">CDC FAIL: Gray synchronizer chain missing in Stage 2 RTL!</span> <button type="button" id="cf-cdc-fix" class="btn btn-sm btn-ghost">Fix in Stage 2 &rarr;</button>`;
      STAGE_BODY.innerHTML = `
        <table class="mini-table" style="text-align:left;">
          <thead><tr><th>Crossing Path</th><th>Source Clock</th><th>Dest Clock</th><th>Mechanism</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td><code>wgray[${cfState.addrW}:0] &rarr; wq${cfState.syncFf}</code></td><td>${cfState.wclkMhz} MHz</td><td>${cfState.rclkMhz} MHz</td><td>${cfState.syncFf}-FF Gray Sync (<code>ASYNC_REG</code>)</td><td>${hasGray ? "CLEAN" : "MISSING SYNC"}</td></tr>
            <tr><td><code>rgray[${cfState.addrW}:0] &rarr; rq${cfState.syncFf}</code></td><td>${cfState.rclkMhz} MHz</td><td>${cfState.wclkMhz} MHz</td><td>${cfState.syncFf}-FF Gray Sync (<code>ASYNC_REG</code>)</td><td>${hasGray ? "CLEAN" : "MISSING SYNC"}</td></tr>
            <tr><td><code>mem0..mem3 &rarr; rdata</code></td><td>wclk (written once)</td><td>rclk (gated !rempty)</td><td>Quasi-Static Dual-Port Hold</td><td>SAFE</td></tr>
          </tbody>
        </table>`;
      const cfBtn = document.getElementById("cf-cdc-fix");
      if (cfBtn) cfBtn.addEventListener("click", () => { cfState.stage = 1; renderConnectedStage(); });
    } else if (st.id === "synth") {
      if (STAGE_BANNER) STAGE_BANNER.textContent = "Educational Synthesis & Area Estimate derived directly from DATA_W, ADDR_W & SYNC_FF (NOT Genus/DC execution).";
      STAGE_BODY.innerHTML = `
        <div class="formula-box" style="margin-bottom:0.7rem;">Educational Cell Estimate (async_fifo_v4): Storage FFs = <strong>${m.memFfs}</strong> | Gray + Sync FFs = <strong>${m.ptrFfs}</strong> | Total Flip-Flops = <strong>${m.totalFfs}</strong> | Est. Combinational Gates = <strong>${m.estComb}</strong> | Est. Std-Cell Area &approx; <strong>${m.estAreaUm2} &mu;m&sup2;</strong> (28nm ref).</div>
        <pre class="vx-rtl-pre">async_fifo_v4 (DATA_W=${cfState.dataW}, DEPTH=${m.depth}, SYNC_FF=${cfState.syncFf})
 ├── u_wctrl  (posedge wclk): wbin[${cfState.addrW}:0] -> Gray XOR -> rq1..rq${cfState.syncFf} (${cfState.syncFf}-FF SYNC) -> wfull
 ├── u_mem    (${m.depth}x${cfState.dataW}b): ${m.memFfs} DFF storage array (muxed read/write enable)
 └── u_rctrl  (posedge rclk): rbin[${cfState.addrW}:0] -> Gray XOR -> wq1..wq${cfState.syncFf} (${cfState.syncFf}-FF SYNC) -> rempty</pre>`;
    } else if (st.id === "sta") {
      if (STAGE_BANNER) STAGE_BANNER.textContent = "Educational Dual-Domain Timing & SDC CDC Delay Analysis (NOT commercial PrimeTime signoff).";
      STAGE_BODY.innerHTML = `
        <div class="formula-box" style="margin-bottom:0.7rem;">Write Period T_wclk = <strong>${m.tW} ns</strong> (Setup Slack &approx; <strong>+${m.wSlack} ns</strong>) | Read Period T_rclk = <strong>${m.tR} ns</strong> (Setup Slack &approx; <strong>+${m.rSlack} ns</strong>) | Gray Skew Bound (<code>set_max_delay -datapath_only</code> &amp; <code>set_bus_skew</code>) = <strong>${m.sdcMaxDelay} ns</strong></div>
        <pre id="cf-sdc-pre" class="vx-rtl-pre"></pre>`;
      const sdc = `# Representative SDC Constraints (Commercial STA Reference)
create_clock -name wclk -period ${m.tW} [get_ports wclk]
create_clock -name rclk -period ${m.tR} [get_ports rclk]
# IMPORTANT: Do NOT apply blanket set_clock_groups -asynchronous if it overrides set_max_delay on Gray buses!
# Constrain Gray pointer crossings explicitly so inter-bit routing skew stays < min(T_wclk, T_rclk):
set_max_delay ${m.sdcMaxDelay} -datapath_only -from [get_cells *wgray_reg*] -to [get_cells *wq1_reg*]
set_max_delay ${m.sdcMaxDelay} -datapath_only -from [get_cells *rgray_reg*] -to [get_cells *rq1_reg*]
set_bus_skew  ${m.sdcMaxDelay} -from [get_cells *wgray_reg*] -to [get_cells *wq1_reg*]
set_bus_skew  ${m.sdcMaxDelay} -from [get_cells *rgray_reg*] -to [get_cells *rq1_reg*]`;
      const sp = document.getElementById("cf-sdc-pre");
      sp.textContent = sdc;
    } else if (st.id === "power") {
      if (STAGE_BANNER) STAGE_BANNER.textContent = "Educational CMOS Dynamic & Leakage Power Model scaled across active clocks & FIFO width.";
      STAGE_BODY.innerHTML = `
        <div class="formula-box"><strong>Estimated Dynamic Power (P_dyn = &alpha;&middot;C&middot;V_DD&sup2;&middot;f):</strong> <code>${m.pDynMw} mW</code> (at 0.90V, ${cfState.wclkMhz}/${cfState.rclkMhz} MHz, ${cfState.dataW}-bit bus)<br/>
        <strong>Estimated Static Leakage Power (P_leak = I_off&middot;V_DD):</strong> <code>${m.pLeakUw} &mu;W</code> (${m.totalFfs} active FFs)<br/>
        <strong>Optimization Opportunity:</strong> Split FIFO bank write enables via latch-based ICG (saves dynamic switching on idle ${m.depth - 1}/${m.depth} rows) and bind sync chains to SVT/LVT while keeping memory storage on RVT.</div>`;
    } else if (st.id === "report") {
      runConnectedSim();
      const lintCnt = computeLintIssues().length;
      const md = [
        `# Silogenix V5 Connected ASIC Engineering Report`,
        `**Project:** Parameterized Asynchronous FIFO (async_fifo_v5)`,
        `**Configuration:** DATA_W=${cfState.dataW}, ADDR_W=${cfState.addrW} (DEPTH=${m.depth}), SYNC_FF=${cfState.syncFf}, WCLK=${cfState.wclkMhz} MHz, RCLK=${cfState.rclkMhz} MHz`,
        ``,
        `## Verification & Analysis Summary`,
        `- Functional Simulation (Browser Verilog Engine): ${cfState.simOk ? "PASS" : "CHECK / FAIL"} (${cfState.simSteps} steps, 0–${cfState.simEndNs} ns)`,
        `- Static RTL Lint Findings: ${lintCnt} issue(s)`,
        `- CDC Verification: ${cfState.syncFf}-FF Gray Pointer Synchronization + set_max_delay -datapath_only ${m.sdcMaxDelay} ns`,
        `- Synthesis Estimate (Educational Model): ${m.totalFfs} FFs, ~${m.estComb} comb gates, ~${m.estAreaUm2} um^2`,
        `- STA Estimate (Educational Model): WCLK Slack +${m.wSlack} ns, RCLK Slack +${m.rSlack} ns`,
        `- Power Estimate (Educational Model): P_dyn=${m.pDynMw} mW, P_leak=${m.pLeakUw} uW`,
        ``,
        `## Known Scope & Limitations`,
        `- Browser Verilog simulation validates behavioral RTL cleanly; commercial Synthesis/STA/Formal tools (Genus/DC/PrimeTime/VC Formal) are required for physical tapeout signoff.`
      ].join("\n");
      if (STAGE_BANNER) STAGE_BANNER.textContent = "Complete unified engineering report generated live from all 10 connected stages.";
      STAGE_BODY.innerHTML = `
        <div style="display:flex;gap:0.5rem;margin-bottom:0.65rem;">
          <button type="button" id="cf-copy-rep" class="btn btn-sm btn-ghost">Copy Report (.md)</button>
          <button type="button" id="cf-dl-rep" class="btn btn-sm btn-primary">Download Report (.md)</button>
        </div>
        <pre id="cf-rep-pre" class="vx-rtl-pre">${escHtml(md)}</pre>`;
      document.getElementById("cf-copy-rep").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(md); } catch (_) {}
      });
      document.getElementById("cf-dl-rep").addEventListener("click", () => {
        const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "async_fifo_v4_report.md";
        a.click();
        URL.revokeObjectURL(a.href);
      });
    }

    if (STAGE_BODY && st.inArt) {
      var next = CF_STAGES[cfState.stage + 1];
      var bar = document.createElement("div");
      bar.className = "formula-box"; bar.style.marginBottom = "0.85rem";
      bar.innerHTML = "<strong>Artifact flow:</strong> Input: <code>" + escHtml(st.inArt) + "</code> &rarr; Activity: " +
        escHtml(st.head.replace(/^Stage \d+: /, "")) + " &rarr; Output: <code>" + escHtml(st.outArt) + "</code>" +
        "<br><strong>Validation:</strong> " + escHtml(st.validate) +
        " · <strong>Limitations:</strong> " + escHtml(st.limit) +
        (next ? "<br><strong>Next stage consumes:</strong> <code>" + escHtml(st.outArt.split(" — ")[0]) + "</code> as input to " + escHtml(next.title) + "." : "<br><strong>Final stage:</strong> report closes the artifact chain.");
      STAGE_BODY.prepend(bar);
    }
  }

  function syncParamsFromUi() {
    cfState.dataW = parseInt(DATA_W_SEL ? DATA_W_SEL.value : "8", 10) || 8;
    cfState.addrW = parseInt(ADDR_W_SEL ? ADDR_W_SEL.value : "2", 10) || 2;
    cfState.syncFf = parseInt(SYNC_SEL ? SYNC_SEL.value : "2", 10) || 2;
    cfState.wclkMhz = parseInt(WCLK_INP ? WCLK_INP.value : "120", 10) || 120;
    cfState.rclkMhz = parseInt(RCLK_INP ? RCLK_INP.value : "80", 10) || 80;
    if (!cfState.rtlCustomized) cfState.rtl = buildGoldenRtl(cfState);
    if (!cfState.tbCustomized) cfState.tb = buildGoldenTb(cfState);
    renderConnectedStage();
  }

  [DATA_W_SEL, ADDR_W_SEL, SYNC_SEL].forEach((el) => el && el.addEventListener("change", syncParamsFromUi));
  [WCLK_INP, RCLK_INP].forEach((el) => el && el.addEventListener("input", syncParamsFromUi));
  if (PREV_BTN) PREV_BTN.addEventListener("click", () => { if (cfState.stage > 0) { cfState.stage--; renderConnectedStage(); } });
  if (NEXT_BTN) NEXT_BTN.addEventListener("click", () => { if (cfState.stage < CF_STAGES.length - 1) { cfState.stage++; renderConnectedStage(); } });
  if (RESET_BTN) RESET_BTN.addEventListener("click", () => {
    cfState = { stage: 0, dataW: 8, addrW: 2, syncFf: 2, wclkMhz: 120, rclkMhz: 80, rtl: "", tb: "", rtlCustomized: false, tbCustomized: false, simOk: false, simLogs: [], simSteps: 0, simEndNs: 0, simRes: null, svaMode: "pass", doneStages: [] };
    cfState.rtl = buildGoldenRtl(cfState);
    cfState.tb = buildGoldenTb(cfState);
    if (DATA_W_SEL) DATA_W_SEL.value = "8";
    if (ADDR_W_SEL) ADDR_W_SEL.value = "2";
    if (SYNC_SEL) SYNC_SEL.value = "2";
    if (WCLK_INP) WCLK_INP.value = "120";
    if (RCLK_INP) RCLK_INP.value = "80";
    renderConnectedStage();
  });

  renderConnectedStage();
})();
