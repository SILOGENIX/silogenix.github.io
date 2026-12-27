import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Clock, Search } from "lucide-react";
import { apiRequest } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ProgressBar } from "../components/ProgressBar";
import { StatusBadge } from "../components/StatusBadge";
import type { CourseSummary } from "../types";

export function CoursesPage() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<string[]>("/academy/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (difficulty) params.set("difficulty", difficulty);
    if (search.trim()) params.set("search", search.trim());
    apiRequest<CourseSummary[]>(`/academy/courses?${params.toString()}`)
      .then((data) => {
        setCourses(data);
        setError("");
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [category, difficulty, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Learning Academy</h1>
        <p className="mt-1 text-sm text-slate-400">
          Structured semiconductor courses linked directly to interactive SILOGENIX tools.
        </p>
      </div>

      <div className="sgx-card grid gap-3 p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            className="sgx-input pl-9"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="sgx-input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories (9)</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select className="sgx-input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="">All levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading courses...</div>
      ) : courses.length === 0 ? (
        <EmptyState title="No matching courses" description="Try clearing your category or search filter." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <Link
              key={c.id}
              to={`/courses/${c.slug}`}
              className="sgx-card flex flex-col justify-between p-5 transition hover:border-cyan-500/60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">{c.category}</span>
                  <StatusBadge value={c.difficulty} />
                </div>
                <h2 className="mt-2 text-lg font-semibold text-white">{c.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{c.description}</p>
              </div>
              <div className="mt-5 space-y-3">
                {c.enrolled && <ProgressBar percent={c.progress_percent} label={`${c.completed_lessons}/${c.lesson_count} lessons`} />}
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" /> {c.lesson_count} lesson(s)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {c.estimated_hours} hrs
                  </span>
                  {c.enrolled && <StatusBadge value={c.progress_percent === 100 ? "completed" : "active"} />}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
