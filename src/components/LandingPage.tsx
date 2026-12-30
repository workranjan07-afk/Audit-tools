import { useState, type FormEvent } from 'react';
import { ArrowRight, ChevronDown, Check, Play } from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from 'recharts';
import { BrandMark } from './BrandMark';
import type { AuditInput, AuthUser } from '../types/audit';

interface LandingPageProps {
  user: AuthUser | null;
  onStartAudit: (input: AuditInput) => void;
  onLoadDemo: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenDashboard: () => void;
  hasSavedAudits: boolean;
}

const PREVIEW_RADAR = [
  { metric: 'SEO', score: 81 },
  { metric: 'Technical', score: 76 },
  { metric: 'Content', score: 74 },
  { metric: 'GEO', score: 62 },
  { metric: 'AEO', score: 60 },
  { metric: 'Local', score: 68 },
  { metric: 'Speed', score: 76 },
];

const INDUSTRY_PRESETS = ['SaaS', 'Agency', 'E-Commerce', 'Local Service'];

const FAQS = [
  {
    q: 'Does AD RUSH crawl real websites or show mock scores?',
    a: 'Every live audit fetches your accessible HTML, robots.txt, XML sitemap, key internal pages, and Google PageSpeed Insights metrics directly from our server. Unavailable third-party metrics like backlinks or paid search volume are clearly flagged rather than fabricated.',
  },
  {
    q: 'What makes GEO and AEO audits different from standard SEO?',
    a: 'Traditional SEO optimizes for search engine rankings and click-throughs. AEO structures direct answers for featured snippets and voice queries, while GEO evaluates entity consistency, schema, and factual depth for AI answer platforms including Google AI Overviews, ChatGPT Search, Perplexity, Gemini, and Microsoft Copilot.',
  },
  {
    q: 'Are API keys or crawling credentials safe?',
    a: 'Yes. All crawling, PageSpeed calls, and Gemini AI analysis run strictly through server-side endpoints. Outbound crawling enforces strict public HTTP/HTTPS validation, timeout caps, robots.txt checks, and payload limits.',
  },
  {
    q: 'Can I export a report for clients or stakeholders?',
    a: 'Every completed audit generates a branded AD RUSH PDF report, CSV exports for keyword opportunities and technical SEO checklists, a print-ready summary, and a dedicated Client Presentation Mode.',
  },
];

