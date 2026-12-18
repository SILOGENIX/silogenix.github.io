/* Veltrix V2.1 — Learning Progress, Bookmarks & Simulation-Graded Timed RTL Challenges */
(function () {
  const sumEl = document.getElementById("rm-prog-summary");
  const bmEl = document.getElementById("rm-bookmarks-list");
  const dailySel = document.getElementById("daily-select");
  const dailyTitle = document.getElementById("daily-title");
  const dailyPrompt = document.getElementById("daily-prompt");
  const dailyEditor = document.getElementById("daily-code-editor");
  const dailyRunBtn = document.getElementById("daily-run-btn");
  const dailyStatus = document.getElementById("daily-sim-status");
  const dailyTimerEl = document.getElementById("daily-timer");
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
      prompt: "Complete `clk_mux2` so negative-edge feedback enables prevent glitches when switching `sel` from 0 to 1 cleanly.",
      starter: `module clk_mux2 (input wire clk_a, input wire clk_b, input wire rst_n, input wire sel, output wire clk_out);
  reg en_a1, en_a2, en_b1, en_b2;
  // TODO: Synchronize enables on negedge of each respective clock:
  assign clk_out = (clk_a & en_a2) | (clk_b & en_b2);
endmodule`,
      tb: `module tb_clk_mux2;
  reg clk_a, clk_b, rst_n, sel, ok1, ok2; wire clk_out;
  clk_mux2 dut (.clk_a(clk_a), .clk_b(clk_b), .rst_n(rst_n), .sel(sel), .clk_out(clk_out));
  always #5 clk_a = ~clk_a;
  always #7 clk_b = ~clk_b;
  initial begin
    clk_a = 0; clk_b = 0; rst_n = 0; sel = 0; ok1 = 0; ok2 = 0;
    #15; rst_n = 1; #21; // t=36: sel=0 locked onto clk_a=1
    ok1 = (clk_out == 1'b1);
    #21; sel = 1; #49;   // t=106: switched to clk_b=1
    ok2 = (clk_out == 1'b1);
    #7;                  // t=113: clk_b=0
    if (ok1 && ok2 && clk_out == 1'b0) $display("PASS: Clock mux cleanly switched clk_a -> clk_b!");
    else                               $display("FAIL: clk_out failed to track active clock (complete both negedge blocks!)");
    $finish;
  end
endmodule`,
      sol: `module clk_mux2 (input wire clk_a, input wire clk_b, input wire rst_n, input wire sel, output wire clk_out);
  reg en_a1, en_a2, en_b1, en_b2;
  always @(negedge clk_a or negedge rst_n) begin
    if (!rst_n) begin en_a1 <= 1'b0; en_a2 <= 1'b0; end
    else        begin en_a1 <= (~sel & ~en_b2); en_a2 <= en_a1; end
  end
  always @(negedge clk_b or negedge rst_n) begin
    if (!rst_n) begin en_b1 <= 1'b0; en_b2 <= 1'b0; end
    else        begin en_b1 <= (sel & ~en_a2); en_b2 <= en_b1; end
  end
  assign clk_out = (clk_a & en_a2) | (clk_b & en_b2);
endmodule`
    },
    {
      title: "Dual-Edge Detector (Rise / Fall / Both)",
      prompt: "Register `sig` into `sig_d`, then output 1-cycle pulses `rise_p`, `fall_p`, and `both_p` combinationally.",
      starter: `module edge_det (input wire clk, input wire rst_n, input wire sig, output wire rise_p, output wire fall_p, output wire both_p);
  reg sig_d;
  always @(posedge clk or negedge rst_n) sig_d <= !rst_n ? 1'b0 : sig;
  // TODO: Replace 1'b0 with edge boolean expressions:
  assign rise_p = 1'b0;
  assign fall_p = 1'b0;
  assign both_p = 1'b0;
endmodule`,
      tb: `module tb_edge_det;
  reg clk, rst_n, sig, ok1; wire rise_p, fall_p, both_p;
  edge_det dut (.clk(clk), .rst_n(rst_n), .sig(sig), .rise_p(rise_p), .fall_p(fall_p), .both_p(both_p));
  always #5 clk = ~clk;
  initial begin
    clk = 0; rst_n = 0; sig = 0; ok1 = 0; #12;
    rst_n = 1; sig = 1; #2; // Before posedge clk: sig=1, sig_d=0 -> rise_p=1, both_p=1, fall_p=0
    ok1 = (rise_p == 1'b1 && fall_p == 1'b0 && both_p == 1'b1);
    #8; sig = 0; #2; // After posedge clk (sig_d=1), before next posedge: fall_p=1, both_p=1, rise_p=0
    if (ok1 && fall_p == 1'b1 && rise_p == 1'b0 && both_p == 1'b1) $display("PASS: All 3 edge outputs verified!");
    else if (!ok1) $display("FAIL: Rising edge wrong rise_p=%b both_p=%b", rise_p, both_p);
    else $display("FAIL: Falling edge wrong fall_p=%b", fall_p);
    $finish;
  end
endmodule`,
      sol: `module edge_det (input wire clk, input wire rst_n, input wire sig, output wire rise_p, output wire fall_p, output wire both_p);
  reg sig_d;
  always @(posedge clk or negedge rst_n) sig_d <= !rst_n ? 1'b0 : sig;
  assign rise_p =  sig & ~sig_d;
  assign fall_p = ~sig &  sig_d;
  assign both_p =  sig ^  sig_d;
endmodule`
    },
    {
      title: "Least-Significant-One Isolator (4-bit)",
      prompt: "Isolate ONLY the lowest set bit of `req[3:0]` into `gnt[3:0]` purely combinationally (e.g., `4'b1100 -> 4'b0100`).",
      starter: `module lsb_iso (input wire [3:0] req, output wire [3:0] gnt);
  // TODO: Write combinational two's complement expression:
  assign gnt = 4'b0000;
endmodule`,
      tb: `module tb_lsb_iso;
  reg [3:0] req, g1; reg ok1; wire [3:0] gnt;
  lsb_iso dut (.req(req), .gnt(gnt));
  initial begin
    ok1 = 0; g1 = 4'b0000; req = 4'b1100; #5;
    ok1 = (gnt == 4'b0100); g1 = gnt;
    req = 4'b1010; #5;
    if (ok1 && gnt == 4'b0010) $display("PASS: LSB bit isolator verified on 1100->0100 & 1010->0010!");
    else if (!ok1)             $display("FAIL: On req=4'b1100 expected 4'b0100 got 0x%h", g1);
    else                       $display("FAIL: On req=4'b1010 expected 4'b0010 got 0x%h", gnt);
    $finish;
  end
endmodule`,
      sol: `module lsb_iso (input wire [3:0] req, output wire [3:0] gnt);
  assign gnt = req & (~req + 4'd1);
endmodule`
    },
    {
      title: "Gray-to-Binary Combinational Converter (4-bit)",
      prompt: "Convert 4-bit Gray code `gray[3:0]` back to `bin[3:0]` via MSB-to-LSB XOR cascade.",
      starter: `module gray2bin (input wire [3:0] gray, output wire [3:0] bin);
  // TODO: Fix bit[2:0] XOR cascade equations:
  assign bin[3] = gray[3];
  assign bin[2] = 1'b0;
  assign bin[1] = 1'b0;
  assign bin[0] = 1'b0;
endmodule`,
      tb: `module tb_gray2bin;
  reg [3:0] gray, b1; reg ok1; wire [3:0] bin;
  gray2bin dut (.gray(gray), .bin(bin));
  initial begin
    ok1 = 0; b1 = 4'd0; gray = 4'b1100; #5;
    ok1 = (bin == 4'd8); b1 = bin;
    gray = 4'b0101; #5;
    if (ok1 && bin == 4'd6) $display("PASS: Gray->Binary verified for Gray(8)=1100 & Gray(6)=0101!");
    else if (!ok1)          $display("FAIL: Gray 1100 expected 8 got %d", b1);
    else                    $display("FAIL: Gray 0101 expected 6 got %d", bin);
    $finish;
  end
endmodule`,
      sol: `module gray2bin (input wire [3:0] gray, output wire [3:0] bin);
  assign bin[3] = gray[3];
  assign bin[2] = bin[3] ^ gray[2];
  assign bin[1] = bin[2] ^ gray[1];
  assign bin[0] = bin[1] ^ gray[0];
endmodule`
    },
    {
      title: "50%-Duty Divide-by-3 Counter & Output",
      prompt: "Complete `div3` to count `0->1->2->0` and combine posedge + negedge flop outputs for an exact 50% duty cycle.",
      starter: `module div3 (input wire clk, input wire rst_n, output wire clk_div3);
  reg [1:0] cnt; reg neg_q;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) cnt <= 2'd0;
    else        cnt <= 2'd0; // TODO: Increment 0 -> 1 -> 2 -> 0
  end
  always @(negedge clk or negedge rst_n) begin
    if (!rst_n) neg_q <= 1'b0;
    else        neg_q <= (cnt == 2'd0);
  end
  assign clk_div3 = (cnt == 2'd0) | neg_q;
endmodule`,
      tb: `module tb_div3;
  reg clk, rst_n, ok1, ok2; wire clk_div3;
  div3 dut (.clk(clk), .rst_n(rst_n), .clk_div3(clk_div3));
  always #5 clk = ~clk;
  initial begin
    clk = 0; rst_n = 0; ok1 = 0; ok2 = 0; #12; rst_n = 1;
    #15; ok1 = (clk_div3 == 1'b0); // t=27: low window
    #15; ok2 = (clk_div3 == 1'b1); // t=42: high window
    #15;                           // t=57: low window
    if (ok1 && ok2 && clk_div3 == 1'b0) $display("PASS: Divide-by-3 50%-duty waveform verified!");
    else                                $display("FAIL: clk_div3 waveform incorrect (check mod-3 counter increment!)");
    $finish;
  end
endmodule`,
      sol: `module div3 (input wire clk, input wire rst_n, output wire clk_div3);
  reg [1:0] cnt; reg neg_q;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) cnt <= 2'd0;
    else        cnt <= (cnt == 2'd2) ? 2'd0 : (cnt + 2'd1);
  end
  always @(negedge clk or negedge rst_n) begin
    if (!rst_n) neg_q <= 1'b0;
    else        neg_q <= (cnt == 2'd0);
  end
  assign clk_div3 = (cnt == 2'd0) | neg_q;
endmodule`
    }
  ];

  let secs = 0;
  let timerId = null;

  function resetTimer() {
    secs = 0;
    if (timerId) clearInterval(timerId);
    if (dailyTimerEl) dailyTimerEl.textContent = "Time: 00:00";
    timerId = setInterval(() => {
      secs++;
      const m = String(Math.floor(secs / 60)).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      if (dailyTimerEl) dailyTimerEl.textContent = `Time: ${m}:${s}`;
    }, 1000);
  }

  function runChallengeCheck() {
    const idx = parseInt(dailySel.value, 10) || 0;
    const c = CHALLENGES[idx] || CHALLENGES[0];
    if (!window.VeltrixVerilog || !dailyEditor || !dailyStatus) return;
    try {
      const res = window.VeltrixVerilog.simulate(dailyEditor.value, c.tb, { maxTime: 200 });
      const lines = res.logs.map((l) => l.text);
      const hasFail = lines.some((t) => /\bFAIL\b/i.test(t));
      const hasPass = lines.some((t) => /\bPASS\b/i.test(t));
      if (hasPass && !hasFail) {
        dailyStatus.className = "sim-status ok";
        dailyStatus.textContent = lines.find((t) => /PASS/i.test(t)) || "PASS: Challenge verified via testbench!";
      } else {
        dailyStatus.className = "sim-status err";
        dailyStatus.textContent = lines.find((t) => /FAIL/i.test(t)) || "Check failed — verify your logic matches the problem specification.";
      }
    } catch (err) {
      dailyStatus.className = "sim-status err";
      dailyStatus.textContent = `Verilog Compile Error: ${err.message}`;
    }
  }

  function loadChallenge(idx) {
    const c = CHALLENGES[idx] || CHALLENGES[0];
    if (dailyTitle) dailyTitle.textContent = c.title;
    if (dailyPrompt) dailyPrompt.textContent = c.prompt;
    if (dailyEditor) {
      dailyEditor.value = c.starter;
      dailyEditor.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (dailySol) {
      dailySol.textContent = c.sol;
      dailySol.classList.add("hidden");
    }
    if (dailyStatus) {
      dailyStatus.className = "sim-status warn";
      dailyStatus.textContent = "Complete the Verilog body above and click Run Testbench Check!";
    }
    if (dailyBtn) dailyBtn.textContent = "Reveal Reference";
    resetTimer();
  }

  if (dailySel) {
    dailySel.addEventListener("change", () => loadChallenge(parseInt(dailySel.value, 10) || 0));
    loadChallenge(0);
  }
  if (dailyRunBtn) dailyRunBtn.addEventListener("click", runChallengeCheck);
  if (dailyBtn && dailySol) {
    dailyBtn.addEventListener("click", () => {
      const hidden = dailySol.classList.toggle("hidden");
      dailyBtn.textContent = hidden ? "Reveal Reference" : "Hide Reference";
    });
  }
})();
