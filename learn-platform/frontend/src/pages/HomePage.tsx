import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, ExternalLink, FolderGit2, Map } from "lucide-react";
import { apiRequest } from "../api/client";
import { ResourceCard } from "../components/ResourceCard";
import { StatusBadge } from "../components/StatusBadge";
import type { CourseSummary, ResourceLink } from "../types";

const philosophy = ["LEARN", "UNDERSTAND", "PRACTICE", "DESIGN", "VERIFY", "BUILD", "DEMONSTRATE"];

export function HomePage() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [resources, setResources] = useState<ResourceLink[]>([]);

  useEffect(() => {
    apiRequest<CourseSummary[]>("/academy/courses").then((d) => setCourses(d.slice(0, 6))).catch(() => {});
    apiRequest<ResourceLink[]>("/resources").then((d) => setResources(d.slice(0, 6))).catch(() => {});
  }, []);

  return (
    <div className="space-y-12">
      <section className="sgx-card relative overflow-hidden p-8 sm:p-12">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs uppercase tracking-wider text-cyan-300">
            SILOGENIX V1 • Education Platform
          </div>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Structured semiconductor engineering education, built around your silicon tools.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Follow guided courses, role-based roadmaps, milestone projects, and technical assessments while launching the
            existing <span className="font-mono text-cyan-300">silogenix.github.io</span> simulators, linters, CDC
            visualizers, and debug labs directly.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/courses" className="sgx-btn-primary">
              Explore Academy <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/roadmaps" className="sgx-btn-secondary">
              View Roadmaps
            </Link>
            <a
              href="https://silogenix.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="sgx-btn-secondary"
            >
              Open Tools Hub <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-silicon-800 pt-6">
          {philosophy.map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <span className="rounded-md border border-cyan-500/20 bg-silicon-950 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-300">
                {step}
              </span>
              {i < philosophy.length - 1 && <span className="text-slate-600">→</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: BookOpen, title: "Learning Academy", desc: "9 categories with objectives, diagrams, code & checks.", to: "/courses" },
          { icon: Map, title: "4 Role Roadmaps", desc: "Student, RTL, Verification & Physical Design tracks.", to: "/roadmaps" },
          { icon: FolderGit2, title: "10 Silicon Projects", desc: "From ALU & Sync FIFO to RISC-V & Memory Controller.", to: "/projects" },
          { icon: ClipboardCheck, title: "Assessments & Portfolio", desc: "Timed quizzes, attempt analytics & public/private showcase.", to: "/assessments" },
        ].map(({ icon: Icon, title, desc, to }) => (
          <Link key={title} to={to} className="sgx-card group p-5 transition hover:border-cyan-500/60">
            <Icon className="h-6 w-6 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white group-hover:text-cyan-200">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{desc}</p>
          </Link>
        ))}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Featured Courses</h2>
            <p className="text-sm text-slate-400">Persistent progress tracking across core VLSI domains.</p>
          </div>
          <Link to="/courses" className="text-sm font-medium text-cyan-300 hover:text-cyan-200">
            All 9 courses →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <Link key={c.id} to={`/courses/${c.slug}`} className="sgx-card flex flex-col justify-between p-5 transition hover:border-cyan-500/60">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">{c.category}</span>
                  <StatusBadge value={c.difficulty} />
                </div>
                <h3 className="mt-2 text-base font-semibold text-white">{c.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{c.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span>{c.lesson_count} lesson(s) • {c.estimated_hours}h</span>
                <span className="inline-flex items-center gap-1 text-cyan-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> View
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Connected Engineering Resources</h2>
            <p className="text-sm text-slate-400">Verified external links to the existing silogenix.github.io tools.</p>
          </div>
          <a
            href="https://silogenix.github.io/topics.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-cyan-300 hover:text-cyan-200"
          >
            Browse existing hub →
          </a>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resources.map((r) => (
            <ResourceCard key={r.id} resource={r} />
          ))}
        </div>
      </section>
    </div>
  );
}
