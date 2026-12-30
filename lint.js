/**
 * Silogenix Lint — Interactive client-side static Verilog RTL lint checker & logger.
 */
(function () {
  "use strict";

  const editor = document.getElementById("lint-editor");
  const resultsEl = document.getElementById("lint-results");
  if (!editor || !resultsEl) return;

  const headingEl = document.getElementById("lint-heading");
  const descEl = document.getElementById("lint-desc");
  const fileEl = document.getElementById("lint-file");
  const summaryEl = document.getElementById("lint-summary");
  const logEl = document.getElementById("lint-log");
  const statusEl = document.getElementById("lint-status");
  const autoCheck = document.getElementById("lint-auto");
  const runBtn = document.getElementById("lint-run");
  const resetBtn = document.getElementById("lint-reset");
  const presetBtns = document.querySelectorAll("[data-lint]");

  const LINT_PRESETS = {
    all_lint: {
      title: "All-Rules Lint Lab (ALU Control)",
      desc: "Default hardware module exercising all 7 lint rules—edit or fix any line to see instant log updates.",
      file: "alu_ctrl_lint.v",
      code: `module alu_ctrl_lint (
  input  wire       clk,
  input  wire       en,
  input  wire [1:0] op,
  input  wire [3:0] a,
  input  wire [3:0] b,
  output reg  [3:0] count,
  output reg  [3:0] y,
  output reg        eq_flag,
  output reg        gate_out,
  output wire       bus_err
);
  // 1) LINT-001 (Inferred Latch) + LINT-004 (Missing default) + LINT-005 (Width mismatch)
  always @(*) begin
    if (en) begin
      case (op)
        2'b00: y = a + b;
        2'b01: y = a & b;
        2'b10: y = 8'hFF;
      endcase
    end
  end

  // 2) LINT-003 (Non-blocking '<=' inside combinational always @(*))
  always @(*) begin
    eq_flag <= (a == b);
  end

  // 3) LINT-007 (Incomplete sensitivity list: missing 'b')
  always @(a) begin
    gate_out = a[0] & b[0];
  end

  // 4) LINT-002 (Blocking '=' inside clocked sequential block)
  always @(posedge clk) begin
    count = count + 4'd1;
  end

  // 5) LINT-006 (Multi-driven net)
  assign bus_err = en;
  assign bus_err = op[0];
endmodule`
    },
    latch: {
      title: "Inferred Latch Risk",
      desc: "Incomplete combinational branches force synthesis tools to infer unintended latches.",
      file: "mux_latch.v",
      code: `module mux_latch (
  input  wire sel,
  input  wire a,
  input  wire b,
  output reg  y
);
  // Missing 'else' branch infers a latch for y!
  always @(*) begin
    if (sel)
      y = a;
  end
endmodule`
    },
    blocking_seq: {
      title: "Blocking Assignment in Sequential Block",
      desc: "Using '=' inside always @(posedge clk) can cause race conditions across flip-flops.",
      file: "shift_race.v",
      code: `module shift_race (
  input  wire clk,
  input  wire d,
  output reg  q1,
  output reg  q2
);
  // Using blocking '=' inside clocked block creates race hazard
  always @(posedge clk) begin
    q1 = d;
    q2 = q1;
  end
endmodule`
    },
    nba_comb: {
      title: "Non-Blocking Assignment in Combinational Block",
      desc: "Using '<=' inside always @(*) can cause simulation/synthesis delta-cycle mismatches.",
      file: "comb_nba.v",
      code: `module comb_nba (
  input  wire a,
  input  wire b,
  output reg  y
);
  always @(*) begin
    y <= a & b;
  end
endmodule`
    },
    width_mismatch: {
      title: "Width Mismatch & Missing Case Default",
      desc: "Assigning mismatched bit widths or omitting default in case statements triggers lint warnings.",
      file: "alu_decode.v",
      code: `module alu_decode (
  input  wire [1:0] op,
  input  wire [3:0] a,
  input  wire [3:0] b,
  output reg  [3:0] y
);
  // Width mismatch on literal + missing default branch
  always @(*) begin
    case (op)
      2'b00: y = a + b;
      2'b01: y = a & b;
      2'b10: y = 8'hFF;
    endcase
  end
endmodule`
    },
    sens_list: {
      title: "Incomplete Sensitivity List",
      desc: "Omitting RHS signals from always @(a) causes simulation vs. synthesis mismatches.",
      file: "bad_sens.v",
      code: `module bad_sens (
  input  wire a,
  input  wire b,
  output reg  y
);
  // 'b' is missing from sensitivity list; use always @(*)
  always @(a) begin
    y = a & b;
  end
endmodule`
    },
    multi_driver: {
      title: "Multi-Driven Signal Hazard",
      desc: "Driving the same net or reg from two separate blocks creates synthesis contention.",
      file: "multi_drv.v",
      code: `module multi_drv (
  input  wire a,
  input  wire b,
  output wire y
);
      assign y = a;
      assign y = b;
endmodule`
    },
    comb_loop: {
      title: "Fatal: Combinational Feedback Loop",
      desc: "Zero-delay combinational rings oscillate forever and fail simulation & static timing analysis.",
      file: "comb_ring_fatal.v",
      code: `module comb_ring_fatal (
  input  wire en,
  input  wire sel,
  output wire y_out
);
  wire n1, n2;

  // FATAL (LINT-FAT-01): Zero-delay loop n1 -> n2 -> n1
  assign n1 = n2 & en;
  assign n2 = n1 | sel;
  assign y_out = n2;
endmodule`
    },
    fatal_struct: {
      title: "Fatal: Unsynthesizable / Mixed-Clock Structural Break",
      desc: "Delays (#5), initial blocks, or dual-clock flops halt RTL elaboration & synthesis.",
      file: "synth_fatal.v",
      code: `module synth_fatal (
  input  wire clk1,
  input  wire clk2,
  input  wire d,
  output reg  q
);
  // FATAL (LINT-FAT-02): initial / #delay in RTL module
  initial begin
    #5 q = 1'b0;
  end

  // FATAL (LINT-FAT-03): Mixed clock edges on one sequential block
  always @(posedge clk1 or posedge clk2) begin
    q <= #2 d;
  end
endmodule`
    },
    clean_rtl: {
      title: "Clean Synthesizable RTL",
      desc: "Starts error-free—try removing a ';', deleting a port ',', or omitting 'else' to watch lint catch it.",
      file: "clean_alu_reg.v",
      code: `module clean_alu_reg (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       en,
  input  wire [1:0] op,
  input  wire [3:0] a,
  input  wire [3:0] b,
  output reg  [3:0] y,
  output reg  [3:0] q
);
  always @(*) begin
    if (!en) begin
      y = 4'h0;
    end else begin
      case (op)
        2'b00: y = a + b;
        2'b01: y = a & b;
        2'b10: y = a ^ b;
        default: y = a;
      endcase
    end
  end

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n)
      q <= 4'h0;
    else
      q <= y;
  end
endmodule`
    }
  };

  let currentKey = "clean_rtl";

  function analyzeRtl(source) {
    const findings = [];
    if (window.SilogenixVerilog && window.SilogenixVerilog.parse) {
      try { window.SilogenixVerilog.parse(source); }
      catch (e) { findings.push({ sev: "ERR", rule: "LINT-SYN-00", line: 1, title: "Syntax error: " + e.message, fix: "Fix the syntax error (often a missing ';' or 'end') and re-run lint." }); }
    }
    const lines = source.split(/\r?\n/);

    let inPortHeader = false;
    for (let i = 0; i < lines.length; i++) {
      const lineNo = i + 1;
      const clean = lines[i].replace(/\/\/.*$/, "").trim();
      if (!clean) continue;

      if (/^module\s+[a-zA-Z_]\w*\s*\(/.test(clean) && !/\)\s*;/.test(clean)) {
        inPortHeader = true;
        continue;
      }
      if (inPortHeader) {
        if (/^\)\s*;/.test(clean)) {
          inPortHeader = false;
          continue;
        }
        let nextClean = "";
        for (let j = i + 1; j < lines.length; j++) {
          const nc = lines[j].replace(/\/\/.*$/, "").trim();
          if (nc) { nextClean = nc; break; }
        }
        if (nextClean && !/^\)/.test(nextClean) && !clean.endsWith(",")) {
          findings.push({
            sev: "ERR",
            rule: "LINT-SYN-02",
            line: lineNo,
            title: "Missing ',' between module port declarations",
            fix: "Add a trailing comma ',' before the next port."
          });
        }
        if (/\)\s*;/.test(clean)) inPortHeader = false;
        continue;
      }

      const needsSemi =
        /^(?:assign|wire|reg|logic|input|output|inout)\b/.test(clean) ||
        (/^[a-zA-Z_]\w*(?:\[[^\]]+\])?\s*(?:<=|=)\s*[^=]+/.test(clean) &&
          !/^(?:if|else|for|case|always|module)\b/.test(clean));
      if (needsSemi && !/[;,{(:]$/.test(clean) && !/\bbegin\b$/.test(clean)) {
        findings.push({
          sev: "ERR",
          rule: "LINT-SYN-01",
          line: lineNo,
          title: "Missing ';' at end of Verilog statement or declaration",
          fix: "Terminate the statement with a semicolon ';'."
        });
      }
    }

    const widths = {};
    lines.forEach((raw) => {
      const line = raw.replace(/\/\/.*$/, "");
      const declRe = /\b(?:input|output|inout|wire|reg|logic)\b(?:\s+(?:wire|reg|logic|signed|unsigned))*\s*(?:\[(\d+):(\d+)\])?\s+([^;)]+?)(?=,\s*(?:input|output|inout|wire|reg|logic)\b|[;)]|$)/g;
      let decl;
      while ((decl = declRe.exec(line)) !== null) {
        const w = decl[1] !== undefined ? Math.abs(parseInt(decl[1], 10) - parseInt(decl[2], 10)) + 1 : 1;
        decl[3].split(",").forEach((s) => {
          const name = s.trim().replace(/=.*$/, "").trim();
          if (name && /^[a-zA-Z_]\w*$/.test(name)) widths[name] = w;
        });
      }
    });

    // Semantic check: assignments to undeclared signals (implicit nets hide typos)
    const declared = new Set(Object.keys(widths));
    lines.forEach((raw) => {
      const m = raw.replace(/\/\/.*$/, "").match(/\b(?:parameter|localparam|genvar|integer)\b\s+(?:\[[^\]]+\]\s*)?([a-zA-Z_]\w*)/);
      if (m) declared.add(m[1]);
    });
    const reportedUndeclared = new Set();
    lines.forEach((raw, idx) => {
      const line = raw.replace(/\/\/.*$/, "").trim();
      const lhs = line.match(/^(?:assign\s+)?([a-zA-Z_]\w*)\s*(?:\[[^\]]+\])?\s*(?:<=|=(?!=))/);
      if (lhs && !declared.has(lhs[1]) && !reportedUndeclared.has(lhs[1]) &&
          !/^(if|else|for|while|case|always|module|begin|end|default)$/.test(lhs[1])) {
        reportedUndeclared.add(lhs[1]);
        findings.push({ sev: "ERR", rule: "LINT-SEM-01", line: idx + 1,
          title: `Assignment to undeclared signal '${lhs[1]}' (implicit net / possible typo)`,
          fix: `Declare '${lhs[1]}' as wire/reg/logic, or fix the spelling to match a declared signal.` });
      }
    });

    let mode = null;
    let depth = 0;
    let combHasIf = false;
    let combHasElse = false;
    let combStartLine = 0;
    let inCase = false;
    let caseStartLine = 0;
    let caseHasDefault = false;
    const driverHits = {};

    lines.forEach((raw, idx) => {
      const lineNo = idx + 1;
      const line = raw.replace(/\/\/.*$/, "").trim();
      if (!line) return;

      const explicitSens = line.match(/^always\s*@\s*\(([^)]+)\)/);
      if (/always\s*@\s*\(\s*\*\s*\)|always_comb/.test(line)) {
        mode = "comb";
        depth = 0;
        combHasIf = false;
        combHasElse = false;
        combStartLine = lineNo;
      } else if (/always(?:_ff)?\s*@\s*\([^)]*(?:posedge|negedge)/.test(line)) {
        mode = "seq";
        depth = 0;
        combStartLine = lineNo;
      } else if (explicitSens && !/\*/.test(explicitSens[1])) {
        mode = "comb";
        depth = 0;
        combHasIf = false;
        combHasElse = false;
        combStartLine = lineNo;
        findings.push({
          sev: "WARN",
          rule: "LINT-007",
          line: lineNo,
          title: `Explicit combinational sensitivity list '@(${explicitSens[1].trim()})' may miss signals`,
          fix: "Use always @(*) or always_comb so all RHS signals are tracked automatically."
        });
      }

      const begins = (line.match(/\bbegin\b/g) || []).length;
      const ends = (line.match(/\bend\b/g) || []).length;
      depth += begins - ends;

      if (mode === "comb") {
        if (/\bif\s*\(/.test(line)) combHasIf = true;
        if (/\belse\b/.test(line)) combHasElse = true;
        if (!/\b(?:if|while)\s*\(/.test(line) && /<=\s*[^=]/.test(line)) {
          findings.push({
            sev: "WARN",
            rule: "LINT-003",
            line: lineNo,
            title: "Non-blocking assignment '<=' inside combinational block",
            fix: "Use blocking '=' inside always @(*) / always_comb blocks."
          });
        }
      }

      if (mode === "seq") {
        if (/(?:^|;|:\s*|\)\s*|\belse\s+)[a-zA-Z_]\w*(?:\[[^\]]+\])?\s*=\s*[^=]/.test(line) && !/\bfor\s*\(/.test(line) && !/\b(?:if|while)\s*\([^)]*=/.test(line)) {
          findings.push({
            sev: "ERR",
            rule: "LINT-002",
            line: lineNo,
            title: "Blocking assignment '=' inside clocked sequential block",
            fix: "Replace '=' with non-blocking '<=' to avoid race conditions."
          });
        }
      }

      if (/\bcase\s*\(/.test(line)) {
        inCase = true;
        caseStartLine = lineNo;
        caseHasDefault = false;
      }
      if (inCase && /\bdefault\s*:/.test(line)) {
        caseHasDefault = true;
      }
      if (inCase && /\bendcase\b/.test(line)) {
        if (!caseHasDefault) {
          findings.push({
            sev: "WARN",
            rule: "LINT-004",
            line: caseStartLine,
            title: "Case statement missing 'default' branch",
            fix: "Add 'default:' to prevent latch inference on uncovered states."
          });
        }
        inCase = false;
      }

      const litAssign = line.match(/(?:^|;|:\s*|\)\s*|\belse\s+|\bassign\s+)([a-zA-Z_]\w*)\s*(?:<=|=)\s*(\d+)'[bBdDhHoO][0-9a-fA-FxXzZ_]+\s*;/);
      if (litAssign) {
        const sig = litAssign[1];
        const litW = parseInt(litAssign[2], 10);
        if (widths[sig] && widths[sig] !== litW) {
          findings.push({
            sev: "WARN",
            rule: "LINT-005",
            line: lineNo,
            title: `Width mismatch: '${sig}' (${widths[sig]}-bit) assigned ${litW}-bit literal`,
            fix: `Match literal size to ${widths[sig]}'b... or ${widths[sig]}'h...`
          });
        }
      }

      const assignStmt = line.match(/^assign\s+([a-zA-Z_]\w*)\s*=/);
      if (assignStmt) {
        const target = assignStmt[1];
        driverHits[target] = driverHits[target] || [];
        driverHits[target].push({ ctx: `assign@${lineNo}`, line: lineNo });
      } else if (mode) {
        const blockAssign = line.match(/^([a-zA-Z_]\w*)\s*(?:<=|=)\s*/);
        if (blockAssign && !/^(if|else|case|default|begin|end)$/.test(blockAssign[1])) {
          const target = blockAssign[1];
          driverHits[target] = driverHits[target] || [];
          driverHits[target].push({ ctx: `always@${combStartLine || mode}`, line: lineNo });
        }
      }

      if (mode && depth <= 0 && (ends > 0 || !/\bbegin\b/.test(line))) {
        if (mode === "comb" && combHasIf && !combHasElse) {
          findings.push({
            sev: "ERR",
            rule: "LINT-001",
            line: combStartLine,
            title: "Potential inferred latch in combinational block",
            fix: "Add an 'else' branch or assign a default value at the top of always @(*)."
          });
        }
        if (ends > 0) mode = null;
      }
    });

    Object.entries(driverHits).forEach(([sig, hits]) => {
      const uniqueContexts = new Set(hits.map((h) => h.ctx));
      if (uniqueContexts.size > 1) {
        findings.push({
          sev: "ERR",
          rule: "LINT-006",
          line: hits[hits.length - 1].line,
          title: `Multiple drivers detected for signal '${sig}'`,
          fix: "Drive each signal from a single always block or single assign statement."
        });
      }
    });

    // Fatal 1 (LINT-FAT-01): Combinational assign feedback loops
    const assignGraph = {};
    const assignLine = {};
    lines.forEach((raw, idx) => {
      const clean = raw.replace(/\/\/.*$/, "").trim();
      const m = clean.match(/^assign\s+([a-zA-Z_]\w*)\s*=\s*([^;]+)/);
      if (m) {
        const lhs = m[1];
        const rhsIds = (m[2].match(/\b[a-zA-Z_]\w*\b/g) || []).filter((id) => !/^\d/.test(id));
        assignGraph[lhs] = new Set([...(assignGraph[lhs] || []), ...rhsIds]);
        assignLine[lhs] = idx + 1;
      }
    });
    const loopReported = new Set();
    Object.keys(assignGraph).forEach((start) => {
      const stack = Array.from(assignGraph[start] || []);
      const seen = new Set();
      while (stack.length) {
        const cur = stack.pop();
        if (cur === start) {
          if (!loopReported.has(start)) {
            loopReported.add(start);
            findings.push({
              sev: "FATAL",
              rule: "LINT-FAT-01",
              line: assignLine[start] || 1,
              title: `Combinational zero-delay feedback loop involving '${start}'`,
              fix: "Break the combinational loop with a clocked flip-flop or remove cyclic dependency."
            });
          }
          break;
        }
        if (!seen.has(cur) && assignGraph[cur]) {
          seen.add(cur);
          assignGraph[cur].forEach((nxt) => stack.push(nxt));
        }
      }
    });

    // Fatal 2 (LINT-FAT-02): Unsynthesizable delays, initial blocks, and sim stop/finish tasks
    let totalBegins = 0;
    let totalEnds = 0;
    let totalCases = 0;
    let totalEndCases = 0;
    lines.forEach((raw, idx) => {
      const lineNo = idx + 1;
      const clean = raw.replace(/\/\/.*$/, "").trim();
      if (!clean) return;
      totalBegins += (clean.match(/\bbegin\b/g) || []).length;
      totalEnds += (clean.match(/\bend\b/g) || []).length;
      totalCases += (clean.match(/\bcase[xz]?\b/g) || []).length;
      totalEndCases += (clean.match(/\bendcase\b/g) || []).length;

      if (/(?:^|\s)#\s*\d+/.test(clean) || /\binitial\b/.test(clean) || /\$(?:finish|stop|display|monitor)\b/.test(clean)) {
        findings.push({
          sev: "FATAL",
          rule: "LINT-FAT-02",
          line: lineNo,
          title: "Unsynthesizable RTL construct (#delay, initial block, or $task) inside module",
          fix: "Remove simulation-only constructs from synthesizable RTL modules (keep them in testbenches)."
        });
      }

      const seqHdr = clean.match(/\balways(?:_ff)?\s*@\s*\(([^)]+)\)/);
      if (seqHdr) {
        const edges = [];
        const edgeRe = /\b(posedge|negedge)\s+([a-zA-Z_]\w*)/g;
        let em;
        while ((em = edgeRe.exec(seqHdr[1])) !== null) {
          edges.push({ kind: em[1], sig: em[2] });
        }
        if (edges.length >= 2) {
          const nonResetClks = edges.filter((e) => !/rst|reset|clr|preset|por/i.test(e.sig));
          if (nonResetClks.length > 1) {
            findings.push({
              sev: "FATAL",
              rule: "LINT-FAT-03",
              line: lineNo,
              title: `Mixed multi-clock edges (${nonResetClks.map((e) => e.sig).join(", ")}) in single always block`,
              fix: "Use a single clock edge plus optional async reset, or split into separate clocked domains."
            });
          }
        }
      }
    });

    // Fatal 3 (LINT-FAT-03): Missing module/endmodule or unbalanced structural blocks
    if (!/\bmodule\b/.test(source) || !/\bendmodule\b/.test(source)) {
      findings.push({
        sev: "FATAL",
        rule: "LINT-FAT-03",
        line: 1,
        title: "Missing 'module' or 'endmodule' wrapper (elaboration failure)",
        fix: "Ensure your RTL is enclosed inside module ... endmodule."
      });
    } else if (totalBegins !== totalEnds || totalCases !== totalEndCases) {
      findings.push({
        sev: "FATAL",
        rule: "LINT-FAT-03",
        line: lines.length,
        title: `Unbalanced structural block (begin=${totalBegins}/end=${totalEnds}, case=${totalCases}/endcase=${totalEndCases})`,
        fix: "Match every 'begin' with 'end' and every 'case' with 'endcase'."
      });
    }

    return findings;
  }

  function runLint() {
    const findings = analyzeRtl(editor.value);
    const fatals = findings.filter((f) => f.sev === "FATAL").length;
    const errs = findings.filter((f) => f.sev === "ERR").length;
    const warns = findings.filter((f) => f.sev === "WARN").length;
    const fileLabel = fileEl ? fileEl.textContent : "rtl.v";

    if (summaryEl) {
      summaryEl.textContent = `${fatals} fatal • ${errs} error${errs === 1 ? "" : "s"} • ${warns} warning${warns === 1 ? "" : "s"}`;
    }

    if (!findings.length) {
      resultsEl.innerHTML = `<div class="lint-item pass">
        <div class="lint-head"><span class="sev-badge pass">PASS</span><strong>LINT-CLEAN</strong></div>
        <p class="lint-msg">No fatal issues, inferred latches, assignment mismatches, sensitivity issues, or multi-drivers detected.</p>
      </div>`;
      if (logEl) {
        logEl.textContent = `[PASS] ${fileLabel}: 0 fatal, 0 errors, 0 warnings — RTL passed all static lint checks.`;
      }
      if (statusEl) {
        statusEl.className = "sim-status ok";
        statusEl.textContent = "Lint clean — 0 fatal, 0 errors, 0 warnings.";
      }
      return;
    }

    const sevClass = (sev) => (sev === "FATAL" ? "fatal" : sev === "ERR" ? "err" : "warn");

    resultsEl.innerHTML = findings
      .map(
        (f) => `<div class="lint-item ${sevClass(f.sev)}">
          <div class="lint-head">
            <span class="sev-badge ${sevClass(f.sev)}">${f.sev}</span>
            <strong>${f.rule}</strong>
            <span class="lint-line">Line ${f.line}</span>
          </div>
          <p class="lint-msg">${f.title}</p>
          <p class="lint-fix">Fix: ${f.fix}</p>
        </div>`
      )
      .join("");

    if (logEl) {
      logEl.textContent =
        findings
          .map((f) => `[${f.sev}][${f.rule}][${fileLabel}:${f.line}] ${f.title}`)
          .join("\n") + `\n-- Summary: ${fatals} fatal, ${errs} error(s), ${warns} warning(s) --`;
    }

    if (statusEl) {
      statusEl.className = (fatals > 0 || errs > 0) ? "sim-status err" : "sim-status ok";
      statusEl.textContent = `Lint finished — ${fatals} fatal, ${errs} error(s), ${warns} warning(s) logged.`;
    }
  }

  function loadPreset(key) {
    currentKey = LINT_PRESETS[key] ? key : "clean_rtl";
    const p = LINT_PRESETS[currentKey];
    editor.value = p.code;
    if (headingEl) headingEl.textContent = p.title;
    if (descEl) descEl.textContent = p.desc;
    if (fileEl) fileEl.textContent = p.file;
    presetBtns.forEach((b) => b.classList.toggle("active", b.dataset.lint === currentKey));
    runLint();
  }

  let timer = null;
  editor.addEventListener("input", () => {
    if (autoCheck && !autoCheck.checked) return;
    clearTimeout(timer);
    timer = setTimeout(runLint, 180);
  });
  if (runBtn) runBtn.addEventListener("click", runLint);
  if (resetBtn) resetBtn.addEventListener("click", () => loadPreset(currentKey));
  presetBtns.forEach((btn) => btn.addEventListener("click", () => loadPreset(btn.dataset.lint)));

  const lintSpecMount = document.getElementById("lint-spec-doc");
  if (lintSpecMount && window.SilogenixRenderSpecDoc) {
    const mkRule = (id, badge, title, summary, why, bugRtl, fixRtl, presetKey, notes, iq) => ({
      id,
      badge,
      title,
      summary,
      sections: [
        {
          heading: "1. Root Cause & Hardware Consequence",
          open: true,
          html: `<p>${why}</p><div style="margin-top:0.65rem;"><button type="button" class="btn btn-sm btn-primary" data-lint-load="${presetKey}">Load Case into Interactive Lint Lab &uarr;</button></div>`
        },
        {
          heading: "2. Buggy vs Compliant RTL Examples",
          open: true,
          html: `<div class="grid-2"><pre class="vx-rtl-pre" data-lang="verilog">${bugRtl}</pre><pre class="vx-rtl-pre" data-lang="verilog">${fixRtl}</pre></div>`
        },
        {
          heading: "3. Design & Verification Considerations",
          open: false,
          html: `<p>${notes}</p><p style="margin-top:0.5rem;"><strong>Interview Focus:</strong> ${iq}</p>`
        }
      ]
    });

    window.SilogenixRenderSpecDoc(lintSpecMount, {
      searchPlaceholder: "Search LINT-001, SpyGlass, Latch...",
      onRenderItem: (_it, contentEl) => {
        contentEl.querySelectorAll("[data-lint-load]").forEach((btn) => {
          btn.addEventListener("click", () => {
            loadPreset(btn.dataset.lintLoad);
            const h = document.getElementById("lint-heading");
            if (h) h.scrollIntoView({ behavior: "auto", block: "start" });
          });
        });
      },
      categories: [
        {
          title: "RTL Errors & Structural Fatal Rules",
          open: true,
          items: [
            mkRule("lint001", "ERR", "LINT-001 • Inferred Latch in Combinational Logic", "Unintentional transparent memory synthesized inside always @(*) blocks.", "When an <code>if</code> statement inside <code>always @(*)</code> omits an <code>else</code> branch without a pre-default assignment, synthesis builds a level-sensitive latch.", "// Buggy: missing else\nalways @(*) if (en) y = a;", "// Fixed: default or explicit else\nalways @(*) y = en ? a : 1'b0;", "latch", "Assign safe defaults at the very top of combinational blocks or use SystemVerilog <code>always_comb</code>.", "Why are unintentional latches dangerous in ASICs? They pass glitches, complicate DFT scan insertion, and skew STA hold windows."),
            mkRule("lint002", "ERR", "LINT-002 • Blocking (=) in Sequential Flop", "Simulation race and collapsed pipeline stages inside always @(posedge clk).", "Inside <code>always @(posedge clk)</code>, blocking <code>=</code> updates immediately in source order, letting downstream chained flops capture the new value on the same clock edge.", "// Buggy: blocking assignment in flop\nalways @(posedge clk) q <= q; // vs q = d", "// Fixed: non-blocking assignment\nalways @(posedge clk) q <= d;", "blocking_seq", "Strictly separate combinational <code>=</code> from sequential <code>&lt;=</code>; enable SpyGlass <code>W123</code>/<code>SYNTH</code> checks.", "Explain Cummings' Golden Rules for blocking vs non-blocking assignments."),
            mkRule("lint006", "ERR", "LINT-006 • Multi-Driven Signal Contention", "Multiple procedural or continuous drivers shorting one net.", "Driving the same wire/reg from two separate <code>assign</code> statements or two <code>always</code> blocks creates <code>X</code> contention during simulation and synthesis shorts.", "// Buggy: dual drivers on y\nassign y = a;\nassign y = b;", "// Fixed: explicit multiplexer\nassign y = sel ? a : b;", "multi_driver", "SystemVerilog <code>always_comb</code> and <code>always_ff</code> automatically emit compile-time errors on multi-driven variables.", "How do tools catch multiple drivers prior to gate-level X-contention?"),
            mkRule("fat01", "FATAL", "LINT-FAT-01 • Combinational Zero-Delay Feedback", "Oscillating logic loops breaking event simulation and STA.", "Combinational cycles without a register oscillate infinitely in simulation and prevent STA/synthesis from computing finite path delays.", "// Fatal: ring loop\nassign a = b & en;\nassign b = a | sel;", "// Fixed: break cycle with register\nalways @(posedge clk) q <= a | sel;", "comb_loop", "Never waive a true combinational loop; inspect false loops around muxed reset/bus feedback cleanly.", "Can waiving a combinational loop in Lint cause synthesis failure? Yes!"),
            mkRule("fat02", "FATAL", "LINT-FAT-02 • Unsynthesizable Constructs (#delay / initial)", "Simulation-only delays and tasks inside synthesizable RTL.", "<code>#delay</code> steps and <code>$display</code>/<code>$finish</code> are rejected or ignored by ASIC synthesis. Note: ASIC synthesis ignores <code>initial</code> blocks (flops start unknown X without reset), whereas FPGAs can initialize config registers.", "// Fatal in ASIC RTL:\nalways @(posedge clk) #5 q <= d;", "// Fixed: clean synchronous RTL\nalways @(posedge clk) q <= d;", "fatal_struct", "Wrap simulation monitors inside <code>// synopsys translate_off</code> or keep testbench code strictly in dedicated TB modules.", "How does initial block synthesis differ between ASIC and FPGA flows?"),
            mkRule("fat03", "FATAL", "LINT-FAT-03 • Structural / Multi-Clock Elaboration Break", "Unbalanced blocks or multiple clock edges on a single flop.", "Missing <code>module</code>/<code>endmodule</code>, unbalanced <code>begin</code>/<code>end</code>, or mixing <code>posedge clk1 or posedge clk2</code> prevents valid netlist elaboration.", "// Fatal: dual-clock edge sensitivity\nalways @(posedge clk1 or posedge clk2) q <= d;", "// Fixed: single clock + async reset\nalways @(posedge clk1 or negedge rst_n) q <= d;", "fatal_struct", "Run clean Lint elaboration before synthesis; resolve all structural/elaboration fatals immediately.", "Name 3 lint violations that abort elaboration if waived blindly.")
          ]
        },
        {
          title: "RTL Warnings (Latches, Widths & Sensitivity)",
          open: false,
          items: [
            mkRule("lint003", "WARN", "LINT-003 • Non-Blocking (<=) in Combinational Block", "Evaluates against stale delta-cycle values in always @(*).", "Using <code>&lt;=</code> in combinational blocks schedules RHS evaluation cleanly while delaying LHS updates, causing delta mismatches with downstream consumers.", "// Buggy:\nalways @(*) y <= a & b;", "// Fixed:\nalways @(*) y = a & b;", "nba_comb", "Keep combinational blocks strictly blocking (<code>=</code>).", "What happens in simulation when NBA is chained across combinational blocks?"),
            mkRule("lint004", "WARN", "LINT-004 • Missing default Branch in case", "Uncovered selector encodings retain old state.", "Omitting <code>default:</code> without a pre-case assignment creates inferred latches or dangerous sim/synth mismatch (never hide with <code>full_case</code> pragmas).", "// Buggy: 2'b11 uncovered\ncase (op) 2'b00: y=a; 2'b01: y=b; endcase", "// Fixed: explicit default recovery\ncase (op) 2'b00: y=a; default: y=b; endcase", "width_mismatch", "Provide an explicit <code>default:</code> assignment returning FSMs to IDLE cleanly.", "Why are synthesis full_case pragmas discouraged compared to explicit default?"),
            mkRule("lint005", "WARN", "LINT-005 • Bit-Width Mismatch / Truncation", "Silent MSB loss or unexpected zero-extension across assignments.", "Assigning <code>8'hFF</code> to a 4-bit signal silently discards upper bits unless intentionally sliced.", "// Buggy (y is 4-bit):\nassign y = 8'hFF;", "// Fixed: explicit sized slice\nassign y = raw_bus[3:0];", "width_mismatch", "Write explicit slice widths <code>[msb:lsb]</code> and parameter-derived widths <code>{W{1'b0}}</code>.", "How do you safely handle parameter width expansion without W116 warnings?"),
            mkRule("lint007", "WARN", "LINT-007 • Incomplete Sensitivity List", "Combinational simulation ignores unlisted RHS operands.", "Writing <code>always @(a) y = a &amp; b;</code> misses transitions on <code>b</code> in RTL simulation while synthesis builds an AND gate sensitive to both.", "// Buggy: missing 'b'\nalways @(a) y = a & b;", "// Fixed: wildcard sensitivity\nalways @(*) y = a & b;", "sens_list", "Use <code>always @(*)</code> in Verilog-2001 or <code>always_comb</code> in SystemVerilog.", "Why is always_comb safer than always @(*) inside functions?")
          ]
        },
        {
          title: "Synopsys SpyGlass Flow & Reports",
          open: true,
          items: [
            {
              id: "sg_inputs",
              badge: "SpyGlass Setup",
              title: "SpyGlass Lint Input Files Required",
              summary: "All source, constraint, library, and waiver files passed into SpyGlass before running lint goals.",
              sections: [
                {
                  heading: "1. Complete Input File Specification",
                  open: true,
                  html: `<table class="mini-table" style="text-align:left;"><thead><tr><th>Input File</th><th>Purpose &amp; Contents</th></tr></thead><tbody>
<tr><td><code>*.v / *.sv / *.vhd</code></td><td>Synthesizable RTL source files under check (top module and sub-blocks).</td></tr>
<tr><td><code>flist.f / rtl.f</code></td><td>Ordered RTL filelist plus <code>+incdir+</code> header paths and <code>+define+</code> macros.</td></tr>
<tr><td><code>project.prj</code></td><td>SpyGlass project Tcl setting top module, methodology, goals (<code>lint/lint_rtl</code>), and compile flags.</td></tr>
<tr><td><code>design.sgdc</code></td><td>SpyGlass Design Constraints: clocks, resets, constants (<code>set_case_analysis</code>), and blackbox attributes.</td></tr>
<tr><td><code>waivers.awl / .swl</code></td><td>Approved violation waiver file suppressing reviewed false positives with justification tags.</td></tr>
<tr><td><code>stdcell.lib / macro.db</code></td><td>Liberty/blackbox timing &amp; pin-direction models for instantiated SRAMs, PLLs, or hard IPs.</td></tr>
</tbody></table>`
                },
                {
                  heading: "2. Example SGDC & Project Constraint Snippet",
                  open: false,
                  html: `<pre class="formula-box"># project.prj / design.sgdc excerpt
current_design soc_top
clock -name clk_sys -period 10
reset -name rst_n -value 0</pre>`
                }
              ]
            },
            {
              id: "sg_outputs",
              badge: "SpyGlass Artifacts",
              title: "SpyGlass Lint Output Files Generated",
              summary: "Generated signoff reports audited before synthesis and tape-out handoff.",
              sections: [
                {
                  heading: "1. Generated Reports & Logs",
                  open: true,
                  html: `<table class="mini-table" style="text-align:left;"><thead><tr><th>Output File</th><th>Contents &amp; Signoff Use</th></tr></thead><tbody>
<tr><td><code>moresimple.rpt</code></td><td>Master violation report listing Rule ID, Severity, File:Line, and message for every hit.</td></tr>
<tr><td><code>dashboard.rpt</code></td><td>Goal-level pass/fail scorecard with total counts per severity and waiver percentage.</td></tr>
<tr><td><code>SignalUsageReport.rpt</code></td><td>Full audit of undriven inputs, unused wires/regs, floating pins, and tied constants.</td></tr>
<tr><td><code>WaiverReport.rpt</code></td><td>Tracks every waived violation, author/reason comment, and unused/stale waivers.</td></tr>
<tr><td><code>elab_summary.rpt</code></td><td>Elaborated module hierarchy, parameter overrides, and blackbox/unresolved instances.</td></tr>
<tr><td><code>spyglass.log</code></td><td>Complete batch execution transcript covering RTL read, compilation, goal runs, and fatal aborts.</td></tr>
</tbody></table>`
                }
              ]
            },
            {
              id: "sg_cats",
              badge: "Severity Breakdown",
              title: "SpyGlass Report & Severity Categories",
              summary: "How Fatal, Error, Warning, and Waived categories gate ASIC RTL signoff.",
              sections: [
                {
                  heading: "1. Severity Signoff Matrix",
                  open: true,
                  html: `<table class="mini-table" style="text-align:left;"><thead><tr><th>Category</th><th>Example Rules / Checks</th><th>Primary Report File</th><th>Signoff Action &amp; Hardware Impact</th></tr></thead><tbody>
<tr><td><span class="sev-badge fatal">FATAL</span></td><td>Syntax/parse breaks, elaboration failures, unresolved port mismatch, comb loops, duplicate module defs</td><td><code>elab_summary.rpt</code>, <code>spyglass.log</code></td><td>Halts/invalidates lint run immediately; must fix before any downstream lint or synthesis checks are trusted.</td></tr>
<tr><td><span class="sev-badge err">ERROR</span></td><td>Blocking <code>=</code> in flops, inferred latches (<code>InferLatch</code>), multi-drivers (<code>W415</code>), synthesis blockers (<code>SYNTH_*</code>)</td><td><code>moresimple.rpt</code>, <code>dashboard.rpt</code></td><td>Blocks RTL freeze/handoff; causes hardware races, unwanted latches, or bus contention in silicon.</td></tr>
<tr><td><span class="sev-badge warn">WARNING</span></td><td>Width mismatches (<code>W116</code>), missing <code>case default</code> (<code>W71</code>), unused signals (<code>W240</code>), incomplete sensitivity (<code>W120</code>)</td><td><code>moresimple.rpt</code>, <code>SignalUsageReport.rpt</code></td><td>Must either fix in RTL or document a peer-reviewed waiver before tape-out / milestone signoff.</td></tr>
<tr><td><span class="sev-badge pass">INFO / WAIVED</span></td><td>Coding style conventions, dead-code notes, and approved <code>waive -rule</code> exceptions</td><td><code>WaiverReport.rpt</code>, <code>moresimple_turbo.rpt</code></td><td>Informational guidance and audited waivers reviewed during RTL quality checklists.</td></tr>
</tbody></table>`
                }
              ]
            }
          ]
        }
      ]
    });
  }

  document.querySelectorAll("[data-lint-load]").forEach((el) => {
    el.addEventListener("click", () => loadPreset(el.dataset.lintLoad));
  });

  loadPreset("clean_rtl");
})();
