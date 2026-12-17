/**
 * Veltrix Synthesis — Real-time RTL-to-Hardware schematic generator,
 * standard-cell mapper, timing estimator & Genus/DC script generator.
 */
(function () {
  "use strict";

  const editor = document.getElementById("syn-editor");
  const diagramEl = document.getElementById("syn-diagram");
  const reportEl = document.getElementById("syn-report");
  if (!editor || !diagramEl || !reportEl) return;

  const headingEl = document.getElementById("syn-heading");
  const descEl = document.getElementById("syn-desc");
  const fileEl = document.getElementById("syn-file");
  const goalEl = document.getElementById("syn-goal");
  const clkEl = document.getElementById("syn-clk");
  const badgeEl = document.getElementById("syn-cells-badge");
  const slackHintEl = document.getElementById("syn-slack-hint");
  const statusEl = document.getElementById("syn-status");
  const runBtn = document.getElementById("syn-run");
  const presetBtns = document.querySelectorAll("[data-syn]");
  const toolSelect = document.getElementById("syn-tool");
  const icgCheck = document.getElementById("syn-icg-opt");
  const tclOut = document.getElementById("syn-tcl-out");
  const tclName = document.getElementById("syn-tcl-name");
  const tclHint = document.getElementById("syn-tcl-hint");
  const copyTclBtn = document.getElementById("syn-copy-tcl");
  const dlTclBtn = document.getElementById("syn-dl-tcl");
  const dlRptBtn = document.getElementById("syn-dl-rpt");
  let lastSyn = null;

  const SYN_PRESETS = {
    full_adder: {
      title: "Full Adder Synthesis",
      desc: "Behavioral XOR/AND/OR equations mapped to standard library cells.",
      file: "full_adder.v",
      code: `module full_adder (
  input  wire a, b, cin,
  output wire sum, cout
);
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule`
    },
    mux_tree: {
      title: "Mux & Priority Logic",
      desc: "Case / ternary operators synthesize into balanced MUX2 trees vs. priority chains.",
      file: "mux4.v",
      code: `module mux4 (
  input  wire [1:0] sel,
  input  wire       d0, d1, d2, d3,
  output reg        y
);
  always @(*) begin
    case (sel)
      2'b00: y = d0;
      2'b01: y = d1;
      2'b10: y = d2;
      default: y = d3;
    endcase
  end
endmodule`
    },
    counter_en: {
      title: "4-Bit Counter with Enable",
      desc: "Clocked register with incrementer (+1) and feedback MUX2 cells.",
      file: "counter4.v",
      code: `module counter4 (
  input  wire       clk, rst, en,
  output reg  [3:0] count
);
  always @(posedge clk or posedge rst) begin
    if (rst) count <= 4'b0000;
    else if (en) count <= count + 4'd1;
  end
endmodule`
    },
    icg: {
      title: "Clock Gating Transformation (ICG)",
      desc: "Enable-controlled flip-flops allow synthesis to insert an Integrated Clock Gating cell.",
      file: "icg_reg.v",
      code: `module icg_reg (
  input  wire       clk, en,
  input  wire [7:0] d,
  output reg  [7:0] q
);
  always @(posedge clk) begin
    if (en) q <= d;
  end
endmodule`
    }
  };

  let currentKey = "full_adder";

  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // --- Lightweight Verilog Expression Tokenizer & Recursive-Descent AST ---
  function tokenizeExpr(expr) {
    const tokens = [];
    const re = /\s*([0-9]+'[bBdDhHoO][0-9a-fA-FxXzZ_]+|[a-zA-Z_]\w*(?:\s*\[[^\]]+\])?|\d+|~&|~\||~\^|\^~|&&|\|\||==|!=|[&|^~!?+():-])/g;
    let m;
    while ((m = re.exec(expr)) !== null) tokens.push(m[1].replace(/\s+/g, ""));
    return tokens;
  }

  function parseExprAst(expr) {
    const tokens = tokenizeExpr(expr);
    let pos = 0;
    const peek = () => tokens[pos] || null;
    const next = () => tokens[pos++] || null;

    function parseTernary() {
      const cond = parseOr();
      if (peek() === "?") {
        next();
        const tBranch = parseTernary();
        if (peek() === ":") next();
        const fBranch = parseTernary();
        return { op: "MUX2", inputs: [tBranch, fBranch, cond] };
      }
      return cond;
    }

    function parseOr() {
      let left = parseXor();
      while (peek() === "|" || peek() === "||") {
        next();
        left = { op: "OR2", inputs: [left, parseXor()] };
      }
      return left;
    }

    function parseXor() {
      let left = parseAnd();
      while (peek() === "^" || peek() === "~^" || peek() === "^~") {
        const tok = next();
        left = { op: tok === "^" ? "XOR2" : "XNOR2", inputs: [left, parseAnd()] };
      }
      return left;
    }

    function parseAnd() {
      let left = parseAdd();
      while (peek() === "&" || peek() === "&&") {
        next();
        left = { op: "AND2", inputs: [left, parseAdd()] };
      }
      return left;
    }

    function parseAdd() {
      let left = parseUnary();
      while (peek() === "+" || peek() === "-") {
        const tok = next();
        left = { op: tok === "+" ? "ADD" : "SUB", inputs: [left, parseUnary()] };
      }
      return left;
    }

    function parseUnary() {
      if (peek() === "~" || peek() === "!") {
        next();
        const inner = parseUnary();
        if (inner.op === "AND2") return { op: "NAND2", inputs: inner.inputs };
        if (inner.op === "OR2") return { op: "NOR2", inputs: inner.inputs };
        if (inner.op === "XOR2") return { op: "XNOR2", inputs: inner.inputs };
        return { op: "INV", inputs: [inner] };
      }
      return parsePrimary();
    }

    function parsePrimary() {
      if (peek() === "(") {
        next();
        const node = parseTernary();
        if (peek() === ")") next();
        return node;
      }
      const tok = next();
      return { op: "SIG", label: tok || "1'b0" };
    }

    if (!tokens.length) return { op: "SIG", label: "1'b0" };
    return parseTernary();
  }

  function extractPortsAndDecls(clean) {
    const inputs = [];
    const outputs = [];
    const widths = {};
    clean.split(/\r?\n/).forEach((ln) => {
      const inM = ln.match(/\binput\b(?:\s+(?:wire|reg|logic))?(?:\s*(\[\d+:\d+\]))?\s+([^;)]+)/);
      if (inM) {
        const bw = inM[1] || "";
        const w = bw ? Math.abs(parseInt(bw.slice(1), 10) - parseInt(bw.split(":")[1], 10)) + 1 : 1;
        inM[2].split(",").forEach((s) => {
          const n = s.trim();
          if (n && /^[a-zA-Z_]\w*$/.test(n)) {
            inputs.push({ name: n, bw, width: w });
            widths[n] = w;
          }
        });
      }
      const outM = ln.match(/\boutput\b(?:\s+(?:wire|reg|logic))?(?:\s*(\[\d+:\d+\]))?\s+([^;)]+)/);
      if (outM) {
        const bw = outM[1] || "";
        const w = bw ? Math.abs(parseInt(bw.slice(1), 10) - parseInt(bw.split(":")[1], 10)) + 1 : 1;
        outM[2].split(",").forEach((s) => {
          const n = s.trim();
          if (n && /^[a-zA-Z_]\w*$/.test(n)) {
            outputs.push({ name: n, bw, width: w });
            widths[n] = w;
          }
        });
      }
      const localM = ln.match(/^\s*(?:wire|reg|logic)\s*(?:(\[\d+:\d+\]))?\s+([^;]+)/);
      if (localM) {
        const bw = localM[1] || "";
        const w = bw ? Math.abs(parseInt(bw.slice(1), 10) - parseInt(bw.split(":")[1], 10)) + 1 : 1;
        localM[2].split(",").forEach((s) => {
          const n = s.trim().replace(/=.*$/, "").trim();
          if (n && /^[a-zA-Z_]\w*$/.test(n)) widths[n] = w;
        });
      }
    });
    return { inputs, outputs, widths };
  }

  function extractHardwareUnits(clean, widths, useIcgOpt) {
    const units = [];

    // 1. Parse continuous assign statements
    const assignRe = /\bassign\s+([a-zA-Z_]\w*(?:\[[^\]]+\])?)\s*=\s*([^;]+);/g;
    let m;
    while ((m = assignRe.exec(clean)) !== null) {
      units.push({
        kind: "comb_expr",
        target: m[1],
        bw: widths[m[1]] > 1 ? `[${widths[m[1]] - 1}:0]` : "",
        ast: parseExprAst(m[2].trim())
      });
    }

    // 2. Parse always blocks (combinational or sequential)
    const alwaysRe = /\balways(?:_ff|_comb)?\s*@\s*\(([^)]*)\)\s*([\s\S]*?)(?=\balways|\bassign|\bendmodule|$)/g;
    while ((m = alwaysRe.exec(clean)) !== null) {
      const sens = m[1].trim();
      const body = m[2].trim();
      const isSeq = /posedge|negedge/.test(sens);

      if (!isSeq) {
        const caseM = body.match(/\bcase\s*\(\s*([a-zA-Z_]\w*)\s*\)([\s\S]*?)\bendcase/);
        if (caseM) {
          const sel = caseM[1];
          const caseBody = caseM[2];
          const branchRe = /(?:[0-9]+'[bBdDhHoO][0-9a-fA-F_]+|default)\s*:\s*([a-zA-Z_]\w*)\s*(?:<=|=)\s*([^;]+);/g;
          const items = [];
          let target = "y";
          let bm;
          while ((bm = branchRe.exec(caseBody)) !== null) {
            target = bm[1];
            items.push(bm[2].trim());
          }
          units.push({
            kind: "mux_case",
            target,
            bw: widths[target] > 1 ? `[${widths[target] - 1}:0]` : "",
            sel,
            selBw: widths[sel] > 1 ? `[${widths[sel] - 1}:0]` : "",
            dataInputs: items.length ? items : ["d0", "d1"]
          });
        } else {
          const combAssignRe = /([a-zA-Z_]\w*)\s*(?:<=|=)\s*([^;]+);/g;
          let cm;
          const seenTargets = new Set();
          while ((cm = combAssignRe.exec(body)) !== null) {
            if (!seenTargets.has(cm[1]) && !/^(if|else)$/.test(cm[1])) {
              seenTargets.add(cm[1]);
              units.push({
                kind: "comb_expr",
                target: cm[1],
                bw: widths[cm[1]] > 1 ? `[${widths[cm[1]] - 1}:0]` : "",
                ast: parseExprAst(cm[2].trim())
              });
            }
          }
        }
      } else {
        const clkM = sens.match(/(?:posedge|negedge)\s+([a-zA-Z_]\w*)/);
        const clkSig = clkM ? clkM[1] : "clk";
        const rstM = body.match(/\bif\s*\(\s*(!?\s*[a-zA-Z_]*rst[a-zA-Z_]*)\s*\)/i);
        const rstSig = rstM ? rstM[1].replace(/^!/, "").trim() : null;
        const enM = body.match(/\bif\s*\(\s*(!?\s*(?:en[a-zA-Z_0-9]*|[a-zA-Z_]*_en))\s*\)/i);
        const enSig = enM ? enM[1].replace(/^!/, "").trim() : null;

        // Grab last active non-reset assignment target & RHS
        const seqAssigns = [...body.matchAll(/([a-zA-Z_]\w*)\s*<=\s*([^;]+);/g)];
        const nonZeroAssign = seqAssigns.find((a) => !/^(?:\d+'[bBdDhHoO]0+|0+)$/.test(a[2].trim())) || seqAssigns[0];
        const target = nonZeroAssign ? nonZeroAssign[1] : "q";
        const rhs = nonZeroAssign ? nonZeroAssign[2].trim() : "d";
        const w = widths[target] || 1;
        const hasAdd = /\+/.test(rhs);
        const useIcg = !!(useIcgOpt && enSig && w >= 4 && !hasAdd);
        const nextAst = parseExprAst(rhs);

        units.push({
          kind: "seq_reg",
          target,
          width: w,
          bw: w > 1 ? `[${w - 1}:0]` : "",
          clkSig,
          rstSig,
          enSig,
          useIcg,
          hasAdd,
          hasFeedbackMux: !!(enSig && !useIcg),
          rhs,
          nextAst
        });
      }
    }

    return units;
  }

  function countAstCells(node, counts) {
    if (!node || node.op === "SIG") return;
    if (counts[node.op] !== undefined) counts[node.op] += 1;
    else if (node.op === "SUB") counts.ADD += 1;
    (node.inputs || []).forEach((ch) => countAstCells(ch, counts));
  }

  function astDepth(node) {
    if (!node || node.op === "SIG") return 0;
    const childMax = Math.max(0, ...(node.inputs || []).map(astDepth));
    const step = (node.op === "ADD" || node.op === "SUB") ? 2 : 1;
    return childMax + step;
  }

  function synthesizeRtl(src, goal, targetClkNs) {
    const clean = src.replace(/\/\/.*$/gm, "");
    const modM = clean.match(/module\s+([a-zA-Z_]\w*)/);
    const modName = modM ? modM[1] : "rtl_design";
    const { inputs, outputs, widths } = extractPortsAndDecls(clean);
    const useIcgOpt = icgCheck ? icgCheck.checked : true;
    const units = extractHardwareUnits(clean, widths, useIcgOpt);

    const counts = { XOR2: 0, XNOR2: 0, AND2: 0, OR2: 0, NAND2: 0, NOR2: 0, INV: 0, MUX2: 0, ADD: 0, DFF: 0, ICG: 0 };
    let maxDepth = 1;

    units.forEach((u) => {
      if (u.kind === "comb_expr") {
        countAstCells(u.ast, counts);
        maxDepth = Math.max(maxDepth, astDepth(u.ast));
      } else if (u.kind === "mux_case") {
        const muxStages = Math.max(1, u.dataInputs.length - 1);
        counts.MUX2 += muxStages;
        maxDepth = Math.max(maxDepth, Math.ceil(Math.log2(Math.max(2, u.dataInputs.length))) + 1);
      } else if (u.kind === "seq_reg") {
        counts.DFF += u.width;
        if (u.useIcg) counts.ICG += 1;
        if (u.hasFeedbackMux) counts.MUX2 += u.width;
        countAstCells(u.nextAst, counts);
        maxDepth = Math.max(maxDepth, astDepth(u.nextAst) + (u.hasFeedbackMux ? 1 : 0) + 1);
      }
    });

    if (goal === "area" && counts.AND2 > 1) counts.AND2 -= 1;

    const totalCells = Object.values(counts).reduce((a, b) => a + b, 0);
    const delayPerLvl = goal === "speed" ? 0.32 : goal === "area" ? 0.48 : 0.4;
    const gateDelayNs = Number((Math.max(1, maxDepth) * delayPerLvl).toFixed(2));
    const slackNs = Number((targetClkNs - gateDelayNs).toFixed(2));

    return { modName, inputs, outputs, units, counts, totalCells, combDepth: maxDepth, gateDelayNs, slackNs, goal };
  }

  // --- Clear Hierarchical Gate / Flop Schematic SVG Layout Engine ---
  function buildTreeLayout(ast) {
    const gateNodes = [];
    const edges = [];
    let nextGid = 1;

    function visit(node) {
      if (!node || node.op === "SIG") {
        return { isPin: true, label: node ? node.label : "0", level: 0 };
      }
      const children = (node.inputs || []).map(visit);
      const level = Math.max(...children.map((c) => c.level)) + 1;
      const gid = "g" + nextGid++;
      gateNodes.push({ id: gid, op: node.op, level, children });
      return { isPin: false, id: gid, op: node.op, level };
    }

    const root = visit(ast);
    const maxLvl = Math.max(1, root.level);
    return { gateNodes, root, maxLvl, edges };
  }

  function assignYPositions(ast) {
    const leaves = [];
    function collect(node) {
      if (!node || node.op === "SIG") {
        leaves.push(node ? node.label : "0");
        return;
      }
      (node.inputs || []).forEach(collect);
    }
    collect(ast);
    return Math.max(1, leaves.length);
  }

  function drawStdCellSvg(op, x, cy, driveTag) {
    const colorMap = {
      XOR2: "#a78bfa", XNOR2: "#a78bfa",
      AND2: "#38bdf8", NAND2: "#38bdf8",
      OR2: "#38bdf8", NOR2: "#38bdf8",
      INV: "#38bdf8",
      MUX2: "#f59e0b",
      ADD: "#a78bfa", SUB: "#a78bfa"
    };
    const c = colorMap[op] || "#38bdf8";
    const fill = "#111b2e";
    let shape = "";

    if (op === "AND2" || op === "NAND2") {
      shape = `<path d="M ${x} ${cy - 16} L ${x + 24} ${cy - 16} A 16 16 0 0 1 ${x + 24} ${cy + 16} L ${x} ${cy + 16} Z" fill="${fill}" stroke="${c}" stroke-width="1.8"/>`;
      if (op === "NAND2") shape += `<circle cx="${x + 44}" cy="${cy}" r="4" fill="${fill}" stroke="${c}" stroke-width="1.7"/>`;
    } else if (op === "OR2" || op === "NOR2") {
      shape = `<path d="M ${x - 3} ${cy - 16} Q ${x + 8} ${cy} ${x - 3} ${cy + 16} L ${x + 22} ${cy + 16} Q ${x + 38} ${cy + 16} ${x + 46} ${cy} Q ${x + 38} ${cy - 16} ${x + 22} ${cy - 16} Z" fill="${fill}" stroke="${c}" stroke-width="1.8"/>`;
      if (op === "NOR2") shape += `<circle cx="${x + 50}" cy="${cy}" r="4" fill="${fill}" stroke="${c}" stroke-width="1.7"/>`;
    } else if (op === "XOR2" || op === "XNOR2") {
      shape = `<path d="M ${x - 6} ${cy - 16} Q ${x + 4} ${cy} ${x - 6} ${cy + 16}" fill="none" stroke="${c}" stroke-width="1.6"/>
               <path d="M ${x} ${cy - 16} Q ${x + 10} ${cy} ${x} ${cy + 16} L ${x + 24} ${cy + 16} Q ${x + 40} ${cy + 16} ${x + 48} ${cy} Q ${x + 40} ${cy - 16} ${x + 24} ${cy - 16} Z" fill="${fill}" stroke="${c}" stroke-width="1.8"/>`;
      if (op === "XNOR2") shape += `<circle cx="${x + 52}" cy="${cy}" r="4" fill="${fill}" stroke="${c}" stroke-width="1.7"/>`;
    } else if (op === "INV") {
      shape = `<path d="M ${x} ${cy - 14} L ${x} ${cy + 14} L ${x + 34} ${cy} Z" fill="${fill}" stroke="${c}" stroke-width="1.8"/>
               <circle cx="${x + 39}" cy="${cy}" r="4" fill="${fill}" stroke="${c}" stroke-width="1.7"/>`;
    } else if (op === "MUX2") {
      shape = `<polygon points="${x},${cy - 20} ${x + 44},${cy - 12} ${x + 44},${cy + 12} ${x},${cy + 20}" fill="${fill}" stroke="${c}" stroke-width="1.8"/>`;
    } else {
      shape = `<rect x="${x}" y="${cy - 18}" width="48" height="36" rx="6" fill="${fill}" stroke="${c}" stroke-width="1.8"/>`;
    }

    const outX = op === "INV" ? x + 43 : (op === "NAND2" || op === "NOR2" || op === "XNOR2") ? x + 54 : x + 48;
    const lbl = op === "INV" ? "INV" : `${op}_${driveTag}`;
    return {
      svg: shape + `<text x="${x + 22}" y="${cy + 3}" fill="#e2e8f0" font-size="8.2" font-weight="700" text-anchor="middle">${op}</text>
                    <text x="${x + 24}" y="${cy + 28}" fill="${c}" font-size="7.5" text-anchor="middle">${lbl}</text>`,
      inX: x,
      outX,
      color: c
    };
  }

  function renderHardwareDiagram(res) {
    const { modName, units, goal } = res;
    if (!units.length) {
      diagramEl.innerHTML = `<p style="color:#94a3b8;font-size:0.85rem;">Add combinational <code>assign</code> equations, <code>case</code>/<code>if</code> blocks, or clocked <code>always @(posedge clk)</code> registers to synthesize live hardware.</p>`;
      return;
    }

    const driveTag = goal === "speed" ? "X4" : goal === "area" ? "X1" : "X2";
    const width = 620;
    const rowGap = 16;
    let curY = 38;
    let bodySvg = "";

    units.forEach((u) => {
      if (u.kind === "comb_expr") {
        const leafCount = assignYPositions(u.ast);
        const laneH = Math.max(90, leafCount * 28 + 20);
        const laneTop = curY;
        const midY = laneTop + laneH / 2;

        // Collect hierarchical layout for AST
        const tree = buildTreeLayout(u.ast);
        const levels = tree.maxLvl;
        const usableW = 360;
        const colStep = levels > 1 ? Math.min(115, usableW / levels) : 140;
        const baseGateX = 115;

        // Position every tree node recursively
        let leafY = laneTop + 26;
        const leafStep = Math.max(24, (laneH - 36) / Math.max(1, leafCount));
        const placedPins = [];

        function layoutNode(node) {
          if (!node || node.op === "SIG") {
            const py = leafY;
            leafY += leafStep;
            placedPins.push({ label: node ? node.label : "0", x: 16, y: py });
            return { x: 86, y: py, color: "#38bdf8" };
          }
          const chPts = (node.inputs || []).map(layoutNode);
          const avgY = chPts.reduce((a, p) => a + p.y, 0) / chPts.length;
          // Compute level from AST depth
          const depthOf = (n) => (!n || n.op === "SIG" ? 0 : 1 + Math.max(0, ...(n.inputs || []).map(depthOf)));
          const lvl = depthOf(node);
          const gx = baseGateX + (lvl - 1) * colStep;
          const cell = drawStdCellSvg(node.op, gx, avgY, driveTag);

          chPts.forEach((pt, idx) => {
            const inOffY = chPts.length === 1 ? 0 : (idx === 0 ? -8 : 8);
            const yTarget = avgY + inOffY;
            const elbowX = gx - 14 - idx * 5;
            bodySvg += `<path d="M ${pt.x} ${pt.y} L ${elbowX} ${pt.y} L ${elbowX} ${yTarget} L ${cell.inX} ${yTarget}" fill="none" stroke="${pt.color}" stroke-width="1.6"/>`;
          });
          bodySvg += cell.svg;
          return { x: cell.outX, y: avgY, color: cell.color };
        }

        // Group lane background card
        bodySvg += `<rect x="8" y="${laneTop}" width="${width - 16}" height="${laneH}" rx="10" fill="rgba(15,23,42,0.55)" stroke="rgba(148,163,184,0.16)"/>`;
        const outAnchor = layoutNode(u.ast);

        // Draw primary input pins for this lane
        placedPins.forEach((p) => {
          bodySvg += `<rect x="14" y="${p.y - 10}" width="72" height="20" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>`;
          bodySvg += `<text x="50" y="${p.y + 3.5}" fill="#38bdf8" font-size="9.5" font-weight="700" text-anchor="middle">${esc(p.label)}</text>`;
        });

        // Final output wire + pin
        const outPinX = width - 98;
        bodySvg += `<line x1="${outAnchor.x}" y1="${outAnchor.y}" x2="${outPinX}" y2="${outAnchor.y}" stroke="#4ade80" stroke-width="2"/>`;
        bodySvg += `<rect x="${outPinX}" y="${outAnchor.y - 11}" width="84" height="22" rx="6" fill="rgba(74,222,128,0.12)" stroke="#4ade80" stroke-width="1.5"/>`;
        bodySvg += `<text x="${outPinX + 42}" y="${outAnchor.y + 3.5}" fill="#86efac" font-size="9.5" font-weight="700" text-anchor="middle">${esc(u.target + u.bw)}</text>`;

        curY += laneH + rowGap;
      } else if (u.kind === "mux_case") {
        const rows = Math.max(2, u.dataInputs.length);
        const laneH = Math.max(120, rows * 26 + 32);
        const laneTop = curY;
        const midY = laneTop + laneH / 2;

        bodySvg += `<rect x="8" y="${laneTop}" width="${width - 16}" height="${laneH}" rx="10" fill="rgba(15,23,42,0.55)" stroke="rgba(148,163,184,0.16)"/>`;
        const muxTop = laneTop + 18;
        const muxBot = laneTop + laneH - 22;
        const muxX = 240;
        const muxW = 92;

        bodySvg += `<polygon points="${muxX},${muxTop} ${muxX + muxW},${muxTop + 14} ${muxX + muxW},${muxBot - 14} ${muxX},${muxBot}" fill="#111b2e" stroke="#f59e0b" stroke-width="2"/>`;
        bodySvg += `<text x="${muxX + muxW / 2}" y="${midY - 2}" fill="#fde68a" font-size="10.5" font-weight="700" text-anchor="middle">MUX${rows}_${driveTag}</text>`;

        u.dataInputs.forEach((d, idx) => {
          const py = muxTop + 14 + idx * ((muxBot - muxTop - 28) / Math.max(1, rows - 1));
          bodySvg += `<rect x="20" y="${py - 9}" width="76" height="18" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>`;
          bodySvg += `<text x="58" y="${py + 3}" fill="#38bdf8" font-size="9" font-weight="700" text-anchor="middle">${esc(d)}</text>`;
          bodySvg += `<line x1="96" y1="${py}" x2="${muxX}" y2="${py}" stroke="#38bdf8" stroke-width="1.6"/>`;
          bodySvg += `<text x="${muxX + 12}" y="${py + 3}" fill="#94a3b8" font-size="8">${idx}</text>`;
        });

        // Select wire from bottom
        bodySvg += `<rect x="${muxX + 12}" y="${laneTop + laneH - 18}" width="68" height="14" rx="4" fill="#0f172a" stroke="#f59e0b" stroke-width="1.2"/>`;
        bodySvg += `<text x="${muxX + 46}" y="${laneTop + laneH - 8}" fill="#fde68a" font-size="8.5" font-weight="700" text-anchor="middle">${esc(u.sel + u.selBw)}</text>`;
        bodySvg += `<line x1="${muxX + 46}" y1="${laneTop + laneH - 18}" x2="${muxX + 46}" y2="${muxBot - 6}" stroke="#f59e0b" stroke-width="1.6"/>`;

        // Output
        const outPinX = width - 98;
        bodySvg += `<line x1="${muxX + muxW}" y1="${midY}" x2="${outPinX}" y2="${midY}" stroke="#4ade80" stroke-width="2"/>`;
        bodySvg += `<rect x="${outPinX}" y="${midY - 11}" width="84" height="22" rx="6" fill="rgba(74,222,128,0.12)" stroke="#4ade80" stroke-width="1.5"/>`;
        bodySvg += `<text x="${outPinX + 42}" y="${midY + 3.5}" fill="#86efac" font-size="9.5" font-weight="700" text-anchor="middle">${esc(u.target + u.bw)}</text>`;

        curY += laneH + rowGap;
      } else if (u.kind === "seq_reg") {
        const laneH = 152;
        const laneTop = curY;
        const dffX = 365;
        const dffY = laneTop + 34;
        const dffW = 92;
        const dffH = 74;

        bodySvg += `<rect x="8" y="${laneTop}" width="${width - 16}" height="${laneH}" rx="10" fill="rgba(15,23,42,0.55)" stroke="rgba(148,163,184,0.16)"/>`;
        bodySvg += `<text x="20" y="${laneTop + 18}" fill="#94a3b8" font-size="8.5" font-weight="700">SEQUENTIAL REGISTER DATAPATH (${esc(u.target + u.bw)})</text>`;

        // Next-state datapath feeding DFF.D
        const dPinY = dffY + 22;
        if (u.hasAdd) {
          // Draw +1 Adder + Enable Mux feeding D
          bodySvg += `<rect x="135" y="${dPinY - 16}" width="64" height="32" rx="6" fill="#111b2e" stroke="#a78bfa" stroke-width="1.7"/>`;
          bodySvg += `<text x="167" y="${dPinY + 4}" fill="#e2e8f0" font-size="9.5" font-weight="700" text-anchor="middle">+ ADD</text>`;
          bodySvg += `<line x1="199" y1="${dPinY}" x2="245" y2="${dPinY}" stroke="#a78bfa" stroke-width="1.7"/>`;
          // MUX2 enabled by enSig
          bodySvg += `<polygon points="245,${dPinY - 18} 295,${dPinY - 10} 295,${dPinY + 12} 245,${dPinY + 20}" fill="#111b2e" stroke="#f59e0b" stroke-width="1.7"/>`;
          bodySvg += `<text x="270" y="${dPinY + 3}" fill="#fde68a" font-size="8.5" font-weight="700" text-anchor="middle">MUX2</text>`;
          bodySvg += `<line x1="295" y1="${dPinY}" x2="${dffX}" y2="${dPinY}" stroke="#f59e0b" stroke-width="1.8"/>`;
          if (u.enSig) {
            bodySvg += `<line x1="270" y1="${dPinY + 16}" x2="270" y2="${dPinY + 34}" stroke="#f59e0b" stroke-width="1.4"/>`;
            bodySvg += `<text x="270" y="${dPinY + 44}" fill="#fde68a" font-size="8.5" text-anchor="middle">sel: ${esc(u.enSig)}</text>`;
          }
          // Feedback Q wire back into Adder & Mux
          bodySvg += `<path d="M ${dffX + dffW + 24} ${dPinY} L ${dffX + dffW + 24} ${laneTop + 26} L 106 ${laneTop + 26} L 106 ${dPinY} L 135 ${dPinY}" fill="none" stroke="#4ade80" stroke-width="1.4" stroke-dasharray="4 3"/>`;
          bodySvg += `<path d="M 106 ${dPinY + 10} L 245 ${dPinY + 10}" fill="none" stroke="#4ade80" stroke-width="1.2" stroke-dasharray="4 3"/>`;
        } else {
          const rhsLabel = u.rhs + (u.width > 1 && !/\[/.test(u.rhs) ? u.bw : "");
          bodySvg += `<rect x="20" y="${dPinY - 11}" width="84" height="22" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/>`;
          bodySvg += `<text x="62" y="${dPinY + 3}" fill="#38bdf8" font-size="9.5" font-weight="700" text-anchor="middle">${esc(rhsLabel)}</text>`;
          bodySvg += `<line x1="104" y1="${dPinY}" x2="${dffX}" y2="${dPinY}" stroke="#38bdf8" stroke-width="1.8"/>`;
        }

        // Clock path (with ICG if gated clock applies)
        const clkPinY = dffY + 54;
        bodySvg += `<rect x="20" y="${clkPinY - 10}" width="64" height="20" rx="5" fill="#0f172a" stroke="#f59e0b" stroke-width="1.2"/>`;
        bodySvg += `<text x="52" y="${clkPinY + 3}" fill="#fde68a" font-size="9" font-weight="700" text-anchor="middle">${esc(u.clkSig)}</text>`;

        if (u.useIcg && u.enSig) {
          bodySvg += `<line x1="84" y1="${clkPinY}" x2="150" y2="${clkPinY}" stroke="#f59e0b" stroke-width="1.6"/>`;
          bodySvg += `<rect x="150" y="${clkPinY - 16}" width="102" height="32" rx="6" fill="#111b2e" stroke="#f59e0b" stroke-width="1.8"/>`;
          bodySvg += `<text x="201" y="${clkPinY - 1}" fill="#fde68a" font-size="8.8" font-weight="700" text-anchor="middle">ICG_${driveTag}</text>`;
          bodySvg += `<text x="201" y="${clkPinY + 11}" fill="#94a3b8" font-size="7.5" text-anchor="middle">en=${esc(u.enSig)} -> gclk</text>`;
          bodySvg += `<line x1="252" y1="${clkPinY}" x2="${dffX}" y2="${clkPinY}" stroke="#f59e0b" stroke-width="1.8"/>`;
        } else {
          bodySvg += `<line x1="84" y1="${clkPinY}" x2="${dffX}" y2="${clkPinY}" stroke="#f59e0b" stroke-width="1.6"/>`;
        }

        // Optional Reset pin
        if (u.rstSig) {
          bodySvg += `<line x1="${dffX + dffW / 2}" y1="${dffY + dffH}" x2="${dffX + dffW / 2}" y2="${dffY + dffH + 16}" stroke="#a78bfa" stroke-width="1.6"/>`;
          bodySvg += `<text x="${dffX + dffW / 2}" y="${dffY + dffH + 27}" fill="#c4b5fd" font-size="8.5" font-weight="700" text-anchor="middle">rst: ${esc(u.rstSig)}</text>`;
        }

        // DFF Bank Block
        bodySvg += `<rect x="${dffX}" y="${dffY}" width="${dffW}" height="${dffH}" rx="8" fill="#111b2e" stroke="#4ade80" stroke-width="2"/>`;
        bodySvg += `<polygon points="${dffX},${clkPinY - 7} ${dffX + 10},${clkPinY} ${dffX},${clkPinY + 7}" fill="none" stroke="#f59e0b" stroke-width="1.6"/>`;
        bodySvg += `<text x="${dffX + 12}" y="${dPinY + 3}" fill="#38bdf8" font-size="9" font-weight="700">D</text>`;
        bodySvg += `<text x="${dffX + dffW - 14}" y="${dPinY + 3}" fill="#4ade80" font-size="9" font-weight="700">Q</text>`;
        bodySvg += `<text x="${dffX + dffW / 2}" y="${dffY + 42}" fill="#e2e8f0" font-size="9.2" font-weight="700" text-anchor="middle">DFF x${u.width}</text>`;
        bodySvg += `<text x="${dffX + dffW / 2}" y="${dffY + 58}" fill="#86efac" font-size="7.5" text-anchor="middle">DFFQ_${driveTag}</text>`;

        // Output pin
        const outPinX = width - 98;
        bodySvg += `<line x1="${dffX + dffW}" y1="${dPinY}" x2="${outPinX}" y2="${dPinY}" stroke="#4ade80" stroke-width="2"/>`;
        bodySvg += `<rect x="${outPinX}" y="${dPinY - 11}" width="84" height="22" rx="6" fill="rgba(74,222,128,0.12)" stroke="#4ade80" stroke-width="1.5"/>`;
        bodySvg += `<text x="${outPinX + 42}" y="${dPinY + 3.5}" fill="#86efac" font-size="9.5" font-weight="700" text-anchor="middle">${esc(u.target + u.bw)}</text>`;

        curY += laneH + rowGap;
      }
    });

    const totalH = Math.max(210, curY + 10);
    const header = `<text x="14" y="22" fill="#94a3b8" font-size="9.5" font-weight="700">MODULE: ${esc(modName)}  |  STDCELL LIB: stdcell_${goal}  |  CELLS: ${res.totalCells}</text>`;

    diagramEl.innerHTML = `<svg viewBox="0 0 ${width} ${totalH}" width="100%" style="max-width:${width}px;font-family:ui-monospace,Menlo,monospace;">${header}${bodySvg}</svg>`;
  }

  function runSynthesis() {
    const goal = goalEl ? goalEl.value : "balanced";
    const targetClk = Math.max(1, parseFloat(clkEl ? clkEl.value : "5") || 5);
    const res = synthesizeRtl(editor.value, goal, targetClk);
    lastSyn = { res, goal, targetClk };

    renderHardwareDiagram(res);

    const rows = Object.entries(res.counts)
      .filter(([, count]) => count > 0)
      .map(([cell, count]) => `<tr><td>${cell}</td><td>${count}</td><td>${cell === "DFF" ? "Sequential" : cell === "ICG" ? "Clock Gate" : "Combinational"}</td></tr>`)
      .join("");

    const slackOk = res.slackNs >= 0;
    if (badgeEl) badgeEl.textContent = `${res.totalCells} cells`;
    if (slackHintEl) slackHintEl.textContent = `Est. Slack: ${res.slackNs >= 0 ? "+" : ""}${res.slackNs} ns`;

    reportEl.innerHTML = `
      <table class="mini-table" style="margin-top:0;">
        <thead><tr><th>Standard Cell</th><th>Count</th><th>Class</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="3">No synthesizable cells detected</td></tr>'}</tbody>
      </table>
      <div class="lint-item ${slackOk ? "pass" : "err"}" style="margin-top:0.4rem;">
        <div class="lint-head">
          <span class="sev-badge ${slackOk ? "pass" : "err"}">${slackOk ? "MET" : "VIOL"}</span>
          <strong>Path Depth: ${res.combDepth} levels (~${res.gateDelayNs} ns)</strong>
        </div>
        <p class="lint-fix">Target Clock: ${targetClk} ns &bull; Optimization: ${goal}</p>
      </div>`;

    if (statusEl) {
      statusEl.className = slackOk ? "sim-status ok" : "sim-status err";
      statusEl.textContent = `Synthesized ${res.totalCells} estimated cell(s) for ${res.modName} — critical path ~${res.gateDelayNs} ns (slack ${res.slackNs >= 0 ? "+" : ""}${res.slackNs} ns).`;
    }

    renderTclScript(res.modName, goal, targetClk);
  }

  function renderTclScript(modName, goal, targetClk) {
    if (!tclOut) return;
    const tool = toolSelect ? toolSelect.value : "genus";
    const useIcg = icgCheck ? icgCheck.checked : true;
    const fileLabel = fileEl ? fileEl.textContent : `${modName}.v`;
    const effort = goal === "speed" ? "high" : goal === "area" ? "low" : "medium";

    if (tclName) tclName.textContent = tool === "genus" ? "run_genus.tcl" : "run_dc.tcl";

    if (tool === "genus") {
      tclOut.textContent = `# Cadence Genus Synthesis Script — ${modName}
set_db init_lib_search_path ./libs
set_db library stdcell_tt.lib
${useIcg ? "set_db lp_insert_clock_gating true" : "# Clock gating disabled"}

read_hdl -sv ${fileLabel}
elaborate ${modName}
read_sdc ${modName}.sdc

set_db syn_generic_effort ${effort}
set_db syn_map_effort ${effort}
set_db syn_opt_effort ${effort}

syn_generic
syn_map
syn_opt

report_timing > reports/timing.rpt
report_qor    > reports/qor.rpt
report_area   > reports/area.rpt
report_power  > reports/power.rpt
${useIcg ? "report_clock_gating > reports/cg.rpt\n" : ""}
write_hdl > outputs/${modName}_netlist.v
write_sdc > outputs/${modName}_mapped.sdc
write_sdf > outputs/${modName}.sdf`;
    } else {
      tclOut.textContent = `# Synopsys Design Compiler (DC) Script — ${modName}
set target_library "stdcell_tt.db"
set link_library   "* $target_library"

analyze -format sverilog ${fileLabel}
elaborate ${modName}
current_design ${modName}
link

create_clock -name clk -period ${targetClk} [get_ports clk]
source ${modName}.sdc
check_design
check_timing

compile_ultra ${useIcg ? "-gate_clock" : ""} ${goal === "area" ? "-area_high_effort_script" : ""}

report_timing -max_paths 10 > reports/timing.rpt
report_qor                  > reports/qor.rpt
report_area                 > reports/area.rpt
report_power                > reports/power.rpt
${useIcg ? "report_clock_gating         > reports/cg.rpt\n" : ""}
write -format verilog -hierarchy -output outputs/${modName}_netlist.v
write_sdc outputs/${modName}_mapped.sdc
write_sdf outputs/${modName}.sdf`;
    }
  }

  function loadPreset(key) {
    currentKey = SYN_PRESETS[key] ? key : "full_adder";
    const p = SYN_PRESETS[currentKey];
    editor.value = p.code;
    if (headingEl) headingEl.textContent = p.title;
    if (descEl) descEl.textContent = p.desc;
    if (fileEl) fileEl.textContent = p.file;
    presetBtns.forEach((b) => b.classList.toggle("active", b.dataset.syn === currentKey));
    runSynthesis();
  }

  if (runBtn) runBtn.addEventListener("click", runSynthesis);
  if (goalEl) goalEl.addEventListener("change", runSynthesis);
  if (clkEl) clkEl.addEventListener("input", runSynthesis);
  if (toolSelect) toolSelect.addEventListener("change", runSynthesis);
  if (icgCheck) icgCheck.addEventListener("change", runSynthesis);
  if (copyTclBtn) {
    copyTclBtn.addEventListener("click", async () => {
      if (!tclOut) return;
      try {
        await navigator.clipboard.writeText(tclOut.textContent);
        if (tclHint) tclHint.textContent = "Copied to clipboard";
      } catch (_) {
        if (tclHint) tclHint.textContent = "Select & copy from box";
      }
    });
  }
  if (dlTclBtn) {
    dlTclBtn.addEventListener("click", () => {
      if (!tclOut) return;
      const blob = new Blob([tclOut.textContent], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = tclName ? tclName.textContent : "run_synth.tcl";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    });
  }
  if (dlRptBtn) {
    dlRptBtn.addEventListener("click", () => {
      if (!lastSyn) return;
      const { res, goal, targetClk } = lastSyn;
      const cellLines = Object.entries(res.counts)
        .filter(([, c]) => c > 0)
        .map(([k, c]) => `  ${k.padEnd(8)} : ${c}`)
        .join("\n");
      const rpt = `============================================================
Veltrix Estimated Synthesis Timing & QoR Report
Design       : ${res.modName}
Target Clock : ${targetClk.toFixed(2)} ns
Optimization : ${goal}
============================================================
Critical Path Logic Depth : ${res.combDepth} levels
Estimated Data Arrival    : ${res.gateDelayNs.toFixed(2)} ns
Clock Period Required     : ${targetClk.toFixed(2)} ns
Estimated Slack           : ${res.slackNs >= 0 ? "+" : ""}${res.slackNs.toFixed(2)} ns (${res.slackNs >= 0 ? "MET" : "VIOLATED"})

Leaf Cell Breakdown (Total: ${res.totalCells}):
${cellLines || "  (none)"}
============================================================\n`;
      const blob = new Blob([rpt], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${res.modName}_timing.rpt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    });
  }
  editor.addEventListener("input", runSynthesis);
  presetBtns.forEach((b) => b.addEventListener("click", () => loadPreset(b.dataset.syn)));

  loadPreset("full_adder");
})();
