/* Silogenix Interactive Animated Hardware Diagrams (shared lightweight module) */
(function initSgxAnimatedDiagrams() {
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function makeController(card, onStep, intervalMs) {
    const playBtn = card.querySelector("[data-sgx-toggle]");
    let playing = !reducedMotion;
    let timer = null;

    function syncBtn() {
      if (!playBtn) return;
      playBtn.textContent = playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(!playing));
    }

    function start() {
      if (timer) return;
      timer = window.setInterval(() => {
        if (playing) onStep();
      }, intervalMs);
    }

    if (playBtn) {
      syncBtn();
      playBtn.addEventListener("click", () => {
        playing = !playing;
        syncBtn();
      });
    }
    start();
    return { isPlaying: () => playing };
  }

  // 1. CDC 2-FF Synchronizer & Metastability Flow
  const cdcCard = document.getElementById("sgx-anim-cdc");
  if (cdcCard) {
    const pulse = cdcCard.querySelector("#sgx-cdc-pulse");
    const status = cdcCard.querySelector("#sgx-cdc-status");
    const ff1 = cdcCard.querySelector("#sgx-cdc-ff1");
    const ff2 = cdcCard.querySelector("#sgx-cdc-ff2");
    const metaLabel = cdcCard.querySelector("#sgx-cdc-meta-lbl");
    const stages = [
      { x: 112, fill: "var(--accent)", txt: "CLK_A launch: data toggles in source domain", ff1: false, ff2: false, meta: false },
      { x: 242, fill: "var(--accent)", txt: "Crossing clock boundary asynchronously...", ff1: false, ff2: false, meta: false },
      { x: 342, fill: "var(--amber)", txt: "FF1 sampling near edge: brief metastable state!", ff1: true, ff2: false, meta: true },
      { x: 465, fill: "var(--green)", txt: "FF2 captures settled value safely on next CLK_B edge", ff1: false, ff2: true, meta: false },
      { x: 605, fill: "var(--green)", txt: "Clean synchronized output in CLK_B domain", ff1: false, ff2: false, meta: false }
    ];
    let idx = 0;
    const render = () => {
      const s = stages[idx];
      if (pulse) {
        pulse.setAttribute("cx", String(s.x));
        pulse.setAttribute("fill", s.fill);
      }
      if (ff1) ff1.setAttribute("stroke", s.ff1 ? "var(--amber)" : "var(--border)");
      if (ff2) ff2.setAttribute("stroke", s.ff2 ? "var(--green)" : "var(--border)");
      if (metaLabel) metaLabel.setAttribute("opacity", s.meta ? "1" : "0");
      if (status) {
        status.textContent = s.txt;
        status.style.color = s.meta ? "var(--amber)" : s.fill === "var(--green)" ? "var(--green)" : "var(--accent)";
      }
    };
    render();
    makeController(cdcCard, () => { idx = (idx + 1) % stages.length; render(); }, 1100);
  }

  // 2. Timing Analysis (STA) Launch-to-Capture Race
  const staCard = document.getElementById("sgx-anim-sta");
  if (staCard) {
    const wave = staCard.querySelector("#sgx-sta-data");
    const status = staCard.querySelector("#sgx-sta-status");
    const slackTag = staCard.querySelector("#sgx-sta-slack");
    const modeBtn = staCard.querySelector("#sgx-sta-mode");
    let violate = false;
    let step = 0;
    const total = 24;

    const render = () => {
      const progress = step / total;
      const targetX = violate ? 572 : 418; // capture edge at x = 485
      const curX = 115 + (targetX - 115) * progress;
      if (wave) {
        wave.setAttribute("width", String(Math.max(4, curX - 115)));
        wave.setAttribute("fill", violate && curX > 485 ? "var(--red)" : violate ? "var(--amber)" : "var(--green)");
      }
      if (slackTag) {
        if (violate) {
          slackTag.textContent = curX > 485 ? "SETUP VIOLATION (-0.42 ns)" : "ARRIVING LATE...";
          slackTag.setAttribute("fill", curX > 485 ? "var(--red)" : "var(--amber)");
        } else {
          slackTag.textContent = curX >= targetX ? "SLACK +0.38 ns (PASS)" : "IN COMBINATIONAL PATH...";
          slackTag.setAttribute("fill", "var(--green)");
        }
      }
      if (status) {
        status.textContent = violate
          ? (curX > 485 ? "Missed capture edge — data changed after clock!" : "Long combo delay racing the capture clock...")
          : (curX >= targetX ? "Data arrived before setup window — timing closed." : "Data propagating cleanly from Launch FF to Capture FF...");
        status.style.color = violate && curX > 485 ? "var(--red)" : violate ? "var(--amber)" : "var(--green)";
      }
    };

    if (modeBtn) {
      modeBtn.addEventListener("click", () => {
        violate = !violate;
        step = 0;
        modeBtn.textContent = violate ? "Show Passing Path" : "Simulate Setup Violation";
        render();
      });
    }
    render();
    makeController(staCard, () => { step = (step + 1) % (total + 6); render(); }, 130);
  }

  // 3. AMBA AXI4 Handshake & Backpressure
  const axiCard = document.getElementById("sgx-anim-axi");
  if (axiCard) {
    const pktAw = axiCard.querySelector("#sgx-axi-pkt-aw");
    const pktW = axiCard.querySelector("#sgx-axi-pkt-w");
    const pktB = axiCard.querySelector("#sgx-axi-pkt-b");
    const readyBadge = axiCard.querySelector("#sgx-axi-ready-badge");
    const status = axiCard.querySelector("#sgx-axi-status");
    const stallBtn = axiCard.querySelector("#sgx-axi-stall");
    let stalled = false;
    let phase = 0;

    const render = () => {
      const awX = [148, 290, 460, 460, 148];
      const wX = [148, 148, 290, 460, 148];
      const bX = [500, 500, 500, 340, 175];
      if (pktAw) pktAw.setAttribute("transform", "translate(" + (stalled ? 245 : awX[phase]) + ", 0)");
      if (pktW) pktW.setAttribute("transform", "translate(" + (stalled ? 200 : wX[phase]) + ", 0)");
      if (pktB) pktB.setAttribute("transform", "translate(" + (stalled ? 500 : bX[phase]) + ", 0)");
      if (readyBadge) {
        readyBadge.textContent = stalled ? "READY = 0 (STALL)" : "READY = 1 (FLOW)";
        readyBadge.setAttribute("fill", stalled ? "var(--amber)" : "var(--green)");
      }
      if (status) {
        if (stalled) {
          status.textContent = "Backpressure active: VALID=1, READY=0 — packets hold in place";
          status.style.color = "var(--amber)";
        } else {
          const msgs = [
            "AWVALID && AWREADY: Write address accepted",
            "AW channel forwarding address to slave",
            "WVALID && WREADY: Write data beat transferring",
            "BVALID && BREADY: Slave sends OKAY response",
            "Transaction complete — ready for next burst"
          ];
          status.textContent = msgs[phase];
          status.style.color = "var(--green)";
        }
      }
    };

    if (stallBtn) {
      stallBtn.addEventListener("click", () => {
        stalled = !stalled;
        stallBtn.textContent = stalled ? "Release Backpressure" : "Assert Backpressure";
        render();
      });
    }
    render();
    makeController(axiCard, () => {
      if (!stalled) phase = (phase + 1) % 5;
      render();
    }, 1150);
  }

  // 4. 5-Stage CPU Pipeline & EX-EX Forwarding
  const cpuCard = document.getElementById("sgx-anim-cpu");
  if (cpuCard) {
    const stages = ["IF", "ID", "EX", "MEM", "WB"];
    const nodes = stages.map((s) => cpuCard.querySelector("#sgx-cpu-" + s));
    const fwdPath = cpuCard.querySelector("#sgx-cpu-fwd");
    const status = cpuCard.querySelector("#sgx-cpu-status");
    let idx = 0;

    const msgs = [
      "IF: Fetch ADD R3, R1, R2 from instruction memory",
      "ID: Decode registers & detect RAW hazard with next instruction",
      "EX: ALU computes R3 — EX→EX forwarding bypasses result early!",
      "MEM: Data memory stage (bypassed for pure ALU ops)",
      "WB: Write final R3 result back into register file"
    ];

    const render = () => {
      nodes.forEach((n, i) => {
        if (!n) return;
        n.setAttribute("stroke", i === idx ? (idx === 2 ? "var(--amber)" : "var(--accent)") : "var(--border)");
        n.setAttribute("stroke-width", i === idx ? "2.4" : "1.2");
      });
      if (fwdPath) {
        fwdPath.setAttribute("opacity", idx === 2 ? "1" : "0.22");
      }
      if (status) {
        status.textContent = msgs[idx];
        status.style.color = idx === 2 ? "var(--amber)" : "var(--accent)";
      }
    };
    render();
    makeController(cpuCard, () => { idx = (idx + 1) % stages.length; render(); }, 1150);
  }
})();
