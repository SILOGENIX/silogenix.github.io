/* Silogenix Formal Verification Lab — Core Concepts + 10 Practical Projects (Precomputed CEX Demos) */
(function () {
  "use strict";
  const NOTICE = "PRECOMPUTED DEMO: Static GitHub Pages cannot run SymbiYosys/JasperGold/VC Formal live. Run these properties locally with `sby -f design.sby`.";
  const groups = [
    { id: "core", title: "1. Formal Fundamentals (1–6)", open: true },
    { id: "proj", title: "2. 10 Practical Formal Projects (7–16)", open: true }
  ];
  const items = [
    {
      id: "fv_fundamentals", group: "core", badge: "Formal Core", level: "Intermediate", est: "10 min", notice: NOTICE,
      title: "1. Formal Verification & Simulation vs Formal",
      summary: "Simulation tests sampled input trajectories; formal model checking explores <strong>all mathematically reachable input sequences</strong> simultaneously using SAT/SMT/BDD engines to either prove a property holds forever or return a minimal counterexample (CEX).",
      body: "<ul><li><strong>Simulation:</strong> Fast on huge SoCs, tests scenarios you write; misses rare corner cases.</li><li><strong>Formal (BMC):</strong> Bounded Model Checking exhaustively checks depth 0..k cycles (great for bug hunting).</li><li><strong>Formal (k-Induction / IC3/PDR):</strong> Unbounded proof for <em>all</em> cycles k → ∞.</li><li><strong>Sweet spot:</strong> Control-heavy IPs (arbiters, FIFOs, CDC, bridges, FSMs, CSRs, protocol rules).</li></ul>",
      iq: ["Why doesn't Bounded Model Checking (BMC) depth 40 prove a design bug-free forever?"]
    },
    {
      id: "fv_assert_assume", group: "core", badge: "Formal Core", level: "Intermediate", est: "10 min", notice: NOTICE,
      title: "2. Assertions, Assumptions & Over-Constraining",
      summary: "<code>assert</code> specifies the DUT guarantee; <code>assume</code> models the legal input environment; <code>cover</code> proves interesting states remain reachable (catching vacuous proofs from contradictory assumptions!).",
      rtl: "assume property (@(posedge clk) disable iff (!rst_n) !(full && wr_en));\nassert property (@(posedge clk) disable iff (!rst_n) count <= DEPTH);\ncover  property (@(posedge clk) disable iff (!rst_n) full);",
      mistakes: ["Forgetting to audit `assume` constraints — an accidental `assume(0)` proves every assertion vacuously!"],
      iq: ["How do you detect over-constrained assumptions in formal? (Run `cover` reachability checks!)"]
    },
    {
      id: "fv_safety_liveness", group: "core", badge: "Formal Core", level: "Advanced", est: "10 min", notice: NOTICE,
      title: "3. Safety vs Liveness Properties & Invariants",
      summary: "<strong>Safety</strong> states \"nothing bad ever happens\" (finite counterexample, e.g., `!overflow`, `$onehot0(gnt)`). <strong>Liveness</strong> states \"something good eventually happens\" (infinite lasso/loop CEX, e.g., `req |-> s_eventually gnt`).",
      iq: ["Why is a safety counterexample a finite trace whereas a liveness counterexample is a loop (lasso)?"]
    },
    {
      id: "fv_reachability_equiv", group: "core", badge: "Formal Core", level: "Advanced", est: "10 min", notice: NOTICE,
      title: "4. Reachability & Equivalence Checking (LEC)",
      summary: "Reachability finds whether a target state (deadlock, `DONE`, full FIFO) can be entered. Sequential/Combinational Equivalence Checking (SEC/LEC) proves an optimized RTL or gate netlist matches a golden reference across all inputs.",
      iq: ["When do you need Sequential Equivalence Checking (SEC) instead of combinational LEC?"]
    },
    {
      id: "fv_cex_deadlock", group: "core", badge: "Formal Core", level: "Advanced", est: "12 min", notice: NOTICE,
      title: "5. Counterexample (CEX) Analysis & Deadlock Detection",
      summary: "When an assertion fails, formal outputs the <strong>shortest legal input trace</strong> violating it. Walk backward from the failing cycle to separate real RTL bugs from missing environment `assume` constraints.",
      iq: ["What is the first thing to check when a formal assertion fails on cycle 1?"]
    },
    {
      id: "fv_statespace_cov", group: "core", badge: "Formal Core", level: "Advanced", est: "10 min", notice: NOTICE,
      title: "6. State-Space Explosion & Formal Coverage",
      summary: "Large counters, multipliers, and wide memories blow up SAT/SMT state space. Mitigate with abstraction (shrink `DATA_W`/`DEPTH`), black-boxing, cut-points, and helper invariants. Track COI (Cone of Influence), Proof Core, and cover reachability for formal signoff.",
      iq: ["Name 3 abstraction techniques to converge a deep formal proof."]
    },
    {
      id: "fv_proj_mux_equiv", group: "proj", badge: "Project 1", level: "Beginner", est: "8 min", notice: NOTICE,
      title: "7. Project: MUX Equivalence Checking",
      summary: "Prove an optimized ternary/gate-level 4:1 MUX produces identical output to a reference `case` MUX across all `{sel, d0..d3}` inputs.",
      rtl: "module mux_miter (input logic [1:0] sel, input logic [7:0] d0, d1, d2, d3);\n  logic [7:0] y_ref, y_opt;\n  mux4_ref u_ref (.*,.y(y_ref));\n  mux4_opt u_opt (.*,.y(y_opt));\n  always_comb assert (y_ref == y_opt);\nendmodule"
    },
    {
      id: "fv_proj_alu", group: "proj", badge: "Project 2", level: "Intermediate", est: "10 min", notice: NOTICE,
      title: "8. Project: ALU Formal Properties",
      summary: "Prove commutativity (`a+b == b+a`), identity (`a+0 == a`, `a^a == 0`), zero flag exactness, and carry overflow without enumerating 2^16 vectors.",
      rtl: "always_comb begin\n  if (op == 2'b00) assert ({carry, y} == ({1'b0,a} + {1'b0,b}));\n  assert (zero == (y == 8'd0));\nend"
    },
    {
      id: "fv_proj_counter", group: "proj", badge: "Project 3", level: "Intermediate", est: "10 min", notice: NOTICE,
      title: "9. Project: Counter Wrap & Hold Verification",
      summary: "Prove synchronous reset clears to 0, `!en` preserves state, and `q` increments mod-16 with no skipped values.",
      rtl: "assert property (@(posedge clk) $past(!rst_n) |-> q == 4'd0);\nassert property (@(posedge clk) disable iff (!rst_n) $past(!en && rst_n) |-> $stable(q));"
    },
    {
      id: "fv_proj_fifo_ovf", group: "proj", badge: "Project 4", level: "Advanced", est: "12 min", notice: NOTICE,
      title: "10. Project: FIFO Overflow Prevention (with Buggy CEX)",
      summary: "Intentional bug: unguarded `count <= count + 1` when `wr_en && full` wraps occupancy `4 → 5`, silently dropping `full` back to `0`!",
      rtl: "// Buggy: if (wr_en && !rd_en) count <= count + 3'd1;\n// Fixed: if ((wr_en && !full) && !(rd_en && !empty)) count <= count + 3'd1;\nassert property (@(posedge clk) disable iff (!rst_n) count <= 3'd4);\nassert property (@(posedge clk) disable iff (!rst_n) full == (count == 3'd4));",
      cexExplain: "Precomputed CEX for buggy RTL: sustained wr_en=1 pushes count 3 -> 4 (full=1) -> 5 (full drops to 0, assertion fails at t=50ns!).",
      cexWave: { endTime: 60, signals: [{ name: "clk", width: 1 }, { name: "wr_en", width: 1 }, { name: "count", width: 3 }, { name: "full", width: 1 }, { name: "assert_ok", width: 1 }], timeline: [{ time: 0, values: { clk: 0, wr_en: 1, count: 0, full: 0, assert_ok: 1 } }, { time: 10, values: { clk: 1, wr_en: 1, count: 1, full: 0, assert_ok: 1 } }, { time: 20, values: { clk: 0, wr_en: 1, count: 2, full: 0, assert_ok: 1 } }, { time: 30, values: { clk: 1, wr_en: 1, count: 3, full: 0, assert_ok: 1 } }, { time: 40, values: { clk: 0, wr_en: 1, count: 4, full: 1, assert_ok: 1 } }, { time: 50, values: { clk: 1, wr_en: 1, count: 5, full: 0, assert_ok: 0 } }] }
    },
    {
      id: "fv_proj_fifo_udf", group: "proj", badge: "Project 5", level: "Advanced", est: "10 min", notice: NOTICE,
      title: "11. Project: FIFO Underflow Prevention",
      summary: "Prove reading when `empty == 1` never decrements `count` from `0` to `7` (unsigned wraparound).",
      rtl: "assert property (@(posedge clk) disable iff (!rst_n) ($past(empty && !wr_en)) |-> empty && count == 0);"
    },
    {
      id: "fv_proj_fifo_order", group: "proj", badge: "Project 6", level: "Expert", est: "15 min", notice: NOTICE,
      title: "12. Project: FIFO Data Ordering (2-Symbol Formal Scoreboard)",
      summary: "Instead of modeling every entry, pick two arbitrary tracked indices `idx1 < idx2` (symbolic `(* anyconst *)`), capture `d1, d2` when written, and assert `d1` exits before `d2` on read! Scales to any FIFO depth in formal.",
      rtl: "// Symbolic 2-slot ordering proof (JasperGold / SymbiYosys pattern)\n// Track write_seq == const_seq1 -> save d1; write_seq == const_seq1+1 -> save d2\n// Assert read_seq == const_seq1 -> rdata == d1; read_seq == const_seq1+1 -> rdata == d2"
    },
    {
      id: "fv_proj_arb_mutex", group: "proj", badge: "Project 7", level: "Intermediate", est: "10 min", notice: NOTICE,
      title: "13. Project: Arbiter Mutual Exclusion (with Buggy CEX)",
      summary: "Intentional bug: parallel `if` statements (instead of `else if`) grant both `gnt0=1` and `gnt1=1` simultaneously when `req0 && req1`!",
      rtl: "// Buggy: if (req0) gnt0=1; if (req1) gnt1=1;\n// Fixed: if (req0) gnt0=1; else if (req1) gnt1=1;\nassert property (@(posedge clk) disable iff (!rst_n) $onehot0(gnt));",
      cexExplain: "Precomputed CEX for buggy RTL: solver sets req0=1, req1=1 on cycle 1 -> gnt=2'b11 violates $onehot0(gnt)!",
      cexWave: { endTime: 30, signals: [{ name: "clk", width: 1 }, { name: "req0", width: 1 }, { name: "req1", width: 1 }, { name: "gnt", width: 2 }, { name: "mutex_ok", width: 1 }], timeline: [{ time: 0, values: { clk: 0, req0: 0, req1: 0, gnt: 0, mutex_ok: 1 } }, { time: 10, values: { clk: 1, req0: 1, req1: 0, gnt: 1, mutex_ok: 1 } }, { time: 20, values: { clk: 0, req0: 1, req1: 1, gnt: 3, mutex_ok: 0 } }] }
    },
    {
      id: "fv_proj_arb_fair", group: "proj", badge: "Project 8", level: "Advanced", est: "12 min", notice: NOTICE,
      title: "14. Project: Arbiter Fairness (Bounded vs Liveness)",
      summary: "Prove that if master `i` holds `req[i]` asserted, it receives `gnt[i]` within `N-1` grants (round-robin bounded fairness) — catches fixed-priority starvation immediately!",
      rtl: "assert property (@(posedge clk) disable iff (!rst_n)\n  (req[1] && !gnt[1]) |-> ##[1:4] gnt[1]); // Bounded wait for 4-master RR"
    },
    {
      id: "fv_proj_apb", group: "proj", badge: "Project 9", level: "Advanced", est: "12 min", notice: NOTICE,
      title: "15. Project: APB Protocol Compliance",
      summary: "Verify `SETUP → ACCESS` transition, zero orphan `PENABLE`, and `PADDR`/`PWRITE`/`PWDATA` stability (on writes!) throughout `PREADY=0` wait states.",
      rtl: "assert property (@(posedge pclk) disable iff (!presetn) penable |-> psel);\nassert property (@(posedge pclk) disable iff (!presetn) (psel && !penable) |=> (psel && penable));\nassert property (@(posedge pclk) disable iff (!presetn) (psel && penable && !pready) |=> (psel && penable && $stable({paddr, pwrite}) && (!pwrite || $stable(pwdata))));"
    },
    {
      id: "fv_proj_fsm", group: "proj", badge: "Project 10", level: "Intermediate", est: "10 min", notice: NOTICE,
      title: "16. Project: FSM Reachability & Deadlock Freedom",
      summary: "Use `cover` to prove every legal FSM state (`IDLE, SETUP, ACCESS, DONE`) is reachable from reset, and `assert` to forbid illegal encodings or stuck states without outgoing transitions.",
      rtl: "cover  property (@(posedge clk) disable iff (!rst_n) state == DONE);\nassert property (@(posedge clk) disable iff (!rst_n) state inside {IDLE, SETUP, ACCESS, DONE});"
    }
  ];
  window.SilogenixAcademy.init({ title: "Formal Verification Lab", badge: "Formal Lab", storageKey: "sgx_formal_lab_v1", groups, items });
})();
