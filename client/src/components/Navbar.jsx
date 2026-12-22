import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight, MapPin } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { getDefaultHomeForRole, useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'MMR Coverage', href: '#mmr-coverage' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-white/[.08] bg-[#071521]/90 text-white shadow-[0_8px_30px_rgba(0,0,0,.12)] backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link to="/" className="shrink-0" aria-label="ParkEase Home">
            <BrandLogo dark />
          </Link>
          <span className="hidden xl:inline-flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-300/[.08] px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
            <MapPin className="h-3 w-3" />
            MMR Only
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-5" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[11px] font-semibold tracking-wide text-slate-300/90 hover:text-white transition-colors whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <Link
              to={getDefaultHomeForRole(user.role)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.08] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-white/[.14] transition-colors"
            >
              <span>Open Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#159B68] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_22px_rgba(21,155,104,.24)] hover:bg-[#118257] transition-colors"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden rounded-xl border border-white/10 p-2 text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-white/10 bg-[#0a1d2b] px-4 py-4 space-y-3 shadow-2xl">
          <div className="grid grid-cols-2 gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/[.08] hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
            {isAuthenticated ? (
              <Link
                to={getDefaultHomeForRole(user.role)}
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#12345A] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <span>Open Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-white/[.08]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-[#159B68] px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
