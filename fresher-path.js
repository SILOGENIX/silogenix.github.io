/**
 * Silogenix — Fresher Learning Path (Homepage #foundation)
 * 9-stage beginner-to-RTL progression reusing window.SilogenixProgress and window.SilogenixWave.
 */
(function () {
  "use strict";

  const gridEl = document.getElementById("fp-stage-grid");
  const seqEl = document.getElementById("fp-seq-strip");
  const wsEl = document.getElementById("fp-workspace");
  const overallTxt = document.getElementById("fp-overall-text");
  const overallFill = document.getElementById("fp-overall-fill");
  if (!gridEl || !seqEl || !wsEl) return;

  const esc = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const getCompleted = () => (window.SilogenixProgress ? window.SilogenixProgress.getCompleted() : []);
  const toggleDone = (id) => (window.SilogenixProgress ? window.SilogenixProgress.toggleComplete(id) : false);
  const markDoneOnly = (id) => {
    if (!window.SilogenixProgress) return;
    if (!getCompleted().includes(id)) window.SilogenixProgress.toggleComplete(id);
  };

  const getSolvedChallenges = () => {
    try {
      const a = JSON.parse(localStorage.getItem("silogenix_rtl_challenges_solved_v3") || "[]");
      return Array.isArray(a) ? a : [];
    } catch (_) { return []; }
  };

  // Hardware Thinking Simulator presets (Stage 4)
  const HT_EXAMPLES = {
    mux2: {
      label: "2:1 MUX (Combinational)",
      rtl: `module mux2 (
  input  wire a, b, sel,
  output reg  y
);
  always @(*) begin
    if (sel) y = b;
    else     y = a; // Complete assignment -> MUX
  end
endmodule`,
      hwTitle: "Inferred Hardware: 2:1 Combinational Multiplexer",
      hwNote: "Every input branch assigns `y`, so synthesis builds pure combinational MUX gates (zero flip-flops, zero latches).",
      svg: `<svg viewBox="0 0 420 120" width="100%" style="font-family:var(--mono);"><rect x="14" y="18" width="84" height="28" rx="5" fill="#111D2E" stroke="#22C5E5"/><text x="56" y="36" fill="#22C5E5" font-size="9" text-anchor="middle">a / b</text><rect x="14" y="66" width="84" height="28" rx="5" fill="#111D2E" stroke="#F5B942"/><text x="56" y="84" fill="#F5B942" font-size="9" text-anchor="middle">sel</text><line x1="98" y1="32" x2="165" y2="38" stroke="#22C5E5" stroke-width="1.8"/><line x1="98" y1="80" x2="195" y2="80" stroke="#F5B942" stroke-width="1.8"/><polygon points="165,20 230,36 230,74 165,90" fill="#17263A" stroke="#00FF66" stroke-width="1.8"/><text x="197" y="59" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">MUX</text><line x1="230" y1="55" x2="310" y2="55" stroke="#00FF66" stroke-width="2"/><rect x="310" y="39" width="90" height="32" rx="6" fill="#0D261C" stroke="#00FF66"/><text x="355" y="59" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">y (comb)</text></svg>`,
      wave: {
        endTime: 40,
        signals: [{ name: "sel", width: 1 }, { name: "a", width: 1 }, { name: "b", width: 1 }, { name: "y", width: 1 }],
        timeline: [
          { time: 0, values: { sel: 0, a: 1, b: 0, y: 1 } },
          { time: 10, values: { sel: 0, a: 0, b: 1, y: 0 } },
          { time: 20, values: { sel: 1, a: 0, b: 1, y: 1 } },
          { time: 30, values: { sel: 1, a: 1, b: 0, y: 0 } }
        ]
      }
    },
    latch_bug: {
      label: "Unintended Latch (RTL Mistake)",
      rtl: `module bad_latch (
  input  wire en, d,
  output reg  q
);
  always @(*) begin
    if (en) q = d;
    // BUG: missing else! Hardware holds old q -> LATCH
  end
endmodule`,
      hwTitle: "Inferred Hardware: Level-Sensitive D-Latch (Hazard!)",
      hwNote: "Missing `else` in `always @(*)` forces hardware to remember `q` when `en=0`, creating a transparent latch that complicates STA.",
      svg: `<svg viewBox="0 0 420 120" width="100%" style="font-family:var(--mono);"><rect x="16" y="24" width="76" height="28" rx="5" fill="#111D2E" stroke="#22C5E5"/><text x="54" y="42" fill="#22C5E5" font-size="9" text-anchor="middle">d</text><rect x="16" y="68" width="76" height="28" rx="5" fill="#111D2E" stroke="#F87171"/><text x="54" y="86" fill="#F87171" font-size="9" text-anchor="middle">en (gate)</text><line x1="92" y1="38" x2="160" y2="38" stroke="#22C5E5" stroke-width="1.8"/><line x1="92" y1="82" x2="160" y2="82" stroke="#F87171" stroke-width="1.8"/><rect x="160" y="22" width="110" height="76" rx="8" fill="#17263A" stroke="#F5B942" stroke-width="1.8"/><text x="215" y="54" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">D-LATCH</text><text x="215" y="72" fill="#9AAABD" font-size="8" text-anchor="middle">Holds when en=0</text><line x1="270" y1="58" x2="325" y2="58" stroke="#F5B942" stroke-width="2"/><rect x="325" y="42" width="76" height="32" rx="6" fill="#111D2E" stroke="#F5B942"/><text x="363" y="62" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">q (held)</text></svg>`,
      wave: {
        endTime: 40,
        signals: [{ name: "en", width: 1 }, { name: "d", width: 1 }, { name: "q", width: 1 }],
        timeline: [
          { time: 0, values: { en: 1, d: 1, q: 1 } },
          { time: 10, values: { en: 0, d: 0, q: 1 } },
          { time: 20, values: { en: 0, d: 1, q: 1 } },
          { time: 30, values: { en: 1, d: 0, q: 0 } }
        ]
      }
    },
    dff_rst: {
      label: "D Flip-Flop (Sequential)",
      rtl: `module dff_rst (
  input  wire clk, rst_n, d,
  output reg  q
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) q <= 1'b0;
    else        q <= d; // Edge-triggered register
  end
endmodule`,
      hwTitle: "Inferred Hardware: Edge-Triggered D Flip-Flop",
      hwNote: "`always @(posedge clk ...)` with non-blocking `<=` infers a synchronous register that updates `q` only on rising clock edges.",
      svg: `<svg viewBox="0 0 420 120" width="100%" style="font-family:var(--mono);"><rect x="16" y="24" width="72" height="28" rx="5" fill="#111D2E" stroke="#22C5E5"/><text x="52" y="42" fill="#22C5E5" font-size="9" text-anchor="middle">d</text><rect x="16" y="68" width="72" height="28" rx="5" fill="#111D2E" stroke="#F5B942"/><text x="52" y="86" fill="#F5B942" font-size="9" text-anchor="middle">clk</text><line x1="88" y1="38" x2="165" y2="38" stroke="#22C5E5" stroke-width="1.8"/><line x1="88" y1="82" x2="165" y2="82" stroke="#F5B942" stroke-width="1.8"/><rect x="165" y="18" width="100" height="84" rx="8" fill="#17263A" stroke="#00FF66" stroke-width="1.8"/><polygon points="165,75 178,82 165,89" fill="none" stroke="#F5B942" stroke-width="1.5"/><text x="215" y="54" fill="#00FF66" font-size="10" font-weight="700" text-anchor="middle">DFF</text><text x="215" y="72" fill="#9AAABD" font-size="8" text-anchor="middle">rst_n clear</text><line x1="265" y1="52" x2="325" y2="52" stroke="#00FF66" stroke-width="2"/><rect x="325" y="36" width="76" height="32" rx="6" fill="#0D261C" stroke="#00FF66"/><text x="363" y="56" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">q (reg)</text></svg>`,
      wave: {
        endTime: 40,
        signals: [{ name: "clk", width: 1 }, { name: "rst_n", width: 1 }, { name: "d", width: 1 }, { name: "q", width: 1 }],
        timeline: [
          { time: 0, values: { clk: 0, rst_n: 0, d: 1, q: 0 } },
          { time: 5, values: { clk: 1, rst_n: 0, d: 1, q: 0 } },
          { time: 10, values: { clk: 0, rst_n: 1, d: 1, q: 0 } },
          { time: 15, values: { clk: 1, rst_n: 1, d: 1, q: 1 } },
          { time: 20, values: { clk: 0, rst_n: 1, d: 0, q: 1 } },
          { time: 25, values: { clk: 1, rst_n: 1, d: 0, q: 0 } }
        ]
      }
    },
    pipe2: {
      label: "2-Stage Pipeline (Datapath)",
      rtl: `module pipe2 (
  input  wire clk, v_in,
  input  wire [7:0] d_in,
  output reg  v_out,
  output reg  [7:0] q_out
);
  reg v_s1; reg [7:0] d_s1;
  always @(posedge clk) begin
    v_s1 <= v_in; d_s1 <= d_in + 8'd1;
    v_out <= v_s1; q_out <= d_s1 << 1;
  end
endmodule`,
      hwTitle: "Inferred Hardware: 2-Stage Pipelined Datapath + Valid Control",
      hwNote: "Splitting `d_in + 1` and `<< 1` across two register stages doubles max clock frequency (Fmax) at the cost of 1 extra cycle of latency.",
      svg: `<svg viewBox="0 0 420 120" width="100%" style="font-family:var(--mono);"><rect x="14" y="28" width="100" height="64" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="64" y="56" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">Stage 1: +1</text><text x="64" y="73" fill="#9AAABD" font-size="7.8" text-anchor="middle">v_s1, d_s1</text><line x1="114" y1="60" x2="155" y2="60" stroke="#22C5E5" stroke-width="1.8"/><rect x="155" y="28" width="100" height="64" rx="7" fill="#17263A" stroke="#F5B942"/><text x="205" y="56" fill="#F5B942" font-size="9" font-weight="700" text-anchor="middle">Stage 2: &lt;&lt;1</text><text x="205" y="73" fill="#9AAABD" font-size="7.8" text-anchor="middle">v_out, q_out</text><line x1="255" y1="60" x2="300" y2="60" stroke="#00FF66" stroke-width="2"/><rect x="300" y="34" width="104" height="52" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="352" y="64" fill="#00FF66" font-size="9" font-weight="700" text-anchor="middle">2-Cycle Pipe</text></svg>`,
      wave: {
        endTime: 40,
        signals: [{ name: "clk", width: 1 }, { name: "v_in", width: 1 }, { name: "d_in", width: 8 }, { name: "v_out", width: 1 }, { name: "q_out", width: 8 }],
        timeline: [
          { time: 0, values: { clk: 0, v_in: 1, d_in: 3, v_out: 0, q_out: 0 } },
          { time: 5, values: { clk: 1, v_in: 1, d_in: 3, v_out: 0, q_out: 0 } },
          { time: 10, values: { clk: 0, v_in: 0, d_in: 0, v_out: 0, q_out: 0 } },
          { time: 15, values: { clk: 1, v_in: 0, d_in: 0, v_out: 1, q_out: 8 } },
          { time: 20, values: { clk: 0, v_in: 0, d_in: 0, v_out: 1, q_out: 8 } },
          { time: 25, values: { clk: 1, v_in: 0, d_in: 0, v_out: 0, q_out: 2 } }
        ]
      }
    }
  };

  const STAGES = [
    {
      id: "fp_s1", num: "Stage 01", title: "VLSI Fundamentals", diff: "Beginner", time: "1.5 hrs", prereq: "None (Start Here)",
      short: "What VLSI & semiconductor chips are, ASIC vs FPGA, front-end vs back-end roles, fab basics, and EDA tools.",
      lessons: [
        {
          id: "fp_s1_l1", title: "What is VLSI, IC & Chip?",
          concept: "An Integrated Circuit (IC) packs millions to billions of tiny transistor switches onto a sliver of silicon wafer. Very Large Scale Integration (VLSI) is the engineering discipline of designing, verifying, and manufacturing those chips.",
          diagram: `<svg viewBox="0 0 460 110" width="100%" style="font-family:var(--mono);"><rect x="14" y="20" width="120" height="70" rx="8" fill="#111D2E" stroke="#22C5E5"/><text x="74" y="52" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">Transistors</text><text x="74" y="69" fill="#9AAABD" font-size="8" text-anchor="middle">CMOS Switches</text><line x1="134" y1="55" x2="175" y2="55" stroke="#22C5E5" stroke-width="1.8"/><rect x="175" y="20" width="120" height="70" rx="8" fill="#17263A" stroke="#F5B942"/><text x="235" y="52" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">Logic &amp; RTL</text><text x="235" y="69" fill="#9AAABD" font-size="8" text-anchor="middle">Gates, Regs, IPs</text><line x1="295" y1="55" x2="336" y2="55" stroke="#00FF66" stroke-width="1.8"/><rect x="336" y="20" width="110" height="70" rx="8" fill="#0D261C" stroke="#00FF66"/><text x="391" y="52" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">Silicon Die</text><text x="391" y="69" fill="#9AAABD" font-size="8" text-anchor="middle">Packaged IC</text></svg>`,
          example: "A smartphone SoC integrates CPU cores, GPU, memory controllers, and AI accelerators on one silicon die manufactured via photolithography on 300 mm wafers.",
          takeaways: ["ICs combine transistors, metal wires, and logic blocks on silicon.", "VLSI enables billions of transistors on a single chip.", "Manufacturing uses photolithography, etching, and doping in a cleanroom fab."],
          quiz: { q: "What does VLSI stand for?", opts: ["Very Large Scale Integration", "Virtual Logic Simulation Interface", "Variable Latch Static Interconnect"], ans: 0, exp: "VLSI stands for Very Large Scale Integration — integrating millions/billions of transistors onto one chip." }
        },
        {
          id: "fp_s1_l2", title: "ASIC vs FPGA & Front-End vs Back-End",
          concept: "An FPGA uses reconfigurable lookup tables (LUTs) so you can reprogram hardware in seconds. An ASIC (Application-Specific IC) is custom-manufactured silicon: higher upfront NRE cost, but much faster, smaller, and lower power in volume.",
          diagram: `<svg viewBox="0 0 460 110" width="100%" style="font-family:var(--mono);"><rect x="16" y="18" width="200" height="74" rx="8" fill="#111D2E" stroke="#22C5E5"/><text x="116" y="45" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">Front-End Design</text><text x="116" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Spec, RTL, Sim, Lint, CDC, Synth</text><line x1="216" y1="55" x2="246" y2="55" stroke="#00FF66" stroke-width="2"/><rect x="246" y="18" width="200" height="74" rx="8" fill="#0D261C" stroke="#00FF66"/><text x="346" y="45" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">Back-End (Physical)</text><text x="346" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Floorplan, Place, CTS, Route, GDSII</text></svg>`,
          example: "Front-end RTL engineers write synthesizable Verilog/SystemVerilog and run verification + lint + synthesis. Back-end physical design engineers turn the gate netlist into placed & routed GDSII masks using EDA tools (Genus/DC, Innovus/ICC2, PrimeTime, Verilator/VCS).",
          takeaways: ["FPGAs are reprogrammable and great for prototyping; ASICs win on PPA at scale.", "Front-end covers RTL, verification, lint, CDC, and synthesis.", "EDA tools automate simulation, synthesis, timing, and layout."],
          quiz: { q: "Which team converts a synthesized gate-level netlist into physical layout (GDSII)?", opts: ["Analog PCB Team", "Back-End / Physical Design Team", "Firmware Driver Team"], ans: 1, exp: "Back-end physical design engineers perform floorplanning, placement, CTS, routing, and DRC/LVS signoff to produce GDSII." }
        }
      ],
      links: [{ href: "asic-flow.html", label: "Explore 16-Stage ASIC Flow ->" }, { href: "topics.html", label: "Open Engineering Curriculum ->" }]
    },
    {
      id: "fp_s2", num: "Stage 02", title: "Digital Electronics", diff: "Beginner", time: "4 hrs", prereq: "Recommended: Stage 01",
      short: "Number systems, 2's complement, logic gates, Boolean algebra, K-maps, MUX/adders, flops, FSMs, setup/hold & resets.",
      lessons: [
        {
          id: "fp_s2_l1", title: "Number Systems & 2's Complement",
          concept: "Hardware wires only carry 0 (LOW) and 1 (HIGH). Multi-bit wires form binary, octal, or hexadecimal buses. Negative integers in hardware use 2's complement: invert all bits and add 1.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="16" y="20" width="130" height="60" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="81" y="45" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">+5 = 4'b0101</text><text x="81" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">MSB=0 (Positive)</text><line x1="146" y1="50" x2="180" y2="50" stroke="#F5B942" stroke-width="1.8"/><rect x="180" y="20" width="110" height="60" rx="7" fill="#17263A" stroke="#F5B942"/><text x="235" y="45" fill="#F5B942" font-size="9" font-weight="700" text-anchor="middle">~bits + 1</text><text x="235" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">1010 + 1</text><line x1="290" y1="50" x2="320" y2="50" stroke="#00FF66" stroke-width="1.8"/><rect x="320" y="20" width="126" height="60" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="383" y="45" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">-5 = 4'b1011</text><text x="383" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">MSB=1 (Negative)</text></svg>`,
          example: "In 4-bit signed 2's complement, range is -8 (`4'b1000`) to +7 (`4'b0111`). Hexadecimal groups 4 bits per digit (`4'b1011` = `4'hB`).",
          interactive: "num_lab",
          takeaways: ["2's complement lets the same adder hardware perform both addition and subtraction.", "Always check signed vs unsigned bit-width before arithmetic in RTL."],
          quiz: { q: "What is -3 in 4-bit 2's complement binary?", opts: ["4'b1011", "4'b1101", "4'b1100"], ans: 1, exp: "+3 is 0011 -> invert to 1100 -> add 1 = 1101 (-3)." }
        },
        {
          id: "fp_s2_l2", title: "Gates, Boolean Algebra, SOP/POS & K-Maps",
          concept: "AND, OR, NOT, NAND, NOR, and XOR form all combinational logic. De Morgan's laws (`~(A&B) = ~A|~B`, `~(A|B) = ~A&~B`) and Karnaugh maps (K-maps) simplify Sum-of-Products (SOP) and Product-of-Sums (POS) expressions into minimal gates.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="16" y="20" width="130" height="60" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="81" y="45" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">Truth Table</text><text x="81" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">SOP / POS Minterms</text><line x1="146" y1="50" x2="180" y2="50" stroke="#F5B942" stroke-width="1.8"/><rect x="180" y="20" width="120" height="60" rx="7" fill="#17263A" stroke="#F5B942"/><text x="240" y="45" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">K-Map Group</text><text x="240" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">Power-of-2 Pairs</text><line x1="300" y1="50" x2="332" y2="50" stroke="#00FF66" stroke-width="1.8"/><rect x="332" y="20" width="114" height="60" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="389" y="45" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">Minimal Gates</text><text x="389" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">Less Area &amp; Delay</text></svg>`,
          example: "Try building AND, NAND, and a 2:1 MUX interactively in the Silogenix Logic Simulator (`logic-play.html`) with live truth-table verification.",
          takeaways: ["NAND and NOR are universal gates.", "K-maps group adjacent 1s in powers of 2 (1, 2, 4, 8) to eliminate variables."],
          quiz: { q: "By De Morgan's theorem, ~(A | B) equals:", opts: ["~A | ~B", "~A & ~B", "A & B"], ans: 1, exp: "Inverting an OR produces AND of inverted inputs: ~(A | B) = ~A & ~B." }
        },
        {
          id: "fp_s2_l3", title: "Combinational, Sequential, Setup/Hold & Resets",
          concept: "Combinational blocks (MUX, decoder, encoder, comparator, adder) depend only on current inputs. Sequential blocks (latches, D flip-flops, registers, counters, FSMs) store state using a clock. Setup time is how long data must be stable BEFORE the clock edge; Hold time is how long it must stay stable AFTER.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="16" y="20" width="130" height="60" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="81" y="46" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">Comb Logic</text><text x="81" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">MUX, Adder, Dec</text><line x1="146" y1="50" x2="180" y2="50" stroke="#F5B942" stroke-width="1.8"/><rect x="180" y="20" width="130" height="60" rx="7" fill="#17263A" stroke="#F5B942"/><text x="245" y="46" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">D Flip-Flop</text><text x="245" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Setup + Hold Window</text><line x1="310" y1="50" x2="342" y2="50" stroke="#00FF66" stroke-width="1.8"/><rect x="342" y="20" width="104" height="60" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="394" y="46" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">FSM / Cntr</text><text x="394" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Clk &amp; Reset</text></svg>`,
          example: "Resets initialize flip-flops to a known safe state (0 or IDLE) at power-up so hardware never starts in an unknown `X` state.",
          takeaways: ["Combinational outputs react immediately; flip-flops update only on clock edges.", "Violating Setup or Hold time causes metastability."],
          quiz: { q: "Which timing parameter specifies how long data must remain stable AFTER the capture clock edge?", opts: ["Setup time", "Hold time", "Clock period"], ans: 1, exp: "Hold time (T_hold) requires data to remain stable after the active clock edge." }
        }
      ],
      links: [{ href: "logic-play.html", label: "Open Logic Simulator ->" }, { href: "timing.html", label: "Explore Setup/Hold Lab ->" }]
    },
    {
      id: "fp_s3", num: "Stage 03", title: "Verilog Programming for Beginners", diff: "Beginner", time: "3.5 hrs", prereq: "Recommended: Stage 02",
      short: "Modules, wire/reg, assign, always blocks, = vs <=, if/case, loops/generate, parameters, testbenches & waveforms.",
      lessons: [
        {
          id: "fp_s3_l1", title: "Modules, Ports, Wire/Reg & Continuous Assign",
          concept: "Unlike C/Python which run line-by-line on a CPU, Verilog describes concurrent hardware blocks (`module`) wired together. `wire` represents physical connections driven by `assign`; `reg` holds values driven inside procedural `always` blocks.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="20" y="20" width="180" height="60" rx="8" fill="#111D2E" stroke="#22C5E5"/><text x="110" y="45" fill="#22C5E5" font-size="9.5" font-weight="700" text-anchor="middle">assign y = a &amp; b;</text><text x="110" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Continuous wire driver</text><rect x="240" y="20" width="200" height="60" rx="8" fill="#17263A" stroke="#00FF66"/><text x="340" y="45" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">always @(*) / @(posedge)</text><text x="340" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Procedural reg driver</text></svg>`,
          example: `module and_gate (
  input  wire a, b,
  output wire y
);
  assign y = a & b; // Runs continuously in hardware
endmodule`,
          takeaways: ["Every `module` defines input/output ports and internal logic.", "Use `wire` with `assign`; use `reg` inside `always` blocks."],
          quiz: { q: "Which construct drives a `wire` continuously outside an `always` block?", opts: ["assign", "initial", "non-blocking <="], ans: 0, exp: "Continuous assignments (`assign`) drive nets (`wire`) continuously." }
        },
        {
          id: "fp_s3_l2", title: "Always Blocks: = vs <=, if/case, Parameters & Generate",
          concept: "Use blocking `=` inside `always @(*)` for combinational logic (`if/else`, `case`), and non-blocking `<=` inside `always @(posedge clk)` for flip-flops so all registers sample old values simultaneously. Use `parameter`/`localparam` for configurable bit-widths and `generate` for replicated hardware.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="20" y="20" width="195" height="60" rx="8" fill="#111D2E" stroke="#F5B942"/><text x="117" y="45" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">always @(*) -&gt; (=)</text><text x="117" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Combinational MUX / ALU</text><rect x="245" y="20" width="195" height="60" rx="8" fill="#0D261C" stroke="#00FF66"/><text x="342" y="45" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">always @(posedge) -&gt; (&lt;=)</text><text x="342" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Sequential Flip-Flops</text></svg>`,
          example: `always @(posedge clk or negedge rst_n) begin
  if (!rst_n) q <= {W{1'b0}};
  else        q <= d;
end`,
          takeaways: ["Never mix `=` and `<=` on the same register.", "Always include a `default` branch in `case` statements to avoid latches."],
          quiz: { q: "Which assignment operator should be used for flip-flops in `always @(posedge clk)`?", opts: ["Blocking (=)", "Non-blocking (<=)", "Continuous (assign)"], ans: 1, exp: "Non-blocking (`<=`) schedules updates after all RHS expressions are sampled at the clock edge." }
        },
        {
          id: "fp_s3_l3", title: "Testbench Basics, Clock/Reset & Waveforms",
          concept: "A testbench is non-synthesizable Verilog that instantiates your Design Under Test (DUT), generates a clock (`always #5 clk = ~clk;`), toggles inputs in `initial begin`, and checks outputs with `$display` / `$monitor` while plotting waveforms.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="18" y="20" width="125" height="60" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="80" y="46" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">TB Stimulus</text><text x="80" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">clk, rst_n, #delay</text><line x1="143" y1="50" x2="175" y2="50" stroke="#22C5E5" stroke-width="1.8"/><rect x="175" y="20" width="110" height="60" rx="7" fill="#17263A" stroke="#00FF66"/><text x="230" y="46" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">DUT</text><text x="230" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">Your RTL</text><line x1="285" y1="50" x2="317" y2="50" stroke="#00FF66" stroke-width="1.8"/><rect x="317" y="20" width="125" height="60" rx="7" fill="#0D261C" stroke="#F5B942"/><text x="379" y="46" fill="#F5B942" font-size="9" font-weight="700" text-anchor="middle">Check + Wave</text><text x="379" y="64" fill="#9AAABD" font-size="8" text-anchor="middle">PASS / FAIL</text></svg>`,
          example: "Open the RTL Playground (`verilog-play.html`) to edit RTL + testbench code live and inspect real GTKWave waveforms!",
          takeaways: ["Testbenches use `#delay` and `initial` blocks; synthesizable RTL does not.", "Inspect waveforms edge-by-edge whenever `$display` reports a mismatch."],
          quiz: { q: "Which block in a Verilog testbench drives sequential stimulus steps with `#delay`?", opts: ["initial begin ... end", "module port list", "localparam"], ans: 0, exp: "Testbenches drive timed stimulus sequences inside `initial` blocks." }
        }
      ],
      links: [{ href: "verilog-play.html", label: "Practice in RTL Playground ->" }]
    },
    {
      id: "fp_s4", num: "Stage 04", title: "Hardware Thinking & RTL Design", diff: "Beginner -> Interm.", time: "3 hrs", prereq: "Recommended: Stage 03",
      short: "How RTL infers MUXes, registers, latches, FSMs, pipelines, datapath vs control, plus live Hardware Thinking Simulator.",
      lessons: [
        {
          id: "fp_s4_l1", title: "Hardware Thinking Simulator: RTL -> Hardware -> Wave",
          concept: "Every line of synthesizable RTL builds physical hardware: `if/case` with complete assignments builds MUXes, `always @(posedge clk)` builds flip-flops, and missing `else` branches inside `always @(*)` accidentally infer latches.",
          interactive: "ht_sim",
          takeaways: ["Think in wires, MUXes, and registers—not software loops.", "Datapath moves/computes data; Control path (FSM/valid-ready) sequences when it happens.", "Pipelining inserts registers between combinational stages to boost clock frequency."],
          quiz: { q: "What hardware is accidentally inferred when an `if` inside `always @(*)` lacks an `else` or default value?", opts: ["A D Flip-Flop", "A Level-Sensitive Latch", "A Tristate Buffer"], ans: 1, exp: "Incomplete assignment in `always @(*)` forces hardware to hold the previous output, inferring a latch." }
        },
        {
          id: "fp_s4_l2", title: "FSMs, Pipelining & Datapath vs Control",
          concept: "Separate Datapath (ALU, counters, data registers) from Control Path (Finite State Machine driving `en`, `sel`, `valid`). Use 2-always or 3-always FSM templates with clean `IDLE` reset states.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="20" y="20" width="180" height="60" rx="8" fill="#111D2E" stroke="#F5B942"/><text x="110" y="45" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">Control FSM</text><text x="110" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">state -&gt; sel, ld_en</text><line x1="200" y1="50" x2="250" y2="50" stroke="#F5B942" stroke-width="1.8"/><rect x="250" y="20" width="190" height="60" rx="8" fill="#0D261C" stroke="#00FF66"/><text x="345" y="45" fill="#00FF66" font-size="9.5" font-weight="700" text-anchor="middle">Datapath Regs + ALU</text><text x="345" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">din -&gt; mux -&gt; dout</text></svg>`,
          example: "Check the Control vs Datapath microarchitecture diagram in `verilog-play.html` when inspecting `sync_fifo` or `fsm_seq`.",
          takeaways: ["Control decides WHEN; Datapath computes WHAT.", "Adding pipeline registers improves Fmax at the cost of latency cycles."],
          quiz: { q: "In an RTL block, what is the primary role of the Control Path?", opts: ["Compute 32-bit multiplications", "Generate enables, selects, and state sequencing", "Supply VDD power rails"], ans: 1, exp: "The Control Path (FSM/handshake logic) generates control signals (`sel`, `en`, `valid`) that steer the Datapath." }
        }
      ],
      links: [{ href: "verilog-play.html", label: "Inspect RTL Microarchitecture ->" }, { href: "synthesis.html", label: "Open Synthesis Explorer ->" }]
    },
    {
      id: "fp_s5", num: "Stage 05", title: "RTL Design Practice", diff: "Beginner -> Interm.", time: "6 hrs", prereq: "Recommended: Stage 04",
      short: "12 progressive hands-on Verilog exercises (gates, adders, mux, decoder, DFF, shift reg, counter, clk div, FSM, ALU, FIFO).",
      lessons: [
        {
          id: "fp_s5_l1", title: "12 Progressive RTL Exercises (Reusing Playground & Arena)",
          concept: "Master RTL design by writing and simulating 12 classic hardware blocks in increasing difficulty. Each exercise opens directly in Silogenix's existing RTL Playground or RTL Challenge Arena with starter RTL, self-checking testbench, simulation output, waveform, and reference explanation.",
          interactive: "rtl_12",
          takeaways: ["Always simulate edge cases (reset, zero, overflow, simultaneous read/write).", "Compare your waveform against the specification before checking the reference solution."],
          quiz: { q: "Which design combines both a combinational ALU/mux and sequential pointer registers?", opts: ["Half Adder", "Synchronous FIFO", "2-Input AND Gate"], ans: 1, exp: "A Synchronous FIFO combines write/read pointers, occupancy counter, memory array, and full/empty flag logic." }
        }
      ],
      links: [{ href: "challenges.html", label: "Open RTL Challenge Arena ->" }, { href: "verilog-play.html", label: "Open RTL IP Library ->" }]
    },
    {
      id: "fp_s6", num: "Stage 06", title: "Verification Fundamentals", diff: "Beginner -> Interm.", time: "3 hrs", prereq: "Recommended: Stage 05",
      short: "Why verification matters, testbench architecture, directed vs random tests, corner cases, SVA, coverage & waveform debugging.",
      lessons: [
        {
          id: "fp_s6_l1", title: "Testbenches, Directed vs Random & Corner Cases",
          concept: "Verification typically consumes 60–70% of an ASIC schedule because a single silicon bug requires an expensive mask respin. Directed tests check known cases; constrained-random tests uncover unexpected corner cases (wrap-around, back-to-back stalls, simultaneous reset).",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="16" y="20" width="130" height="60" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="81" y="45" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">Driver / Gen</text><text x="81" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">Directed + Random</text><line x1="146" y1="50" x2="180" y2="50" stroke="#22C5E5" stroke-width="1.8"/><rect x="180" y="20" width="110" height="60" rx="7" fill="#17263A" stroke="#F5B942"/><text x="235" y="45" fill="#F5B942" font-size="9.5" font-weight="700" text-anchor="middle">DUT</text><text x="235" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">RTL Under Test</text><line x1="290" y1="50" x2="322" y2="50" stroke="#00FF66" stroke-width="1.8"/><rect x="322" y="20" width="124" height="60" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="384" y="45" fill="#00FF66" font-size="9" font-weight="700" text-anchor="middle">Scoreboard</text><text x="384" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">Expected vs Actual</text></svg>`,
          example: "In Debug Arena (`debug-arena.html`), reproduce a failing FIFO overflow or counter wrap bug, inspect the waveform at the failure timestamp, and verify your RTL fix.",
          takeaways: ["Directed tests prove basic sanity; corner-case & random tests stress boundaries.", "Assertions (`assert property`) catch protocol bugs right when they happen; coverage tracks what scenarios ran."],
          quiz: { q: "What is the role of a Scoreboard in a verification testbench?", opts: ["Synthesize RTL into gates", "Compare actual DUT outputs against expected reference behavior", "Route clock trees"], ans: 1, exp: "A scoreboard checks DUT output transactions against a golden reference model." }
        }
      ],
      links: [{ href: "verification.html", label: "Open Verification & SVA Hub ->" }, { href: "debug-arena.html", label: "Enter Debug Arena ->" }]
    },
    {
      id: "fp_s7", num: "Stage 07", title: "ASIC Engineering Flow", diff: "Beginner -> Interm.", time: "2.5 hrs", prereq: "Recommended: Stage 06",
      short: "High-level RTL-to-GDSII roadmap: RTL, Lint, Verification, CDC/RDC, Synthesis, STA, DFT, Floorplan, Place, CTS, Route & Signoff.",
      lessons: [
        {
          id: "fp_s7_l1", title: "12 Key ASIC Stages: Purpose & Handoff Readiness",
          concept: "Before a chip reaches fabrication, RTL passes through front-end signoff (Lint, Functional Verification, CDC/RDC, Synthesis, STA, DFT) and back-end physical implementation (Floorplanning, Placement, CTS, Routing, Signoff DRC/LVS).",
          interactive: "asic_12",
          takeaways: ["Never run synthesis before RTL passes Lint and simulation.", "Always close CDC/RDC and SDC timing constraints before physical handoff."],
          quiz: { q: "Which stage checks for unintended latches, width mismatches, and combinational loops before synthesis?", opts: ["Routing", "RTL Lint", "CTS"], ans: 1, exp: "RTL Lint statically inspects code quality (latches, width mismatches, loops) before synthesis." }
        }
      ],
      links: [{ href: "asic-flow.html", label: "Open 16-Stage ASIC Flow ->" }, { href: "lint.html", label: "Open Lint Studio ->" }, { href: "cdc.html", label: "Open CDC Studio ->" }]
    },
    {
      id: "fp_s8", num: "Stage 08", title: "Linux, Shell & TCL Fundamentals", diff: "Beginner", time: "2.5 hrs", prereq: "Recommended: Stage 01+",
      short: "Essential Linux commands (pwd, ls, cd, grep, find, chmod), shell env vars, and EDA TCL scripting (variables, lists, procs, loops).",
      lessons: [
        {
          id: "fp_s8_l1", title: "Linux Commands, Permissions & Shell Scripting",
          concept: "Almost all commercial EDA tools (VCS, Xcelium, Genus, Innovus, PrimeTime) run on Linux servers. Knowing navigation (`pwd`, `ls`, `cd`), file ops (`mkdir`, `cp`, `mv`, `rm`), log inspection (`cat`, `less`, `grep`, `find`), permissions (`chmod`), and `$PATH` / `$PDK_ROOT` environment variables is mandatory.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="16" y="20" width="200" height="60" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="116" y="45" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">find rtl/ -name "*.v"</text><text x="116" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">Locate all Verilog files</text><rect x="240" y="20" width="204" height="60" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="342" y="45" fill="#00FF66" font-size="9" font-weight="700" text-anchor="middle">grep -rn "ERROR" sim.log</text><text x="342" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">Search simulation failures</text></svg>`,
          example: `export RTL_DIR=./src
mkdir -p sim_out
chmod +x run_sim.sh
grep -rn "FAIL" sim_out/sim.log`,
          takeaways: ["Use `grep` and `less` to inspect multi-megabyte EDA synthesis/timing logs.", "Use `export VAR=val` to configure tool paths and PDK locations."],
          quiz: { q: "Which Linux command recursively searches for the word `VIOLATED` inside `timing.rpt`?", opts: ["mkdir -p timing.rpt", "grep -n \"VIOLATED\" timing.rpt", "chmod 755 timing.rpt"], ans: 1, exp: "`grep -n` searches text patterns and prints matching line numbers." }
        },
        {
          id: "fp_s8_l2", title: "TCL Scripting for EDA & Synthesis Flows",
          concept: "Tool Command Language (TCL) is the universal scripting language inside Synthesis, STA, and P&R tools. You use `set` for variables, `list`/`foreach` for iterating over RTL files or clocks, `proc` for reusable functions, and `if`/`for` for flow control.",
          example: `set clk_period 5.0
set rtl_files [list top.v fifo.v]
proc report_clk {name per} {
  puts "Clock $name period = $per ns"
}
foreach f $rtl_files { puts "Reading $f" }
create_clock -name sys_clk -period $clk_period [get_ports clk]`,
          interactive: "tcl_lab",
          takeaways: ["TCL uses `$var` to read a variable and `[cmd args]` for command substitution.", "`foreach` lets you automate reading dozens of RTL files or generating timing reports."],
          quiz: { q: "In TCL, how do you assign the value `10.0` to a variable named `period`?", opts: ["var period = 10.0", "set period 10.0", "period := 10.0"], ans: 1, exp: "TCL assigns variables with `set <name> <value>`." }
        }
      ],
      links: [{ href: "synthesis.html", label: "See Synthesis TCL Flow ->" }, { href: "timing.html", label: "See SDC/TCL Constraints ->" }]
    },
    {
      id: "fp_s9", num: "Stage 09", title: "Fresher Job Readiness", diff: "Beginner -> Advanced", time: "3 hrs", prereq: "Recommended: Stages 01–08",
      short: "Digital & Verilog interview prep, waveform questions, debug rounds, ASIC flow Q&A, resume project framing & mock rounds.",
      lessons: [
        {
          id: "fp_s9_l1", title: "Interview Tiers, Resume Projects & Mock Readiness",
          concept: "Entry-level ASIC/RTL interviews test three pillars: (1) Digital fundamentals (setup/hold, FSMs, frequency division, gate sizing), (2) Clean synthesizable Verilog coding without latches, and (3) Explaining one end-to-end project clearly—architecture, verification strategy, bugs fixed, and trade-offs.",
          diagram: `<svg viewBox="0 0 460 100" width="100%" style="font-family:var(--mono);"><rect x="16" y="20" width="130" height="60" rx="7" fill="#111D2E" stroke="#22C5E5"/><text x="81" y="45" fill="#22C5E5" font-size="9" font-weight="700" text-anchor="middle">Beginner</text><text x="81" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">Gates, = vs &lt;=, Mux</text><rect x="165" y="20" width="130" height="60" rx="7" fill="#17263A" stroke="#F5B942"/><text x="230" y="45" fill="#F5B942" font-size="9" font-weight="700" text-anchor="middle">Intermediate</text><text x="230" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">FSM, FIFO, Setup/Hold</text><rect x="314" y="20" width="130" height="60" rx="7" fill="#0D261C" stroke="#00FF66"/><text x="379" y="45" fill="#00FF66" font-size="9" font-weight="700" text-anchor="middle">Advanced</text><text x="379" y="63" fill="#9AAABD" font-size="8" text-anchor="middle">CDC, AXI, Debug, Flow</text></svg>`,
          example: "When explaining a Sync/Async FIFO project on your resume: state the parameters (DEPTH, DATA_W), explain full/empty pointer logic, describe how your testbench tested corner cases, and share one bug you caught in waveforms.",
          takeaways: ["Practice drawing waveforms on paper/whiteboard before coding.", "Use Silogenix Guided Projects + IP Portfolio to export clean project summaries."],
          quiz: { q: "What makes a fresher RTL project stand out most in an interview?", opts: ["Copying unverified code without a testbench", "Explaining architecture, verification corner cases, waveforms, and trade-offs", "Memorizing tool GUI button names"], ans: 1, exp: "Interviewers look for clear architecture understanding, verification discipline, and debugging insight." }
        }
      ],
      links: [{ href: "interview.html", label: "Open Interview Prep (101+ Q&As) ->" }, { href: "projects.html", label: "Open Guided Projects ->" }, { href: "portfolio.html", label: "Build Resume Portfolio ->" }]
    }
  ];

  const RTL_12 = [
    ["1. Basic Logic Gates", "verilog-play.html?ip=logic_gates", "c1_gates"],
    ["2. Half & Full Adder", "verilog-play.html?ip=full_adder", "c2_adder"],
    ["3. Mux & Demux", "verilog-play.html?ip=mux2", "c3_mux"],
    ["4. Encoder & Decoder", "verilog-play.html?ip=prio_enc", "c4_enc"],
    ["5. Comparator", "verilog-play.html?ip=comparator_n", null],
    ["6. D Flip-Flop", "verilog-play.html?ip=dff", "c5_dff_cntr"],
    ["7. Shift Register", "verilog-play.html?ip=shift_reg", null],
    ["8. Up/Down Counter", "verilog-play.html?ip=counter4", "c5_dff_cntr"],
    ["9. Clock Divider", "verilog-play.html?ip=clk_div", "c6_clk_div"],
    ["10. FSM Sequence Detector", "verilog-play.html?ip=fsm_seq", "c8_fsm_seq"],
    ["11. Simple ALU", "verilog-play.html?ip=alu_ctrl", "c7_alu"],
    ["12. Synchronous FIFO", "verilog-play.html?ip=sync_fifo", "c11_sync_fifo"]
  ];

  const ASIC_12 = [
    ["1. RTL Design", "Write clean synthesizable Verilog", "No inferred latches; clean reset", "verilog-play.html"],
    ["2. Lint", "Static code & width checks", "0 width/latch/combo-loop warnings", "lint.html"],
    ["3. Verification", "Simulate directed & random TBs", "Scoreboard & assertions pass", "verification.html"],
    ["4. CDC & RDC", "Verify async clock/reset crossings", "2-FF / Gray FIFO / AASD verified", "cdc.html"],
    ["5. Synthesis", "Map RTL to std-cell gate netlist", "Area/timing targets + SDC clean", "synthesis.html"],
    ["6. STA", "Check setup & hold across corners", "WNS >= 0, TNS = 0", "timing.html"],
    ["7. DFT", "Insert scan chains & MBIST", "Shift/capture coverage clean", "labs.html"],
    ["8. Floorplan", "Die size, I/O pads & macro grid", "Low congestion & clean power ring", "asic-flow.html"],
    ["9. Placement", "Place standard cells cleanly", "Legalization & density balanced", "asic-flow.html"],
    ["10. CTS", "Build balanced clock distribution", "Target clock skew & latency met", "asic-flow.html"],
    ["11. Routing", "Wire metal layers & vias", "Zero opens/shorts", "asic-flow.html"],
    ["12. Signoff", "Final DRC, LVS, STA & IR drop", "Clean GDSII for foundry tapeout", "asic-flow.html"]
  ];

  function readStageFromUrl() {
    try {
      const qs = new URLSearchParams(window.location.search);
      const qStage = parseInt(qs.get("stage"), 10);
      if (qStage >= 1 && qStage <= STAGES.length) return { idx: qStage - 1, explicit: true };
      const hm = (window.location.hash || "").match(/^#foundation-stage-(\d+)$/);
      if (hm) {
        const hs = parseInt(hm[1], 10);
        if (hs >= 1 && hs <= STAGES.length) return { idx: hs - 1, explicit: true };
      }
    } catch (_) {}
    return { idx: 0, explicit: false };
  }

  function syncStageUrl(idx) {
    try {
      const targetHash = `#foundation-stage-${idx + 1}`;
      if (window.location.hash !== targetHash && window.history && window.history.replaceState) {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${targetHash}`);
      }
    } catch (_) {}
  }

  const initRoute = readStageFromUrl();
  let activeStageIdx = initRoute.idx;
  let activeLessonIdx = 0;
  let activeHtKey = "mux2";

  function stageDoneCount(stage) {
    const done = getCompleted();
    return stage.lessons.filter((l) => done.includes(l.id)).length;
  }

  function renderTopOverview() {
    const completedStages = STAGES.filter((s) => stageDoneCount(s) === s.lessons.length).length;
    if (overallTxt) overallTxt.textContent = `${completedStages} / ${STAGES.length} stages`;
    if (overallFill) overallFill.style.width = `${Math.round((completedStages / STAGES.length) * 100)}%`;

    seqEl.innerHTML = STAGES.map((s, idx) => {
      const isDone = stageDoneCount(s) === s.lessons.length;
      const cls = `fp-seq-node${idx === activeStageIdx ? " active" : ""}${isDone ? " done" : ""}`;
      return `${idx > 0 ? '<span class="fp-seq-arrow">&rarr;</span>' : ""}<button type="button" class="${cls}" data-fp-seq="${idx}">${esc(s.num)}: ${esc(s.title.split(" ")[0].replace(/,$/, ""))}${isDone ? " ✓" : ""}</button>`;
    }).join("");

    seqEl.querySelectorAll("[data-fp-seq]").forEach((b) => {
      b.addEventListener("click", () => {
        activeStageIdx = Number(b.dataset.fpSeq) || 0;
        activeLessonIdx = 0;
        renderAll(true, true);
      });
    });

    gridEl.innerHTML = STAGES.map((s, idx) => {
      const doneCnt = stageDoneCount(s);
      const totalCnt = s.lessons.length;
      const pct = Math.round((doneCnt / totalCnt) * 100);
      const isAct = idx === activeStageIdx;
      return `
        <article class="fp-stage-card${isAct ? " active" : ""}" data-fp-card="${idx}">
          <div class="fp-card-top">
            <span class="fp-stage-num">${esc(s.num)}</span>
            <span class="tag ${s.diff === "Beginner" ? "green" : ""}" style="margin:0;">${esc(s.diff)}</span>
          </div>
          <h3 style="margin:0;font-size:1.03rem;">${esc(s.title)}</h3>
          <p style="margin:0;font-size:0.86rem;color:var(--muted);line-height:1.45;">${esc(s.short)}</p>
          <div class="fp-meta-row">
            <span>Est. ${esc(s.time)}</span>
            <span>&bull;</span>
            <span>${totalCnt} lesson${totalCnt === 1 ? "" : "s"}</span>
            <span>&bull;</span>
            <span>${doneCnt}/${totalCnt} done</span>
          </div>
          <div class="fp-prereq">${esc(s.prereq)}</div>
          <div class="fp-card-foot">
            <div class="fp-prog-track"><div class="fp-prog-fill" style="width:${pct}%;"></div></div>
            <button type="button" class="btn btn-sm ${isAct ? "btn-primary" : "btn-ghost"}" data-fp-open="${idx}">Start Learning &rarr;</button>
          </div>
        </article>`;
    }).join("");

    gridEl.querySelectorAll("[data-fp-open]").forEach((b) => {
      b.addEventListener("click", () => {
        activeStageIdx = Number(b.dataset.fpOpen) || 0;
        activeLessonIdx = 0;
        renderAll(true, true);
      });
    });
  }

  function renderInteractiveWidget(lesson) {
    if (!lesson.interactive) return "";
    if (lesson.interactive === "num_lab") {
      return `
        <div class="fp-panel" style="margin-top:0.85rem;">
          <h4>Interactive Exercise: 4-Bit Signed / Unsigned Converter</h4>
          <div style="display:flex;flex-wrap:wrap;gap:0.65rem;align-items:center;margin-bottom:0.55rem;">
            <label style="font-size:0.82rem;">Decimal (-8 to +15): <input id="fp-num-inp" type="number" min="-8" max="15" value="-5" style="width:72px;padding:0.25rem 0.45rem;" /></label>
            <span id="fp-num-out" style="font-family:var(--mono);font-size:0.82rem;color:var(--accent);"></span>
          </div>
        </div>`;
    }
    if (lesson.interactive === "ht_sim") {
      const ex = HT_EXAMPLES[activeHtKey] || HT_EXAMPLES.mux2;
      return `
        <div class="fp-panel" style="margin-top:0.85rem;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.6rem;">
            <h4 style="margin:0;">Hardware Thinking Simulator (RTL &rarr; Block Diagram &rarr; Waveform)</h4>
            <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
              ${Object.keys(HT_EXAMPLES).map((k) => `<button type="button" class="btn btn-sm ${k === activeHtKey ? "btn-primary" : "btn-ghost"}" data-ht-key="${k}">${esc(HT_EXAMPLES[k].label)}</button>`).join("")}
            </div>
          </div>
          <div class="fp-ht-grid">
            <div>
              <div style="font-size:0.74rem;font-family:var(--mono);color:var(--muted);margin-bottom:0.25rem;">Verilog RTL</div>
              <pre class="code-block" style="margin:0;padding:0.75rem;font-size:0.78rem;"><code>${esc(ex.rtl)}</code></pre>
            </div>
            <div>
              <div style="font-size:0.74rem;font-family:var(--mono);color:var(--muted);margin-bottom:0.25rem;">${esc(ex.hwTitle)}</div>
              <div class="pd-topic-svg-wrap" style="padding:0.4rem;">${ex.svg}</div>
              <p style="margin:0.45rem 0 0;font-size:0.8rem;color:var(--muted);">${esc(ex.hwNote)}</p>
            </div>
          </div>
          <div id="fp-ht-wave" class="waveform-container" style="margin-top:0.75rem;padding:0;"></div>
        </div>`;
    }
    if (lesson.interactive === "rtl_12") {
      const solved = getSolvedChallenges();
      return `
        <div class="fp-panel" style="margin-top:0.85rem;">
          <h4>12 Beginner-to-Intermediate RTL Design Exercises</h4>
          <p style="font-size:0.82rem;color:var(--muted);margin-bottom:0.6rem;">Launch directly in the existing RTL Workbench or Challenge Arena (Arena solved: <strong>${solved.length}</strong>):</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:0.45rem;">
            ${RTL_12.map(([name, href, chId]) => {
              const isSolved = chId && solved.includes(chId);
              return `<a href="${href}" class="btn btn-sm btn-ghost" style="justify-content:space-between;text-align:left;"><span>${esc(name)}</span><span style="font-family:var(--mono);font-size:0.72rem;color:${isSolved ? "var(--green)" : "var(--accent)"};">${isSolved ? "✓" : "Run &rarr;"}</span></a>`;
            }).join("")}
          </div>
        </div>`;
    }
    if (lesson.interactive === "asic_12") {
      return `
        <div class="fp-panel" style="margin-top:0.85rem;">
          <h4>12-Stage RTL-to-GDSII Overview &amp; Readiness</h4>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:0.5rem;">
            ${ASIC_12.map(([st, does, req, href]) => `
              <a href="${href}" style="display:block;padding:0.55rem 0.65rem;border:1px solid var(--border);border-radius:8px;text-decoration:none;color:var(--text);">
                <div style="font-weight:700;font-size:0.82rem;color:var(--accent);">${esc(st)}</div>
                <div style="font-size:0.78rem;color:var(--muted);margin:0.15rem 0;">${esc(does)}</div>
                <div style="font-size:0.73rem;font-family:var(--mono);color:var(--green);">Gate: ${esc(req)}</div>
              </a>`).join("")}
          </div>
        </div>`;
    }
    if (lesson.interactive === "tcl_lab") {
      return `
        <div class="fp-panel" style="margin-top:0.85rem;">
          <h4>Interactive EDA TCL Command Check</h4>
          <p style="font-size:0.82rem;color:var(--muted);margin-bottom:0.45rem;">Type a TCL command to create a <code>10.0</code> ns clock named <code>clk</code> on port <code>clk</code> (hint: <code>create_clock -period 10.0 [get_ports clk]</code>):</p>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
            <input id="fp-tcl-inp" type="text" value="create_clock -period 10.0 [get_ports clk]" style="flex:1;min-width:240px;padding:0.35rem 0.55rem;font-family:var(--mono);font-size:0.8rem;" />
            <button type="button" id="fp-tcl-check" class="btn btn-sm btn-primary">Verify TCL</button>
          </div>
          <div id="fp-tcl-msg" style="margin-top:0.45rem;font-size:0.8rem;font-family:var(--mono);"></div>
        </div>`;
    }
    return "";
  }

  function renderWorkspace(scrollIntoView) {
    const stage = STAGES[activeStageIdx] || STAGES[0];
    const lesson = stage.lessons[activeLessonIdx] || stage.lessons[0];
    const done = getCompleted();
    const isLessonDone = done.includes(lesson.id);

    const hasNextLesson = activeLessonIdx + 1 < stage.lessons.length;
    const nextStage = STAGES[activeStageIdx + 1];
    const nextLabel = hasNextLesson
      ? `Next Lesson: ${stage.lessons[activeLessonIdx + 1].title} ->`
      : (nextStage ? `Next Stage: ${nextStage.num} (${nextStage.title}) ->` : "Pathway Complete!");

    wsEl.innerHTML = `
      <div class="fp-ws-head">
        <div>
          <span class="fp-stage-num">${esc(stage.num)} &bull; ${esc(stage.diff)} &bull; ${esc(stage.prereq)}</span>
          <h3 style="margin:0.2rem 0 0;font-size:1.2rem;">${esc(stage.title)}</h3>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;">
          <button type="button" id="fp-mark-done" class="btn btn-sm ${isLessonDone ? "btn-primary" : "btn-ghost"}">${isLessonDone ? "Completed ✓" : "Mark Lesson Complete"}</button>
          ${(stage.links || []).map((lk) => `<a href="${lk.href}" class="btn btn-sm btn-ghost">${esc(lk.label)}</a>`).join("")}
        </div>
      </div>

      <div class="fp-lesson-pills">
        ${stage.lessons.map((ls, i) => `<button type="button" class="fp-lesson-pill${i === activeLessonIdx ? " active" : ""}${done.includes(ls.id) ? " done" : ""}" data-fp-lesson="${i}">${i + 1}. ${esc(ls.title)}${done.includes(ls.id) ? " ✓" : ""}</button>`).join("")}
      </div>

      <div class="fp-ws-grid">
        <div class="fp-panel">
          <h4>1. Concept Explanation</h4>
          <p style="margin:0 0 0.75rem;font-size:0.9rem;line-height:1.6;">${esc(lesson.concept)}</p>
          ${lesson.diagram ? `<div style="margin-bottom:0.75rem;"><div style="font-size:0.74rem;font-family:var(--mono);color:var(--muted);margin-bottom:0.25rem;">2. Visual Diagram</div><div class="pd-topic-svg-wrap" style="padding:0.4rem;">${lesson.diagram}</div></div>` : ""}
          ${lesson.example ? `<div><div style="font-size:0.74rem;font-family:var(--mono);color:var(--muted);margin-bottom:0.25rem;">3. Practical Example</div><pre class="code-block" style="margin:0;padding:0.75rem;font-size:0.8rem;white-space:pre-wrap;"><code>${esc(lesson.example)}</code></pre></div>` : ""}
        </div>

        <div>
          <div class="fp-panel">
            <h4>Key Takeaways</h4>
            <ul class="fp-takeaways">
              ${(lesson.takeaways || []).map((t) => `<li>${esc(t)}</li>`).join("")}
            </ul>
          </div>

          ${lesson.quiz ? `
            <div class="fp-quiz-box">
              <div style="font-size:0.74rem;font-family:var(--mono);color:var(--accent);font-weight:700;">KNOWLEDGE-CHECK QUIZ</div>
              <div style="font-size:0.88rem;font-weight:600;margin-top:0.25rem;">${esc(lesson.quiz.q)}</div>
              <div class="fp-quiz-opts">
                ${lesson.quiz.opts.map((op, oi) => `<button type="button" class="fp-quiz-opt" data-fp-qopt="${oi}">${esc(op)}</button>`).join("")}
              </div>
              <div id="fp-quiz-feedback" style="margin-top:0.5rem;font-size:0.81rem;"></div>
            </div>` : ""}

          <div style="margin-top:0.85rem;display:flex;justify-content:flex-end;">
            <button type="button" id="fp-next-btn" class="btn btn-sm btn-primary" ${!hasNextLesson && !nextStage ? "disabled" : ""}>${esc(nextLabel)}</button>
          </div>
        </div>
      </div>

      ${renderInteractiveWidget(lesson)}
    `;

    wsEl.querySelectorAll("[data-fp-lesson]").forEach((b) => {
      b.addEventListener("click", () => {
        activeLessonIdx = Number(b.dataset.fpLesson) || 0;
        renderWorkspace(false);
      });
    });

    const markBtn = document.getElementById("fp-mark-done");
    if (markBtn) {
      markBtn.addEventListener("click", () => {
        toggleDone(lesson.id);
        renderAll(false);
      });
    }

    const nextBtn = document.getElementById("fp-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (hasNextLesson) {
          activeLessonIdx += 1;
        } else if (nextStage) {
          activeStageIdx += 1;
          activeLessonIdx = 0;
        }
        renderAll(true, true);
      });
    }

    wsEl.querySelectorAll("[data-fp-qopt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.fpQopt);
        const fb = document.getElementById("fp-quiz-feedback");
        wsEl.querySelectorAll("[data-fp-qopt]").forEach((b) => b.classList.remove("correct", "wrong"));
        if (idx === lesson.quiz.ans) {
          btn.classList.add("correct");
          markDoneOnly(lesson.id);
          if (fb) fb.innerHTML = `<span style="color:var(--green);font-weight:600;">Correct!</span> ${esc(lesson.quiz.exp)}`;
          renderTopOverview();
        } else {
          btn.classList.add("wrong");
          if (fb) fb.innerHTML = `<span style="color:var(--red);font-weight:600;">Not quite.</span> Try again or review the concept above.`;
        }
      });
    });

    // Wire Stage 2 Number System Lab
    const numInp = document.getElementById("fp-num-inp");
    const numOut = document.getElementById("fp-num-out");
    if (numInp && numOut) {
      const updateNum = () => {
        const v = Math.max(-8, Math.min(15, parseInt(numInp.value, 10) || 0));
        const bits4 = (v & 0xF).toString(2).padStart(4, "0");
        const hex1 = (v & 0xF).toString(16).toUpperCase();
        const signed = v < 0 ? `${v} (2's comp)` : (v >= 8 ? `${v} unsigned (${v - 16} if signed)` : `+${v}`);
        numOut.textContent = `4'b${bits4} | 4'h${hex1} | ${signed}`;
      };
      numInp.addEventListener("input", updateNum);
      updateNum();
    }

    // Wire Stage 4 Hardware Thinking Simulator + SilogenixWave
    wsEl.querySelectorAll("[data-ht-key]").forEach((b) => {
      b.addEventListener("click", () => {
        activeHtKey = b.dataset.htKey;
        renderWorkspace(false);
      });
    });
    const htWaveEl = document.getElementById("fp-ht-wave");
    if (htWaveEl && window.SilogenixWave) {
      const ex = HT_EXAMPLES[activeHtKey] || HT_EXAMPLES.mux2;
      window.SilogenixWave.render(htWaveEl, ex.wave, { illustrative: true, maxSignals: 6 });
    }

    // Wire Stage 8 TCL Command Check
    const tclBtn = document.getElementById("fp-tcl-check");
    const tclInp = document.getElementById("fp-tcl-inp");
    const tclMsg = document.getElementById("fp-tcl-msg");
    if (tclBtn && tclInp && tclMsg) {
      tclBtn.addEventListener("click", () => {
        const val = tclInp.value.trim();
        const ok = /create_clock\b/.test(val) && /-period\s+10(\.0+)?\b/.test(val) && /\[get_ports\s+clk\]/.test(val);
        tclMsg.style.color = ok ? "var(--green)" : "var(--amber)";
        tclMsg.textContent = ok
          ? "PASS: Valid SDC/TCL create_clock constraint targeting port `clk` at 10.0 ns (100 MHz)."
          : "Hint: Include `create_clock`, `-period 10.0`, and `[get_ports clk]`.";
      });
    }

    if (window.SilogenixHighlightStaticRtl) window.SilogenixHighlightStaticRtl(wsEl);
    if (scrollIntoView) wsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderAll(scrollIntoView, syncUrl) {
    if (syncUrl) syncStageUrl(activeStageIdx);
    renderTopOverview();
    renderWorkspace(scrollIntoView);
  }

  window.addEventListener("hashchange", () => {
    const r = readStageFromUrl();
    if (r.explicit && r.idx !== activeStageIdx) {
      activeStageIdx = r.idx;
      activeLessonIdx = 0;
      renderAll(true, false);
    }
  });

  renderAll(initRoute.explicit, false);
})();
