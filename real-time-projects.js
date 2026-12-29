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
      rtl: "module uart_tx #(parameter DIV=868) (input wire clk, rst_n, start,\n  input wire [7:0] data, output reg tx, busy);\n  reg [9:0] sh; reg [15:0] cnt; reg [3:0] bits;\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin tx<=1; busy<=0; cnt<=0; bits<=0; sh<=10'h3FF; end\n    else if (!busy && start) begin sh<={1'b1,data,1'b0}; busy<=1; cnt<=0; bits<=0; end\n    else if (busy) begin\n      if (cnt==DIV-1) begin cnt<=0; tx<=sh[0]; sh<={1'b1,sh[9:1]};\n        bits<=bits+1; if (bits==9) begin busy<=0; tx<=1; end end\n      else cnt<=cnt+1;\n    end\nendmodule",
      tb: "Loopback UART TX→RX at two baud rates; SPI slave model per mode; I2C slave ACK/NACK; APB protocol checker (setup/access phases).",
      pitfalls: ["I2C SDA driven push-pull instead of open-drain", "SPI sample edge off by half cycle", "Baud divisor rounding error budget"],
      links: [["basic-ips.html","Basic IPs"],["protocols.html","Protocol Studio"],["lint.html","Lint"]] },
    { id: "riscv-timer-irq", title: "RISC-V Timer & Interrupt Controller", domain: "CPU / SoC", level: "L3", duration: "1 week",
      scenario: "An embedded RISC-V core needs a CLINT-style machine timer and external interrupt routing for an RTOS tick and peripheral events.",
      spec: "64-bit mtime/mtimecmp, MTIP generation, 16-source priority interrupt controller with mask/claim/complete, CSR-visible registers.",
      blocks: ["mtime counter", "Compare + MTIP", "Pending/mask registers", "Priority encoder", "Claim/complete handshake"],
      signals: ["clk, rst_n", "mmio addr/wdata/rdata", "irq_src[15:0]", "mtip, meip, irq_id[3:0]"],
      skills: ["CSR/MMIO design", "priority arbitration", "level vs edge interrupts"],
      rtl: "module mtimer (input wire clk, rst_n, wr_en,\n  input wire [63:0] cmp_in, output wire mtip);\n  reg [63:0] mtime, mtimecmp;\n  assign mtip = (mtime >= mtimecmp);\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin mtime<=0; mtimecmp<=64'hFFFF_FFFF_FFFF_FFFF; end\n    else begin mtime <= mtime + 1; if (wr_en) mtimecmp <= cmp_in; end\nendmodule // write mtimecmp high word first to avoid spurious MTIP (document in spec)",
      tb: "Tick at exact compare value; interrupt priority when multiple sources fire; claim clears pending; mask blocks delivery; mtimecmp update race.",
      pitfalls: ["Spurious interrupt during 32-bit halves update of 64-bit compare", "Lost edge interrupt while masked", "Priority inversion on claim"],
      links: [["verilog-play.html","RTL Workbench"],["judge.html","Judge"],["interview.html","Interview Prep"]] },
    { id: "image-line-buffer", title: "Image Line-Buffer & 3×3 Filter Pipeline", domain: "DSP / Imaging", level: "L4", duration: "2 weeks",
      scenario: "A drone camera pipeline applies a 3×3 sharpening filter to 1080p video in real time without storing full frames on chip.",
      spec: "Two line buffers (1920×8), sliding 3×3 window, signed kernel coefficients, valid/ready streaming, border replication policy.",
      blocks: ["Line buffer RAM ×2", "Window register array", "MAC tree", "Saturation/clamp", "Stream control"],
      signals: ["clk, rst_n", "s_valid/s_ready, s_data[7:0], s_sof, s_eol", "m_valid/m_ready, m_data[7:0]"],
      skills: ["Streaming datapaths", "SRAM inference", "fixed-point arithmetic", "throughput analysis"],
      rtl: "module mac3x3 (input wire clk, input wire signed [7:0] p0,p1,p2,p3,p4,p5,p6,p7,p8,\n  output reg [7:0] y);\n  wire signed [12:0] acc = -p0 - p1 - p2 - p3 + (p4<<<3) + p4 - p5 - p6 - p7 - p8; // sharpen: 9*center - neighbours (educational)\n  always @(posedge clk)\n    y <= (acc < 0) ? 8'd0 : (acc > 255) ? 8'd255 : acc[7:0];\nendmodule",
      tb: "Golden-model image in Python-style arrays in TB; impulse/step patterns; backpressure stalls mid-line; first/last line border behaviour.",
      pitfalls: ["Window misalignment by one pixel", "Unsigned/signed mix in MAC", "Line buffer read/write same address collision"],
      links: [["basic-ips.html","Basic IPs"],["synthesis.html","Synthesis"],["timing.html","STA Lab"]] },
    { id: "eth-mac-fifo", title: "Ethernet MAC-Lite Packet FIFO", domain: "Networking", level: "L4", duration: "2–3 weeks",
      scenario: "An industrial gateway buffers Ethernet frames between a 125 MHz GMII PHY and a slower SoC bus, dropping oversized frames cleanly.",
      spec: "Store-and-forward packet FIFO, frame length tagging, CRC-32 check, drop-on-overflow of whole frame only, min/max frame enforcement.",
      blocks: ["GMII RX capture", "CRC-32 engine", "Packet FIFO + length queue", "Drop controller", "Bus read interface"],
      signals: ["rx_clk, rx_dv, rxd[7:0], rx_er", "clk, rd_en, dout, frame_len", "drop_count, irq"],
      skills: ["CRC computation", "packet buffering", "CDC between PHY and SoC clocks"],
      rtl: "module crc32_step (input wire [31:0] crc, input wire [7:0] data,\n  output wire [31:0] crc_next);\n  // Byte-parallel CRC-32 (IEEE 802.3 poly, reflected) — educational combinational step\n  wire [31:0] x = crc ^ {24'b0, data};\n  assign crc_next = {8'b0, x[31:8]} ^\n    (x[0] ? 32'hEDB88320 : 0) ^ (x[1] ? 32'h76DC4190 : 0) ^\n    (x[2] ? 32'h3B6E20C8 : 0) ^ (x[3] ? 32'h1DB71064 : 0);\nendmodule // verify against known vectors in TB before trusting (see pitfalls)",
      tb: "Known CRC vectors (e.g. '123456789' → 0xCBF43926 with init/final XOR), runt/jumbo frame drop, back-to-back frames, FIFO-full mid-frame.",
      pitfalls: ["CRC bit ordering / init / final XOR mismatch", "Partial frame leaking to reader on overflow", "Length queue desync from data FIFO"],
      links: [["cdc.html","CDC Lab"],["debug-arena.html","Debug Arena"],["verification.html","Verification Hub"]] },
    { id: "sensor-hub-lp", title: "Low-Power Sensor Hub with Clock Gating", domain: "Low Power", level: "L3", duration: "1–2 weeks",
      scenario: "A wearable sensor hub samples accelerometer data at 100 Hz but must sip power: blocks wake on events, gate clocks when idle, and retain state in sleep.",
      spec: "Always-on wakeup timer, per-block clock gating with glitch-free ICG cells, retention registers, isolation on power-gated outputs (UPF intent described, educational).",
      blocks: ["AON wakeup controller", "Clock-gate control", "Sensor sampler", "Retention flop bank", "Isolation cells"],
      signals: ["clk_32k, clk_sys, rst_n", "wake_event, sleep_req", "gate_en[3:0], iso_en, ret_save/restore"],
      skills: ["Clock gating", "power domains", "retention/isolation concepts", "activity-based power estimation (educational)"],
      rtl: "module icg (input wire clk, en, test_en, output wire gclk);\n  reg en_lat;\n  always @(negedge clk) en_lat <= en | test_en; // latch enable while clk low: glitch-free\n  assign gclk = clk & en_lat;\nendmodule",
      tb: "Enable toggling near clock edges (no glitch pulses), wake latency measurement, retention save/restore sequence, isolation during power-down.",
      pitfalls: ["Gating with combinational enable → clock glitches", "Forgetting test-mode override for scan", "Outputs floating into always-on logic without isolation"],
      links: [["power.html","Power Lab"],["asic-flow.html","ASIC Flow"],["lint.html","Lint"]] },
    { id: "sram-bist", title: "SRAM Controller-Lite with BIST", domain: "Memory / DFT", level: "L4", duration: "2 weeks",
      scenario: "A cache SRAM in a mobile SoC must self-test at boot with a March algorithm and report failing addresses to firmware before the CPU starts.",
      spec: "Single-port SRAM wrapper, March C- BIST engine, fail address capture, BISR spare-row remap (simplified), normal/BIST mode muxing.",
      blocks: ["SRAM macro wrapper", "March FSM", "Comparator + fail capture", "Mode mux", "Status registers"],
      signals: ["clk, rst_n", "req, we, addr, wdata, rdata, ready", "bist_start, bist_done, bist_fail, fail_addr"],
      skills: ["March algorithms", "DFT concepts", "memory timing", "FSM sequencing"],
      rtl: "module march_fsm #(parameter AW=10) (input wire clk, rst_n, start,\n  output reg [AW-1:0] addr, output reg we, done);\n  reg [2:0] phase; // 0: w0 up, 1: r0w1 up, 2: r1w0 up, 3: r0 down, 4: done\n  always @(posedge clk or negedge rst_n)\n    if (!rst_n) begin addr<=0; we<=0; done<=0; phase<=0; end\n    else if (start && !done) begin\n      we <= (phase==0 || phase==1 || phase==2);\n      if (addr == {AW{1'b1}}) begin addr<=0; phase<=phase+1;\n        if (phase==3) begin done<=1; we<=0; end end\n      else addr <= addr + 1;\n    end\nendmodule // educational skeleton: add read-compare + down-count phases per March C-",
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
      rtl: "module i2s_tx (input wire bck, rst_n, input wire [31:0] sample,\n  input wire load, output reg ws, sdata);\n  reg [31:0] sh; reg [5:0] bit_cnt;\n  always @(negedge bck or negedge rst_n)\n    if (!rst_n) begin ws<=0; sdata<=0; sh<=0; bit_cnt<=0; end\n    else begin\n      if (load && bit_cnt==0) sh <= sample;\n      sdata <= sh[31]; sh <= {sh[30:0], 1'b0};\n      bit_cnt <= bit_cnt + 1;\n      if (bit_cnt==31) begin bit_cnt<=0; ws <= ~ws; end\n    end\nendmodule // educational: align WS transition one BCK before MSB per I2S spec in full design",
      tb: "Capture sdata on BCK rising edge, reconstruct L/R samples; underrun inserts zeros not stale data; 44.1 vs 48 kHz divider ratios.",
      pitfalls: ["WS/MSB alignment off by one BCK (classic I2S bug)", "Jitter from non-integer clock division", "Channel swap L/R"],
      links: [["basic-ips.html","Basic IPs"],["verilog-play.html","RTL Workbench"],["judge.html","Judge"]] }
  ];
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
    function renderDetail(p) {
      var state = load();
      detail.innerHTML =
        '<p><a href="real-time-projects.html">&larr; All real-time projects</a></p>'+
        '<span class="tag green">'+esc(p.domain)+' &bull; '+p.level+' &bull; '+esc(p.duration)+'</span>'+
        '<h2>'+esc(p.title)+'</h2><h3>Real-world scenario</h3><p>'+esc(p.scenario)+'</p>'+
        '<h3>Specification summary</h3><p>'+esc(p.spec)+'</p>'+
        '<h3>Architecture blocks</h3><ul>'+p.blocks.map(function(b){return '<li>'+esc(b)+'</li>';}).join("")+'</ul>'+
        '<h3>Interface signals</h3><ul>'+p.signals.map(function(s){return '<li><code>'+esc(s)+'</code></li>';}).join("")+'</ul>'+
        '<h3>Milestones &amp; artifacts</h3><p><small>Synthesis/STA stages use educational models in this site — not professional EDA signoff.</small></p>'+
        p.milestones.map(function(m,i){
          var k=p.id+":"+i;
          return '<label class="rtp-milestone"><input type="checkbox" data-rtp-check="'+k+'"'+(state[k]?" checked":"")+' />'+
            '<span><strong>'+(i+1)+'. '+esc(m.title)+'</strong><br/><small>Input: <code>'+esc(m.input)+'</code> &rarr; Output: <code>'+esc(m.output)+'</code><br/>Validation: '+esc(m.validation)+'</small></span></label>';
        }).join("")+
        '<h3>Deliverables</h3><p>spec.md, architecture note, synthesizable RTL, self-checking testbench, lint/CDC notes, educational synthesis/STA notes, final report with waveforms and limitations.</p>'+
        '<h3>Starter RTL (synthesizable skeleton)</h3><pre class="rtp-code">'+esc(p.rtl)+'</pre>'+
        '<h3>Testbench checks</h3><p>'+esc(p.tb)+'</p>'+
        '<h3>Common pitfalls</h3><ul>'+p.pitfalls.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'+
        '<h3>Practice in existing workspaces</h3><p>'+p.links.map(function(l){return '<a class="btn btn-ghost btn-sm" href="'+l[0]+'">'+esc(l[1])+'</a>';}).join(" ")+'</p>';
      detail.querySelectorAll("[data-rtp-check]").forEach(function(cb){
        cb.addEventListener("change", function(){
          var s=load(); s[cb.getAttribute("data-rtp-check")]=cb.checked; save(s); renderSummary(s);
        });
      });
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
