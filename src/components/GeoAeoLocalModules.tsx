import { ScoreRing } from './ScoreRing';
import type { CompleteAuditReport } from '../types/audit';

export function GeoModule({ report }: { report: CompleteAuditReport }) {
  const geo = report.ai.geoAnalysis;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-xl border border-[#262626] bg-[#141414] p-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white">GEO — Generative Engine Optimisation</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">{geo.summary}</p>
          <p className="text-xs text-[#737373] mt-2">
            Note: AD RUSH evaluates structural readiness signals from crawled HTML. Live rankings or citation counts on AI platforms are not claimed without verifiable platform-specific APIs.
          </p>
        </div>
        <ScoreRing score={report.scores.geo} size={108} strokeWidth={9} label="GEO Score" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-5">
          <div className="text-xs font-medium text-[#FFD600]">Brand Entity Consistency</div>
          <p className="mt-2 text-sm text-[#D4D4D4] leading-relaxed">{geo.entityConsistency}</p>
        </div>
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-5">
          <div className="text-xs font-medium text-[#FFD600]">Authority & Source Signals</div>
          <p className="mt-2 text-sm text-[#D4D4D4] leading-relaxed">{geo.authoritySignals}</p>
        </div>
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-5">
          <div className="text-xs font-medium text-[#FFD600]">Direct Answer Availability</div>
          <p className="mt-2 text-sm text-[#D4D4D4] leading-relaxed">{geo.directAnswerReadiness}</p>
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg font-bold text-white mb-4">Platform Readiness Guidance</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {geo.platformGuidance.map((p) => (
            <div key={p.platform} className="rounded-xl border border-[#242424] bg-[#141414] p-5 space-y-2.5">
              <div className="text-base font-bold text-white">{p.platform}</div>
              <div className="text-xs text-[#FFD600]">{p.focusArea}</div>
              <p className="text-xs text-[#A3A3A3]">{p.readinessNote}</p>
              <ul className="space-y-1.5 text-sm text-[#D4D4D4] list-disc list-inside pt-2 border-t border-[#222222]">
                {p.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
        <h3 className="font-display text-base font-bold text-white">Citation & Discoverability Recommendations</h3>
        <ul className="mt-3 space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
          {geo.citationRecommendations.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function AeoModule({ report }: { report: CompleteAuditReport }) {
  const aeo = report.ai.aeoAnalysis;
  const home = report.crawl.pages[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-xl border border-[#262626] bg-[#141414] p-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white">AEO — Answer Engine Optimisation</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">{aeo.summary}</p>
          <p className="text-xs text-[#737373] mt-2">
            Observed signals: {home.questionHeadingsCount} question-based heading(s) · FAQ section {home.hasFaqSection ? 'detected' : 'not detected'} · FAQPage schema {home.hasFaqSchema ? 'present' : 'absent'}.
          </p>
        </div>
        <ScoreRing score={report.scores.aeo} size={108} strokeWidth={9} label="AEO Score" />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
          <h3 className="font-display text-base font-bold text-white">Featured Snippet Opportunities</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
            {aeo.featuredSnippetOpportunities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
          <h3 className="font-display text-base font-bold text-white">Conversational & Voice Search Queries</h3>
          <p className="text-xs text-[#A3A3A3] mt-1 mb-3">{aeo.voiceSearchReadiness}</p>
          <ul className="space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
            {aeo.conversationalQueries.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
        <h3 className="font-display text-base font-bold text-white mb-4">Recommended FAQs & Direct Answers</h3>
        <div className="divide-y divide-[#222222]">
          {aeo.faqs.map((faq) => (
            <div key={faq.question} className="py-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-semibold text-white text-sm">{faq.question}</h4>
                <span className="text-xs text-[#FFD600]">{faq.targetSnippetType}</span>
              </div>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">{faq.suggestedAnswer}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
        <h3 className="font-display text-base font-bold text-white">Formatting Recommendations</h3>
        <ul className="mt-3 space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
          {aeo.formattingRecommendations.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function LocalSeoModule({ report }: { report: CompleteAuditReport }) {
  const local = report.ai.localSeoAnalysis;
  const home = report.crawl.pages[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-xl border border-[#262626] bg-[#141414] p-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white">Local SEO Audit</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">{local.summary}</p>
          <p className="text-xs text-[#FFD600] mt-2">{local.gbpNote}</p>
        </div>
        <ScoreRing score={report.scores.local} size={108} strokeWidth={9} label="Local Score" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-4">
          <div className="text-xs text-[#A3A3A3]">Phones Detected</div>
          <div className="text-sm font-medium text-white mt-1 truncate">
            {home.contactPhones.join(', ') || 'None detected'}
          </div>
        </div>
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-4">
          <div className="text-xs text-[#A3A3A3]">Emails Detected</div>
          <div className="text-sm font-medium text-white mt-1 truncate">
            {home.contactEmails.join(', ') || 'None detected'}
          </div>
        </div>
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-4">
          <div className="text-xs text-[#A3A3A3]">Address Signal</div>
          <div className="text-sm font-medium text-white mt-1">
            {home.hasAddressIndicator ? 'Detected in HTML' : 'Not detected'}
          </div>
        </div>
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-4">
          <div className="text-xs text-[#A3A3A3]">LocalBusiness Schema</div>
          <div className="text-sm font-medium text-white mt-1">
            {home.hasLocalBusinessSchema ? 'Present' : 'Not detected'}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#242424] bg-[#141414] divide-y divide-[#222222]">
        <div className="px-6 py-4 font-display text-base font-bold text-white">Local SEO Checklist</div>
        {local.checklist.map((item) => (
          <div key={item.title} className="p-6 space-y-1.5">
            <div className="flex items-center justify-between gap-4">
              <h4 className="font-semibold text-white text-sm">{item.title}</h4>
              <span
                className={`text-xs font-medium ${
                  item.status === 'passed' ? 'text-[#22C55E]' : item.status === 'critical' ? 'text-red-400' : 'text-[#FFD600]'
                }`}
              >
                {item.status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-sm text-[#A3A3A3]">{item.detail}</p>
            <p className="text-xs text-[#D4D4D4]">
              <strong className="text-[#FFD600]">Fix:</strong> {item.recommendation}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#242424] bg-[#141414] p-6">
        <h3 className="font-display text-base font-bold text-white">Local Review Strategy</h3>
        <ul className="mt-3 space-y-2 text-sm text-[#D4D4D4] list-disc list-inside">
          {local.reviewStrategy.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
