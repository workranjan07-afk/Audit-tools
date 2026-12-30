import * as cheerio from 'cheerio';
import type {
  BrokenLinkSample,
  CompetitorSnapshot,
  CrawledPage,
  CrawlReport,
  RobotsInfo,
  SitemapInfo,
} from '../src/types/audit.ts';
import { safeFetch } from './security.ts';

function estimateReadability(text: string): { avgSentenceLength: number; readingLevel: string } {
  const words = text.split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 5);
  const sentenceCount = Math.max(sentences.length, 1);
  const avg = Number((words.length / sentenceCount).toFixed(1));
  let readingLevel = 'Clear & Accessible';
  if (avg > 26) readingLevel = 'Dense / Complex';
  else if (avg > 20) readingLevel = 'Moderate / Professional';
  else if (avg > 12) readingLevel = 'Clear & Accessible';
  else readingLevel = 'Concise / Easy to Scan';
  return { avgSentenceLength: avg, readingLevel };
}

function extractSchemaTypes($: cheerio.CheerioAPI): {
  types: string[];
  hasBreadcrumb: boolean;
  hasLocalBusiness: boolean;
  hasFaq: boolean;
  hasOrganization: boolean;
} {
  const typesSet = new Set<string>();
  const collectTypes = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(collectTypes);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj['@type'] === 'string') {
      typesSet.add(obj['@type']);
    } else if (Array.isArray(obj['@type'])) {
      obj['@type'].forEach((t) => {
        if (typeof t === 'string') typesSet.add(t);
      });
    }
    if (obj['@graph']) collectTypes(obj['@graph']);
  };

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      collectTypes(parsed);
    } catch {
      // Malformed JSON-LD ignored safely
    }
  });

  const types = Array.from(typesSet).slice(0, 20);
  const lower = types.map((t) => t.toLowerCase());
  return {
    types,
    hasBreadcrumb: lower.some((t) => t.includes('breadcrumb')),
    hasLocalBusiness: lower.some((t) => t.includes('localbusiness') || t.includes('store') || t.includes('restaurant') || t.includes('medicalbusiness') || t.includes('legalservice') || t.includes('automotivebusiness')),
    hasFaq: lower.some((t) => t.includes('faq')),
    hasOrganization: lower.some((t) => t.includes('organization') || t.includes('corporation')),
  };
}

