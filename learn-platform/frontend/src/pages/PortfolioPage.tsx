import { useEffect, useState } from "react";
import { ExternalLink, Globe, Lock, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "../api/client";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { PortfolioItem, PublicPortfolio } from "../types";

export function PortfolioPage() {
  const { user, refreshUser } = useAuth();
  const [myItems, setMyItems] = useState<PortfolioItem[]>([]);
  const [publicPortfolios, setPublicPortfolios] = useState<PublicPortfolio[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [itemType, setItemType] = useState<PortfolioItem["item_type"]>("project");
  const [skills, setSkills] = useState("");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [docUrl, setDocUrl] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    apiRequest<PublicPortfolio[]>("/portfolio/public").then(setPublicPortfolios).catch(() => {});
    if (user) {
      apiRequest<PortfolioItem[]>("/portfolio/me").then(setMyItems).catch(() => {});
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const createItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiRequest("/portfolio/me", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          item_type: itemType,
          skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
          visibility,
          documentation_url: docUrl,
          evidence_metadata: {},
        }),
      });
      setTitle("");
      setDescription("");
      setSkills("");
      setDocUrl("");
      setVisibility("private");
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create item");
    }
  };

  const toggleVisibility = async (item: PortfolioItem) => {
    await apiRequest(`/portfolio/me/${item.id}`, {
      method: "PUT",
      body: JSON.stringify({ visibility: item.visibility === "public" ? "private" : "public" }),
    });
    load();
  };

  const removeItem = async (id: string) => {
    await apiRequest(`/portfolio/me/${id}`, { method: "DELETE" });
    load();
  };

  const toggleProfilePublic = async () => {
    if (!user?.profile) return;
    await apiRequest("/profiles/me", {
      method: "PUT",
      body: JSON.stringify({ portfolio_public: !user.profile.portfolio_public }),
    });
    await refreshUser();
    load();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Engineering Portfolio</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage private and public project evidence. Private items are never exposed on public endpoints.
          </p>
        </div>
        {user?.profile && (
          <button type="button" className="sgx-btn-secondary" onClick={toggleProfilePublic}>
            {user.profile.portfolio_public ? <Globe className="h-4 w-4 text-emerald-400" /> : <Lock className="h-4 w-4 text-cyan-400" />}
            Profile: {user.profile.portfolio_public ? "Public" : "Private"}
          </button>
        )}
      </div>

      {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      {user && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={createItem} className="sgx-card space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Plus className="h-4 w-4 text-cyan-400" /> Add Portfolio Evidence
            </h2>
            <input className="sgx-input" placeholder="Title (e.g., AXI4-Lite Slave CSR)" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <textarea className="sgx-input" rows={3} placeholder="Description & outcomes" value={description} onChange={(e) => setDescription(e.target.value)} required />
            <div className="grid grid-cols-2 gap-2">
              <select className="sgx-input" value={itemType} onChange={(e) => setItemType(e.target.value as PortfolioItem["item_type"])}>
                <option value="project">Project</option>
                <option value="course">Course</option>
                <option value="roadmap">Roadmap</option>
                <option value="certificate">Certificate</option>
                <option value="achievement">Achievement</option>
              </select>
              <select className="sgx-input" value={visibility} onChange={(e) => setVisibility(e.target.value as "private" | "public")}>
                <option value="private">Private (default)</option>
                <option value="public">Public</option>
              </select>
            </div>
            <input className="sgx-input" placeholder="Skills (comma-separated: Verilog, SVA)" value={skills} onChange={(e) => setSkills(e.target.value)} />
            <input className="sgx-input" placeholder="Documentation URL (https://...)" value={docUrl} onChange={(e) => setDocUrl(e.target.value)} />
            <button type="submit" className="sgx-btn-primary w-full">Save Item</button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            <h2 className="text-base font-semibold text-white">My Portfolio Items ({myItems.length})</h2>
            {myItems.length === 0 ? (
              <div className="sgx-card p-6 text-sm text-slate-400">No portfolio entries yet. Add your first project or achievement.</div>
            ) : (
              myItems.map((item) => (
                <div key={item.id} className="sgx-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={item.visibility} />
                        <span className="font-mono text-[10px] uppercase text-slate-400">{item.item_type}</span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-white">{item.title}</h3>
                      <p className="mt-1 text-xs text-slate-300">{item.description}</p>
                      {item.skills.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.skills.map((s) => (
                            <span key={s} className="rounded bg-silicon-800 px-2 py-0.5 text-[11px] text-cyan-300">{s}</span>
                          ))}
                        </div>
                      )}
                      {item.documentation_url && (
                        <a href={item.documentation_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-cyan-300 hover:underline">
                          Documentation <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className="sgx-btn-secondary py-1 text-xs" onClick={() => toggleVisibility(item)}>
                        Make {item.visibility === "public" ? "Private" : "Public"}
                      </button>
                      <button type="button" className="sgx-btn-secondary py-1 text-xs text-red-300 hover:border-red-500/50" onClick={() => removeItem(item.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-white">Public Learner Portfolios</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {publicPortfolios.map((pp) => (
            <div key={pp.profile.id} className="sgx-card space-y-3 p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">{pp.profile.display_name}</h3>
                  <p className="text-xs text-cyan-400">{pp.profile.specialization} • {pp.profile.experience_level}</p>
                </div>
                <span className="font-mono text-xs text-emerald-300">{pp.passed_assessments} passed</span>
              </div>
              {pp.profile.bio && <p className="text-xs text-slate-300">{pp.profile.bio}</p>}
              {pp.items.length > 0 && (
                <div className="space-y-2 border-t border-silicon-800 pt-3">
                  {pp.items.map((it) => (
                    <div key={it.id} className="rounded-lg bg-silicon-950 p-3">
                      <div className="text-xs font-semibold text-white">{it.title}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{it.description}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
