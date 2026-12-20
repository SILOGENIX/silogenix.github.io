// Portable learning progress for the Roadmaps page.
(function () {
  "use strict";
  const exportButton = document.getElementById("progress-export");
  const importButton = document.getElementById("progress-import");
  const fileInput = document.getElementById("progress-file");
  const status = document.getElementById("progress-transfer-status");
  if (!exportButton || !importButton || !fileInput || !status) return;

  const keys = [
    "silogenix_progress_v2",
    "silogenix_bookmarks_v2",
    "silogenix_rtl_challenges_solved_v3",
    "silogenix_debug_solved"
  ];
  function validList(value) {
    return Array.isArray(value) && value.length <= 10000 &&
      value.every((item) => typeof item === "string" && item.length > 0 && item.length <= 200);
  }
  function readList(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return validList(value) ? value : [];
    } catch (_) {
      return [];
    }
  }
  exportButton.addEventListener("click", () => {
    try {
      const progress = Object.fromEntries(keys.map((key) => [key, readList(key)]));
      const blob = new Blob([JSON.stringify({ format: "silogenix-progress", version: 1, progress }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "silogenix-progress.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = "Progress export prepared.";
    } catch (_) {
      status.textContent = "Unable to export progress from this browser.";
    }
  });
  importButton.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    try {
      if (file.size > 2000000) throw new Error("File is too large.");
      const data = JSON.parse(await file.text());
      if (!data || data.format !== "silogenix-progress" || data.version !== 1 ||
          !data.progress || !keys.every((key) => validList(data.progress[key]))) {
        throw new Error("Choose a valid Silogenix progress export.");
      }
      const merged = keys.map((key) => [key, [...new Set([...readList(key), ...data.progress[key]])]]);
      if (!merged.every((entry) => validList(entry[1]))) throw new Error("Combined progress is too large.");
      merged.forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)));
      window.dispatchEvent(new Event("silogenix-progress-imported"));
      status.textContent = "Progress imported and merged with your existing progress.";
    } catch (error) {
      status.textContent = error instanceof SyntaxError
        ? "Choose a valid Silogenix progress export."
        : error.message || "Unable to import progress.";
    } finally {
      fileInput.value = "";
    }
  });
})();
