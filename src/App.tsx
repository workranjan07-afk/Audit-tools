import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Search,
  Wrench,
  KeyRound,
  FileText,
  Sparkles,
  MessageSquare,
  MapPin,
  Gauge,
  Users,
  CheckSquare,
  Download,
  History,
  Shield,
  Plus,
  Menu,
  X,
  UserCircle,
  Home,
  Presentation,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { AuditFormPanel } from './components/AuditFormPanel';
import { DashboardOverview } from './components/DashboardOverview';
import { SeoAuditModule, TechnicalSeoModule } from './components/SeoTechnicalModules';
import { KeywordsModule, ContentAuditModule } from './components/KeywordsContentModules';
import { GeoModule, AeoModule, LocalSeoModule } from './components/GeoAeoLocalModules';
import { PerformanceModule, CompetitorsModule } from './components/PerformanceCompetitorsModules';
import { RecommendationsModule } from './components/RecommendationsModule';
import { ReportsModule, HistoryModule } from './components/ReportsHistoryModules';
import { AdminModule } from './components/AdminModule';
import { createSampleDemoAudit } from './utils/demoAudit';
import { exportAuditPdf } from './utils/exportReport';
import type {
  AuditInput,
  AuditProgressEvent,
  AuthUser,
  CompetitorComparison,
  CompleteAuditReport,
  RecommendationStatus,
} from './types/audit';

type TabId =
  | 'new_audit'
  | 'overview'
  | 'seo'
  | 'technical'
  | 'keywords'
  | 'content'
  | 'geo'
  | 'aeo'
  | 'local'
  | 'performance'
  | 'competitors'
  | 'recommendations'
  | 'reports'
  | 'history'
  | 'admin';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof LayoutDashboard; requiresReport?: boolean; internalOnly?: boolean }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, requiresReport: true },
  { id: 'new_audit', label: 'New Audit', icon: Plus, internalOnly: true },
  { id: 'seo', label: 'SEO Audit', icon: Search, requiresReport: true },
  { id: 'technical', label: 'Technical SEO', icon: Wrench, requiresReport: true },
  { id: 'keywords', label: 'Keywords', icon: KeyRound, requiresReport: true },
  { id: 'content', label: 'Content & Copy', icon: FileText, requiresReport: true },
  { id: 'geo', label: 'GEO Audit', icon: Sparkles, requiresReport: true },
  { id: 'aeo', label: 'AEO Audit', icon: MessageSquare, requiresReport: true },
  { id: 'local', label: 'Local SEO', icon: MapPin, requiresReport: true },
  { id: 'performance', label: 'Performance', icon: Gauge, requiresReport: true },
  { id: 'competitors', label: 'Competitors', icon: Users, requiresReport: true },
  { id: 'recommendations', label: 'Actions', icon: CheckSquare, requiresReport: true },
  { id: 'reports', label: 'Reports & Export', icon: Download, requiresReport: true },
  { id: 'history', label: 'Audit History', icon: History, internalOnly: true },
  { id: 'admin', label: 'Admin', icon: Shield, internalOnly: true },
];

function storageKeyForOwner(ownerId: string) {
  return `adrush_audit_history_${ownerId}`;
}

