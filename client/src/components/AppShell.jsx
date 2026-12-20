import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MapPinned,
  Compass,
  Layers,
  TrendingUp,
  Building2,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Home,
  Cpu,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { ROLE_LABELS, useAuth } from '../context/AuthContext';

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'User Dashboard', icon: LayoutDashboard, roles: ['user', 'operator', 'admin'] },
    { to: '/explorer', label: 'MMR Explorer', icon: Compass, roles: ['user', 'operator', 'admin'] },
    { to: '/parking-map', label: 'Slot Layout Map', icon: MapPinned, roles: ['user', 'operator', 'admin'] },
    { to: '/block-planning', label: 'Block Planning', icon: Layers, roles: ['user', 'operator', 'admin'] },
    { to: '/eta-prediction', label: 'ETA Prediction', icon: TrendingUp, roles: ['user', 'operator', 'admin'] },
    { to: '/operator', label: 'Operator Console', icon: Building2, roles: ['operator', 'admin'] },
    { to: '/admin', label: 'Admin Analytics', icon: ShieldCheck, roles: ['admin'] },
  ].filter((item) => !user || item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#12345A] text-white">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo dark showTagline />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 py-5">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            MMR Platform Workspace
          </p>
          <nav className="space-y-1" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#159B68] text-white shadow-sm'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-6 pt-5 border-t border-white/10">
            <Link
              to="/"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <Home className="h-4 w-4 shrink-0" />
              <span>Public Homepage</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="rounded-xl bg-white/5 px-3 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-emerald-300 font-medium">
            <Cpu className="h-3.5 w-3.5" />
            <span>DEMO Simulated Telemetry</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-300 leading-snug">
            MMR-verified dataset (no live physical IoT sensors connected).
          </p>
        </div>

        {user && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-slate-300">{ROLE_LABELS[user.role] || user.role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-2 text-slate-200 hover:bg-white/15 hover:text-white transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] text-[#172B45]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#12345A]/50 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200 p-2 text-[#12345A] hover:bg-slate-50"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#12345A] truncate">{title}</h1>
                {subtitle && <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
