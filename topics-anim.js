// Animated block diagram per topic: blocks light in signal-flow order,
// synced waveform cursor, step captions. Theme-aware via CSS variables.
(function () {
  var TOPICS = {
    "verilog-play": ["RTL Code", "Elaboration", "Simulation", "Waveform", "Debug"],
    "logic-play": ["Inputs", "Logic Gates", "Combinational Path", "Output", "Truth Table"],
    "lint": ["RTL Source", "Rule Checks", "Warnings", "Fixes", "Clean RTL"],
    "cdc": ["Source Clock", "Synchronizer", "Handshake / FIFO", "Destination Clock", "Safe Data"],
    "synthesis": ["RTL", "Elaboration", "Optimization", "Technology Mapping", "Gate Netlist"],
    "timing": ["Launch Flop", "Combinational Logic", "Wire Delay", "Capture Flop", "Slack Check"],
    "power": ["Clock Gating", "Power Domains", "Isolation", "Retention", "Wake-Up"],
    "protocols": ["Master Request", "Address Phase", "Data Phase", "Response", "Complete"],
    "asic-flow": ["RTL", "Synthesis", "Floorplan", "Place & Route", "Signoff"],
    "vcd-viewer": ["VCD File", "Parse Signals", "Time Cursor", "Waveform", "Measure"],
    "report-analyzer": ["Report File", "Parse Paths", "Worst Slack", "Root Cause", "Fix"],
    "basic-ips": ["Ports", "Control Logic", "Datapath", "Outputs", "Testbench"],
    "block-diagram": ["Inputs", "Control Path", "Datapath", "Outputs", "Verify"],
    "verification": ["Testbench", "Driver", "DUT", "Monitor", "Scoreboard"],
    "challenges": ["Read Spec", "Write RTL", "Run Tests", "See Failure", "Fix & Pass"],
    "debug-arena": ["Buggy RTL", "Observe Waveform", "Find Root Cause", "Patch", "Re-verify"],
    "projects": ["Specification", "Architecture", "RTL + TB", "Synthesis", "Demo"],
    "roadmaps": ["Fundamentals", "RTL Design", "Verification", "Physical Design", "Interviews"],
    "labs": ["Setup", "Run Experiment", "Observe", "Analyze", "Conclude"],
    "topics": ["Concept", "Example", "Diagram", "Practice", "Mastery"],
    "interview": ["Question", "Think Aloud", "Draw Diagram", "Answer", "Follow-Up"],
    "judge": ["Expression", "Test Vectors", "Compare", "First Failure", "Accepted"],
    "lessons": ["Lesson", "Concept", "Worked Example", "Check Yourself", "Next Lesson"],
    "flashcards": ["Question Card", "Recall", "Flip", "Rate Known", "Repeat"]
  };
  var page = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
  var blocks = TOPICS[page];
  if (!blocks || document.getElementById("topic-anim")) return;
  var main = document.querySelector("main");
  if (!main) return;

  var sec = document.createElement("section");
  sec.id = "topic-anim";
  sec.className = "section topic-anim";
  sec.setAttribute("aria-label", "Animated block diagram");
  var boxes = blocks.map(function (b, i) {
    return '<div class="ta-block" data-i="' + i + '"><span class="ta-num">' + (i + 1) + '</span>' + b + "</div>" +
      (i < blocks.length - 1 ? '<div class="ta-arrow" data-i="' + i + '">→</div>' : "");
  }).join("");
  sec.innerHTML =
    '<div class="container"><div class="section-head"><h2>See it move: animated flow</h2>' +
    "<p>Press play or step through — each block lights up in signal-flow order, synced with the waveform cursor.</p></div>" +
    '<div class="ta-panel"><div class="ta-row">' + boxes + "</div>" +
    '<svg class="ta-wave" viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">' +
    '<polyline class="ta-trace" points="0,50 60,50 60,20 120,20 120,50 180,50 180,20 240,20 240,50 300,50 300,20 360,20 360,50 420,50 420,20 480,20 480,50 540,50 540,20 600,20" fill="none" stroke-width="2.5"/>' +
    '<line class="ta-cursor" x1="0" y1="5" x2="0" y2="65" stroke-width="2"/></svg>' +
    '<p class="ta-caption" aria-live="polite"></p>' +
    '<div class="ta-controls"><button type="button" class="btn btn-primary ta-play">▶ Play</button>' +
    '<button type="button" class="btn btn-ghost ta-step">Step →</button>' +
    '<button type="button" class="btn btn-ghost ta-reset">Reset</button></div></div></div>';

  var hero = main.querySelector(".page-hero, .hero, .cine-hero");
  if (hero && hero.nextSibling) main.insertBefore(sec, hero.nextSibling);
  else main.appendChild(sec);

  var idx = -1, timer = null;
  var caption = sec.querySelector(".ta-caption");
  var cursor = sec.querySelector(".ta-cursor");
  var playBtn = sec.querySelector(".ta-play");
  function render() {
    sec.querySelectorAll(".ta-block").forEach(function (el, i) {
      el.classList.toggle("active", i === idx);
      el.classList.toggle("done", i < idx);
    });
    sec.querySelectorAll(".ta-arrow").forEach(function (el, i) {
      el.classList.toggle("active", i < idx);
    });
    var x = idx < 0 ? 0 : (idx + 0.5) * (600 / blocks.length);
    cursor.setAttribute("x1", x); cursor.setAttribute("x2", x);
    caption.textContent = idx < 0
      ? "Ready — press Play to watch the flow."
      : "Step " + (idx + 1) + " of " + blocks.length + ": " + blocks[idx] +
        (idx === blocks.length - 1 ? " — flow complete. Try it in the workspace below." : " → next: " + blocks[idx + 1] + ".");
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; playBtn.textContent = "▶ Play"; } }
  function step() { idx = idx >= blocks.length - 1 ? 0 : idx + 1; render(); }
  playBtn.addEventListener("click", function () {
    if (timer) { stop(); return; }
    if (idx >= blocks.length - 1) idx = -1;
    playBtn.textContent = "⏸ Pause";
    step();
    timer = setInterval(function () {
      if (idx >= blocks.length - 1) { stop(); return; }
      step();
    }, 1100);
  });
  sec.querySelector(".ta-step").addEventListener("click", function () { stop(); step(); });
  sec.querySelector(".ta-reset").addEventListener("click", function () { stop(); idx = -1; render(); });
  render();
})();
