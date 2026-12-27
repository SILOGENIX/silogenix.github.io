import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [portfolioPublic, setPortfolioPublic] = useState(user?.profile?.portfolio_public || false);
  const [msg, setMsg] = useState("");

  const savePrivacy = async () => {
    await apiRequest("/profiles/me", {
      method: "PUT",
      body: JSON.stringify({ portfolio_public: portfolioPublic }),
    });
    await refreshUser();
    setMsg("Privacy settings updated.");
    setTimeout(() => setMsg(""), 3000);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="sgx-card space-y-4 p-6">
        <h1 className="text-2xl font-bold text-white">Account Settings</h1>
        <div className="rounded-lg border border-silicon-800 bg-silicon-950 p-4 text-sm">
          <div className="text-slate-400">Signed in as</div>
          <div className="mt-1 font-mono text-white">{user?.email}</div>
          <div className="mt-1 text-xs text-cyan-300">Role: {user?.role}</div>
        </div>

        <label className="flex items-start gap-3 rounded-lg border border-silicon-800 bg-silicon-950/70 p-4 text-sm">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-cyan-500"
            checked={portfolioPublic}
            onChange={(e) => setPortfolioPublic(e.target.checked)}
          />
          <div>
            <div className="font-medium text-white">Allow Public Portfolio Profile</div>
            <div className="text-xs text-slate-400">
              Only portfolio items explicitly marked as Public will ever be visible. Private items remain hidden at all times.
            </div>
          </div>
        </label>

        <div className="flex items-center gap-3">
          <button type="button" className="sgx-btn-primary" onClick={savePrivacy}>Save Settings</button>
          {msg && <span className="text-xs text-emerald-300">{msg}</span>}
        </div>
      </div>

      <div className="sgx-card flex items-center justify-between p-6">
        <div>
          <h2 className="text-sm font-semibold text-white">Session</h2>
          <p className="text-xs text-slate-400">Clear your local authentication token on this device.</p>
        </div>
        <button
          type="button"
          className="sgx-btn-secondary"
          onClick={async () => {
            await logout();
            navigate("/");
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
