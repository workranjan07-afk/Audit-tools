import { GoogleGenAI } from '@google/genai';
import type {
  AiAnalysisPayload,
  AuditInput,
  CompetitorComparison,
  CompetitorSnapshot,
  CrawlReport,
  PageSpeedReport,
  RewriteResult,
} from '../src/types/audit.ts';

let clientInstance: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return clientInstance;
}

function parseJsonSafe<T>(raw: string | undefined, context: string): T {
  const text = raw?.trim();
  if (!text) {
    throw new Error(`Gemini returned an empty response for ${context}.`);
  }
  const stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(stripped) as T;
  } catch {
    throw new Error(`Gemini returned invalid JSON for ${context}.`);
  }
}

async function runStructuredInteraction<T>(params: {
  context: string;
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<T> {
  const ai = getAiClient();
  const timeoutMs = params.timeoutMs ?? 60_000;

  const attemptOnce = async (): Promise<T> => {
    const timeoutPromise = new Promise<never>((_, reject) => {
      const t = setTimeout(() => reject(new Error(`${params.context} timed out after ${Math.round(timeoutMs / 1000)}s.`)), timeoutMs);
      t.unref?.();
    });

    const callPromise = ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: params.systemInstruction,
      input: params.input,
      store: false,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: params.schema,
      },
    });

    const interaction = await Promise.race([callPromise, timeoutPromise]);
    return parseJsonSafe<T>(interaction.output_text, params.context);
  };

  try {
    return await attemptOnce();
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const shouldRetry = /5\d\d|ECONNRESET|ETIMEDOUT|fetch failed|invalid JSON/i.test(msg);
    if (shouldRetry) {
      return await attemptOnce();
    }
    throw err;
  }
}

const SEO_KEYWORDS_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: { type: 'string' },
    sitePositioning: { type: 'string' },
    seoIssues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          severity: { type: 'string', enum: ['passed', 'needs_improvement', 'critical'] },
          explanation: { type: 'string' },
          solution: { type: 'string' },
          priority: { type: 'string', enum: ['critical', 'high', 'medium', 'long_term'] },
        },
        required: ['title', 'severity', 'explanation', 'solution', 'priority'],
      },
    },
    offPageNote: { type: 'string' },
    externalLinkOpportunities: { type: 'array', items: { type: 'string' } },
    keywordOpportunities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          keyword: { type: 'string' },
          cluster: { type: 'string' },
          type: { type: 'string', enum: ['primary', 'secondary', 'long_tail', 'question', 'local'] },
          intent: { type: 'string', enum: ['informational', 'commercial', 'transactional', 'navigational'] },
          relevance: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          competition: { type: 'string', enum: ['Estimated – API Not Connected', 'Low', 'Medium', 'High'] },
          opportunity: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          suggestedLandingPage: { type: 'string' },
        },
        required: ['keyword', 'cluster', 'type', 'intent', 'relevance', 'competition', 'opportunity', 'suggestedLandingPage'],
      },
    },
    competitorKeywordGaps: { type: 'array', items: { type: 'string' } },
    locationKeywords: { type: 'array', items: { type: 'string' } },
    scoreAdjustments: {
      type: 'object',
      properties: {
        contentScore: { type: 'number' },
        geoScore: { type: 'number' },
        aeoScore: { type: 'number' },
        localScore: { type: 'number' },
      },
      required: ['contentScore', 'geoScore', 'aeoScore', 'localScore'],
    },
  },
  required: [
    'executiveSummary',
    'sitePositioning',
    'seoIssues',
    'offPageNote',
    'externalLinkOpportunities',
    'keywordOpportunities',
    'competitorKeywordGaps',
    'locationKeywords',
    'scoreAdjustments',
  ],
};

const CONTENT_BLOGS_SCHEMA = {
  type: 'object',
  properties: {
    contentEvaluation: {
      type: 'object',
      properties: {
        qualityNotes: { type: 'string' },
        readabilityNotes: { type: 'string' },
        intentAlignment: { type: 'string' },
        originalityNotes: { type: 'string' },
        conversionNotes: { type: 'string' },
        missingSections: { type: 'array', items: { type: 'string' } },
        recommendations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              currentState: { type: 'string' },
              recommendedFix: { type: 'string' },
              category: {
                type: 'string',
                enum: ['Meta Title', 'Meta Description', 'Heading Structure', 'Content Depth', 'CTA & Conversion', 'Internal Linking', 'Missing Section'],
              },
              priority: { type: 'string', enum: ['critical', 'high', 'medium', 'long_term'] },
            },
            required: ['title', 'currentState', 'recommendedFix', 'category', 'priority'],
          },
        },
      },
      required: ['qualityNotes', 'readabilityNotes', 'intentAlignment', 'originalityNotes', 'conversionNotes', 'missingSections', 'recommendations'],
    },
    blogOpportunities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          primaryKeyword: { type: 'string' },
          secondaryKeywords: { type: 'array', items: { type: 'string' } },
          intent: { type: 'string' },
          targetAudience: { type: 'string' },
          outline: { type: 'array', items: { type: 'string' } },
          ctaRecommendation: { type: 'string' },
        },
        required: ['title', 'primaryKeyword', 'secondaryKeywords', 'intent', 'targetAudience', 'outline', 'ctaRecommendation'],
      },
    },
  },
  required: ['contentEvaluation', 'blogOpportunities'],
};

