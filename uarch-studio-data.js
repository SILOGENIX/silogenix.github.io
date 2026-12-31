/* Silogenix Microarchitecture Design Studio — 12 SoC IP Blueprints */
(function () {
  "use strict";
  const box = (a, b, c) => `<svg viewBox="0 0 580 110" width="100%" style="font-family:var(--mono);"><rect x="18" y="20" width="150" height="70" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="93" y="59" fill="#22C5E5" font-size="10" font-weight="700" text-anchor="middle">${a}</text><line x1="168" y1="55" x2="214" y2="55" stroke="#22C5E5" stroke-width="2"/><rect x="214" y="20" width="156" height="70" rx="7" fill="#17263A" stroke="#F5B942"/><text x="292" y="59" fill="#F5B942" font-size="10" font-weight="700" text-anchor="middle">${b}</text><line x1="370" y1="55" x2="414" y2="55" stroke="#00FF66" stroke-width="2"/><rect x="414" y="20" width="148" height="70" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="488" y="59" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">${c}</text></svg>`;
  const groups = [
    { id: "core", title: "1. Core Building Blocks (1–3)", open: true },
    { id: "soc", title: "2. Control, DMA & Scheduling (4–6)", open: true },
    { id: "mem", title: "3. Memory, Cache & Fabric (7–9)", open: false },
    { id: "link", title: "4. Reliability & Chiplet IPs (10–12)", open: false }
  ];
  const items = [
    {
      id: "uarch_arbiter", group: "core", badge: "IP #1", level: "Intermediate", est: "15 min",
      title: "1. Round-Robin Arbiter",
      summary: "Starvation-free masked round-robin arbiter selecting one-hot `gnt[N-1:0]` from `req[N-1:0]` with pointer advancing past the last granted master.",
      spec: "Inputs : clk, rst_n, req[3:0], gnt_ack\nOutputs: gnt[3:0] (one-hot0)\nGuarantee: Bounded wait <= N-1 grants per active requester.",
      svg: box("req[3:0] + mask", "Dual Prio Encoder", "gnt[3:0] + next_ptr"),
      rtlFile: "rr_arb4_uarch.sv",
      rtl: "module rr_arb4_uarch (input logic clk, rst_n, input logic [3:0] req, output logic [3:0] gnt);\n  logic [3:0] mask, mreq, raw_g, m_g;\n  assign mreq  = req & mask;\n  assign m_g   = mreq & (~mreq + 4'd1);\n  assign raw_g = req  & (~req  + 4'd1);\n  assign gnt   = (|mreq) ? m_g : raw_g;\n  always_ff @(posedge clk or negedge rst_n)\n    if (!rst_n) mask <= 4'b1111;\n    else if (|gnt) mask <= ~((gnt - 4'd1) | gnt);\nendmodule",
      extra: "<strong>Synthesis:</strong> Isolate-lowest-set-bit (`x & (~x+1)`) gives O(log N) prefix carry depth; register `gnt` if downstream muxing is on the critical path. <strong>Verif:</strong> Assert `$onehot0(gnt)` and bounded fairness cover.",
      mistakes: ["Updating `mask` when `req == 0` or during a stalled beat without checking `gnt_ack`."],
      iq: ["How do you extend RR arbitration to Weighted Round-Robin (WRR)?"],
      related: [["Challenge #10 RR Arb", "challenges.html?ch=c10_rr_arb"]]
    },
    {
      id: "uarch_fifo", group: "core", badge: "IP #2", level: "Intermediate", est: "15 min",
      title: "2. Synchronous & Async FIFO",
      summary: "Elastic buffering decoupling burst producers from consumers; single-clock uses binary counters/occupancy, dual-clock uses registered Gray pointers + 2-FF synchronizers + SRAM array.",
      spec: "Inputs : wclk/wrst_n/wr_en/wdata, rclk/rrst_n/rd_en\nOutputs: wfull, rdata, rempty (plus almost_full/almost_empty)\nDepth  : 2^N for standard Gray wraparound.",
      svg: box("wptr_gray (wclk)", "DP SRAM + 2-FF Sync", "rptr_gray (rclk)"),
      extra: "<strong>Timing:</strong> Constrain Gray CDC paths with `max_delay < min(T_wclk, T_rclk)` and bus skew bound. <strong>Corner cases:</strong> Simultaneous wr+rd, wraparound, reset release skew, back-to-back full↔empty. <strong>Synthesis:</strong> No reset on data array; keep `ASYNC_REG`/`dont_touch` on sync flops.",
      mistakes: ["Leaving Gray encoder combinational before 2-FF sync.", "Swapping `rq2_wptr` and `wq2_rptr` in EMPTY/FULL comparisons."],
      iq: ["How do you compute exact FIFO depth from burst size, write rate, and read rate?"],
      related: [["CDC Studio", "cdc.html"], ["Challenge #38 Gray Ptr", "challenges.html?ch=c38_async_fifo_ptr"]]
    },
    {
      id: "uarch_regfile", group: "core", badge: "IP #3", level: "Intermediate", est: "12 min",
      title: "3. Multi-Port Register File",
      summary: "Low-latency multi-read/single-write storage (e.g., RV32I 32×32 2R1W with `x0` hardwired to `0`).",
      spec: "Ports: 2R (rs1, rs2 -> rdata1, rdata2) + 1W (we, rd, wdata)\nRule : Writes to index 0 are silently dropped; reads of 0 return 0.",
      svg: box("rs1/rs2 Decode", "31 x 32b Flop Bank", "WB Bypass + rdata1/2"),
      extra: "<strong>Synthesis:</strong> ASIC uses flop arrays + ICG per register or compiled multi-port RF macro; avoid async reset on unused entries if area-bound. <strong>Verif:</strong> Random R/W + simultaneous W/R to same index + write-to-0 invariance.",
      iq: ["Why are 2R1W register files implemented with flops or custom RF compilers instead of 1P SRAM?"],
      related: [["Challenge #37 Regfile", "challenges.html?ch=c37_regfile"]]
    },
    {
      id: "uarch_dma", group: "soc", badge: "IP #4", level: "Advanced", est: "20 min",
      title: "4. Scatter-Gather DMA Controller",
      summary: "Autonomous engine moving blocks between peripherals and memory via AXI4 bursts with APB CSR programming, freeing the CPU from per-word copying.",
      regMap: "0x00 CTRL   [0]=START(W1P) [1]=IRQ_EN [2]=SG_MODE\n0x04 STATUS [0]=BUSY [1]=DONE(W1C) [2]=ERR(W1C)\n0x08 SRC_ADDR (32b) | 0x0C DST_ADDR (32b)\n0x10 XFER_LEN (bytes) | 0x14 DESC_PTR (linked list)",
      svg: box("APB CSR + SG Fetch", "AR/R -> FIFO -> AW/W", "BResp + IRQ(W1C)"),
      extra: "<strong>FSM:</strong> `IDLE → DESC_FETCH → RD_REQ → WR_DRAIN → DONE → IDLE`. <strong>Corner cases:</strong> 4KB AXI boundary split, unaligned start/end `WSTRB`, `SLVERR`/`DECERR` abort, zero-length transfer.",
      mistakes: ["Issuing a single AXI burst crossing a 4KB boundary.", "Leaving `DONE` un-clearable (sticky without W1C)."],
      iq: ["How do you size the internal DMA data FIFO to hide memory read latency?"],
      related: [["Real-Time Projects", "real-time-projects.html"]]
    },
    {
      id: "uarch_irq", group: "soc", badge: "IP #5", level: "Intermediate", est: "15 min",
      title: "5. Interrupt Controller (PLIC-Lite / W1C)",
      summary: "Aggregates level/edge interrupt sources with edge detection, sticky W1C pending registers, per-source enable masks, and priority arbitration feeding CPU `irq_out`.",
      regMap: "0x00 PENDING (W1C) | 0x04 ENABLE (RW)\n0x08 EDGE_CFG (0=lvl, 1=edge) | 0x0C CLAIM_ID (RO)",
      svg: box("Sync + Edge Det", "PENDING(W1C) & ENABLE", "Prio Arb -> irq_out"),
      extra: "<strong>Corner case:</strong> Same-cycle HW set (`irq_set`) AND SW clear (`w1c`) — HW set MUST win so an interrupt event is never silently lost!",
      mistakes: ["Giving W1C higher priority than simultaneous hardware assertion."],
      iq: ["Explain W1C race handling when hardware pulse coincides with CPU write-1-to-clear."],
      related: [["Challenge #16 IRQ W1C", "challenges.html?ch=c16_irq"]]
    },
    {
      id: "uarch_pkt_sched", group: "soc", badge: "IP #6", level: "Advanced", est: "18 min",
      title: "6. QoS Packet Scheduler (SP + DRR)",
      summary: "Arbitrates multiple ingress packet queues into a shared egress port combining Strict Priority (for latency-sensitive traffic) with Deficit Round-Robin (for fair bandwidth sharing).",
      svg: box("Ingress VOQ[0..3]", "SP / DRR Token Picker", "Egress AXIS Port"),
      extra: "<strong>Datapath:</strong> Holds queue selection locked until `tvalid && tready && tlast` so packets are never interleaved mid-frame! <strong>Corner cases:</strong> Empty queues, back-to-back single-beat packets, deficit counter overflow clamp.",
      mistakes: ["Re-arbitrating mid-packet instead of waiting for `tlast` handshake."],
      iq: ["Compare WRR vs DRR when packet sizes vary from 64B to 9000B."]
    },
    {
      id: "uarch_mem_ctrl", group: "mem", badge: "IP #7", level: "Advanced", est: "20 min",
      title: "7. Memory Controller (DDR/SRAM Scheduler)",
      summary: "Translates AXI reads/writes into DRAM commands (`ACT`, `RD`, `WR`, `PRE`, `REF`), tracking open rows per bank and enforcing `tRCD`, `tRP`, `tCAS`, `tFAW`, and periodic `tREFI` refresh timers.",
      svg: box("AXI Queue + Addr Map", "Bank FSMs + Timing Cnt", "DFI CMD/DQ PHY"),
      extra: "<strong>Key optimization:</strong> Row-hit (FR-FCFS) scheduling avoids `PRE+ACT` penalties; anti-starvation age counters prevent older row-miss requests from waiting forever. <strong>Synthesis:</strong> Separate command timing counters per bank for modularity.",
      mistakes: ["Letting periodic `REF` starve behind continuous streaming reads (data retention loss!)."],
      iq: ["Why does DRAM address mapping often place bank bits above row-buffer column bits?"]
    },
    {
      id: "uarch_cache_ctrl", group: "mem", badge: "IP #8", level: "Expert", est: "22 min",
      title: "8. L1 Set-Associative Cache Controller",
      summary: "Manages tag lookup, valid/dirty bits, LRU/PLRU replacement, write-back eviction, and MSHR/refill FSM over an AXI/memory bus.",
      svg: box("Addr[Tag|Idx|Off]", "Tag/Data SRAM + Hit", "Miss FSM / Evict WB"),
      extra: "<strong>FSM:</strong> `IDLE → LOOKUP → (HIT: RESP) / (MISS & DIRTY: WRITEBACK → REFILL → UPDATE → RESP)`. <strong>Corner cases:</strong> Critical-word-first refill, uncached/MMIO bypass, flush/invalidate coherency.",
      mistakes: ["Using async reset on Tag/Data SRAMs instead of invalidating valid bits via a sweep FSM."],
      iq: ["Compare Write-Through vs Write-Back, and VIPT vs PIPT aliasing constraints."]
    },
    {
      id: "uarch_axi_xbar", group: "mem", badge: "IP #9", level: "Advanced", est: "20 min",
      title: "9. Configurable AXI Crossbar Interconnect",
      summary: "M×N non-blocking address-decoded fabric routing independent `AW/W/B/AR/R` channels with per-slave arbitration, skid/register slices for timing closure, and default `DECERR` slave.",
      svg: box("M0..Mm (Skid Slice)", "Addr Dec + RR Arb", "S0..Sn + DECERR"),
      extra: "<strong>Ordering invariant:</strong> Store `AW` slave destination in a per-master write-routing FIFO so `W` beats follow `AW` order cleanly (AXI4 forbids `W` interleaving). Tag `B/R` IDs with master-ID prefix for response demux.",
      mistakes: ["Allowing `sel_s0`/`sel_s1` to assert when no master is requesting.", "Omitting a default slave for unmapped address holes (hangs bus!)."],
      iq: ["How does a crossbar route `B`/`R` responses back to the originating master without hanging?"],
      related: [["AMBA Protocols", "protocols.html"], ["Challenge #18 Xbar", "challenges.html?ch=c18_xbar"]]
    },
    {
      id: "uarch_retry_engine", group: "link", badge: "IP #10", level: "Advanced", est: "18 min",
      title: "10. Go-Back-N Retry / Replay Engine",
      summary: "Buffers outbound packets/flits indexed by sequence number until acknowledged; replays strictly in-order from `oldest_unacked` on NAK or replay timeout.",
      svg: box("TX Seq + Replay RAM", "ACK/NAK + Timer FSM", "RX Dup Filter"),
      extra: "<strong>Sizing:</strong> `Depth >= ceil(RTT_ns * Flits_per_ns)` plus pipeline margin. <strong>Corner cases:</strong> Sequence wraparound (modular arithmetic), lost ACK duplicate drop, retry limit escalation.",
      iq: ["Compare Go-Back-N vs Selective Repeat replay complexity and buffering."],
      related: [["UCIe Lab", "ucie-lab.html?id=ucie_retry"], ["Challenge #40 Retry", "challenges.html?ch=c40_retry_ctrl"]]
    },
    {
      id: "uarch_crc_engine", group: "link", badge: "IP #11", level: "Intermediate", est: "15 min",
      title: "11. Parallel CRC Engine (CRC-8/16/32)",
      summary: "Single-cycle byte/word-parallel LFSR XOR matrix computing IEEE 802.3 CRC-32 (`0xEDB88320` reflected) or CRC-16-CCITT (`0x1021`) at full bus throughput.",
      svg: box("Prev CRC ^ Data", "GF(2) XOR Tree (8-step)", "Next CRC + Final ~"),
      extra: "<strong>Verification:</strong> Always verify against golden vectors — e.g., IEEE 802.3 CRC-32 of ASCII `'123456789'` = `0xCBF43926` (init `0xFFFFFFFF`, final bitwise invert `~crc`). <strong>Synthesis:</strong> Pipelining wide 512b CRC cuts XOR tree depth cleanly.",
      mistakes: ["Dropping upper input bytes or applying non-reflected shifts to a reflected polynomial."],
      iq: ["Why is a parallel CRC a pure linear XOR network over GF(2)?"],
      related: [["Real-Time Projects", "real-time-projects.html"]]
    },
    {
      id: "uarch_ucie_adapter", group: "link", badge: "IP #12", level: "Expert", est: "22 min",
      title: "12. UCIe D2D Adapter Subsystems",
      summary: "Integrates Protocol Arb/Mux (FDI), 256B Flit Packer, Parallel CRC Engine, Replay Buffer, Sideband Message Bridge, and Link State Machine driving the PHY over RDI.",
      svg: box("FDI Stack Arb/Mux", "CRC + Replay + LSM", "RDI -> LogPHY/SB"),
      regMap: "0x00 ADAP_CTRL [0]=LINK_EN [1]=RETRAIN_REQ\n0x04 ADAP_STS  [3:0]=LSM_STATE [4]=ACTIVE [5]=ERR\n0x08 REPLAY_CNT (RO) | 0x0C CRC_ERR_CNT (W1C)",
      extra: "<strong>Corner cases:</strong> Mid-traffic retrain stall/flush, spare-lane remap status, L1/L2 low-power wake latency vs credit return. <strong>Synthesis:</strong> Keep FDI/RDI skid slices on clock boundaries to close high-frequency timing cleanly.",
      iq: ["Walk through what happens inside the D2D Adapter from a single bit flip on a mainband lane to full recovery."],
      related: [["UCIe Lab", "ucie-lab.html"]]
    }
  ];
  window.SilogenixAcademy.init({ title: "Microarchitecture Studio", badge: "uArch Studio", storageKey: "sgx_uarch_studio_v1", groups, items });
})();
