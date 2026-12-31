/* Silogenix UCIe Die-to-Die & Serial Protocols Lab — 18 Engineering Topics */
(function () {
  "use strict";
  const groups = [
    { id: "arch", title: "1. UCIe Architecture & Layers (1–4)", open: true },
    { id: "link", title: "2. Flits, CRC, Retry & Flow Control (5–9)", open: true },
    { id: "ops", title: "3. Link Init, Training & Recovery (10–15)", open: false },
    { id: "serial", title: "4. Serial Protocols (SPI / I2C / UART) (16–18)", open: false }
  ];
  const stackSvg = `<svg viewBox="0 0 600 135" width="100%" style="font-family:var(--mono);"><rect x="18" y="18" width="150" height="96" rx="8" fill="#111D2E" stroke="#22C5E5"/><text x="93" y="54" fill="#22C5E5" font-size="11" font-weight="700" text-anchor="middle">Protocol Layer</text><text x="93" y="74" fill="#9AAABD" font-size="8.5" text-anchor="middle">PCIe / CXL / Streaming</text><line x1="168" y1="66" x2="218" y2="66" stroke="#22C5E5" stroke-width="2"/><text x="193" y="58" fill="#22C5E5" font-size="8" text-anchor="middle">FDI</text><rect x="218" y="18" width="164" height="96" rx="8" fill="#17263A" stroke="#F5B942"/><text x="300" y="50" fill="#F5B942" font-size="11" font-weight="700" text-anchor="middle">D2D Adapter</text><text x="300" y="70" fill="#9AAABD" font-size="8.5" text-anchor="middle">CRC &bull; Retry &bull; Arb/Mux</text><text x="300" y="88" fill="#9AAABD" font-size="8" text-anchor="middle">Link State Machine</text><line x1="382" y1="66" x2="432" y2="66" stroke="#00FF66" stroke-width="2"/><text x="407" y="58" fill="#00FF66" font-size="8" text-anchor="middle">RDI</text><rect x="432" y="18" width="150" height="96" rx="8" fill="#0D261C" stroke="#00FF66"/><text x="507" y="50" fill="#00FF66" font-size="11" font-weight="700" text-anchor="middle">Physical Layer</text><text x="507" y="70" fill="#9AAABD" font-size="8.5" text-anchor="middle">LogPHY + ElecPHY</text><text x="507" y="88" fill="#9AAABD" font-size="8" text-anchor="middle">Mainband + Sideband</text></svg>`;
  const items = [
    {
      id: "ucie_arch", group: "arch", badge: "UCIe Flagship", level: "Advanced", est: "12 min",
      title: "1. UCIe Architecture Overview",
      summary: "Universal Chiplet Interconnect Express (UCIe) standardizes high-bandwidth, low-energy, ultra-low-latency die-to-die links between chiplets on Standard (2D organic substrate) or Advanced (2.5D EMIB/CoWoS interposer) packages.",
      svgTitle: "UCIe 3-Layer Stack & Standard Interfaces (FDI / RDI)", svg: stackSvg,
      body: "<ul><li><strong>Protocol Layer:</strong> Native PCIe, CXL, or raw Streaming protocols mapped cleanly into UCIe Flits.</li><li><strong>Die-to-Die (D2D) Adapter:</strong> Reliability hub providing CRC, ACK/NAK Retry, Link State Machine, and multi-stack Arb/Mux.</li><li><strong>Physical Layer (PHY):</strong> Logical PHY (framing, scrambling, lane repair, LTSSM) + Electrical PHY (bumps, clock forwarding, TX/RX lanes).</li><li><strong>Key KPIs:</strong> Sub-2 ns link latency, pJ/bit energy efficiency (~0.25–0.5 pJ/bit), shoreline bandwidth density (GB/s/mm).</li></ul>",
      mistakes: ["Confusing FDI (Flit-Aware D2D Interface, Protocol↔Adapter) with RDI (Raw D2D Interface, Adapter↔PHY)."],
      iq: ["Why does UCIe use forwarded clocks instead of SerDes CDR on-package?"],
      related: [["AMBA Protocols", "protocols.html"], ["uArch Studio", "uarch-studio.html?id=uarch_ucie_adapter"]]
    },
    {
      id: "ucie_d2d_comm", group: "arch", badge: "UCIe", level: "Advanced", est: "10 min",
      title: "2. Die-to-Die Communication Fundamentals",
      summary: "Short-reach package channels (<25 mm Standard, <2 mm Advanced) allow single-ended voltage-mode drivers, parallel forwarded clocks, and lightweight link protection versus long-reach SerDes.",
      body: "<p>Standard Package (SP) targets 16-lane modules at 4–32 GT/s with wide bump pitch (~100–130 µm); Advanced Package (AP) targets 64-lane modules with fine pitch (~25–55 µm) for massive shoreline density. Lane-to-lane redundancy (spare lanes + spare valid/clock) protects yield across multi-die packages.</p>",
      iq: ["Compare UCIe Standard Package vs Advanced Package bump pitch, reach, and lane count."],
      mistakes: ["Ignoring crosstalk and simultaneous switching noise (SSN) when routing dense parallel D2D buses."]
    },
    {
      id: "ucie_adapter", group: "arch", badge: "UCIe", level: "Advanced", est: "15 min",
      title: "3. D2D Adapter Architecture (FDI / RDI)",
      summary: "The Adapter decouples Protocol Layers from the PHY: it arbitrates stacked protocols, appends Link-Layer Flit Header/CRC, buffers transmitted flits for replay, and runs the Link State Machine (<code>Reset → Active → L1/L2 → Retrain</code>).",
      rtlFile: "ucie_adapter_arb.sv",
      rtl: "module ucie_adapter_arb (\n  input  logic clk, rst_n,\n  input  logic p0_vld, p1_vld, rdi_rdy,\n  output logic p0_rdy, p1_rdy, rdi_vld, sel_p1\n);\n  logic last_p1;\n  always_comb begin\n    sel_p1  = last_p1 ? !p0_vld && p1_vld : p1_vld;\n    rdi_vld = p0_vld || p1_vld;\n    p0_rdy  = rdi_rdy && p0_vld && !sel_p1;\n    p1_rdy  = rdi_rdy && p1_vld &&  sel_p1;\n  end\n  always_ff @(posedge clk or negedge rst_n)\n    if (!rst_n) last_p1 <= 1'b0;\n    else if (rdi_vld && rdi_rdy) last_p1 <= sel_p1;\nendmodule",
      mistakes: ["Dropping `pl_valid` before `lp_irdy && pl_trdy` handshake completes during a stall.", "Failing to flush/freeze FDI traffic cleanly before entering Retrain."],
      iq: ["What responsibilities live in the D2D Adapter vs the Logical PHY?"]
    },
    {
      id: "ucie_phy", group: "arch", badge: "UCIe", level: "Advanced", est: "12 min",
      title: "4. PHY Architecture (LogPHY & ElecPHY)",
      summary: "Logical PHY handles flit-to-lane striping, scrambling (EMI reduction), <code>VALID</code>/<code>TRACK</code> framing, and lane repair muxing; Electrical PHY implements single-ended TX/RX, impedance termination, forwarded differential clock, and always-on sideband I/O.",
      body: "<ul><li><strong>Mainband:</strong> High-speed unidirectional data lanes + forwarded differential clock (CKP/CKN) + VALID + TRACK (continuous skew/drift tracking).</li><li><strong>Sideband:</strong> Low-speed always-on 800 MHz (nominal) message bus carrying register accesses, training handshakes, error/status notifications, and power management.</li><li><strong>Redundancy:</strong> Spare data/clock/valid lanes remapped during link training if a micro-bump opens or shorts.</li></ul>",
      iq: ["Why does UCIe include a dedicated `TRACK` signal alongside forwarded clock?"]
    },
    {
      id: "ucie_flit", group: "link", badge: "UCIe", level: "Advanced", est: "12 min",
      title: "5. Flit Formats (68B / 256B Raw & Standard)",
      summary: "UCIe transports fixed-size Flow Control Units (Flits): <strong>68B</strong> (classic PCIe/CXL.io), <strong>256B Standard</strong> (with 2B header + payload + 16B CRC/FEC option), and <strong>Raw Mode</strong> (direct bypass of Adapter CRC/Retry).",
      spec: "256B Standard Flit Layout (Conceptual):\n[ Flit Header (2B): Flit Type | Seq/ACK | Stack ID ]\n[ Payload (236B–248B): TLP / CXL / Stream Data     ]\n[ CRC / Retry Check (2B–16B): Flit Integrity + FEC ]",
      mistakes: ["Misaligning byte lanes across multi-cycle RDI beats (e.g., 32B/64B RDI width carrying a 256B flit over 8/4 beats)."],
      iq: ["When would a SoC team choose Raw Mode vs 256B Flit Mode?"]
    },
    {
      id: "ucie_crc", group: "link", badge: "UCIe", level: "Advanced", est: "12 min",
      title: "6. CRC & Data Integrity Protection",
      summary: "Each link-protected flit carries a CRC computed across header + payload; on mismatch, the receiver drops/holds the corrupted flit, logs an error counter, and triggers a NAK/Replay request.",
      rtlFile: "ucie_flit_crc_chk.sv",
      rtl: "module ucie_flit_crc_chk (\n  input  logic [15:0] rx_crc, calc_crc,\n  input  logic        flit_vld,\n  output logic        crc_err, nak_req\n);\n  assign crc_err = flit_vld && (rx_crc != calc_crc);\n  assign nak_req = crc_err; // Escalate to Replay FSM\nendmodule",
      mistakes: ["Evaluating CRC mismatch against an unvalidated beat when `flit_vld == 0`.", "Updating replay sequence pointer on a CRC-corrupted flit!"],
      iq: ["Why is CRC often paired with Retry on-package instead of heavy FEC alone?"]
    },
    {
      id: "ucie_retry", group: "link", badge: "UCIe", level: "Advanced", est: "15 min",
      title: "7. Retry Mechanism & Replay Buffer",
      summary: "Every transmitted flit carrying payload is tagged with a sequence number and stored in the TX <strong>Replay Buffer</strong> until an ACK returns from the remote Adapter; on NAK or replay timeout, all unacknowledged flits are re-sent in order.",
      rtlFile: "ucie_replay_timer.sv",
      rtl: "module ucie_replay_timer #(parameter TO=8, MAX_R=3) (\n  input  logic clk, rst_n, unack_vld, ack_ok, nak_rx,\n  output logic replay_go, retrain_req\n);\n  logic [$clog2(TO):0] cnt; logic [2:0] retries;\n  always_ff @(posedge clk or negedge rst_n) begin\n    if (!rst_n) begin cnt<=0; retries<=0; replay_go<=0; retrain_req<=0; end\n    else begin\n      replay_go <= 1'b0;\n      if (!unack_vld || ack_ok) begin cnt<=0; retries<=0; end\n      else if (nak_rx || cnt == TO-1) begin\n        cnt <= 0;\n        if (retries == MAX_R) retrain_req <= 1'b1;\n        else begin replay_go <= 1'b1; retries <= retries + 1'b1; end\n      end else cnt <= cnt + 1'b1;\n    end\n  end\nendmodule",
      mistakes: ["Forgetting to suppress new FDI transmissions during active Replay (causes out-of-order flits!).", "Failing to deduplicate a retransmitted flit whose original ACK was lost."],
      iq: ["How do you size the UCIe Replay Buffer depth? (Round-trip latency × flit rate + margin.)"],
      related: [["Challenge #40 Retry", "challenges.html?ch=c40_retry_ctrl"]]
    },
    {
      id: "ucie_replay_behav", group: "link", badge: "UCIe", level: "Advanced", est: "10 min",
      title: "8. Replay Behavior & Duplicate Filtering",
      summary: "When the TX replays from `oldest_unacked_seq`, the RX compares each incoming flit's sequence number against `expected_seq`: exact match accepts & advances; lower (duplicate) drops & re-ACKs; higher triggers NAK.",
      waveTitle: "Illustrative Replay Sequence (Flit #2 Corrupted)",
      wave: { endTime: 70, signals: [{ name: "clk", width: 1 }, { name: "tx_seq", width: 4 }, { name: "crc_err", width: 1 }, { name: "nak_tx", width: 1 }, { name: "replay", width: 1 }], timeline: [{ time: 0, values: { clk: 0, tx_seq: 1, crc_err: 0, nak_tx: 0, replay: 0 } }, { time: 10, values: { clk: 1, tx_seq: 2, crc_err: 1, nak_tx: 0, replay: 0 } }, { time: 20, values: { clk: 0, tx_seq: 3, crc_err: 0, nak_tx: 1, replay: 0 } }, { time: 30, values: { clk: 1, tx_seq: 2, crc_err: 0, nak_tx: 0, replay: 1 } }, { time: 40, values: { clk: 0, tx_seq: 3, crc_err: 0, nak_tx: 0, replay: 1 } }, { time: 50, values: { clk: 1, tx_seq: 4, crc_err: 0, nak_tx: 0, replay: 0 } }] },
      mistakes: ["Re-sending only the single bad flit #2 without subsequent unacked flits in Go-Back-N replay."]
    },
    {
      id: "ucie_sideband", group: "link", badge: "UCIe", level: "Advanced", est: "10 min",
      title: "9. Sideband Communication & Flow Control",
      summary: "Sideband uses a packetized, always-on bidirectional clock/data pair (typically 800 MHz nominal, SDR) independent of mainband power states — carrying Link Training messages, CSR read/writes, error logs, and LinkMGMT/PM handshakes. Credit-based flow control ensures neither die overflows its receiver buffers.",
      body: "<ul><li><strong>Mainband Flow Control:</strong> Protocol/Adapter credits prevent TX from launching flits when RX lacks buffer space.</li><li><strong>Sideband Ordering:</strong> Register access completions and training messages rely on deterministic sideband credits to avoid deadlock during Link Init/PM.</li></ul>",
      iq: ["Why must the UCIe sideband operate independently of mainband training and power states?"]
    },
    {
      id: "ucie_link_init", group: "ops", badge: "UCIe LTSSM", level: "Advanced", est: "10 min",
      title: "10. Link Initialization (RESET → SBINIT)",
      summary: "At power-up, both dies hold mainband tri-stated/low-power, bring up the always-on sideband clock, exchange <code>SBINIT</code> out-of-reset patterns, and negotiate capabilities (speed, width, flit mode, package type) via sideband parameter exchanges.",
      iq: ["What happens if one chiplet comes out of reset slower than its partner during `SBINIT`?"]
    },
    {
      id: "ucie_training", group: "ops", badge: "UCIe LTSSM", level: "Advanced", est: "15 min",
      title: "11. Link Training (MBINIT → MBTRAIN → LINKINIT)",
      summary: "UCIe's Link Training and Status State Machine (LTSSM) progresses deterministically from sideband bring-up through mainband lane repair, clock centering, and deskew before asserting <code>ACTIVE</code>.",
      spec: "RESET -> SBINIT -> MBINIT (PARAM, CAL, REPAIRCLK, REPAIRVAL, REVERSALMB, REPAIRMB)\n      -> MBTRAIN (VALVREF, DATAVREF, SPEEDIDLE, TXSELFCAL, RXCLKCAL, VALTRAINCENTER, DATATRAINCENTER, LINKSPEED, REPAIR, RECAL)\n      -> LINKINIT -> ACTIVE   (Fault/Drift -> RETRAIN / TRAINERROR)",
      mistakes: ["Entering `ACTIVE` before `TRACK`/deskew completes (causes intermittent burst CRC errors under PVT drift)."],
      iq: ["What is the purpose of `REPAIRMB` and `REVERSALMB` in `MBINIT`?"]
    },
    {
      id: "ucie_runtime_test", group: "ops", badge: "UCIe", level: "Advanced", est: "10 min",
      title: "12. Runtime Link Testing & Health Monitoring",
      summary: "While in `ACTIVE` (or periodic recalibration), UCIe supports eye-margin/ber monitoring, PRBS/LFSR test patterns, error-rate thresholds, and sideband telemetry registers to detect aging or thermal bump degradation before silent data corruption occurs.",
      iq: ["How do runtime `TRACK` drift compensation and error counters prevent silent link failures?"]
    },
    {
      id: "ucie_error_handling", group: "ops", badge: "UCIe", level: "Advanced", est: "12 min",
      title: "13. Error Handling & Classification",
      summary: "Errors classify into <strong>Correctable</strong> (single flit CRC error recovered by Replay), <strong>Non-Fatal Uncorrectable</strong> (repeated replay exhaustion triggering link Retrain), and <strong>Fatal</strong> (persistent training failure or unrecoverable framing loss triggering containment/reset).",
      mistakes: ["Silently clearing sticky error counters on read instead of W1C (loses debug visibility)."],
      iq: ["How should a UCIe Adapter escalate persistent CRC errors? (Replay → Retrain → Degrade width/speed → Fatal/Interrupt.)"]
    },
    {
      id: "ucie_recovery", group: "ops", badge: "UCIe", level: "Advanced", est: "12 min",
      title: "14. Recovery & Retraining",
      summary: "When Replay exceeds its retry limit or RX detects severe lane skew, the Adapter stalls new FDI traffic, requests <code>Retrain</code> via RDI/sideband, re-centers RX clock/Vref in <code>MBTRAIN</code> (optionally stepping down speed or disabling a faulty lane), and resumes from the Replay Buffer with zero lost flits.",
      iq: ["How do you verify zero flit loss across an injected mid-traffic Retrain?"]
    },
    {
      id: "ucie_debug", group: "ops", badge: "UCIe Debug", level: "Expert", est: "15 min",
      title: "15. Practical UCIe Debugging Scenarios",
      summary: "Systematic triage checklist for real silicon/simulation failures across FDI, RDI, Sideband, and PHY.",
      body: "<ul><li><strong>Stuck in SBINIT:</strong> Check sideband clock polarity/toggle, reset release sequence, and pin-swap/lane-reversal config.</li><li><strong>CRC errors on every 1st flit after idle:</strong> Inspect `WAKE`/clock-gating exit timing and `VALID` setup margin to forwarded clock.</li><li><strong>Replay loop without recovery:</strong> Check whether TX sequence counter wrapped without draining old entries or RX stuck sending stale ACK.</li><li><strong>Intermittent lane failures at hot corner:</strong> Check `TRACK` deskew update interval, IR drop on bump ring, and spare-lane repair mask.</li></ul>",
      exercise: "Trace a scenario where lane 7 has a bad bump: document which LTSSM state flags it, how `REPAIRMB` remaps to a spare lane, and what status CSR confirms repair."
    },
    {
      id: "serial_spi", group: "serial", badge: "Serial", level: "Intermediate", est: "10 min",
      title: "16. SPI Protocol (Modes 0–3, Timing & Debug)",
      summary: "Full-duplex synchronous 4-wire bus (<code>SCLK, CS_N, MOSI, MISO</code>). Mode is defined by <code>CPOL</code> (idle clock polarity) and <code>CPHA</code> (0 = sample on leading edge, 1 = sample on trailing edge).",
      spec: "Mode 0: CPOL=0, CPHA=0 (sample ↑, shift ↓)  |  Mode 1: CPOL=0, CPHA=1 (shift ↑, sample ↓)\nMode 2: CPOL=1, CPHA=0 (sample ↓, shift ↑)  |  Mode 3: CPOL=1, CPHA=1 (shift ↓, sample ↑)",
      mistakes: ["Updating `MOSI` on the same edge the slave samples (Mode-0 setup/hold violation).", "Deasserting `CS_N` before the final `SCLK` edge finishes."],
      iq: ["How do you synchronize `CS_N` and `MISO` inside an SPI slave running on a faster system clock?"],
      related: [["Challenge #39 SPI Shift", "challenges.html?ch=c39_spi_shift"]]
    },
    {
      id: "serial_i2c", group: "serial", badge: "Serial", level: "Intermediate", est: "10 min",
      title: "17. I2C Protocol (Open-Drain, START/STOP & Debug)",
      summary: "2-wire multi-master/multi-slave open-drain bus (<code>SCL, SDA</code> with pull-ups). START = SDA ↓ while SCL=1; STOP = SDA ↑ while SCL=1; data changes strictly while SCL=0.",
      mistakes: ["Driving `1'b1` actively instead of open-drain high-Z (`sda_oe ? 1'b0 : 1'bz` — shorts bus!).", "Comparing 8-bit frame (addr+R/W) against a 7-bit `SLAVE_ADDR`.", "Missing glitch filtering (<50 ns spikes) on `SCL`/`SDA`."],
      iq: ["Explain I2C clock stretching and multi-master wired-AND arbitration."]
    },
    {
      id: "serial_uart", group: "serial", badge: "Serial", level: "Intermediate", est: "10 min",
      title: "18. UART Protocol (8N1 Framing, Oversampling & Debug)",
      summary: "Asynchronous point-to-point serial link: idle HIGH, 1 START bit (0), 8 data bits LSB-first, optional parity bit, 1–2 STOP bits (1). Receivers typically oversample at 16× baud rate and sample at mid-bit (tick 7/8).",
      mistakes: ["Forgetting to synchronize async `RX` with a 2-FF CDC synchronizer (metastability!).", "Dropping `busy` on the start of the stop bit (truncates stop bit on back-to-back writes)."],
      iq: ["What maximum baud-rate frequency mismatch (%) can 10-bit 8N1 UART tolerate? (~±2–4.5% depending on oversampling.)"],
      related: [["Real-Time Projects", "real-time-projects.html"]]
    }
  ];
  window.SilogenixAcademy.init({ title: "UCIe & Serial Protocols", badge: "Protocol Lab", storageKey: "sgx_ucie_lab_v1", groups, items });
})();