export function LandingPage({
  user,
  onStartAudit,
  onLoadDemo,
  onOpenAuth,
  onOpenDashboard,
  hasSavedAudits,
}: LandingPageProps) {
  const [url, setUrl] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [targetCountry, setTargetCountry] = useState('United States');
  const [industry, setIndustry] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = url.trim();
    if (!cleaned || !cleaned.includes('.')) {
      setUrlError('Enter a valid website domain (for example, https://example.com).');
      return;
    }
    setUrlError(null);
    onStartAudit({
      url: cleaned,
      businessName: businessName.trim() || undefined,
      targetCountry: targetCountry.trim() || 'Global',
      industry: industry.trim() || 'Digital Business',
      targetAudience: 'High-intent prospective customers',
      businessObjective: 'Increase organic visibility, traffic quality, and inbound conversions',
    });
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white relative">
      {/* Subtle architectural backdrop */}
      <div className="pointer-events-none fixed inset-0 bg-grid-architectural bg-glow-volt opacity-90" />

      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080808]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A3A3A3]">
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#preview" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Preview
            </a>
            <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <button
            type="button"
            onClick={() => (user || hasSavedAudits ? onOpenDashboard() : onOpenAuth('login'))}
            className="rounded-lg bg-[#FFD600] px-4 py-2 text-xs font-bold text-[#080808] hover:bg-[#e6c100] transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Open Dashboard' : hasSavedAudits ? 'Open Workspace' : 'Sign In'}
          </button>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero Split Section */}
        <section className="mx-auto max-w-[1280px] px-6 pt-16 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid gap-12 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-[#FFD600] mb-4">
                Stop the Scroll. Start the Growth.
              </p>
              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.04]"
                style={{ fontSize: 'clamp(2.45rem, 4.4vw, 3.95rem)', textWrap: 'balance' }}
              >
                Know What’s Holding Your Website Back.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A3A3A3]">
                Get a complete AI-powered digital marketing audit and discover opportunities to improve your SEO, content, technical performance, and visibility across AI-powered search.
              </p>

              {/* Futuristic Command Dock Audit Form */}
              <form
                onSubmit={handleQuickSubmit}
                className="mt-8 surface-command rounded-xl p-5 space-y-3.5 transition-colors"
              >
                <div>
                  <label htmlFor="hero-url" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                    Website URL
                  </label>
                  <input
                    id="hero-url"
                    type="text"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      if (urlError) setUrlError(null);
                    }}
                    placeholder="https://yourcompany.com"
                    className="w-full rounded-lg border border-white/[0.12] bg-[#090909] px-4 py-3 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:ring-1 focus:ring-[#FFD600]/40 focus:outline-none transition-all"
                  />
                  {urlError && <p className="mt-1.5 text-xs text-red-400">{urlError}</p>}
                </div>

                {/* Interactive Industry Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {INDUSTRY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setIndustry(preset)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        industry === preset
                          ? 'bg-[#FFD600] text-[#080808]'
                          : 'bg-white/[0.04] text-[#A3A3A3] hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Business name (opt.)"
                    className="rounded-lg border border-white/[0.1] bg-[#090909] px-3 py-2 text-xs text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="Industry / niche"
                    className="rounded-lg border border-white/[0.1] bg-[#090909] px-3 py-2 text-xs text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={targetCountry}
                    onChange={(e) => setTargetCountry(e.target.value)}
                    placeholder="Target country"
                    className="rounded-lg border border-white/[0.1] bg-[#090909] px-3 py-2 text-xs text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFD600] px-5 py-2.5 text-sm font-bold text-[#080808] hover:bg-[#e6c100] transition-colors whitespace-nowrap shrink-0"
                  >
                    Audit Your Website Free
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onLoadDemo}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] px-4 py-2.5 text-xs font-medium text-[#E5E5E5] hover:border-[#FFD600]/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 text-[#FFD600]" />
                    Explore Sample Report
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-6 relative min-h-[360px] lg:min-h-full overflow-hidden rounded-xl border border-white/[0.1] bg-[#111111]">
              <img
                src="/src/assets/images/hero_growth_analytics_1798609571161.jpg"
                alt="AD RUSH minimalist obsidian digital marketing strategist workspace"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080808]/95 via-[#080808]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#FFD600]">Built for agencies, founders, and SEO teams</p>
                  <p className="mt-1 text-sm text-white/95 max-w-md leading-relaxed">
                    Parallel live crawling, real Core Web Vitals, and structured AI diagnostics delivered in a client-ready command dashboard.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column summary strip directly below hero split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-xl overflow-hidden">
            {[
              { value: '8', label: 'Core audit dimensions evaluated' },
              { value: '5', label: 'AI search platforms covered for GEO' },
              { value: '18+', label: 'Live technical SEO checks per crawl' },
              { value: 'PDF / CSV', label: 'Client-ready exports from real results' },
            ].map((item) => (
              <div key={item.label} className="bg-[#0F0F0F]/95 px-6 py-5">
                <div className="font-mono text-2xl font-semibold text-white tabular-nums">{item.value}</div>
                <div className="mt-1 text-xs text-[#A3A3A3]">{item.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-white/[0.06] bg-[#0B0B0B]/80 py-20">
          <div className="mx-auto max-w-[1280px] px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#FFD600]">How It Works</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                Turn raw website signals into a ranked growth plan.
              </h2>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {[
                {
                  step: '01. Crawl & Measure',
                  text: 'AD RUSH fetches your homepage, priority inner pages, robots.txt, XML sitemap, headers, links, and live Google PageSpeed metrics safely from the backend.',
                },
                {
                  step: '02. Parallel AI Intelligence',
                  text: 'Three concurrent AI pipelines analyze SEO & keywords, content quality & blog briefs, plus GEO, AEO, and Local SEO—completing in under 30 seconds.',
                },
                {
                  step: '03. Present & Export',
                  text: 'Switch into Client View to screen-share results directly, track every fix from pending to completed, and export branded PDF or CSV reports.',
                },
              ].map((item) => (
                <div key={item.step} className="border-t border-white/[0.12] pt-6">
                  <h3 className="font-display text-lg font-bold text-white">{item.step}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#A3A3A3]">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Asymmetric Bento Grid — Audit Modules */}
        <section id="capabilities" className="border-t border-white/[0.06] py-20">
          <div className="mx-auto max-w-[1280px] px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-[#FFD600]">Audit Capabilities</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                  What we analyse across your digital footprint.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => document.getElementById('hero-url')?.focus()}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#FFD600] hover:underline whitespace-nowrap shrink-0"
              >
                Start a website audit
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {/* Wide visual card 1 */}
              <div className="lg:col-span-2 grid sm:grid-cols-2 surface-command rounded-xl overflow-hidden items-stretch transition-colors">
                <div className="p-7 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      01. SEO & Technical Crawl Engine
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#A3A3A3]">
                      Inspect titles, meta descriptions, heading hierarchy, canonical tags, redirect chains, broken link samples, image alt coverage, lazy loading, mobile viewport, and JSON-LD schema.
                    </p>
                  </div>
                  <p className="mt-6 text-xs text-[#A3A3A3]">
                    Passed · Needs Improvement · Critical Issue
                  </p>
                </div>
                <div className="min-h-[220px] bg-[#0B0B0B]">
                  <img
                    src="/src/assets/images/module_seo_architecture_1798609571143.jpg"
                    alt="Layered architectural glass plates symbolizing structured technical SEO auditing"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Compact card */}
              <div className="surface-command rounded-xl p-7 flex flex-col justify-between transition-colors">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">02. Keyword & Intent Map</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#A3A3A3]">
                    Cluster primary, secondary, long-tail, question-based, transactional, and local SEO keywords with honest flagging whenever third-party volume APIs are not connected.
                  </p>
                </div>
                <p className="mt-6 text-xs text-[#FFD600]">CSV export included</p>
              </div>

              {/* Compact card */}
              <div className="surface-command rounded-xl p-7 flex flex-col justify-between transition-colors">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">03. Content Audit & Assistant</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#A3A3A3]">
                    Evaluate readability, depth, CTA placement, and missing sections—then generate rewritten titles, meta descriptions, H1s, FAQs, and complete blog content briefs with one-click copy.
                  </p>
                </div>
                <p className="mt-6 text-xs text-[#A3A3A3]">Interactive copy generator</p>
              </div>

              {/* Wide visual card 2 */}
              <div className="lg:col-span-2 grid sm:grid-cols-2 surface-command rounded-xl overflow-hidden items-stretch transition-colors">
                <div className="min-h-[220px] bg-[#0B0B0B] order-2 sm:order-1">
                  <img
                    src="/src/assets/images/module_ai_prism_1798609571135.jpg"
                    alt="Black optical prism refracting yellow beam symbolizing GEO and AEO clarity"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-7 flex flex-col justify-between order-1 sm:order-2">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      04. GEO & AEO Search Readiness
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#A3A3A3]">
                      Evaluate brand entity consistency, structured citations, author credibility, question-led headings, and direct answers tailored for Google AI Overviews, ChatGPT Search, Perplexity, Gemini, and Copilot.
                    </p>
                  </div>
                  <p className="mt-6 text-xs text-[#A3A3A3]">
                    Zero fabricated citation claims
                  </p>
                </div>
              </div>

              <div className="surface-panel rounded-xl p-7">
                <h3 className="font-display text-lg font-bold text-white">05. PageSpeed Insights</h3>
                <p className="mt-2.5 text-sm text-[#A3A3A3] leading-relaxed">
                  Separate mobile and desktop Core Web Vitals (LCP, INP, CLS, FCP, Speed Index) pulled directly from Google PageSpeed Insights.
                </p>
              </div>
              <div className="surface-panel rounded-xl p-7">
                <h3 className="font-display text-lg font-bold text-white">06. Local SEO Checks</h3>
                <p className="mt-2.5 text-sm text-[#A3A3A3] leading-relaxed">
                  Check NAP visibility, LocalBusiness schema, contact clarity, and local landing opportunities without claiming unverified GBP access.
                </p>
              </div>
              <div className="surface-panel rounded-xl p-7">
                <h3 className="font-display text-lg font-bold text-white">07. Competitor Comparison</h3>
                <p className="mt-2.5 text-sm text-[#A3A3A3] leading-relaxed">
                  Crawl up to 3 competitor websites side by side to compare heading structures, schema usage, content depth, CTAs, and response speed.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Dashboard Preview with Live Radar Visualization */}
        <section id="preview" className="border-t border-white/[0.06] bg-[#0B0B0B]/80 py-20">
          <div className="mx-auto max-w-[1280px] px-6">
            <div className="grid gap-12 lg:grid-cols-12 items-center">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-[#FFD600]">Interactive Workspace</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                  Built for decisive client audits—ready to screen-share.
                </h2>
                <ul className="mt-6 space-y-3 text-sm text-[#D4D4D4]">
                  {[
                    '7-dimension Growth Footprint Radar visualization',
                    'Dedicated Client Presentation View hiding internal controls',
                    'Recommendation tracker with Pending, In Progress, and Completed states',
                    'Branded PDF, CSV, and print-ready executive summaries',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#FFD600] mt-0.5 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex items-center gap-4 pt-6 border-t border-white/[0.08]">
                  <img
                    src="/src/assets/images/avatar_strategist_profile_1798609572423.jpg"
                    alt="Claire Bennett, Managing Partner at Northline Digital"
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full object-cover border border-white/[0.15]"
                  />
                  <div>
                    <p className="text-sm text-white italic leading-snug">
                      “Replacing disconnected crawl spreadsheets with AD RUSH cut our client audit preparation from 6 hours to under 20 minutes.”
                    </p>
                    <p className="mt-1 text-xs text-[#A3A3A3]">
                      Claire Bennett · Managing Partner, Northline Digital
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 surface-command rounded-xl p-6">
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                  <div>
                    <div className="text-xs text-[#A3A3A3]">Interactive Sample Audit</div>
                    <div className="font-display font-bold text-white mt-0.5">northline-growth.example</div>
                  </div>
                  <button
                    type="button"
                    onClick={onLoadDemo}
                    className="rounded-lg bg-[#FFD600] px-3.5 py-2 text-xs font-bold text-[#080808] hover:bg-[#e6c100] transition-colors whitespace-nowrap shrink-0"
                  >
                    Open Interactive Sample
                  </button>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-12 items-center">
                  <div className="sm:col-span-6 h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={PREVIEW_RADAR}>
                        <PolarGrid stroke="#2C2C2C" />
                        <PolarAngleAxis dataKey="metric" tick={{ fill: '#A3A3A3', fontSize: 11 }} />
                        <Radar
                          name="Sample"
                          dataKey="score"
                          stroke="#FFD600"
                          strokeWidth={2}
                          fill="#FFD600"
                          fillOpacity={0.2}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="sm:col-span-6 grid grid-cols-2 gap-3">
                    {[
                      { name: 'Overall', val: 74, color: 'text-[#FFD600]' },
                      { name: 'SEO', val: 81, color: 'text-[#22C55E]' },
                      { name: 'Technical', val: 76, color: 'text-[#FFD600]' },
                      { name: 'GEO', val: 62, color: 'text-[#FFD600]' },
                    ].map((s) => (
                      <div key={s.name} className="rounded-lg bg-[#0A0A0A] border border-white/[0.07] p-3.5">
                        <div className="text-xs text-[#A3A3A3]">{s.name}</div>
                        <div className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${s.color}`}>
                          {s.val}
                        </div>
                        <div className="mt-2 h-1 w-full rounded-full bg-[#242424] overflow-hidden">
                          <div className="h-full rounded-full bg-[#FFD600]" style={{ width: `${s.val}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 divide-y divide-white/[0.06] text-sm">
                  {[
                    { status: 'Critical', title: 'Fix 404 internal link (/legacy-guide)', mod: 'Technical SEO', tone: 'text-red-400' },
                    { status: 'High', title: 'Optimize mobile LCP from 3.2 s to ≤ 2.5 s', mod: 'Performance', tone: 'text-[#FFD600]' },
                    { status: 'High', title: 'Add FAQPage & LocalBusiness JSON-LD schema', mod: 'GEO / AEO', tone: 'text-[#FFD600]' },
                  ].map((row) => (
                    <div key={row.title} className="flex items-center justify-between gap-4 py-3">
                      <div>
                        <div className="text-white font-medium">{row.title}</div>
                        <div className="text-xs text-[#A3A3A3]">{row.mod}</div>
                      </div>
                      <span className={`text-xs font-medium shrink-0 ${row.tone}`}>{row.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="border-t border-white/[0.06] py-20">
          <div className="mx-auto max-w-[820px] px-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white text-center">
              Frequently Asked Questions
            </h2>
            <div className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left"
                    >
                      <span className="font-display text-base font-semibold text-white">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#A3A3A3] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#FFD600]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm leading-relaxed text-[#A3A3A3]">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-white/[0.06] bg-[#0B0B0B]/80 py-20">
          <div className="mx-auto max-w-[1280px] px-6 text-center">
            <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              Ready to uncover your highest-leverage growth fixes?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm md:text-base text-[#A3A3A3]">
              Launch a live parallel crawl in seconds or inspect the interactive sample report.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setTimeout(() => document.getElementById('hero-url')?.focus(), 400);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FFD600] px-6 py-3 text-sm font-bold text-[#080808] hover:bg-[#e6c100] transition-colors"
              >
                Run Complete Website Audit
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="rounded-lg border border-white/[0.16] px-6 py-3 text-sm font-medium text-white hover:bg-white/[0.06] transition-colors"
              >
                Create Free Account
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-[#080808] py-10">
        <div className="mx-auto flex max-w-[1280px] flex-col sm:flex-row items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-4">
            <BrandMark compact />
            <span className="text-xs text-[#737373]">Digital Growth Intelligence</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#A3A3A3]">
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#capabilities" className="hover:text-white transition-colors">Modules</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            <button type="button" onClick={onLoadDemo} className="hover:text-white transition-colors">
              Sample Report
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
