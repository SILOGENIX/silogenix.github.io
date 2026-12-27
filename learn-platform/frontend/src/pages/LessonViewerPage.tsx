import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Code2, Target } from "lucide-react";
import { apiRequest } from "../api/client";
import { ResourceCard } from "../components/ResourceCard";
import { useAuth } from "../context/AuthContext";
import type { Lesson } from "../types";

export function LessonViewerPage() {
  const { lessonId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!lessonId) return;
    apiRequest<Lesson>(`/academy/lessons/${lessonId}`)
      .then(setLesson)
      .catch((e) => setError(e.message));
  }, [lessonId]);

  const markComplete = async () => {
    if (!user) {
      navigate("/login", { state: { from: `/lessons/${lessonId}` } });
      return;
    }
    if (!lesson) return;
    setSaving(true);
    try {
      const next = lesson.user_status === "completed" ? "in_progress" : "completed";
      await apiRequest(`/academy/lessons/${lesson.id}/progress`, {
        method: "PUT",
        body: JSON.stringify({ status: next }),
      });
      setLesson({ ...lesson, user_status: next });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not save progress");
    } finally {
      setSaving(false);
    }
  };

  if (error) return <div className="sgx-card p-6 text-sm text-red-300">{error}</div>;
  if (!lesson) return <div className="py-12 text-center text-sm text-slate-400">Loading lesson...</div>;

  const isCompleted = lesson.user_status === "completed";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-cyan-300">
          <ArrowLeft className="h-4 w-4" /> Back to Courses
        </Link>
        <button
          type="button"
          onClick={markComplete}
          disabled={saving}
          className={isCompleted ? "sgx-btn-secondary border-emerald-500/50 text-emerald-300" : "sgx-btn-primary"}
        >
          <CheckCircle2 className="h-4 w-4" />
          {saving ? "Saving..." : isCompleted ? "Completed ✓" : "Mark Lesson Complete"}
        </button>
      </div>

      <article className="sgx-card space-y-6 p-6 sm:p-8">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-cyan-400">Lesson {lesson.sequence}</span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">{lesson.title}</h1>
        </div>

        {lesson.objectives.length > 0 && (
          <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Target className="h-4 w-4" /> Learning Objectives
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
              {lesson.objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-3 whitespace-pre-line text-sm leading-relaxed text-slate-200">{lesson.content}</div>

        {lesson.diagram_ascii && (
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Technical Diagram</h2>
            <pre className="overflow-x-auto rounded-lg border border-silicon-700 bg-silicon-950 p-4 font-mono text-xs leading-relaxed text-cyan-300">
              {lesson.diagram_ascii}
            </pre>
          </div>
        )}

        {lesson.code_example && (
          <div>
            <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Code2 className="h-4 w-4 text-cyan-400" /> Reference Code Example
            </h2>
            <pre className="overflow-x-auto rounded-lg border border-silicon-700 bg-silicon-950 p-4 font-mono text-xs leading-relaxed text-emerald-300">
              {lesson.code_example}
            </pre>
          </div>
        )}

        {lesson.knowledge_check.length > 0 && (
          <div className="space-y-4 border-t border-silicon-800 pt-6">
            <h2 className="text-lg font-semibold text-white">Knowledge Check</h2>
            {lesson.knowledge_check.map((qc, idx) => {
              const selected = answers[idx];
              const correct = selected === qc.correct_answer;
              return (
                <div key={qc.question} className="rounded-lg border border-silicon-700 bg-silicon-950/70 p-4">
                  <p className="text-sm font-medium text-white">{qc.question}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {qc.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [idx]: opt }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                          selected === opt
                            ? opt === qc.correct_answer
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                              : "border-red-500 bg-red-500/15 text-red-200"
                            : "border-silicon-700 bg-silicon-900 text-slate-300 hover:border-cyan-500/60"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {selected && (
                    <p className={`mt-3 text-xs ${correct ? "text-emerald-300" : "text-amber-300"}`}>
                      {correct ? "Correct! " : `Expected: ${qc.correct_answer}. `}
                      {qc.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </article>

      {lesson.related_resources.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Practice on Existing SILOGENIX Tools</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {lesson.related_resources.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
