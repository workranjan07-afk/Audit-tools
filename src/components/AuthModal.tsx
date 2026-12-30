import { useEffect, useState, type FormEvent } from 'react';
import { X, LogOut, ShieldCheck, KeyRound } from 'lucide-react';
import type { AuthUser } from '../types/audit';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  token: string | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onLogout: () => void;
  initialMode?: 'login' | 'register' | 'forgot';
}

export function AuthModal({
  open,
  onClose,
  user,
  token,
  onAuthSuccess,
  onLogout,
  initialMode = 'login',
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setName(user?.name || '');
      setCompany(user?.company || '');
      setError(null);
      setNotice(null);
    }
  }, [open, initialMode, user?.id, user?.name, user?.company]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to process request.');
        setNotice(data.message);
        return;
      }

      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' ? { email, password } : { name, company, email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      onAuthSuccess(data.token, data.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name || user.name,
          company: company || user.company,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update profile.');
      onAuthSuccess(token, data.user);
      setNotice('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Account"
    >
      <div className="w-full max-w-md rounded-xl border border-[#2A2A2A] bg-[#141414] p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {user
                ? 'Account Profile'
                : mode === 'login'
                  ? 'Sign in to AD RUSH'
                  : mode === 'register'
                    ? 'Create Workspace Account'
                    : 'Reset Password'}
            </h2>
            <p className="text-xs text-[#A3A3A3] mt-1">
              {user
                ? `${user.email} · ${user.plan} plan`
                : 'Session tokens are held securely in memory on your current tab.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#A3A3A3] hover:bg-[#222222] hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 rounded-lg border border-[#FFD600]/40 bg-[#FFD600]/10 px-3.5 py-2.5 text-sm text-[#FFD600]">
            {notice}
          </div>
        )}

        {user ? (
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-[#262626] bg-[#1A1A1A] p-3">
              <ShieldCheck className="h-5 w-5 text-[#FFD600] shrink-0" />
              <div className="text-sm">
                <div className="text-white font-medium">{user.role === 'admin' ? 'Administrator' : 'Workspace Member'}</div>
                <div className="text-xs text-[#A3A3A3]">Member since {new Date(user.createdAt).toLocaleDateString()}</div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A3A3A3] mb-1.5">Full Name</label>
              <input
                type="text"
                defaultValue={user.name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#2E2E2E] bg-[#0E0E0E] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD600] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A3A3A3] mb-1.5">Company or Agency</label>
              <input
                type="text"
                defaultValue={user.company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-[#2E2E2E] bg-[#0E0E0E] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD600] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-lg bg-[#FFD600] px-4 py-2.5 text-sm font-semibold text-[#080808] hover:bg-[#e6c100] disabled:opacity-60 transition-colors"
              >
                {loading ? 'Saving...' : 'Save Profile'}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#333333] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#222222] transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </form>
        ) : (
          <>
            {mode !== 'forgot' && (
              <div className="flex gap-1 rounded-lg bg-[#0D0D0D] p-1 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
                    mode === 'login' ? 'bg-[#222222] text-white' : 'text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
                    mode === 'register' ? 'bg-[#222222] text-white' : 'text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#A3A3A3] mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full rounded-lg border border-[#2E2E2E] bg-[#0E0E0E] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD600] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A3A3A3] mb-1.5">Company (optional)</label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Northline Digital"
                      className="w-full rounded-lg border border-[#2E2E2E] bg-[#0E0E0E] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD600] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#A3A3A3] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-[#2E2E2E] bg-[#0E0E0E] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD600] focus:outline-none"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#A3A3A3]">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => setMode('forgot')}
                        className="text-xs text-[#FFD600] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                    className="w-full rounded-lg border border-[#2E2E2E] bg-[#0E0E0E] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD600] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#FFD600] px-4 py-2.5 text-sm font-semibold text-[#080808] hover:bg-[#e6c100] disabled:opacity-60 transition-colors"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                      ? 'Create Account'
                      : 'Request Reset Guidance'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-[#242424]">
              <div className="flex items-start gap-2.5 text-xs text-[#A3A3A3]">
                <KeyRound className="h-4 w-4 text-[#A3A3A3] shrink-0 mt-0.5" />
                <span>
                  Google Sign-In requires connecting Firebase Authentication. Local workspace accounts use salted server-side password hashing.
                </span>
              </div>
              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="mt-3 text-xs text-[#FFD600] hover:underline"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
