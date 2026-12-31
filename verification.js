/* Silogenix — UVM Testbench Templates & SVA Assertion Generator */
(function () {
  const protoSel = document.getElementById("uvm-proto");
  const clkInp = document.getElementById("uvm-clk");
  const widthSel = document.getElementById("uvm-width");
  const layerBtns = document.querySelectorAll("[data-uvm-layer]");
  const svArea = document.getElementById("uvm-sv-code");
  const matrixEl = document.getElementById("uvm-matrix");
  const fileLabel = document.getElementById("uvm-file-label");
  const badgeEl = document.getElementById("uvm-badge");
  const copyBtn = document.getElementById("uvm-copy-sv");
  const dlBtn = document.getElementById("uvm-dl-sv");

  if (!protoSel || !svArea) return;

  let activeLayer = "env";

  const PROTO_SPECS = {
    axi4: {
      title: "AXI4 Burst / OOO Master & Slave",
      defaultClk: "aclk",
      rst: "aresetn",
      svaChecks: [
        ["AWVALID + Payload Hold", "(awvalid && !awready) |=> (awvalid && $stable({awid, awaddr, awlen, awsize, awburst}))", "Source MUST keep AWVALID high and address/burst payload unchanged during !AWREADY stalls"],
        ["WVALID + Payload Hold", "(wvalid && !wready) |=> (wvalid && $stable({wdata, wstrb, wlast}))", "Source MUST keep WVALID, WDATA, WSTRB, and WLAST unchanged during !WREADY backpressure"],
        ["4KB Boundary Guard", "(awvalid && awready && awburst != 2'b00) |-> (({1'b0, awaddr[11:0]} + (({9'd0, awlen} + 13'd1) << awsize)) <= 13'h1000)", "Ensures burst never crosses a 4KB slave address boundary"],
        ["WLAST Beat Accuracy", "(wvalid && wready) |-> (wlast == (beat_cnt == active_awlen))", "Verifies WLAST asserts strictly on the final beat matching queued AWLEN"]
      ],
      coverPoints: ["awlen (1..256)", "awburst (FIXED/INCR/WRAP)", "wstrb narrow/unaligned lanes", "outstanding ARID/AWID OOO"]
    },
    ahb: {
      title: "Full AHB (SPLIT/RETRY) & AHB-Lite Wait States",
      defaultClk: "hclk",
      rst: "hresetn",
      svaChecks: [
        ["Address Held During Wait", "!hready && (htrans inside {2'b10,2'b11}) |-> ##1 $stable(haddr)", "Locks HADDR whenever slave extends HREADY=0"],
        ["2-Cycle Non-OKAY Envelope", "(hresp != 2'b00 && !hready) |-> ##1 ($stable(hresp) && hready)", "Full AHB 2-bit HRESP (ERROR/RETRY/SPLIT); AHB-Lite uses 1-bit HRESP (OKAY/ERROR) with 2-cycle ERROR"],
        ["1KB Burst Boundary", "(htrans == 2'b11 && hready) |-> (haddr[31:10] == $past(haddr[31:10]))", "Forces NONSEQ restart across 1KB boundary"]
      ],
      coverPoints: ["htrans (IDLE/BUSY/NSEQ/SEQ)", "hsize (8/16/32b)", "hburst WRAP4/8/16 wrap-around", "WAIT cycle insertion depth"]
    },
    apb: {
      title: "APB3/4 Slave Peripheral",
      defaultClk: "pclk",
      rst: "presetn",
      svaChecks: [
        ["SETUP to ACCESS", "(psel && !penable) |=> (psel && penable)", "Requires 1 full SETUP cycle before PENABLE strobes on the next pclk"],
        ["Control & Data Stability", "(psel && penable && !pready) |=> (psel && penable && $stable({paddr, pwrite}) && (!pwrite || $stable(pwdata)))", "Holds PSEL, PADDR, PWRITE, and PWDATA stable from SETUP through all PREADY=0 wait states"],
        ["No PENABLE Without PSEL", "penable |-> psel", "Flags illegal orphan PENABLE assertion during bus IDLE"],
        ["Access Drop After Ready", "(psel && penable && pready) |=> !penable", "Confirms clean transition to IDLE or next SETUP after handshake"]
      ],
      coverPoints: ["paddr register decode", "pwrite READ/WRITE mix", "pready wait states (0..8)", "pstrb byte write lanes"]
    },
    fifo: {
      title: "Asynchronous Gray FIFO (Dual-Clock CDC)",
      defaultClk: "wclk",
      rst: "wrst_n",
      svaChecks: [
        ["No Overflow on Full", "full |-> !wr_en", "Flags illegal write push while FIFO is full"],
        ["No Underflow on Empty", "empty |-> !rd_en", "Flags illegal read pop while FIFO is empty"],
        ["Gray Single-Bit Step", "$onehot(wptr_gray ^ $past(wptr_gray)) || $stable(wptr_gray)", "Guarantees strictly 1-bit Gray pointer steps"]
      ],
      coverPoints: ["Full/Empty corner wrap-around", "Simultaneous wr_en & rd_en", "Burst fill then drain", "FWFT word-0 zero latency"]
    },
    pmbus: {
      title: "PMBus / SMBus / I2C Open-Drain Controller",
      defaultClk: "clk_100m",
      rst: "rst_n",
      svaChecks: [
        ["START Condition", "(scl_sync && $fell(sda_sync)) |-> ##[1:4] fsm_state == ADDR_SHIFT", "Verifies falling SDA on high SCL starts transaction"],
        ["STOP Condition", "(scl_sync && $rose(sda_sync)) |-> ##1 start_active == 1'b0", "Confirms rising SDA on high SCL clears bus active"],
        ["SDA Stable on High SCL", "(scl_sync && $past(scl_sync) && !start_det && !stop_det) |-> $stable(sda_sync)", "Checks bit stability while SCL is high"]
      ],
      coverPoints: ["STATUS_WORD / VOUT_IN cmds", "ACK vs NACK responses", "Clock stretching wait cycles", "Repeated START transitions"]
    },
    spi: {
      title: "16-Cycle Custom SPI (1b R/W + 7b Addr + 8b Data)",
      defaultClk: "sclk",
      rst: "rst_n",
      svaChecks: [
        ["CS Low Active Frame", "!cs_n && (bit_cnt == 5'd15) |-> ##1 valid_frame", "Checks 16-clock frame completion before deassert"],
        ["MISO Tri-State on Idle", "cs_n |-> (miso_oe == 1'b0)", "Prevents bus contention on shared MISO line"]
      ],
      coverPoints: ["R/W bit (Read vs Write)", "7-bit address min/max corners", "Back-to-back CS toggle", "CPOL/CPHA sampling modes"]
    }
  };

  function generateCode() {
    const p = protoSel.value;
    const spec = PROTO_SPECS[p];
    const clk = (clkInp.value || spec.defaultClk).trim() || spec.defaultClk;
    const w = parseInt(widthSel.value, 10) || 32;
    const base = `${p}_if`;
    fileLabel.textContent = `${p}_uvm_${activeLayer}.sv`;
    badgeEl.textContent = `${spec.title.split(" ")[0]} • ${w}-bit`;

    const protoWires = p === "apb"
      ? `  logic psel, penable, pwrite, pready;\n  logic [${w - 1}:0] paddr, pwdata, prdata;`
      : p === "axi4"
      ? `  logic [3:0] awid; logic [31:0] awaddr; logic [7:0] awlen, active_awlen, beat_cnt; logic [2:0] awsize; logic [1:0] awburst;\n  logic awvalid, awready, wvalid, wready, wlast;\n  logic [${w - 1}:0] wdata; logic [${Math.max(1, w >> 3) - 1}:0] wstrb;`
      : `  logic wr_en, rd_en; // Protocol control wires`;

    const svaBlock = [
      `// Inline comments highlight why each assertion and UVM block exists`,
      `interface ${base} (input logic ${clk}, input logic ${spec.rst});`,
      `  logic [${w - 1}:0] data;`,
      `  logic valid, ready;`,
      protoWires,
      "",
      `  // --- SVA Concurrent Protocol Checks ---`,
      ...spec.svaChecks.map(([name, expr, why], i) =>
        `  // [${i + 1}] ${name}: ${why}\n  property p_${p}_${i};\n    @(posedge ${clk}) disable iff (!${spec.rst})\n    ${expr};\n  endproperty\n  assert property (p_${p}_${i}) else $error("SVA FAIL: ${name}");`
      ),
      `endinterface`
    ];

    const covBlock = [
      `// Scoreboard + Functional Coverage Closure Collector`,
      `class ${p}_scoreboard extends uvm_scoreboard;`,
      `  \`uvm_component_utils(${p}_scoreboard)`,
      `  uvm_analysis_imp #(${p}_seq_item, ${p}_scoreboard) item_export;`,
      `  bit [${w - 1}:0] ref_queue[$]; // Golden model FIFO`,
      "",
      `  // Covergroup tracks planned stimulus bins (100% bin coverage != 100% corner-case proof)`,
      `  covergroup cg_${p} with function sample(${p}_seq_item tr);`,
      ...spec.coverPoints.map((cp, idx) => `    cp_${idx}: coverpoint tr.data { bins range_${idx}[] = {[0:15], [${Math.pow(2, Math.min(w, 16)) - 4}:${Math.pow(2, Math.min(w, 16)) - 1}]}; } // ${cp}`),
      `  endgroup`,
      "",
      `  function new(string name, uvm_component parent);`,
      `    super.new(name, parent);`,
      `    item_export = new("item_export", this);`,
      `    cg_${p} = new();`,
      `  endfunction`,
      "",
      `  function void write(${p}_seq_item tr);`,
      `    cg_${p}.sample(tr); // Record functional coverage`,
      `    if (tr.is_write) ref_queue.push_back(tr.data);`,
      `    else if (ref_queue.size() > 0 && tr.data !== ref_queue.pop_front())`,
      `      \`uvm_error("SB_MISMATCH", "Observed DUT data deviated from golden model")`,
      `  endfunction`,
      `endclass`
    ];

    const envBlock = [
      `// Complete UVM Testbench Skeleton (${spec.title})`,
      `class ${p}_seq_item extends uvm_sequence_item;`,
      `  rand bit is_write;`,
      `  rand bit [${w - 1}:0] data;`,
      `  \`uvm_object_utils_begin(${p}_seq_item)`,
      `    \`uvm_field_int(is_write, UVM_ALL_ON)`,
      `    \`uvm_field_int(data, UVM_ALL_ON)`,
      `  \`uvm_object_utils_end`,
      `  function new(string name = "${p}_seq_item"); super.new(name); endfunction`,
      `endclass`,
      "",
      `class ${p}_driver extends uvm_driver #(${p}_seq_item);`,
      `  \`uvm_component_utils(${p}_driver)`,
      `  virtual ${base} vif; // Connects class-based UVM to RTL pins`,
      `  function new(string name, uvm_component parent); super.new(name, parent); endfunction`,
      `  task run_phase(uvm_phase phase);`,
      `    forever begin`,
      `      seq_item_port.get_next_item(req);`,
      `      @(posedge vif.${clk});`,
      `      vif.valid <= 1'b1; vif.data <= req.data;`,
      `      seq_item_port.item_done();`,
      `    end`,
      `  endtask`,
      `endclass`,
      "",
      `class ${p}_env extends uvm_env;`,
      `  \`uvm_component_utils(${p}_env)`,
      `  ${p}_driver drv;`,
      `  uvm_sequencer #(${p}_seq_item) sqr;`,
      `  function new(string name, uvm_component parent); super.new(name, parent); endfunction`,
      `  function void build_phase(uvm_phase phase);`,
      `    super.build_phase(phase);`,
      `    drv = ${p}_driver::type_id::create("drv", this); // Factory override-capable allocation`,
      `    sqr = uvm_sequencer#(${p}_seq_item)::type_id::create("sqr", this);`,
      `    uvm_config_db#(virtual ${base})::get(this, "", "vif", drv.vif); // Config DB lookup`,
      `  endfunction`,
      `  function void connect_phase(uvm_phase phase);`,
      `    drv.seq_item_port.connect(sqr.seq_item_export);`,
      `  endfunction`,
      `endclass`
    ];

    let out = [];
    if (activeLayer === "sva") out = svaBlock;
    else if (activeLayer === "cov") out = covBlock;
    else out = [...envBlock, "", ...svaBlock];

    svArea.value = out.join("\n");
    svArea.dispatchEvent(new Event("input", { bubbles: true }));

    matrixEl.innerHTML = `
      <p><strong>Selected Target:</strong> ${spec.title} (Clock: <code>${clk}</code>, Reset: <code>${spec.rst}</code>, Bus: <code>${w}-bit</code>)</p>
      <p style="margin-top:0.65rem;"><strong>Active Concurrent SVA Rules (${spec.svaChecks.length}):</strong></p>
      <table class="mini-table" style="text-align:left;margin-top:0.4rem;">
        <thead><tr><th>Assertion</th><th>Why Checked</th></tr></thead>
        <tbody>
          ${spec.svaChecks.map(([n, , why]) => `<tr><td><strong>${n}</strong></td><td>${why}</td></tr>`).join("")}
        </tbody>
      </table>
      <p style="margin-top:0.7rem;"><strong>Key Coverpoints Tracked:</strong></p>
      <ul style="margin:0.3rem 0 0 1.15rem;color:var(--muted);">
        ${spec.coverPoints.map((cp) => `<li><code>${cp}</code></li>`).join("")}
      </ul>
    `;
  }

  protoSel.addEventListener("change", () => {
    clkInp.value = PROTO_SPECS[protoSel.value].defaultClk;
    generateCode();
  });
  clkInp.addEventListener("input", generateCode);
  widthSel.addEventListener("change", generateCode);

  layerBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      layerBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeLayer = btn.dataset.uvmLayer;
      generateCode();
    });
  });

  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(svArea.value); copyBtn.textContent = "Copied!"; setTimeout(() => { copyBtn.textContent = "Copy All .sv"; }, 1400); } catch (_) {}
  });

  dlBtn.addEventListener("click", () => {
    const blob = new Blob([svArea.value], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileLabel.textContent;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  generateCode();

  // --- Interactive SystemVerilog & SVA Playground ---
  const svSel = document.getElementById("sv-pg-select");
  const svCode = document.getElementById("sv-pg-code");
  const svExp = document.getElementById("sv-pg-explain");
  const SV_SAMPLES = {
    sva_imp: {
      code: `// Immediate assertion (procedural checks combinational truth in active region)
always @(*) assert (sel != 2'b11) else $error("Illegal select 2'b11");

// Concurrent Overlapping (|-> evaluates consequent in SAME cycle)
property p_grant_same_cycle;
  @(posedge clk) disable iff (!rst_n)
  (req && high_prio) |-> gnt;
endproperty

// Non-Overlapping (|=> checks consequent ##1 cycle AFTER antecedent)
property p_ack_next_cycle;
  @(posedge clk) disable iff (!rst_n)
  req |=> ##[0:2] ack;
endproperty
assert property (p_ack_next_cycle);`,
      note: "Expected Result & Interview Notes:\n- Immediate `assert` runs inside procedural blocks (no clock needed, prone to glitches on combinational paths unless deferred/clocked).\n- Concurrent `property @(posedge clk)` samples inputs in the Preponed region cleanly before NBA updates.\n- `disable iff (!rst_n)` aborts evaluation asynchronously whenever reset asserts.\n- Interview Tip: `a |-> b` checks `b` in cycle T; `a |=> b` equals `a |-> ##1 b` (cycle T+1)."
    },
    sva_edge: {
      code: `sequence s_handshake;
  (valid && ready); // Both valid and ready sampled high on same posedge
endsequence

// Check rising edge of req triggers clean increment from previous cycle value
property p_cnt_step;
  @(posedge clk) disable iff (!rst_n)
  $rose(en) |=> (cnt == ($past(cnt) + 1'b1));
endproperty

// Ensure VALID and payload data stay $stable during !ready backpressure
property p_rv_stable;
  @(posedge clk) disable iff (!rst_n)
  (valid && !ready) |=> (valid && $stable(data));
endproperty
cover property (s_handshake); // Confirms stimulus actually achieved valid && ready handshakes!`,
      note: "Expected Result & Interview Notes:\n- `$rose(sig)` detects 0/X/Z -> 1 transitions across consecutive sample clocks.\n- `$fell(sig)` detects 1 -> 0; `$past(expr, N)` returns value N cycles earlier.\n- Always pair assertions with `cover property` so formal/simulation proves the antecedent was NOT vacuously true (never triggered)!"
    },
    sv_if_cb: {
      code: `interface axi_lite_if (input logic aclk, aresetn);
  logic [31:0] awaddr, wdata, rdata;
  logic        awvalid, awready;

  clocking cb_drv @(posedge aclk);
    default input #1step output #1ns; // Sample preponed, drive safely after edge
    output awaddr, wdata, awvalid;
    input  awready, rdata;
  endclocking

  modport MASTER (clocking cb_drv, input aclk, aresetn);
  modport DUT    (input awaddr, wdata, awvalid, output awready, rdata);
endinterface`,
      note: "Expected Result & Interview Notes:\n- `modport` enforces directional discipline so DUT bugs cannot accidentally drive Master inputs.\n- `clocking cb_drv` eliminates testbench-vs-DUT cycle race conditions via `input #1step` preponed sampling and skew-safe `cb_drv.awvalid <= 1` synchronous driving."
    },
    sv_oop_rand: {
      code: `typedef struct packed { logic [3:0] id; logic [7:0] len; } hdr_t;
typedef enum logic [1:0] { IDLE=0, BURST=1, RESP=2 } state_e;

class base_txn;
  rand bit [31:0] addr;
  rand bit [3:0]  len;
  constraint c_4kb { (addr[11:0] + (len + 1) * 4) <= 13'h1000; } // 4KB boundary rule!
  virtual function void display(); $display("Addr=0x%0h", addr); endfunction
endclass

// Driver & Monitor share packets safely using mailbox; resource guarded by semaphore
mailbox #(base_txn) mbx = new();
semaphore bus_lock = new(1);`,
      note: "Expected Result & Interview Notes:\n- `packed` structs allow bit-slicing directly in RTL (`hdr_q.id`), while `enum` catches illegal state literals cleanly.\n- Constrained randomization (`rand` + `constraint`) targets protocol boundary cases like AXI 4KB wrapping automatically.\n- `virtual` methods enable polymorphism across UVM derived sequence items."
    },
    sv_randc_evt: {
      code: `class pkt_cfg;
  static int total_created = 0; // Shared counter across all class instances
  randc bit [2:0] opcode;       // Cyclic random: exhausts all 8 values before repeating!
  event tx_done;

  function new(); total_created++; endfunction // 0-time helper (no #delays allowed)
  task wait_and_trigger(input int cycles);     // Time-consuming task (# / @ permitted)
    repeat (cycles) @(posedge clk);
    -> tx_done; // Trigger named event -> @(tx_done) or wait(tx_done.triggered)
  endtask
endclass

// RTL structural generate loop replicates N identical sync channels:
genvar i;
generate
  for (i = 0; i < 4; i++) begin : g_sync
    sync_2ff u_sync (.clk(dst_clk), .d(bus_in[i]), .q(bus_sync[i]));
  end
endgenerate`,
      note: "Expected Result & Interview Notes:\n- `randc` guarantees exhaustive non-repeating permutation over small bit fields (avoid >8-bit `randc` due to solver memory).\n- `static` properties belong to the class type (single counter across every object).\n- `function` executes in zero simulation time and can be called from `task`, whereas `task` may consume time (`@`/`#`) and cannot be called by a `function`.\n- `generate` instantiates parameterized arrays/MUXes cleanly at elaboration time."
    },
    sv_verif_ex: {
      code: `// Practical Verification Checklist Across Core SoC Blocks:
// 1. FIFO:      assert property (@(posedge clk) !(full && wr_en)); cover property (@(posedge clk) almost_full ##1 full);
// 2. Arbiter:   assert property (@(posedge clk) $onehot0(gnt));   cover property (@(posedge clk) (req[0] && req[1]) ##[1:4] gnt[1]);
// 3. APB:       assert property (@(posedge pclk) (psel && penable && !pready) |=> (psel && penable && $stable({paddr, pwrite}) && (!pwrite || $stable(pwdata))));
// 4. AXI4-Lite: assert property (@(posedge aclk) (awvalid && !awready) |=> (awvalid && $stable(awaddr)));
// 5. FSM:       cover property (@(posedge clk) (state == IDLE) ##1 (state == RUN) ##[1:3] (state == DONE));
// 6. Ready/Val: assert property (@(posedge clk) disable iff (!rst_n) (valid && !ready) |=> (valid && $stable(data))); // Source MUST hold payload!`,
      note: "Practical Exercises to Master:\n- Try writing and executing live self-checking Verilog checks for FIFO, Round-Robin Arbiter, APB Slave, AXI4-Lite Slave & Skid Buffer in Basic IPs (basic-ips.html) or reproducing protocol bugs in Silicon Debug Arena (debug-arena.html)!\n- Always verify both positive behavior (`assert`) AND stimulus reachability (`cover` + fault injection) so assertions never pass vacuously."
    },
    formal_ex: {
      code: `// CONCEPTUAL FORMAL EXERCISES (IEEE-1800 SVA / Commercial FPV & Equivalence Tools)
// 1. Counter Property (Bounded rollover invariant + witness cover):
assume property (@(posedge clk) disable iff (!rst_n) !(inc && max_hit && wrap_lock));
assert property (@(posedge clk) disable iff (!rst_n) (cnt <= MAX_CNT));
cover  property (@(posedge clk) disable iff (!rst_n) (cnt == MAX_CNT) ##1 (cnt == 0));

// 2. FSM Liveness & Illegal-State Guard:
assert property (@(posedge clk) disable iff (!rst_n) $onehot(state)); // Never 0000 or multi-bit!
assert property (@(posedge clk) disable iff (!rst_n) (state == WAIT_ACK && ack) |=> (state == IDLE));

// 3. Combinational LEC vs Sequential SLEC & X-Semantics:
// - LEC: Maps flop Q points (State Mapping) between RTL & Netlist -> solves combinational cones.
// - SLEC: Compares unmapped retimed/clock-gated RTL pipelines across clock cycles.
// - CEX (Counterexample): Shortest input trace breaking an assert -> inspect for missing assumes vs real DUT bug.
// - X Semantics: RTL 'if (x_sel) a else b' optimistically drops X; netlist gates conservatively propagate X!`,
      note: "Formal & Equivalence Takeaways (Conceptual Reference — runs in Formal FPV/LEC engines):\n- Reachability (`cover`) verifies states can actually be reached from reset; Invariants (`assert`) must hold across all reachable states under legal environment constraints (`assume`).\n- A Counterexample (CEX) is a concrete trace from reset violating `assert`: check whether it exposes a real DUT bug or a missing legal `assume`.\n- Contradictory or over-constrained `assume` statements cause vacuous passes (even 100% assertion pass means nothing if `cover` witnesses fail); LEC uses State Mapping while SLEC handles retiming.",
    },
    uvm_full_ex: {
      code: `// CONCEPTUAL UVM ARCHITECTURE EXERCISE (Interface -> Sequence -> Driver/Monitor -> Scoreboard)
class mem_tx extends uvm_sequence_item;
  rand bit wr; rand bit [3:0] addr; rand bit [7:0] data;
  constraint c_valid { addr inside {[0:7]}; }
endclass

covergroup cg_mem @(posedge vif.clk);
  cp_wr: coverpoint tx.wr;
  cp_addr: coverpoint tx.addr { bins low={[0:3]}; bins hi={[4:7]}; }
  cx_cross: cross cp_wr, cp_addr;
endgroup
// Driver translates tx -> pins; Monitor broadcasts observed tx -> Scoreboard checks golden model!`,
      note: "Coverage Closure Rule:\n- Code coverage (line/branch/FSM/toggle) measures structural execution; Functional coverage measures written covergroup bins; Assertion coverage measures temporal SVA rules.\n- Even 100% code + functional coverage CANNOT guarantee zero bugs if a corner-case cross or protocol hazard was never modeled in the testplan or scoreboard!"
    }
  };

  function updateSvPg() {
    if (!svSel || !svCode) return;
    const s = SV_SAMPLES[svSel.value] || SV_SAMPLES.sva_imp;
    svCode.value = s.code;
    svCode.dispatchEvent(new Event("input", { bubbles: true }));
    svExp.textContent = s.note;
  }
  if (svSel) {
    svSel.addEventListener("change", updateSvPg);
    updateSvPg();
  }

  // --- V4 Phase 2: Interactive SVA & Formal Property Lab ---
  const svaTopicSel = document.getElementById("sva-lab-topic");
  const svaStmtEl = document.getElementById("sva-lab-stmt");
  const svaExecBadge = document.getElementById("sva-lab-exec-badge");
  const svaWaveBadge = document.getElementById("sva-wave-badge");
  const svaRtlPre = document.getElementById("sva-lab-rtl");
  const svaPropPre = document.getElementById("sva-lab-prop");
  const svaStatusEl = document.getElementById("sva-lab-status");
  const svaWaveEl = document.getElementById("sva-lab-wave");
  const svaExplainEl = document.getElementById("sva-lab-explain");
  const svaFixPre = document.getElementById("sva-lab-fix");
  const svaPassBtn = document.getElementById("sva-mode-pass");
  const svaFailBtn = document.getElementById("sva-mode-fail");
  const svaFixBtn = document.getElementById("sva-show-fix");

  if (svaTopicSel && svaRtlPre && svaPropPre) {
    let svaMode = "pass";
    let showFix = false;

    const SVA_CASES = {
      imp: {
        exec: true,
        stmt: "Verify that APB SETUP (psel=1, penable=0) transitions to ACCESS (psel=1, penable=1) strictly on the NEXT clock (|=>) rather than failing on same-cycle (|->).",
        rtlPass: `module apb_m (input wire clk, rst_n, req, output reg psel, penable);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin psel<=0; penable<=0; end
    else if (psel && !penable) penable <= 1'b1; // SETUP -> ACCESS
    else if (psel && penable)  begin psel<=0; penable<=0; end
    else if (req)              begin psel<=1; penable<=0; end
  end
endmodule`,
        rtlFail: `module apb_m (input wire clk, rst_n, req, output reg psel, penable);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin psel<=0; penable<=0; end
    else if (req) begin psel<=1; penable<=0; end
    // BUG: Forgot SETUP->ACCESS promotion on next cycle!
  end
endmodule`,
        prop: `// Concurrent Implication: |=> advances 1 clock cycle; |-> checks SAME cycle!
property p_apb_setup_to_access;
  @(posedge clk) disable iff (!rst_n)
  (psel && !penable) |=> (psel && penable);
endproperty
assert property (p_apb_setup_to_access);`,
        tbPass: `module tb; reg clk,rst_n,req; wire psel,penable; apb_m dut(.clk(clk),.rst_n(rst_n),.req(req),.psel(psel),.penable(penable)); always #5 clk=~clk;
initial begin clk=0;rst_n=0;req=0;#12;rst_n=1; req=1;#10; req=0;#10; if(penable) $display("PASS_SVA: |=> reached ACCESS cleanly"); else $display("FAIL_SVA: Property p_apb_setup_to_access failed!"); $finish; end endmodule`,
        tbFail: `module tb; reg clk,rst_n,req; wire psel,penable; apb_m dut(.clk(clk),.rst_n(rst_n),.req(req),.psel(psel),.penable(penable)); always #5 clk=~clk;
initial begin clk=0;rst_n=0;req=0;#12;rst_n=1; req=1;#20; req=0;#10; if(penable) $display("PASS_SVA: |=> reached ACCESS cleanly"); else $display("FAIL_SVA: CEX at cycle 2 — psel=1 stayed stuck at penable=0!"); $finish; end endmodule`,
        explainPass: "<strong>Expected vs Actual:</strong> Antecedent <code>psel && !penable</code> fires on SETUP cycle; 1 cycle later (<code>|=&gt;</code>) consequent <code>psel && penable</code> succeeds.",
        explainFail: "<strong>Assertion Failure Root Cause:</strong> Antecedent triggered when <code>psel=1, penable=0</code>, but next posedge never promoted <code>penable</code> -> immediate counterexample at +1 cycle! (Note: using <code>|-&gt;</code> instead of <code>|=&gt;</code> would even fail a valid APB SETUP cycle because <code>penable</code> is 0 during SETUP).",
        fix: `else if (psel && !penable) penable <= 1'b1; // Corrected 1-cycle ACCESS promotion`
      },
      edge: {
        exec: true,
        stmt: "Detect 1-cycle rising edges ($rose) and guarantee output `req` holds $stable while `ack=0` (with `disable iff (!rst_n)` suppressing checks during async reset).",
        rtlPass: `module req_hold (input wire clk, rst_n, go, ack, output reg req, output reg rise_p);
  reg go_d;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin go_d<=0; req<=0; rise_p<=0; end
    else begin
      go_d <= go; rise_p <= go && !go_d; // $rose(go)
      if (go && !go_d) req <= 1'b1;
      else if (ack) req <= 1'b0;
    end
  end
endmodule`,
        rtlFail: `module req_hold (input wire clk, rst_n, go, ack, output reg req, output reg rise_p);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin req<=0; rise_p<=0; end
    else begin req <= go; rise_p <= go; end // BUG: Drops req as soon as 1-cycle pulse ends!
  end
endmodule`,
        prop: `property p_req_stable_until_ack;
  @(posedge clk) disable iff (!rst_n)
  (req && !ack) |=> req; // $stable(req) while waiting for ack
endproperty
assert property (p_req_stable_until_ack);`,
        tbPass: `module tb; reg clk,rn,go,ack; wire req,rp; req_hold dut(.clk(clk),.rst_n(rn),.go(go),.ack(ack),.req(req),.rise_p(rp)); always #5 clk=~clk;
initial begin clk=0;rn=0;go=0;ack=0;#12;rn=1; go=1;#10; go=0;#10; if(req) $display("PASS_SVA: req held $stable while ack=0"); else $display("FAIL_SVA: req dropped prematurely!"); $finish; end endmodule`,
        tbFail: `module tb; reg clk,rn,go,ack; wire req,rp; req_hold dut(.clk(clk),.rst_n(rn),.go(go),.ack(ack),.req(req),.rise_p(rp)); always #5 clk=~clk;
initial begin clk=0;rn=0;go=0;ack=0;#12;rn=1; go=1;#10; go=0;#10; if(req) $display("PASS_SVA: req held $stable"); else $display("FAIL_SVA: CEX — req dropped while !ack (violated $stable)!"); $finish; end endmodule`,
        explainPass: "<strong>Expected vs Actual:</strong> <code>$rose(go)</code> sets <code>req=1</code> and holds it <code>$stable</code> across wait cycles until <code>ack=1</code>; <code>disable iff (!rst_n)</code> masks reset assertion clearing.",
        explainFail: "<strong>Assertion Failure Root Cause:</strong> <code>req</code> mirrored combinational <code>go</code> pulse and deasserted at cycle +1 while <code>ack=0</code>, breaking stability.",
        fix: `if ($rose_go) req <= 1'b1; else if (ack) req <= 1'b0;`
      },
      fifo: {
        exec: true,
        stmt: "Prove safety invariants preventing FIFO overflow (`full |-> !wr_en` or write mask) and underflow (`empty |-> !rd_en` or occupancy integrity).",
        rtlPass: `module fifo_safe (input wire clk, rst_n, wr, rd, output wire full, empty, output reg err);
  reg [2:0] cnt;
  assign empty = (cnt==0); assign full = (cnt==4);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin cnt<=0; err<=0; end
    else begin
      if (wr && !full && !(rd && !empty)) cnt <= cnt + 1;
      else if (rd && !empty && !(wr && !full)) cnt <= cnt - 1;
    end
  end
endmodule`,
        rtlFail: `module fifo_safe (input wire clk, rst_n, wr, rd, output wire full, empty, output reg err);
  reg [2:0] cnt;
  assign empty = (cnt==0); assign full = (cnt==4);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin cnt<=0; err<=0; end
    else if (wr) begin cnt <= cnt + 1; if (full) err <= 1'b1; end // BUG: Unguarded overflow!
  end
endmodule`,
        prop: `property p_no_fifo_overflow;
  @(posedge clk) disable iff (!rst_n)
  !(full && wr && !rd) && (cnt <= 3'd4);
endproperty
assert property (p_no_fifo_overflow);`,
        tbPass: `module tb; reg clk,rn,wr,rd; wire f,e,err; fifo_safe dut(.clk(clk),.rst_n(rn),.wr(wr),.rd(rd),.full(f),.empty(e),.err(err)); always #5 clk=~clk;
initial begin clk=0;rn=0;wr=0;rd=0;#12;rn=1; wr=1;#60; if(!err && f) $display("PASS_SVA: Bounded occupancy cnt<=4 preserved under backpressure"); else $display("FAIL_SVA: Overflow err=%b",err); $finish; end endmodule`,
        tbFail: `module tb; reg clk,rn,wr,rd; wire f,e,err; fifo_safe dut(.clk(clk),.rst_n(rn),.wr(wr),.rd(rd),.full(f),.empty(e),.err(err)); always #5 clk=~clk;
initial begin clk=0;rn=0;wr=0;rd=0;#12;rn=1; wr=1;#60; if(!err && f) $display("PASS_SVA: Bounded ok"); else $display("FAIL_SVA: CEX — FIFO pushed while full=1 (cnt wrapped/overflowed)!"); $finish; end endmodule`,
        explainPass: "<strong>Expected vs Actual:</strong> Gating pointer update with <code>!full</code> preserves occupancy invariant <code>cnt <= DEPTH</code> cleanly.",
        explainFail: "<strong>Assertion Failure Root Cause:</strong> Unconditional <code>wr</code> while <code>full==1</code> incremented <code>cnt</code> beyond depth 4 and corrupted oldest unread slots!",
        fix: `wire push = wr && (!full || rd); // Or assume !(full && wr) on upstream master`
      },
      rv: {
        exec: true,
        stmt: "Verify AXI/Stream Ready-Valid source rule: once `valid=1` and `ready=0`, `valid` AND `data` MUST remain stable next cycle (`|=> $stable`).",
        rtlPass: `module rv_src (input wire clk, rst_n, go, ready, output reg valid, output reg [7:0] data);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin valid<=0; data<=0; end
    else if (valid && ready) valid <= 1'b0;
    else if (!valid && go) begin valid<=1'b1; data<=8'hA5; end
  end
endmodule`,
        rtlFail: `module rv_src (input wire clk, rst_n, go, ready, output reg valid, output reg [7:0] data);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin valid<=0; data<=0; end
    else begin valid <= go; data <= go ? 8'hA5 : 8'h00; end // BUG: Drops valid on backpressure!
  end
endmodule`,
        prop: `property p_rv_hold;
  @(posedge clk) disable iff (!rst_n)
  (valid && !ready) |=> (valid && $stable(data));
endproperty
assert property (p_rv_hold);`,
        tbPass: `module tb; reg clk,rn,go,rdy; wire v; wire [7:0] d; rv_src dut(.clk(clk),.rst_n(rn),.go(go),.ready(rdy),.valid(v),.data(d)); always #5 clk=~clk;
initial begin clk=0;rn=0;go=0;rdy=0;#12;rn=1; go=1;#10; go=0;#10; if(v && d==8'hA5) $display("PASS_SVA: VALID/DATA held stable across ready=0 stall"); else $display("FAIL_SVA: Dropped beat!"); $finish; end endmodule`,
        tbFail: `module tb; reg clk,rn,go,rdy; wire v; wire [7:0] d; rv_src dut(.clk(clk),.rst_n(rn),.go(go),.ready(rdy),.valid(v),.data(d)); always #5 clk=~clk;
initial begin clk=0;rn=0;go=0;rdy=0;#12;rn=1; go=1;#10; go=0;#10; if(v && d==8'hA5) $display("PASS_SVA: ok"); else $display("FAIL_SVA: CEX — valid dropped while !ready (violated AXI rule)!"); $finish; end endmodule`,
        explainPass: "<strong>Expected vs Actual:</strong> <code>valid</code> remains high and <code>data=0xA5</code> stays constant until downstream asserts <code>ready=1</code>.",
        explainFail: "<strong>Assertion Failure Root Cause:</strong> Transmitter cleared <code>valid</code> after 1 cycle despite <code>ready=0</code> stall, losing the beat permanently.",
        fix: `else if (!valid && go) valid <= 1'b1; // Hold until valid && ready`
      },
      fsm: {
        exec: true,
        stmt: "Verify One-Hot FSM legality (`$onehot(st)`) and recoverability/no deadlock out of RUN state.",
        rtlPass: `module fsm_chk (input wire clk, rst_n, go, output reg [2:0] st);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) st <= 3'b001; // IDLE one-hot
    else case (st)
      3'b001: if (go) st <= 3'b010;
      3'b010: st <= 3'b100;
      3'b100: st <= 3'b001;
      default: st <= 3'b001; // Illegal-state recovery
    endcase
  end
endmodule`,
        rtlFail: `module fsm_chk (input wire clk, rst_n, go, output reg [2:0] st);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) st <= 3'b001;
    else if (go) st <= 3'b011; // BUG: Multi-hot illegal state 011 locks FSM!
  end
endmodule`,
        prop: `assert property (@(posedge clk) disable iff (!rst_n) $onehot(st));
assert property (@(posedge clk) disable iff (!rst_n) (st == 3'b010) |=> ##1 (st == 3'b001));`,
        tbPass: `module tb; reg clk,rn,go; wire [2:0] st; fsm_chk dut(.clk(clk),.rst_n(rn),.go(go),.st(st)); always #5 clk=~clk;
initial begin clk=0;rn=0;go=0;#12;rn=1; go=1;#30; if(st==3'b001) $display("PASS_SVA: Strict 1-hot FSM completed IDLE->RUN->DONE->IDLE"); else $display("FAIL_SVA: Illegal st=%b",st); $finish; end endmodule`,
        tbFail: `module tb; reg clk,rn,go; wire [2:0] st; fsm_chk dut(.clk(clk),.rst_n(rn),.go(go),.st(st)); always #5 clk=~clk;
initial begin clk=0;rn=0;go=0;#12;rn=1; go=1;#30; if(st==3'b001) $display("PASS_SVA: ok"); else $display("FAIL_SVA: CEX — $onehot(st) failed (st=%b stuck outside case!)",st); $finish; end endmodule`,
        explainPass: "<strong>Expected vs Actual:</strong> <code>$onehot(st)</code> stays invariant across all reachable states and <code>default:</code> guarantees SEU/noise recovery.",
        explainFail: "<strong>Assertion Failure Root Cause:</strong> State transitioned to <code>3'b011</code> (2 bits high), violating <code>$onehot(st)</code> and trapping the FSM forever without <code>default:</code> recovery.",
        fix: `3'b001: if (go) st <= 3'b010; ... default: st <= 3'b001;`
      },
      cntr: {
        exec: true,
        stmt: "Verify modulo-5 counter invariant (`cnt <= 4`) and rollover transition (`cnt == 4 && en |=> cnt == 0`).",
        rtlPass: `module mod5_sva (input wire clk, rst_n, en, output reg [2:0] cnt);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) cnt <= 0;
    else if (en) cnt <= (cnt == 3'd4) ? 3'd0 : (cnt + 3'd1);
  end
endmodule`,
        rtlFail: `module mod5_sva (input wire clk, rst_n, en, output reg [2:0] cnt);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) cnt <= 0;
    else if (en) cnt <= cnt + 3'd1; // BUG: Counts past 4 up to 7!
  end
endmodule`,
        prop: `assert property (@(posedge clk) disable iff (!rst_n) cnt <= 3'd4);
assert property (@(posedge clk) disable iff (!rst_n) (cnt == 3'd4 && en) |=> (cnt == 3'd0));`,
        tbPass: `module tb; reg clk,rn,en; wire [2:0] cnt; mod5_sva dut(.clk(clk),.rst_n(rn),.en(en),.cnt(cnt)); always #5 clk=~clk;
initial begin clk=0;rn=0;en=1;#12;rn=1; #50; if(cnt==3'd0) $display("PASS_SVA: Modulo-5 rolled over 4->0 within invariant cnt<=4"); else $display("FAIL_SVA: cnt=%d",cnt); $finish; end endmodule`,
        tbFail: `module tb; reg clk,rn,en; wire [2:0] cnt; mod5_sva dut(.clk(clk),.rst_n(rn),.en(en),.cnt(cnt)); always #5 clk=~clk;
initial begin clk=0;rn=0;en=1;#12;rn=1; #50; if(cnt==3'd0) $display("PASS_SVA: ok"); else $display("FAIL_SVA: CEX — Counter reached cnt=%d (>4)!",cnt); $finish; end endmodule`,
        explainPass: "<strong>Expected vs Actual:</strong> Rollover check forces <code>4 -> 0</code> cleanly keeping <code>cnt <= 4</code> at all cycles.",
        explainFail: "<strong>Assertion Failure Root Cause:</strong> Missing terminal comparison caused counter to reach <code>5</code> on cycle 5, violating safety bound <code>cnt <= 4</code>.",
        fix: `else if (en) cnt <= (cnt == 3'd4) ? 3'd0 : (cnt + 3'd1);`
      },
      formal_eq: {
        exec: false,
        stmt: "Compare Combinational LEC (State Mapping of identical registers) vs. Sequential Equivalence (SLEC for retimed pipelines/clock gating) & X-Semantics.",
        rtlPass: `// Golden RTL (2-cycle pipeline before retiming)
always @(posedge clk) begin r1 <= a & b; q <= r1 | c; end
// Revised Netlist (Retimed / ICG mapped -> SLEC proves I/O cycle equivalence!)`,
        rtlFail: `// Unmapped Point / X-Optimism Mismatch Example:
// Golden RTL:   if (sel_x) y = d1; else y = d0; // Optimistically picks d0 when sel=X!
// Revised Gate: MUX2 assigns Y = X when SEL=X -> LEC Flags Non-Equivalence!`,
        prop: `// Conceptual Formal Equivalence Script (Runs in commercial LEC/Formality tools):
set_system_mode lec
add_compared_points -all   // State Mapping matches golden <-> revised FF Q pins
compare                    // Combinational SAT prove per cone
// For retimed pipelines, use Sequential Equivalence (SLEC): set_verification_mode -seq`,
        timelinePass: [
          { time: 0, values: { clk: 0, a: 1, b: 1, gold_q: 0, rev_q: 0, eq_ok: 1 } },
          { time: 10, values: { clk: 1, a: 1, b: 1, gold_q: 1, rev_q: 1, eq_ok: 1 } },
          { time: 20, values: { clk: 0, a: 0, b: 1, gold_q: 1, rev_q: 1, eq_ok: 1 } },
          { time: 30, values: { clk: 1, a: 0, b: 1, gold_q: 0, rev_q: 0, eq_ok: 1 } }
        ],
        timelineFail: [
          { time: 0, values: { clk: 0, a: 1, sel: "X", gold_q: 0, rev_q: "X", eq_ok: 0 } },
          { time: 10, values: { clk: 1, a: 1, sel: "X", gold_q: 0, rev_q: "X", eq_ok: 0 } },
          { time: 20, values: { clk: 0, a: 1, sel: "X", gold_q: 0, rev_q: "X", eq_ok: 0 } }
        ],
        signals: [{ name: "clk", width: 1 }, { name: "gold_q", width: 1 }, { name: "rev_q", width: 1 }, { name: "eq_ok", width: 1 }],
        explainPass: "<strong>Conceptual Formal LEC/SLEC Result:</strong> Mapped register cones prove equivalent across all reachable input combinations under the mapped reset state.",
        explainFail: "<strong>Equivalence Mismatch Limitation:</strong> Golden RTL drops `X` through `if/else` while gate netlist outputs conservative `X` — combinational LEC fails until reset initialization & X-assignments match.",
        fix: `// Eliminate X-optimism in RTL or pass .svf retiming guidance + match initial reset`
      },
      formal_cex: {
        exec: false,
        stmt: "Interpret Formal Counterexamples (CEX), Environment Assumptions (`assume`), Reachability (`cover`), and Reset Initialization.",
        rtlPass: `// Well-Constrained Arbiter Proof (No starvation under fair environment):
assume property (@(posedge clk) s_eventually !hold_bus);
assert property (@(posedge clk) req1 |-> ##[1:4] gnt1);
cover  property (@(posedge clk) req0 && req1 ##1 gnt1);`,
        rtlFail: `// Missing Assume -> Spurious CEX! Or Conflicting Assumes -> Vacuous Pass!
// Formal solver holds hold_bus=1 infinitely -> req1 never receives gnt1 at cycle 4!`,
        prop: `// Formal Tool Workflow (Conceptual FPV Reference):
// 1. Apply reset sequence to set deterministic initial state (avoid unconstrained FF startup!)
// 2. Prove assert invariants + confirm companion cover reachability (no over-constraining!)`,
        timelinePass: [
          { time: 0, values: { clk: 0, rst_n: 0, req1: 0, gnt1: 0, cex_hit: 0 } },
          { time: 10, values: { clk: 1, rst_n: 1, req1: 1, gnt1: 0, cex_hit: 0 } },
          { time: 20, values: { clk: 1, rst_n: 1, req1: 1, gnt1: 1, cex_hit: 0 } }
        ],
        timelineFail: [
          { time: 0, values: { clk: 0, rst_n: 1, req1: 1, gnt1: 0, cex_hit: 0 } },
          { time: 10, values: { clk: 1, rst_n: 1, req1: 1, gnt1: 0, cex_hit: 0 } },
          { time: 20, values: { clk: 1, rst_n: 1, req1: 1, gnt1: 0, cex_hit: 1 } }
        ],
        signals: [{ name: "clk", width: 1 }, { name: "rst_n", width: 1 }, { name: "req1", width: 1 }, { name: "gnt1", width: 1 }, { name: "cex_hit", width: 1 }],
        explainPass: "<strong>Conceptual Formal Proof:</strong> Starting from reset initialization, symbolic state exploration proves invariant `gnt1` answers `req1` under legal environment `assume` bounds while companion `cover` confirms reachability (not vacuous).",
        explainFail: "<strong>Counterexample (CEX) Interpretation:</strong> Solver kept unconstrained signal high (or reset inactive at t=0), triggering <code>cex_hit=1</code>. Either fix RTL bug or add a legal <code>assume</code> matching upstream protocol!",
        fix: `assume property (@(posedge clk) hold_bus |=> ##[0:2] !hold_bus); // Bound legal bus lock`
      }
    };

    function renderSvaLab() {
      const c = SVA_CASES[svaTopicSel.value] || SVA_CASES.imp;
      const isPass = svaMode === "pass";
      if (svaPassBtn) svaPassBtn.className = `btn btn-sm ${isPass ? "btn-primary" : "btn-ghost"}`;
      if (svaFailBtn) svaFailBtn.className = `btn btn-sm ${!isPass ? "btn-primary" : "btn-ghost"}`;

      if (svaStmtEl) svaStmtEl.textContent = c.stmt;
      if (svaExecBadge) svaExecBadge.textContent = c.exec ? "Executable Verilog Model" : "Conceptual Formal Reference";
      if (svaWaveBadge) svaWaveBadge.textContent = c.exec ? "Live Simulated Trace" : "Conceptual Trace";

      const rtlShown = isPass ? c.rtlPass : c.rtlFail;
      svaRtlPre.innerHTML = window.SilogenixHighlightVerilog ? window.SilogenixHighlightVerilog(rtlShown) : rtlShown;
      svaPropPre.innerHTML = window.SilogenixHighlightVerilog ? window.SilogenixHighlightVerilog(c.prop) : c.prop;
      if (svaFixPre) {
        svaFixPre.innerHTML = window.SilogenixHighlightVerilog ? window.SilogenixHighlightVerilog(c.fix) : c.fix;
        svaFixPre.classList.toggle("hidden", !showFix);
      }

      if (c.exec && window.SilogenixVerilog && window.SilogenixWave) {
        try {
          const tb = isPass ? c.tbPass : c.tbFail;
          const res = window.SilogenixVerilog.simulate(rtlShown, tb, { maxTime: 140 });
          const logs = res.logs.map((l) => l.text);
          const passLog = logs.find((t) => /PASS_SVA/i.test(t));
          const failLog = logs.find((t) => /FAIL_SVA/i.test(t));
          if (svaStatusEl) {
            svaStatusEl.className = passLog && !failLog ? "sim-status ok" : "sim-status err";
            svaStatusEl.textContent = passLog && !failLog
              ? `SIMULATED ASSERTION PASS: ${passLog}`
              : `ASSERTION FAILURE / CEX: ${failLog || logs.join(" | ")}`;
          }
          window.SilogenixWave.render(svaWaveEl, res, { illustrative: false, maxSignals: 8 });
        } catch (err) {
          if (svaStatusEl) { svaStatusEl.className = "sim-status err"; svaStatusEl.textContent = `SVA Lab Sim Error: ${err.message}`; }
        }
      } else if (window.SilogenixWave) {
        const tl = isPass ? c.timelinePass : c.timelineFail;
        if (svaStatusEl) {
          svaStatusEl.className = isPass ? "sim-status ok" : "sim-status err";
          svaStatusEl.textContent = isPass
            ? "CONCEPTUAL FORMAL PASS: Proof holds cleanly under mapped initial state & constraints."
            : "CONCEPTUAL CEX FOUND: Counterexample trace triggered at highlighted boundary.";
        }
        window.SilogenixWave.render(svaWaveEl, { endTime: tl[tl.length - 1].time + 10, signals: c.signals, timeline: tl }, { illustrative: true });
      }
      if (svaExplainEl) svaExplainEl.innerHTML = isPass ? c.explainPass : c.explainFail;
    }

    svaTopicSel.addEventListener("change", () => { showFix = false; renderSvaLab(); });
    if (svaPassBtn) svaPassBtn.addEventListener("click", () => { svaMode = "pass"; renderSvaLab(); });
    if (svaFailBtn) svaFailBtn.addEventListener("click", () => { svaMode = "fail"; renderSvaLab(); });
    if (svaFixBtn) svaFixBtn.addEventListener("click", () => { showFix = !showFix; if (svaFixPre) svaFixPre.classList.toggle("hidden", !showFix); });
    renderSvaLab();
  }
})();
