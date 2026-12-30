import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Plus, Trash2, AlertCircle, Circle } from 'lucide-react';
import type { AuditInput, AuditProgressEvent } from '../types/audit';

interface AuditFormPanelProps {
  initialInput?: Partial<AuditInput>;
  running: boolean;
  progressEvent: AuditProgressEvent | null;
  error: string | null;
  onSubmit: (input: AuditInput) => void;
  onLoadDemo: () => void;
}

const PIPELINE_STAGES = [
  'Website Crawl & HTML Parsing',
  'PageSpeed Insights',
  'Technical SEO Checklist',
  'SEO & Keyword Strategy',
  'Content Audit & Blog Briefs',
  'GEO, AEO, Local SEO & Roadmap',
  'Report Compilation',
];

export function AuditFormPanel({
  initialInput,
  running,
  progressEvent,
  error,
  onSubmit,
  onLoadDemo,
}: AuditFormPanelProps) {
  const [url, setUrl] = useState(initialInput?.url || '');
  const [businessName, setBusinessName] = useState(initialInput?.businessName || '');
  const [targetCountry, setTargetCountry] = useState(initialInput?.targetCountry || 'United States');
  const [targetLocation, setTargetLocation] = useState(initialInput?.targetLocation || '');
  const [industry, setIndustry] = useState(initialInput?.industry || '');
  const [targetAudience, setTargetAudience] = useState(initialInput?.targetAudience || '');
  const [businessObjective, setBusinessObjective] = useState(
    initialInput?.businessObjective || 'Increase organic traffic, leads, and AI search visibility',
  );
  const [competitors, setCompetitors] = useState<string[]>(initialInput?.competitors || []);
  const [compDraft, setCompDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Sync form fields whenever initialInput changes (e.g. Re-run Audit from History)
  useEffect(() => {
    setUrl(initialInput?.url || '');
    setBusinessName(initialInput?.businessName || '');
    setTargetCountry(initialInput?.targetCountry || 'United States');
    setTargetLocation(initialInput?.targetLocation || '');
    setIndustry(initialInput?.industry || '');
    setTargetAudience(initialInput?.targetAudience || '');
    setBusinessObjective(
      initialInput?.businessObjective || 'Increase organic traffic, leads, and AI search visibility',
    );
    setCompetitors(initialInput?.competitors || []);
    setValidationError(null);
  }, [initialInput]);

  // Real elapsed timer while live audit runs
  useEffect(() => {
    if (!running) {
      setElapsedSeconds(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => clearInterval(timer);
  }, [running]);

  const addCompetitor = () => {
    const cleaned = compDraft.trim();
    if (!cleaned || !cleaned.includes('.')) return;
    if (competitors.length >= 3) return;
    if (!competitors.includes(cleaned)) {
      setCompetitors([...competitors, cleaned]);
    }
    setCompDraft('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = url.trim();
    if (!cleaned || !cleaned.includes('.')) {
      setValidationError('Please enter a valid public website URL (e.g., https://example.com).');
      return;
    }
    setValidationError(null);
    onSubmit({
      url: cleaned,
      businessName: businessName.trim() || undefined,
      targetCountry: targetCountry.trim() || 'Global',
      targetLocation: targetLocation.trim() || undefined,
      industry: industry.trim() || 'Digital Business',
      targetAudience: targetAudience.trim() || 'Prospective buyers and decision makers',
      businessObjective: businessObjective.trim() || 'Grow organic visibility and conversions',
      competitors: competitors.length > 0 ? competitors : undefined,
    });
  };

  if (running && progressEvent) {
    const completedSet = new Set(progressEvent.completedModules);
    return (
      <div className="mx-auto max-w-2xl surface-command rounded-xl p-8 animate-view-in">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-lg bg-[#FFD600]/15 border border-[#FFD600]/30 flex items-center justify-center shrink-0">
              <Loader2 className="h-5 w-5 animate-spin text-[#FFD600]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white">{progressEvent.stage}</h2>
              <p className="text-sm text-[#A3A3A3] mt-0.5">{progressEvent.message}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-lg font-semibold text-white tabular-nums">{elapsedSeconds}s</div>
            <div className="text-[11px] text-[#737373]">Elapsed</div>
          </div>
        </div>

        {/* Sleek animated scan progress track */}
        <div className="mt-7">
          <div className="flex justify-between text-xs text-[#A3A3A3] mb-2">
            <span>Audit Pipeline Progress</span>
            <span className="font-mono tabular-nums text-[#FFD600] font-semibold">{progressEvent.progress}%</span>
          </div>
          <div className="relative h-2 w-full rounded-full bg-[#242424] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#FFD600] transition-all duration-300"
              style={{ width: `${Math.max(4, progressEvent.progress)}%` }}
            />
            <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-scan-beam" />
          </div>
        </div>

        {/* Stage Checklist */}
        <div className="mt-7 space-y-2.5 border-t border-white/[0.08] pt-5">
          <div className="text-xs font-medium text-[#A3A3A3] mb-3">Live Analysis Pipeline</div>
          {PIPELINE_STAGES.map((stageName) => {
            const done = completedSet.has(stageName);
            return (
              <div
                key={stageName}
                className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm border ${
                  done
                    ? 'border-[#22C55E]/25 bg-[#22C55E]/5 text-white'
                    : 'border-white/[0.05] bg-white/[0.02] text-[#A3A3A3]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-[#525252] shrink-0" />
                  )}
                  <span>{stageName}</span>
                </div>
                <span className={`text-[11px] font-medium ${done ? 'text-[#22C55E]' : 'text-[#737373]'}`}>
                  {done ? 'Complete' : 'Pending'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl animate-view-in">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
          Discover What’s Holding Your Website Back.
        </h1>
        <p className="mt-2 text-sm text-[#A3A3A3] max-w-2xl">
          Analyse your website’s digital marketing performance and uncover opportunities to grow your online visibility.
        </p>
      </div>

      {(error || validationError) && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
          <span>{error || validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="surface-command rounded-xl p-6 sm:p-8 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="audit-url" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Website URL *
            </label>
            <input
              id="audit-url"
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full rounded-lg border border-white/[0.12] bg-[#090909] px-4 py-3 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:ring-1 focus:ring-[#FFD600]/40 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="audit-biz" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Business Name (optional)
            </label>
            <input
              id="audit-biz"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Acme Solutions"
              className="w-full rounded-lg border border-white/[0.1] bg-[#090909] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="audit-industry" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Industry or Category *
            </label>
            <input
              id="audit-industry"
              type="text"
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="SaaS, Dental Clinic, E-Commerce..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#090909] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="audit-country" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Target Country *
            </label>
            <input
              id="audit-country"
              type="text"
              required
              value={targetCountry}
              onChange={(e) => setTargetCountry(e.target.value)}
              placeholder="United States"
              className="w-full rounded-lg border border-white/[0.1] bg-[#090909] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="audit-location" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Target City / Location (optional)
            </label>
            <input
              id="audit-location"
              type="text"
              value={targetLocation}
              onChange={(e) => setTargetLocation(e.target.value)}
              placeholder="Chicago, IL"
              className="w-full rounded-lg border border-white/[0.1] bg-[#090909] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="audit-audience" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Primary Target Audience
            </label>
            <input
              id="audit-audience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Small business owners, HR leaders..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#090909] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="audit-goal" className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
              Primary Business Objective
            </label>
            <input
              id="audit-goal"
              type="text"
              value={businessObjective}
              onChange={(e) => setBusinessObjective(e.target.value)}
              placeholder="More qualified inbound leads"
              className="w-full rounded-lg border border-white/[0.1] bg-[#090909] px-3.5 py-2.5 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none"
            />
          </div>
        </div>

        {/* Competitors (up to 3) */}
        <div className="pt-4 border-t border-white/[0.08]">
          <label className="block text-xs font-medium text-[#D4D4D4] mb-1.5">
            Competitor Websites (optional, up to 3)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={compDraft}
              onChange={(e) => setCompDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCompetitor();
                }
              }}
              disabled={competitors.length >= 3}
              placeholder="https://competitor.com"
              className="flex-1 rounded-lg border border-white/[0.1] bg-[#090909] px-3.5 py-2 text-sm text-white placeholder-[#666666] focus:border-[#FFD600] focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              onClick={addCompetitor}
              disabled={competitors.length >= 3}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.06] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          {competitors.length > 0 && (
            <div className="mt-3 space-y-2">
              {competitors.map((comp) => (
                <div
                  key={comp}
                  className="flex items-center justify-between rounded-lg bg-[#0A0A0A] border border-white/[0.08] px-3 py-2 text-xs"
                >
                  <span className="text-[#D4D4D4] truncate">{comp}</span>
                  <button
                    type="button"
                    onClick={() => setCompetitors(competitors.filter((c) => c !== comp))}
                    className="text-[#A3A3A3] hover:text-red-400"
                    aria-label={`Remove ${comp}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#FFD600] px-6 py-3 text-sm font-bold text-[#080808] hover:bg-[#e6c100] transition-colors whitespace-nowrap shrink-0"
          >
            Run Complete Website Audit
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onLoadDemo}
            className="text-xs font-medium text-[#A3A3A3] hover:text-[#FFD600] transition-colors"
          >
            Or load sample demo report
          </button>
        </div>
      </form>
    </div>
  );
}