const GEO_AEO_LOCAL_ACTIONS_SCHEMA = {
  type: 'object',
  properties: {
    geoAnalysis: {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        entityConsistency: { type: 'string' },
        authoritySignals: { type: 'string' },
        directAnswerReadiness: { type: 'string' },
        citationRecommendations: { type: 'array', items: { type: 'string' } },
        platformGuidance: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              platform: { type: 'string', enum: ['Google AI Overviews', 'ChatGPT Search', 'Perplexity', 'Gemini', 'Microsoft Copilot'] },
              focusArea: { type: 'string' },
              readinessNote: { type: 'string' },
              recommendations: { type: 'array', items: { type: 'string' } },
            },
            required: ['platform', 'focusArea', 'readinessNote', 'recommendations'],
          },
        },
      },
      required: ['summary', 'entityConsistency', 'authoritySignals', 'directAnswerReadiness', 'citationRecommendations', 'platformGuidance'],
    },
    aeoAnalysis: {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        voiceSearchReadiness: { type: 'string' },
        conversationalQueries: { type: 'array', items: { type: 'string' } },
        featuredSnippetOpportunities: { type: 'array', items: { type: 'string' } },
        faqs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              suggestedAnswer: { type: 'string' },
              targetSnippetType: { type: 'string', enum: ['Paragraph', 'List', 'Table', 'FAQ Schema'] },
            },
            required: ['question', 'suggestedAnswer', 'targetSnippetType'],
          },
        },
        formattingRecommendations: { type: 'array', items: { type: 'string' } },
      },
      required: ['summary', 'voiceSearchReadiness', 'conversationalQueries', 'featuredSnippetOpportunities', 'faqs', 'formattingRecommendations'],
    },
    localSeoAnalysis: {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        gbpNote: { type: 'string' },
        reviewStrategy: { type: 'array', items: { type: 'string' } },
        checklist: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              status: { type: 'string', enum: ['passed', 'needs_improvement', 'critical'] },
              detail: { type: 'string' },
              recommendation: { type: 'string' },
            },
            required: ['title', 'status', 'detail', 'recommendation'],
          },
        },
      },
      required: ['summary', 'gbpNote', 'reviewStrategy', 'checklist'],
    },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          module: { type: 'string', enum: ['SEO', 'Technical SEO', 'Content', 'GEO', 'AEO', 'Local SEO', 'Performance', 'Competitors'] },
          priority: { type: 'string', enum: ['critical', 'high', 'medium', 'long_term'] },
          difficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Complex'] },
          expectedImpact: { type: 'string' },
          problem: { type: 'string' },
          whyItMatters: { type: 'string' },
          solution: { type: 'string' },
          steps: { type: 'array', items: { type: 'string' } },
        },
        required: ['id', 'title', 'module', 'priority', 'difficulty', 'expectedImpact', 'problem', 'whyItMatters', 'solution', 'steps'],
      },
    },
  },
  required: ['geoAnalysis', 'aeoAnalysis', 'localSeoAnalysis', 'recommendations'],
};

