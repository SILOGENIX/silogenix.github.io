# Veltrix (`veltrix-vlsi.github.io`)

Open-access VLSI engineering platform structured across the front-end ASIC flow:

1. **Simulate Logic Cells** (`logic-play.html`, `logic-play.js`) — Interactive schematic board with standard IEEE gate shapes, universal gates (NAND/NOR), XOR/XNOR, D/JK/T flip-flops, live wire simulation, smooth mini truth-table hover overlays, and SVG / Verilog `.v` export.
2. **Verilog Play** (`verilog-play.html`, `verilog-sim.js`, `script.js`) — Side-by-side RTL & testbench workspace with pure topic presets (`Full Adder`, `Half Adder`, `Gate Logics`, `2:1 Multiplexer`, `D Flip-Flop`, `4-Bit Up-Counter`, `JK Flip-Flop`, `Custom RTL Sandbox`), schematic gate block diagrams, SVG waveforms, and `$monitor` console.
3. **Lint** (`lint.html`, `lint.js`) — Real-time interactive RTL linter with the default All-Rules Lint Lab plus per-category presets (`Inferred Latch`, `Blocking in Sequential`, `Non-Blocking in Comb`, `Width & Case Default`, `Incomplete Sensitivity`, `Multi-Driven Signal`, `Clean Synthesizable RTL`) and immediate log output.
4. **CDC** (`cdc.html`, `cdc.js`) — Interactive Clock Domain Crossing topology analyzer (`2-FF Control Sync`, `Unsynced Multi-Bit Bug`, `Toggle Pulse Sync`, `Async FIFO (Gray Code)`, `Reset Domain Crossing`).
5. **Synthesis** (`synthesis.html`, `synthesis.js`) — RTL-to-Hardware diagram explorer, Genus/DC input/output & report guide, `.tcl` script generator, and downloadable `timing.rpt`.
6. **Basic IPs** (`basic-ips.html`, `basic-ips.js`) — Testable digital IP & AMBA protocol projects (`AMBA APB`, `AMBA AHB-Lite`, `AMBA AXI4-Lite`, `SPI Master TX`, `UART Serial TX`, `Synchronous FIFO`, `PWM & Timer`, `Priority Arbiter`) with editable RTL, self-checking testbenches, waveforms, and `PASS`/`FAIL` logs.
7. **Verification, Prep & Glossary** — `verification.html` (centralized DV/SVA/UVM hub), `interview.html` (difficulty-tiered Q&As + scored quiz), `topics.html` (searchable topic directory + VLSI glossary), and `roadmaps.html` (5-stage VLSI roadmap).

## Upload to GitHub Pages (`veltrix-vlsi.github.io`)

Upload and commit all files from `C:\Users\reddy\.gemini\antigravity\scratch\veltrix-vlsi.github.io` to your `veltrix-vlsi.github.io` repository on `main`, then visit `https://veltrix-vlsi.github.io/`.
