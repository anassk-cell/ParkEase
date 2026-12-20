import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { api, getErrorMessage } from '../api/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to process password reset request.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F5F8FC] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <BrandLogo showTagline />
          </Link>
          <h1 className="mt-5 font-display text-2xl font-bold text-[#12345A]">Reset your password</h1>
          <p className="mt-1 text-sm text-slate-500">Enter your account email to generate a reset reference.</p>
        </div>

        <div className="saas-card p-6 sm:p-7 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="space-y-1.5 rounded-xl border border-[#159B68]/30 bg-[#159B68]/10 p-3.5 text-sm text-[#12345A]">
              <div className="flex items-center gap-2 font-semibold text-[#159B68]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Reset Request Processed</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{result.message}</p>
              {result.demoResetHint && (
                <p className="font-mono text-xs font-semibold text-[#12345A]">{result.demoResetHint}</p>
              )}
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
                  placeholder="user@parkease.io"
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#12345A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0e2947] disabled:opacity-60 transition-colors"
            >
              {loading ? 'Sending…' : 'Send Reset Instructions'}
            </button>
          </form>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2475B9] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
