/**
 * Silogenix Academy Core — Reusable data-driven renderer for structured
 * engineering academy modules (SystemVerilog, UCIe, Microarchitecture, Formal, RISC-V).
 * Reuses SilogenixHighlightVerilog, SilogenixWave, SilogenixExportVCD, and styles.css.
 */
(function () {
  "use strict";

  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const fmtInline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  const fmtRich = (s) =>
    String(s || "")
      .replace(/`([^`]+)`/g, (_, c) => `<code>${esc(c)}</code>`)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  function highlightCode(text, lang) {
    if (window.SilogenixHighlightVerilog && (!lang || lang === "verilog" || lang === "sv" || lang === "systemverilog")) {
      return window.SilogenixHighlightVerilog(text);
    }
    return esc(text);
  }

  function init(cfg) {
    const data = cfg.items || [];
    const groups = cfg.groups || [];
    const storeKey = cfg.storageKey || "sgx_academy_done_v1";
    const treeEl = document.getElementById("ac-tree");
    const searchEl = document.getElementById("ac-search");
    const viewEl = document.getElementById("ac-view");
    const progEl = document.getElementById("ac-progress");
    if (!treeEl || !viewEl || !data.length) return;

    const doneSet = new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) || "[]");
      if (Array.isArray(saved)) saved.forEach((id) => doneSet.add(id));
    } catch (_) {}

    let activeIdx = 0;
    try {
      const qp = new URLSearchParams(window.location.search).get("id");
      if (qp) {
        const fi = data.findIndex((it) => it.id === qp);
        if (fi >= 0) activeIdx = fi;
      }
    } catch (_) {}

    function updateProgress() {
      if (!progEl) return;
      const pct = Math.round((doneSet.size / data.length) * 100);
      progEl.textContent = `Progress: ${doneSet.size} / ${data.length} (${pct}%) — saved locally`;
    }

    function renderTree(filter) {
      const q = String(filter || "").trim().toLowerCase();
      const buckets = groups.length
        ? groups
        : [{ id: "all", title: cfg.title || "Modules", open: true }];

      treeEl.innerHTML = buckets
        .map((g) => {
          const items = data.filter((it) => {
            const inG = g.id === "all" || it.group === g.id;
            if (!inG) return false;
            if (!q) return true;
            return `${it.title} ${it.summary || ""} ${it.tags || ""}`.toLowerCase().includes(q);
          });
          if (!items.length) return "";
          const hasActive = items.some((it) => data.indexOf(it) === activeIdx);
          const open = q || hasActive || g.open;
          return `<details class="doc-cat-group" ${open ? "open" : ""}>
            <summary class="doc-cat-summary">${esc(g.title)} <span class="doc-cat-count">${items.length}</span></summary>
            <div class="doc-cat-items">
              ${items
                .map((it) => {
                  const idx = data.indexOf(it);
                  const chk = doneSet.has(it.id) ? " ✓" : "";
                  return `<button type="button" class="lp-add-btn vp-select-btn doc-topic-btn${idx === activeIdx ? " active" : ""}" data-ac-idx="${idx}">${esc(String(it.title).replace(/`/g, ""))}${chk}</button>`;
                })
                .join("")}
            </div>
          </details>`;
        })
        .join("") || `<p style="font-size:0.8rem;color:var(--muted);">No matching topics.</p>`;

      treeEl.querySelectorAll("[data-ac-idx]").forEach((btn) => {
        btn.addEventListener("click", () => select(parseInt(btn.dataset.acIdx, 10) || 0));
      });
    }

    function section(label, html) {
      if (!html) return "";
      return `<div class="card" style="margin-top:0.85rem;">
        <h3 style="margin:0 0 0.45rem;font-size:0.98rem;">${esc(label)}</h3>
        ${html}
      </div>`;
    }

    function codeBlock(title, code, lang, idSuffix) {
      if (!code) return "";
      return `<div class="editor-pane" style="margin-top:0.5rem;">
        <div class="pane-bar">
          <div class="pane-title"><span class="dot green"></span><strong>${esc(title)}</strong></div>
          <button type="button" class="btn btn-ghost btn-sm" data-ac-copy="${idSuffix}">Copy</button>
        </div>
        <pre class="vx-rtl-pre" style="margin:0;border-radius:0 0 8px 8px;overflow:auto;"><code>${highlightCode(code, lang)}</code></pre>
      </div>`;
    }

    function select(idx) {
      activeIdx = Math.max(0, Math.min(data.length - 1, idx));
      const it = data[activeIdx];
      const isDone = doneSet.has(it.id);

      let html = `<div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.65rem;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
            <span class="tag ${esc(it.badgeClass || "")}">${esc(it.badge || cfg.badge || "Module")}</span>
            ${it.level ? `<span class="file-chip">${esc(it.level)}</span>` : ""}
            ${it.est ? `<span class="file-chip">${esc(it.est)}</span>` : ""}
          </div>
          <label style="display:inline-flex;align-items:center;gap:0.4rem;font-size:0.84rem;cursor:pointer;">
            <input type="checkbox" id="ac-done-chk" ${isDone ? "checked" : ""} />
            Mark Complete
          </label>
        </div>
        <h2 style="margin:0.5rem 0 0.35rem;">${fmtInline(it.title)}</h2>
        <p style="margin:0;color:var(--muted);line-height:1.58;">${fmtRich(it.summary || "")}</p>
        ${it.notice ? `<div class="sim-status warn" style="margin-top:0.65rem;">${fmtInline(it.notice)}</div>` : ""}
        <div style="display:flex;gap:0.5rem;margin-top:0.75rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" id="ac-prev" ${activeIdx === 0 ? "disabled" : ""}>&larr; Previous</button>
          <button type="button" class="btn btn-primary btn-sm" id="ac-next" ${activeIdx === data.length - 1 ? "disabled" : ""}>Next &rarr;</button>
          ${it.studioUrl ? `<a class="btn btn-ghost btn-sm" href="${esc(it.studioUrl)}">${esc(it.studioLabel || "Open Studio")}</a>` : ""}
        </div>
      </div>`;

      if (it.objectives && it.objectives.length) {
        html += section("Learning Objectives", `<ul style="margin:0;padding-left:1.2rem;line-height:1.6;">${it.objectives.map((o) => `<li>${fmtInline(o)}</li>`).join("")}</ul>`);
      }
      if (it.spec) {
        html += section("Functional Specification & Interface", `<div class="formula-box" style="margin:0;white-space:pre-wrap;">${esc(it.spec)}</div>`);
      }
      if (it.regMap) {
        html += section("Register Map", `<div class="formula-box" style="margin:0;white-space:pre-wrap;">${esc(it.regMap)}</div>`);
      }
      if (it.svg) {
        html += section(it.svgTitle || "Architecture / Timing Diagram", `<div style="overflow:auto;">${it.svg}</div>`);
      }
      if (it.body) {
        html += section(it.bodyTitle || "Engineering Explanation", `<div style="line-height:1.62;font-size:0.9rem;">${fmtRich(it.body)}</div>`);
      }
      if (it.compare) {
        html += section(it.compare.title || "Verilog vs SystemVerilog Comparison", `<div class="grid-2" style="gap:0.7rem;">
          <div><span class="file-chip">${esc(it.compare.leftLabel || "Verilog-2001")}</span><pre class="vx-rtl-pre" style="margin-top:0.3rem;overflow:auto;"><code>${highlightCode(it.compare.left, "verilog")}</code></pre></div>
          <div><span class="file-chip">${esc(it.compare.rightLabel || "SystemVerilog")}</span><pre class="vx-rtl-pre" style="margin-top:0.3rem;overflow:auto;"><code>${highlightCode(it.compare.right, "sv")}</code></pre></div>
        </div>`);
      }
      if (it.rtl) {
        html += section(it.rtlTitle || "Implementation Code", codeBlock(it.rtlFile || "design.sv", it.rtl, it.lang || "sv", "rtl"));
      }
      if (it.tb) {
        html += section(it.tbTitle || "Testbench / Assertions / Verification Plan", codeBlock(it.tbFile || "tb.sv", it.tb, "sv", "tb"));
      }
      if (it.output) {
        html += section(it.outputTitle || "Expected Output / Trace", `<pre class="sim-console" style="margin:0;white-space:pre-wrap;">${esc(it.output)}</pre>`);
      }
      if (it.wave) {
        html += section(it.waveTitle || "Waveform Trace", `<div id="ac-wave-host"></div>`);
      }
      if (it.cexWave) {
        html += section("Precomputed Counterexample (CEX) Trace — Illustrative", `<p style="font-size:0.84rem;color:var(--muted);margin:0 0 0.5rem;">${fmtInline(it.cexExplain || "")}</p><div id="ac-cex-host"></div>`);
      }
      if (it.extra) {
        html += section(it.extraTitle || "Datapath, Corner Cases & Synthesis Notes", `<div style="line-height:1.6;font-size:0.88rem;">${fmtRich(it.extra)}</div>`);
      }
      if (it.mistakes && it.mistakes.length) {
        html += section("Common Mistakes & Debug Scenarios", `<ul style="margin:0;padding-left:1.2rem;line-height:1.6;">${it.mistakes.map((m) => `<li>${fmtInline(m)}</li>`).join("")}</ul>`);
      }
      if (it.iq && it.iq.length) {
        html += section("Interview Questions", `<ul style="margin:0;padding-left:1.2rem;line-height:1.6;">${it.iq.map((q) => `<li>${fmtRich(q)}</li>`).join("")}</ul>`);
      }
      if (it.exercise) {
        html += section("Practical Exercise", `<p style="margin:0;line-height:1.6;">${fmtRich(it.exercise)}</p>`);
      }
      if (it.related && it.related.length) {
        html += section("Related Topics", `<div style="display:flex;gap:0.45rem;flex-wrap:wrap;">${it.related.map(([label, href]) => `<a class="btn btn-ghost btn-sm" href="${esc(href)}">${esc(label)}</a>`).join("")}</div>`);
      }

      viewEl.innerHTML = html;

      if (it.wave && window.SilogenixWave) {
        const wh = document.getElementById("ac-wave-host");
        if (wh) window.SilogenixWave.render(wh, it.wave, { illustrative: it.waveIllustrative !== false, maxSignals: 12 });
      }
      if (it.cexWave && window.SilogenixWave) {
        const ch = document.getElementById("ac-cex-host");
        if (ch) window.SilogenixWave.render(ch, it.cexWave, { illustrative: true, maxSignals: 12 });
      }

      const chk = document.getElementById("ac-done-chk");
      if (chk) {
        chk.addEventListener("change", () => {
          if (chk.checked) doneSet.add(it.id);
          else doneSet.delete(it.id);
          try { localStorage.setItem(storeKey, JSON.stringify([...doneSet])); } catch (_) {}
          updateProgress();
          renderTree(searchEl ? searchEl.value : "");
        });
      }
      const pBtn = document.getElementById("ac-prev");
      const nBtn = document.getElementById("ac-next");
      if (pBtn) pBtn.addEventListener("click", () => select(activeIdx - 1));
      if (nBtn) nBtn.addEventListener("click", () => select(activeIdx + 1));

      viewEl.querySelectorAll("[data-ac-copy]").forEach((b) => {
        b.addEventListener("click", () => {
          const code = b.dataset.acCopy === "tb" ? it.tb : it.rtl;
          try {
            navigator.clipboard.writeText(code || "");
            const old = b.textContent;
            b.textContent = "Copied!";
            setTimeout(() => { b.textContent = old; }, 1200);
          } catch (_) {}
        });
      });

      renderTree(searchEl ? searchEl.value : "");
      updateProgress();
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("id", it.id);
        window.history.replaceState({}, "", url.toString());
      } catch (_) {}
    }

    if (searchEl) searchEl.addEventListener("input", () => renderTree(searchEl.value));
    select(activeIdx);
  }

  window.SilogenixAcademy = { init };
})();
