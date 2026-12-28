/**
 * SILOGENIX Micro-Lesson Player.
 * Index:  micro-lessons.html
 * Lesson: micro-lessons.html?lesson=<id>  (shareable URL per micro-lesson)
 * Completion + quiz state persist in localStorage.
 */
(function () {
  "use strict";
  var root = document.getElementById("ml-root");
  var lessons = window.SILOGENIX_MICRO_LESSONS || [];
  if (!root || !lessons.length) return;

  var KEY = "silogenix-micro-lessons";
  var done = {};
  try { done = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { done = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function doneCount() { return lessons.filter(function (l) { return done[l.id]; }).length; }
  function progressHtml() {
    var n = doneCount(), pct = Math.round((n / lessons.length) * 100);
    return '<div class="ml-progress" role="progressbar" aria-valuenow="' + pct +
      '" aria-valuemin="0" aria-valuemax="100" aria-label="Micro-lesson progress">' +
      '<div class="ml-progress-bar" style="width:' + pct + '%"></div></div>' +
      '<p class="ml-progress-text">' + n + " of " + lessons.length +
      " micro-lessons complete (" + pct + "%)</p>";
  }

  var id = new URLSearchParams(window.location.search).get("lesson");
  var lesson = lessons.find(function (l) { return l.id === id; });

  if (!lesson) { // ---- Index mode ----
    var groups = {};
    lessons.forEach(function (l) { (groups[l.category] = groups[l.category] || []).push(l); });
    var html = "<h1>Micro-Lessons</h1><p>" + lessons.length +
      " bite-size lessons split from the 26 curriculum topics — concept, deep dive, " +
      "RTL worked example, design notes, verification and debug/interview check. " +
      "Each lesson has its own shareable URL, a check-yourself question, and a link " +
      "into the matching workspace.</p>" + progressHtml();
    Object.keys(groups).forEach(function (cat) {
      html += '<h2 class="ml-cat">' + esc(cat) + '</h2><ol class="ml-list">';
      groups[cat].forEach(function (l) {
        html += '<li class="ml-item' + (done[l.id] ? " is-done" : "") + '">' +
          '<span class="ml-check" aria-hidden="true">' + (done[l.id] ? "✓" : "○") + "</span>" +
          '<a href="micro-lessons.html?lesson=' + encodeURIComponent(l.id) + '">' +
          esc(l.title) + '</a><span class="ml-meta">' + esc(l.difficulty) +
          " · " + l.minutes + " min</span></li>";
      });
      html += "</ol>";
    });
    root.innerHTML = html;
    return;
  }

  // ---- Lesson mode ----
  document.title = lesson.title + " | SILOGENIX Micro-Lessons";
  var prev = lessons.find(function (l) { return l.id === lesson.prev; });
  var next = lessons.find(function (l) { return l.id === lesson.next; });
  var nav = '<nav class="ml-nav" aria-label="Micro-lesson navigation">' +
    (prev ? '<a class="btn btn-ghost" href="micro-lessons.html?lesson=' + prev.id + '">← ' + esc(prev.title) + "</a>"
          : '<span class="btn btn-ghost ml-nav-off">← Start</span>') +
    '<a class="btn btn-ghost" href="micro-lessons.html">All micro-lessons</a>' +
    (next ? '<a class="btn btn-ghost" href="micro-lessons.html?lesson=' + next.id + '">' + esc(next.title) + " →</a>"
          : '<span class="btn btn-ghost ml-nav-off">End →</span>') + "</nav>";

  root.innerHTML =
    '<p class="ml-crumb"><a href="micro-lessons.html">Micro-Lessons</a> · ' + esc(lesson.category) +
    " · Lesson " + (lesson.index + 1) + " of " + lessons.length + "</p>" +
    "<h1>" + esc(lesson.title) + "</h1>" +
    '<p class="ml-meta-line"><span class="ml-badge">' + esc(lesson.badge) + "</span> " +
    esc(lesson.difficulty) + " · ~" + lesson.minutes + " min · Prerequisite: " +
    esc(lesson.prerequisite) + "</p>" + progressHtml() + nav +
    '<article class="ml-body">' + lesson.bodyHtml +
    (lesson.code ? '<p class="ml-code-file">' + esc(lesson.code.file) + "</p><pre class=\"ml-code\"><code>" +
      esc(lesson.code.text) + "</code></pre>" : "") + "</article>" +
    '<p class="ml-actions"><a class="btn" href="' + esc(lesson.workspace) + '">' +
    esc(lesson.workspaceLabel) + ' →</a> <a class="btn btn-ghost" href="' +
    esc(lesson.topicUrl) + '">Full topic: ' + esc(lesson.topicTitle) + "</a></p>" +
    '<section class="ml-quiz" aria-labelledby="ml-quiz-h"><h2 id="ml-quiz-h">Check yourself</h2>' +
    "<p>" + esc(lesson.quiz.question) + '</p><div class="ml-options" role="group" aria-label="Quiz options">' +
    lesson.quiz.options.map(function (o, i) {
      return '<button type="button" class="ml-option" data-opt="' + i + '">' + esc(o) + "</button>";
    }).join("") + '</div><p class="ml-quiz-feedback" aria-live="polite"></p></section>' +
    '<label class="ml-complete"><input type="checkbox" id="ml-done"' +
    (done[lesson.id] ? " checked" : "") + " /> Mark this micro-lesson complete</label>" + nav;

  root.querySelectorAll(".ml-option").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var picked = parseInt(btn.dataset.opt, 10);
      var fb = root.querySelector(".ml-quiz-feedback");
      root.querySelectorAll(".ml-option").forEach(function (b, i) {
        b.classList.toggle("is-correct", i === lesson.quiz.answer);
        b.classList.toggle("is-wrong", i === picked && picked !== lesson.quiz.answer);
      });
      fb.textContent = (picked === lesson.quiz.answer ? "✓ Correct. " : "✗ Not quite. ") +
        lesson.quiz.explain;
    });
  });
  var box = document.getElementById("ml-done");
  box.addEventListener("change", function () {
    if (box.checked) done[lesson.id] = true; else delete done[lesson.id];
    save();
    var bar = root.querySelector(".ml-progress-bar");
    var txt = root.querySelector(".ml-progress-text");
    var pct = Math.round((doneCount() / lessons.length) * 100);
    if (bar) bar.style.width = pct + "%";
    if (txt) txt.textContent = doneCount() + " of " + lessons.length +
      " micro-lessons complete (" + pct + "%)";
  });
})();
