import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

export function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: Role[];
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-400">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="sgx-card mx-auto max-w-lg p-8 text-center">
        <h2 className="text-xl font-bold text-white">Access restricted</h2>
        <p className="mt-2 text-sm text-slate-400">
          Your role (<span className="font-mono text-cyan-300">{user.role}</span>) does not have permission to view this
          page.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
