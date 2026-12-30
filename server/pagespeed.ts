import type { PageSpeedMetrics, PageSpeedReport } from '../src/types/audit.ts';

function emptyMetrics(strategy: 'mobile' | 'desktop', errorMessage: string): PageSpeedMetrics {
  return {
    strategy,
    available: false,
    errorMessage,
    scores: {
      performance: null,
      accessibility: null,
      bestPractices: null,
      seo: null,
    },
    coreWebVitals: {
      lcpMs: null,
      lcpDisplay: 'Unavailable',
      inpMs: null,
      inpDisplay: 'Unavailable',
      cls: null,
      clsDisplay: 'Unavailable',
      fcpMs: null,
      fcpDisplay: 'Unavailable',
      siMs: null,
      siDisplay: 'Unavailable',
      ttfbMs: null,
      ttfbDisplay: 'Unavailable',
    },
    bottlenecks: [],
  };
}

function roundScore(val: unknown): number | null {
  if (typeof val !== 'number' || Number.isNaN(val)) return null;
  return Math.round(val * 100);
}

async function fetchStrategy(url: string, strategy: 'mobile' | 'desktop'): Promise<PageSpeedMetrics> {
  const apiKey = process.env.PAGESPEED_API_KEY?.trim();
  const params = new URLSearchParams({
    url,
    strategy,
  });
  params.append('category', 'performance');
  params.append('category', 'accessibility');
  params.append('category', 'best-practices');
  params.append('category', 'seo');
  if (apiKey) {
    params.set('key', apiKey);
  }

  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) {
      let reason = `HTTP ${res.status}`;
      if (res.status === 429) {
        reason = 'Google PageSpeed Insights rate limit reached. Add PAGESPEED_API_KEY in Secrets for dedicated quota.';
      } else {
        try {
          const errJson = await res.json();
          if (errJson?.error?.message) reason = String(errJson.error.message);
        } catch {
          // keep status
        }
      }
      return emptyMetrics(strategy, reason);
    }

    const data = (await res.json()) as Record<string, any>;
    const lr = data.lighthouseResult;
    if (!lr || !lr.categories) {
      return emptyMetrics(strategy, 'PageSpeed Insights returned an incomplete report for this URL.');
    }

    const audits = lr.audits || {};
    const fieldMetrics = data.loadingExperience?.metrics || {};

    const lcpMs = audits['largest-contentful-paint']?.numericValue ?? null;
    const clsVal = audits['cumulative-layout-shift']?.numericValue ?? null;
    const fcpMs = audits['first-contentful-paint']?.numericValue ?? null;
    const siMs = audits['speed-index']?.numericValue ?? null;
    const ttfbMs = audits['server-response-time']?.numericValue ?? null;
    const inpMs =
      fieldMetrics['INTERACTION_TO_NEXT_PAINT']?.percentile ??
      audits['interaction-to-next-paint']?.numericValue ??
      null;

    const opportunityIds = [
      'render-blocking-resources',
      'unused-javascript',
      'unused-css-rules',
      'uses-optimized-images',
      'uses-responsive-images',
      'modern-image-formats',
      'offscreen-images',
      'server-response-time',
      'largest-contentful-paint-element',
      'total-byte-weight',
    ];

    const bottlenecks = opportunityIds
      .map((id) => audits[id])
      .filter((a) => a && typeof a.score === 'number' && a.score < 0.9)
      .slice(0, 6)
      .map((a) => ({
        title: String(a.title || 'Optimization Opportunity'),
        description: String(a.description || '').replace(/\[.*?\]\(.*?\)/g, '').trim(),
        displayValue: String(a.displayValue || ''),
        score: roundScore(a.score),
      }));

    return {
      strategy,
      available: true,
      scores: {
        performance: roundScore(lr.categories.performance?.score),
        accessibility: roundScore(lr.categories.accessibility?.score),
        bestPractices: roundScore(lr.categories['best-practices']?.score),
        seo: roundScore(lr.categories.seo?.score),
      },
      coreWebVitals: {
        lcpMs: typeof lcpMs === 'number' ? Math.round(lcpMs) : null,
        lcpDisplay: audits['largest-contentful-paint']?.displayValue || 'Unavailable',
        inpMs: typeof inpMs === 'number' ? Math.round(inpMs) : null,
        inpDisplay: typeof inpMs === 'number' ? `${Math.round(inpMs)} ms` : 'Unavailable (no field data)',
        cls: typeof clsVal === 'number' ? Number(clsVal.toFixed(3)) : null,
        clsDisplay: audits['cumulative-layout-shift']?.displayValue || 'Unavailable',
        fcpMs: typeof fcpMs === 'number' ? Math.round(fcpMs) : null,
        fcpDisplay: audits['first-contentful-paint']?.displayValue || 'Unavailable',
        siMs: typeof siMs === 'number' ? Math.round(siMs) : null,
        siDisplay: audits['speed-index']?.displayValue || 'Unavailable',
        ttfbMs: typeof ttfbMs === 'number' ? Math.round(ttfbMs) : null,
        ttfbDisplay: audits['server-response-time']?.displayValue || 'Unavailable',
      },
      bottlenecks,
    };
  } catch (err) {
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? 'PageSpeed Insights request timed out.'
        : err instanceof Error
          ? err.message
          : 'Unable to reach PageSpeed Insights API.';
    return emptyMetrics(strategy, msg);
  } finally {
    clearTimeout(timer);
  }
}

export async function runPageSpeedInsights(url: string): Promise<PageSpeedReport> {
  const [mobile, desktop] = await Promise.all([
    fetchStrategy(url, 'mobile'),
    fetchStrategy(url, 'desktop'),
  ]);

  return {
    mobile,
    desktop,
    fetchedAt: new Date().toISOString(),
  };
}
