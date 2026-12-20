import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail, UserCheck } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { getDefaultHomeForRole, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

const DEMO_ACCOUNTS = [
  { label: 'Parking User', email: 'user@parkease.io', role: 'user', badge: 'bg-[#159B68]/10 text-[#159B68]' },
  { label: 'Parking Operator', email: 'operator@parkease.io', role: 'operator', badge: 'bg-[#2475B9]/10 text-[#2475B9]' },
  { label: 'Administrator', email: 'admin@parkease.io', role: 'admin', badge: 'bg-[#12345A]/10 text-[#12345A]' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (targetEmail, targetPassword) => {
    setError('');
    if (!targetEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!targetPassword || targetPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login(targetEmail, targetPassword);
      showToast(`Welcome back, ${loggedUser.name}!`);
      navigate(getDefaultHomeForRole(loggedUser.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin(email, password);
  };

  const handleDemoLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('ParkEase@123');
    performLogin(demoEmail, 'ParkEase@123');
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F5F8FC] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <BrandLogo showTagline />
          </Link>
          <h1 className="mt-5 font-display text-2xl font-bold text-[#12345A]">Sign in to ParkEase</h1>
          <p className="mt-1 text-sm text-slate-500">Access your parking workspace, live map, and analytics.</p>
        </div>

        <div className="saas-card p-6 sm:p-7 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-[#2475B9] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#12345A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0e2947] disabled:opacity-60 transition-colors"
            >
              <span>{loading ? 'Signing in…' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* One-Click Demo Role Switcher */}
          <div className="pt-4 border-t border-slate-100">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              <UserCheck className="h-3.5 w-3.5 text-[#159B68]" />
              Quick Demo Access (Password: ParkEase@123)
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin(acct.email)}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-left text-xs hover:border-[#2475B9] hover:bg-[#F5F8FC] transition-colors"
                >
                  <div>
                    <p className="font-semibold text-[#12345A]">{acct.label}</p>
                    <p className="text-[11px] text-slate-500">{acct.email}</p>
                  </div>
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${acct.badge}`}>
                    Sign in
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-sm text-slate-600">
          New to ParkEase?{' '}
          <Link to="/register" className="font-semibold text-[#159B68] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
