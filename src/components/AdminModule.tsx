import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { AdminDashboardData, AuthUser } from '../types/audit';

interface AdminModuleProps {
  user: AuthUser | null;
  token: string | null;
  onUserUpdated: (token: string, user: AuthUser) => void;
  onOpenAuth: () => void;
}

export function AdminModule({ user, token, onUserUpdated, onOpenAuth }: AdminModuleProps) {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [passcode, setPasscode] = useState('');
  const [envConfigured, setEnvConfigured] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      const json = await res.json();
      setEnvConfigured(Boolean(json.envPasscodeConfigured));
      setClaimed(Boolean(json.adminClaimed));
    } catch {
      // ignore
    }
  }, []);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Access denied.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadStatus();
    if (user?.role === 'admin' && token) {
      loadOverview();
    }
  }, [user?.role, token, loadStatus, loadOverview]);

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ passcode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Admin verification failed.');
      onUserUpdated(token, json.user);
      setNotice('Administrator privileges enabled.');
      setPasscode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleUserPatch = async (userId: string, body: { plan?: 'Free' | 'Growth' | 'Agency'; role?: 'user' | 'admin' }) => {
    if (!token) return;
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    if (res.ok) loadOverview();
  };

  const handleSettingsPatch = async (patch: { maxPagesPerCrawl?: number; rateLimitPerMinute?: number; allowGuestAudits?: boolean }) => {
    if (!token) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) loadOverview();
  };

  if (!user || !token) {
    return (
      <div className="mx-auto max-w-lg surface-command rounded-xl p-8 text-center space-y-4 animate-view-in">
        <ShieldCheck className="h-8 w-8 text-[#FFD600] mx-auto" />
        <h2 className="font-display text-xl font-bold text-white">Administrator Access Required</h2>
        <p className="text-sm text-[#A3A3A3]">
          Sign in to an account first to verify administrator privileges and inspect workspace usage statistics.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="rounded-lg bg-[#FFD600] px-5 py-2.5 text-sm font-bold text-[#080808] hover:bg-[#e6c100]"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg surface-command rounded-xl p-8 space-y-4 animate-view-in">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-[#FFD600]" />
          <h2 className="font-display text-xl font-bold text-white">Claim or Verify Admin Access</h2>
        </div>
        <p className="text-sm text-[#A3A3A3]">
          {envConfigured
            ? 'Enter the server ADMIN_PASSCODE configured in Secrets to access the administrator console.'
            : claimed
              ? 'An administrator has already claimed this runtime workspace. Configure ADMIN_PASSCODE in Secrets to grant additional access.'
              : 'No ADMIN_PASSCODE is configured yet. Claim initial administrator access for this preview session (before sharing broadly, set ADMIN_PASSCODE in Secrets).'}
        </p>

        {error && <p className="text-xs text-red-400">{error}</p>}
        {notice && <p className="text-xs text-[#22C55E]">{notice}</p>}

        <form onSubmit={handleClaimAdmin} className="space-y-3">
          {envConfigured && (
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter ADMIN_PASSCODE"
              className="w-full rounded-lg border border-white/[0.12] bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD600] focus:outline-none"
            />
          )}
          <button
            type="submit"
            disabled={loading || (!envConfigured && claimed)}
            className="rounded-lg bg-[#FFD600] px-5 py-2.5 text-sm font-bold text-[#080808] hover:bg-[#e6c100] disabled:opacity-50"
          >
            {loading ? 'Verifying...' : envConfigured ? 'Verify Admin Passcode' : 'Claim Initial Admin Access'}
          </button>
        </form>
      </div>
    );
  }

  const usageChart = data
    ? [
        { metric: 'Audits', count: data.totalAudits },
        { metric: 'API Req', count: data.apiCallsToday },
        { metric: 'Gemini', count: data.geminiCalls },
        { metric: 'PageSpeed', count: data.pageSpeedCalls },
      ]
    : [];

  return (
    <div className="space-y-8 animate-view-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Admin Console</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Role-protected usage metrics, user plan management, API status, and error log.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.06]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Registered Users', val: data.totalUsers },
              { label: 'Active Sessions', val: data.activeUsers },
              { label: 'Audits Performed', val: data.totalAudits },
              { label: 'API Requests', val: data.apiCallsToday },
            ].map((stat) => (
              <div key={stat.label} className="surface-panel rounded-xl p-5">
                <div className="text-xs text-[#A3A3A3]">{stat.label}</div>
                <div className="font-mono text-3xl font-bold text-white tabular-nums mt-1">{stat.val}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Settings */}
            <div className="lg:col-span-5 surface-panel rounded-xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Application Settings</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-[#D4D4D4]">Gemini API configured</span>
                  <span className={data.settings.geminiConfigured ? 'text-[#22C55E] font-medium' : 'text-red-400 font-medium'}>
                    {data.settings.geminiConfigured ? 'Yes' : 'Missing'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-[#D4D4D4]">PageSpeed API Key</span>
                  <span className={data.settings.pageSpeedConfigured ? 'text-[#22C55E] font-medium' : 'text-[#FFD600] font-medium'}>
                    {data.settings.pageSpeedConfigured ? 'Dedicated Key' : 'Public Quota'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-[#D4D4D4]">Max Pages per Crawl</span>
                  <select
                    value={data.settings.maxPagesPerCrawl}
                    onChange={(e) => handleSettingsPatch({ maxPagesPerCrawl: Number(e.target.value) })}
                    className="rounded-md border border-white/[0.12] bg-[#0B0B0B] px-2.5 py-1 text-xs text-white font-mono"
                  >
                    {[3, 5, 8, 10].map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-[#D4D4D4]">Rate Limit / Minute</span>
                  <select
                    value={data.settings.rateLimitPerMinute}
                    onChange={(e) => handleSettingsPatch({ rateLimitPerMinute: Number(e.target.value) })}
                    className="rounded-md border border-white/[0.12] bg-[#0B0B0B] px-2.5 py-1 text-xs text-white font-mono"
                  >
                    {[6, 12, 20, 30, 60].map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#D4D4D4]">Allow Guest Audits</span>
                  <button
                    type="button"
                    onClick={() => handleSettingsPatch({ allowGuestAudits: !data.settings.allowGuestAudits })}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      data.settings.allowGuestAudits ? 'bg-[#FFD600] text-[#080808]' : 'bg-[#262626] text-[#A3A3A3]'
                    }`}
                  >
                    {data.settings.allowGuestAudits ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            </div>

            {/* API Usage Chart & Errors */}
            <div className="lg:col-span-7 surface-panel rounded-xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Runtime API Usage</h3>
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={usageChart} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#242424" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fill: '#A3A3A3', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#737373', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', borderRadius: 8, color: '#fff', fontSize: 12 }}
                    />
                    <Bar dataKey="count" fill="#FFD600" radius={[4, 4, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 max-h-36 overflow-y-auto pt-2 border-t border-white/[0.06]">
                <div className="text-xs font-medium text-[#A3A3A3]">Recent Server Errors</div>
                {data.systemErrors.length === 0 ? (
                  <p className="text-xs text-[#737373]">No server errors recorded.</p>
                ) : (
                  data.systemErrors.map((err, i) => (
                    <div key={i} className="text-xs rounded-lg bg-[#0A0A0A] border border-white/[0.07] p-2.5">
                      <div className="text-red-400 font-medium">{err.route}</div>
                      <div className="text-[#A3A3A3] mt-0.5">{err.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Users Table */}
          <div className="surface-panel rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] font-display text-base font-bold text-white">
              Users, Roles & Plan Management
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-[#A3A3A3]">
                  <tr>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-6 py-3 text-white font-medium">{u.name}</td>
                      <td className="px-4 py-3 text-[#A3A3A3]">{u.email}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={(e) => handleUserPatch(u.id, { role: e.target.value as 'user' | 'admin' })}
                          className="rounded-md border border-white/[0.12] bg-[#0B0B0B] px-2.5 py-1 text-xs text-white capitalize"
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.plan}
                          onChange={(e) => handleUserPatch(u.id, { plan: e.target.value as 'Free' | 'Growth' | 'Agency' })}
                          className="rounded-md border border-white/[0.12] bg-[#0B0B0B] px-2.5 py-1 text-xs text-white"
                        >
                          <option value="Free">Free</option>
                          <option value="Growth">Growth</option>
                          <option value="Agency">Agency</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
