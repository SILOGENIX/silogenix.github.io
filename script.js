const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

// Mobile navigation toggle
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// --- Visual SVG Block Diagrams for Verilog Play ---
const DIAGRAMS = {
  full_adder: {
    label: "1-Bit Full Adder Gate View",
    svg: `<svg viewBox="0 0 380 180" width="100%" style="max-width:380px;font-family:ui-monospace,Menlo,monospace;">
      <text x="14" y="42" fill="#38bdf8" font-size="12" font-weight="700">a</text>
      <text x="14" y="72" fill="#38bdf8" font-size="12" font-weight="700">b</text>
      <text x="14" y="132" fill="#38bdf8" font-size="12" font-weight="700">cin</text>
      <line x1="36" y1="38" x2="105" y2="38" stroke="#38bdf8" stroke-width="1.8"/>
      <line x1="36" y1="68" x2="105" y2="68" stroke="#38bdf8" stroke-width="1.8"/>
      <line x1="36" y1="128" x2="210" y2="128" stroke="#38bdf8" stroke-width="1.8"/>
      <rect x="105" y="24" width="76" height="58" rx="8" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="143" y="57" fill="#e2e8f0" font-size="11" text-anchor="middle" font-weight="700">XOR1</text>
      <rect x="210" y="44" width="84" height="54" rx="8" fill="#111b2e" stroke="#4ade80" stroke-width="1.6"/>
      <text x="252" y="75" fill="#e2e8f0" font-size="11" text-anchor="middle" font-weight="700">SUM = ^</text>
      <line x1="181" y1="53" x2="210" y2="53" stroke="#94a3b8" stroke-width="1.6"/>
      <line x1="195" y1="128" x2="195" y2="82" stroke="#38bdf8" stroke-width="1.6"/>
      <line x1="195" y1="82" x2="210" y2="82" stroke="#38bdf8" stroke-width="1.6"/>
      <rect x="105" y="108" width="189" height="46" rx="8" fill="#111b2e" stroke="#f59e0b" stroke-width="1.6"/>
      <text x="200" y="135" fill="#fde68a" font-size="10.5" text-anchor="middle" font-weight="700">MAJ3 (ab | bc | ac)</text>
      <line x1="294" y1="71" x2="332" y2="71" stroke="#4ade80" stroke-width="2"/>
      <line x1="294" y1="131" x2="332" y2="131" stroke="#4ade80" stroke-width="2"/>
      <text x="338" y="75" fill="#4ade80" font-size="12" font-weight="700">sum</text>
      <text x="338" y="135" fill="#4ade80" font-size="12" font-weight="700">cout</text>
    </svg>`
  },
  half_adder: {
    label: "1-Bit Half Adder",
    svg: `<svg viewBox="0 0 360 165" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <text x="16" y="48" fill="#38bdf8" font-size="12" font-weight="700">a</text>
      <text x="16" y="118" fill="#38bdf8" font-size="12" font-weight="700">b</text>
      <line x1="36" y1="44" x2="120" y2="44" stroke="#38bdf8" stroke-width="1.8"/>
      <line x1="36" y1="114" x2="120" y2="114" stroke="#38bdf8" stroke-width="1.8"/>
      <line x1="74" y1="44" x2="74" y2="104" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="74" y1="104" x2="120" y2="104" stroke="#38bdf8" stroke-width="1.5"/>
      <line x1="90" y1="114" x2="90" y2="58" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 2"/>
      <line x1="90" y1="58" x2="120" y2="58" stroke="#38bdf8" stroke-width="1.5"/>
      <rect x="120" y="28" width="110" height="44" rx="8" fill="#111b2e" stroke="#4ade80" stroke-width="1.6"/>
      <text x="175" y="54" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">XOR (a ^ b)</text>
      <rect x="120" y="92" width="110" height="44" rx="8" fill="#111b2e" stroke="#f59e0b" stroke-width="1.6"/>
      <text x="175" y="118" fill="#fde68a" font-size="11.5" text-anchor="middle" font-weight="700">AND (a &amp; b)</text>
      <line x1="230" y1="50" x2="292" y2="50" stroke="#4ade80" stroke-width="2"/>
      <line x1="230" y1="114" x2="292" y2="114" stroke="#4ade80" stroke-width="2"/>
      <text x="298" y="54" fill="#4ade80" font-size="12" font-weight="700">sum</text>
      <text x="298" y="118" fill="#4ade80" font-size="12" font-weight="700">carry</text>
    </svg>`
  },
  logic_gates: {
    label: "Basic & Universal Gates",
    svg: `<svg viewBox="0 0 380 185" width="100%" style="max-width:380px;font-family:ui-monospace,Menlo,monospace;">
      <text x="12" y="96" fill="#38bdf8" font-size="12" font-weight="700">a, b</text>
      <line x1="48" y1="92" x2="88" y2="92" stroke="#38bdf8" stroke-width="2"/>
      <line x1="88" y1="24" x2="88" y2="162" stroke="#38bdf8" stroke-width="1.8"/>
      <g font-size="10.5" font-weight="700">
        <line x1="88" y1="24" x2="122" y2="24" stroke="#38bdf8" stroke-width="1.5"/>
        <rect x="122" y="11" width="120" height="25" rx="6" fill="#111b2e" stroke="#38bdf8"/>
        <text x="182" y="27" fill="#e2e8f0" text-anchor="middle">AND: a &amp; b</text>
        <line x1="242" y1="24" x2="288" y2="24" stroke="#4ade80" stroke-width="1.8"/>
        <text x="295" y="27" fill="#4ade80">y_and</text>

        <line x1="88" y1="58" x2="122" y2="58" stroke="#38bdf8" stroke-width="1.5"/>
        <rect x="122" y="45" width="120" height="25" rx="6" fill="#111b2e" stroke="#38bdf8"/>
        <text x="182" y="61" fill="#e2e8f0" text-anchor="middle">OR: a | b</text>
        <line x1="242" y1="58" x2="288" y2="58" stroke="#4ade80" stroke-width="1.8"/>
        <text x="295" y="61" fill="#4ade80">y_or</text>

        <line x1="88" y1="92" x2="122" y2="92" stroke="#38bdf8" stroke-width="1.5"/>
        <rect x="122" y="79" width="120" height="25" rx="6" fill="#111b2e" stroke="#a78bfa"/>
        <text x="182" y="95" fill="#e2e8f0" text-anchor="middle">XOR: a ^ b</text>
        <line x1="242" y1="92" x2="288" y2="92" stroke="#4ade80" stroke-width="1.8"/>
        <text x="295" y="95" fill="#4ade80">y_xor</text>

        <line x1="88" y1="126" x2="122" y2="126" stroke="#38bdf8" stroke-width="1.5"/>
        <rect x="122" y="113" width="120" height="25" rx="6" fill="#111b2e" stroke="#f59e0b"/>
        <text x="182" y="129" fill="#fde68a" text-anchor="middle">NAND: ~(a &amp; b)</text>
        <line x1="242" y1="126" x2="288" y2="126" stroke="#4ade80" stroke-width="1.8"/>
        <text x="295" y="129" fill="#4ade80">y_nand</text>

        <line x1="88" y1="160" x2="122" y2="160" stroke="#38bdf8" stroke-width="1.5"/>
        <rect x="122" y="147" width="120" height="25" rx="6" fill="#111b2e" stroke="#f59e0b"/>
        <text x="182" y="163" fill="#fde68a" text-anchor="middle">NOR: ~(a | b)</text>
        <line x1="242" y1="160" x2="288" y2="160" stroke="#4ade80" stroke-width="1.8"/>
        <text x="295" y="163" fill="#4ade80">y_nor</text>
      </g>
    </svg>`
  },
  dff: {
    label: "Edge-Triggered D Flip-Flop",
    svg: `<svg viewBox="0 0 360 175" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="118" y="34" width="124" height="106" rx="10" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>
      <text x="134" y="62" fill="#94a3b8" font-size="12" font-weight="700">D</text>
      <text x="220" y="62" fill="#4ade80" font-size="12" font-weight="700">Q</text>
      <text x="180" y="92" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">D-FF</text>
      <text x="180" y="109" fill="#94a3b8" font-size="10" text-anchor="middle">posedge clk</text>
      <polygon points="118,110 132,118 118,126" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
      <line x1="56" y1="58" x2="118" y2="58" stroke="#38bdf8" stroke-width="2"/>
      <text x="34" y="62" fill="#38bdf8" font-size="12" font-weight="700">d</text>
      <line x1="56" y1="118" x2="118" y2="118" stroke="#f59e0b" stroke-width="2"/>
      <text x="20" y="122" fill="#f59e0b" font-size="12" font-weight="700">clk</text>
      <line x1="180" y1="12" x2="180" y2="34" stroke="#a78bfa" stroke-width="1.8"/>
      <text x="188" y="22" fill="#a78bfa" font-size="11" font-weight="700">rst</text>
      <line x1="242" y1="58" x2="304" y2="58" stroke="#4ade80" stroke-width="2"/>
      <text x="312" y="62" fill="#4ade80" font-size="12" font-weight="700">q</text>
    </svg>`
  },
  mux2: {
    label: "4-Bit 2:1 Multiplexer",
    svg: `<svg viewBox="0 0 360 175" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <polygon points="130,26 230,48 230,124 130,146" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>
      <text x="144" y="62" fill="#94a3b8" font-size="11" font-weight="700">0</text>
      <text x="144" y="116" fill="#94a3b8" font-size="11" font-weight="700">1</text>
      <text x="184" y="90" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">MUX</text>
      <line x1="58" y1="58" x2="130" y2="58" stroke="#38bdf8" stroke-width="2"/>
      <text x="14" y="62" fill="#38bdf8" font-size="11.5" font-weight="700">d0[3:0]</text>
      <line x1="58" y1="112" x2="130" y2="112" stroke="#38bdf8" stroke-width="2"/>
      <text x="14" y="116" fill="#38bdf8" font-size="11.5" font-weight="700">d1[3:0]</text>
      <line x1="180" y1="136" x2="180" y2="162" stroke="#f59e0b" stroke-width="2"/>
      <text x="188" y="162" fill="#f59e0b" font-size="12" font-weight="700">sel</text>
      <line x1="230" y1="86" x2="294" y2="86" stroke="#4ade80" stroke-width="2"/>
      <text x="300" y="90" fill="#4ade80" font-size="11.5" font-weight="700">y[3:0]</text>
    </svg>`
  },
  counter4: {
    label: "4-Bit Synchronous Counter",
    svg: `<svg viewBox="0 0 380 175" width="100%" style="max-width:380px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="78" y="46" width="76" height="48" rx="8" fill="#111b2e" stroke="#a78bfa" stroke-width="1.6"/>
      <text x="116" y="74" fill="#e2e8f0" font-size="12" text-anchor="middle" font-weight="700">+ 1</text>
      <rect x="190" y="38" width="96" height="72" rx="8" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>
      <text x="238" y="70" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">REG [3:0]</text>
      <text x="238" y="88" fill="#f59e0b" font-size="10" text-anchor="middle">en / rst</text>
      <line x1="154" y1="70" x2="190" y2="70" stroke="#38bdf8" stroke-width="2"/>
      <line x1="286" y1="70" x2="340" y2="70" stroke="#4ade80" stroke-width="2"/>
      <text x="312" y="60" fill="#4ade80" font-size="11" font-weight="700">count</text>
      <path d="M 308 70 L 308 136 L 52 136 L 52 70 L 78 70" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4 2"/>
      <line x1="215" y1="110" x2="215" y2="148" stroke="#f59e0b" stroke-width="1.8"/>
      <text x="200" y="162" fill="#f59e0b" font-size="11" font-weight="700">clk</text>
      <line x1="255" y1="110" x2="255" y2="148" stroke="#a78bfa" stroke-width="1.8"/>
      <text x="245" y="162" fill="#a78bfa" font-size="11" font-weight="700">rst/en</text>
    </svg>`
  },
  jk_ff: {
    label: "Edge-Triggered JK Flip-Flop",
    svg: `<svg viewBox="0 0 360 175" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">
      <rect x="118" y="28" width="124" height="118" rx="10" fill="#111b2e" stroke="#a78bfa" stroke-width="2"/>
      <text x="134" y="56" fill="#94a3b8" font-size="12" font-weight="700">J</text>
      <text x="134" y="126" fill="#94a3b8" font-size="12" font-weight="700">K</text>
      <text x="220" y="62" fill="#4ade80" font-size="12" font-weight="700">Q</text>
      <text x="180" y="92" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">JK-FF</text>
      <polygon points="118,80 132,88 118,96" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
      <line x1="56" y1="52" x2="118" y2="52" stroke="#38bdf8" stroke-width="2"/>
      <text x="34" y="56" fill="#38bdf8" font-size="12" font-weight="700">j</text>
      <line x1="56" y1="88" x2="118" y2="88" stroke="#f59e0b" stroke-width="2"/>
      <text x="20" y="92" fill="#f59e0b" font-size="12" font-weight="700">clk</text>
      <line x1="56" y1="122" x2="118" y2="122" stroke="#38bdf8" stroke-width="2"/>
      <text x="34" y="126" fill="#38bdf8" font-size="12" font-weight="700">k</text>
      <line x1="242" y1="58" x2="304" y2="58" stroke="#4ade80" stroke-width="2"/>
      <text x="312" y="62" fill="#4ade80" font-size="12" font-weight="700">q</text>
    </svg>`
  }
};

