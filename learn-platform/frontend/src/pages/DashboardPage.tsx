import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BookOpen, CheckCircle2, ClipboardCheck, FolderGit2, TrendingUp } from "lucide-react";
import { apiRequest } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ProgressBar } from "../components/ProgressBar";
import { ResourceCard } from "../components/ResourceCard";
import { StatusBadge } from "../components/StatusBadge";
import type { DashboardData } from "../types";

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<DashboardData>("/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="sgx-card p-6 text-sm text-red-300">{error}</div>;
  if (!data) return <div className="py-12 text-center text-sm text-slate-400">Loading your dashboard...</div>;

  return (
    <div className="space-y-8">
      <div className="sgx-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-cyan-400">
            {data.user.role} • {data.user.profile?.experience_level}
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white">
            Welcome back, {data.user.profile?.display_name || data.user.email}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Specialization: <span className="text-slate-200">{data.user.profile?.specialization}</span> — all progress
            below is loaded live from the backend database.
          </p>
        </div>
        <div className="w-full max-w-xs">
          <ProgressBar percent={data.overall_progress_percent} label="Overall Lesson Completion" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: BookOpen, label: "Enrolled Courses", value: data.enrolled_courses_count, sub: `${data.completed_courses_count} completed` },
          { icon: CheckCircle2, label: "Completed Lessons", value: data.completed_lessons_count, sub: `${data.pending_lessons_count} pending` },
          { icon: FolderGit2, label: "Active Projects", value: data.active_projects_count, sub: `${data.completed_projects_count} completed` },
          { icon: ClipboardCheck, label: "Avg Assessment Score", value: `${data.average_assessment_score}%`, sub: `${data.assessment_attempts_count} attempt(s)` },
        ].map(({ icon: Icon, label, value, sub }) => (
          <div key={label} className="sgx-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <Icon className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">{value}</div>
            <div className="mt-1 text-xs text-slate-400">{sub}</div>
          </div>
        ))}
      </div>

      {data.achievements.length > 0 && (
        <div className="sgx-card p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Award className="h-4 w-4 text-amber-400" /> Achievements Unlocked
          </div>
          <div className="flex flex-wrap gap-2">
            {data.achievements.map((a) => (
              <span key={a} className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200">
                {a}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Enrolled Courses</h2>
            <Link to="/courses" className="text-xs text-cyan-300 hover:text-cyan-200">
              Browse catalog →
            </Link>
          </div>
          {data.enrolled_courses.length === 0 ? (
            <EmptyState
              title="No enrolled courses yet"
              description="Enroll in your first semiconductor course to track lesson completion here."
              action={<Link to="/courses" className="sgx-btn-primary">Open Academy</Link>}
            />
          ) : (
            <div className="space-y-3">
              {data.enrolled_courses.map((c) => (
                <Link key={c.id} to={`/courses/${c.slug}`} className="sgx-card block p-4 transition hover:border-cyan-500/60">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{c.title}</h3>
                    <StatusBadge value={c.difficulty} />
                  </div>
                  <div className="mt-3">
                    <ProgressBar percent={c.progress_percent} label={`${c.completed_lessons}/${c.lesson_count} lessons`} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Current Roadmap</h2>
            <Link to="/roadmaps" className="text-xs text-cyan-300 hover:text-cyan-200">
              All roadmaps →
            </Link>
          </div>
          {data.current_roadmap ? (
            <div className="sgx-card space-y-4 p-5">
              <div>
                <h3 className="text-base font-semibold text-white">{data.current_roadmap.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{data.current_roadmap.description}</p>
              </div>
              <ProgressBar
                percent={data.current_roadmap.progress_percent}
                label={`${data.current_roadmap.completed_stages}/${data.current_roadmap.stages.length} stages completed`}
              />
              <Link to="/roadmaps" className="sgx-btn-secondary w-full text-xs">
                Continue Roadmap Stages
              </Link>
            </div>
          ) : (
            <EmptyState title="No roadmap assigned" description="Explore role-based roadmaps to pick a track." />
          )}

          <div className="pt-2">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-white">
              <TrendingUp className="h-4 w-4 text-cyan-400" /> Recent Assessment Results
            </h3>
            {data.recent_assessment_results.length === 0 ? (
              <div className="sgx-card p-4 text-xs text-slate-400">
                No quiz attempts yet. <Link to="/assessments" className="text-cyan-300">Take an assessment →</Link>
              </div>
            ) : (
              <div className="sgx-card divide-y divide-silicon-800">
                {data.recent_assessment_results.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-3 text-xs">
                    <div>
                      <div className="font-medium text-white">{r.assessment_title}</div>
                      <div className="text-slate-400">Attempt #{r.attempt_number}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-cyan-300">{r.score}%</span>
                      <StatusBadge value={r.passed ? "passed" : "failed"} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {data.recommended_courses.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Recommended Next Courses</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {data.recommended_courses.map((c) => (
              <Link key={c.id} to={`/courses/${c.slug}`} className="sgx-card p-4 transition hover:border-cyan-500/60">
                <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">{c.category}</span>
                <h3 className="mt-1 text-sm font-semibold text-white">{c.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{c.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Quick Launch: Existing SILOGENIX Tools</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.quick_resources.map((r) => (
            <ResourceCard key={r.id} resource={r} />
          ))}
        </div>
      </section>
    </div>
  );
}
