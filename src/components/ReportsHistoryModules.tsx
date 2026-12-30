import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer, Trash2, ArrowUpRight, RefreshCw } from 'lucide-react';
import { exportAuditPdf, exportKeywordsCsv, exportTechnicalChecklistCsv } from '../utils/exportReport';
import type { CompleteAuditReport } from '../types/audit';

export function ReportsModule({
  report,
  onNotify,
}: {
  report: CompleteAuditReport;
  onNotify?: (msg: string, tone?: 'success' | 'error') => void;
}) {
  const runExport = (fn: () => void, label: string) => {
    try {
      fn();
      onNotify?.(`${label} downloaded successfully.`, 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : `Could not export ${label}.`, 'error');
    }
  };

  return (
    <div className="space-y-8 animate-view-in">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Downloadable Reports & Exports</h2>
        <p className="text-sm text-[#A3A3A3] mt-1">
          Export client-ready reports compiled directly from {report.crawl.hostname}’s actual audit measurements.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => runExport(() => exportAuditPdf(report), 'PDF report')}
          className="text-left surface-command rounded-xl p-6 hover:border-[#FFD600] transition-colors space-y-3"
        >
          <FileText className="h-6 w-6 text-[#FFD600]" />
          <div>
            <div className="font-display font-bold text-white">Download PDF Report</div>
            <p className="text-xs text-[#A3A3A3] mt-1">
              Branded executive summary, scorecards, technical checklist, keywords, GEO/AEO, and action plan.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFD600]">
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </div>
        </button>

        <button
          type="button"
          onClick={() => runExport(() => exportKeywordsCsv(report), 'Keywords CSV')}
          className="text-left surface-panel rounded-xl p-6 hover:border-white/[0.2] transition-colors space-y-3"
        >
          <FileSpreadsheet className="h-6 w-6 text-[#22C55E]" />
          <div>
            <div className="font-display font-bold text-white">Keyword Opportunities</div>
            <p className="text-xs text-[#A3A3A3] mt-1">
              {report.ai.keywordOpportunities.length} clustered keywords with intent, relevance, and landing page targets.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </div>
        </button>

        <button
          type="button"
          onClick={() => runExport(() => exportTechnicalChecklistCsv(report), 'Technical SEO CSV')}
          className="text-left surface-panel rounded-xl p-6 hover:border-white/[0.2] transition-colors space-y-3"
        >
          <FileSpreadsheet className="h-6 w-6 text-white" />
          <div>
            <div className="font-display font-bold text-white">Technical SEO Checklist</div>
            <p className="text-xs text-[#A3A3A3] mt-1">
              All {report.technicalChecklist.length} measured checks with statuses, URLs, and remediation notes.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </div>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="text-left surface-panel rounded-xl p-6 hover:border-white/[0.2] transition-colors space-y-3"
        >
          <Printer className="h-6 w-6 text-[#A3A3A3]" />
          <div>
            <div className="font-display font-bold text-white">Print Report</div>
            <p className="text-xs text-[#A3A3A3] mt-1">
              Open a clean printer-friendly summary formatted for stakeholder reviews.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            Print View
          </div>
        </button>
      </div>

      {/* Inline Printable Preview Card */}
      <div className="print-surface surface-command rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="font-display text-xl font-extrabold text-white">
              AD RUSH <span className="text-[#FFD600] font-normal text-sm ml-2">Audit Summary</span>
            </div>
            <div className="text-xs text-[#A3A3A3] mt-1">
              {report.crawl.finalUrl} · {new Date(report.createdAt).toLocaleString()}
              {report.isDemo ? ' · DEMO SAMPLE' : ''}
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-3xl font-bold text-[#FFD600] tabular-nums">
              {report.scores.overall} / 100
            </div>
            <div className="text-xs text-[#A3A3A3]">Overall Digital Marketing Score</div>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#D4D4D4]">{report.ai.executiveSummary}</p>

        <div className="grid gap-3 sm:grid-cols-4 text-xs">
          {Object.values(report.scoresMeta).map((m) => (
            <div key={m.label} className="rounded-lg bg-[#0A0A0A] border border-white/[0.07] p-3">
              <div className="text-[#A3A3A3]">{m.label}</div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                {m.score !== null ? `${m.score}/100` : 'N/A'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface HistoryModuleProps {
  history: CompleteAuditReport[];
  activeId: string | null;
  onSelect: (report: CompleteAuditReport) => void;
  onDelete: (id: string) => void;
  onReAudit: (report: CompleteAuditReport) => void;
}

export function HistoryModule({ history, activeId, onSelect, onDelete, onReAudit }: HistoryModuleProps) {
  const [domainFilter, setDomainFilter] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const now = Date.now();
  const filtered = history.filter((item) => {
    const matchesDomain =
      !domainFilter.trim() ||
      item.crawl.hostname.toLowerCase().includes(domainFilter.toLowerCase()) ||
      (item.input.businessName || '').toLowerCase().includes(domainFilter.toLowerCase());
    if (!matchesDomain) return false;
    if (dateFilter === 'all') return true;
    const ageMs = now - new Date(item.createdAt).getTime();
    return dateFilter === '7d' ? ageMs <= 7 * 86_400_000 : ageMs <= 30 * 86_400_000;
  });

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const compareA = compareIds[0] ? history.find((h) => h.id === compareIds[0]) : undefined;
  const compareB = compareIds[1] ? history.find((h) => h.id === compareIds[1]) : undefined;

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Audit History & Comparison</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Reopen past audits, select any two records to compare score deltas, or re-run a fresh audit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | '7d' | '30d')}
            className="rounded-lg border border-white/[0.1] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#FFD600] focus:outline-none"
          >
            <option value="all">All dates</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <input
            type="text"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            placeholder="Filter by website..."
            className="rounded-lg border border-white/[0.1] bg-[#121212] px-3.5 py-2 text-xs text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none w-full sm:w-52"
          />
        </div>
      </div>

      {/* Comparison view when 2 audits selected */}
      {compareA && compareB && (
        <div className="rounded-xl border border-[#FFD600]/40 bg-[#141414] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">
              Side-by-Side Score Comparison
            </h3>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-[#A3A3A3] hover:text-white"
            >
              Clear comparison
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#242424] text-[#A3A3A3]">
                <tr>
                  <th className="py-2 pr-4 font-medium">Module</th>
                  <th className="py-2 px-4 font-medium text-right">{compareA.crawl.hostname} ({new Date(compareA.createdAt).toLocaleDateString()})</th>
                  <th className="py-2 px-4 font-medium text-right">{compareB.crawl.hostname} ({new Date(compareB.createdAt).toLocaleDateString()})</th>
                  <th className="py-2 pl-4 font-medium text-right">Delta (B − A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222222]">
                {(['overall', 'seo', 'technical', 'content', 'geo', 'aeo', 'local', 'performance'] as const).map((k) => {
                  const a = compareA.scores[k];
                  const b = compareB.scores[k];
                  const diff = a !== null && b !== null ? b - a : null;
                  return (
                    <tr key={k}>
                      <td className="py-2.5 pr-4 capitalize text-white font-medium">{k}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#D4D4D4]">{a ?? '—'}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#D4D4D4]">{b ?? '—'}</td>
                      <td
                        className={`py-2.5 pl-4 text-right font-mono tabular-nums font-semibold ${
                          diff === null ? 'text-[#737373]' : diff > 0 ? 'text-[#22C55E]' : diff < 0 ? 'text-red-400' : 'text-[#A3A3A3]'
                        }`}
                      >
                        {diff === null ? '—' : diff > 0 ? `+${diff}` : String(diff)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-10 text-center text-sm text-[#A3A3A3]">
          No saved audits found. Run a live website audit to build your growth history.
        </div>
      ) : (
        <div className="rounded-xl border border-[#242424] bg-[#141414] divide-y divide-[#222222]">
          {filtered.map((item) => {
            const isSelected = compareIds.includes(item.id);
            const isActive = item.id === activeId;
            return (
              <div
                key={item.id}
                className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isActive ? 'bg-[#FFD600]/5' : 'hover:bg-[#1A1A1A]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A3A3A3]">
                    <span className="font-mono text-[#FFD600] font-semibold tabular-nums">
                      Score {item.scores.overall}/100
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    {item.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#FFD600]">Demo Sample</span>
                      </>
                    )}
                  </div>
                  <div className="font-display font-bold text-white text-base">
                    {item.input.businessName || item.crawl.hostname}
                  </div>
                  <div className="text-xs text-[#737373]">{item.crawl.finalUrl}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'border-[#FFD600] bg-[#FFD600]/15 text-[#FFD600]'
                        : 'border-[#333333] text-[#D4D4D4] hover:text-white'
                    }`}
                  >
                    {isSelected ? 'Selected' : 'Compare'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#FFD600] px-3 py-1.5 text-xs font-bold text-[#080808] hover:bg-[#e6c100] whitespace-nowrap shrink-0"
                  >
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReAudit(item)}
                    className="rounded-lg border border-[#333333] p-1.5 text-[#A3A3A3] hover:text-white"
                    title="Re-run fresh audit"
                    aria-label="Re-run fresh audit"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="rounded-lg border border-[#333333] p-1.5 text-[#A3A3A3] hover:text-red-400"
                    title="Delete audit"
                    aria-label="Delete audit"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