// --- Verilog Play (runs on verilog-play.html) ---
const PRESETS = {
  full_adder: {
    title: "Full Adder",
    desc: "3-input combinational adder generating sum and carry-out.",
    rtlFile: "full_adder.v",
    tbFile: "tb_full_adder.v",
    rtl: `module full_adder (
  input  wire a,
  input  wire b,
  input  wire cin,
  output wire sum,
  output wire cout
);
  // Try editing the equations or using: assign {cout, sum} = a + b + cin;
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule`,
    tb: `module tb_full_adder;
  reg a;
  reg b;
  reg cin;
  wire sum;
  wire cout;

  full_adder dut (
    .a(a),
    .b(b),
    .cin(cin),
    .sum(sum),
    .cout(cout)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b cin=%b -> sum=%b cout=%b", $time, a, b, cin, sum, cout);
    a = 0; b = 0; cin = 0;
    #10 a = 0; b = 0; cin = 1;
    #10 a = 0; b = 1; cin = 0;
    #10 a = 0; b = 1; cin = 1;
    #10 a = 1; b = 0; cin = 0;
    #10 a = 1; b = 0; cin = 1;
    #10 a = 1; b = 1; cin = 0;
    #10 a = 1; b = 1; cin = 1;
    #10 $finish;
  end
endmodule`
  },
  half_adder: {
    title: "Half Adder",
    desc: "2-input combinational adder computing sum (XOR) and carry (AND).",
    rtlFile: "half_adder.v",
    tbFile: "tb_half_adder.v",
    rtl: `module half_adder (
  input  wire a,
  input  wire b,
  output wire sum,
  output wire carry
);
  assign sum   = a ^ b;
  assign carry = a & b;
endmodule`,
    tb: `module tb_half_adder;
  reg a;
  reg b;
  wire sum;
  wire carry;

  half_adder dut (
    .a(a),
    .b(b),
    .sum(sum),
    .carry(carry)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> sum=%b carry=%b", $time, a, b, sum, carry);
    a = 0; b = 0;
    #10 a = 0; b = 1;
    #10 a = 1; b = 0;
    #10 a = 1; b = 1;
    #10 $finish;
  end
endmodule`
  },
  logic_gates: {
    title: "Basic Gate Logics",
    desc: "AND, OR, XOR, NAND, and NOR gates evaluated across all 2-bit inputs.",
    rtlFile: "logic_gates.v",
    tbFile: "tb_logic_gates.v",
    rtl: `module logic_gates (
  input  wire a,
  input  wire b,
  output wire y_and,
  output wire y_or,
  output wire y_xor,
  output wire y_nand,
  output wire y_nor
);
  assign y_and  = a & b;
  assign y_or   = a | b;
  assign y_xor  = a ^ b;
  assign y_nand = ~(a & b);
  assign y_nor  = ~(a | b);
endmodule`,
    tb: `module tb_logic_gates;
  reg a;
  reg b;
  wire y_and, y_or, y_xor, y_nand, y_nor;

  logic_gates dut (
    .a(a),
    .b(b),
    .y_and(y_and),
    .y_or(y_or),
    .y_xor(y_xor),
    .y_nand(y_nand),
    .y_nor(y_nor)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> AND=%b OR=%b XOR=%b NAND=%b NOR=%b",
             $time, a, b, y_and, y_or, y_xor, y_nand, y_nor);
    a = 0; b = 0;
    #10 a = 0; b = 1;
    #10 a = 1; b = 0;
    #10 a = 1; b = 1;
    #10 $finish;
  end
endmodule`
  },
  dff: {
    title: "D Flip-Flop (Flop Logic)",
    desc: "Positive-edge-triggered D flip-flop with synchronous active-high reset.",
    rtlFile: "dff_sync.v",
    tbFile: "tb_dff_sync.v",
    rtl: `module dff_sync (
  input  wire clk,
  input  wire rst,
  input  wire d,
  output reg  q
);
  // Try changing to: always @(posedge clk or posedge rst) for async reset
  always @(posedge clk) begin
    if (rst)
      q <= 1'b0;
    else
      q <= d;
  end
endmodule`,
    tb: `module tb_dff_sync;
  reg clk;
  reg rst;
  reg d;
  wire q;

  dff_sync dut (
    .clk(clk),
    .rst(rst),
    .d(d),
    .q(q)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | clk=%b rst=%b d=%b -> q=%b", $time, clk, rst, d, q);
    clk = 0; rst = 1; d = 0;
    #12 rst = 0; d = 1;
    #20 d = 0;
    #20 d = 1;
    #15 $finish;
  end
endmodule`
  },
  mux2: {
    title: "2:1 Multiplexer",
    desc: "4-bit 2-to-1 multiplexer selecting between d0 and d1 using sel.",
    rtlFile: "mux2.v",
    tbFile: "tb_mux2.v",
    rtl: `module mux2 (
  input  wire [3:0] d0,
  input  wire [3:0] d1,
  input  wire sel,
  output wire [3:0] y
);
  assign y = sel ? d1 : d0;
endmodule`,
    tb: `module tb_mux2;
  reg [3:0] d0;
  reg [3:0] d1;
  reg sel;
  wire [3:0] y;

  mux2 dut (
    .d0(d0),
    .d1(d1),
    .sel(sel),
    .y(y)
  );

  initial begin
    $monitor("t=%0t ns | sel=%b d0=%h d1=%h -> y=%h", $time, sel, d0, d1, y);
    d0 = 4'h3; d1 = 4'hA; sel = 0;
    #10 sel = 1;
    #10 d1 = 4'hE;
    #10 sel = 0; d0 = 4'h7;
    #10 $finish;
  end
endmodule`
  },
  counter4: {
    title: "4-Bit Up-Counter",
    desc: "Sequential 4-bit counter with asynchronous reset and clock enable.",
    rtlFile: "counter4.v",
    tbFile: "tb_counter4.v",
    rtl: `module counter4 (
  input  wire clk,
  input  wire rst,
  input  wire en,
  output reg [3:0] count
);
  always @(posedge clk or posedge rst) begin
    if (rst)
      count <= 4'b0000;
    else if (en)
      count <= count + 4'd1;
  end
endmodule`,
    tb: `module tb_counter4;
  reg clk;
  reg rst;
  reg en;
  wire [3:0] count;

  counter4 dut (
    .clk(clk),
    .rst(rst),
    .en(en),
    .count(count)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | clk=%b rst=%b en=%b -> count=%d (4'b%b)", $time, clk, rst, en, count, count);
    clk = 0; rst = 1; en = 0;
    #12 rst = 0; en = 1;
    #50 en = 0;
    #20 rst = 1;
    #10 $finish;
  end
endmodule`
  },
  jk_ff: {
    title: "JK Flip-Flop",
    desc: "Clocked JK flip-flop supporting Hold (00), Reset (01), Set (10), and Toggle (11).",
    rtlFile: "jk_ff.v",
    tbFile: "tb_jk_ff.v",
    rtl: `module jk_ff (
  input  wire clk,
  input  wire j,
  input  wire k,
  output reg  q
);
  always @(posedge clk) begin
    case ({j, k})
      2'b00: q <= q;
      2'b01: q <= 1'b0;
      2'b10: q <= 1'b1;
      2'b11: q <= ~q;
    endcase
  end
endmodule`,
    tb: `module tb_jk_ff;
  reg clk, j, k;
  wire q;

  jk_ff dut (
    .clk(clk),
    .j(j),
    .k(k),
    .q(q)
  );

  always #5 clk = ~clk;

  initial begin
    $monitor("t=%0t ns | clk=%b j=%b k=%b -> q=%b", $time, clk, j, k, q);
    clk = 0; j = 1; k = 0;
    #12 j = 0; k = 0;
    #10 j = 0; k = 1;
    #10 j = 1; k = 1;
    #30 $finish;
  end
endmodule`
  },
  custom: {
    title: "Custom RTL Sandbox",
    desc: "Write your own Verilog module and testbench—click Save Custom to keep your edits locally.",
    rtlFile: "custom_rtl.v",
    tbFile: "tb_custom.v",
    rtl: `module my_design (
  input  wire a,
  input  wire b,
  output wire y
);
  // Customize your Verilog RTL here
  assign y = a & b;
endmodule`,
    tb: `module tb_my_design;
  reg a, b;
  wire y;

  my_design dut (
    .a(a),
    .b(b),
    .y(y)
  );

  initial begin
    $monitor("t=%0t ns | a=%b b=%b -> y=%b", $time, a, b, y);
    a = 0; b = 0;
    #10 a = 0; b = 1;
    #10 a = 1; b = 0;
    #10 a = 1; b = 1;
    #10 $finish;
  end
endmodule`
  }
};