export default function App() {
  const [view, setView] = useState<'landing' | 'app'>('landing');
  const [activeTab, setActiveTab] = useState<TabId>('new_audit');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clientMode, setClientMode] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const notify = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  // Auth held strictly in React memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const ownerKey = user?.id || 'guest';

  // Audit history persisted per workspace owner in localStorage
  const [history, setHistory] = useState<CompleteAuditReport[]>(() => {
    try {
      const raw = localStorage.getItem(storageKeyForOwner('guest'));
      return raw ? (JSON.parse(raw) as CompleteAuditReport[]) : [];
    } catch {
      return [];
    }
  });
  const [activeReport, setActiveReport] = useState<CompleteAuditReport | null>(null);
  const [prefillInput, setPrefillInput] = useState<Partial<AuditInput> | undefined>(undefined);

  // Live audit streaming state
  const [runningAudit, setRunningAudit] = useState(false);
  const [progressEvent, setProgressEvent] = useState<AuditProgressEvent | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKeyForOwner(ownerKey));
      const parsed = raw ? (JSON.parse(raw) as CompleteAuditReport[]) : [];
      setHistory(parsed);
    } catch {
      setHistory([]);
    }
  }, [ownerKey]);

  const persistHistory = (updater: CompleteAuditReport[] | ((prev: CompleteAuditReport[]) => CompleteAuditReport[])) => {
    setHistory((prev) => {
      const updated = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(storageKeyForOwner(ownerKey), JSON.stringify(updated.slice(0, 25)));
      } catch {
        // ignore storage quota
      }
      return updated;
    });
  };

  const handleAuthSuccess = (newToken: string, newUser: AuthUser) => {
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network error on logout
      }
    }
    setToken(null);
    setUser(null);
    setAuthModalOpen(false);
    notify('Signed out.');
  };

  const runLiveAudit = async (input: AuditInput) => {
    setClientMode(false);
    setView('app');
    setActiveTab('new_audit');
    setRunningAudit(true);
    setAuditError(null);
    setProgressEvent({
      stage: 'Validating Target Website',
      message: `Checking URL accessibility and preparing crawl for ${input.url}...`,
      completedModules: [],
      progress: 6,
    });

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/audit/stream', {
        method: 'POST',
        headers,
        body: JSON.stringify(input),
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({ error: `Audit request failed (HTTP ${res.status}).` }));
        throw new Error(errJson.error || 'Could not start audit.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          const evt = JSON.parse(jsonStr) as AuditProgressEvent;
          setProgressEvent(evt);
          if (evt.error) {
            throw new Error(evt.error);
          }
          if (evt.report) {
            const finalized = evt.report;
            setActiveReport(finalized);
            persistHistory((prev) => [finalized, ...prev.filter((h) => h.id !== finalized.id)]);
            setActiveTab('overview');
            notify(`Completed audit for ${finalized.crawl.hostname}.`);
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete website audit.';
      setAuditError(msg);
      notify(msg, 'error');
    } finally {
      setRunningAudit(false);
    }
  };

  const handleLoadDemo = () => {
    const demo = createSampleDemoAudit();
    setActiveReport(demo);
    persistHistory((prev) => [demo, ...prev.filter((h) => h.id !== demo.id)]);
    setView('app');
    setActiveTab('overview');
    notify('Loaded sample demo report.');
  };

  const handleUpdateRecStatus = (recId: string, status: RecommendationStatus) => {
    if (!activeReport) return;
    const updatedReport: CompleteAuditReport = {
      ...activeReport,
      recommendations: activeReport.recommendations.map((r) =>
        r.id === recId ? { ...r, status } : r,
      ),
    };
    setActiveReport(updatedReport);
    persistHistory((prev) => prev.map((h) => (h.id === updatedReport.id ? updatedReport : h)));
    notify(`Action marked as ${status.replace('_', ' ')}.`);
  };

  const handleUpdateCompetitors = (comp: CompetitorComparison) => {
    if (!activeReport) return;
    const updatedReport: CompleteAuditReport = {
      ...activeReport,
      competitors: comp,
    };
    setActiveReport(updatedReport);
    persistHistory((prev) => prev.map((h) => (h.id === updatedReport.id ? updatedReport : h)));
    notify('Competitor comparison updated.');
  };

  const handleDeleteAudit = (id: string) => {
    persistHistory((prev) => prev.filter((h) => h.id !== id));
    if (activeReport?.id === id) {
      const next = history.find((h) => h.id !== id) || null;
      setActiveReport(next);
      if (!next) setActiveTab('new_audit');
    }
    notify('Audit deleted.');
  };

  const handleDownloadPdf = () => {
    if (!activeReport) return;
    try {
      exportAuditPdf(activeReport);
      notify('PDF report downloaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'PDF export failed.', 'error');
    }
  };

  const handleNavigate = (tab: TabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => !clientMode || !item.internalOnly);

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          user={user}
          onStartAudit={(input) => runLiveAudit(input)}
          onLoadDemo={handleLoadDemo}
          onOpenAuth={(mode = 'login') => {
            setAuthMode(mode);
            setAuthModalOpen(true);
          }}
          onOpenDashboard={() => {
            const next = activeReport || history[0] || null;
            if (next) setActiveReport(next);
            setActiveTab(next ? 'overview' : 'new_audit');
            setView('app');
          }}
          hasSavedAudits={history.length > 0}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          user={user}
          token={token}
          onAuthSuccess={handleAuthSuccess}
          onLogout={handleLogout}
          initialMode={authMode}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white flex relative">
      <div className="no-print pointer-events-none fixed inset-0 bg-grid-architectural opacity-60" />

      {/* Desktop Sidebar */}
      <aside className="no-print relative z-20 hidden lg:flex w-60 shrink-0 flex-col border-r border-white/[0.08] bg-[#0B0B0B]/95 backdrop-blur-xl sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-white/[0.07]">
          <button type="button" onClick={() => setView('landing')} className="text-left">
            <BrandMark />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const disabled = Boolean(item.requiresReport && !activeReport);
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFD600] text-[#080808] font-bold'
                    : disabled
                      ? 'text-[#4A4A4A] cursor-not-allowed'
                      : 'text-[#A3A3A3] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.07] space-y-1.5">
          {!clientMode && (
            <>
              <button
                type="button"
                onClick={() => setView('landing')}
                className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#A3A3A3] hover:bg-white/[0.05] hover:text-white"
              >
                <Home className="h-4 w-4" />
                Landing Page
              </button>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08]"
              >
                <UserCircle className="h-4 w-4 text-[#FFD600] shrink-0" />
                <span className="truncate">{user ? user.name : 'Sign In / Profile'}</span>
              </button>
            </>
          )}
          {clientMode && (
            <button
              type="button"
              onClick={() => setClientMode(false)}
              className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#FFD600] border border-[#FFD600]/40 hover:bg-[#FFD600]/10"
            >
              <Presentation className="h-3.5 w-3.5" />
              Exit Client View
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0B0B0B] border-r border-white/[0.08] flex flex-col h-full">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <BrandMark compact />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[#A3A3A3] hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const disabled = Boolean(item.requiresReport && !activeReport);
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#FFD600] text-[#080808] font-bold'
                        : disabled
                          ? 'text-[#4A4A4A]'
                          : 'text-[#A3A3A3] hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full rounded-lg bg-white/[0.06] px-3 py-2.5 text-xs text-white font-medium"
              >
                {user ? user.name : 'Sign In / Profile'}
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#080808]/85 backdrop-blur-xl px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#A3A3A3] hover:bg-white/[0.06] hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="truncate text-sm text-[#A3A3A3]">
              <span className="text-white font-medium">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </span>
              {activeReport && activeTab !== 'new_audit' && activeTab !== 'history' && activeTab !== 'admin' && (
                <>
                  <span className="mx-2 text-[#404040]">/</span>
                  <span className="text-[#FFD600] truncate">{activeReport.crawl.hostname}</span>
                </>
              )}
              {clientMode && (
                <span className="ml-3 text-xs text-[#FFD600]">Client Presentation View</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeReport && (
              <button
                type="button"
                onClick={() => setClientMode((v) => !v)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] px-3 py-1.5 text-xs font-medium text-[#D4D4D4] hover:text-white whitespace-nowrap shrink-0"
              >
                <Presentation className="h-3.5 w-3.5 text-[#FFD600]" />
                {clientMode ? 'Workspace' : 'Client View'}
              </button>
            )}
            {activeReport && activeTab !== 'new_audit' && (
              <button
                type="button"
                onClick={() => handleNavigate('reports')}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.06] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-[#FFD600]" />
                Export
              </button>
            )}
            {!clientMode && (
              <button
                type="button"
                onClick={() => {
                  setPrefillInput(undefined);
                  handleNavigate('new_audit');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD600] px-3.5 py-1.5 text-xs font-bold text-[#080808] hover:bg-[#e6c100] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                New Audit
              </button>
            )}
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1380px] w-full mx-auto">
          {activeTab === 'new_audit' && (
            <AuditFormPanel
              initialInput={prefillInput}
              running={runningAudit}
              progressEvent={progressEvent}
              error={auditError}
              onSubmit={runLiveAudit}
              onLoadDemo={handleLoadDemo}
            />
          )}

          {activeTab === 'overview' && activeReport && (
            <DashboardOverview
              report={activeReport}
              history={history}
              clientMode={clientMode}
              onNavigateTab={(tab) => handleNavigate(tab as TabId)}
              onDownloadPdf={handleDownloadPdf}
              onReAudit={() => {
                setPrefillInput(activeReport.input);
                handleNavigate('new_audit');
              }}
              onToggleClientMode={() => setClientMode((v) => !v)}
            />
          )}

          {activeTab === 'seo' && activeReport && <SeoAuditModule report={activeReport} />}
          {activeTab === 'technical' && activeReport && <TechnicalSeoModule report={activeReport} />}
          {activeTab === 'keywords' && activeReport && <KeywordsModule report={activeReport} />}
          {activeTab === 'content' && activeReport && <ContentAuditModule report={activeReport} />}
          {activeTab === 'geo' && activeReport && <GeoModule report={activeReport} />}
          {activeTab === 'aeo' && activeReport && <AeoModule report={activeReport} />}
          {activeTab === 'local' && activeReport && <LocalSeoModule report={activeReport} />}
          {activeTab === 'performance' && activeReport && <PerformanceModule report={activeReport} />}
          {activeTab === 'competitors' && activeReport && (
            <CompetitorsModule report={activeReport} onUpdateCompetitors={handleUpdateCompetitors} />
          )}
          {activeTab === 'recommendations' && activeReport && (
            <RecommendationsModule report={activeReport} onUpdateStatus={handleUpdateRecStatus} />
          )}
          {activeTab === 'reports' && activeReport && <ReportsModule report={activeReport} onNotify={notify} />}
          {activeTab === 'history' && (
            <HistoryModule
              history={history}
              activeId={activeReport?.id || null}
              onSelect={(rep) => {
                setActiveReport(rep);
                handleNavigate('overview');
              }}
              onDelete={handleDeleteAudit}
              onReAudit={(rep) => {
                setPrefillInput(rep.input);
                handleNavigate('new_audit');
              }}
            />
          )}
          {activeTab === 'admin' && (
            <AdminModule
              user={user}
              token={token}
              onUserUpdated={handleAuthSuccess}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Non-blocking Executive Toast */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-5 right-5 z-50 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md animate-view-in ${
            toast.tone === 'error'
              ? 'border-red-500/40 bg-[#1A0E0E]/95 text-red-200'
              : 'border-[#FFD600]/40 bg-[#151515]/95 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        token={token}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        initialMode={authMode}
      />
    </div>
  );
}
