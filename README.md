# Veltrix (`veltrix-vlsi.github.io`)

Open-access VLSI, RTL design, and browser-based Verilog simulation website.

## Pages & Files

- `index.html` — Main landing page linking all subpages (Verilog Play examples, Interview Questions categories, Topics, and Roadmaps)
- `verilog-play.html` — Parallel Verilog RTL & testbench simulator with 6 numbered basic examples (`Example 1: Full Adder`, `Example 2: Half Adder`, `Example 3: Gate Logics`, `Example 4: D Flip-Flop`, `Example 5: 2:1 Mux`, `Example 6: 4-Bit Counter`)
- `interview.html` — Categorized VLSI interview Q&As (Gates, Universal Gates, XOR/XNOR, Clocks, D & JK Flip-Flops), interactive quiz, and key formulas
- `topics.html` — Searchable and filterable VLSI topics directory
- `roadmaps.html` — 5-stage VLSI learning roadmap from digital gates to RTL-to-GDSII
- `styles.css` — Shared responsive dark silicon theme
- `verilog-sim.js` — Client-side Verilog parser and event-driven simulator
- `script.js` — Shared navigation, Verilog Play preset/waveform controller, topic search/filter, and quiz handler

## Publish on GitHub Pages (`veltrix-vlsi.github.io`)

1. Create or open your public repository named **`veltrix-vlsi.github.io`** (or your existing Pages repository).
2. Upload all 9 files from this folder (`index.html`, `verilog-play.html`, `interview.html`, `topics.html`, `roadmaps.html`, `styles.css`, `verilog-sim.js`, `script.js`, `README.md`) and click **Commit changes**.
3. Under **Settings -> Pages**, ensure **Source** is **Deploy from a branch** on `main` / `/ (root)`.
4. Visit `https://veltrix-vlsi.github.io/` once deployed.
