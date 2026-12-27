export function StatusBadge({ value }: { value: string }) {
  const v = value.toLowerCase();
  let cls = "bg-slate-800 text-slate-300 border-slate-700";
  if (["beginner", "completed", "passed", "public", "active"].includes(v)) {
    cls = "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  } else if (["intermediate", "in_progress", "paused"].includes(v)) {
    cls = "bg-amber-500/15 text-amber-300 border-amber-500/30";
  } else if (["advanced", "failed", "private"].includes(v)) {
    cls = "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${cls}`}>
      {value.replace(/_/g, " ")}
    </span>
  );
}
