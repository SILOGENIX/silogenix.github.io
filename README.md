# Veltrix (`veltrix-vlsi.github.io`)

Open-access VLSI, interactive logic cell schematic simulation, RTL design, and browser-based Verilog playground.

## Pages & Files

- `index.html` — Main landing page linking all 5 Veltrix sections (`Simulate Logic Cells`, `Verilog Play`, `Interview Preparation`, `VLSI Topics`, `Learning Roadmaps`)
- `logic-play.html` & `logic-play.js` — Section 01 (**Simulate Logic Cells**): visual gate, universal gate (NAND/NOR), XOR/XNOR, and flip-flop (D-FF, JK-FF, T-FF) canvas with interactive wire connections, clock pulsing, and live presets (`Half Adder`, `Full Adder`, `Universal NAND`, `JK Flip-Flop Toggle`, `D Flip-Flop`)
- `verilog-play.html` — Section 02 (**Verilog Play**): parallel Verilog RTL & testbench simulator with 6 numbered basic examples, SVG logic block diagrams, live waveform viewer, and `$monitor` console
- `interview.html` — Section 03 (**Interview Preparation**): difficulty-tiered VLSI interview Q&As (`Tier 1–3`), JK flip-flop truth table, scored interactive quiz, and key formulas
- `topics.html` — Section 04 (**VLSI Topics**): searchable and filterable VLSI topics directory
- `roadmaps.html` — Section 05 (**Learning Roadmaps**): 5-stage VLSI learning roadmap
- `styles.css` — Shared responsive dark silicon theme + schematic canvas styles
- `verilog-sim.js` — Client-side Verilog parser and event-driven simulator
- `script.js` — Shared navigation, SVG block diagrams, Verilog Play controller, tier/topic search & filters, and scored quiz handler

## Update GitHub Pages (`veltrix-vlsi.github.io`)

Upload and commit **all 11 files** from this folder (make sure to include the new `logic-play.html` and `logic-play.js` alongside the updated files) to your `veltrix-vlsi.github.io` repository on `main`, then refresh `https://veltrix-vlsi.github.io/`.