function buildCrawlDigest(crawl: CrawlReport, pageSpeed: PageSpeedReport, input: AuditInput): string {
  const home = crawl.pages[0];
  return JSON.stringify({
    businessContext: {
      url: crawl.finalUrl,
      businessName: input.businessName || crawl.hostname,
      targetCountry: input.targetCountry,
      targetLocation: input.targetLocation || 'Not specified',
      industry: input.industry,
      targetAudience: input.targetAudience,
      businessObjective: input.businessObjective,
    },
    crawlSummary: {
      pagesCrawled: crawl.pagesCrawled,
      sslValid: crawl.sslValid,
      robotsFound: crawl.robots.found,
      robotsBlocksAll: crawl.robots.blocksAll,
      sitemapFound: crawl.sitemap.found,
      sitemapUrls: crawl.sitemap.urlCount,
      brokenLinksCount: crawl.brokenLinks.length,
      linksChecked: crawl.linksChecked,
      jsHeavyIndicator: crawl.jsHeavyIndicator,
      duplicateTitles: crawl.duplicateTitles.length,
      duplicateMeta: crawl.duplicateMetaDescriptions.length,
      duplicateH1: crawl.duplicateH1s.length,
    },
    homepage: {
      title: home.title,
      titleLength: home.titleLength,
      metaDescription: home.metaDescription,
      metaDescriptionLength: home.metaDescriptionLength,
      h1: home.h1,
      h2: home.h2.slice(0, 10),
      h3: home.h3.slice(0, 8),
      wordCount: home.wordCount,
      readingLevel: home.readingLevel,
      imagesTotal: home.imagesTotal,
      imagesMissingAlt: home.imagesMissingAlt,
      internalLinksCount: home.internalLinksCount,
      externalLinksCount: home.externalLinksCount,
      schemaTypes: home.schemaTypes,
      hasBreadcrumbSchema: home.hasBreadcrumbSchema,
      hasLocalBusinessSchema: home.hasLocalBusinessSchema,
      hasFaqSchema: home.hasFaqSchema,
      hasOrganizationSchema: home.hasOrganizationSchema,
      hasAuthorInfo: home.hasAuthorInfo,
      questionHeadingsCount: home.questionHeadingsCount,
      hasFaqSection: home.hasFaqSection,
      ctaSamples: home.ctaSamples,
      contactEmails: home.contactEmails,
      contactPhones: home.contactPhones,
      hasAddressIndicator: home.hasAddressIndicator,
      bodyTextSample: home.bodyTextSample.slice(0, 1600),
    },
    otherPages: crawl.pages.slice(1).map((p) => ({
      url: p.finalUrl,
      title: p.title,
      h1: p.h1[0] || '',
      wordCount: p.wordCount,
    })),
    pageSpeed: {
      mobileAvailable: pageSpeed.mobile.available,
      mobilePerformance: pageSpeed.mobile.scores.performance,
      mobileLcp: pageSpeed.mobile.coreWebVitals.lcpDisplay,
      desktopAvailable: pageSpeed.desktop.available,
      desktopPerformance: pageSpeed.desktop.scores.performance,
    },
  });
}

export async function generateAiAuditAnalysis(
  crawl: CrawlReport,
  pageSpeed: PageSpeedReport,
  input: AuditInput,
  onModuleComplete?: (moduleName: string) => void,
): Promise<AiAnalysisPayload> {
  const digest = buildCrawlDigest(crawl, pageSpeed, input);

  type SeoPart = Pick<
    AiAnalysisPayload,
    | 'executiveSummary'
    | 'sitePositioning'
    | 'seoIssues'
    | 'offPageNote'
    | 'externalLinkOpportunities'
    | 'keywordOpportunities'
    | 'competitorKeywordGaps'
    | 'locationKeywords'
    | 'scoreAdjustments'
  >;
  type ContentPart = Pick<AiAnalysisPayload, 'contentEvaluation' | 'blogOpportunities'>;
  type GeoAeoLocalPart = Pick<
    AiAnalysisPayload,
    'geoAnalysis' | 'aeoAnalysis' | 'localSeoAnalysis' | 'recommendations'
  >;

  const seoPromise = runStructuredInteraction<SeoPart>({
    context: 'SEO & Keyword Analysis',
    systemInstruction:
      'You are an AD RUSH senior SEO strategist. Analyze ONLY the supplied real crawl digest. Never fabricate backlinks, traffic, rankings, or verified search volume. Set keyword competition to "Estimated – API Not Connected". In offPageNote state backlinks require a third-party provider. Keep text concise and actionable. Return 4-6 seoIssues, 10-12 diverse keywordOpportunities (primary, secondary, long_tail, question, local), 3-4 competitorKeywordGaps, 3-4 locationKeywords, and integer scoreAdjustments (25-92).',
    input: `Crawl digest:\n${digest}`,
    schema: SEO_KEYWORDS_SCHEMA,
  }).then((res) => {
    onModuleComplete?.('SEO & Keyword Strategy');
    return res;
  });

  const contentPromise = runStructuredInteraction<ContentPart>({
    context: 'Content Audit & Blog Strategy',
    systemInstruction:
      'You are an AD RUSH senior content strategist. Analyze ONLY the supplied real crawl digest. Keep notes crisp, executive-ready, and specific to the website content. Provide 3-4 missingSections, 3-4 contentEvaluation.recommendations, and 3-4 detailed blogOpportunities with 3-4 outline bullets each.',
    input: `Crawl digest:\n${digest}`,
    schema: CONTENT_BLOGS_SCHEMA,
  }).then((res) => {
    onModuleComplete?.('Content Audit & Blog Briefs');
    return res;
  });

  const geoPromise = runStructuredInteraction<GeoAeoLocalPart>({
    context: 'GEO, AEO, Local SEO & Action Plan',
    systemInstruction:
      'You are an AD RUSH GEO, AEO, and Local SEO specialist. Analyze ONLY the supplied real crawl digest. Never claim actual live AI citations or verified Google Business Profile status. Cover all 5 platforms exactly ("Google AI Overviews", "ChatGPT Search", "Perplexity", "Gemini", "Microsoft Copilot") with 2 concise recommendations each. Provide 4 AEO FAQs, 4 localSeoAnalysis.checklist items, and 8 prioritized actionable recommendations distributed across critical, high, medium, and long_term with 3 short steps each.',
    input: `Crawl digest:\n${digest}`,
    schema: GEO_AEO_LOCAL_ACTIONS_SCHEMA,
  }).then((res) => {
    onModuleComplete?.('GEO, AEO, Local SEO & Roadmap');
    return res;
  });

  const [seoPart, contentPart, geoPart] = await Promise.all([
    seoPromise,
    contentPromise,
    geoPromise,
  ]);

  return {
    ...seoPart,
    ...contentPart,
    ...geoPart,
  };
}