function parsePage(
  url: string,
  finalUrl: string,
  statusCode: number,
  responseTimeMs: number,
  redirectChain: string[],
  html: string,
): CrawledPage {
  const $ = cheerio.load(html);
  const parsedFinal = new URL(finalUrl);
  const baseOrigin = parsedFinal.origin;

  // Strip non-content elements for body text extraction
  const clone = cheerio.load(html);
  clone('script, style, noscript, svg, template').remove();
  const bodyTextRaw = clone('body').text().replace(/\s+/g, ' ').trim();
  const words = bodyTextRaw.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const { avgSentenceLength, readingLevel } = estimateReadability(bodyTextRaw);

  const title = $('title').first().text().replace(/\s+/g, ' ').trim();
  const metaDescription = ($('meta[name="description"]').attr('content') || '').replace(/\s+/g, ' ').trim();
  const canonicalUrl = $('link[rel="canonical"]').attr('href') || '';
  const metaRobots = $('meta[name="robots"]').attr('content') || '';
  const viewport = $('meta[name="viewport"]').attr('content') || '';
  const lang = $('html').attr('lang') || '';

  const h1 = $('h1').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean).slice(0, 10);
  const h2 = $('h2').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean).slice(0, 20);
  const h3 = $('h3').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean).slice(0, 25);

  let imagesTotal = 0;
  let imagesMissingAlt = 0;
  let imagesLazyLoaded = 0;
  $('img').each((_, el) => {
    imagesTotal += 1;
    const alt = $(el).attr('alt');
    if (alt === undefined || alt.trim() === '') {
      imagesMissingAlt += 1;
    }
    const loading = ($(el).attr('loading') || '').toLowerCase();
    if (loading === 'lazy' || $(el).attr('data-src')) {
      imagesLazyLoaded += 1;
    }
  });

  const internalUrlsSet = new Set<string>();
  const externalUrlsSet = new Set<string>();
  let internalLinksCount = 0;
  let externalLinksCount = 0;

  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
      return;
    }
    try {
      const resolved = new URL(href, parsedFinal);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
      resolved.hash = '';
      if (resolved.origin === baseOrigin) {
        internalLinksCount += 1;
        internalUrlsSet.add(resolved.toString());
      } else {
        externalLinksCount += 1;
        externalUrlsSet.add(resolved.toString());
      }
    } catch {
      // ignore invalid href
    }
  });

  const schema = extractSchemaTypes($);

  const openGraphPresent = Boolean(
    $('meta[property="og:title"]').attr('content') ||
    $('meta[property="og:description"]').attr('content') ||
    $('meta[property="og:image"]').attr('content'),
  );

  const allHeadings = [...h1, ...h2, ...h3];
  const questionPattern = /(\?$|^(how|what|why|when|where|who|which|can|does|is|are|should|do)\b)/i;
  const questionHeadingsCount = allHeadings.filter((h) => questionPattern.test(h)).length;
  const hasFaqSection =
    schema.hasFaq ||
    /frequently asked questions|\bfaq\b/i.test(bodyTextRaw) ||
    questionHeadingsCount >= 2;

  const ctaPattern = /\b(get started|start free|book|schedule|contact|buy now|shop now|request|quote|demo|sign up|try free|download|audit|consult|call now|order)\b/i;
  const ctaSamples: string[] = [];
  $('a, button').each((_, el) => {
    const txt = $(el).text().replace(/\s+/g, ' ').trim();
    if (txt.length >= 3 && txt.length <= 48 && ctaPattern.test(txt)) {
      if (!ctaSamples.includes(txt) && ctaSamples.length < 10) {
        ctaSamples.push(txt);
      }
    }
  });

  const emailMatches = Array.from(new Set(bodyTextRaw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])).slice(0, 5);
  const phoneMatches = Array.from(
    new Set(
      ($('a[href^="tel:"]')
        .map((_, el) => ($(el).attr('href') || '').replace(/^tel:/i, '').trim())
        .get()
        .concat(bodyTextRaw.match(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/g) || []))
        .filter((p) => p.replace(/\D/g, '').length >= 7),
    ),
  ).slice(0, 5);

  const hasAddressIndicator = Boolean(
    $('address').length > 0 ||
    /\b(street|st\.|avenue|ave\.|boulevard|blvd\.|road|rd\.|suite|ste\.|floor|zip|postal)\b/i.test(bodyTextRaw),
  );

  const hasAuthorInfo = Boolean(
    $('meta[name="author"]').attr('content') ||
    $('[rel="author"], .author, [itemprop="author"]').length > 0 ||
    schema.types.some((t) => t.toLowerCase().includes('person')),
  );

  return {
    url,
    finalUrl,
    statusCode,
    responseTimeMs,
    redirectChain,
    isHttps: parsedFinal.protocol === 'https:',
    title,
    titleLength: title.length,
    metaDescription,
    metaDescriptionLength: metaDescription.length,
    canonicalUrl,
    metaRobots,
    viewport,
    lang,
    h1,
    h2,
    h3,
    wordCount,
    readingLevel,
    avgSentenceLength,
    imagesTotal,
    imagesMissingAlt,
    imagesLazyLoaded,
    internalLinksCount,
    externalLinksCount,
    schemaTypes: schema.types,
    hasBreadcrumbSchema: schema.hasBreadcrumb,
    hasLocalBusinessSchema: schema.hasLocalBusiness,
    hasFaqSchema: schema.hasFaq,
    hasOrganizationSchema: schema.hasOrganization,
    hasAuthorInfo,
    openGraphPresent,
    questionHeadingsCount,
    hasFaqSection,
    ctaCount: ctaSamples.length,
    ctaSamples,
    contactEmails: emailMatches,
    contactPhones: phoneMatches,
    hasAddressIndicator,
    bodyTextSample: bodyTextRaw.slice(0, 2800),
    internalUrlsSample: Array.from(internalUrlsSet).slice(0, 25),
    externalUrlsSample: Array.from(externalUrlsSet).slice(0, 15),
  };
}

