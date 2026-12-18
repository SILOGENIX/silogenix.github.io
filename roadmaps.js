/* Veltrix V2 — Learning Progress, Bookmarks & 5 Daily RTL Challenges */
(function () {
  const sumEl = document.getElementById("rm-prog-summary");
  const bmEl = document.getElementById("rm-bookmarks-list");
  const dailySel = document.getElementById("daily-select");
  const dailyTitle = document.getElementById("daily-title");
  const dailyPrompt = document.getElementById("daily-prompt");
  const dailyBtn = document.getElementById("daily-toggle-sol");
  const dailySol = document.getElementById("daily-sol");

  if (sumEl && bmEl && window.VeltrixProgress) {
    const done = window.VeltrixProgress.getCompleted();
    const bm = window.VeltrixProgress.getBookmarks();
    let dbgCount = 0;
    try {
      dbgCount = JSON.parse(localStorage.getItem("veltrix_debug_solved") || "[]").length;
    } catch (_) {}

    sumEl.innerHTML = `Completed Modules: <strong>${done.length}</strong> | Bookmarked Topics: <strong>${bm.length}</strong> | Silicon Debug Arena Solved: <strong>${dbgCount} / 10</strong>`;
    bmEl.textContent =
      `Completed Pages: ${done.length ? done.join(", ") : "None yet (click 'Mark Topic Complete' on any page)"}\n` +
      `Bookmarks:       ${bm.length ? bm.join(", ") : "None yet (click 'Bookmark Page' on any topic)"}`;
  }

  const CHALLENGES = [
    {
      title: "Glitch-Free 2:1 Clock Multiplexer (Async Clocks)",
      prompt: "Switch seamlessly between asynchronous clk_a and clk_b based on sel without emitting runt clock glitches.",
      sol: `// Negedge-synchronized feedback enable prevents narrow clock glitches!\nalways @(negedge clk_a or negedge rst_n) {en_a2, en_a1} <= !rst_n ? 2'b00 : {en_a1, (~sel & ~en_b2)};\nalways @(negedge clk_b or negedge rst_n) {en_b2, en_b1} <= !rst_n ? 2'b00 : {en_b1, ( sel & ~en_a2)};\nassign clk_out = (clk_a & en_a2) | (clk_b & en_b2);`
    },
    {
      title: "Dual-Edge Pulse Detector (Rising + Falling)",
      prompt: "Generate a single-cycle out_pulse whenever synchronized input signal sig changes state cleanly.",
      sol: `always @(posedge clk or negedge rst_n) sig_d <= !rst_n ? 1'b0 : sig;\nassign rise_pulse =  sig & ~sig_d;\nassign fall_pulse = ~sig &  sig_d;\nassign both_pulse =  sig ^  sig_d;`
    },
    {
      title: "Find-First-Set / Least-Significant-One Isolator",
      prompt: "Given N-bit request bus req[7:0], isolate ONLY the lowest set bit into gnt[7:0] purely combinationally using two's complement math.",
      sol: `// Two's complement bit trick isolates rightmost '1' bit in O(1) gates!\nassign gnt = req & (~req + 1'b1);\n// Test: req = 8'b0110_1000 -> (~req+1)=8'b1001_1000 -> gnt = 8'b0000_1000 (bit 3)!`
    },
    {
      title: "Parameterized Gray-to-Binary XOR Cascade",
      prompt: "Convert an N-bit synchronized Gray FIFO pointer gray[3:0] back into binary[3:0] combinationally for occupancy subtraction.",
      sol: `// Each binary bit i is XOR reduction of gray bits MSB..i:\nassign bin[3] = gray[3];\nassign bin[2] = bin[3] ^ gray[2];\nassign bin[1] = bin[2] ^ gray[1];\nassign bin[0] = bin[1] ^ gray[0];`
    },
    {
      title: "50%-Duty Divide-by-3 Clock Circuit",
      prompt: "Produce an exact 50% duty-cycle clk_div3 from posedge & negedge flops using mod-3 counting.",
      sol: `always @(posedge clk or negedge rst_n) cnt <= !rst_n ? 2'd0 : (cnt == 2'd2 ? 2'd0 : cnt + 2'd1);\nalways @(negedge clk or negedge rst_n) neg_q <= !rst_n ? 1'b0 : (cnt == 2'd0);\nassign clk_div3 = (cnt == 2'd0) | neg_q;`
    }
  ];

  function loadChallenge(idx) {
    const c = CHALLENGES[idx] || CHALLENGES[0];
    if (dailyTitle) dailyTitle.textContent = c.title;
    if (dailyPrompt) dailyPrompt.textContent = c.prompt;
    if (dailySol) {
      dailySol.textContent = c.sol;
      dailySol.classList.add("hidden");
    }
    if (dailyBtn) dailyBtn.textContent = "Reveal Reference RTL & Explanation";
  }

  if (dailySel) {
    dailySel.addEventListener("change", () => loadChallenge(parseInt(dailySel.value, 10) || 0));
    loadChallenge(0);
  }

  if (dailyBtn && dailySol) {
    dailyBtn.addEventListener("click", () => {
      const hidden = dailySol.classList.toggle("hidden");
      dailyBtn.textContent = hidden ? "Reveal Reference RTL & Explanation" : "Hide Solution";
    });
  }
})();
