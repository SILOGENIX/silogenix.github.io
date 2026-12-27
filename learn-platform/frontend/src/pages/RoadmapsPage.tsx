import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Circle, ExternalLink } from "lucide-react";
import { apiRequest } from "../api/client";
import { ProgressBar } from "../components/ProgressBar";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { Roadmap } from "../types";

export function RoadmapsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [error, setError] = useState("");

  const load = () => {
    apiRequest<Roadmap[]>("/roadmaps")
      .then((rows) => {
        setRoadmaps(rows);
        if (!selectedId && rows.length > 0) setSelectedId(rows[0].id);
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const toggleStage = async (stageId: string, currentStatus: string) => {
    if (!user) {
      navigate("/login", { state: { from: "/roadmaps" } });
      return;
    }
    const next = currentStatus === "completed" ? "in_progress" : "completed";
    try {
      await apiRequest(`/roadmaps/stages/${stageId}/progress`, {
        method: "PUT",
        body: JSON.stringify({ status: next }),
      });
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to update stage");
    }
  };

  const active = roadmaps.find((r) => r.id === selectedId) || roadmaps[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Learning Roadmaps</h1>
        <p className="mt-1 text-sm text-slate-400">
          Structured progression tracks for students, RTL engineers, verification engineers, and physical design engineers.
        </p>
      </div>

      {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {roadmaps.map((rm) => (
          <button
            key={rm.id}
            type="button"
            onClick={() => setSelectedId(rm.id)}
            className={`sgx-card p-4 text-left transition ${
              active?.id === rm.id ? "border-cyan-400 bg-silicon-800" : "hover:border-cyan-500/50"
            }`}
          >
            <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">{rm.audience}</span>
            <h2 className="mt-1 text-sm font-semibold text-white">{rm.title}</h2>
            <div className="mt-3">
              <ProgressBar percent={rm.progress_percent} label={`${rm.completed_stages}/${rm.stages.length}`} />
            </div>
          </button>
        ))}
      </div>

      {active && (
        <div className="sgx-card space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-silicon-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white">{active.title}</h2>
              <p className="mt-1 text-sm text-slate-400">{active.description}</p>
            </div>
            <div className="w-52">
              <ProgressBar percent={active.progress_percent} label="Track Progress" />
            </div>
          </div>

          <div className="space-y-4">
            {active.stages.map((st) => {
              const done = st.user_status === "completed";
              return (
                <div key={st.id} className="rounded-xl border border-silicon-700 bg-silicon-950/60 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleStage(st.id, st.user_status)}
                        className="mt-0.5 text-cyan-400 hover:text-cyan-300"
                        title="Toggle completion"
                      >
                        {done ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <Circle className="h-5 w-5" />}
                      </button>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-white">
                            Stage {st.sequence}: {st.title}
                          </h3>
                          <StatusBadge value={st.user_status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-300">{st.description}</p>
                        {st.prerequisites.length > 0 && (
                          <p className="mt-1.5 text-[11px] text-slate-400">
                            Prerequisites: <span className="text-slate-300">{st.prerequisites.join(", ")}</span>
                          </p>
                        )}
                        {st.practical_assignment && (
                          <p className="mt-2 rounded border border-silicon-800 bg-silicon-900/70 px-3 py-2 text-xs text-cyan-200">
                            Assignment: {st.practical_assignment}
                          </p>
                        )}
                        {st.linked_resources.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {st.linked_resources.map((r) => (
                              <a
                                key={r.id}
                                href={r.external_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-cyan-500/20"
                              >
                                {r.title} <ExternalLink className="h-3 w-3" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
