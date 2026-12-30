import type {
  AiAnalysisPayload,
  AuditScoresMeta,
  CrawlReport,
  PageSpeedReport,
  ScoreBreakdown,
  TechnicalCheckItem,
} from '../src/types/audit.ts';

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function buildTechnicalChecklist(crawl: CrawlReport, pageSpeed: PageSpeedReport): TechnicalCheckItem[] {
  const home = crawl.pages[0];
  const items: TechnicalCheckItem[] = [];

  // 1. HTTPS / SSL
  items.push({
    id: 'tech-https',
    title: 'HTTPS & SSL Encryption',
    category: 'Security & Trust',
    status: crawl.sslValid ? 'passed' : 'critical',
    description: crawl.sslValid
      ? 'Website resolves cleanly over HTTPS with valid transport security.'
      : 'Website did not resolve over HTTPS.',
    affectedUrl: crawl.finalUrl,
    whyItMatters: 'HTTPS protects visitor data, prevents browser warnings, and is a baseline search ranking signal.',
    suggestedFix: crawl.sslValid
      ? 'Maintain automatic certificate renewal and verify HTTP-to-HTTPS 301 redirects.'
      : 'Install a valid TLS/SSL certificate and permanently redirect all HTTP URLs to HTTPS.',
    priority: crawl.sslValid ? 'long_term' : 'critical',
    measuredValue: crawl.protocol.replace(':', '').toUpperCase(),
  });

  // 2. HTTP Status Code
  items.push({
    id: 'tech-status',
    title: 'Homepage HTTP Response Code',
    category: 'Crawlability',
    status: home.statusCode === 200 ? 'passed' : home.statusCode < 400 ? 'needs_improvement' : 'critical',
    description: `Homepage returned HTTP status ${home.statusCode}.`,
    affectedUrl: home.finalUrl,
    whyItMatters: 'Search engines expect a clean 200 OK response to crawl and index your primary landing page.',
    suggestedFix: home.statusCode === 200 ? 'No action required.' : 'Resolve server routing or redirect rules so the homepage returns 200 OK.',
    priority: home.statusCode === 200 ? 'long_term' : 'critical',
    measuredValue: String(home.statusCode),
  });

  // 3. Redirect Chains
  items.push({
    id: 'tech-redirects',
    title: 'Redirect Chain Efficiency',
    category: 'Crawlability',
    status:
      home.redirectChain.length === 0
        ? 'passed'
        : home.redirectChain.length === 1
          ? 'needs_improvement'
          : 'critical',
    description:
      home.redirectChain.length === 0
        ? 'No redirect hops detected when loading the target URL.'
        : `Detected ${home.redirectChain.length} redirect hop(s): ${home.redirectChain.join(' → ')}.`,
    affectedUrl: crawl.targetUrl,
    whyItMatters: 'Multi-hop redirect chains slow down page loads and dilute crawl efficiency.',
    suggestedFix: 'Update links and server rules to point directly to the canonical final URL.',
    priority: home.redirectChain.length > 1 ? 'high' : 'medium',
    measuredValue: `${home.redirectChain.length} hop(s)`,
  });

  // 4. Robots.txt
  items.push({
    id: 'tech-robots',
    title: 'Robots.txt Availability',
    category: 'Crawlability',
    status: !crawl.robots.found
      ? 'needs_improvement'
      : crawl.robots.blocksAll
        ? 'critical'
        : 'passed',
    description: crawl.robots.found
      ? crawl.robots.blocksAll
        ? 'robots.txt exists but contains a global Disallow: / directive blocking search crawlers.'
        : 'robots.txt is reachable and allows general crawling.'
      : 'No valid robots.txt file was found at the domain root.',
    affectedUrl: crawl.robots.url,
    whyItMatters: 'robots.txt guides search engine crawlers and declares your XML sitemap location.',
    suggestedFix: crawl.robots.blocksAll
      ? 'Remove Disallow: / unless you intentionally want the entire site de-indexed.'
      : 'Publish a clean /robots.txt file referencing your XML sitemap.',
    priority: crawl.robots.blocksAll ? 'critical' : crawl.robots.found ? 'long_term' : 'medium',
    measuredValue: crawl.robots.found ? (crawl.robots.blocksAll ? 'Blocks All' : 'Accessible') : 'Not Found',
  });

  // 5. XML Sitemap
  items.push({
    id: 'tech-sitemap',
    title: 'XML Sitemap Detection',
    category: 'Indexability',
    status: crawl.sitemap.found ? 'passed' : 'needs_improvement',
    description: crawl.sitemap.found
      ? `XML sitemap detected with approximately ${crawl.sitemap.urlCount} URL entries.`
      : 'No XML sitemap was detected at the standard or declared location.',
    affectedUrl: crawl.sitemap.url,
    whyItMatters: 'XML sitemaps help search engines discover new and updated pages quickly.',
    suggestedFix: crawl.sitemap.found
      ? 'Keep the sitemap automatically updated and submitted in Google Search Console.'
      : 'Generate an XML sitemap listing canonical indexable pages and reference it in robots.txt.',
    priority: crawl.sitemap.found ? 'long_term' : 'high',
    measuredValue: crawl.sitemap.found ? `${crawl.sitemap.urlCount} URLs` : 'Missing',
  });

  // 6. Canonical Tag
  items.push({
    id: 'tech-canonical',
    title: 'Canonical URL Tag',
    category: 'Indexability',
    status: home.canonicalUrl ? 'passed' : 'needs_improvement',
    description: home.canonicalUrl
      ? `Canonical tag set to ${home.canonicalUrl}.`
      : 'Homepage is missing a rel="canonical" link element.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'Canonical tags consolidate ranking signals and prevent duplicate URL issues.',
    suggestedFix: 'Add a self-referencing <link rel="canonical" href="..."> on every indexable page.',
    priority: home.canonicalUrl ? 'long_term' : 'high',
    measuredValue: home.canonicalUrl ? 'Present' : 'Missing',
  });

  // 7. Mobile Viewport
  items.push({
    id: 'tech-viewport',
    title: 'Mobile Viewport Meta Tag',
    category: 'Mobile SEO',
    status: home.viewport.includes('width=device-width') ? 'passed' : 'critical',
    description: home.viewport
      ? `Viewport configured as "${home.viewport}".`
      : 'Missing viewport meta tag for responsive mobile rendering.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'Search engines evaluate sites mobile-first; missing viewport tags cause broken mobile layouts.',
    suggestedFix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> in <head>.',
    priority: home.viewport.includes('width=device-width') ? 'long_term' : 'critical',
    measuredValue: home.viewport ? 'Responsive' : 'Missing',
  });

  // 8. Title & Meta
  const titleStatus = home.titleLength >= 30 && home.titleLength <= 65 ? 'passed' : home.titleLength === 0 ? 'critical' : 'needs_improvement';
  items.push({
    id: 'tech-title',
    title: 'Page Title Length & Presence',
    category: 'On-Page Technical',
    status: titleStatus,
    description: home.title
      ? `Title is ${home.titleLength} characters: "${home.title.slice(0, 70)}${home.title.length > 70 ? '...' : ''}".`
      : 'No <title> tag detected on homepage.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'The title tag is one of the strongest on-page relevance and click-through signals.',
    suggestedFix: 'Aim for a unique 50–60 character title containing your primary keyword and brand.',
    priority: titleStatus === 'critical' ? 'critical' : titleStatus === 'needs_improvement' ? 'high' : 'long_term',
    measuredValue: `${home.titleLength} chars`,
  });

  const metaStatus = home.metaDescriptionLength >= 110 && home.metaDescriptionLength <= 165 ? 'passed' : home.metaDescriptionLength === 0 ? 'needs_improvement' : 'needs_improvement';
  items.push({
    id: 'tech-meta-desc',
    title: 'Meta Description Optimization',
    category: 'On-Page Technical',
    status: metaStatus,
    description: home.metaDescription
      ? `Meta description is ${home.metaDescriptionLength} characters.`
      : 'Missing meta description on homepage.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'Well-written meta descriptions improve organic click-through rates from search results.',
    suggestedFix: 'Write a compelling 130–160 character description summarizing the page value and CTA.',
    priority: home.metaDescriptionLength === 0 ? 'high' : 'medium',
    measuredValue: `${home.metaDescriptionLength} chars`,
  });

  // 9. Broken Links
  items.push({
    id: 'tech-broken-links',
    title: 'Broken Links (Sample Check)',
    category: 'Crawlability',
    status: crawl.brokenLinks.length === 0 ? 'passed' : crawl.brokenLinks.length <= 1 ? 'needs_improvement' : 'critical',
    description:
      crawl.brokenLinks.length === 0
        ? `No broken links found among ${crawl.linksChecked} sampled URL(s).`
        : `Found ${crawl.brokenLinks.length} unreachable or 4xx/5xx link(s) out of ${crawl.linksChecked} checked.`,
    affectedUrl: crawl.brokenLinks[0]?.url || home.finalUrl,
    whyItMatters: 'Broken links frustrate users and waste crawler resources.',
    suggestedFix: 'Update or remove broken internal and external links immediately.',
    priority: crawl.brokenLinks.length > 0 ? 'high' : 'long_term',
    measuredValue: `${crawl.brokenLinks.length}/${crawl.linksChecked} failed`,
  });

  // 10. Structured Data / Schema
  items.push({
    id: 'tech-schema',
    title: 'Structured Data (JSON-LD Schema)',
    category: 'Rich Results & AI',
    status: home.schemaTypes.length > 0 ? 'passed' : 'needs_improvement',
    description:
      home.schemaTypes.length > 0
        ? `Detected schema types: ${home.schemaTypes.join(', ')}.`
        : 'No JSON-LD structured data found on the homepage.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'Schema markup improves rich snippet eligibility and helps AI answer engines parse entities accurately.',
    suggestedFix: 'Implement Organization, WebSite, FAQPage, and relevant LocalBusiness or Service JSON-LD.',
    priority: home.schemaTypes.length > 0 ? 'long_term' : 'high',
    measuredValue: home.schemaTypes.length > 0 ? `${home.schemaTypes.length} type(s)` : 'None',
  });

  // 11. Breadcrumb Schema
  items.push({
    id: 'tech-breadcrumb',
    title: 'Breadcrumb Structured Data',
    category: 'Rich Results & AI',
    status: home.hasBreadcrumbSchema ? 'passed' : 'needs_improvement',
    description: home.hasBreadcrumbSchema
      ? 'BreadcrumbList structured data detected.'
      : 'No BreadcrumbList schema found on crawled pages.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'Breadcrumbs clarify site hierarchy for both search engines and human visitors.',
    suggestedFix: 'Add BreadcrumbList JSON-LD on inner category, service, and article pages.',
    priority: 'medium',
    measuredValue: home.hasBreadcrumbSchema ? 'Present' : 'Not Detected',
  });

  // 12. Image Alt Attributes & Lazy Loading
  const totalImgs = crawl.pages.reduce((s, p) => s + p.imagesTotal, 0);
  const missingAlt = crawl.pages.reduce((s, p) => s + p.imagesMissingAlt, 0);
  const lazyCount = crawl.pages.reduce((s, p) => s + p.imagesLazyLoaded, 0);
  items.push({
    id: 'tech-img-alt',
    title: 'Image Alt Attributes',
    category: 'Image Optimisation',
    status: totalImgs === 0 || missingAlt === 0 ? 'passed' : missingAlt / Math.max(totalImgs, 1) > 0.3 ? 'critical' : 'needs_improvement',
    description:
      totalImgs === 0
        ? 'No <img> elements detected in initial HTML.'
        : `${missingAlt} of ${totalImgs} images across crawled pages are missing alt text.`,
    affectedUrl: home.finalUrl,
    whyItMatters: 'Alt attributes improve accessibility, image search rankings, and contextual page signals.',
    suggestedFix: 'Add descriptive, natural alt text to all meaningful images (empty alt="" only for decorative assets).',
    priority: missingAlt > 0 ? 'high' : 'long_term',
    measuredValue: totalImgs > 0 ? `${totalImgs - missingAlt}/${totalImgs} tagged` : '0 images',
  });

  items.push({
    id: 'tech-lazy-load',
    title: 'Image Lazy Loading',
    category: 'Performance',
    status: totalImgs <= 3 || lazyCount > 0 ? 'passed' : 'needs_improvement',
    description:
      totalImgs > 0
        ? `${lazyCount} of ${totalImgs} images specify native lazy loading or deferred src.`
        : 'No images detected requiring lazy-load checks.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'Deferring off-screen images reduces initial page weight and speeds up Largest Contentful Paint.',
    suggestedFix: 'Add loading="lazy" to below-the-fold images while keeping the hero image eager.',
    priority: 'medium',
    measuredValue: totalImgs > 0 ? `${lazyCount}/${totalImgs} lazy` : 'N/A',
  });

  // 13. JavaScript Rendering
  items.push({
    id: 'tech-js-render',
    title: 'Server-Rendered Content Visibility',
    category: 'Crawlability',
    status: crawl.jsHeavyIndicator ? 'needs_improvement' : 'passed',
    description: crawl.jsHeavyIndicator
      ? 'Minimal raw HTML text detected alongside heavy script usage; crawlers may depend on JavaScript execution.'
      : `Raw HTML contains ${home.wordCount} readable words immediately available to crawlers.`,
    affectedUrl: home.finalUrl,
    whyItMatters: 'Search and AI crawlers parse server-rendered HTML faster and more reliably than client-only SPAs.',
    suggestedFix: crawl.jsHeavyIndicator
      ? 'Implement SSR or static pre-rendering for primary landing pages and content hubs.'
      : 'Maintain server-side rendering for key content and headings.',
    priority: crawl.jsHeavyIndicator ? 'high' : 'long_term',
    measuredValue: `${home.wordCount} words HTML`,
  });

  // 14. Duplicate Content Signals
  const dupCount = crawl.duplicateTitles.length + crawl.duplicateMetaDescriptions.length + crawl.duplicateH1s.length;
  items.push({
    id: 'tech-duplicates',
    title: 'Duplicate Title / Meta / H1 Check',
    category: 'Indexability',
    status: dupCount === 0 ? 'passed' : 'needs_improvement',
    description:
      dupCount === 0
        ? `No duplicate titles, meta descriptions, or H1 tags across ${crawl.pagesCrawled} crawled page(s).`
        : `Detected ${crawl.duplicateTitles.length} duplicate title(s), ${crawl.duplicateMetaDescriptions.length} duplicate meta description(s), and ${crawl.duplicateH1s.length} duplicate H1(s).`,
    affectedUrl: home.finalUrl,
    whyItMatters: 'Duplicate metadata confuses search engines about which page should rank for a topic.',
    suggestedFix: 'Write unique titles, meta descriptions, and primary H1 headings for every page.',
    priority: dupCount > 0 ? 'high' : 'long_term',
    measuredValue: `${dupCount} duplicate(s)`,
  });

  // 15. Meta Robots Indexability
  const noindex = /noindex/i.test(home.metaRobots);
  items.push({
    id: 'tech-indexability',
    title: 'Indexability Directive (Meta Robots)',
    category: 'Indexability',
    status: noindex ? 'critical' : 'passed',
    description: noindex
      ? `Homepage includes restrictive robots meta tag: "${home.metaRobots}".`
      : 'No noindex directive found on the homepage.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'A stray noindex directive completely removes the page from search engine indexes.',
    suggestedFix: noindex ? 'Remove noindex from pages intended to attract organic search traffic.' : 'Continue keeping public pages indexable.',
    priority: noindex ? 'critical' : 'long_term',
    measuredValue: noindex ? 'Noindex Set' : 'Indexable',
  });

  // 16. Core Web Vitals / Server Response Time
  const serverSpeedStatus = home.responseTimeMs < 800 ? 'passed' : home.responseTimeMs < 1800 ? 'needs_improvement' : 'critical';
  items.push({
    id: 'tech-ttfb',
    title: 'Initial HTML Response Time',
    category: 'Performance',
    status: serverSpeedStatus,
    description: `Initial HTML responded in ${home.responseTimeMs} ms.`,
    affectedUrl: home.finalUrl,
    whyItMatters: 'Slow server response directly delays First Contentful Paint and Largest Contentful Paint.',
    suggestedFix: serverSpeedStatus === 'passed' ? 'Maintain server caching and CDN edge delivery.' : 'Enable full-page caching, optimize database queries, and serve via a CDN.',
    priority: serverSpeedStatus === 'critical' ? 'critical' : serverSpeedStatus === 'needs_improvement' ? 'medium' : 'long_term',
    measuredValue: `${home.responseTimeMs} ms`,
  });

  if (pageSpeed.mobile.available && pageSpeed.mobile.coreWebVitals.lcpMs !== null) {
    const lcp = pageSpeed.mobile.coreWebVitals.lcpMs;
    items.push({
      id: 'tech-cwv-lcp',
      title: 'Mobile Largest Contentful Paint (LCP)',
      category: 'Core Web Vitals',
      status: lcp <= 2500 ? 'passed' : lcp <= 4000 ? 'needs_improvement' : 'critical',
      description: `Google PageSpeed Insights measured mobile LCP at ${pageSpeed.mobile.coreWebVitals.lcpDisplay}.`,
      affectedUrl: home.finalUrl,
      whyItMatters: 'LCP measures loading speed of the primary hero element (target ≤ 2.5s).',
      suggestedFix: 'Preload hero images, compress large media into WebP/AVIF, and eliminate render-blocking CSS/JS.',
      priority: lcp > 4000 ? 'critical' : lcp > 2500 ? 'high' : 'long_term',
      measuredValue: pageSpeed.mobile.coreWebVitals.lcpDisplay,
    });
  }

  // 17. Security Headers
  items.push({
    id: 'tech-hsts',
    title: 'HSTS Security Header',
    category: 'Security & Trust',
    status: crawl.httpHeaders.strictTransportSecurity ? 'passed' : 'needs_improvement',
    description: crawl.httpHeaders.strictTransportSecurity
      ? 'Strict-Transport-Security header is active.'
      : 'Strict-Transport-Security (HSTS) header was not detected.',
    affectedUrl: home.finalUrl,
    whyItMatters: 'HSTS enforces encrypted HTTPS connections across repeat visits.',
    suggestedFix: 'Add Strict-Transport-Security: max-age=31536000; includeSubDomains to your server headers.',
    priority: 'medium',
    measuredValue: crawl.httpHeaders.strictTransportSecurity ? 'Enabled' : 'Not Set',
  });

  return items;
}

