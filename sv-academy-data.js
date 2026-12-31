/* Silogenix SystemVerilog Academy — 22 IEEE 1800 Topics */
(function () {
  "use strict";
  const groups = [
    { id: "types", title: "1. Types, Arrays & Routines (1–6)", open: true },
    { id: "conn", title: "2. Interfaces & Clocking (7–9)", open: true },
    { id: "oop", title: "3. OOP & Randomization (10–15)", open: false },
    { id: "ipc", title: "4. Containers, IPC & VIF (16–20)", open: false },
    { id: "verif", title: "5. Assertions & Coverage (21–22)", open: false }
  ];
  const items = [
    {
      id: "sv_data_types", group: "types", badge: "SV Types", level: "Beginner", est: "10 min",
      title: "1. Data Types (4-State vs 2-State)",
      summary: "SystemVerilog adds 2-state simulation-fast types (<code>bit</code>, <code>byte</code>, <code>shortint</code>, <code>int</code>, <code>longint</code>) alongside 4-state hardware-accurate types (<code>logic</code>, <code>reg</code>, <code>wire</code>, <code>integer</code>).",
      objectives: ["Distinguish 2-state vs 4-state value sets", "Avoid X-masking bugs in reset/DUT interfaces", "Pick optimal types for RTL vs testbench"],
      compare: { left: "reg [7:0] a; // 4-state\ninteger i;   // 32b signed 4-state", right: "logic [7:0] a; // 4-state, single-driver\nint i;         // 32b signed 2-state\nbyte b;        // 8b signed 2-state" },
      rtl: "module sv_types_demo;\n  logic [3:0] l4 = 4'b10xz;\n  bit   [3:0] b2;\n  initial begin\n    b2 = l4; // X and Z silently collapse to 0!\n    $display(\"l4=%b b2=%b\", l4, b2);\n  end\nendmodule",
      outputTitle: "Expected Simulation Output (IEEE 1800)",
      output: "l4=10xz b2=1000",
      mistakes: ["Using 2-state `bit` for DUT input/output sampling hides X-propagation bugs.", "Declaring `byte` expecting unsigned (it is signed -128..127 unless `byte unsigned`)."],
      iq: ["Why does casting `logic` to `bit` hide reset bugs?", "When is `wire` still mandatory over `logic`?"],
      exercise: "Convert a `logic [3:0]` carrying `4'bxxxx` into `bit [3:0]` and write an assertion `$isunknown(sig)` to catch it.",
      related: [["SV Constructs", "topics.html?topic=sv_constructs"], ["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_logic_vectors", group: "types", badge: "SV Types", level: "Beginner", est: "8 min",
      title: "2. Logic and Bit Vectors",
      summary: "<code>logic</code> unifies single-driver procedural and continuous assignments, while <code>bit [W-1:0]</code> models pure binary vectors in scoreboards and predictors.",
      compare: { left: "wire y; assign y = a & b;\nreg q; always @(posedge clk) q <= d;", right: "logic y; assign y = a & b;\nlogic q; always_ff @(posedge clk) q <= d;" },
      rtl: "logic [7:0] vec = 8'hA5;\n// Indexed part-select (constant width!)\nlogic [3:0] hi = vec[7 -: 4]; // 4'hA\nlogic [3:0] lo = vec[0 +: 4]; // 4'h5",
      output: "hi=0xA, lo=0x5",
      mistakes: ["Driving a single `logic` variable from two `always_ff` blocks or `inout` pins (compile error — use `wire`)."],
      iq: ["What is the difference between `[i +: 8]` and `[i:i-7]`?"],
      exercise: "Extract byte `k` from a 64-bit bus using `bus[k*8 +: 8]`.",
      related: [["Lint Studio", "lint.html"]]
    },
    {
      id: "sv_arrays", group: "types", badge: "SV Arrays", level: "Beginner", est: "12 min",
      title: "3. Packed and Unpacked Arrays",
      summary: "Packed dimensions (left of name) are contiguous bits suitable for arithmetic/slicing; unpacked dimensions (right of name) model word arrays like memories.",
      rtl: "logic [3:0][7:0] pkt; // 32 contiguous packed bits (4 bytes)\nlogic [7:0] mem [0:15]; // 16 unpacked 8-bit entries\ninitial begin\n  pkt = 32'hDEADBEEF;\n  mem[0] = pkt[3]; // 8'hDE\n  $display(\"pkt[3]=%h pkt[0]=%h mem[0]=%h\", pkt[3], pkt[0], mem[0]);\nend",
      output: "pkt[3]=de pkt[0]=ef mem[0]=de",
      mistakes: ["Trying to perform arithmetic (`mem + 1`) directly on unpacked arrays.", "Confusing bit order between `logic [3:0][7:0]` and `logic [0:3][7:0]`."],
      iq: ["Can you slice across packed vs unpacked array dimensions?"],
      exercise: "Model a 4-lane 16-bit SIMD register as a packed array and swap lane 0 and lane 3.",
      related: [["Memory Architecture", "topics.html?topic=mem_arch"]]
    },
    {
      id: "sv_structs_unions", group: "types", badge: "SV Types", level: "Intermediate", est: "10 min",
      title: "4. Structures and Unions",
      summary: "<code>typedef struct packed</code> bundles related control/header fields into a single synthesizable bit vector; <code>union packed</code> aliases multiple views over identical bits.",
      rtl: "typedef struct packed {\n  logic        valid;\n  logic [2:0]  opcode;\n  logic [11:0] addr;\n} req_t; // 16 bits total\n\ntypedef union packed {\n  logic [15:0] raw;\n  req_t        fields;\n} req_u;",
      output: "$bits(req_t) == 16; req_u.raw = 16'h9042 -> valid=1 opcode=3'b001 addr=12'h042",
      mistakes: ["Forgetting `packed` when synthesizing structs across module ports or inside `always_comb`."],
      iq: ["Why do designers prefer `struct packed` over wide untyped buses for AXI/flit headers?"],
      exercise: "Define a packed `axi_aw_t` struct containing `id[3:0]`, `addr[31:0]`, `len[7:0]`, `size[2:0]`, `burst[1:0]`.",
      related: [["UCIe Lab", "ucie-lab.html"]]
    },
    {
      id: "sv_enums", group: "types", badge: "SV Types", level: "Beginner", est: "10 min",
      title: "5. Enumerations",
      summary: "Strongly-typed <code>enum</code> declarations make FSM states readable in waveforms, prevent illegal assignments, and support <code>.first()</code>, <code>.next()</code>, and <code>.name()</code>.",
      compare: { left: "localparam IDLE=2'd0, RUN=2'd1, DONE=2'd2;\nreg [1:0] state;", right: "typedef enum logic [1:0] {\n  IDLE = 2'b00, RUN = 2'b01, DONE = 2'b10\n} state_t;\nstate_t state, next_state;" },
      rtl: "state_t st = IDLE;\ninitial begin\n  $display(\"st=%s (%0d)\", st.name(), st);\n  st = st.next();\n  $display(\"next=%s (%0d)\", st.name(), st);\nend",
      output: "st=IDLE (0)\nnext=RUN (1)",
      mistakes: ["Assigning raw integer literals directly to an enum without explicit cast (`state_t'(val)`).", "Using default 2-state `int` enum base instead of `logic [N-1:0]` in synthesizable RTL (hides X at t=0!)."],
      iq: ["How do you build a one-hot FSM enum safely?"],
      exercise: "Write a 4-state APB enum (`IDLE, SETUP, ACCESS, ERR`) and print every state using a `do ... while` loop with `.next()`.",
      related: [["FSMs", "topics.html?topic=seq_flops_fsm"]]
    },
    {
      id: "sv_tasks_funcs", group: "types", badge: "SV Routines", level: "Intermediate", est: "10 min",
      title: "6. Tasks and Functions",
      summary: "Functions execute in zero simulation time and return a value (synthesizable when pure); tasks may consume time (<code>@</code>, <code>#</code>) and support <code>output</code>/<code>ref</code> arguments.",
      rtl: "function automatic logic [7:0] parity_byte(input logic [7:0] d);\n  return {7'd0, ^d};\nendfunction\n\ntask automatic drive_beat(ref logic valid, input logic ready);\n  valid <= 1'b1;\n  do @(posedge clk); while (!ready);\n  valid <= 1'b0;\nendtask",
      output: "parity_byte(8'hA3) -> 8'h00 (4 ones = even)",
      mistakes: ["Calling a task consuming time inside a function (illegal in IEEE 1800).", "Omitting `automatic` on recursive functions or forked tasks (shared static storage race!)."],
      iq: ["When should you pass a class argument as `ref` vs `input` vs `const ref`?"],
      exercise: "Write an `automatic` CRC-8 step function usable in both RTL and a scoreboard.",
      related: [["Verilog IPs", "verilog-play.html"]]
    },
    {
      id: "sv_interfaces", group: "conn", badge: "SV Connect", level: "Intermediate", est: "12 min",
      title: "7. Interfaces",
      summary: "An <code>interface</code> bundles related signals, parameters, helper tasks, and protocol SVA properties into a single reusable port connection between DUT and testbench.",
      compare: { left: "apb_slave u_dut (.pclk(pclk), .presetn(presetn),\n  .psel(psel), .penable(penable), .pwrite(pwrite),\n  .paddr(paddr), .pwdata(pwdata), .prdata(prdata), .pready(pready));", right: "apb_if u_apb (.pclk(pclk), .presetn(presetn));\napb_slave u_dut (.bus(u_apb.slave));" },
      rtl: "interface apb_if (input logic pclk, input logic presetn);\n  logic psel, penable, pwrite, pready, pslverr;\n  logic [31:0] paddr, pwdata, prdata;\n  assert property (@(posedge pclk) disable iff (!presetn)\n    (psel && !penable) |=> (psel && penable));\nendinterface",
      output: "Bundled APB protocol + inline SVA verified automatically wherever apb_if connects.",
      mistakes: ["Using a raw interface without `modport`s on RTL modules (hides port directionality)."],
      iq: ["Can synthesizable RTL use SystemVerilog interfaces?"],
      exercise: "Create a parameterized `axis_if #(parameter DW=32)` carrying `tvalid, tready, tdata, tlast`.",
      related: [["Protocol Lab", "protocols.html"]]
    },
    {
      id: "sv_modports", group: "conn", badge: "SV Connect", level: "Intermediate", est: "8 min",
      title: "8. Modports",
      summary: "<code>modport</code> views enforce per-side signal directions (<code>master</code>, <code>slave</code>, <code>monitor</code>) on a shared interface, catching reversed connections at compile time.",
      rtl: "interface rv_if #(parameter W=8) (input logic clk);\n  logic valid, ready; logic [W-1:0] data;\n  modport src (output valid, data, input ready);\n  modport dst (input  valid, data, output ready);\n  modport mon (input  valid, data, ready);\nendinterface",
      output: "Compile error if `dst` accidentally drives `valid` or `mon` drives `ready`.",
      mistakes: ["Assuming `modport` isolates signals dynamically — it is a compile-time directional view only."],
      iq: ["How do `monitor` modports help enforce passive VIP behavior?"],
      exercise: "Add `master`, `slave`, and `monitor` modports to `apb_if`.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_clocking_blocks", group: "conn", badge: "SV Connect", level: "Intermediate", est: "14 min",
      title: "9. Clocking Blocks",
      summary: "<code>clocking</code> blocks define race-free sampling (<code>input #1step</code>) and driving (<code>output #0</code> / <code>#1</code>) skews synchronized to a clock event, eliminating TB-vs-DUT active-region races.",
      rtl: "clocking drv_cb @(posedge clk);\n  default input #1step output #1;\n  output valid, data;\n  input  ready;\nendclocking\nclocking mon_cb @(posedge clk);\n  default input #1step;\n  input valid, ready, data;\nendclocking",
      output: "mon_cb samples Preponed values (#1step before posedge clk) — immune to RTL NBA update races.",
      mistakes: ["Driving a signal both through `drv_cb.valid <= 1` AND procedurally `valid = 0`.", "Using clocking blocks inside synthesizable RTL (verification-only construct!)."],
      iq: ["Why is `input #1step` equivalent to the SVA Preponed sampling region?"],
      exercise: "Add a driver and passive monitor clocking block to `rv_if` and wait on `##1 drv_cb`.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_classes", group: "oop", badge: "SV OOP", level: "Intermediate", est: "12 min",
      title: "10. Classes and Objects",
      summary: "Classes encapsulate transaction data and behavior dynamically on the heap; class variables hold <em>handles</em> (references), not inline copies.",
      rtl: "class packet;\n  rand bit [7:0] addr, data;\n  function void print();\n    $display(\"addr=%02h data=%02h\", addr, data);\n  endfunction\nendclass\ninitial begin\n  packet p1 = new(); packet p2 = p1; // alias!\n  p1.addr = 8'h10; p2.print(); // prints addr=10\nend",
      output: "addr=10 data=00  // p1 and p2 point to the SAME object!",
      mistakes: ["Forgetting `p = new()` before dereferencing (null handle runtime crash).", "Doing `p2 = p1` expecting a deep copy instead of implementing `copy()`/`clone()`."],
      iq: ["Explain shallow copy (`new p1`) vs handle assignment (`p2 = p1`) vs deep copy."],
      exercise: "Write a `clone()` method for `packet` that returns an independent copy.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_constructors", group: "oop", badge: "SV OOP", level: "Intermediate", est: "8 min",
      title: "11. Constructors (`new`)",
      summary: "<code>function new(...)</code> initializes object fields and invokes <code>super.new(...)</code> as its first statement when extending a base class.",
      rtl: "class base_tx;\n  string name;\n  function new(string name = \"tx\"); this.name = name; endfunction\nendclass\nclass axi_tx extends base_tx;\n  int id;\n  function new(string name = \"axi\", int id = 0);\n    super.new(name); this.id = id;\n  endfunction\nendclass",
      output: "name=axi, id=0 (super.new runs first automatically or explicitly)",
      mistakes: ["Putting statements before `super.new(...)` (illegal in IEEE 1800).", "Calling `new` with `super.new()` when base requires non-default arguments."],
      iq: ["Can a constructor be declared `virtual`? (No.)"],
      exercise: "Add a default-initialized `timestamp` field and verify `this.field = field` disambiguation.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_inheritance", group: "oop", badge: "SV OOP", level: "Intermediate", est: "10 min",
      title: "12. Inheritance (`extends`)",
      summary: "Subclasses reuse and specialize base class properties, constraints, and methods via <code>extends</code>; <code>super</code> accesses shadowed parent members.",
      rtl: "class err_tx extends axi_tx;\n  bit inject_crc_err;\n  function void summarize();\n    $display(\"%s id=%0d err=%0b\", name, id, inject_crc_err);\n  endfunction\nendclass",
      output: "err_tx inherits `name`, `id`, and all parent constraints cleanly.",
      mistakes: ["Confusing overriding with overloading — SV does not support C++-style function signature overloading."],
      iq: ["How do you downcast a base handle to a child handle safely? (`$cast(child, base)`!)"],
      exercise: "Extend `base_tx` with `read_tx` and `write_tx` and test safe downcasting with `$cast`.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_polymorphism", group: "oop", badge: "SV OOP", level: "Advanced", est: "12 min",
      title: "13. Polymorphism (`virtual` Methods)",
      summary: "Declaring a base method <code>virtual</code> dispatches calls based on the runtime object type (not the handle type), enabling pluggable drivers, callbacks, and UVM factory overrides.",
      rtl: "class base_drv; virtual function void run(); $display(\"BASE\"); endfunction endclass\nclass fast_drv extends base_drv; virtual function void run(); $display(\"FAST\"); endfunction endclass\ninitial begin base_drv h = fast_drv::new(); h.run(); end",
      output: "FAST  // dynamic dispatch because run() is virtual!",
      mistakes: ["Omitting `virtual` on the base class method (prints `BASE` even when handle holds `fast_drv`)."],
      iq: ["What is a `pure virtual` method inside a `virtual class` (abstract base)?"],
      exercise: "Create a `virtual class predictor` with `pure virtual function void predict()`, implemented by ALU and FIFO predictors.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_randomization", group: "oop", badge: "SV Random", level: "Intermediate", est: "12 min",
      title: "14. Randomization (`rand` / `randc`)",
      summary: "<code>rand</code> picks uniformly with replacement; <code>randc</code> cycles through every value before repeating (ideal for exhaustive small IDs/opcodes). Hooks <code>pre_randomize()</code> / <code>post_randomize()</code> run around <code>randomize()</code>.",
      rtl: "class item;\n  randc bit [1:0] op; // visits 0,1,2,3 in random permutation\n  rand  bit [7:0] data;\n  function void post_randomize(); $display(\"op=%0d data=%02h\", op, data); endfunction\nendclass",
      output: "4 calls print op in a permutation like 2, 0, 3, 1 (no repeats until cycle resets).",
      mistakes: ["Ignoring the return value of `assert(tx.randomize())` — constraint failures fail silently otherwise!", "Using `randc` on wide 32-bit vectors (memory/solver explosion)."],
      iq: ["What is the difference between `rand`, `randc`, and `$urandom_range`?"],
      exercise: "Write a loop calling `randomize()` 8 times and verify `op` visits each value twice.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_constraints", group: "oop", badge: "SV Random", level: "Advanced", est: "15 min",
      title: "15. Constraint Programming",
      summary: "Declarative solver constraints restrict randomized stimulus to legal protocol corners: ranges (<code>inside</code>), weighted distributions (<code>dist</code>), implication (<code>-&gt;</code>), <code>solve ... before</code>, and <code>soft</code> defaults.",
      rtl: "class axi_wr_c;\n  rand bit [11:0] addr; rand bit [7:0] len; rand bit [2:0] size;\n  constraint c_4k { (addr + ((len + 1) << size)) <= 13'h1000; }\n  constraint c_len { len dist { 0 := 40, [1:15] := 50, [16:255] := 10 }; }\n  constraint c_sz  { soft size == 3'd2; }\nendclass",
      output: "All generated bursts respect 4KB boundary; 40% single-beat, 50% short, 10% long.",
      mistakes: ["Creating contradictory hard constraints without checking `randomize()` return status.", "Forgetting `solve a before b` when weighted probability of `a` is skewed by `b`."],
      iq: ["Difference between `:=` and `:/` in `dist` constraints?"],
      exercise: "Override `soft size == 3'd2` inline using `randomize() with { size == 3'd3; }`.",
      related: [["Protocol Lab", "protocols.html"]]
    },
    {
      id: "sv_queues_dyn", group: "ipc", badge: "SV Data", level: "Intermediate", est: "10 min",
      title: "16. Queues, Dynamic & Associative Arrays",
      summary: "Queues (<code>[$]</code>) model FIFOs/scoreboards in O(1) push/pop; dynamic arrays (<code>[]</code>) resize at runtime; associative arrays (<code>[type]</code>) model sparse memories.",
      rtl: "int q[$];\nlogic [7:0] sparse_mem [bit [31:0]];\ninitial begin\n  q.push_back(10); q.push_back(20);\n  $display(\"pop=%0d size=%0d\", q.pop_front(), q.size());\n  sparse_mem[32'h8000_0000] = 8'hA5;\n  if (sparse_mem.exists(32'h8000_0000)) $display(\"hit=%h\", sparse_mem[32'h8000_0000]);\nend",
      output: "pop=10 size=1\nhit=a5",
      mistakes: ["Reading `sparse_mem[addr]` without `.exists(addr)` (inserts a default entry / warns)."],
      iq: ["When do you pick a queue vs dynamic array vs associative array for a scoreboard?"],
      exercise: "Write a reference FIFO scoreboard using `tx_q[$]` and `pop_front()` on read.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_mailboxes", group: "ipc", badge: "SV IPC", level: "Intermediate", est: "10 min",
      title: "17. Mailboxes",
      summary: "Typed, thread-safe FIFO channels (<code>mailbox #(tx_t)</code>) connect generators, drivers, monitors, and scoreboards running concurrently in <code>fork...join</code>.",
      rtl: "mailbox #(int) mb = new(4); // bounded depth 4\ninitial fork\n  begin mb.put(42); $display(\"sent 42\"); end\n  begin int v; mb.get(v); $display(\"got %0d\", v); end\njoin",
      output: "sent 42\ngot 42",
      mistakes: ["Using untyped `mailbox` (loses compile-time type safety).", "Calling blocking `get()`/`put()` inside a `function` (illegal — use `try_get()`/`try_put()`)."],
      iq: ["Bounded vs unbounded mailbox, and `get()` vs `peek()`?"],
      exercise: "Connect a generator and consumer via bounded `mailbox #(packet)` of depth 2.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_semaphores", group: "ipc", badge: "SV IPC", level: "Intermediate", est: "8 min",
      title: "18. Semaphores",
      summary: "Counting key pools (<code>semaphore sem = new(1)</code>) enforce mutual exclusion across concurrent threads sharing a single bus, register port, or BFM.",
      rtl: "semaphore bus_lock = new(1);\ntask automatic access_bus(string master);\n  bus_lock.get(1);\n  $display(\"%s acquired bus\", master); #10;\n  bus_lock.put(1);\nendtask",
      output: "Only one master holds the bus during each 10ns window.",
      mistakes: ["Returning early on an error without calling `put(1)` (permanent deadlock!)."],
      iq: ["Difference between `get(1)` and `try_get(1)`?"],
      exercise: "Spawn 3 concurrent masters in `fork...join` competing for 1 shared APB BFM.",
      related: [["Protocol Lab", "protocols.html"]]
    },
    {
      id: "sv_events", group: "ipc", badge: "SV IPC", level: "Intermediate", est: "8 min",
      title: "19. Events (`->`, `->>`, `@`, `triggered`)",
      summary: "Named events synchronize threads cleanly. Using <code>wait(ev.triggered)</code> prevents the classic race where <code>->ev</code> fires in the same time step before <code>@ev</code> blocks.",
      rtl: "event done;\ninitial fork\n  begin ->done; end\n  begin wait(done.triggered); $display(\"caught race-free!\"); end\njoin",
      output: "caught race-free!",
      mistakes: ["Using `@(done)` instead of `wait(done.triggered)` when trigger and wait occur at the same timestamp."],
      iq: ["How do `->` (blocking event) and `->>` (nonblocking event) differ?"],
      exercise: "Demonstrate catching a zero-delay event reliably with `wait(ev.triggered)`.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_virtual_if", group: "ipc", badge: "SV OOP", level: "Advanced", est: "12 min",
      title: "20. Virtual Interfaces",
      summary: "Dynamic classes cannot directly instantiate static interfaces; a <code>virtual rv_if</code> handle bridges class-based drivers/monitors/UVM components to RTL pins via <code>uvm_config_db</code>.",
      rtl: "class rv_driver;\n  virtual rv_if.src vif;\n  function new(virtual rv_if.src vif); this.vif = vif; endfunction\n  task drive(byte d);\n    @(posedge vif.clk); vif.valid <= 1'b1; vif.data <= d;\n    do @(posedge vif.clk); while (!vif.ready);\n    vif.valid <= 1'b0;\n  endtask\nendclass",
      output: "Class driver cleanly drives static RTL signals through `vif` handle.",
      mistakes: ["Forgetting to set `vif` in `uvm_config_db` (null virtual interface fatal error at run time)."],
      iq: ["Why can't a SystemVerilog class hold a non-virtual interface instance directly?"],
      exercise: "Pass `apb_if` from `tb_top` into `apb_driver` using `uvm_config_db#(virtual apb_if)::set` / `get`.",
      related: [["Verification Lab", "verification.html"]]
    },
    {
      id: "sv_assertions", group: "verif", badge: "SVA", level: "Advanced", est: "15 min",
      title: "21. SystemVerilog Assertions (SVA)",
      summary: "Immediate assertions check procedural instants; concurrent properties (<code>assert property</code>) verify multi-cycle temporal protocol rules sampled in the Preponed region.",
      rtl: "property p_rv_hold;\n  @(posedge clk) disable iff (!rst_n)\n  (valid && !ready) |=> (valid && $stable(data));\nendproperty\nassert property (p_rv_hold) else $error(\"VALID/data changed during stall!\");\ncover  property (@(posedge clk) disable iff (!rst_n) (valid && !ready) ##[1:4] ready);",
      output: "Flags any illegal drop/change during backpressure; cover confirms stall recovery was exercised.",
      mistakes: ["Using `|->` inside `cover property` (passes vacuously whenever antecedent is false!).", "Forgetting `disable iff (!rst_n)` (false failures during reset)."],
      iq: ["Contrast `|->` (overlapped) vs `|=>` (non-overlapped), and `throughout` vs `until`."],
      exercise: "Write an SVA checking APB `PSEL && PENABLE && !PREADY` stability (excluding `PWDATA` on reads!).",
      related: [["Verification Lab", "verification.html"], ["Formal Lab", "formal-lab.html"]]
    },
    {
      id: "sv_coverage", group: "verif", badge: "Coverage", level: "Advanced", est: "15 min",
      title: "22. Functional Coverage",
      summary: "<code>covergroup</code> / <code>coverpoint</code> / <code>cross</code> quantify which specification features and corner-case combinations randomized tests actually hit — essential for verification signoff.",
      rtl: "covergroup cg_axi @(posedge aclk);\n  cp_burst: coverpoint awburst { bins fixed={0}; bins incr={1}; bins wrap={2}; illegal_bins rsvd={3}; }\n  cp_len:   coverpoint awlen   { bins single={0}; bins short={[1:15]}; bins long={[16:255]}; }\n  cx_bl:    cross cp_burst, cp_len {\n    ignore_bins wrap_long = binsof(cp_burst.wrap) && binsof(cp_len.long);\n  }\nendgroup",
      output: "Reports % hit across burst types, lengths, and legal cross bins; flags illegal_bins on protocol violations.",
      mistakes: ["Chasing 100% code coverage while missing functional cross-coverage (e.g., FIFO full + simultaneous wr/rd).", "Leaving unreachable crosses un-ignored."],
      iq: ["Difference between code coverage and functional coverage, and what is an `illegal_bin` vs `ignore_bin`?"],
      exercise: "Add a transition bin `(0 => 1 => 2 => 0)` tracking APB FSM phases.",
      related: [["Verification Lab", "verification.html"]]
    }
  ];
  window.SilogenixAcademy.init({ title: "SystemVerilog Academy", badge: "SV Academy", storageKey: "sgx_sv_academy_v1", groups, items });
})();
