import { useState } from "react";
import { apiRequest } from "../api/client";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState(user?.profile?.display_name || "");
  const [experience, setExperience] = useState(user?.profile?.experience_level || "beginner");
  const [specialization, setSpecialization] = useState(user?.profile?.specialization || "RTL Design");
  const [bio, setBio] = useState(user?.profile?.bio || "");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      await apiRequest("/profiles/me", {
        method: "PUT",
        body: JSON.stringify({
          display_name: displayName,
          experience_level: experience,
          specialization,
          bio,
        }),
      });
      await refreshUser();
      setMsg("Profile updated.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="sgx-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">User Profile</h1>
            <p className="text-sm text-slate-400">{user?.email}</p>
          </div>
          {user && <StatusBadge value={user.role} />}
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Display Name</label>
            <input className="sgx-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Experience Level</label>
              <select className="sgx-input" value={experience} onChange={(e) => setExperience(e.target.value)}>
                <option value="student">Student</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="principal">Principal</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Specialization</label>
              <input className="sgx-input" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Engineering Bio</label>
            <textarea className="sgx-input" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          {error && <div className="text-xs text-red-300">{error}</div>}
          {msg && <div className="text-xs text-emerald-300">{msg}</div>}
          <button type="submit" className="sgx-btn-primary">Save Profile</button>
        </form>
      </div>
    </div>
  );
}
