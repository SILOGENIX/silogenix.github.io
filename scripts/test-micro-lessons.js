#!/usr/bin/env node
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const L = require(path.join(__dirname, "..", "micro-lessons-data.js"));

assert(L.length >= 100, "expected 100+ micro-lessons, got " + L.length);
assert.strictEqual(new Set(L.map((l) => l.id)).size, L.length, "unique ids");
assert.strictEqual(new Set(L.map((l) => l.topicId)).size, 26, "all 26 topics covered");
L.forEach((l, i) => {
  assert(l.title && l.bodyHtml && l.workspace && l.topicUrl, "fields: " + l.id);
  assert(l.quiz && l.quiz.options.length === 4, "quiz options: " + l.id);
  assert(l.quiz.answer >= 0 && l.quiz.answer < 4, "quiz answer: " + l.id);
  assert(l.difficulty && l.minutes > 0 && l.prerequisite, "metadata: " + l.id);
  assert.strictEqual(l.index, i, "index: " + l.id);
  assert.strictEqual(l.prev, i ? L[i - 1].id : null, "prev chain: " + l.id);
  assert.strictEqual(l.next, i < L.length - 1 ? L[i + 1].id : null, "next chain: " + l.id);
  assert(fs.existsSync(path.join(__dirname, "..", l.workspace.split(/[?#]/)[0])), "workspace exists: " + l.workspace);
});
const kinds = {};
L.forEach((l) => { kinds[l.kind] = (kinds[l.kind] || 0) + 1; });
console.log("PASS", L.length, "micro-lessons,", new Set(L.map((l) => l.topicId)).size,
  "topics, kinds:", JSON.stringify(kinds));