const rtlEditor = document.getElementById("rtl-editor");
const tbEditor = document.getElementById("tb-editor");

if (rtlEditor && tbEditor && window.VeltrixVerilog) {
  const presetSelect = document.getElementById("preset-select");
  const selectButtons = document.querySelectorAll(".vp-select-btn");
  const exampleHeading = document.getElementById("example-heading");
  const exampleDesc = document.getElementById("example-desc");
  const rtlFilename = document.getElementById("rtl-filename");
  const tbFilename = document.getElementById("tb-filename");
  const diagramLabel = document.getElementById("diagram-label");
  const diagramContainer = document.getElementById("diagram-container");
  const saveCustomBtn = document.getElementById("save-custom-btn");
  const runBtn = document.getElementById("run-btn");
  const resetBtn = document.getElementById("reset-btn");
  const autoRunCheckbox = document.getElementById("auto-run");
  const simStatus = document.getElementById("sim-status");
  const simConsole = document.getElementById("sim-console");
  const logCount = document.getElementById("log-count");
  const waveContainer = document.getElementById("waveform-container");
  const waveRange = document.getElementById("wave-range");
  const waveHover = document.getElementById("wave-hover");
  let currentKey = "full_adder";

  try {
    const saved = localStorage.getItem("veltrix_custom_rtl");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.rtl && parsed.tb) {
        PRESETS.custom.rtl = parsed.rtl;
        PRESETS.custom.tb = parsed.tb;
      }
    }
  } catch (_) {}

  function buildCustomBlockSvg(rtlText) {
    const modMatch = rtlText.match(/module\s+([a-zA-Z_]\w*)/);
    const modName = modMatch ? modMatch[1] : "custom";
    const inputs = [];
    const outputs = [];
    const lines = rtlText.split(/\r?\n/);
    for (const ln of lines) {
      const inM = ln.match(/\binput\b(?:\s+(?:wire|reg|logic))?(?:\s*\[[^\]]+\])?\s+([^;)]+)/);
      if (inM) inM[1].split(",").forEach((s) => { const n = s.trim(); if (n) inputs.push(n); });
      const outM = ln.match(/\boutput\b(?:\s+(?:wire|reg|logic))?(?:\s*\[[^\]]+\])?\s+([^;)]+)/);
      if (outM) outM[1].split(",").forEach((s) => { const n = s.trim(); if (n) outputs.push(n); });
    }
    const maxPins = Math.max(inputs.length, outputs.length, 2);
    const h = Math.max(135, 44 + maxPins * 28);
    let svg = `<svg viewBox="0 0 360 ${h}" width="100%" style="max-width:360px;font-family:ui-monospace,Menlo,monospace;">`;
    svg += `<rect x="112" y="18" width="136" height="${h - 36}" rx="10" fill="#111b2e" stroke="#38bdf8" stroke-width="2"/>`;
    svg += `<text x="180" y="${h / 2 + 4}" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="700">${modName}</text>`;
    inputs.slice(0, 6).forEach((p, idx) => {
      const y = 38 + idx * 26;
      svg += `<line x1="60" y1="${y}" x2="112" y2="${y}" stroke="#38bdf8" stroke-width="1.8"/>`;
      svg += `<text x="54" y="${y + 4}" fill="#38bdf8" font-size="11" text-anchor="end">${p}</text>`;
    });
    outputs.slice(0, 6).forEach((p, idx) => {
      const y = 38 + idx * 26;
      svg += `<line x1="248" y1="${y}" x2="300" y2="${y}" stroke="#4ade80" stroke-width="1.8"/>`;
      svg += `<text x="306" y="${y + 4}" fill="#4ade80" font-size="11">${p}</text>`;
    });
    svg += `</svg>`;
    return svg;
  }

  const escapeXml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function renderWaveform(result) {
    if (!waveContainer) return;
    const { signals, timeline, endTime } = result;
    if (!signals.length || !timeline.length) {
      waveContainer.innerHTML = "<p style='color:#94a3b8;font-size:0.86rem'>No waveform data generated.</p>";
      return;
    }

    const totalTime = Math.max(endTime, timeline[timeline.length - 1].time, 10);
    if (waveRange) waveRange.textContent = `0 – ${totalTime} ns`;

    const labelW = 92;
    const chartW = 540;
    const rowH = 38;
    const topPad = 24;
    const svgW = labelW + chartW + 18;
    const svgH = topPad + signals.length * rowH + 14;
    const xAt = (t) => labelW + (t / totalTime) * chartW;

    let svg = `<svg viewBox="0 0 ${svgW} ${svgH}" width="100%" height="${svgH}" style="min-width:560px;display:block;font-family:ui-monospace,Menlo,monospace;">`;

    for (let i = 0; i <= 8; i++) {
      const t = Math.round((i / 8) * totalTime);
      const x = xAt(t);
      svg += `<line x1="${x}" y1="${topPad - 4}" x2="${x}" y2="${svgH - 8}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 3" />`;
      svg += `<text x="${x}" y="14" fill="#94a3b8" font-size="10" text-anchor="middle">${t}ns</text>`;
    }

    signals.forEach((sig, rowIdx) => {
      const yTop = topPad + rowIdx * rowH;
      const yHigh = yTop + 7;
      const yLow = yTop + rowH - 9;
      const yMid = (yHigh + yLow) / 2;

      svg += `<rect x="0" y="${yTop}" width="${svgW}" height="${rowH}" fill="${rowIdx % 2 === 0 ? "rgba(255,255,255,0.015)" : "transparent"}" />`;
      svg += `<text x="8" y="${yMid + 4}" fill="#e2e8f0" font-size="11" font-weight="600">${escapeXml(sig.name)}${sig.width > 1 ? `[${sig.width - 1}:0]` : ""}</text>`;

      if (sig.width === 1) {
        let d = "";
        for (let i = 0; i < timeline.length; i++) {
          const curT = timeline[i].time;
          const nextT = i + 1 < timeline.length ? timeline[i + 1].time : totalTime;
          const val = timeline[i].values[sig.name] ? 1 : 0;
          const y = val ? yHigh : yLow;
          const x1 = xAt(curT);
          const x2 = xAt(nextT);
          if (i === 0) {
            d += `M ${x1} ${y}`;
          } else {
            const prevY = (timeline[i - 1].values[sig.name] ? 1 : 0) ? yHigh : yLow;
            if (prevY !== y) d += ` L ${x1} ${y}`;
          }
          d += ` L ${x2} ${y}`;
        }
        const isOutput =
          ["sum", "cout", "carry", "y", "q"].includes(sig.name) || sig.name.startsWith("y_");
        svg += `<path d="${d}" fill="none" stroke="${isOutput ? "#4ade80" : "#38bdf8"}" stroke-width="2" />`;
      } else {
        for (let i = 0; i < timeline.length; i++) {
          const curT = timeline[i].time;
          let endIdx = i;
          while (
            endIdx + 1 < timeline.length &&
            timeline[endIdx + 1].values[sig.name] === timeline[i].values[sig.name]
          ) {
            endIdx++;
          }
          const nextT = endIdx + 1 < timeline.length ? timeline[endIdx + 1].time : totalTime;
          const x1 = xAt(curT);
          const x2 = xAt(nextT);
          const w = Math.max(2, x2 - x1);
          const val = timeline[i].values[sig.name] ?? 0;
          const hex = "0x" + (val >>> 0).toString(16).toUpperCase();
          svg += `<rect x="${x1}" y="${yHigh}" width="${w}" height="${yLow - yHigh}" rx="3" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="1.3" />`;
          if (w > 26) {
            svg += `<text x="${x1 + w / 2}" y="${yMid + 4}" fill="#e2e8f0" font-size="10" text-anchor="middle">${hex}</text>`;
          }
          i = endIdx;
        }
      }
    });

    svg += `<line id="wave-cursor" x1="-10" y1="${topPad - 4}" x2="-10" y2="${svgH - 8}" stroke="#f59e0b" stroke-width="1.2" opacity="0" /></svg>`;
    waveContainer.innerHTML = svg;

    const svgEl = waveContainer.querySelector("svg");
    const cursorEl = waveContainer.querySelector("#wave-cursor");
    if (!svgEl || !cursorEl) return;

    svgEl.addEventListener("mousemove", (event) => {
      const rect = svgEl.getBoundingClientRect();
      const svgX = (event.clientX - rect.left) * (svgW / rect.width);
      if (svgX < labelW || svgX > labelW + chartW) {
        cursorEl.setAttribute("opacity", "0");
        return;
      }
      const t = ((svgX - labelW) / chartW) * totalTime;
      cursorEl.setAttribute("x1", String(svgX));
      cursorEl.setAttribute("x2", String(svgX));
      cursorEl.setAttribute("opacity", "1");

      let snap = timeline[0];
      for (const point of timeline) {
        if (point.time <= t) snap = point;
        else break;
      }
      if (waveHover && snap) {
        const summary = signals.map((s) => `${s.name}=${snap.values[s.name] ?? 0}`).join("  ");
        waveHover.textContent = `t=${Math.round(t)}ns (state @ ${snap.time}ns): ${summary}`;
      }
    });

    svgEl.addEventListener("mouseleave", () => {
      cursorEl.setAttribute("opacity", "0");
      if (waveHover) waveHover.textContent = "Hover waveform to inspect values";
    });
  }

  function runSimulation() {
    try {
      const result = window.VeltrixVerilog.simulate(rtlEditor.value, tbEditor.value, { maxTime: 300 });
      if (simStatus) {
        simStatus.className = "sim-status ok";
        simStatus.textContent = `Simulation passed — ${result.dutName} verified by ${result.tbName} (${result.timeline.length} timesteps, 0–${result.endTime} ns).`;
      }
      renderWaveform(result);
      if (currentKey === "custom" && diagramLabel && diagramContainer) {
        diagramLabel.textContent = `${result.dutName} Port Block`;
        diagramContainer.innerHTML = buildCustomBlockSvg(rtlEditor.value);
      }
      if (simConsole) {
        if (result.logs.length) {
          simConsole.textContent = result.logs.map((l) => l.text).join("\n");
        } else {
          const header = result.signals.map((s) => s.name).join(" | ");
          const rows = result.timeline.map(
            (pt) => `t=${pt.time}ns: ` + result.signals.map((s) => `${s.name}=${pt.values[s.name]}`).join(" ")
          );
          simConsole.textContent = `${header}\n${"-".repeat(header.length)}\n${rows.join("\n")}`;
        }
      }
      if (logCount) logCount.textContent = `${result.logs.length || result.timeline.length} lines`;
    } catch (err) {
      if (simStatus) {
        simStatus.className = "sim-status err";
        simStatus.textContent = `Syntax / Parse Error: ${err.message}`;
      }
      if (simConsole) {
        simConsole.textContent = `Error: ${err.message}\n\nTip: Check module/endmodule, semicolons (;), and port names matching the testbench.`;
      }
    }
  }

  function loadPreset(key) {
    const validKey = PRESETS[key] ? key : "full_adder";
    currentKey = validKey;
    const preset = PRESETS[validKey];
    const diagram = DIAGRAMS[validKey];
    rtlEditor.value = preset.rtl;
    tbEditor.value = preset.tb;
    if (exampleHeading) exampleHeading.textContent = preset.title;
    if (exampleDesc) exampleDesc.textContent = preset.desc;
    if (rtlFilename) rtlFilename.textContent = preset.rtlFile;
    if (tbFilename) tbFilename.textContent = preset.tbFile;
    if (diagramLabel && diagramContainer) {
      if (diagram) {
        diagramLabel.textContent = diagram.label;
        diagramContainer.innerHTML = diagram.svg;
      } else {
        diagramLabel.textContent = "Custom Module View";
        diagramContainer.innerHTML = buildCustomBlockSvg(preset.rtl);
      }
    }
    if (presetSelect) presetSelect.value = validKey;
    selectButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.example === validKey);
    });
    runSimulation();
  }

  let debounceTimer = null;
  const scheduleAutoRun = () => {
    if (!autoRunCheckbox || !autoRunCheckbox.checked) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runSimulation, 240);
  };

  rtlEditor.addEventListener("input", scheduleAutoRun);
  tbEditor.addEventListener("input", scheduleAutoRun);
  if (runBtn) runBtn.addEventListener("click", runSimulation);
  if (saveCustomBtn) {
    saveCustomBtn.addEventListener("click", () => {
      PRESETS.custom.rtl = rtlEditor.value;
      PRESETS.custom.tb = tbEditor.value;
      try {
        localStorage.setItem("veltrix_custom_rtl", JSON.stringify({ rtl: rtlEditor.value, tb: tbEditor.value }));
      } catch (_) {}
      if (simStatus) {
        simStatus.className = "sim-status ok";
        simStatus.textContent = "Saved current RTL & Testbench to Custom RTL Sandbox.";
      }
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => loadPreset(presetSelect ? presetSelect.value : "full_adder"));
  }
  if (presetSelect) {
    presetSelect.addEventListener("change", () => loadPreset(presetSelect.value));
  }
  selectButtons.forEach((btn) => {
    btn.addEventListener("click", () => loadPreset(btn.dataset.example));
  });

  const params = new URLSearchParams(window.location.search);
  loadPreset(params.get("ex") || "full_adder");
}

