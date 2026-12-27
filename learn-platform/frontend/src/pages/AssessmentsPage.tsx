import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, History, XCircle } from "lucide-react";
import { apiRequest } from "../api/client";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { AssessmentDetail, AssessmentResult, AssessmentSummary } from "../types";

export function AssessmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [list, setList] = useState<AssessmentSummary[]>([]);
  const [history, setHistory] = useState<AssessmentResult[]>([]);
  const [active, setActive] = useState<AssessmentDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [error, setError] = useState("");

  const loadList = () => {
    apiRequest<AssessmentSummary[]>("/assessments").then(setList).catch(() => {});
    if (user) {
      apiRequest<AssessmentResult[]>("/assessments/history").then(setHistory).catch(() => {});
    }
  };

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!active || result || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [active, result, secondsLeft]);

  const startQuiz = async (id: string) => {
    if (!user) {
      navigate("/login", { state: { from: "/assessments" } });
      return;
    }
    setError("");
    setResult(null);
    setAnswers({});
    try {
      const detail = await apiRequest<AssessmentDetail>(`/assessments/${id}`);
      setActive(detail);
      setSecondsLeft(detail.time_limit_min * 60);
      setStartedAt(Date.now());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load assessment");
    }
  };

  const submitQuiz = async () => {
    if (!active) return;
    const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    try {
      const res = await apiRequest<AssessmentResult>(`/assessments/${active.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers, duration_sec: durationSec }),
      });
      setResult(res);
      loadList();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to submit assessment");
    }
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Assessment Platform</h1>
        <p className="mt-1 text-sm text-slate-400">
          Timed semiconductor quizzes covering MCQ, code reading, output prediction, and technical scenarios. Server-side
          scoring only — no simulated automated RTL execution claims.
        </p>
      </div>

      {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      {active ? (
        <div className="sgx-card space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-silicon-800 pb-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-wider text-cyan-400">{active.category}</span>
              <h2 className="text-xl font-bold text-white">{active.title}</h2>
            </div>
            <div className="flex items-center gap-3">
              {!result && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-mono text-sm text-amber-300">
                  <Clock className="h-4 w-4" /> {fmtTime(secondsLeft)}
                </span>
              )}
              <button type="button" className="sgx-btn-secondary" onClick={() => { setActive(null); setResult(null); }}>
                Close
              </button>
            </div>
          </div>

          {result ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-silicon-700 bg-silicon-950 p-5">
                <div>
                  <div className="text-xs text-slate-400">Attempt #{result.attempt_number}</div>
                  <div className="mt-1 text-3xl font-extrabold text-white">
                    {result.score}% <span className="text-base font-normal text-slate-400">({result.correct_count}/{result.total_questions})</span>
                  </div>
                </div>
                <StatusBadge value={result.passed ? "passed" : "failed"} />
              </div>

              <div className="space-y-3">
                {result.feedback.map((fb, idx) => {
                  const q = active.questions.find((qq) => qq.id === fb.question_id);
                  return (
                    <div key={fb.question_id} className="rounded-lg border border-silicon-800 bg-silicon-950/70 p-4">
                      <div className="flex items-start gap-2">
                        {fb.is_correct ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                        )}
                        <div className="text-sm">
                          <div className="whitespace-pre-wrap font-medium text-white">
                            Q{idx + 1}: {q?.question}
                          </div>
                          <div className="mt-1 text-xs text-slate-400">
                            Your answer: <span className="text-slate-200">{fb.selected_answer || "Unanswered"}</span> •
                            Correct: <span className="text-emerald-300">{fb.correct_answer}</span>
                          </div>
                          <div className="mt-1 text-xs text-cyan-200">{fb.explanation}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {active.questions.map((q, idx) => (
                <div key={q.id} className="rounded-lg border border-silicon-700 bg-silicon-950/70 p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase text-cyan-400">Q{idx + 1} • {q.question_type.replace("_", " ")}</span>
                    <StatusBadge value={q.difficulty} />
                  </div>
                  <p className="whitespace-pre-wrap text-sm font-medium text-white">{q.question}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                          answers[q.id] === opt
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                            : "border-silicon-700 bg-silicon-900 text-slate-300 hover:border-cyan-500/50"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" className="sgx-btn-primary" onClick={submitQuiz}>
                Submit Assessment
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.map((a) => (
              <div key={a.id} className="sgx-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">{a.category}</span>
                    <StatusBadge value={a.difficulty} />
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-white">{a.title}</h2>
                  <p className="mt-1 text-xs text-slate-400">{a.description}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-400">
                    <span>{a.question_count} questions</span>
                    <span>{a.time_limit_min} min</span>
                    <span>Pass: {a.passing_score}%</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-silicon-800 pt-3">
                  <div className="text-xs text-slate-400">
                    {a.best_score !== null ? (
                      <>Best: <span className="font-mono text-cyan-300">{a.best_score}%</span> ({a.attempt_count} try)</>
                    ) : (
                      "Not attempted"
                    )}
                  </div>
                  <button type="button" className="sgx-btn-primary py-1.5 text-xs" onClick={() => startQuiz(a.id)}>
                    Start Quiz
                  </button>
                </div>
              </div>
            ))}
          </div>

          {user && history.length > 0 && (
            <section className="sgx-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
                <History className="h-4 w-4 text-cyan-400" /> Attempt History
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-silicon-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Assessment</th>
                      <th className="py-2 pr-4">Attempt</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-silicon-800/70">
                    {history.map((h) => (
                      <tr key={h.id}>
                        <td className="py-2.5 pr-4 font-medium text-white">{h.assessment_title}</td>
                        <td className="py-2.5 pr-4 text-slate-400">#{h.attempt_number}</td>
                        <td className="py-2.5 pr-4 font-mono text-cyan-300">{h.score}% ({h.correct_count}/{h.total_questions})</td>
                        <td className="py-2.5 pr-4"><StatusBadge value={h.passed ? "passed" : "failed"} /></td>
                        <td className="py-2.5 text-slate-400">{new Date(h.completed_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
