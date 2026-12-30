import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from 'recharts';
import { ArrowRight, AlertTriangle, Info, Download, RefreshCw, Presentation } from 'lucide-react';
import { ScoreRing, getScoreColor } from './ScoreRing';
import type { CompleteAuditReport } from '../types/audit';

interface DashboardOverviewProps {
  report: CompleteAuditReport;
  history: CompleteAuditReport[];
  clientMode: boolean;
  onNavigateTab: (tab: string) => void;
  onDownloadPdf: () => void;
  onReAudit: () => void;
  onToggleClientMode: () => void;
}

function getExecutiveGrade(score: number): { grade: string; label: string; color: string } {
  if (score >= 85) return { grade: 'A', label: 'Market Leader Ready', color: 'text-[#22C55E]' };
  if (score >= 70) return { grade: 'B', label: 'Competitive Foundation', color: 'text-[#FFD600]' };
  if (score >= 55) return { grade: 'C', label: 'Clear Growth Gaps', color: 'text-[#F59E0B]' };
  return { grade: 'D', label: 'Priority Fixes Needed', color: 'text-[#EF4444]' };
}

export function DashboardOverview({
  report,
  history,
  clientMode,
  onNavigateTab,
  onDownloadPdf,
  onReAudit,
  onToggleClientMode,
}: DashboardOverviewProps) {
  const passedChecks = report.technicalChecklist.filter((c) => c.status === 'passed').length;
  const warningChecks = report.technicalChecklist.filter((c) => c.status === 'needs_improvement').length;
  const criticalChecks = report.technicalChecklist.filter((c) => c.status === 'critical').length;
  const openOpportunities = report.recommendations.filter((r) => r.status !== 'completed').length;
  const gradeMeta = getExecutiveGrade(report.scores.overall);

  const moduleScoreData = [
    { name: 'SEO', score: report.scores.seo },
    { name: 'Technical', score: report.scores.technical },
    { name: 'Content', score: report.scores.content },
    { name: 'GEO', score: report.scores.geo },
    { name: 'AEO', score: report.scores.aeo },
    { name: 'Local', score: report.scores.local },
    ...(report.scores.performance !== null ? [{ name: 'Speed', score: report.scores.performance }] : []),
  ];

  const severityData = [
    { name: 'Passed', value: passedChecks, color: '#22C55E' },
    { name: 'Needs Improvement', value: warningChecks, color: '#FFD600' },
    { name: 'Critical', value: criticalChecks, color: '#EF4444' },
  ].filter((d) => d.value > 0);

  const perfCompareData = [
    {
      metric: 'Performance',
      mobile: report.pageSpeed.mobile.scores.performance ?? 0,
      desktop: report.pageSpeed.desktop.scores.performance ?? 0,
    },
    {
      metric: 'Accessibility',
      mobile: report.pageSpeed.mobile.scores.accessibility ?? 0,
      desktop: report.pageSpeed.desktop.scores.accessibility ?? 0,
    },
    {
      metric: 'Best Practices',
      mobile: report.pageSpeed.mobile.scores.bestPractices ?? 0,
      desktop: report.pageSpeed.desktop.scores.bestPractices ?? 0,
    },
    {
      metric: 'SEO',
      mobile: report.pageSpeed.mobile.scores.seo ?? 0,
      desktop: report.pageSpeed.desktop.scores.seo ?? 0,
    },
  ];

  const trendHistory = [...history]
    .filter((h) => h.crawl.hostname === report.crawl.hostname || history.length <= 6)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-8)
    .map((h) => ({
      date: new Date(h.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      overall: h.scores.overall,
      seo: h.scores.seo,
      technical: h.scores.technical,
    }));

  const scoreCards = [
    { key: 'seo', targetTab: 'seo' },
    { key: 'technical', targetTab: 'technical' },
    { key: 'content', targetTab: 'content' },
    { key: 'geo', targetTab: 'geo' },
    { key: 'aeo', targetTab: 'aeo' },
    { key: 'local', targetTab: 'local' },
    { key: 'performance', targetTab: 'performance' },
  ];

  return (
    <div className="space-y-8 animate-view-in">
      {report.isDemo && (
        <div className="flex items-start gap-3 rounded-xl border border-[#FFD600]/40 bg-[#FFD600]/10 px-4 py-3 text-sm text-[#FFD600]">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Viewing clearly labelled <strong>sample demo data</strong>. Click <strong>New Audit</strong> to crawl and analyse a live client website.
          </span>
        </div>
      )}

      {/* Futuristic Executive Command Hero */}
      <div className="surface-command rounded-xl p-6 sm:p-8 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full opacity-20 blur-3xl"
          style={{ background: '#FFD600' }}
        />

        <div className="relative grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-3 flex flex-col items-center justify-center lg:border-r border-white/[0.08] lg:pr-6">
            <ScoreRing score={report.scores.overall} size={146} strokeWidth={11} label="Overall Growth Score" />
            <div className="mt-3 text-center">
              <span className={`font-mono text-sm font-bold ${gradeMeta.color}`}>
                Grade {gradeMeta.grade}
              </span>
              <span className="text-xs text-[#A3A3A3]"> · {gradeMeta.label}</span>
            </div>
          </div>

          <div className="lg:col-span-9 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#A3A3A3]">
                  <span className="text-[#FFD600] font-medium">{report.crawl.hostname}</span>
                  <span aria-hidden="true">·</span>
                  <span>{report.input.industry}</span>
                  <span aria-hidden="true">·</span>
                  <span>{report.crawl.pagesCrawled} page(s) crawled</span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleClientMode}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      clientMode
                        ? 'border-[#FFD600] bg-[#FFD600]/15 text-[#FFD600]'
                        : 'border-white/[0.14] text-[#D4D4D4] hover:text-white'
                    }`}
                  >
                    <Presentation className="h-3.5 w-3.5" />
                    {clientMode ? 'Exit Client View' : 'Client View'}
                  </button>
                  <button
                    type="button"
                    onClick={onReAudit}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] px-3 py-1.5 text-xs font-medium text-[#D4D4D4] hover:text-white whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Re-Audit
                  </button>
                  <button
                    type="button"
                    onClick={onDownloadPdf}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD600] px-3.5 py-1.5 text-xs font-bold text-[#080808] hover:bg-[#e6c100] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF Report
                  </button>
                </div>
              </div>

              <h2 className="mt-3 font-display text-2xl font-bold text-white">
                Executive Growth Overview
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#D4D4D4] max-w-3xl">
                {report.ai.executiveSummary}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/[0.08]">
              <div>
                <div className="text-xs text-[#A3A3A3]">Critical Issues</div>
                <div className="font-mono text-2xl font-semibold text-red-400 tabular-nums mt-0.5">{criticalChecks}</div>
              </div>
              <div>
                <div className="text-xs text-[#A3A3A3]">Warnings</div>
                <div className="font-mono text-2xl font-semibold text-[#FFD600] tabular-nums mt-0.5">{warningChecks}</div>
              </div>
              <div>
                <div className="text-xs text-[#A3A3A3]">Passed Checks</div>
                <div className="font-mono text-2xl font-semibold text-[#22C55E] tabular-nums mt-0.5">{passedChecks}</div>
              </div>
              <div>
                <div className="text-xs text-[#A3A3A3]">Open Opportunities</div>
                <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-0.5">{openOpportunities}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Individual Module Scores Grid */}
      <div>
        <h3 className="font-display text-lg font-bold text-white mb-4">Audit Module Scorecard</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {scoreCards.map(({ key, targetTab }) => {
            const meta = report.scoresMeta[key];
            if (!meta) return null;
            const style = getScoreColor(meta.score);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onNavigateTab(targetTab)}
                className="text-left surface-panel rounded-xl p-5 hover:border-[#FFD600]/40 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{meta.label}</div>
                    <div className="text-[11px] text-[#737373] mt-0.5">{meta.dataSource}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-2xl font-bold text-white tabular-nums leading-none">
                      {meta.score === null ? '—' : meta.score}
                    </div>
                    <div className={`text-[11px] font-medium mt-1 ${style.textClass}`}>{style.label}</div>
                  </div>
                </div>
                <div>
                  <div className="h-1.5 w-full rounded-full bg-[#242424] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${meta.score ?? 0}%`,
                        backgroundColor: meta.score === null ? '#3f3f3f' : style.stroke,
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-[#A3A3A3] line-clamp-2">{meta.explanation}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Futuristic Analytics Row: Radar Footprint + Bar Distribution + Severity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 surface-panel rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-white">Growth Footprint Radar</h3>
          <p className="text-xs text-[#A3A3A3] mt-0.5">Balance across evaluated channels</p>
          <div className="mt-4 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={moduleScoreData}>
                <PolarGrid stroke="#2C2C2C" />
                <PolarAngleAxis dataKey="name" tick={{ fill: '#A3A3A3', fontSize: 11 }} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#FFD600"
                  strokeWidth={2}
                  fill="#FFD600"
                  fillOpacity={0.22}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', borderRadius: 8, color: '#fff', fontSize: 12 }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 surface-panel rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-white">Audit Score Distribution</h3>
          <p className="text-xs text-[#A3A3A3] mt-0.5">Channel performance benchmark (0–100)</p>
          <div className="mt-4 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moduleScoreData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#242424" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#A3A3A3', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#737373', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', borderRadius: 8, color: '#fff', fontSize: 12 }}
                />
                <Bar dataKey="score" fill="#FFD600" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 surface-panel rounded-xl p-6 flex flex-col">
          <h3 className="font-display text-base font-bold text-white">Issue Severity</h3>
          <p className="text-xs text-[#A3A3A3] mt-0.5">{report.technicalChecklist.length} measured checks</p>
          <div className="mt-3 flex-1 min-h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={severityData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3}>
                  {severityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', borderRadius: 8, color: '#fff', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            {severityData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-[#D4D4D4]">
                <span className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-xs" style={{ backgroundColor: d.color }} />
                  {d.name}
                </span>
                <strong className="font-mono tabular-nums">{d.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Performance Comparison + Top 5 Recommended Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 surface-panel rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-white">Mobile vs Desktop Lighthouse</h3>
              <p className="text-xs text-[#A3A3A3] mt-0.5">Google PageSpeed Insights live comparison</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('performance')}
              className="text-xs font-medium text-[#FFD600] hover:underline"
            >
              Details
            </button>
          </div>

          {report.pageSpeed.mobile.available || report.pageSpeed.desktop.available ? (
            <div className="mt-5 h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perfCompareData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#242424" vertical={false} />
                  <XAxis dataKey="metric" tick={{ fill: '#A3A3A3', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#737373', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', borderRadius: 8, color: '#fff', fontSize: 12 }}
                  />
                  <Bar dataKey="mobile" name="Mobile" fill="#FFD600" radius={[3, 3, 0, 0]} maxBarSize={24} />
                  <Bar dataKey="desktop" name="Desktop" fill="#E5E5E5" radius={[3, 3, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-white/[0.08] bg-[#0B0B0B] p-5 text-sm text-[#A3A3A3]">
              PageSpeed Insights data was unavailable for this run ({report.pageSpeed.mobile.errorMessage || 'API rate limit'}). Configure <span className="font-mono text-white">PAGESPEED_API_KEY</span> in Secrets for dedicated quota.
            </div>
          )}
        </div>

        <div className="lg:col-span-6 surface-panel rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-white">Top 5 Recommended Actions</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('recommendations')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#FFD600] hover:underline"
            >
              Action Centre
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {report.recommendations.slice(0, 5).map((rec, i) => (
              <div key={rec.id} className="py-3 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="font-mono text-xs text-[#737373] mt-0.5 tabular-nums">0{i + 1}</span>
                  <div>
                    <div className="text-sm font-medium text-white">{rec.title}</div>
                    <div className="text-xs text-[#A3A3A3] mt-0.5">{rec.module} · {rec.difficulty}</div>
                  </div>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                    rec.priority === 'critical'
                      ? 'text-red-400'
                      : rec.priority === 'high'
                        ? 'text-[#FFD600]'
                        : 'text-[#A3A3A3]'
                  }`}
                >
                  {rec.priority.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Progress Over Time */}
      {trendHistory.length >= 2 && (
        <div className="surface-panel rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-white">Audit Progress Over Time</h3>
          <p className="text-xs text-[#A3A3A3] mt-0.5">Score trend across recent saved audits</p>
          <div className="mt-5 h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendHistory} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#242424" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#A3A3A3', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#737373', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', borderRadius: 8, color: '#fff', fontSize: 12 }}
                />
                <Line type="monotone" dataKey="overall" name="Overall" stroke="#FFD600" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="seo" name="SEO" stroke="#22C55E" strokeWidth={2} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="technical" name="Technical" stroke="#D4D4D4" strokeWidth={1.5} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Transparency: Unavailable Third-Party Metrics */}
      {report.unavailableMetrics.length > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#101010] p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle className="h-4 w-4 text-[#FFD600]" />
            Metrics Requiring Third-Party Integrations (Not Fabricated)
          </div>
          <ul className="mt-3 space-y-1.5 text-xs text-[#A3A3A3] list-disc list-inside">
            {report.unavailableMetrics.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