function isDisallowedByRobots(robotsTxt: string, path: string): boolean {
  const lines = robotsTxt.split(/\r?\n/);
  let appliesToAll = false;
  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const [keyRaw, ...rest] = line.split(':');
    const key = keyRaw.trim().toLowerCase();
    const val = rest.join(':').trim();
    if (key === 'user-agent') {
      appliesToAll = val === '*' || val.toLowerCase().includes('adrush');
    } else if (appliesToAll && key === 'disallow' && val === '/') {
      return true;
    } else if (appliesToAll && key === 'disallow' && val.length > 1 && path.startsWith(val)) {
      return true;
    }
  }
  return false;
}

export async function crawlWebsite(targetUrl: string, maxPages = 5): Promise<CrawlReport> {
  const warnings: string[] = [];
  const homeRes = await safeFetch(targetUrl, { timeoutMs: 14000, maxBytes: 1_800_000 });
  const finalParsed = new URL(homeRes.finalUrl);
  const origin = finalParsed.origin;

  const contentType = homeRes.headers.get('content-type') || '';
  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml') && !homeRes.bodyText.toLowerCase().includes('<html')) {
    warnings.push(`Homepage returned content-type "${contentType || 'unknown'}", which may limit HTML parsing.`);
  }

  const homePage = parsePage(
    targetUrl,
    homeRes.finalUrl,
    homeRes.statusCode,
    homeRes.responseTimeMs,
    homeRes.redirectChain,
    homeRes.bodyText,
  );

  // Detect JS-heavy SPA indicators
  const scriptCount = (homeRes.bodyText.match(/<script\b/gi) || []).length;
  const jsHeavyIndicator = homePage.wordCount < 120 && scriptCount >= 5;

  // Fetch robots.txt
  const robotsUrl = `${origin}/robots.txt`;
  const robots: RobotsInfo = {
    found: false,
    url: robotsUrl,
    statusCode: null,
    blocksAll: false,
    sitemapDeclared: [],
    contentPreview: '',
  };
  let robotsRaw = '';
  try {
    const robotsRes = await safeFetch(robotsUrl, { timeoutMs: 6000, maxBytes: 100_000 });
    robots.statusCode = robotsRes.statusCode;
    if (robotsRes.statusCode >= 200 && robotsRes.statusCode < 300 && !robotsRes.bodyText.toLowerCase().includes('<!doctype html')) {
      robots.found = true;
      robotsRaw = robotsRes.bodyText;
      robots.contentPreview = robotsRaw.slice(0, 600);
      robots.blocksAll = isDisallowedByRobots(robotsRaw, '/');
      const smMatches = robotsRaw.match(/^\s*sitemap:\s*(\S+)/gim) || [];
      robots.sitemapDeclared = smMatches.map((m) => m.replace(/^\s*sitemap:\s*/i, '').trim()).slice(0, 5);
    }
  } catch {
    warnings.push('Could not retrieve robots.txt within timeout.');
  }

  // Fetch sitemap.xml
  const sitemapCandidate = robots.sitemapDeclared[0] || `${origin}/sitemap.xml`;
  const sitemap: SitemapInfo = {
    found: false,
    url: sitemapCandidate,
    statusCode: null,
    urlCount: 0,
  };
  try {
    const smRes = await safeFetch(sitemapCandidate, { timeoutMs: 7000, maxBytes: 500_000 });
    sitemap.statusCode = smRes.statusCode;
    if (smRes.statusCode >= 200 && smRes.statusCode < 300 && smRes.bodyText.includes('<loc>')) {
      sitemap.found = true;
      const locs = smRes.bodyText.match(/<loc>/gi) || [];
      sitemap.urlCount = locs.length;
    }
  } catch {
    // Sitemap absent or unreachable
  }

  // Crawl up to (maxPages - 1) priority internal pages while respecting robots.txt
  const pages: CrawledPage[] = [homePage];
  const priorityPathPattern = /(about|service|product|pricing|contact|blog|faq|solution|feature|location)/i;
  const candidateInternal = homePage.internalUrlsSample
    .filter((u) => {
      try {
        const p = new URL(u);
        if (p.toString() === homeRes.finalUrl) return false;
        if (/\.(pdf|jpg|jpeg|png|gif|svg|webp|zip|mp4|css|js)$/i.test(p.pathname)) return false;
        if (robots.found && isDisallowedByRobots(robotsRaw, p.pathname)) return false;
        return true;
      } catch {
        return false;
      }
    })
    .sort((a, b) => {
      const aMatch = priorityPathPattern.test(a) ? 0 : 1;
      const bMatch = priorityPathPattern.test(b) ? 0 : 1;
      return aMatch - bMatch;
    })
    .slice(0, Math.max(0, maxPages - 1));

  const crawlResults = await Promise.allSettled(
    candidateInternal.map(async (pageUrl) => {
      const res = await safeFetch(pageUrl, { timeoutMs: 8000, maxBytes: 900_000 });
      return parsePage(pageUrl, res.finalUrl, res.statusCode, res.responseTimeMs, res.redirectChain, res.bodyText);
    }),
  );

  for (const r of crawlResults) {
    if (r.status === 'fulfilled' && r.value.statusCode < 500) {
      pages.push(r.value);
    }
  }

  // Sample broken link checks (capped at 6 unique links for speed & politeness)
  const linksToCheck = Array.from(
    new Set([...homePage.internalUrlsSample.slice(0, 4), ...homePage.externalUrlsSample.slice(0, 2)]),
  ).slice(0, 6);
  const brokenLinks: BrokenLinkSample[] = [];
  const linkChecks = await Promise.allSettled(
    linksToCheck.map(async (linkUrl) => {
      try {
        const res = await safeFetch(linkUrl, { method: 'HEAD', timeoutMs: 5000, maxBytes: 4096, maxRedirects: 3 });
        if (res.statusCode === 405 || res.statusCode === 403) {
          // Some servers block HEAD; ignore false positive
          return null;
        }
        if (res.statusCode >= 400) {
          return { url: linkUrl, statusCode: res.statusCode, sourceUrl: homeRes.finalUrl } as BrokenLinkSample;
        }
        return null;
      } catch (err) {
        return {
          url: linkUrl,
          statusCode: null,
          error: err instanceof Error ? err.message : 'Unreachable',
          sourceUrl: homeRes.finalUrl,
        } as BrokenLinkSample;
      }
    }),
  );
  for (const check of linkChecks) {
    if (check.status === 'fulfilled' && check.value) {
      brokenLinks.push(check.value);
    }
  }

  // Detect duplicate titles, meta descriptions, and H1s across crawled pages
  const titleCounts = new Map<string, number>();
  const metaCounts = new Map<string, number>();
  const h1Counts = new Map<string, number>();
  for (const p of pages) {
    if (p.title) titleCounts.set(p.title, (titleCounts.get(p.title) || 0) + 1);
    if (p.metaDescription) metaCounts.set(p.metaDescription, (metaCounts.get(p.metaDescription) || 0) + 1);
    if (p.h1[0]) h1Counts.set(p.h1[0], (h1Counts.get(p.h1[0]) || 0) + 1);
  }

  const duplicateTitles = Array.from(titleCounts.entries()).filter(([, c]) => c > 1).map(([t]) => t);
  const duplicateMetaDescriptions = Array.from(metaCounts.entries()).filter(([, c]) => c > 1).map(([t]) => t);
  const duplicateH1s = Array.from(h1Counts.entries()).filter(([, c]) => c > 1).map(([t]) => t);

  if (jsHeavyIndicator) {
    warnings.push('Homepage contains minimal server-rendered text with multiple script tags. Client-side JavaScript rendering may limit search crawler visibility.');
  }

  return {
    targetUrl,
    finalUrl: homeRes.finalUrl,
    hostname: finalParsed.hostname,
    protocol: finalParsed.protocol,
    crawledAt: new Date().toISOString(),
    pagesCrawled: pages.length,
    pages,
    robots,
    sitemap,
    brokenLinks,
    linksChecked: linksToCheck.length,
    duplicateTitles,
    duplicateMetaDescriptions,
    duplicateH1s,
    sslValid: finalParsed.protocol === 'https:',
    jsHeavyIndicator,
    httpHeaders: {
      xFrameOptions: homeRes.headers.get('x-frame-options'),
      contentSecurityPolicy: homeRes.headers.get('content-security-policy'),
      strictTransportSecurity: homeRes.headers.get('strict-transport-security'),
      contentEncoding: homeRes.headers.get('content-encoding'),
    },
    warnings,
  };
}

