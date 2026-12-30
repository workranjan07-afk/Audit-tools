import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { ScoreRing } from './ScoreRing';
import type { CompetitorComparison, CompleteAuditReport, PageSpeedMetrics } from '../types/audit';

function vitalTone(val: number | null, goodMax: number, warnMax: number): { text: string; cls: string } {
  if (val === null) return { text: 'N/A', cls: 'text-[#737373]' };
  if (val <= goodMax) return { text: 'Good', cls: 'text-[#22C55E]' };
  if (val <= warnMax) return { text: 'Needs Work', cls: 'text-[#FFD600]' };
  return { text: 'Poor', cls: 'text-red-400' };
}

function StrategyPanel({ data }: { data: PageSpeedMetrics }) {
  const title = data.strategy === 'mobile' ? 'Mobile Performance' : 'Desktop Performance';
  const vitals = [
    { name: 'LCP', val: data.coreWebVitals.lcpDisplay, status: vitalTone(data.coreWebVitals.lcpMs, 2500, 4000) },
    { name: 'INP', val: data.coreWebVitals.inpDisplay, status: vitalTone(data.coreWebVitals.inpMs, 200, 500) },
    { name: 'CLS', val: data.coreWebVitals.clsDisplay, status: vitalTone(data.coreWebVitals.cls, 0.1, 0.25) },
    { name: 'FCP', val: data.coreWebVitals.fcpDisplay, status: vitalTone(data.coreWebVitals.fcpMs, 1800, 3000) },
    { name: 'Speed Index', val: data.coreWebVitals.siDisplay, status: vitalTone(data.coreWebVitals.siMs, 3400, 5800) },
    { name: 'TTFB', val: data.coreWebVitals.ttfbDisplay, status: vitalTone(data.coreWebVitals.ttfbMs, 800, 1800) },
  ];

  return (
    <div className="surface-panel rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-white">{title}</h3>
          <p className="text-xs text-[#A3A3A3]">Google PageSpeed Insights v5</p>
        </div>
        <ScoreRing score={data.scores.performance} size={88} strokeWidth={8} />
      </div>

      {!data.available ? (
        <div className="rounded-lg border border-white/[0.08] bg-[#0B0B0B] p-4 text-sm text-[#A3A3A3]">
          Live {data.strategy} data unavailable: {data.errorMessage || 'Unable to fetch report.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Accessibility', val: data.scores.accessibility },
              { label: 'Best Practices', val: data.scores.bestPractices },
              { label: 'SEO', val: data.scores.seo },
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-[#0A0A0A] border border-white/[0.07] py-3">
                <div className="font-mono text-xl font-semibold text-white tabular-nums">{s.val ?? '—'}</div>
                <div className="text-[11px] text-[#A3A3A3] mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-white/[0.06]">
            {vitals.map((m) => (
              <div key={m.name} className="rounded-lg bg-[#0A0A0A] border border-white/[0.07] p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#737373]">{m.name}</span>
                  <span className={`font-medium ${m.status.cls}`}>{m.status.text}</span>
                </div>
                <div className="font-mono text-sm font-medium text-white tabular-nums mt-1">{m.val}</div>
              </div>
            ))}
          </div>

          {data.bottlenecks.length > 0 && (
            <div className="pt-2 border-t border-white/[0.06]">
              <div className="text-xs font-medium text-[#FFD600] mb-2">Major Bottlenecks</div>
              <div className="divide-y divide-white/[0.06]">
                {data.bottlenecks.map((b) => (
                  <div key={b.title} className="py-2.5 flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm text-white font-medium">{b.title}</div>
                      {b.description && <p className="text-xs text-[#A3A3A3] mt-0.5 line-clamp-2">{b.description}</p>}
                    </div>
                    {b.displayValue && (
                      <span className="font-mono text-[11px] text-[#FFD600] whitespace-nowrap shrink-0">
                        {b.displayValue}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function PerformanceModule({ report }: { report: CompleteAuditReport }) {
  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Website Performance & Core Web Vitals</h2>
        <p className="text-sm text-[#A3A3A3] mt-1">
          Mobile and desktop Lighthouse measurements fetched directly from Google PageSpeed Insights.
        </p>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <StrategyPanel data={report.pageSpeed.mobile} />
        <StrategyPanel data={report.pageSpeed.desktop} />
      </div>
    </div>
  );
}

interface CompetitorsModuleProps {
  report: CompleteAuditReport;
  onUpdateCompetitors: (comp: CompetitorComparison) => void;
}

export function CompetitorsModule({ report, onUpdateCompetitors }: CompetitorsModuleProps) {
  const [urls, setUrls] = useState<string[]>(report.input.competitors || []);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUrls(report.input.competitors || []);
    setDraft('');
    setError(null);
  }, [report.id]);

  const addUrl = () => {
    const cleaned = draft.trim();
    if (!cleaned || !cleaned.includes('.') || urls.length >= 3) return;
    if (!urls.includes(cleaned)) setUrls([...urls, cleaned]);
    setDraft('');
  };

  const runComparison = async (e: FormEvent) => {
    e.preventDefault();
    if (urls.length === 0) {
      setError('Add at least 1 competitor website URL (up to 3).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const home = report.crawl.pages[0];
      const res = await fetch('/api/audit/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primaryUrl: home.finalUrl,
          primaryTitle: home.title,
          primaryWordCount: home.wordCount,
          primarySchema: home.schemaTypes,
          competitors: urls,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Competitor comparison failed.');
      onUpdateCompetitors(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze competitors.');
    } finally {
      setLoading(false);
    }
  };

  const comp = report.competitors;
  const home = report.crawl.pages[0];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Competitor Analysis</h2>
        <p className="text-sm text-[#A3A3A3] mt-1">
          Crawl up to 3 accessible competitor websites to compare content structure, technical signals, and CTAs. Traffic and rankings are never invented.
        </p>
      </div>

      <form onSubmit={runComparison} className="rounded-xl border border-[#242424] bg-[#141414] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addUrl();
              }
            }}
            disabled={urls.length >= 3}
            placeholder="https://competitor-site.com"
            className="flex-1 rounded-lg border border-[#2E2E2E] bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={addUrl}
            disabled={urls.length >= 3}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#333333] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#222222] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add URL ({urls.length}/3)
          </button>
          <button
            type="submit"
            disabled={loading || urls.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFD600] px-5 py-2.5 text-xs font-bold text-[#080808] hover:bg-[#e6c100] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? 'Analyzing...' : 'Compare Competitors'}
          </button>
        </div>

        {urls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {urls.map((u) => (
              <div
                key={u}
                className="inline-flex items-center gap-2 rounded-md border border-[#2C2C2C] bg-[#0D0D0D] px-3 py-1.5 text-xs text-[#D4D4D4]"
              >
                <span>{u}</span>
                <button
                  type="button"
                  onClick={() => setUrls(urls.filter((x) => x !== u))}
                  className="text-[#737373] hover:text-red-400"
                  aria-label={`Remove ${u}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        {error && <p className="text-xs text-red-400">{error}</p>}
      </form>

      {comp && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#242424] bg-[#141414] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#242424] font-display text-base font-bold text-white">
              Side-by-Side Technical & Content Signals
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#242424] text-[#A3A3A3]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Website</th>
                    <th className="px-4 py-3 font-medium text-right">Words</th>
                    <th className="px-4 py-3 font-medium text-right">Speed</th>
                    <th className="px-4 py-3 font-medium text-right">CTAs</th>
                    <th className="px-4 py-3 font-medium text-right">Missing Alt</th>
                    <th className="px-4 py-3 font-medium">Schema</th>
                    <th className="px-4 py-3 font-medium">Robots / Sitemap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222]">
                  <tr className="bg-[#FFD600]/5">
                    <td className="px-5 py-3 font-semibold text-[#FFD600]">
                      {report.crawl.hostname} (You)
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white">{home.wordCount}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white">{home.responseTimeMs} ms</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white">{home.ctaCount}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white">{home.imagesMissingAlt}</td>
                    <td className="px-4 py-3 text-[#D4D4D4]">{home.schemaTypes.join(', ') || 'None'}</td>
                    <td className="px-4 py-3 text-[#D4D4D4]">
                      {report.crawl.robots.found ? 'Yes' : 'No'} / {report.crawl.sitemap.found ? 'Yes' : 'No'}
                    </td>
                  </tr>
                  {comp.competitors.map((c) => (
                    <tr key={c.url} className="hover:bg-[#1B1B1B]">
                      <td className="px-5 py-3 font-medium text-white">
                        {c.hostname}
                        {!c.accessible && (
                          <div className="text-[11px] text-red-400 mt-0.5">{c.errorMessage || 'Inaccessible'}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D4D4D4]">
                        {c.accessible ? c.wordCount : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D4D4D4]">
                        {c.accessible ? `${c.responseTimeMs} ms` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D4D4D4]">
                        {c.accessible ? c.ctaCount : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D4D4D4]">
                        {c.accessible ? c.imagesMissingAlt : '—'}
                      </td>
                      <td className="px-4 py-3 text-[#A3A3A3]">
                        {c.accessible ? c.schemaTypes.join(', ') || 'None' : '—'}
                      </td>
                      <td className="px-4 py-3 text-[#A3A3A3]">
                        {c.accessible ? `${c.hasRobots ? 'Yes' : 'No'} / ${c.hasSitemap ? 'Yes' : 'No'}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
              <h3 className="font-display text-base font-bold text-white">Positioning Summary</h3>
              <p className="mt-2 text-sm text-[#D4D4D4] leading-relaxed">{comp.positioningSummary}</p>
              <p className="mt-3 text-xs text-[#A3A3A3]">{comp.technicalComparisonSummary}</p>
            </div>
            <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
              <h3 className="font-display text-base font-bold text-white">Content & Keyword Gaps</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-[#D4D4D4] list-disc list-inside">
                {comp.contentGaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
                {comp.keywordThemesToCapture.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
