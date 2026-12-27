import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { apiRequest } from "../api/client";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { Project } from "../types";

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [status, setStatus] = useState("not_started");
  const [notes, setNotes] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!projectId) return;
    apiRequest<Project>(`/projects/${projectId}`)
      .then((p) => {
        setProject(p);
        setStatus(p.user_status);
        setNotes(p.user_notes || "");
      })
      .catch((e) => setError(e.message));
  }, [projectId]);

  const handleSave = async () => {
    if (!user) {
      navigate("/login", { state: { from: `/projects/${projectId}` } });
      return;
    }
    if (!project) return;
    try {
      const updated = await apiRequest<Project>(`/projects/${project.id}/progress`, {
        method: "PUT",
        body: JSON.stringify({ status, notes }),
      });
      setProject(updated);
      setSavedMsg("Project progress saved.");
      setTimeout(() => setSavedMsg(""), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save");
    }
  };

  if (error) return <div className="sgx-card p-6 text-sm text-red-300">{error}</div>;
  if (!project) return <div className="py-12 text-center text-sm text-slate-400">Loading project...</div>;

  return (
    <div className="space-y-6">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-cyan-300">
        <ArrowLeft className="h-4 w-4" /> Back to Projects
      </Link>

      <div className="sgx-card space-y-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <StatusBadge value={project.difficulty} />
              <StatusBadge value={project.user_status} />
            </div>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{project.title}</h1>
            <p className="mt-2 text-sm text-slate-300">{project.description}</p>
          </div>
          {project.related_resource && (
            <a
              href={project.related_resource.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="sgx-btn-primary"
            >
              Launch Existing Tool <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-silicon-800 bg-silicon-950/70 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Architecture Overview</h2>
            <p className="mt-2 text-sm text-slate-300">{project.architecture_overview}</p>
          </div>
          <div className="rounded-lg border border-silicon-800 bg-silicon-950/70 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Prerequisites</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
              {project.prerequisites.map((pr) => (
                <li key={pr}>{pr}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h2 className="mb-2 text-sm font-semibold text-white">Learning Objectives</h2>
            <ul className="space-y-1.5 text-sm text-slate-300">
              {project.learning_objectives.map((o) => (
                <li key={o} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold text-white">Project Stages</h2>
            <ol className="space-y-2 text-sm text-slate-300">
              {project.stages.map((s, idx) => (
                <li key={s} className="flex items-center gap-2 rounded-lg border border-silicon-800 bg-silicon-950 px-3 py-2">
                  <span className="font-mono text-xs text-cyan-400">0{idx + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="sgx-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-white">Track Your Progress (Private to Your Account)</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Status</label>
            <select className="sgx-input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="not_started">Not started</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Engineering Notes / Evidence Links</label>
            <textarea
              className="sgx-input"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document testbench results, lint notes, or repo links..."
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" className="sgx-btn-primary" onClick={handleSave}>
            Save Progress
          </button>
          {savedMsg && <span className="text-xs text-emerald-300">{savedMsg}</span>}
        </div>
      </div>
    </div>
  );
}
