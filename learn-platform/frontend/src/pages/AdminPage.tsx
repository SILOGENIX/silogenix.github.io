import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { AdminAnalytics, User } from "../types";

interface AdminCourse {
  id: string;
  title: string;
  slug: string;
  category: string;
  difficulty: string;
  published: boolean;
  module_count: number;
}

export function AdminPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [newCourse, setNewCourse] = useState({ title: "", slug: "", category: "RTL Design", difficulty: "beginner", description: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    apiRequest<AdminAnalytics>("/admin/analytics").then(setAnalytics).catch((e) => setError(e.message));
    apiRequest<AdminCourse[]>("/admin/courses").then(setCourses).catch(() => {});
    if (user?.role === "administrator") {
      apiRequest<User[]>("/admin/users").then(setUsers).catch(() => {});
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const togglePublish = async (c: AdminCourse) => {
    await apiRequest(`/admin/courses/${c.id}`, {
      method: "PATCH",
      body: JSON.stringify({ published: !c.published }),
    });
    load();
  };

  const createCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      await apiRequest("/admin/courses", {
        method: "POST",
        body: JSON.stringify({ ...newCourse, published: false }),
      });
      setNewCourse({ title: "", slug: "", category: "RTL Design", difficulty: "beginner", description: "" });
      setMsg("Course created (draft). Toggle publish when ready.");
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create course");
    }
  };

  const changeRole = async (userId: string, role: string) => {
    await apiRequest(`/admin/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    });
    load();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Administration & Analytics</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage users, courses, publication status, and inspect live platform metrics.
        </p>
      </div>

      {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
      {msg && <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">{msg}</div>}

      {analytics && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total Users", analytics.total_users],
            ["Published Courses", `${analytics.published_courses}/${analytics.total_courses}`],
            ["Enrollments", analytics.total_enrollments],
            ["Lesson Completions", analytics.total_lesson_completions],
            ["Roadmaps", analytics.total_roadmaps],
            ["Projects", analytics.total_projects],
            ["Question Bank", `${analytics.total_questions} Qs`],
            ["Avg Quiz Score", `${analytics.average_assessment_score}%`],
            ["Resource Links", analytics.total_resource_links],
            ["Public Portfolio", analytics.public_portfolio_items],
            ["Private Portfolio", analytics.private_portfolio_items],
            ["Quiz Attempts", analytics.total_assessment_attempts],
          ].map(([label, val]) => (
            <div key={String(label)} className="sgx-card p-4">
              <div className="text-xs text-slate-400">{label}</div>
              <div className="mt-1 font-mono text-xl font-bold text-white">{val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={createCourse} className="sgx-card space-y-3 p-5">
          <h2 className="text-base font-semibold text-white">Create Course</h2>
          <input className="sgx-input" placeholder="Course Title" value={newCourse.title} onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} required />
          <input className="sgx-input" placeholder="slug-url-name" value={newCourse.slug} onChange={(e) => setNewCourse({ ...newCourse, slug: e.target.value })} required />
          <div className="grid grid-cols-2 gap-2">
            <input className="sgx-input" placeholder="Category" value={newCourse.category} onChange={(e) => setNewCourse({ ...newCourse, category: e.target.value })} required />
            <select className="sgx-input" value={newCourse.difficulty} onChange={(e) => setNewCourse({ ...newCourse, difficulty: e.target.value })}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <textarea className="sgx-input" rows={3} placeholder="Description" value={newCourse.description} onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })} required />
          <button type="submit" className="sgx-btn-primary w-full">Create Draft Course</button>
        </form>

        <div className="sgx-card p-5 lg:col-span-2">
          <h2 className="mb-3 text-base font-semibold text-white">Course Publication Management</h2>
          <div className="divide-y divide-silicon-800">
            {courses.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <div className="font-medium text-white">{c.title}</div>
                  <div className="text-slate-400">{c.category} • {c.module_count} module(s)</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={c.published ? "public" : "private"} />
                  <button type="button" className="sgx-btn-secondary py-1 text-xs" onClick={() => togglePublish(c)}>
                    {c.published ? "Unpublish" : "Publish"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {user?.role === "administrator" && users.length > 0 && (
        <div className="sgx-card p-5">
          <h2 className="mb-3 text-base font-semibold text-white">User Management (Admin Only)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-silicon-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Display Name</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-silicon-800/70">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-mono text-slate-200">{u.email}</td>
                    <td className="py-2.5 pr-4 text-slate-300">{u.profile?.display_name || "-"}</td>
                    <td className="py-2.5 pr-4">
                      <select
                        className="rounded border border-silicon-700 bg-silicon-950 px-2 py-1 text-xs text-slate-100"
                        value={u.role}
                        onChange={(e) => changeRole(u.id, e.target.value)}
                      >
                        <option value="student">student</option>
                        <option value="professional">professional</option>
                        <option value="instructor">instructor</option>
                        <option value="administrator">administrator</option>
                      </select>
                    </td>
                    <td className="py-2.5">
                      <StatusBadge value={u.is_active ? "active" : "paused"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
