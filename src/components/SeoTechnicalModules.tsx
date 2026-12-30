import { useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import { ScoreRing } from './ScoreRing';
import { exportTechnicalChecklistCsv } from '../utils/exportReport';
import type { CheckStatus, CompleteAuditReport } from '../types/audit';

function StatusLabel({ status }: { status: CheckStatus }) {
  if (status === 'passed') return <span className="text-xs font-medium text-[#22C55E]">Passed</span>;
  if (status === 'critical') return <span className="text-xs font-medium text-red-400">Critical issue</span>;
  return <span className="text-xs font-medium text-[#FFD600]">Needs improvement</span>;
}

export function SeoAuditModule({ report }: { report: CompleteAuditReport }) {
  const home = report.crawl.pages[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-xl border border-[#262626] bg-[#141414] p-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white">SEO Audit Module</h2>
          <p className="text-sm text-[#A3A3A3]">
            Live on-page signals, indexing diagnostics, and transparent off-page boundaries extracted from {report.crawl.pagesCrawled} crawled page(s).
          </p>
        </div>
        <ScoreRing score={report.scores.seo} size={108} strokeWidth={9} label="SEO Score" />
      </div>

      {/* On-page snapshot grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Title Length', val: `${home.titleLength} chars`, note: home.title || 'Missing <title>' },
          { label: 'Meta Description', val: `${home.metaDescriptionLength} chars`, note: home.metaDescription ? 'Detected on homepage' : 'Missing description' },
          { label: 'H1 / H2 / H3', val: `${home.h1.length} / ${home.h2.length} / ${home.h3.length}`, note: home.h1[0] || 'No H1 found' },
          { label: 'Images Missing Alt', val: `${home.imagesMissingAlt} / ${home.imagesTotal}`, note: 'Homepage image audit' },
          { label: 'Internal / External Links', val: `${home.internalLinksCount} / ${home.externalLinksCount}`, note: 'Links found on homepage' },
          { label: 'Canonical URL', val: home.canonicalUrl ? 'Present' : 'Missing', note: home.canonicalUrl || 'Add self-referencing canonical' },
          { label: 'Robots.txt / Sitemap', val: `${report.crawl.robots.found ? 'Yes' : 'No'} / ${report.crawl.sitemap.found ? 'Yes' : 'No'}`, note: report.crawl.sitemap.found ? `${report.crawl.sitemap.urlCount} URLs indexed in XML` : 'Sitemap missing' },
          { label: 'Structured Data', val: home.schemaTypes.length > 0 ? `${home.schemaTypes.length} types` : 'None', note: home.schemaTypes.join(', ') || 'No JSON-LD found' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-[#242424] bg-[#141414] p-4">
            <div className="text-xs text-[#A3A3A3]">{item.label}</div>
            <div className="font-mono text-lg font-semibold text-white tabular-nums mt-1">{item.val}</div>
            <div className="text-xs text-[#737373] mt-1 truncate" title={item.note}>{item.note}</div>
          </div>
        ))}
      </div>

      {/* Identified SEO Issues */}
      <div className="rounded-xl border border-[#242424] bg-[#141414] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#242424]">
          <h3 className="font-display text-base font-bold text-white">On-Page & Performance Findings</h3>
        </div>
        <div className="divide-y divide-[#222222]">
          {report.ai.seoIssues.map((issue, idx) => (
            <div key={idx} className="p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-semibold text-white text-sm">{issue.title}</h4>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#A3A3A3]">Priority: {issue.priority.replace('_', ' ')}</span>
                  <StatusLabel status={issue.severity} />
                </div>
              </div>
              <p className="text-sm text-[#A3A3A3]">{issue.explanation}</p>
              <p className="text-xs text-[#D4D4D4]">
                <strong className="text-[#FFD600]">Recommended fix:</strong> {issue.solution}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Off-page transparency */}
      <div className="rounded-xl border border-[#242424] bg-[#111111] p-6">
        <h3 className="font-display text-base font-bold text-white">Off-Page SEO & Authority Opportunities</h3>
        <p className="mt-2 text-sm text-[#A3A3A3]">{report.ai.offPageNote}</p>
        <div className="mt-4">
          <div className="text-xs font-medium text-[#FFD600] mb-2">Recommended Link & Mention Opportunities</div>
          <ul className="space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
            {report.ai.externalLinkOpportunities.map((opp) => (
              <li key={opp}>{opp}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Crawled Pages Table */}
      <div className="rounded-xl border border-[#242424] bg-[#141414] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#242424]">
          <h3 className="font-display text-base font-bold text-white">Crawled Pages Inventory</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#242424] text-[#A3A3A3]">
              <tr>
                <th className="px-6 py-3 font-medium">Page URL</th>
                <th className="px-4 py-3 font-medium text-right">Status</th>
                <th className="px-4 py-3 font-medium text-right">Time</th>
                <th className="px-4 py-3 font-medium text-right">Words</th>
                <th className="px-4 py-3 font-medium text-right">H1</th>
                <th className="px-4 py-3 font-medium">Title</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222222]">
              {report.crawl.pages.map((p) => (
                <tr key={p.finalUrl} className="hover:bg-[#1B1B1B]">
                  <td className="px-6 py-3 max-w-[260px] truncate">
                    <a
                      href={p.finalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-white hover:text-[#FFD600]"
                    >
                      <span className="truncate">{p.finalUrl}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                    </a>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D4D4D4]">{p.statusCode}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#A3A3A3]">{p.responseTimeMs} ms</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D4D4D4]">{p.wordCount}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D4D4D4]">{p.h1.length}</td>
                  <td className="px-4 py-3 max-w-[260px] truncate text-[#A3A3A3]">{p.title || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TechnicalSeoModule({ report }: { report: CompleteAuditReport }) {
  const [filter, setFilter] = useState<'all' | CheckStatus>('all');
  const filtered = report.technicalChecklist.filter((item) => filter === 'all' || item.status === filter);

  const counts = {
    all: report.technicalChecklist.length,
    passed: report.technicalChecklist.filter((i) => i.status === 'passed').length,
    needs_improvement: report.technicalChecklist.filter((i) => i.status === 'needs_improvement').length,
    critical: report.technicalChecklist.filter((i) => i.status === 'critical').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-xl border border-[#262626] bg-[#141414] p-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white">Technical SEO Checklist</h2>
          <p className="text-sm text-[#A3A3A3]">
            Crawlability, HTTPS, redirects, indexability, image optimization, JavaScript rendering, and Core Web Vitals checks.
          </p>
          <button
            type="button"
            onClick={() => exportTechnicalChecklistCsv(report)}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#333333] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#222222]"
          >
            <Download className="h-3.5 w-3.5 text-[#FFD600]" />
            Export Technical Checklist CSV
          </button>
        </div>
        <ScoreRing score={report.scores.technical} size={108} strokeWidth={9} label="Technical Score" />
      </div>

      {/* Interactive Filter Control */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-[#141414] border border-[#242424] p-1 w-fit">
        {(
          [
            { key: 'all', label: `All (${counts.all})` },
            { key: 'critical', label: `Critical (${counts.critical})` },
            { key: 'needs_improvement', label: `Needs Improvement (${counts.needs_improvement})` },
            { key: 'passed', label: `Passed (${counts.passed})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === tab.key ? 'bg-[#FFD600] text-[#080808]' : 'text-[#A3A3A3] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Checklist Rows */}
      <div className="rounded-xl border border-[#242424] bg-[#141414] divide-y divide-[#222222]">
        {filtered.map((item) => (
          <div key={item.id} className="p-6 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#737373]">
                  {item.category} · Priority: {item.priority.replace('_', ' ')}
                </div>
                <h3 className="text-base font-semibold text-white mt-0.5">{item.title}</h3>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                {item.measuredValue && (
                  <span className="font-mono text-xs text-[#D4D4D4] tabular-nums">{item.measuredValue}</span>
                )}
                <StatusLabel status={item.status} />
              </div>
            </div>
            <p className="text-sm text-[#D4D4D4]">{item.description}</p>
            <div className="grid gap-3 sm:grid-cols-2 pt-2 text-xs text-[#A3A3A3]">
              <div>
                <span className="text-[#737373]">Why it matters: </span>
                {item.whyItMatters}
              </div>
              <div>
                <span className="text-[#FFD600]">Suggested fix: </span>
                {item.suggestedFix}
              </div>
            </div>
            <div className="text-[11px] text-[#737373] truncate">URL: {item.affectedUrl}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
