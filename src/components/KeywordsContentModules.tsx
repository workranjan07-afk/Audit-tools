import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Download, Loader2, Search, Wand2 } from 'lucide-react';
import { ScoreRing } from './ScoreRing';
import { exportKeywordsCsv } from '../utils/exportReport';
import type { CompleteAuditReport, RewriteResult } from '../types/audit';

export function KeywordsModule({ report }: { report: CompleteAuditReport }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [intentFilter, setIntentFilter] = useState<string>('all');

  const rows = report.ai.keywordOpportunities.filter((kw) => {
    const matchesSearch =
      !search.trim() ||
      kw.keyword.toLowerCase().includes(search.toLowerCase()) ||
      kw.cluster.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'all' || kw.type === typeFilter;
    const matchesIntent = intentFilter === 'all' || kw.intent === intentFilter;
    return matchesSearch && matchesType && matchesIntent;
  });

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Keyword Research & Opportunities</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Clustered keyword themes synthesized from your website offerings. Search volume and competition are not claimed as verified without a connected keyword data API.
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportKeywordsCsv(report)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.06] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[#FFD600]" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search keyword or cluster..."
            className="w-full rounded-lg border border-white/[0.1] bg-[#121212] pl-9 pr-3.5 py-2 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-white/[0.1] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#FFD600] focus:outline-none"
        >
          <option value="all">All types</option>
          <option value="primary">Primary</option>
          <option value="secondary">Secondary</option>
          <option value="long_tail">Long-tail</option>
          <option value="question">Question</option>
          <option value="local">Local SEO</option>
        </select>
        <select
          value={intentFilter}
          onChange={(e) => setIntentFilter(e.target.value)}
          className="rounded-lg border border-white/[0.1] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#FFD600] focus:outline-none"
        >
          <option value="all">All intents</option>
          <option value="informational">Informational</option>
          <option value="commercial">Commercial</option>
          <option value="transactional">Transactional</option>
          <option value="navigational">Navigational</option>
        </select>
      </div>

      <div className="surface-panel rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[#A3A3A3]">
              <tr>
                <th className="px-5 py-3.5 font-medium">Keyword</th>
                <th className="px-4 py-3.5 font-medium">Intent</th>
                <th className="px-4 py-3.5 font-medium">Relevance</th>
                <th className="px-4 py-3.5 font-medium">Competition</th>
                <th className="px-4 py-3.5 font-medium">Opportunity</th>
                <th className="px-4 py-3.5 font-medium">Landing Page</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#A3A3A3]">
                    No keywords match your filter criteria.
                  </td>
                </tr>
              ) : (
                rows.map((kw, i) => (
                  <tr key={`${kw.keyword}-${i}`} className="hover:bg-white/[0.03]">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-white text-sm">{kw.keyword}</div>
                      <div className="text-[11px] text-[#737373] mt-0.5">
                        {kw.cluster} · {kw.type.replace('_', ' ')}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-[#D4D4D4]">{kw.intent}</td>
                    <td className="px-4 py-3.5 text-[#D4D4D4]">{kw.relevance}</td>
                    <td className="px-4 py-3.5 text-[#A3A3A3]">{kw.competition}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-medium ${
                          kw.opportunity === 'High' ? 'text-[#22C55E]' : kw.opportunity === 'Medium' ? 'text-[#FFD600]' : 'text-[#A3A3A3]'
                        }`}
                      >
                        {kw.opportunity}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-[#A3A3A3]">{kw.suggestedLandingPage}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="surface-panel rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-white">Competitor Keyword Gap Suggestions</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
            {report.ai.competitorKeywordGaps.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
        <div className="surface-panel rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-white">Location-Specific Opportunities</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
            {report.ai.locationKeywords.map((loc) => (
              <li key={loc}>{loc}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function CopyableRow({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard refusal
    }
  };

  return (
    <li className="flex items-start justify-between gap-3 rounded-lg bg-[#0A0A0A] border border-white/[0.07] px-3 py-2">
      <span className="text-sm text-[#E5E5E5] leading-snug">{text}</span>
      <button
        type="button"
        onClick={handleCopy}
        className="text-[#737373] hover:text-[#FFD600] shrink-0 mt-0.5"
        aria-label="Copy text"
        title="Copy"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-[#22C55E]" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </li>
  );
}

export function ContentAuditModule({ report }: { report: CompleteAuditReport }) {
  const home = report.crawl.pages[0];
  const [targetKeyword, setTargetKeyword] = useState(report.ai.keywordOpportunities[0]?.keyword || '');
  const [rewriting, setRewriting] = useState(false);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [rewriteResult, setRewriteResult] = useState<RewriteResult | null>(null);

  useEffect(() => {
    setTargetKeyword(report.ai.keywordOpportunities[0]?.keyword || '');
    setRewriteResult(null);
    setRewriteError(null);
  }, [report.id]);

  const handleRewrite = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetKeyword.trim()) return;
    setRewriting(true);
    setRewriteError(null);
    try {
      const res = await fetch('/api/assistant/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: home.finalUrl,
          title: home.title,
          metaDescription: home.metaDescription,
          h1: home.h1[0] || '',
          targetKeyword: targetKeyword.trim(),
          industry: report.input.industry,
          audience: report.input.targetAudience,
          bodySample: home.bodyTextSample,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate rewrites.');
      setRewriteResult(data);
    } catch (err) {
      setRewriteError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setRewriting(false);
    }
  };

  return (
    <div className="space-y-8 animate-view-in">
      <div className="surface-command flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-xl p-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white">AI Content Audit & Copy Assistant</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Evaluation of readability ({home.readingLevel}, {home.avgSentenceLength} words/sentence), depth ({home.wordCount} homepage words), intent alignment, and conversion clarity.
          </p>
        </div>
        <ScoreRing score={report.scores.content} size={108} strokeWidth={9} label="Content Score" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'Quality Assessment', text: report.ai.contentEvaluation.qualityNotes },
          { label: 'Readability', text: report.ai.contentEvaluation.readabilityNotes },
          { label: 'Search Intent Alignment', text: report.ai.contentEvaluation.intentAlignment },
          { label: 'Originality Signals', text: report.ai.contentEvaluation.originalityNotes },
          { label: 'Conversion & CTAs', text: report.ai.contentEvaluation.conversionNotes },
        ].map((item) => (
          <div key={item.label} className="surface-panel rounded-xl p-5">
            <h3 className="text-xs font-medium text-[#FFD600]">{item.label}</h3>
            <p className="mt-2 text-sm text-[#D4D4D4] leading-relaxed">{item.text}</p>
          </div>
        ))}
        <div className="surface-panel rounded-xl p-5">
          <h3 className="text-xs font-medium text-[#FFD600]">Missing High-Impact Sections</h3>
          <ul className="mt-2 space-y-1 text-sm text-[#D4D4D4] list-disc list-inside">
            {report.ai.contentEvaluation.missingSections.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* On-demand AI Copy Rewrite Assistant */}
      <div className="surface-command rounded-xl p-6">
        <div className="flex items-center gap-2">
          <Wand2 className="h-4 w-4 text-[#FFD600]" />
          <h3 className="font-display text-lg font-bold text-white">AI Content Improvement Assistant</h3>
        </div>
        <p className="mt-1 text-xs text-[#A3A3A3]">
          Enter a target keyword to generate rewritten meta titles, meta descriptions, H1s, page structure, and internal linking ideas—with one-click copy.
        </p>

        <form onSubmit={handleRewrite} className="mt-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={targetKeyword}
            onChange={(e) => setTargetKeyword(e.target.value)}
            placeholder="Target keyword (e.g., technical seo agency)"
            className="flex-1 rounded-lg border border-white/[0.12] bg-[#090909] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
          />
          <button
            type="submit"
            disabled={rewriting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFD600] px-5 py-2.5 text-sm font-bold text-[#080808] hover:bg-[#e6c100] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {rewriting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {rewriting ? 'Generating...' : 'Generate Rewrites'}
          </button>
        </form>

        {rewriteError && <p className="mt-3 text-xs text-red-400">{rewriteError}</p>}

        {rewriteResult && (
          <div className="mt-6 grid gap-5 md:grid-cols-2 pt-5 border-t border-white/[0.08]">
            <div>
              <h4 className="text-xs font-medium text-[#FFD600] mb-2">Improved Meta Titles</h4>
              <ul className="space-y-2">
                {rewriteResult.improvedMetaTitles.map((t) => (
                  <CopyableRow key={t} text={t} />
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-medium text-[#FFD600] mb-2">Improved H1 Headings</h4>
              <ul className="space-y-2">
                {rewriteResult.improvedH1s.map((h) => (
                  <CopyableRow key={h} text={h} />
                ))}
              </ul>
            </div>
            <div className="md:col-span-2">
              <h4 className="text-xs font-medium text-[#FFD600] mb-2">Improved Meta Descriptions</h4>
              <ul className="space-y-2">
                {rewriteResult.improvedMetaDescriptions.map((m) => (
                  <CopyableRow key={m} text={m} />
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-medium text-[#FFD600] mb-2">Recommended Page Structure</h4>
              <ol className="space-y-1.5 text-xs text-[#D4D4D4] list-decimal list-inside">
                {rewriteResult.suggestedStructure.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
            <div>
              <h4 className="text-xs font-medium text-[#FFD600] mb-2">Internal Linking Ideas</h4>
              <ul className="space-y-1.5 text-xs text-[#D4D4D4] list-disc list-inside">
                {rewriteResult.internalLinkIdeas.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      <div>
        <h3 className="font-display text-lg font-bold text-white mb-4">Blog Opportunity Briefs</h3>
        <div className="grid gap-5 lg:grid-cols-2">
          {report.ai.blogOpportunities.map((blog) => (
            <div key={blog.title} className="surface-panel rounded-xl p-6 space-y-3">
              <div className="text-xs text-[#FFD600]">
                {blog.intent} · Target: {blog.targetAudience}
              </div>
              <h4 className="font-display text-lg font-bold text-white">{blog.title}</h4>
              <div className="text-xs text-[#A3A3A3]">
                Primary keyword: <span className="text-white font-medium">{blog.primaryKeyword}</span>
              </div>
              <div className="text-xs text-[#A3A3A3]">
                Secondary: {blog.secondaryKeywords.join(', ')}
              </div>
              <ol className="space-y-1 text-sm text-[#D4D4D4] list-decimal list-inside pt-2 border-t border-white/[0.06]">
                {blog.outline.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
              <p className="text-xs text-[#A3A3A3] pt-2">
                <strong className="text-white">CTA:</strong> {blog.ctaRecommendation}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
