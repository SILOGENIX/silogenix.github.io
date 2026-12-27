import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Circle, PlayCircle } from "lucide-react";
import { apiRequest } from "../api/client";
import { ProgressBar } from "../components/ProgressBar";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { CourseDetail } from "../types";

export function CourseDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!slug) return;
    apiRequest<CourseDetail>(`/academy/courses/${slug}`)
      .then(setCourse)
      .catch((e) => setError(e.message));
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  const handleEnroll = async () => {
    if (!user) {
      navigate("/login", { state: { from: `/courses/${slug}` } });
      return;
    }
    if (!course) return;
    setEnrolling(true);
    try {
      await apiRequest(`/academy/courses/${course.id}/enroll`, { method: "POST" });
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to enroll");
    } finally {
      setEnrolling(false);
    }
  };

  if (error) return <div className="sgx-card p-6 text-sm text-red-300">{error}</div>;
  if (!course) return <div className="py-12 text-center text-sm text-slate-400">Loading course...</div>;

  return (
    <div className="space-y-6">
      <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-cyan-300">
        <ArrowLeft className="h-4 w-4" /> Back to Academy
      </Link>

      <div className="sgx-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-cyan-400">{course.category}</span>
              <StatusBadge value={course.difficulty} />
              <span className="text-xs text-slate-400">{course.estimated_hours} hrs</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{course.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{course.description}</p>
          </div>
          <div>
            {course.enrolled ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Enrolled
              </span>
            ) : (
              <button type="button" className="sgx-btn-primary" onClick={handleEnroll} disabled={enrolling}>
                {enrolling ? "Enrolling..." : "Enroll in Course"}
              </button>
            )}
          </div>
        </div>

        {course.enrolled && (
          <div className="mt-6 max-w-md">
            <ProgressBar
              percent={course.progress_percent}
              label={`Course Progress (${course.completed_lessons}/${course.lesson_count} completed)`}
            />
          </div>
        )}

        {course.objectives.length > 0 && (
          <div className="mt-6 border-t border-silicon-800 pt-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Learning Objectives</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {course.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2 text-sm text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white">Course Modules & Lessons</h2>
        {course.modules.map((mod) => (
          <div key={mod.id} className="sgx-card p-5">
            <h3 className="text-base font-semibold text-white">
              Module {mod.sequence}: {mod.title}
            </h3>
            <div className="mt-3 divide-y divide-silicon-800">
              {mod.lessons.map((lesson) => {
                const done = lesson.user_status === "completed";
                return (
                  <Link
                    key={lesson.id}
                    to={`/lessons/${lesson.id}`}
                    className="flex items-center justify-between py-3 transition hover:text-cyan-300"
                  >
                    <div className="flex items-center gap-3">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-500" />
                      )}
                      <span className="text-sm font-medium">
                        {lesson.sequence}. {lesson.title}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-cyan-400">
                      <PlayCircle className="h-4 w-4" /> Open
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