// --- Topics Directory search & filter (runs on topics.html) ---
const topicSearch = document.getElementById("topic-search");
const topicFilters = document.querySelectorAll("[data-topic-filter]");
const topicCards = document.querySelectorAll("[data-topic-cat]");

if (topicCards.length) {
  let activeCat = "all";
  const applyTopicFilters = () => {
    const query = (topicSearch ? topicSearch.value : "").trim().toLowerCase();
    topicCards.forEach((card) => {
      const catMatch = activeCat === "all" || card.dataset.topicCat === activeCat;
      const textMatch = !query || card.textContent.toLowerCase().includes(query);
      card.classList.toggle("hidden", !(catMatch && textMatch));
    });
  };

  topicFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.topicFilter || "all";
      topicFilters.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyTopicFilters();
    });
  });

  if (topicSearch) topicSearch.addEventListener("input", applyTopicFilters);
}

// --- Interview Questions tier filter & search (runs on interview.html) ---
const iqSearch = document.getElementById("iq-search");
const tierFilters = document.querySelectorAll("[data-tier-filter]");
const iqCards = document.querySelectorAll("[data-tier]");

if (iqCards.length) {
  let activeTier = "all";
  const applyTierFilters = () => {
    const query = (iqSearch ? iqSearch.value : "").trim().toLowerCase();
    iqCards.forEach((card) => {
      const tierMatch = activeTier === "all" || card.dataset.tier === activeTier;
      const textMatch = !query || card.textContent.toLowerCase().includes(query);
      card.classList.toggle("hidden", !(tierMatch && textMatch));
    });
  };

  tierFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTier = btn.dataset.tierFilter || "all";
      tierFilters.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyTierFilters();
    });
  });

  if (iqSearch) iqSearch.addEventListener("input", applyTierFilters);
}

// --- Interactive Interview Quiz with Score & Accurate Feedback ---
const quizOptions = document.querySelectorAll(".quiz-opt");
const quizScoreEl = document.getElementById("quiz-score");
const totalQuizCards = document.querySelectorAll(".quiz-card").length;

function updateQuizScore() {
  if (!quizScoreEl) return;
  const correctCount = document.querySelectorAll('.quiz-card[data-score="1"]').length;
  quizScoreEl.textContent = `Score: ${correctCount} / ${totalQuizCards}`;
}

quizOptions.forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".quiz-card");
    if (!card) return;
    const isCorrect = btn.dataset.correct === "true";
    card.dataset.score = isCorrect ? "1" : "0";
    card.querySelectorAll(".quiz-opt").forEach((o) => {
      o.classList.remove("correct", "wrong");
      if (o.dataset.correct === "true") o.classList.add("correct");
    });
    if (!isCorrect) btn.classList.add("wrong");

    const explain = card.querySelector(".quiz-explain");
    if (explain) {
      const reason = explain.dataset.reason || "";
      explain.textContent = isCorrect ? `Correct! ${reason}` : `Not quite — ${reason}`;
      explain.classList.remove("hidden");
    }
    updateQuizScore();
  });
});
