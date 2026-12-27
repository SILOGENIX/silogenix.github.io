import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "professional">("student");
  const [experience, setExperience] = useState("beginner");
  const [specialization, setSpecialization] = useState("RTL Design");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({
        email,
        password,
        display_name: displayName,
        role,
        experience_level: experience,
        specialization,
      });
      navigate("/dashboard", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="sgx-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-white">Create Your Account</h1>
        <p className="mt-1 text-sm text-slate-400">Save course progress, roadmaps, quiz scores, and portfolio evidence.</p>

        {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input className="sgx-input" placeholder="Full Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          <input className="sgx-input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="sgx-input" type="password" placeholder="Password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          <div className="grid grid-cols-2 gap-3">
            <select className="sgx-input" value={role} onChange={(e) => setRole(e.target.value as "student" | "professional")}>
              <option value="student">Student</option>
              <option value="professional">Professional</option>
            </select>
            <select className="sgx-input" value={experience} onChange={(e) => setExperience(e.target.value)}>
              <option value="student">Student</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <input className="sgx-input" placeholder="Specialization (e.g., RTL Design, DV, PD)" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
          <button type="submit" className="sgx-btn-primary w-full" disabled={busy}>
            {busy ? "Creating account..." : "Create Account"}
          </button>
          <p className="text-center text-xs text-slate-400">
            Already registered? <Link to="/login" className="text-cyan-300 hover:underline">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
