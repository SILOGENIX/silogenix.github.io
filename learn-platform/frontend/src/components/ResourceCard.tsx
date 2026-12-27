import { ExternalLink } from "lucide-react";
import type { ResourceLink } from "../types";
import { StatusBadge } from "./StatusBadge";

export function ResourceCard({ resource }: { resource: ResourceLink }) {
  return (
    <a
      href={resource.external_url}
      target="_blank"
      rel="noopener noreferrer"
      className="sgx-card group flex flex-col justify-between p-4 transition hover:border-cyan-500/60 hover:bg-silicon-800/80"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">{resource.category}</span>
          <ExternalLink className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-cyan-300" />
        </div>
        <h4 className="mt-1.5 text-sm font-semibold text-white group-hover:text-cyan-200">{resource.title}</h4>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{resource.description}</p>
      </div>
      <div className="mt-3 flex items-center justify-between pt-2">
        <StatusBadge value={resource.difficulty} />
        <span className="text-[11px] text-slate-500">Opens silogenix.github.io</span>
      </div>
    </a>
  );
}
