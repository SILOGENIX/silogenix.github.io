import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const requestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    const res = await apiRequest<{ message: string; reset_token_preview?: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    setMessage(res.message);
    if (res.reset_token_preview) {
      setRecoveryToken(res.reset_token_preview);
    }
  };

  const confirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token: recoveryToken, new_password: newPassword }),
      });
      setMessage(res.message);
      setRecoveryMode(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Reset failed");
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="sgx-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-white">{recoveryMode ? "Recover Password" : "Sign in to SILOGENIX Learn"}</h1>
        <p className="mt-1 text-sm text-slate-400">
          Independent authentication for the new education platform.
        </p>

        {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>}
        {message && <div className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">{message}</div>}

        {recoveryMode ? (
          <div className="mt-6 space-y-5">
            <form onSubmit={requestReset} className="space-y-3">
              <input className="sgx-input" type="email" placeholder="Account email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <button type="submit" className="sgx-btn-secondary w-full">Request Recovery Token</button>
            </form>
            <form onSubmit={confirmReset} className="space-y-3 border-t border-silicon-800 pt-4">
              <input className="sgx-input" placeholder="Recovery token" value={recoveryToken} onChange={(e) => setRecoveryToken(e.target.value)} required />
              <input className="sgx-input" type="password" placeholder="New password (8+ chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
              <button type="submit" className="sgx-btn-primary w-full">Reset Password</button>
            </form>
            <button type="button" onClick={() => setRecoveryMode(false)} className="text-xs text-cyan-300 hover:underline">
              Back to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Email</label>
              <input className="sgx-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Password</label>
              <input className="sgx-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="sgx-btn-primary w-full" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </button>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button type="button" onClick={() => setRecoveryMode(true)} className="text-cyan-300 hover:underline">
                Forgot password?
              </button>
              <Link to="/register" className="text-cyan-300 hover:underline">
                Create account →
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
