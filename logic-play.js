/**
 * Silogenix Simulate Logic Cells — Interactive schematic gate, universal gate,
 * XOR/XNOR, and flip-flop (D-FF, JK-FF, T-FF) canvas & live wire simulator.
 */
(function () {
  "use strict";

  const canvas = document.getElementById("lp-canvas");
  const wiresSvg = document.getElementById("lp-wires");
  if (!canvas || !wiresSvg) return;

  const presetSelect = document.getElementById("lp-preset");
  const stepClkBtn = document.getElementById("lp-step-clk");
  const startClkBtn = document.getElementById("lp-clk-start");
  const pauseClkBtn = document.getElementById("lp-clk-pause");
  const stopClkBtn = document.getElementById("lp-clk-stop");
  const freqSelEl = document.getElementById("lp-freq-sel");
  const speedRangeEl = document.getElementById("lp-speed-range");
  const freqReadoutEl = document.getElementById("lp-freq-readout");
  const clkStateEl = document.getElementById("lp-clk-state");
  const ttToggleCheckbox = document.getElementById("lp-tt-toggle");
  const ttLabelEl = document.getElementById("lp-tt-label");
  const ttPillEl = ttToggleCheckbox ? ttToggleCheckbox.closest(".tt-switch-pill") : null;
  const resetBtn = document.getElementById("lp-reset");
  const clearBtn = document.getElementById("lp-clear");
  const exportSvgBtn = document.getElementById("lp-export-svg");
  const exportVBtn = document.getElementById("lp-export-v");
  const genRtlBtn = document.getElementById("lp-gen-rtl");
  const refreshRtlBtn = document.getElementById("lp-refresh-rtl");
  const copyRtlBtn = document.getElementById("lp-copy-rtl");
  const downloadRtlBtn = document.getElementById("lp-download-rtl");
  const rtlPanelEl = document.getElementById("lp-rtl-panel");
  const rtlOutputEl = document.getElementById("lp-rtl-output");
  const rtlMetaEl = document.getElementById("lp-rtl-meta");
  const ttReferenceEl = document.getElementById("lp-tt-reference");
  const waveSvgEl = document.getElementById("lp-wave-svg");
  const waveStepsEl = document.getElementById("lp-wave-steps");
  const clearWaveBtn = document.getElementById("lp-clear-wave");
  const statsEl = document.getElementById("lp-stats");
  const wireStatusEl = document.getElementById("lp-wire-status");
  const readoutEl = document.getElementById("lp-readout");
  const addButtons = document.querySelectorAll(".lp-add-btn");

  const CELL_DEFS = {
    INPUT:  { title: "INPUT",  cat: "io",        inputs: [],                 outputs: ["out"], isGate: false },
    CLOCK:  { title: "CLOCK",  cat: "io",        inputs: [],                 outputs: ["clk"], isGate: false },
    LED:    { title: "PROBE",  cat: "io",        inputs: ["in"],             outputs: [],      isGate: false },
    AND:    { title: "AND",    cat: "basic",     inputs: ["A", "B"],         outputs: ["Y"],   isGate: true },
    OR:     { title: "OR",     cat: "basic",     inputs: ["A", "B"],         outputs: ["Y"],   isGate: true },
    NOT:    { title: "NOT",    cat: "basic",     inputs: ["A"],              outputs: ["Y"],   isGate: true },
    NAND:   { title: "NAND",   cat: "universal", inputs: ["A", "B"],         outputs: ["Y"],   isGate: true },
    NOR:    { title: "NOR",    cat: "universal", inputs: ["A", "B"],         outputs: ["Y"],   isGate: true },
    XOR:    { title: "XOR",    cat: "arith",     inputs: ["A", "B"],         outputs: ["Y"],   isGate: true },
    XNOR:   { title: "XNOR",   cat: "arith",     inputs: ["A", "B"],         outputs: ["Y"],   isGate: true },
    DFF:    { title: "D-FF",   cat: "flop",      inputs: ["D", "CLK", "RST"], outputs: ["Q"],  isGate: false },
    JKFF:   { title: "JK-FF",  cat: "flop",      inputs: ["J", "CLK", "K"],  outputs: ["Q"],   isGate: false },
    TFF:    { title: "T-FF",   cat: "flop",      inputs: ["T", "CLK"],       outputs: ["Q"],   isGate: false }
  };

  function getGateSvg(type, stroke, fill, textFill) {
    switch (type) {
      case "AND":
        return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
          <line x1="4" y1="20" x2="24" y2="20" stroke="${stroke}" stroke-width="2"/>
          <line x1="4" y1="48" x2="24" y2="48" stroke="${stroke}" stroke-width="2"/>
          <path d="M 24 10 L 56 10 A 24 24 0 0 1 56 58 L 24 58 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <line x1="80" y1="34" x2="112" y2="34" stroke="${stroke}" stroke-width="2"/>
          <text x="50" y="38" fill="${textFill}" font-size="10" font-weight="700" text-anchor="middle">AND</text>
        </svg>`;
      case "NAND":
        return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
          <line x1="4" y1="20" x2="24" y2="20" stroke="${stroke}" stroke-width="2"/>
          <line x1="4" y1="48" x2="24" y2="48" stroke="${stroke}" stroke-width="2"/>
          <path d="M 24 10 L 56 10 A 24 24 0 0 1 56 58 L 24 58 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <circle cx="86" cy="34" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <line x1="92" y1="34" x2="112" y2="34" stroke="${stroke}" stroke-width="2"/>
          <text x="50" y="38" fill="${textFill}" font-size="9.5" font-weight="700" text-anchor="middle">NAND</text>
        </svg>`;
      case "OR":
        return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
          <line x1="4" y1="20" x2="25" y2="20" stroke="${stroke}" stroke-width="2"/>
          <line x1="4" y1="48" x2="25" y2="48" stroke="${stroke}" stroke-width="2"/>
          <path d="M 20 10 Q 34 34 20 58 L 48 58 Q 74 58 88 34 Q 74 10 48 10 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <line x1="88" y1="34" x2="112" y2="34" stroke="${stroke}" stroke-width="2"/>
          <text x="53" y="38" fill="${textFill}" font-size="10" font-weight="700" text-anchor="middle">OR</text>
        </svg>`;
      case "NOR":
        return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
          <line x1="4" y1="20" x2="25" y2="20" stroke="${stroke}" stroke-width="2"/>
          <line x1="4" y1="48" x2="25" y2="48" stroke="${stroke}" stroke-width="2"/>
          <path d="M 20 10 Q 34 34 20 58 L 48 58 Q 74 58 88 34 Q 74 10 48 10 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <circle cx="94" cy="34" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <line x1="100" y1="34" x2="112" y2="34" stroke="${stroke}" stroke-width="2"/>
          <text x="52" y="38" fill="${textFill}" font-size="9.5" font-weight="700" text-anchor="middle">NOR</text>
        </svg>`;
      case "XOR":
        return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
          <line x1="4" y1="20" x2="21" y2="20" stroke="${stroke}" stroke-width="2"/>
          <line x1="4" y1="48" x2="21" y2="48" stroke="${stroke}" stroke-width="2"/>
          <path d="M 16 10 Q 30 34 16 58" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
          <path d="M 25 10 Q 39 34 25 58 L 50 58 Q 75 58 88 34 Q 75 10 50 10 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <line x1="88" y1="34" x2="112" y2="34" stroke="${stroke}" stroke-width="2"/>
          <text x="56" y="38" fill="${textFill}" font-size="9.5" font-weight="700" text-anchor="middle">XOR</text>
        </svg>`;
      case "XNOR":
        return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
          <line x1="4" y1="20" x2="21" y2="20" stroke="${stroke}" stroke-width="2"/>
          <line x1="4" y1="48" x2="21" y2="48" stroke="${stroke}" stroke-width="2"/>
          <path d="M 16 10 Q 30 34 16 58" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
          <path d="M 25 10 Q 39 34 25 58 L 50 58 Q 75 58 88 34 Q 75 10 50 10 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <circle cx="94" cy="34" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <line x1="100" y1="34" x2="112" y2="34" stroke="${stroke}" stroke-width="2"/>
          <text x="55" y="38" fill="${textFill}" font-size="9" font-weight="700" text-anchor="middle">XNOR</text>
        </svg>`;
      case "NOT":
        return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
          <line x1="4" y1="34" x2="28" y2="34" stroke="${stroke}" stroke-width="2"/>
          <path d="M 28 12 L 28 56 L 78 34 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <circle cx="84" cy="34" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <line x1="90" y1="34" x2="112" y2="34" stroke="${stroke}" stroke-width="2"/>
          <text x="46" y="38" fill="${textFill}" font-size="9.5" font-weight="700" text-anchor="middle">NOT</text>
        </svg>`;
      default:
        return "";
    }
  }

  const TRUTH_TABLES = {
    AND:  { cols: ["A", "B", "Y"], rows: [[0,0,0],[0,1,0],[1,0,0],[1,1,1]] },
    OR:   { cols: ["A", "B", "Y"], rows: [[0,0,0],[0,1,1],[1,0,1],[1,1,1]] },
    NOT:  { cols: ["A", "Y"],      rows: [[0,1],[1,0]] },
    NAND: { cols: ["A", "B", "Y"], rows: [[0,0,1],[0,1,1],[1,0,1],[1,1,0]] },
    NOR:  { cols: ["A", "B", "Y"], rows: [[0,0,1],[0,1,0],[1,0,0],[1,1,0]] },
    XOR:  { cols: ["A", "B", "Y"], rows: [[0,0,0],[0,1,1],[1,0,1],[1,1,0]] },
    XNOR: { cols: ["A", "B", "Y"], rows: [[0,0,1],[0,1,0],[1,0,0],[1,1,1]] },
    DFF:  { cols: ["D", "R", "Q+"], rows: [[0,0,0],[1,0,1],["x",1,0]] },
    JKFF: { cols: ["J", "K", "Q+"], rows: [[0,0,"Q"],[0,1,0],[1,0,1],[1,1,"~Q"]] },
    TFF:  { cols: ["T", "Q+"],      rows: [[0,"Q"],[1,"~Q"]] }
  };

  let ttPinnedNodeId = null;
  let ttPos = { x: 16, y: 16 };
  let ttCustomMoved = false;
  let ttDragState = null;

  const ttCard = document.createElement("div");
  ttCard.className = "lp-tt-card";
  ttCard.setAttribute("aria-live", "polite");
  canvas.appendChild(ttCard);

  function renderTruthTableCard(node) {
    if ((ttToggleCheckbox && !ttToggleCheckbox.checked) || !node || !TRUTH_TABLES[node.type]) {
      ttCard.classList.remove("visible");
      return;
    }
    const tt = TRUTH_TABLES[node.type];
    let html = `<div class="lp-tt-head" title="Drag truth table anywhere"><span class="lp-tt-title">${node.type} Truth</span><button type="button" class="lp-tt-close" aria-label="Close truth table">&times;</button></div>`;
    html += `<table class="lp-tt-table"><thead><tr>`;
    tt.cols.forEach((c) => (html += `<th>${c}</th>`));
    html += `</tr></thead><tbody>`;
    tt.rows.forEach((row) => {
      let isActive = false;
      if (node.type === "NOT") isActive = row[0] === (node.inputs.A ? 1 : 0);
      else if (["AND","OR","NAND","NOR","XOR","XNOR"].includes(node.type)) {
        isActive = row[0] === (node.inputs.A ? 1 : 0) && row[1] === (node.inputs.B ? 1 : 0);
      } else if (node.type === "JKFF") {
        isActive = row[0] === (node.inputs.J ? 1 : 0) && row[1] === (node.inputs.K ? 1 : 0);
      } else if (node.type === "DFF") {
        const r = node.inputs.RST ? 1 : 0;
        isActive = r === 1 ? row[1] === 1 : row[1] === 0 && row[0] === (node.inputs.D ? 1 : 0);
      } else if (node.type === "TFF") {
        isActive = row[0] === (node.inputs.T ? 1 : 0);
      }
      html += `<tr class="${isActive ? "active-row" : ""}">`;
      row.forEach((v) => (html += `<td>${v}</td>`));
      html += `</tr>`;
    });
    html += `</tbody></table>`;
    ttCard.innerHTML = html;

    if (!ttCustomMoved) {
      const cW = canvas.clientWidth || 720;
      const x = Math.max(8, Math.min(cW - 150, node.x + 6));
      const y = node.y > 125 ? node.y - 108 : node.y + 76;
      ttPos = { x, y };
    }
    ttCard.style.left = `${ttPos.x}px`;
    ttCard.style.top = `${ttPos.y}px`;
    ttCard.classList.add("visible");

    const head = ttCard.querySelector(".lp-tt-head");
    const closeBtn = ttCard.querySelector(".lp-tt-close");
    if (head) {
      head.addEventListener("mousedown", (e) => {
        if (e.target.closest(".lp-tt-close")) return;
        e.stopPropagation();
        ttPinnedNodeId = node.id;
        ttCustomMoved = true;
        ttDragState = { startX: e.clientX, startY: e.clientY, origX: ttPos.x, origY: ttPos.y };
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        ttPinnedNodeId = null;
        ttCustomMoved = false;
        ttCard.classList.remove("visible");
      });
    }
  }

  let nodes = [];
  let wires = [];
  let nextId = 1;
  let pendingPin = null;
  let pointerPos = { x: 0, y: 0 };
  let dragState = null;
  let autoClkTimer = null;
  let waveHistory = [];

  function makeNode(type, x, y, label) {
    const def = CELL_DEFS[type];
    const id = "n" + nextId++;
    const inputs = {};
    const outputs = {};
    def.inputs.forEach((p) => (inputs[p] = 0));
    def.outputs.forEach((p) => (outputs[p] = 0));
    return {
      id,
      type,
      label: label || def.title,
      x,
      y,
      val: 0,
      q: 0,
      prevClk: 0,
      inputs,
      outputs
    };
  }

  function findOpenSpot() {
    const startX = 140;
    const startY = 40;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const cx = startX + col * 145;
        const cy = startY + row * 92;
        const collides = nodes.some(
          (n) => Math.abs(n.x - cx) < 125 && Math.abs(n.y - cy) < 80
        );
        if (!collides) return { x: cx, y: cy };
      }
    }
    return { x: 160 + (nodes.length % 5) * 32, y: 50 + (nodes.length % 4) * 32 };
  }

  function loadPreset(name) {
    nodes = [];
    wires = [];
    nextId = 1;
    pendingPin = null;
    waveHistory = [];

    if (name === "half_adder") {
      const a = makeNode("INPUT", 36, 66, "A");
      const b = makeNode("INPUT", 36, 196, "B");
      a.val = 1;
      b.val = 1;
      const xor1 = makeNode("XOR", 270, 56, "XOR (Sum)");
      const and1 = makeNode("AND", 270, 186, "AND (Carry)");
      const sumLed = makeNode("LED", 495, 66, "SUM");
      const cryLed = makeNode("LED", 495, 196, "CARRY");
      nodes.push(a, b, xor1, and1, sumLed, cryLed);
      wires.push(
        { id: "w1", fromNode: a.id, fromPin: "out", toNode: xor1.id, toPin: "A" },
        { id: "w2", fromNode: b.id, fromPin: "out", toNode: xor1.id, toPin: "B" },
        { id: "w3", fromNode: a.id, fromPin: "out", toNode: and1.id, toPin: "A" },
        { id: "w4", fromNode: b.id, fromPin: "out", toNode: and1.id, toPin: "B" },
        { id: "w5", fromNode: xor1.id, fromPin: "Y", toNode: sumLed.id, toPin: "in" },
        { id: "w6", fromNode: and1.id, fromPin: "Y", toNode: cryLed.id, toPin: "in" }
      );
    } else if (name === "full_adder") {
      const a = makeNode("INPUT", 24, 38, "A");
      const b = makeNode("INPUT", 24, 134, "B");
      const cin = makeNode("INPUT", 24, 248, "CIN");
      a.val = 1;
      cin.val = 1;
      const x1 = makeNode("XOR", 185, 44, "XOR1");
      const x2 = makeNode("XOR", 375, 66, "XOR2 (Sum)");
      const a1 = makeNode("AND", 185, 165, "AND1");
      const a2 = makeNode("AND", 375, 195, "AND2");
      const or1 = makeNode("OR", 545, 180, "OR (Cout)");
      const sumLed = makeNode("LED", 705, 72, "SUM");
      const coutLed = makeNode("LED", 705, 186, "COUT");
      nodes.push(a, b, cin, x1, x2, a1, a2, or1, sumLed, coutLed);
      wires.push(
        { id: "w1", fromNode: a.id, fromPin: "out", toNode: x1.id, toPin: "A" },
        { id: "w2", fromNode: b.id, fromPin: "out", toNode: x1.id, toPin: "B" },
        { id: "w3", fromNode: x1.id, fromPin: "Y", toNode: x2.id, toPin: "A" },
        { id: "w4", fromNode: cin.id, fromPin: "out", toNode: x2.id, toPin: "B" },
        { id: "w5", fromNode: a.id, fromPin: "out", toNode: a1.id, toPin: "A" },
        { id: "w6", fromNode: b.id, fromPin: "out", toNode: a1.id, toPin: "B" },
        { id: "w7", fromNode: x1.id, fromPin: "Y", toNode: a2.id, toPin: "A" },
        { id: "w8", fromNode: cin.id, fromPin: "out", toNode: a2.id, toPin: "B" },
        { id: "w9", fromNode: a2.id, fromPin: "Y", toNode: or1.id, toPin: "A" },
        { id: "w10", fromNode: a1.id, fromPin: "Y", toNode: or1.id, toPin: "B" },
        { id: "w11", fromNode: x2.id, fromPin: "Y", toNode: sumLed.id, toPin: "in" },
        { id: "w12", fromNode: or1.id, fromPin: "Y", toNode: coutLed.id, toPin: "in" }
      );
    } else if (name === "universal_nand") {
      const a = makeNode("INPUT", 34, 60, "A");
      const b = makeNode("INPUT", 34, 195, "B");
      a.val = 1;
      const nInv = makeNode("NAND", 230, 50, "NAND (NOT)");
      const nAnd = makeNode("NAND", 230, 178, "NAND");
      const nAndInv = makeNode("NAND", 415, 178, "NAND (AND)");
      const ledNot = makeNode("LED", 590, 56, "~A");
      const ledAnd = makeNode("LED", 590, 184, "A & B");
      nodes.push(a, b, nInv, nAnd, nAndInv, ledNot, ledAnd);
      wires.push(
        { id: "w1", fromNode: a.id, fromPin: "out", toNode: nInv.id, toPin: "A" },
        { id: "w2", fromNode: a.id, fromPin: "out", toNode: nInv.id, toPin: "B" },
        { id: "w3", fromNode: nInv.id, fromPin: "Y", toNode: ledNot.id, toPin: "in" },
        { id: "w4", fromNode: a.id, fromPin: "out", toNode: nAnd.id, toPin: "A" },
        { id: "w5", fromNode: b.id, fromPin: "out", toNode: nAnd.id, toPin: "B" },
        { id: "w6", fromNode: nAnd.id, fromPin: "Y", toNode: nAndInv.id, toPin: "A" },
        { id: "w7", fromNode: nAnd.id, fromPin: "Y", toNode: nAndInv.id, toPin: "B" },
        { id: "w8", fromNode: nAndInv.id, fromPin: "Y", toNode: ledAnd.id, toPin: "in" }
      );
    } else if (name === "jk_toggle") {
      const j = makeNode("INPUT", 36, 48, "J");
      const clk = makeNode("CLOCK", 36, 148, "CLK");
      const k = makeNode("INPUT", 36, 248, "K");
      j.val = 1;
      k.val = 1;
      const jk = makeNode("JKFF", 265, 118, "JK-FF");
      const ledQ = makeNode("LED", 500, 118, "Q");
      const inv = makeNode("NOT", 385, 232, "NOT");
      const ledQn = makeNode("LED", 560, 232, "~Q");
      nodes.push(j, clk, k, jk, ledQ, inv, ledQn);
      wires.push(
        { id: "w1", fromNode: j.id, fromPin: "out", toNode: jk.id, toPin: "J" },
        { id: "w2", fromNode: clk.id, fromPin: "clk", toNode: jk.id, toPin: "CLK" },
        { id: "w3", fromNode: k.id, fromPin: "out", toNode: jk.id, toPin: "K" },
        { id: "w4", fromNode: jk.id, fromPin: "Q", toNode: ledQ.id, toPin: "in" },
        { id: "w5", fromNode: jk.id, fromPin: "Q", toNode: inv.id, toPin: "A" },
        { id: "w6", fromNode: inv.id, fromPin: "Y", toNode: ledQn.id, toPin: "in" }
      );
    } else if (name === "dff_demo") {
      const d = makeNode("INPUT", 36, 48, "D");
      const clk = makeNode("CLOCK", 36, 148, "CLK");
      const rst = makeNode("INPUT", 36, 248, "RST");
      d.val = 1;
      const dff = makeNode("DFF", 265, 118, "D-FF");
      const ledQ = makeNode("LED", 500, 128, "Q");
      nodes.push(d, clk, rst, dff, ledQ);
      wires.push(
        { id: "w1", fromNode: d.id, fromPin: "out", toNode: dff.id, toPin: "D" },
        { id: "w2", fromNode: clk.id, fromPin: "clk", toNode: dff.id, toPin: "CLK" },
        { id: "w3", fromNode: rst.id, fromPin: "out", toNode: dff.id, toPin: "RST" },
        { id: "w4", fromNode: dff.id, fromPin: "Q", toNode: ledQ.id, toPin: "in" }
      );
    }

    evaluateCircuit();
    renderBoard();
  }

  function settleCombinational() {
    const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
    for (let pass = 0; pass < 24; pass++) {
      let changed = false;

      for (const n of nodes) {
        for (const p of Object.keys(n.inputs)) n.inputs[p] = 0;
      }
      for (const w of wires) {
        const src = nodeMap[w.fromNode];
        const dst = nodeMap[w.toNode];
        if (src && dst && w.toPin in dst.inputs) {
          dst.inputs[w.toPin] = src.outputs[w.fromPin] ? 1 : 0;
        }
      }

      for (const n of nodes) {
        let out = 0;
        if (n.type === "INPUT") {
          out = n.val ? 1 : 0;
          if (n.outputs.out !== out) { n.outputs.out = out; changed = true; }
        } else if (n.type === "CLOCK") {
          out = n.val ? 1 : 0;
          if (n.outputs.clk !== out) { n.outputs.clk = out; changed = true; }
        } else if (n.type === "DFF" || n.type === "JKFF" || n.type === "TFF") {
          if (n.outputs.Q !== n.q) { n.outputs.Q = n.q; changed = true; }
        } else if (n.type !== "LED") {
          const a = n.inputs.A ? 1 : 0;
          const b = n.inputs.B ? 1 : 0;
          if (n.type === "AND") out = a & b;
          else if (n.type === "OR") out = a | b;
          else if (n.type === "NOT") out = a ^ 1;
          else if (n.type === "NAND") out = (a & b) ^ 1;
          else if (n.type === "NOR") out = (a | b) ^ 1;
          else if (n.type === "XOR") out = a ^ b;
          else if (n.type === "XNOR") out = (a ^ b) ^ 1;
          if (n.outputs.Y !== out) { n.outputs.Y = out; changed = true; }
        }
      }

      if (!changed) break;
    }
  }

  function evaluateCircuit() {
    settleCombinational();
    const nextQMap = new Map();
    for (const n of nodes) {
      if (n.type === "DFF" || n.type === "JKFF" || n.type === "TFF") {
        const clk = n.inputs.CLK ? 1 : 0;
        if (n.prevClk === 0 && clk === 1) {
          if (n.type === "DFF") {
            nextQMap.set(n.id, n.inputs.RST ? 0 : (n.inputs.D ? 1 : 0));
          } else if (n.type === "JKFF") {
            const j = n.inputs.J ? 1 : 0;
            const k = n.inputs.K ? 1 : 0;
            if (j === 0 && k === 0) nextQMap.set(n.id, n.q);
            else if (j === 0 && k === 1) nextQMap.set(n.id, 0);
            else if (j === 1 && k === 0) nextQMap.set(n.id, 1);
            else nextQMap.set(n.id, n.q ^ 1);
          } else if (n.type === "TFF") {
            nextQMap.set(n.id, n.inputs.T ? (n.q ^ 1) : n.q);
          }
        }
        n.prevClk = clk;
      }
    }

    if (nextQMap.size) {
      for (const n of nodes) {
        if (nextQMap.has(n.id)) n.q = nextQMap.get(n.id);
      }
      settleCombinational();
    }
    recordWaveSnapshot();
  }

  function recordWaveSnapshot() {
    if (!waveSvgEl) return;
    const signals = [];
    nodes.forEach((n) => {
      if (n.type === "INPUT" || n.type === "CLOCK") {
        signals.push({ id: n.id, label: n.label, kind: "in", val: n.val ? 1 : 0 });
      } else if (CELL_DEFS[n.type].cat === "flop") {
        signals.push({ id: n.id, label: `${n.label}.Q`, kind: "flop", val: n.q ? 1 : 0 });
      } else if (CELL_DEFS[n.type].isGate) {
        signals.push({ id: n.id, label: `${n.label}_${n.id}.Y`, kind: "gate", val: n.outputs.Y ? 1 : 0 });
      } else if (n.type === "LED") {
        signals.push({ id: n.id, label: n.label, kind: "out", val: n.inputs.in ? 1 : 0 });
      }
    });
    if (!signals.length) {
      waveHistory = [];
      renderLogicWaveform([]);
      return;
    }
    const snap = { _t: simTimeNs };
    signals.forEach((s) => (snap[s.id] = s.val));
    waveHistory.push(snap);
    if (waveHistory.length > 32) waveHistory.shift();
    renderLogicWaveform(signals);
  }

  function renderLogicWaveform(signals) {
    if (!waveSvgEl) return;
    if (waveStepsEl) waveStepsEl.textContent = `${waveHistory.length} step${waveHistory.length === 1 ? "" : "s"}`;
    if (!signals.length || !waveHistory.length) {
      waveSvgEl.innerHTML = `<div class="gtkw-panel"><div style="padding:1rem;background:var(--wave-bg);color:var(--wave-muted);font-size:0.84rem;">Add Input switches, Clocks, Gates, Flops, or Output probes and toggle/step to plot live logic waveforms.</div></div>`;
      return;
    }

    const usedNames = new Map();
    const waveSigs = signals.slice(0, 10).map((s) => {
      let base = (s.label || s.id).replace(/\s+/g, "_");
      const n = usedNames.get(base) || 0;
      usedNames.set(base, n + 1);
      const disp = n > 0 ? `${base}_${n}` : base;
      return { id: s.id, name: disp.slice(0, 12), width: 1 };
    });

    const baseT = waveHistory[0]._t ?? 0;
    const timeline = waveHistory.map((stepVals, idx) => {
      const values = {};
      waveSigs.forEach((ws) => { values[ws.name] = stepVals[ws.id] ? 1 : 0; });
      const rawT = typeof stepVals._t === "number" ? stepVals._t - baseT : idx * 10;
      return { time: idx === 0 ? 0 : Math.max(idx, rawT), values };
    });
    const lastT = timeline[timeline.length - 1].time;
    const endTime = Math.max(10, lastT + getHalfPeriodNs());

    if (window.SilogenixWave) {
      window.SilogenixWave.render(waveSvgEl, {
        endTime,
        signals: waveSigs.map((s) => ({ name: s.name, width: 1 })),
        timeline
      }, { illustrative: false, maxSignals: 10 });
    }
  }

  function getPinCenter(nodeId, dir, pinName) {
    const pinEl = canvas.querySelector(
      `.lp-pin[data-node="${nodeId}"][data-dir="${dir}"][data-pin="${pinName}"]`
    );
    if (!pinEl) return null;
    const cRect = canvas.getBoundingClientRect();
    const pRect = pinEl.getBoundingClientRect();
    return {
      x: pRect.left - cRect.left + pRect.width / 2,
      y: pRect.top - cRect.top + pRect.height / 2
    };
  }

  function bezierPath(p1, p2) {
    const dx = Math.max(44, Math.abs(p2.x - p1.x) * 0.52);
    return `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
  }

  function renderWires() {
    const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
    let svgHtml = "";

    for (const w of wires) {
      const p1 = getPinCenter(w.fromNode, "out", w.fromPin);
      const p2 = getPinCenter(w.toNode, "in", w.toPin);
      if (!p1 || !p2) continue;
      const src = nodeMap[w.fromNode];
      const val = src && src.outputs[w.fromPin] ? 1 : 0;
      const stroke = val ? "#4ade80" : "#64748b";
      const d = bezierPath(p1, p2);
      svgHtml += `<path d="${d}" fill="none" stroke="transparent" stroke-width="14" class="lp-wire-hit" data-wire-id="${w.id}" />`;
      svgHtml += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${val ? 2.8 : 2.2}" class="lp-wire-vis${val ? " vx-flow-wire" : ""}" pointer-events="none" />`;
    }

    if (pendingPin) {
      const start = getPinCenter(pendingPin.nodeId, pendingPin.dir, pendingPin.pin);
      if (start) {
        const d =
          pendingPin.dir === "out"
            ? bezierPath(start, pointerPos)
            : bezierPath(pointerPos, start);
        svgHtml += `<path d="${d}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="5 4" pointer-events="none" />`;
      }
    }

    wiresSvg.innerHTML = svgHtml;

    wiresSvg.querySelectorAll(".lp-wire-hit").forEach((hit) => {
      hit.addEventListener("click", (e) => {
        e.stopPropagation();
        const wid = hit.dataset.wireId;
        wires = wires.filter((w) => w.id !== wid);
        evaluateCircuit();
        renderBoard();
      });
    });
  }

  function updateReadout() {
    if (statsEl) statsEl.textContent = `${nodes.length} cells • ${wires.length} wires`;
    if (wireStatusEl) {
      wireStatusEl.textContent = pendingPin
        ? `Connecting from ${pendingPin.pin} — click a ${pendingPin.dir === "out" ? "left input" : "right output"} pin (Esc cancels)`
        : "Click pins to wire • Drag cells to move";
    }
    if (!readoutEl) return;

    const inputs = nodes
      .filter((n) => n.type === "INPUT" || n.type === "CLOCK")
      .map((n) => `${n.label}=${n.val}`);
    const probes = nodes
      .filter((n) => n.type === "LED")
      .map((n) => `${n.label}=${n.inputs.in}`);
    const flops = nodes
      .filter((n) => n.type === "DFF" || n.type === "JKFF" || n.type === "TFF")
      .map((n) => `${n.label}.Q=${n.q}`);

    const parts = [];
    if (inputs.length) parts.push(`Inputs: ${inputs.join("  ")}`);
    if (flops.length) parts.push(`Flops: ${flops.join("  ")}`);
    if (probes.length) parts.push(`Outputs: ${probes.join("  ")}`);
    readoutEl.textContent = parts.length ? parts.join("   |   ") : "Canvas empty — add cells from the left palette.";
  }

  function openRenameInput(node, def, hostEl) {
    if (!hostEl || hostEl.querySelector(".lp-rename-input")) return;
    const input = document.createElement("input");
    input.type = "text";
    input.className = "lp-rename-input";
    input.value = node.label || def.title;
    input.maxLength = 24;
    input.setAttribute("aria-label", "Rename logic cell");
    hostEl.appendChild(input);
    input.focus();
    input.select();

    let finished = false;
    function commit() {
      if (finished) return;
      finished = true;
      const trimmed = input.value.trim();
      node.label = trimmed ? trimmed : def.title;
      input.remove();
      evaluateCircuit();
      renderBoard();
    }
    function cancel() {
      if (finished) return;
      finished = true;
      input.remove();
    }

    input.addEventListener("mousedown", (ev) => ev.stopPropagation());
    input.addEventListener("click", (ev) => ev.stopPropagation());
    input.addEventListener("dblclick", (ev) => ev.stopPropagation());
    input.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.key === "Enter") {
        ev.preventDefault();
        commit();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        cancel();
      }
    });
    input.addEventListener("blur", commit);
  }

  function renderGateNode(n, def, el) {
    el.classList.add("lp-gate-node");
    const outHigh = n.outputs.Y === 1;
    const stroke = outHigh
      ? "#4ade80"
      : def.cat === "universal"
        ? "#f59e0b"
        : def.cat === "arith"
          ? "#a78bfa"
          : "#38bdf8";
    const fill = outHigh ? "rgba(74, 222, 128, 0.12)" : "#111b2e";
    const textFill = outHigh ? "#dcfce7" : "#e2e8f0";

    let html = `<div class="lp-gate-wrap">`;
    html += `<button type="button" class="lp-rename-node lp-gate-rename" title="Rename cell" aria-label="Rename cell">&#9998;</button><button type="button" class="lp-del-node lp-gate-del" title="Remove cell" aria-label="Remove cell">&times;</button>`;
    html += getGateSvg(n.type, stroke, fill, textFill);

    // Input pins positioned at exact SVG lead coordinates
    if (def.inputs.length === 1) {
      const high = n.inputs.A ? "high" : "";
      const sel = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "in" && pendingPin.pin === "A" ? "selected" : "";
      html += `<button type="button" class="lp-pin lp-gate-pin in-mid ${high} ${sel}" data-node="${n.id}" data-dir="in" data-pin="A" title="Input A"><span></span></button>`;
    } else {
      const highA = n.inputs.A ? "high" : "";
      const selA = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "in" && pendingPin.pin === "A" ? "selected" : "";
      const highB = n.inputs.B ? "high" : "";
      const selB = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "in" && pendingPin.pin === "B" ? "selected" : "";
      html += `<button type="button" class="lp-pin lp-gate-pin in-top ${highA} ${selA}" data-node="${n.id}" data-dir="in" data-pin="A" title="Input A"><span></span></button>`;
      html += `<button type="button" class="lp-pin lp-gate-pin in-bot ${highB} ${selB}" data-node="${n.id}" data-dir="in" data-pin="B" title="Input B"><span></span></button>`;
    }

    const outSel = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "out" && pendingPin.pin === "Y" ? "selected" : "";
    html += `<button type="button" class="lp-pin lp-gate-pin out-mid ${outHigh ? "high" : ""} ${outSel}" data-node="${n.id}" data-dir="out" data-pin="Y" title="Output Y"><span></span></button>`;
    if (n.label && n.label !== def.title) {
      html += `<div class="lp-gate-caption">${escapeHtml(n.label)}</div>`;
    }
    html += `</div>`;
    el.innerHTML = html;

    const wrap = el.querySelector(".lp-gate-wrap");
    wrap.addEventListener("mousedown", (e) => {
      if (e.target.closest(".lp-pin") || e.target.closest(".lp-del-node") || e.target.closest(".lp-rename-node") || e.target.closest(".lp-rename-input")) return;
      dragState = {
        node: n,
        startX: e.clientX,
        startY: e.clientY,
        origX: n.x,
        origY: n.y
      };
    });
    const renBtn = wrap.querySelector(".lp-gate-rename");
    if (renBtn) {
      renBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openRenameInput(n, def, wrap);
      });
    }
    wrap.addEventListener("dblclick", (e) => {
      if (e.target.closest(".lp-pin") || e.target.closest(".lp-del-node") || e.target.closest(".lp-rename-node")) return;
      e.stopPropagation();
      openRenameInput(n, def, wrap);
    });
  }

  function renderBoxNode(n, def, el) {
    const isActiveHigh =
      (n.type === "INPUT" && n.val === 1) ||
      (n.type === "CLOCK" && n.val === 1) ||
      (n.type === "LED" && n.inputs.in === 1) ||
      (def.cat === "flop" && n.q === 1);
    if (isActiveHigh) el.classList.add("is-high");

    let bodyHtml = `<div class="lp-node-head"><span title="Double-click to rename">${escapeHtml(n.label)}</span><span class="lp-node-actions"><button type="button" class="lp-rename-node" title="Rename cell" aria-label="Rename cell">&#9998;</button><button type="button" class="lp-del-node" title="Remove cell" aria-label="Remove cell">&times;</button></span></div>`;
    bodyHtml += `<div class="lp-node-body">`;

    bodyHtml += `<div class="lp-pins-col left">`;
    for (const p of def.inputs) {
      const high = n.inputs[p] ? "high" : "";
      const active = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "in" && pendingPin.pin === p ? "selected" : "";
      const pinText = p === "CLK" ? "&#9655; CLK" : p;
      bodyHtml += `<button type="button" class="lp-pin ${high} ${active}" data-node="${n.id}" data-dir="in" data-pin="${p}" title="Input ${p}"><span></span><em>${pinText}</em></button>`;
    }
    bodyHtml += `</div>`;

    bodyHtml += `<div class="lp-node-center">`;
    if (n.type === "INPUT") {
      bodyHtml += `<button type="button" class="lp-switch ${n.val ? "on" : ""}" data-toggle="${n.id}">${n.val ? "1" : "0"}</button>`;
    } else if (n.type === "CLOCK") {
      bodyHtml += `<button type="button" class="lp-switch clk ${n.val ? "on" : ""}" data-toggle="${n.id}">${n.val ? "CLK 1" : "CLK 0"}</button>`;
    } else if (n.type === "LED") {
      bodyHtml += `<div class="lp-led ${n.inputs.in ? "on" : ""}">${n.inputs.in ? "1" : "0"}</div>`;
    } else {
      bodyHtml += `<div class="lp-flop-q">Q=${n.q}</div>`;
    }
    bodyHtml += `</div>`;

    bodyHtml += `<div class="lp-pins-col right">`;
    for (const p of def.outputs) {
      const high = n.outputs[p] ? "high" : "";
      const active = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "out" && pendingPin.pin === p ? "selected" : "";
      bodyHtml += `<button type="button" class="lp-pin ${high} ${active}" data-node="${n.id}" data-dir="out" data-pin="${p}" title="Output ${p}"><em>${p}</em><span></span></button>`;
    }
    bodyHtml += `</div></div>`;

    el.innerHTML = bodyHtml;

    const head = el.querySelector(".lp-node-head");
    head.addEventListener("mousedown", (e) => {
      if (e.target.closest(".lp-del-node") || e.target.closest(".lp-rename-node") || e.target.closest(".lp-rename-input")) return;
      dragState = {
        node: n,
        startX: e.clientX,
        startY: e.clientY,
        origX: n.x,
        origY: n.y
      };
    });

    const boxRenBtn = head.querySelector(".lp-rename-node");
    if (boxRenBtn) {
      boxRenBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openRenameInput(n, def, el);
      });
    }
    head.addEventListener("dblclick", (e) => {
      if (e.target.closest(".lp-del-node") || e.target.closest(".lp-rename-node")) return;
      e.stopPropagation();
      openRenameInput(n, def, el);
    });

    const sw = el.querySelector("[data-toggle]");
    if (sw) {
      sw.addEventListener("click", (e) => {
        e.stopPropagation();
        n.val = n.val ? 0 : 1;
        evaluateCircuit();
        renderBoard();
      });
    }
  }

  function renderBoard() {
    canvas.querySelectorAll(".lp-node").forEach((el) => el.remove());

    for (const n of nodes) {
      const def = CELL_DEFS[n.type];
      const el = document.createElement("div");
      el.className = `lp-node lp-cat-${def.cat}`;
      el.style.left = `${n.x}px`;
      el.style.top = `${n.y}px`;
      el.dataset.nodeId = n.id;

      if (def.isGate) {
        renderGateNode(n, def, el);
      } else {
        renderBoxNode(n, def, el);
      }

      canvas.appendChild(el);

      if (TRUTH_TABLES[n.type]) {
        el.addEventListener("mouseenter", () => {
          if (ttToggleCheckbox && !ttToggleCheckbox.checked) return;
          if (!ttPinnedNodeId) renderTruthTableCard(n);
        });
        el.addEventListener("mouseleave", () => {
          if (!ttPinnedNodeId) ttCard.classList.remove("visible");
        });
        el.addEventListener("click", (e) => {
          if (e.target.closest(".lp-pin") || e.target.closest(".lp-del-node") || e.target.closest(".lp-rename-node") || e.target.closest(".lp-rename-input")) return;
          if (ttToggleCheckbox && !ttToggleCheckbox.checked) return;
          ttPinnedNodeId = n.id;
          renderTruthTableCard(n);
        });
      }

      el.querySelector(".lp-del-node").addEventListener("click", (e) => {
        e.stopPropagation();
        nodes = nodes.filter((x) => x.id !== n.id);
        wires = wires.filter((w) => w.fromNode !== n.id && w.toNode !== n.id);
        if (pendingPin && pendingPin.nodeId === n.id) pendingPin = null;
        evaluateCircuit();
        renderBoard();
      });

      el.querySelectorAll(".lp-pin").forEach((pinBtn) => {
        pinBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const clicked = {
            nodeId: pinBtn.dataset.node,
            dir: pinBtn.dataset.dir,
            pin: pinBtn.dataset.pin
          };
          if (!pendingPin) {
            pendingPin = clicked;
            renderBoard();
            return;
          }
          if (pendingPin.nodeId === clicked.nodeId && pendingPin.dir === clicked.dir && pendingPin.pin === clicked.pin) {
            pendingPin = null;
            renderBoard();
            return;
          }
          if (pendingPin.dir === clicked.dir) {
            pendingPin = clicked;
            renderBoard();
            return;
          }
          const outPin = pendingPin.dir === "out" ? pendingPin : clicked;
          const inPin = pendingPin.dir === "in" ? pendingPin : clicked;
          if (outPin.nodeId !== inPin.nodeId) {
            wires = wires.filter((w) => !(w.toNode === inPin.nodeId && w.toPin === inPin.pin));
            wires.push({
              id: "w" + Date.now() + Math.random().toString(16).slice(2, 6),
              fromNode: outPin.nodeId,
              fromPin: outPin.pin,
              toNode: inPin.nodeId,
              toPin: inPin.pin
            });
          }
          pendingPin = null;
          evaluateCircuit();
          renderBoard();
        });
      });
    }

    renderWires();
    updateReadout();
    updateRtlPreview();
    if (ttPinnedNodeId) {
      const pinned = nodes.find((x) => x.id === ttPinnedNodeId);
      if (pinned) renderTruthTableCard(pinned);
      else {
        ttPinnedNodeId = null;
        ttCard.classList.remove("visible");
      }
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  let simTimeNs = 0;
  let clkHz = 1.0;
  let clkRunState = "stopped"; // "running" | "paused" | "stopped"

  function getHalfPeriodNs() {
    return Math.max(1, Math.round(50 / clkHz) * 10);
  }

  function syncClockUi() {
    if (freqReadoutEl) freqReadoutEl.textContent = `${clkHz.toFixed(1)} Hz`;
    if (clkStateEl) {
      const clkNode = nodes.find((n) => n.type === "CLOCK");
      const lvl = clkNode ? `CLK=${clkNode.val ? 1 : 0}` : "No CLK";
      clkStateEl.textContent = `${clkRunState.toUpperCase()} • ${clkHz.toFixed(1)} Hz (${lvl})`;
    }
    if (startClkBtn) startClkBtn.disabled = clkRunState === "running";
    if (pauseClkBtn) pauseClkBtn.disabled = clkRunState !== "running";
  }

  function toggleClockPhase(advanceNs = true) {
    const clocks = nodes.filter((n) => n.type === "CLOCK");
    if (!clocks.length) return;
    clocks.forEach((c) => { c.val = c.val ? 0 : 1; });
    if (advanceNs) simTimeNs += getHalfPeriodNs();
    evaluateCircuit();
    renderBoard();
    syncClockUi();
  }

  function startAutoClock() {
    clearInterval(autoClkTimer);
    clkRunState = "running";
    const intervalMs = Math.max(45, Math.round(500 / clkHz));
    autoClkTimer = setInterval(() => toggleClockPhase(true), intervalMs);
    syncClockUi();
  }

  function pauseAutoClock() {
    clearInterval(autoClkTimer);
    autoClkTimer = null;
    if (clkRunState === "running") clkRunState = "paused";
    syncClockUi();
  }

  function stopAutoClock() {
    clearInterval(autoClkTimer);
    autoClkTimer = null;
    clkRunState = "stopped";
    nodes.forEach((n) => {
      if (n.type === "CLOCK") n.val = 0;
      if (CELL_DEFS[n.type] && CELL_DEFS[n.type].cat === "flop") {
        n.q = 0;
        n.prevClk = 0;
      }
    });
    simTimeNs = 0;
    waveHistory = [];
    evaluateCircuit();
    renderBoard();
    syncClockUi();
  }

  window.addEventListener("mousemove", (e) => {
    const cRect = canvas.getBoundingClientRect();
    pointerPos = { x: e.clientX - cRect.left, y: e.clientY - cRect.top };
    if (ttDragState) {
      ttPos.x = Math.max(8, Math.min(cRect.width - 140, ttDragState.origX + (e.clientX - ttDragState.startX)));
      ttPos.y = Math.max(8, Math.min(cRect.height - 110, ttDragState.origY + (e.clientY - ttDragState.startY)));
      ttCard.style.left = `${ttPos.x}px`;
      ttCard.style.top = `${ttPos.y}px`;
    } else if (dragState) {
      dragState.node.x = Math.max(8, Math.min(cRect.width - 130, dragState.origX + (e.clientX - dragState.startX)));
      dragState.node.y = Math.max(8, Math.min(cRect.height - 85, dragState.origY + (e.clientY - dragState.startY)));
      const nodeEl = canvas.querySelector(`.lp-node[data-node-id="${dragState.node.id}"]`);
      if (nodeEl) {
        nodeEl.style.left = `${dragState.node.x}px`;
        nodeEl.style.top = `${dragState.node.y}px`;
      }
      renderWires();
    } else if (pendingPin) {
      renderWires();
    }
  });

  window.addEventListener("mouseup", () => {
    dragState = null;
    ttDragState = null;
  });

  canvas.addEventListener("click", () => {
    if (pendingPin) {
      pendingPin = null;
      renderBoard();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && pendingPin) {
      pendingPin = null;
      renderBoard();
    }
  });

  addButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.type;
      const spot = findOpenSpot();
      const node = makeNode(type, spot.x, spot.y);
      nodes.push(node);
      evaluateCircuit();
      renderBoard();
    });
  });

  if (presetSelect) {
    presetSelect.addEventListener("change", () => {
      clearInterval(autoClkTimer);
      autoClkTimer = null;
      clkRunState = "stopped";
      simTimeNs = 0;
      loadPreset(presetSelect.value);
      syncClockUi();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      clearInterval(autoClkTimer);
      autoClkTimer = null;
      clkRunState = "stopped";
      simTimeNs = 0;
      loadPreset(presetSelect ? presetSelect.value : "half_adder");
      syncClockUi();
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      clearInterval(autoClkTimer);
      autoClkTimer = null;
      clkRunState = "stopped";
      simTimeNs = 0;
      if (presetSelect) presetSelect.value = "blank";
      loadPreset("blank");
      syncClockUi();
    });
  }
  if (stepClkBtn) {
    stepClkBtn.addEventListener("click", () => {
      if (!nodes.some((n) => n.type === "CLOCK")) {
        const spot = findOpenSpot();
        nodes.push(makeNode("CLOCK", spot.x, spot.y, "CLK"));
      }
      if (clkRunState === "running") pauseAutoClock();
      toggleClockPhase(true);
    });
  }
  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function exportSchematicSvg() {
    const w = Math.max(760, canvas.scrollWidth);
    const h = Math.max(440, canvas.scrollHeight);
    let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:var(--diag-bg);font-family:ui-monospace,Menlo,monospace;">`;
    const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
    for (const wire of wires) {
      const p1 = getPinCenter(wire.fromNode, "out", wire.fromPin);
      const p2 = getPinCenter(wire.toNode, "in", wire.toPin);
      if (!p1 || !p2) continue;
      const src = nodeMap[wire.fromNode];
      const val = src && src.outputs[wire.fromPin] ? 1 : 0;
      out += `<path d="${bezierPath(p1, p2)}" fill="none" stroke="${val ? "#4ade80" : "#64748b"}" stroke-width="2.4"/>`;
    }
    for (const n of nodes) {
      const def = CELL_DEFS[n.type];
      if (def.isGate) {
        const stroke = n.outputs.Y ? "#4ade80" : "#38bdf8";
        out += `<g transform="translate(${n.x},${n.y})">${getGateSvg(n.type, stroke, "#111b2e", "#e2e8f0")}</g>`;
      } else {
        out += `<g transform="translate(${n.x},${n.y})"><rect width="118" height="66" rx="8" fill="#111b2e" stroke="#38bdf8" stroke-width="1.6"/>`;
        out += `<text x="59" y="24" fill="#e2e8f0" font-size="11" font-weight="700" text-anchor="middle">${escapeHtml(n.label)}</text>`;
        const stateTxt = n.type === "LED" ? `OUT=${n.inputs.in}` : (def.cat === "flop" ? `Q=${n.q}` : `${n.val}`);
        out += `<text x="59" y="46" fill="#4ade80" font-size="11" text-anchor="middle">${stateTxt}</text></g>`;
      }
    }
    out += `</svg>`;
    downloadTextFile("silogenix-schematic.svg", out, "image/svg+xml");
  }

  function generateVerilogCode() {
    if (!nodes.length) {
      return "// Canvas is empty.\n// Add gates, flip-flops, and I/O cells above and connect wires to generate Verilog RTL.\n";
    }

    const reserved = new Set([
      "input", "output", "inout", "wire", "reg", "logic", "module", "endmodule",
      "assign", "always", "begin", "end", "if", "else", "case", "endcase",
      "and", "or", "not", "nand", "nor", "xor", "xnor", "posedge", "negedge"
    ]);
    const usedNames = new Set();
    const makeUniqueName = (raw, fallback) => {
      let base = String(raw || "").toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "");
      if (!base || !/^[a-z_]/.test(base) || reserved.has(base)) base = fallback;
      let candidate = base;
      let suffix = 1;
      while (usedNames.has(candidate)) {
        candidate = `${base}_${suffix++}`;
      }
      usedNames.add(candidate);
      return candidate;
    };

    const inNodes = nodes.filter((n) => n.type === "INPUT" || n.type === "CLOCK");
    const outNodes = nodes.filter((n) => n.type === "LED");
    const portDecls = [];
    const netOf = {};

    inNodes.forEach((n, i) => {
      const fallback = n.type === "CLOCK" ? `clk_${i}` : `in_${i}`;
      const name = makeUniqueName(n.label, fallback);
      portDecls.push(`  input  wire ${name}`);
      netOf[`${n.id}:${n.type === "CLOCK" ? "clk" : "out"}`] = name;
    });
    outNodes.forEach((n, i) => {
      const name = makeUniqueName(n.label, `out_${i}`);
      portDecls.push(`  output wire ${name}`);
      netOf[`${n.id}:in`] = name;
    });

    const internalWires = [];
    const regDecls = [];
    nodes.forEach((n) => {
      if (n.type !== "INPUT" && n.type !== "CLOCK" && n.type !== "LED") {
        const outPin = CELL_DEFS[n.type].outputs[0];
        const wName = makeUniqueName(`w_${n.id}`, `w_${n.id}`);
        internalWires.push(wName);
        netOf[`${n.id}:${outPin}`] = wName;
        if (CELL_DEFS[n.type].cat === "flop") {
          const rName = makeUniqueName(`q_${n.id}`, `q_${n.id}`);
          regDecls.push({ nodeId: n.id, regName: rName, wireName: wName });
        }
      }
    });

    const driverFor = (nodeId, pin) => {
      const w = wires.find((x) => x.toNode === nodeId && x.toPin === pin);
      return w && netOf[`${w.fromNode}:${w.fromPin}`] ? netOf[`${w.fromNode}:${w.fromPin}`] : "1'b0";
    };
    const isWired = (nodeId, pin) => wires.some((x) => x.toNode === nodeId && x.toPin === pin);

    let v = `// Generated from Silogenix Simulate Logic Cells (${nodes.length} cells, ${wires.length} wires)\n`;
    v += portDecls.length
      ? `module silogenix_circuit (\n${portDecls.join(",\n")}\n);\n`
      : `module silogenix_circuit ();\n`;

    if (internalWires.length) v += `  wire ${internalWires.join(", ")};\n`;
    if (regDecls.length) v += `  reg  ${regDecls.map((r) => `${r.regName} = 1'b0`).join(", ")};\n`;
    if (internalWires.length || regDecls.length) v += `\n`;

    const regMap = Object.fromEntries(regDecls.map((r) => [r.nodeId, r.regName]));
    const assignLines = [];
    const alwaysLines = [];

    nodes.forEach((n) => {
      const def = CELL_DEFS[n.type];
      if (def.isGate) {
        const a = driverFor(n.id, "A");
        const b = driverFor(n.id, "B");
        const y = netOf[`${n.id}:Y`];
        const exprMap = {
          AND: `${a} & ${b}`,
          OR: `${a} | ${b}`,
          NOT: `~${a}`,
          NAND: `~(${a} & ${b})`,
          NOR: `~(${a} | ${b})`,
          XOR: `${a} ^ ${b}`,
          XNOR: `~(${a} ^ ${b})`
        };
        assignLines.push(`  assign ${y} = ${exprMap[n.type]};`);
      } else if (def.cat === "flop") {
        const clk = isWired(n.id, "CLK") ? driverFor(n.id, "CLK") : "clk";
        if (!isWired(n.id, "CLK") && !portDecls.some((d) => /\bclk\b/.test(d))) portDecls.unshift("input wire clk");
        const rName = regMap[n.id];
        const wName = netOf[`${n.id}:Q`];
        assignLines.push(`  assign ${wName} = ${rName};`);
        if (n.type === "DFF") {
          const dSig = driverFor(n.id, "D");
          if (isWired(n.id, "RST")) {
            const rst = driverFor(n.id, "RST");
            alwaysLines.push(`  always @(posedge ${clk}) begin\n    if (${rst}) ${rName} <= 1'b0;\n    else        ${rName} <= ${dSig};\n  end`);
          } else {
            alwaysLines.push(`  always @(posedge ${clk}) begin\n    ${rName} <= ${dSig};\n  end`);
          }
        } else if (n.type === "TFF") {
          const tSig = driverFor(n.id, "T");
          alwaysLines.push(`  always @(posedge ${clk}) begin\n    if (${tSig}) ${rName} <= ~${rName};\n  end`);
        } else if (n.type === "JKFF") {
          const jSig = driverFor(n.id, "J");
          const kSig = driverFor(n.id, "K");
          alwaysLines.push(
            `  always @(posedge ${clk}) begin\n` +
            `    case ({${jSig}, ${kSig}})\n` +
            `      2'b00: ${rName} <= ${rName};\n` +
            `      2'b01: ${rName} <= 1'b0;\n` +
            `      2'b10: ${rName} <= 1'b1;\n` +
            `      2'b11: ${rName} <= ~${rName};\n` +
            `    endcase\n` +
            `  end`
          );
        }
      }
    });

    outNodes.forEach((n, i) => {
      const outName = netOf[`${n.id}:in`] || `out_${i}`;
      assignLines.push(`  assign ${outName} = ${driverFor(n.id, "in")};`);
    });

    if (assignLines.length) v += assignLines.join("\n") + "\n";
    if (alwaysLines.length) v += (assignLines.length ? "\n" : "") + alwaysLines.join("\n\n") + "\n";
    v += `endmodule\n`;
    return v;
  }

  function updateRtlPreview() {
    if (!rtlOutputEl) return;
    rtlOutputEl.value = generateVerilogCode();
    if (rtlMetaEl) {
      const inCount = nodes.filter((n) => n.type === "INPUT" || n.type === "CLOCK").length;
      const outCount = nodes.filter((n) => n.type === "LED").length;
      const logicCount = nodes.length - inCount - outCount;
      rtlMetaEl.textContent = `${inCount} inputs • ${logicCount} logic cells • ${outCount} outputs`;
    }
  }

  function focusRtlPanel() {
    updateRtlPreview();
    if (rtlPanelEl) {
      rtlPanelEl.scrollIntoView({ behavior: "auto", block: "nearest" });
      rtlPanelEl.classList.add("lp-rtl-highlight");
      setTimeout(() => rtlPanelEl.classList.remove("lp-rtl-highlight"), 700);
    }
  }

  function exportVerilogCode() {
    downloadTextFile("silogenix_circuit.v", generateVerilogCode(), "text/plain");
  }

  function getRefFlopSvg(type, stroke) {
    const label = type === "DFF" ? "D" : type === "JKFF" ? "JK" : "T";
    return `<svg viewBox="0 0 116 68" class="lp-gate-svg" aria-hidden="true">
      <rect x="24" y="8" width="68" height="52" rx="7" fill="#111b2e" stroke="${stroke}" stroke-width="2"/>
      <line x1="4" y1="22" x2="24" y2="22" stroke="${stroke}" stroke-width="2"/>
      <line x1="4" y1="46" x2="24" y2="46" stroke="${stroke}" stroke-width="2"/>
      <path d="M 24 40 L 32 46 L 24 52" fill="none" stroke="#f59e0b" stroke-width="1.8"/>
      <line x1="92" y1="22" x2="112" y2="22" stroke="${stroke}" stroke-width="2"/>
      <text x="58" y="37" fill="#e2e8f0" font-size="11" font-weight="700" text-anchor="middle">${label}-FF</text>
      <text x="82" y="26" fill="#4ade80" font-size="9.5" font-weight="700" text-anchor="middle">Q</text>
    </svg>`;
  }

  function renderTruthTableReference() {
    if (!ttReferenceEl) return;
    const refs = [
      { type: "AND", name: "AND Gate", cat: "Basic Gate", tagClass: "", stroke: "#38bdf8", eq: "Y = A · B", rtl: "assign y = a & b;", note: "Outputs 1 only when all inputs are 1." },
      { type: "OR", name: "OR Gate", cat: "Basic Gate", tagClass: "", stroke: "#38bdf8", eq: "Y = A + B", rtl: "assign y = a | b;", note: "Outputs 1 when at least one input is 1." },
      { type: "NOT", name: "NOT Gate (Inverter)", cat: "Basic Gate", tagClass: "", stroke: "#38bdf8", eq: "Y = ~A", rtl: "assign y = ~a;", note: "Complements the single input logic level." },
      { type: "NAND", name: "NAND Gate", cat: "Universal Gate", tagClass: "amber", stroke: "#f59e0b", eq: "Y = ~(A · B)", rtl: "assign y = ~(a & b);", note: "Universal gate; outputs 0 only when both inputs are 1." },
      { type: "NOR", name: "NOR Gate", cat: "Universal Gate", tagClass: "amber", stroke: "#f59e0b", eq: "Y = ~(A + B)", rtl: "assign y = ~(a | b);", note: "Universal gate; outputs 1 only when all inputs are 0." },
      { type: "XOR", name: "XOR Gate", cat: "Arithmetic Gate", tagClass: "violet", stroke: "#a78bfa", eq: "Y = A ⊕ B", rtl: "assign y = a ^ b;", note: "Outputs 1 when inputs differ; used for half/full adder sum." },
      { type: "XNOR", name: "XNOR Gate", cat: "Arithmetic Gate", tagClass: "violet", stroke: "#a78bfa", eq: "Y = ~(A ⊕ B)", rtl: "assign y = ~(a ^ b);", note: "Equivalence gate; outputs 1 when both inputs match." },
      {
        type: "DFF", name: "D Flip-Flop (D-FF)", cat: "Flip-Flop", tagClass: "green", stroke: "#4ade80",
        eq: "Q+ = RST ? 0 : D (at ↑CLK)", rtl: "always @(posedge clk) q <= rst ? 0 : d;",
        note: "Captures D on rising clock edge unless synchronous RST is 1.",
        cols: ["CLK", "RST", "D", "Q+", "State"],
        rows: [["↑", 0, 0, 0, "Load 0"], ["↑", 0, 1, 1, "Load 1"], ["↑", 1, "x", 0, "Reset"], ["0/1", "x", "x", "Q", "Hold"]]
      },
      {
        type: "JKFF", name: "JK Flip-Flop (JK-FF)", cat: "Flip-Flop", tagClass: "green", stroke: "#4ade80",
        eq: "Q+ = J·~Q + ~K·Q (at ↑CLK)", rtl: "case ({j, k}) ... endcase",
        note: "Eliminates SR invalid state; J=K=1 toggles Q on rising edge.",
        cols: ["CLK", "J", "K", "Q+", "State"],
        rows: [["↑", 0, 0, "Q", "Hold"], ["↑", 0, 1, 0, "Reset"], ["↑", 1, 0, 1, "Set"], ["↑", 1, 1, "~Q", "Toggle"]]
      },
      {
        type: "TFF", name: "T Flip-Flop (T-FF)", cat: "Flip-Flop", tagClass: "green", stroke: "#4ade80",
        eq: "Q+ = T ⊕ Q (at ↑CLK)", rtl: "if (t) q <= ~q;",
        note: "Inverts Q on rising clock edge when T=1; builds ripple/binary counters.",
        cols: ["CLK", "T", "Q+", "State"],
        rows: [["↑", 0, "Q", "Hold"], ["↑", 1, "~Q", "Toggle"], ["0/1", "x", "Q", "Hold"]]
      }
    ];

    ttReferenceEl.innerHTML = refs.map((item) => {
      const tt = TRUTH_TABLES[item.type];
      const cols = item.cols || tt.cols;
      const rows = item.rows || tt.rows;
      const isGate = !!CELL_DEFS[item.type].isGate;
      const symbolSvg = isGate
        ? getGateSvg(item.type, item.stroke, "#111b2e", "#e2e8f0")
        : getRefFlopSvg(item.type, item.stroke);
      const thead = `<tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
      const tbody = rows.map((r) => `<tr>${r.map((v) => `<td>${escapeHtml(v)}</td>`).join("")}</tr>`).join("");
      return `
        <article class="card lp-tt-ref-card">
          <div class="lp-tt-ref-head">
            <div>
              <span class="tag ${item.tagClass}">${item.cat}</span>
              <h3>${item.name}</h3>
            </div>
            <div class="lp-tt-ref-svg">${symbolSvg}</div>
          </div>
          <p class="lp-tt-ref-note">${item.note}</p>
          <div class="lp-tt-ref-eq"><span>${escapeHtml(item.eq)}</span><code>${escapeHtml(item.rtl)}</code></div>
          <table class="lp-tt-ref-table" aria-label="${item.name} truth table">
            <thead>${thead}</thead>
            <tbody>${tbody}</tbody>
          </table>
        </article>`;
    }).join("");
  }

  if (exportSvgBtn) exportSvgBtn.addEventListener("click", exportSchematicSvg);
  if (exportVBtn) exportVBtn.addEventListener("click", exportVerilogCode);
  if (genRtlBtn) genRtlBtn.addEventListener("click", focusRtlPanel);
  if (refreshRtlBtn) refreshRtlBtn.addEventListener("click", focusRtlPanel);
  if (downloadRtlBtn) downloadRtlBtn.addEventListener("click", exportVerilogCode);
  if (copyRtlBtn && rtlOutputEl) {
    copyRtlBtn.addEventListener("click", async () => {
      const code = generateVerilogCode();
      try {
        await navigator.clipboard.writeText(code);
        copyRtlBtn.textContent = "Copied!";
        setTimeout(() => (copyRtlBtn.textContent = "Copy RTL"), 1400);
      } catch (_) {
        rtlOutputEl.select();
        document.execCommand("copy");
        copyRtlBtn.textContent = "Copied!";
        setTimeout(() => (copyRtlBtn.textContent = "Copy RTL"), 1400);
      }
    });
  }

  if (startClkBtn) startClkBtn.addEventListener("click", startAutoClock);
  if (pauseClkBtn) pauseClkBtn.addEventListener("click", pauseAutoClock);
  if (stopClkBtn) stopClkBtn.addEventListener("click", stopAutoClock);
  if (freqSelEl) {
    freqSelEl.addEventListener("change", () => {
      clkHz = parseFloat(freqSelEl.value) || 1.0;
      if (speedRangeEl) speedRangeEl.value = String(clkHz);
      if (clkRunState === "running") startAutoClock();
      else syncClockUi();
    });
  }
  if (speedRangeEl) {
    speedRangeEl.addEventListener("input", () => {
      clkHz = Math.max(0.5, parseFloat(speedRangeEl.value) || 1.0);
      if (freqSelEl && freqSelEl.querySelector(`option[value="${clkHz}"]`)) {
        freqSelEl.value = String(clkHz);
      }
      if (clkRunState === "running") startAutoClock();
      else syncClockUi();
    });
  }
  function syncTtToggleUi(savePref) {
    if (!ttToggleCheckbox) return;
    const enabled = ttToggleCheckbox.checked;
    if (ttLabelEl) ttLabelEl.textContent = enabled ? "Truth Table: ON" : "Truth Table: OFF";
    if (ttPillEl) ttPillEl.classList.toggle("is-on", enabled);
    if (savePref) {
      try { localStorage.setItem("silogenix_tt_enabled", enabled ? "1" : "0"); } catch (_) {}
    }
    if (!enabled) {
      ttPinnedNodeId = null;
      ttCustomMoved = false;
      ttCard.classList.remove("visible");
    }
  }

  if (ttToggleCheckbox) {
    try {
      ttToggleCheckbox.checked = localStorage.getItem("silogenix_tt_enabled") === "1";
    } catch (_) {
      ttToggleCheckbox.checked = false;
    }
    syncTtToggleUi(false);
    ttToggleCheckbox.addEventListener("change", () => syncTtToggleUi(true));
  }

  if (clearWaveBtn) {
    clearWaveBtn.addEventListener("click", () => {
      waveHistory = [];
      recordWaveSnapshot();
    });
  }

  renderTruthTableReference();
  loadPreset("half_adder");
  syncClockUi();
})();
