import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Search } from "lucide-react";
import { apiRequest } from "../api/client";
import { StatusBadge } from "../components/StatusBadge";
import type { Project } from "../types";

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [difficulty, setDifficulty] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (difficulty) params.set("difficulty", difficulty);
    if (search.trim()) params.set("search", search.trim());
    apiRequest<Project[]>(`/projects?${params.toString()}`).then(setProjects).catch(() => {});
  }, [difficulty, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Engineering Project Catalog</h1>
        <p className="mt-1 text-sm text-slate-400">
          10 milestone-driven semiconductor projects connected directly to existing SILOGENIX labs and IP hubs.
        </p>
      </div>

      <div className="sgx-card grid gap-3 p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input className="sgx-input pl-9" placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="sgx-input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="">All difficulty levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <div key={p.id} className="sgx-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <StatusBadge value={p.difficulty} />
                <StatusBadge value={p.user_status} />
              </div>
              <Link to={`/projects/${p.id}`} className="mt-2 block text-base font-semibold text-white hover:text-cyan-300">
                {p.title}
              </Link>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{p.description}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-silicon-800 pt-3">
              <Link to={`/projects/${p.id}`} className="text-xs font-medium text-cyan-300 hover:text-cyan-200">
                View stages →
              </Link>
              {p.related_resource && (
                <a
                  href={p.related_resource.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300"
                >
                  Open tool <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
