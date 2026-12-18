/* Veltrix — UVM Testbench Templates & SVA Assertion Generator */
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
        ["AxVALID Hold Rule", "AxVALID && !AxREADY |-> ##1 $stable(AxVALID)", "Prevents master dropping VALID mid-stall"],
        ["4KB Boundary Guard", "(awaddr[11:0] + ((awlen + 1) << awsize)) <= 13'h1000", "Ensures burst never crosses two slave memory maps"],
        ["WLAST Final Beat", "wvalid && wready && wlast |-> beat_cnt == awlen", "Verifies W-channel beat length matches AWLEN"]
      ],
      coverPoints: ["awlen (1..256)", "awburst (FIXED/INCR/WRAP)", "wstrb narrow/unaligned lanes", "outstanding ARID/AWID OOO"]
    },
    ahb: {
      title: "Full AHB (SPLIT/RETRY) & AHB-Lite Wait States",
      defaultClk: "hclk",
      rst: "hresetn",
      svaChecks: [
        ["Address Held During Wait", "!hready && (htrans inside {2'b10,2'b11}) |-> ##1 $stable(haddr)", "Locks HADDR whenever slave extends HREADY=0"],
        ["2-Cycle Non-OKAY Envelope", "(hresp != 2'b00 && !hready) |-> ##1 (hresp != 2'b00 && hready)", "Full AHB 2-bit HRESP (ERROR/RETRY/SPLIT); AHB-Lite uses 1-bit HRESP (OKAY/ERROR) with 2-cycle ERROR"],
        ["1KB Burst Boundary", "haddr[10] == $past(haddr[10]) || (htrans == 2'b10)", "Forces NONSEQ restart across 1KB boundary"]
      ],
      coverPoints: ["htrans (IDLE/BUSY/NSEQ/SEQ)", "hsize (8/16/32b)", "hburst WRAP4/8/16 wrap-around", "WAIT cycle insertion depth"]
    },
    apb: {
      title: "APB3/4 Slave Peripheral",
      defaultClk: "pclk",
      rst: "presetn",
      svaChecks: [
        ["SETUP to ACCESS", "(psel && !penable) |-> ##1 (psel && penable)", "Requires 1 full SETUP cycle before PENABLE strobes"],
        ["Control Stability", "(psel && !pready) |-> ##1 $stable({paddr,pwrite,pwdata})", "Protects address/write data during wait states"],
        ["Access Drop After Ready", "(psel && penable && pready) |-> ##1 !penable", "Confirms clean return to IDLE or next SETUP"]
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
        ["SDA Stable on High SCL", "(scl_sync && !start_det && !stop_det) |-> $stable(sda_sync)", "Checks bit stability while SCL is high"]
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

    const svaBlock = [
      `// Inline comments highlight why each assertion and UVM block exists`,
      `interface ${base} (input logic ${clk}, input logic ${spec.rst});`,
      `  logic [${w - 1}:0] data;`,
      `  logic valid, ready;`,
      p === "apb" ? `  logic psel, penable, pwrite, pready;\n  logic [${w - 1}:0] paddr, pwdata, prdata;` : `  logic wr_en, rd_en; // Protocol control wires`,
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
      `  // Covergroup tracks key protocol corners`,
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
      `    drv = ${p}_driver::type_id::create("drv", this);`,
      `    sqr = uvm_sequencer#(${p}_seq_item)::type_id::create("sqr", this);`,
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
  valid ##1 ready;
endsequence

// Check rising edge of req triggers clean increment from previous cycle value
property p_cnt_step;
  @(posedge clk) disable iff (!rst_n)
  $rose(en) |=> (cnt == ($past(cnt) + 1'b1));
endproperty

// Ensure data bus stays rock steady during wait states until $fell(stall)
property p_data_stable;
  @(posedge clk) (stall && !$rose(stall)) |-> $stable(data_bus);
endproperty
cover property (s_handshake); // Proves stimulus actually exercised backpressure!`,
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
// 1. FIFO:      assert (!(full && wr_en)); assert (!(empty && rd_en)); cover (almost_full ##1 full);
// 2. Arbiter:   assert ($onehot0(gnt));   cover (req[0] && req[1] |-> ##[1:4] gnt[1]); // No starvation!
// 3. APB:       assert ((psel && !penable) |=> (psel && penable));
// 4. AXI4-Lite: assert (awvalid && !awready |=> $stable({awvalid, awaddr}));
// 5. FSM:       cover property (@(posedge clk) (state == IDLE) ##1 (state == RUN) ##[1:3] (state == DONE));
// 6. Ready/Val: assert (!(valid && !ready) || ##1 $stable(valid)); // Source MUST hold payload!`,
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
      note: "Formal & Equivalence Takeaways (Conceptual Reference — runs in Formal FPV/LEC engines):\n- Distinguish Reachability/Property Checking (FPV) from Equivalence Checking (combinational LEC with state mapping vs sequential SLEC).\n- Reaching 100% formal pass under conflicting `assume` constraints is vacuous: always inspect `cover` traces and counterexamples (CEX)."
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
})();
