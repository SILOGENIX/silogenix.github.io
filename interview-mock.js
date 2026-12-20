/* Silogenix V2 — Experience Filter + Interactive Mock Interview Simulator */
(function () {
  // 1) Experience Level & Difficulty Filter (cooperates with existing tier/search filter cleanly)
  const expBtns = document.querySelectorAll("[data-exp-filter]");
  let activeExp = "all";

  function applyExpOverlay() {
    document.querySelectorAll("article.card[data-tier]").forEach((card) => {
      if (activeExp === "all") {
        card.removeAttribute("data-exp-hidden");
        card.style.opacity = "";
        return;
      }
      const badge = card.querySelector(".tier-badge");
      const matches = badge && badge.classList.contains(activeExp);
      card.style.display = matches ? "" : "none";
    });
  }

  expBtns.forEach((b) => {
    b.addEventListener("click", () => {
      expBtns.forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      activeExp = b.dataset.expFilter;
      applyExpOverlay();
    });
  });

  // 2) Mock Interview Simulator
  const expSel = document.getElementById("mock-exp");
  const topicSel = document.getElementById("mock-topic");
  const startBtn = document.getElementById("mock-start");
  const badgeEl = document.getElementById("mock-q-badge");
  const timerEl = document.getElementById("mock-timer");
  const qTextEl = document.getElementById("mock-q-text");
  const codeEl = document.getElementById("mock-code-snippet");
  const optsEl = document.getElementById("mock-options");
  const expEl = document.getElementById("mock-explain");
  const nextBtn = document.getElementById("mock-next");
  const sumEl = document.getElementById("mock-summary-text");
  const bdEl = document.getElementById("mock-breakdown");

  if (!startBtn || !qTextEl) return;

  const BANK = [
    { level: "0_3", domain: "RTL", fmt: "RTL Check", q: "Which blocking/non-blocking rule avoids race conditions in `always @(posedge clk)`?", code: "always @(posedge clk) begin a = b; c = a; end", opts: [["Use non-blocking '<=' inside sequential clocked blocks", true], ["Replace clk with * inside always", false], ["Convert reg to wire", false]], why: "Blocking '=' evaluates in lexical order and merges chained flip-flops into 1 stage.", trap: "Common mistake: claiming '=' works identically across multiple always blocks.", follow: "Follow-up: Why use '=' in combinational always @(*) blocks?" },
    { level: "0_3", domain: "RTL", fmt: "Boolean Logic", q: "How many 2:1 MUXes are required to implement a 4:1 MUX cleanly?", code: "", opts: [["Three 2:1 MUXes (two first-stage + one second-stage)", true], ["Two 2:1 MUXes", false], ["Four 2:1 MUXes", false]], why: "Binary MUX tree splits 4->2->1 using 3 2:1 MUX stages controlled by sel[0] and sel[1].", trap: "Common mistake: forgetting the final combiner 2:1 MUX.", follow: "Follow-up: How do you implement an AND gate with a single 2:1 MUX?" },
    { level: "3_5", domain: "CDC", fmt: "Waveform / Sync", q: "A 1-cycle 200 MHz pulse enters a 50 MHz domain. Plain 2-FF drops events. Why?", code: "// pulse_w = 5ns, T_dst = 20ns", opts: [["Pulse width is narrower than dst period; convert to Toggle + 2-FF + XOR", true], ["Need a 3rd FF stage on dst_clk", false], ["Must drive pulse through combinational inverter", false]], why: "Fast-to-slow pulses smaller than T_dst frequently fall completely between destination rising edges.", trap: "Common mistake: thinking adding more flops catches narrower pulses (more flops only improves MTBF, not pulse capture!).", follow: "Follow-up: How do you send back-to-back pulses without waiting for ack?" },
    { level: "3_5", domain: "RTL", fmt: "Find the Bug", q: "In this clock divide-by-4 circuit, why does cascading FF0.Q -> FF1.CLK hurt STA?", code: "always @(posedge q0) q1 <= ~q1;", opts: [["Accumulated Tc2q clock skew & glitching across clock trees", true], ["Flip-flops cannot toggle at divided frequencies", false], ["Duty cycle becomes 100%", false]], why: "Ripple clocking builds generated clocks with uneven Tc2q latency and complicates CTS & DFT coverage.", trap: "Common mistake: assuming ripple counters save dynamic power cleanly in SoCs.", follow: "Follow-up: Write a glitch-free 50%-duty divide-by-3 circuit." },
    { level: "3_5", domain: "Debug", fmt: "Waveform Debug", q: "Why does `wr_ptr == rd_ptr` happen when `wr_addr == rd_addr` inside an 8-deep FIFO, and how do we tell Full from Empty?", code: "if (wr_addr == rd_addr) flag = ???;", opts: [["Compare full pointer width [3:0]: same lower bits + inverted MSB indicates Full", true], ["Use separate 8-bit one-hot pointers", false], ["Wait 1 cycle after every read before checking", false]], why: "Expanding pointers by 1 wrap MSB bit cleanly separates Full (`{~wr[3], wr[2:0]} == rd`) from Empty (`wr == rd`).", trap: "Common mistake: reserving 1 unused entry when full-capacity N-depth is required.", follow: "Follow-up: Why must Async FIFO pointers convert to Gray before crossing clocks?" },
    { level: "5_8", domain: "STA", fmt: "Timing Math", q: "Zero-combo shift register (Tc2q=0.15ns, Th=0.20ns) sees +0.30ns positive CTS skew. Verdict?", code: "Slack_hold = Tc2q + Tcomb - (Th + Tskew)", opts: [["-0.35 ns HOLD violation (independent of f_clk! Insert delay buffer)", true], ["Meets hold when f_clk <= 100 MHz", false], ["+0.35 ns setup margin gained", false]], why: "Hold Slack = 0.15 + 0 - (0.20 + 0.30) = -0.35 ns. Slowing clock cannot fix hold!", trap: "Common mistake: suggesting reducing clock frequency to resolve hold.", follow: "Follow-up: How can setup violations be resolved post-silicon without lowering frequency?" },
    { level: "5_8", domain: "Protocols", fmt: "AXI4 Spec", q: "Can AXI4 WDATA beats arrive BEFORE AWADDR on write transactions? What tracks burst end?", code: "WVALID=1 beats arrive at cycle 1, AWVALID=1 arrives cycle 3", opts: [["Yes! AW and W channels are independent; WLAST flags final beat", true], ["No, AWVALID must finish 1 cycle before WVALID", false], ["Slave infers WLAST solely from AWLEN", false]], why: "AXI decouples AW and W channels cleanly; WLAST enables processing write bursts independently before AW arrives.", trap: "Common mistake: confusing AHB lockstep address->data phasing with AXI channel independence.", follow: "Follow-up: Write an SVA check for AxVALID hold until AxREADY." },
    { level: "8_plus", domain: "Protocols", fmt: "AMBA Spec Architecture", q: "What signals exist in Full AMBA AHB multi-master buses that are explicitly removed from AHB-Lite?", code: "Single-Master vs Multi-Master AHB Subsystem", opts: [["Arbiter (HBUSREQ/HGRANT), 2-bit HRESP SPLIT/RETRY, HSPLITx, and Dummy Master 0", true], ["HCLK, HRESETn, and HADDR", false], ["HREADY wait-state control and 1KB burst limit", false]], why: "AHB-Lite removes central multi-master arbitration and SPLIT/RETRY slave handshakes, leaving 1-bit ERROR/OKAY HRESP and HREADY stalls.", trap: "Common mistake: assuming AHB-Lite supports slave SPLIT transactions via 2-cycle HRESP.", follow: "Follow-up: Why must HRESP=ERROR still span 2 cycles on AHB?" },
    { level: "8_plus", domain: "STA", fmt: "Signoff / FinFET", q: "Below 28nm FinFET, why does SS + Cold (-40C) often replace Hot as worst Setup corner?", code: "Temperature Inversion effect", opts: [["Lower Temp raises Vth strongly, outweighing mobility improvement -> cells slow down", true], ["Wire RC capacitance doubles at -40C", false], ["Leakage power becomes dominant driver of Setup delay", false]], why: "At low Vdd/FinFET, temperature-induced Vth reduction at high temp increases gate overdrive faster than lattice scattering drops mobility.", trap: "Common mistake: blindly running only 125C Slow Setup signoff on sub-28nm ASICs.", follow: "Follow-up: Explain OCV -> AOCV -> POCV & CRPR removal." },
    { level: "8_plus", domain: "Debug", fmt: "Silicon Debug", q: "RTL simulation passes cleanly, yet synthesized gate-level netlist locks up after reset. Top suspect?", code: "Reg initialized via `reg [1:0] state = 2'b01;` without reset clause", opts: [["Simulation-only variable initializer ignored by ASIC synthesis -> X/0 state after reset", true], ["Synthesis automatically adds an async preset flop", false], ["2-FF synchronizer flipped Q and D", false]], why: "ASIC synthesis ignores `reg x = init;` declarations; initialize all sequential state explicitly inside `if (!rst_n)`.", trap: "Common mistake: testing ASIC RTL only in FPGA tools that honor bitstream `initial` defaults.", follow: "Follow-up: Give another Sim-vs-Synth mismatch caused by casex/full_case pragmas." }
  ];

  let deck = [];
  let qIdx = 0;
  let score = 0;
  let answered = 0;
  let secs = 0;
  let timerId = null;
  const domainStats = {};

  function startSession() {
    const exp = expSel.value;
    const topic = topicSel.value;
    let pool = BANK.filter((q) => (topic === "all" || q.domain === topic));
    const exact = pool.filter((q) => q.level === exp);
    deck = exact.length >= 3 ? exact : pool;
    qIdx = 0;
    score = 0;
    answered = 0;
    secs = 0;
    Object.keys(domainStats).forEach((k) => delete domainStats[k]);
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      secs++;
      const m = String(Math.floor(secs / 60)).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      timerEl.textContent = `Time: ${m}:${s}`;
    }, 1000);
    renderQuestion();
    renderBreakdown();
  }

  function renderQuestion() {
    const item = deck[qIdx];
    if (!item) return;
    badgeEl.textContent = `Question ${qIdx + 1} / ${deck.length} • ${item.domain} (${item.fmt})`;
    qTextEl.textContent = item.q;
    if (item.code) {
      codeEl.textContent = item.code;
      codeEl.classList.remove("hidden");
    } else {
      codeEl.classList.add("hidden");
    }
    expEl.classList.add("hidden");
    nextBtn.classList.add("hidden");
    optsEl.innerHTML = item.opts.map(([lbl, ok], idx) =>
      `<button type="button" class="quiz-opt" data-mk-ok="${ok}">${String.fromCharCode(65 + idx)}. ${lbl}</button>`
    ).join("");

    optsEl.querySelectorAll("[data-mk-ok]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!nextBtn.classList.contains("hidden")) return;
        const ok = btn.dataset.mkOk === "true";
        answered++;
        if (!domainStats[item.domain]) domainStats[item.domain] = { pass: 0, total: 0 };
        domainStats[item.domain].total++;
        if (ok) { score++; domainStats[item.domain].pass++; }

        optsEl.querySelectorAll(".quiz-opt").forEach((o) => {
          if (o.dataset.mkOk === "true") o.classList.add("correct");
        });
        if (!ok) btn.classList.add("wrong");

        expEl.innerHTML = `<strong>${ok ? "Correct!" : "Review Needed:"}</strong> ${item.why}<br/><small style="color:var(--amber);">${item.trap}</small><br/><small style="color:var(--accent);">${item.follow}</small>`;
        expEl.classList.remove("hidden");
        nextBtn.classList.remove("hidden");
        nextBtn.textContent = qIdx + 1 < deck.length ? "Next Question →" : "Finish Mock Round";
        renderBreakdown();
      });
    });
  }

  function renderBreakdown() {
    const pct = answered ? Math.round((score / answered) * 100) : 0;
    const rows = Object.keys(domainStats).map((d) => {
      const st = domainStats[d];
      const tag = st.pass < st.total ? "REVIEW FOCUS" : "STRONG";
      return `${d}: ${st.pass}/${st.total} (${tag})`;
    });
    bdEl.textContent = `Score: ${score} / ${answered} (${pct}%)\n` + (rows.length ? rows.join("\n") : "Awaiting answers...");
  }

  nextBtn.addEventListener("click", () => {
    if (qIdx + 1 < deck.length) {
      qIdx++;
      renderQuestion();
    } else {
      clearInterval(timerId);
      nextBtn.classList.add("hidden");
      sumEl.innerHTML = `<strong>Mock Round Complete!</strong> Final Score: <code>${score}/${deck.length}</code>. Focus review on any <em>REVIEW FOCUS</em> domains below or launch the <a href="debug-arena.html" style="color:var(--accent);">Silicon Debug Arena &rarr;</a>`;
    }
  });

  startBtn.addEventListener("click", startSession);
  startSession();
})();