export function computeScores(
  crawl: CrawlReport,
  pageSpeed: PageSpeedReport,
  checklist: TechnicalCheckItem[],
  ai: AiAnalysisPayload,
): { scores: ScoreBreakdown; scoresMeta: AuditScoresMeta } {
  const home = crawl.pages[0];

  // Deterministic SEO score based on crawled on-page fundamentals
  let seo = 100;
  if (!home.title) seo -= 18;
  else if (home.titleLength < 30 || home.titleLength > 65) seo -= 6;
  if (!home.metaDescription) seo -= 12;
  else if (home.metaDescriptionLength < 100 || home.metaDescriptionLength > 165) seo -= 4;
  if (home.h1.length === 0) seo -= 14;
  else if (home.h1.length > 1) seo -= 5;
  if (home.h2.length === 0) seo -= 6;
  if (!home.canonicalUrl) seo -= 8;
  if (!home.openGraphPresent) seo -= 4;
  if (home.internalLinksCount < 3) seo -= 6;
  if (home.imagesTotal > 0 && home.imagesMissingAlt > 0) {
    seo -= Math.min(12, Math.round((home.imagesMissingAlt / home.imagesTotal) * 14));
  }
  if (!crawl.sitemap.found) seo -= 6;
  if (!crawl.robots.found || crawl.robots.blocksAll) seo -= crawl.robots.blocksAll ? 20 : 5;
  if (home.schemaTypes.length === 0) seo -= 6;
  if (crawl.duplicateTitles.length > 0) seo -= 5;
  if (/noindex/i.test(home.metaRobots)) seo -= 25;
  seo = clamp(seo);

  // Deterministic Technical SEO score directly from checklist results
  const passedCount = checklist.filter((c) => c.status === 'passed').length;
  const warnCount = checklist.filter((c) => c.status === 'needs_improvement').length;
  const technical = clamp(((passedCount + warnCount * 0.5) / Math.max(checklist.length, 1)) * 100);

  // Real PageSpeed Performance score (null if API unavailable — never fabricated!)
  let performance: number | null = null;
  const mobPerf = pageSpeed.mobile.scores.performance;
  const deskPerf = pageSpeed.desktop.scores.performance;
  if (mobPerf !== null && deskPerf !== null) {
    performance = Math.round(mobPerf * 0.65 + deskPerf * 0.35);
  } else if (mobPerf !== null) {
    performance = mobPerf;
  } else if (deskPerf !== null) {
    performance = deskPerf;
  }

  // Content, GEO, AEO, Local blend deterministic signals with Gemini evaluation
  const contentBase = clamp(
    (ai.scoreAdjustments.contentScore * 0.65) +
    (home.wordCount >= 500 ? 35 : home.wordCount >= 250 ? 25 : 12),
  );
  const geoBase = clamp(
    (ai.scoreAdjustments.geoScore * 0.65) +
    (home.schemaTypes.length > 0 ? 12 : 0) +
    (home.hasFaqSection ? 10 : 0) +
    (home.hasAuthorInfo || home.hasOrganizationSchema ? 10 : 0) +
    (home.wordCount >= 400 ? 5 : 0),
  );
  const aeoBase = clamp(
    (ai.scoreAdjustments.aeoScore * 0.65) +
    (home.hasFaqSchema ? 15 : 0) +
    (home.questionHeadingsCount >= 2 ? 12 : home.questionHeadingsCount === 1 ? 6 : 0) +
    (home.hasFaqSection ? 8 : 0),
  );
  const localBase = clamp(
    (ai.scoreAdjustments.localScore * 0.65) +
    (home.hasLocalBusinessSchema ? 15 : 0) +
    (home.contactPhones.length > 0 ? 10 : 0) +
    (home.contactEmails.length > 0 ? 5 : 0) +
    (home.hasAddressIndicator ? 8 : 0),
  );

  // Weighted overall digital marketing score
  const weights: Array<{ score: number; weight: number }> = [
    { score: seo, weight: 0.24 },
    { score: technical, weight: 0.20 },
    { score: contentBase, weight: 0.16 },
    { score: geoBase, weight: 0.12 },
    { score: aeoBase, weight: 0.10 },
    { score: localBase, weight: 0.06 },
  ];
  if (performance !== null) {
    weights.push({ score: performance, weight: 0.12 });
  }
  const totalWeight = weights.reduce((s, w) => s + w.weight, 0);
  const overall = clamp(weights.reduce((s, w) => s + w.score * w.weight, 0) / totalWeight);

  const scores: ScoreBreakdown = {
    overall,
    seo,
    technical,
    content: contentBase,
    geo: geoBase,
    aeo: aeoBase,
    local: localBase,
    performance,
  };

  const scoresMeta: AuditScoresMeta = {
    overall: {
      label: 'Overall Growth Score',
      score: overall,
      explanation: 'Weighted composite of measured SEO, Technical, Content, GEO, AEO, Local SEO, and live PageSpeed signals.',
      topAction: ai.recommendations[0]?.title || 'Review priority technical and on-page fixes.',
      dataSource: 'Live Crawl + AI Analysis',
    },
    seo: {
      label: 'SEO Score',
      score: seo,
      explanation: 'On-page metadata, heading hierarchy, canonicals, internal links, sitemap, and robots compliance.',
      topAction: seo < 80 ? 'Optimize title, meta description, H1 structure, and missing alt tags.' : 'Expand internal linking and topic authority.',
      dataSource: 'Live HTML Crawl',
    },
    technical: {
      label: 'Technical SEO',
      score: technical,
      explanation: `${passedCount} passed, ${warnCount} needs improvement, ${checklist.filter((c) => c.status === 'critical').length} critical checks.`,
      topAction: checklist.find((c) => c.status === 'critical')?.title || checklist.find((c) => c.status === 'needs_improvement')?.title || 'Maintain clean crawl health.',
      dataSource: 'Live HTTP & HTML Checks',
    },
    content: {
      label: 'Content Quality',
      score: contentBase,
      explanation: `Depth (${home.wordCount} words on homepage), readability (${home.readingLevel}), intent match, and CTA clarity.`,
      topAction: ai.contentEvaluation.missingSections[0] ? `Add section: ${ai.contentEvaluation.missingSections[0]}` : 'Enrich core pages with concrete proof and CTAs.',
      dataSource: 'Live Crawl + Gemini',
    },
    geo: {
      label: 'GEO Readiness',
      score: geoBase,
      explanation: 'Readiness for Google AI Overviews, ChatGPT Search, Perplexity, Gemini, and Copilot citations.',
      topAction: ai.geoAnalysis.citationRecommendations[0] || 'Strengthen entity consistency and structured citations.',
      dataSource: 'Schema & Content + Gemini',
    },
    aeo: {
      label: 'AEO Readiness',
      score: aeoBase,
      explanation: 'Question-led headings, concise answer blocks, FAQ markup, and featured snippet formatting.',
      topAction: ai.aeoAnalysis.formattingRecommendations[0] || 'Add structured FAQ blocks answering high-intent questions.',
      dataSource: 'Heading & FAQ Scan + Gemini',
    },
    local: {
      label: 'Local SEO',
      score: localBase,
      explanation: 'NAP consistency, LocalBusiness schema, contact visibility, and location targeting (GBP not connected).',
      topAction: home.hasLocalBusinessSchema ? 'Expand location-specific landing pages.' : 'Add LocalBusiness schema and visible NAP details.',
      dataSource: 'HTML NAP & Schema Scan',
    },
    performance: {
      label: 'Performance',
      score: performance,
      explanation:
        performance !== null
          ? 'Weighted Google PageSpeed Insights score (65% mobile, 35% desktop).'
          : 'Live Google PageSpeed Insights data was unavailable or rate-limited during this audit.',
      topAction: pageSpeed.mobile.bottlenecks[0]?.title || (performance === null ? 'Configure PAGESPEED_API_KEY for guaranteed quotas.' : 'Continue monitoring Core Web Vitals.'),
      dataSource: performance !== null ? 'Google PageSpeed Insights' : 'API Unavailable',
    },
  };

  return { scores, scoresMeta };
}
