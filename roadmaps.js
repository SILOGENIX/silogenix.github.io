/* Veltrix V2 — Learning Progress, Bookmarks & Daily RTL Challenge */
(function () {
  const sumEl = document.getElementById("rm-prog-summary");
  const bmEl = document.getElementById("rm-bookmarks-list");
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

  if (dailyBtn && dailySol) {
    dailyBtn.addEventListener("click", () => {
      const hidden = dailySol.classList.toggle("hidden");
      dailyBtn.textContent = hidden ? "Reveal Reference RTL & Explanation" : "Hide Solution";
    });
  }
})();
