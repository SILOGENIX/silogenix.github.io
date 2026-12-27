import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ClipboardCheck,
  Cpu,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  ShieldCheck,
  UserCircle,
  Award,
  ExternalLink,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/courses", label: "Academy", icon: BookOpen },
  { to: "/roadmaps", label: "Roadmaps", icon: Map },
  { to: "/projects", label: "Projects", icon: FolderGit2 },
  { to: "/assessments", label: "Assessments", icon: ClipboardCheck },
  { to: "/portfolio", label: "Portfolio", icon: Award },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? "bg-cyan-500/15 text-cyan-300" : "text-slate-300 hover:bg-silicon-800 hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-silicon-700/70 bg-silicon-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
              <Cpu className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-wider">
                SILO<span className="text-cyan-400">GENIX</span>
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                Learn V1
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {user && (
              <NavLink to="/dashboard" className={linkCls}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
            )}
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={linkCls}>
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
            {user && (user.role === "administrator" || user.role === "instructor") && (
              <NavLink to="/admin" className={linkCls}>
                <ShieldCheck className="h-4 w-4" />
                Admin
              </NavLink>
            )}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <a
              href="https://silogenix.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:text-cyan-300"
            >
              Tools Hub <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {user ? (
              <>
                <NavLink to="/profile" className={linkCls} title="Profile">
                  <UserCircle className="h-4 w-4" />
                  <span className="max-w-[120px] truncate">{user.profile?.display_name || user.email}</span>
                </NavLink>
                <NavLink to="/settings" className={linkCls} title="Settings">
                  <Settings className="h-4 w-4" />
                </NavLink>
                <button type="button" onClick={handleLogout} className="sgx-btn-secondary py-1.5 text-xs">
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="sgx-btn-secondary py-1.5">
                  Sign in
                </Link>
                <Link to="/register" className="sgx-btn-primary py-1.5">
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-300 hover:bg-silicon-800 lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-silicon-700/70 bg-silicon-950 px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              {user && (
                <NavLink to="/dashboard" className={linkCls} onClick={() => setMobileOpen(false)}>
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </NavLink>
              )}
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkCls} onClick={() => setMobileOpen(false)}>
                  <Icon className="h-4 w-4" /> {label}
                </NavLink>
              ))}
              {user && (user.role === "administrator" || user.role === "instructor") && (
                <NavLink to="/admin" className={linkCls} onClick={() => setMobileOpen(false)}>
                  <ShieldCheck className="h-4 w-4" /> Admin
                </NavLink>
              )}
              <a
                href="https://silogenix.github.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-cyan-300"
              >
                Existing Tools Hub <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <div className="mt-2 flex flex-col gap-2 border-t border-silicon-800 pt-2">
                {user ? (
                  <>
                    <NavLink to="/profile" className={linkCls} onClick={() => setMobileOpen(false)}>
                      <UserCircle className="h-4 w-4" /> Profile
                    </NavLink>
                    <NavLink to="/settings" className={linkCls} onClick={() => setMobileOpen(false)}>
                      <Settings className="h-4 w-4" /> Settings
                    </NavLink>
                    <button type="button" onClick={handleLogout} className="sgx-btn-secondary w-full">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="sgx-btn-secondary w-full" onClick={() => setMobileOpen(false)}>
                      Sign in
                    </Link>
                    <Link to="/register" className="sgx-btn-primary w-full" onClick={() => setMobileOpen(false)}>
                      Get started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>

      <footer className="border-t border-silicon-800 bg-silicon-950/80 py-6 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div>
            <span className="font-semibold text-slate-200">SILOGENIX Learn V1</span> — Independent Semiconductor
            Education Platform
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://silogenix.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan-300"
            >
              Existing Engineering Workstation
            </a>
            <Link to="/courses" className="hover:text-cyan-300">
              Catalog
            </Link>
            <Link to="/roadmaps" className="hover:text-cyan-300">
              Roadmaps
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