export async function generateContentRewrite(params: {
  url: string;
  title: string;
  metaDescription: string;
  h1: string;
  targetKeyword: string;
  industry: string;
  audience: string;
  bodySample: string;
}): Promise<RewriteResult> {
  const schema = {
    type: 'object',
    properties: {
      improvedMetaTitles: { type: 'array', items: { type: 'string' } },
      improvedMetaDescriptions: { type: 'array', items: { type: 'string' } },
      improvedH1s: { type: 'array', items: { type: 'string' } },
      suggestedStructure: { type: 'array', items: { type: 'string' } },
      missingSections: { type: 'array', items: { type: 'string' } },
      suggestedFaqs: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            question: { type: 'string' },
            answer: { type: 'string' },
          },
          required: ['question', 'answer'],
        },
      },
      internalLinkIdeas: { type: 'array', items: { type: 'string' } },
    },
    required: [
      'improvedMetaTitles',
      'improvedMetaDescriptions',
      'improvedH1s',
      'suggestedStructure',
      'missingSections',
      'suggestedFaqs',
      'internalLinkIdeas',
    ],
  };

  return runStructuredInteraction<RewriteResult>({
    context: 'Content Rewrite Assistant',
    systemInstruction:
      'You are an expert SEO copywriter and conversion strategist. Provide concise, high-converting rewrites strictly aligned to search intent. Keep meta titles 50-60 characters and meta descriptions 135-160 characters.',
    input: `Generate improved SEO copy & structure for:\nURL: ${params.url}\nTarget Keyword: ${params.targetKeyword}\nIndustry: ${params.industry}\nAudience: ${params.audience}\nCurrent Title: ${params.title}\nCurrent Meta: ${params.metaDescription}\nCurrent H1: ${params.h1}\nContent Sample: ${params.bodySample.slice(0, 1400)}`,
    schema,
    timeoutMs: 30_000,
  });
}

export async function generateCompetitorComparison(
  siteTitle: string,
  siteUrl: string,
  siteWordCount: number,
  siteSchema: string[],
  competitors: CompetitorSnapshot[],
): Promise<CompetitorComparison> {
  const schema = {
    type: 'object',
    properties: {
      positioningSummary: { type: 'string' },
      contentGaps: { type: 'array', items: { type: 'string' } },
      keywordThemesToCapture: { type: 'array', items: { type: 'string' } },
      conversionAdvantages: { type: 'array', items: { type: 'string' } },
      technicalComparisonSummary: { type: 'string' },
    },
    required: [
      'positioningSummary',
      'contentGaps',
      'keywordThemesToCapture',
      'conversionAdvantages',
      'technicalComparisonSummary',
    ],
  };

  const payload = {
    primarySite: {
      url: siteUrl,
      title: siteTitle,
      wordCount: siteWordCount,
      schemaTypes: siteSchema,
    },
    competitors: competitors.map((c) => ({
      url: c.url,
      accessible: c.accessible,
      title: c.title,
      h1: c.h1,
      wordCount: c.wordCount,
      schemaTypes: c.schemaTypes,
      hasRobots: c.hasRobots,
      hasSitemap: c.hasSitemap,
      isHttps: c.isHttps,
      ctaCount: c.ctaCount,
      responseTimeMs: c.responseTimeMs,
      keyThemes: c.keyThemes,
      errorMessage: c.errorMessage,
    })),
  };

  const parsed = await runStructuredInteraction<Omit<CompetitorComparison, 'competitors'>>({
    context: 'Competitor Comparison',
    systemInstruction:
      'You are a competitive digital marketing strategist. Compare ONLY the real crawled HTML signals provided. Never invent competitor traffic, backlinks, or keyword rankings.',
    input: `Compare the primary site against these crawled competitor snapshots:\n${JSON.stringify(payload)}`,
    schema,
    timeoutMs: 30_000,
  });

  return {
    competitors,
    ...parsed,
  };
}