export async function crawlCompetitor(url: string): Promise<CompetitorSnapshot> {
  let hostname = url;
  try {
    hostname = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname;
  } catch {
    // keep raw
  }

  try {
    const res = await safeFetch(url, { timeoutMs: 10000, maxBytes: 1_200_000 });
    const parsedUrl = new URL(res.finalUrl);
    hostname = parsedUrl.hostname;
    const page = parsePage(url, res.finalUrl, res.statusCode, res.responseTimeMs, res.redirectChain, res.bodyText);

    // Quick robots & sitemap check
    let hasRobots = false;
    let hasSitemap = false;
    try {
      const r = await safeFetch(`${parsedUrl.origin}/robots.txt`, { method: 'HEAD', timeoutMs: 4000 });
      hasRobots = r.statusCode >= 200 && r.statusCode < 300;
    } catch {
      hasRobots = false;
    }
    try {
      const s = await safeFetch(`${parsedUrl.origin}/sitemap.xml`, { method: 'HEAD', timeoutMs: 4000 });
      hasSitemap = s.statusCode >= 200 && s.statusCode < 300;
    } catch {
      hasSitemap = false;
    }

    return {
      url: res.finalUrl,
      hostname,
      accessible: res.statusCode >= 200 && res.statusCode < 400,
      title: page.title,
      metaDescription: page.metaDescription,
      h1: page.h1[0] || '',
      h2Count: page.h2.length,
      wordCount: page.wordCount,
      imagesCount: page.imagesTotal,
      imagesMissingAlt: page.imagesMissingAlt,
      schemaTypes: page.schemaTypes,
      hasRobots,
      hasSitemap,
      isHttps: page.isHttps,
      ctaCount: page.ctaCount,
      responseTimeMs: page.responseTimeMs,
      keyThemes: [...page.h1, ...page.h2].slice(0, 6),
    };
  } catch (err) {
    return {
      url,
      hostname,
      accessible: false,
      errorMessage: err instanceof Error ? err.message : 'Unable to access competitor website.',
      title: '',
      metaDescription: '',
      h1: '',
      h2Count: 0,
      wordCount: 0,
      imagesCount: 0,
      imagesMissingAlt: 0,
      schemaTypes: [],
      hasRobots: false,
      hasSitemap: false,
      isHttps: false,
      ctaCount: 0,
      responseTimeMs: 0,
      keyThemes: [],
    };
  }
}
