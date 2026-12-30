#!/usr/bin/env node
/**
 * Generate micro-lessons-data.js from the curriculum in topics.js.
 * Each of the 26 topics yields 4-6 micro-lessons:
 *   concept -> deep-dive -> RTL worked example -> [design notes]
 *   -> [verification] -> debug / interview check
 * Run: node scripts/generate-micro-lessons.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");

const src = fs.readFileSync(path.join(root, "topics.js"), "utf8");
const start = src.indexOf("const CATEGORIES = [");
const endMarker = "\n  ];\n\n  const ALL_TOPICS";
const end = src.indexOf(endMarker);
if (start < 0 || end < 0) throw new Error("Could not locate CATEGORIES in topics.js");
// eslint-disable-next-line no-eval
const CATEGORIES = eval(src.slice(start + "const CATEGORIES = ".length, end + 4));

const strip = (html) =>
  String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&mu;/g, "µ").replace(/&approx;/g, "≈").replace(/&times;/g, "×").replace(/&rarr;/g, "→").replace(/&tau;/g, "τ").replace(/&minus;/g, "−").replace(/&middot;/g, "·").replace(/&Sigma;/g, "Σ").replace(/&le;/g, "≤").replace(/&ge;/g, "≥").replace(/&bull;/g, "•")
    .replace(/\s+/g, " ").trim();
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const topics = [];
CATEGORIES.forEach((cat, ci) => cat.topics.forEach((t) => topics.push({ ...t, cat, ci })));
if (topics.length !== 26) throw new Error("Expected 26 topics, got " + topics.length);

const DIFF = ["Beginner", "Beginner", "Intermediate", "Intermediate", "Advanced", "Intermediate"];

// Deterministic quiz: correct statement from this topic, distractors from neighbours.
function quizFor(topic, idx, kind, correctText) {
  const pool = [1, 7, 13].map((off) => topics[(idx + off) % topics.length]);
  const distractors = pool.map((p) => trunc(p.lead, 130));
  const correct = trunc(correctText, 130);
  const options = [...distractors];
  const answer = (idx + kind.length) % 4;
  options.splice(answer, 0, correct);
  const q = {
    concept: `Which statement best describes “${topic.title}”?`,
    deep: `Which point is a key takeaway of “${topic.title}”?`,
    rtl: `The worked example ${topic.rtlFile || "RTL"} mainly demonstrates…`,
    notes: `Which design guidance applies to “${topic.title}”?`,
    verif: `How is “${topic.title}” best verified in the example?`,
    debug: `Which pitfall / interview point belongs to “${topic.title}”?`,
  }[kind];
  return { question: q, options, answer,
    explain: `From the lesson: ${trunc(correctText, 220)}` };
}

const lessons = [];
topics.forEach((t, ti) => {
  const base = {
    topicId: t.id, topicTitle: t.title, category: t.cat.title.replace(/^\d+\.\s*/, ""),
    categoryId: t.cat.id, badge: t.badge, difficulty: DIFF[t.ci] || "Intermediate",
    workspace: t.studio[0], workspaceLabel: t.studio[1],
    topicUrl: `topics.html?topic=${t.id}`,
  };
  const intro = t.body.split(/<ul>/)[0];
  const listPart = t.body.includes("<ul>") ? "<ul>" + t.body.split(/<ul>/).slice(1).join("<ul>") : "";
  const firstLi = (t.body.match(/<li>([\s\S]*?)<\/li>/) || [])[1];
  const add = (kind, suffix, title, bodyHtml, minutes, quizText, code) => {
    lessons.push({ id: `${t.id}-${suffix}`, kind, title, bodyHtml, minutes,
      ...(code ? { code } : {}), ...base,
      quiz: quizFor(t, ti, kind, quizText) });
  };

  add("concept", "concept", `${t.title} — Core Concept`,
    `<p class="ml-lead">${esc(t.lead)}</p>${intro}`, 4, t.lead);
  add("deep", "deep-dive", `${t.title} — Deep Dive`,
    listPart || `<p>Key engineering takeaway for <strong>${esc(t.title)}</strong>:</p><p>${esc(t.lead)}</p><p>Review the <a href="${t.studio[0]}">${esc(t.studio[1])}</a> and verify boundary conditions, timing assumptions, and corner cases before moving on.</p>`, 5, firstLi ? strip(firstLi) : t.lead);
  add("rtl", "rtl", `${t.title} — RTL Worked Example`,
    `<p>Study the synthesizable example <code>${esc(t.rtlFile || "example.v")}</code>, then open it in the workspace and change one parameter or input at a time.</p><p>${esc(t.lead)}</p>`,
    6, t.lead, { file: t.rtlFile || "example.v", text: t.rtl });
  if (t.designNotes) add("notes", "design-notes", `${t.title} — Design Notes`,
    t.designNotes, 4, strip(t.designNotes));
  if (t.verifRtl) add("verif", "verification", `${t.title} — Verification Example`,
    `<p>Self-checking verification for this topic (<code>${esc(t.verifFile || "tb.sv")}</code>):</p>`,
    5, t.lead,
    { file: t.verifFile || "tb.sv", text: t.verifRtl });
  add("debug", "debug-check", `${t.title} — Debug & Interview Check`,
    t.bugsAndIq ||
      `<p>Before moving on, explain in your own words: ${esc(t.lead)}</p>` +
      `<ul><li>Re-run the worked example in <a href="${t.studio[0]}">${esc(t.studio[1])}</a> and predict the output before simulating.</li>` +
      `<li>Break it on purpose (wrong width, missing reset, swapped polarity) and observe the failure — then fix it.</li>` +
      `<li>Answer the check-yourself question below without scrolling up.</li></ul>`,
    4, t.bugsAndIq ? strip(t.bugsAndIq) : t.lead);
});

// Prev/next chain + prerequisites (previous lesson in the chain).
lessons.forEach((l, i) => {
  l.index = i;
  l.prev = i > 0 ? lessons[i - 1].id : null;
  l.next = i < lessons.length - 1 ? lessons[i + 1].id : null;
  l.prerequisite = i > 0 ? lessons[i - 1].title : "None — start here";
});

const ids = new Set(lessons.map((l) => l.id));
if (ids.size !== lessons.length) throw new Error("Duplicate lesson ids");
const covered = new Set(lessons.map((l) => l.topicId));
if (covered.size !== 26) throw new Error("Only " + covered.size + " topics covered");

const out =
`/** Generated by scripts/generate-micro-lessons.js from topics.js — do not edit by hand.
 * ${lessons.length} micro-lessons across 26 curriculum topics. Regenerate: node scripts/generate-micro-lessons.js */
(function (root) {
  "use strict";
  var MICRO_LESSONS = ${JSON.stringify(lessons, null, 1)};
  root.SILOGENIX_MICRO_LESSONS = MICRO_LESSONS;
  if (typeof module !== "undefined" && module.exports) module.exports = MICRO_LESSONS;
})(typeof window !== "undefined" ? window : globalThis);
`;
fs.writeFileSync(path.join(root, "micro-lessons-data.js"), out);
console.log(`Wrote micro-lessons-data.js: ${lessons.length} micro-lessons, ${covered.size} topics covered.`);
