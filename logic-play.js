/**
 * Veltrix Logic Play — Interactive visual gate, universal gate, XOR/XNOR,
 * and flip-flop (D-FF, JK-FF, T-FF) schematic editor & live simulator.
 */
(function () {
  "use strict";

  const canvas = document.getElementById("lp-canvas");
  const wiresSvg = document.getElementById("lp-wires");
  if (!canvas || !wiresSvg) return;

  const presetSelect = document.getElementById("lp-preset");
  const stepClkBtn = document.getElementById("lp-step-clk");
  const autoClkCheckbox = document.getElementById("lp-auto-clk");
  const resetBtn = document.getElementById("lp-reset");
  const clearBtn = document.getElementById("lp-clear");
  const statsEl = document.getElementById("lp-stats");
  const wireStatusEl = document.getElementById("lp-wire-status");
  const readoutEl = document.getElementById("lp-readout");
  const addButtons = document.querySelectorAll(".lp-add-btn");

  const CELL_DEFS = {
    INPUT:  { title: "INPUT",  cat: "io",        inputs: [],               outputs: ["out"], symbol: "0/1" },
    CLOCK:  { title: "CLOCK",  cat: "io",        inputs: [],               outputs: ["clk"], symbol: "CLK" },
    LED:    { title: "PROBE",  cat: "io",        inputs: ["in"],           outputs: [],      symbol: "LED" },
    AND:    { title: "AND",    cat: "basic",     inputs: ["A", "B"],       outputs: ["Y"],   symbol: "&" },
    OR:     { title: "OR",     cat: "basic",     inputs: ["A", "B"],       outputs: ["Y"],   symbol: ">=" },
    NOT:    { title: "NOT",    cat: "basic",     inputs: ["A"],            outputs: ["Y"],   symbol: "!A" },
    NAND:   { title: "NAND",   cat: "universal", inputs: ["A", "B"],       outputs: ["Y"],   symbol: "~&" },
    NOR:    { title: "NOR",    cat: "universal", inputs: ["A", "B"],       outputs: ["Y"],   symbol: "~|" },
    XOR:    { title: "XOR",    cat: "arith",     inputs: ["A", "B"],       outputs: ["Y"],   symbol: "^" },
    XNOR:   { title: "XNOR",   cat: "arith",     inputs: ["A", "B"],       outputs: ["Y"],   symbol: "~^" },
    DFF:    { title: "D-FF",   cat: "flop",      inputs: ["D", "CLK", "RST"], outputs: ["Q"], symbol: "DFF" },
    JKFF:   { title: "JK-FF",  cat: "flop",      inputs: ["J", "CLK", "K"], outputs: ["Q"],  symbol: "JK" },
    TFF:    { title: "T-FF",   cat: "flop",      inputs: ["T", "CLK"],     outputs: ["Q"],   symbol: "TFF" }
  };

  let nodes = [];
  let wires = [];
  let nextId = 1;
  let pendingPin = null; // { nodeId, dir: "out"|"in", pin: string }
  let pointerPos = { x: 0, y: 0 };
  let dragState = null;
  let autoClkTimer = null;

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
      val: 0,      // for INPUT / CLOCK
      q: 0,        // for flip-flops
      prevClk: 0,  // for edge detection
      inputs,
      outputs
    };
  }

  function loadPreset(name) {
    nodes = [];
    wires = [];
    nextId = 1;
    pendingPin = null;

    if (name === "half_adder") {
      const a = makeNode("INPUT", 36, 65, "A");
      const b = makeNode("INPUT", 36, 195, "B");
      a.val = 1;
      b.val = 1;
      const xor1 = makeNode("XOR", 260, 58, "XOR (Sum)");
      const and1 = makeNode("AND", 260, 188, "AND (Carry)");
      const sumLed = makeNode("LED", 485, 65, "SUM");
      const cryLed = makeNode("LED", 485, 195, "CARRY");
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
      const x1 = makeNode("XOR", 180, 46, "XOR1");
      const x2 = makeNode("XOR", 365, 68, "XOR2 (Sum)");
      const a1 = makeNode("AND", 180, 165, "AND1");
      const a2 = makeNode("AND", 365, 195, "AND2");
      const or1 = makeNode("OR", 540, 180, "OR (Cout)");
      const sumLed = makeNode("LED", 700, 74, "SUM");
      const coutLed = makeNode("LED", 700, 186, "COUT");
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

      // Read wire values into input pins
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

      // Compute gate & source outputs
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
        } else if (n.type === "LED") {
          // Probe only consumes input
        } else {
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

    // Detect rising clock edges on sequential flip-flops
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
      svgHtml += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${val ? 2.8 : 2.2}" class="lp-wire-vis" pointer-events="none" />`;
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
        : "Click pins to wire • Drag headers to move";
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

  function renderBoard() {
    canvas.querySelectorAll(".lp-node").forEach((el) => el.remove());

    for (const n of nodes) {
      const def = CELL_DEFS[n.type];
      const el = document.createElement("div");
      el.className = `lp-node lp-cat-${def.cat}`;
      el.style.left = `${n.x}px`;
      el.style.top = `${n.y}px`;
      el.dataset.nodeId = n.id;

      const isActiveHigh =
        (n.type === "INPUT" && n.val === 1) ||
        (n.type === "CLOCK" && n.val === 1) ||
        (n.type === "LED" && n.inputs.in === 1);
      if (isActiveHigh) el.classList.add("is-high");

      let bodyHtml = `<div class="lp-node-head"><span>${escapeHtml(n.label)}</span><button type="button" class="lp-del-node" title="Remove cell" aria-label="Remove cell">&times;</button></div>`;
      bodyHtml += `<div class="lp-node-body">`;

      // Left input pins
      bodyHtml += `<div class="lp-pins-col left">`;
      for (const p of def.inputs) {
        const high = n.inputs[p] ? "high" : "";
        const active = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "in" && pendingPin.pin === p ? "selected" : "";
        bodyHtml += `<button type="button" class="lp-pin ${high} ${active}" data-node="${n.id}" data-dir="in" data-pin="${p}" title="Input ${p}"><span></span><em>${p}</em></button>`;
      }
      bodyHtml += `</div>`;

      // Center interactive control or symbol
      bodyHtml += `<div class="lp-node-center">`;
      if (n.type === "INPUT") {
        bodyHtml += `<button type="button" class="lp-switch ${n.val ? "on" : ""}" data-toggle="${n.id}">${n.val ? "1" : "0"}</button>`;
      } else if (n.type === "CLOCK") {
        bodyHtml += `<button type="button" class="lp-switch clk ${n.val ? "on" : ""}" data-toggle="${n.id}">${n.val ? "CLK 1" : "CLK 0"}</button>`;
      } else if (n.type === "LED") {
        bodyHtml += `<div class="lp-led ${n.inputs.in ? "on" : ""}">${n.inputs.in ? "1" : "0"}</div>`;
      } else {
        bodyHtml += `<span class="lp-symbol">${escapeHtml(def.symbol)}</span>`;
      }
      bodyHtml += `</div>`;

      // Right output pins
      bodyHtml += `<div class="lp-pins-col right">`;
      for (const p of def.outputs) {
        const high = n.outputs[p] ? "high" : "";
        const active = pendingPin && pendingPin.nodeId === n.id && pendingPin.dir === "out" && pendingPin.pin === p ? "selected" : "";
        bodyHtml += `<button type="button" class="lp-pin ${high} ${active}" data-node="${n.id}" data-dir="out" data-pin="${p}" title="Output ${p}"><em>${p}</em><span></span></button>`;
      }
      bodyHtml += `</div></div>`;

      el.innerHTML = bodyHtml;
      canvas.appendChild(el);

      // Dragging node via header
      const head = el.querySelector(".lp-node-head");
      head.addEventListener("mousedown", (e) => {
        if (e.target.closest(".lp-del-node")) return;
        dragState = {
          node: n,
          startX: e.clientX,
          startY: e.clientY,
          origX: n.x,
          origY: n.y
        };
      });

      el.querySelector(".lp-del-node").addEventListener("click", (e) => {
        e.stopPropagation();
        nodes = nodes.filter((x) => x.id !== n.id);
        wires = wires.filter((w) => w.fromNode !== n.id && w.toNode !== n.id);
        if (pendingPin && pendingPin.nodeId === n.id) pendingPin = null;
        evaluateCircuit();
        renderBoard();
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
            // One driver per input pin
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
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function pulseClocks() {
    const clocks = nodes.filter((n) => n.type === "CLOCK");
    if (!clocks.length) return;
    clocks.forEach((c) => (c.val = 1));
    evaluateCircuit();
    renderBoard();
    setTimeout(() => {
      clocks.forEach((c) => (c.val = 0));
      evaluateCircuit();
      renderBoard();
    }, 220);
  }

  window.addEventListener("mousemove", (e) => {
    const cRect = canvas.getBoundingClientRect();
    pointerPos = { x: e.clientX - cRect.left, y: e.clientY - cRect.top };
    if (dragState) {
      dragState.node.x = Math.max(8, Math.min(cRect.width - 140, dragState.origX + (e.clientX - dragState.startX)));
      dragState.node.y = Math.max(8, Math.min(cRect.height - 95, dragState.origY + (e.clientY - dragState.startY)));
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
      const offset = (nodes.length % 7) * 26;
      const node = makeNode(type, 120 + offset, 50 + offset);
      nodes.push(node);
      evaluateCircuit();
      renderBoard();
    });
  });

  if (presetSelect) {
    presetSelect.addEventListener("change", () => loadPreset(presetSelect.value));
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => loadPreset(presetSelect ? presetSelect.value : "half_adder"));
  }
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (presetSelect) presetSelect.value = "blank";
      loadPreset("blank");
    });
  }
  if (stepClkBtn) {
    stepClkBtn.addEventListener("click", pulseClocks);
  }
  if (autoClkCheckbox) {
    autoClkCheckbox.addEventListener("change", () => {
      clearInterval(autoClkTimer);
      if (autoClkCheckbox.checked) {
        autoClkTimer = setInterval(pulseClocks, 1000);
      }
    });
  }

  loadPreset("half_adder");
})();
