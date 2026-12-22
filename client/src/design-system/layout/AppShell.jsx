import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, MapPinned, Compass, Layers, TrendingUp, Building2,
  ShieldCheck, LogOut, Menu, X, Home, Cpu, ChevronRight,
} from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { ROLE_LABELS, useAuth } from '../../context/AuthContext';

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['user', 'operator', 'admin'] },
    { to: '/explorer', label: 'Find parking', icon: Compass, roles: ['user', 'operator', 'admin'] },
    { to: '/parking-map', label: 'Live slot map', icon: MapPinned, roles: ['user', 'operator', 'admin'] },
    { to: '/block-planning', label: 'Block planning', icon: Layers, roles: ['user', 'operator', 'admin'] },
    { to: '/eta-prediction', label: 'ETA intelligence', icon: TrendingUp, roles: ['user', 'operator', 'admin'] },
    { to: '/operator', label: 'Operations', icon: Building2, roles: ['operator', 'admin'] },
    { to: '/admin', label: 'Administration', icon: ShieldCheck, roles: ['admin'] },
  ].filter((item) => !user || item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <>
      <div className="pe-sidebar-brand">
        <Link to="/" onClick={() => setSidebarOpen(false)} aria-label="ParkEase home">
          <BrandLogo showTagline />
        </Link>
        <button type="button" className="pe-mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation">
          <X size={19} />
        </button>
      </div>

      <div className="pe-sidebar-scroll">
        <p className="pe-nav-caption">WORKSPACE</p>
        <nav className="pe-nav-list" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `pe-nav-link${isActive ? ' is-active' : ''}`}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.label}</span>
                <ChevronRight className="pe-nav-chevron" size={14} />
              </NavLink>
            );
          })}
        </nav>

        <div className="pe-sidebar-divider" />
        <Link to="/" onClick={() => setSidebarOpen(false)} className="pe-home-link">
          <Home size={16} />
          <span>Public website</span>
          <ArrowUpRightIcon />
        </Link>
      </div>

      <div className="pe-sidebar-bottom">
        <div className="pe-telemetry-card">
          <div className="pe-telemetry-heading"><span className="pe-telemetry-dot" /><Cpu size={14} /><span>DEMO NETWORK</span></div>
          <p>MMR verified coverage. Sensor readings are simulated for this preview.</p>
        </div>
        {user && (
          <div className="pe-profile-card">
            <div className="pe-avatar">{(user.name || 'P').trim().charAt(0).toUpperCase()}</div>
            <div className="pe-profile-copy">
              <strong>{user.name}</strong>
              <span>{ROLE_LABELS[user.role] || user.role}</span>
            </div>
            <button type="button" className="pe-logout" onClick={handleLogout} title="Sign out" aria-label="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="pe-app-shell">
      <aside className="pe-sidebar"><SidebarContent /></aside>
      {sidebarOpen && (
        <div className="pe-mobile-layer">
          <button className="pe-mobile-backdrop" type="button" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />
          <aside className="pe-sidebar pe-sidebar-mobile"><SidebarContent /></aside>
        </div>
      )}

      <div className="pe-app-main">
        <header className="pe-topbar">
          <div className="pe-topbar-left">
            <button type="button" className="pe-mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <Menu size={19} />
            </button>
            <div className="pe-page-heading">
              <span className="pe-page-eyebrow">PARKEASE / MMR NETWORK</span>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="pe-topbar-right">
            <span className="pe-region-chip"><span /> Mumbai Metropolitan Region</span>
            {actions && <div className="pe-topbar-actions">{actions}</div>}
          </div>
        </header>
        <main className="pe-page-content">{children}</main>
      </div>
    </div>
  );
}

function ArrowUpRightIcon() {
  return <span className="pe-home-arrow" aria-hidden="true">↗</span>;
}
