/**
 * Veltrix Lint — Interactive client-side static Verilog RTL lint checker & logger.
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
      const decl = line.match(/\b(?:input|output|wire|reg|logic)\b(?:\s+(?:wire|reg|logic))?\s*(?:\[(\d+):(\d+)\])?\s+([^;)]+)/);
      if (decl) {
        const w = decl[1] !== undefined ? Math.abs(parseInt(decl[1], 10) - parseInt(decl[2], 10)) + 1 : 1;
        decl[3].split(",").forEach((s) => {
          const name = s.trim().replace(/=.*$/, "").trim();
          if (name && /^[a-zA-Z_]\w*$/.test(name)) widths[name] = w;
        });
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
        if (/<=\s*[^=]/.test(line)) {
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
        if (/^\s*[a-zA-Z_]\w*(?:\[[^\]]+\])?\s*=\s*[^=]/.test(line) && !/\bfor\s*\(/.test(line)) {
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

      const litAssign = line.match(/^\s*(?:assign\s+)?([a-zA-Z_]\w*)\s*(?:<=|=)\s*(\d+)'[bBdDhHoO][0-9a-fA-FxXzZ_]+\s*;/);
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
          const nonResetClks = edges.filter((e) => !/rst|reset|clr|preset/i.test(e.sig));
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

  const sevBtns = document.querySelectorAll("[data-lint-sev]");
  const ruleCards = document.querySelectorAll("[data-rule-sev]");
  sevBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const sev = btn.dataset.lintSev;
      sevBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      ruleCards.forEach((card) => {
        card.classList.toggle("hidden", sev !== "all" && card.dataset.ruleSev !== sev);
      });
    });
  });

  document.querySelectorAll("[data-lint-load]").forEach((el) => {
    el.addEventListener("click", () => loadPreset(el.dataset.lintLoad));
  });

  loadPreset("clean_rtl");
})();
