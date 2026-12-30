export type CheckStatus = 'passed' | 'needs_improvement' | 'critical';
export type PriorityLevel = 'critical' | 'high' | 'medium' | 'long_term';
export type RecommendationStatus = 'pending' | 'in_progress' | 'completed';

export interface AuditInput {
  url: string;
  businessName?: string;
  targetCountry: string;
  targetLocation?: string;
  industry: string;
  targetAudience: string;
  businessObjective: string;
  competitors?: string[];
}

export interface CrawledPage {
  url: string;
  finalUrl: string;
  statusCode: number;
  responseTimeMs: number;
  redirectChain: string[];
  isHttps: boolean;
  title: string;
  titleLength: number;
  metaDescription: string;
  metaDescriptionLength: number;
  canonicalUrl: string;
  metaRobots: string;
  viewport: string;
  lang: string;
  h1: string[];
  h2: string[];
  h3: string[];
  wordCount: number;
  readingLevel: string;
  avgSentenceLength: number;
  imagesTotal: number;
  imagesMissingAlt: number;
  imagesLazyLoaded: number;
  internalLinksCount: number;
  externalLinksCount: number;
  schemaTypes: string[];
  hasBreadcrumbSchema: boolean;
  hasLocalBusinessSchema: boolean;
  hasFaqSchema: boolean;
  hasOrganizationSchema: boolean;
  hasAuthorInfo: boolean;
  openGraphPresent: boolean;
  questionHeadingsCount: number;
  hasFaqSection: boolean;
  ctaCount: number;
  ctaSamples: string[];
  contactEmails: string[];
  contactPhones: string[];
  hasAddressIndicator: boolean;
  bodyTextSample: string;
  internalUrlsSample: string[];
  externalUrlsSample: string[];
}

export interface BrokenLinkSample {
  url: string;
  statusCode: number | null;
  error?: string;
  sourceUrl: string;
}

export interface RobotsInfo {
  found: boolean;
  url: string;
  statusCode: number | null;
  blocksAll: boolean;
  sitemapDeclared: string[];
  contentPreview: string;
}

export interface SitemapInfo {
  found: boolean;
  url: string;
  statusCode: number | null;
  urlCount: number;
}

export interface CrawlReport {
  targetUrl: string;
  finalUrl: string;
  hostname: string;
  protocol: string;
  crawledAt: string;
  pagesCrawled: number;
  pages: CrawledPage[];
  robots: RobotsInfo;
  sitemap: SitemapInfo;
  brokenLinks: BrokenLinkSample[];
  linksChecked: number;
  duplicateTitles: string[];
  duplicateMetaDescriptions: string[];
  duplicateH1s: string[];
  sslValid: boolean;
  jsHeavyIndicator: boolean;
  httpHeaders: {
    xFrameOptions: string | null;
    contentSecurityPolicy: string | null;
    strictTransportSecurity: string | null;
    contentEncoding: string | null;
  };
  warnings: string[];
}

export interface PageSpeedMetrics {
  strategy: 'mobile' | 'desktop';
  available: boolean;
  errorMessage?: string;
  scores: {
    performance: number | null;
    accessibility: number | null;
    bestPractices: number | null;
    seo: number | null;
  };
  coreWebVitals: {
    lcpMs: number | null;
    lcpDisplay: string;
    inpMs: number | null;
    inpDisplay: string;
    cls: number | null;
    clsDisplay: string;
    fcpMs: number | null;
    fcpDisplay: string;
    siMs: number | null;
    siDisplay: string;
    ttfbMs: number | null;
    ttfbDisplay: string;
  };
  bottlenecks: {
    title: string;
    description: string;
    displayValue: string;
    score: number | null;
  }[];
}

export interface PageSpeedReport {
  mobile: PageSpeedMetrics;
  desktop: PageSpeedMetrics;
  fetchedAt: string;
}

export interface TechnicalCheckItem {
  id: string;
  title: string;
  category: string;
  status: CheckStatus;
  description: string;
  affectedUrl: string;
  whyItMatters: string;
  suggestedFix: string;
  priority: PriorityLevel;
  measuredValue?: string;
}

export interface KeywordOpportunity {
  keyword: string;
  cluster: string;
  type: 'primary' | 'secondary' | 'long_tail' | 'question' | 'local';
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  relevance: 'High' | 'Medium' | 'Low';
  competition: 'Estimated – API Not Connected' | 'Low' | 'Medium' | 'High';
  opportunity: 'High' | 'Medium' | 'Low';
  suggestedLandingPage: string;
}

export interface ContentRecommendation {
  title: string;
  currentState: string;
  recommendedFix: string;
  category: 'Meta Title' | 'Meta Description' | 'Heading Structure' | 'Content Depth' | 'CTA & Conversion' | 'Internal Linking' | 'Missing Section';
  priority: PriorityLevel;
}

export interface BlogOpportunity {
  title: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  intent: string;
  targetAudience: string;
  outline: string[];
  ctaRecommendation: string;
}

export interface GeoPlatformRecommendation {
  platform: 'Google AI Overviews' | 'ChatGPT Search' | 'Perplexity' | 'Gemini' | 'Microsoft Copilot';
  focusArea: string;
  readinessNote: string;
  recommendations: string[];
}

export interface AeoFaqItem {
  question: string;
  suggestedAnswer: string;
  targetSnippetType: 'Paragraph' | 'List' | 'Table' | 'FAQ Schema';
}

export interface LocalSeoCheck {
  title: string;
  status: CheckStatus;
  detail: string;
  recommendation: string;
}

export interface RecommendationItem {
  id: string;
  title: string;
  module: 'SEO' | 'Technical SEO' | 'Content' | 'GEO' | 'AEO' | 'Local SEO' | 'Performance' | 'Competitors';
  priority: PriorityLevel;
  difficulty: 'Easy' | 'Moderate' | 'Complex';
  expectedImpact: string;
  problem: string;
  whyItMatters: string;
  solution: string;
  steps: string[];
  status: RecommendationStatus;
}

export interface CompetitorSnapshot {
  url: string;
  hostname: string;
  accessible: boolean;
  errorMessage?: string;
  title: string;
  metaDescription: string;
  h1: string;
  h2Count: number;
  wordCount: number;
  imagesCount: number;
  imagesMissingAlt: number;
  schemaTypes: string[];
  hasRobots: boolean;
  hasSitemap: boolean;
  isHttps: boolean;
  ctaCount: number;
  responseTimeMs: number;
  keyThemes: string[];
}

export interface CompetitorComparison {
  competitors: CompetitorSnapshot[];
  positioningSummary: string;
  contentGaps: string[];
  keywordThemesToCapture: string[];
  conversionAdvantages: string[];
  technicalComparisonSummary: string;
}

export interface ScoreBreakdown {
  overall: number;
  seo: number;
  technical: number;
  content: number;
  geo: number;
  aeo: number;
  local: number;
  performance: number | null;
}

export interface AuditScoresMeta {
  [key: string]: {
    label: string;
    score: number | null;
    explanation: string;
    topAction: string;
    dataSource: string;
  };
}

export interface AiAnalysisPayload {
  executiveSummary: string;
  sitePositioning: string;
  seoIssues: {
    title: string;
    severity: CheckStatus;
    explanation: string;
    solution: string;
    priority: PriorityLevel;
  }[];
  offPageNote: string;
  externalLinkOpportunities: string[];
  keywordOpportunities: KeywordOpportunity[];
  competitorKeywordGaps: string[];
  locationKeywords: string[];
  contentEvaluation: {
    qualityNotes: string;
    readabilityNotes: string;
    intentAlignment: string;
    originalityNotes: string;
    conversionNotes: string;
    missingSections: string[];
    recommendations: ContentRecommendation[];
  };
  blogOpportunities: BlogOpportunity[];
  geoAnalysis: {
    summary: string;
    entityConsistency: string;
    authoritySignals: string;
    directAnswerReadiness: string;
    citationRecommendations: string[];
    platformGuidance: GeoPlatformRecommendation[];
  };
  aeoAnalysis: {
    summary: string;
    voiceSearchReadiness: string;
    conversationalQueries: string[];
    featuredSnippetOpportunities: string[];
    faqs: AeoFaqItem[];
    formattingRecommendations: string[];
  };
  localSeoAnalysis: {
    summary: string;
    gbpNote: string;
    reviewStrategy: string[];
    checklist: LocalSeoCheck[];
  };
  recommendations: Omit<RecommendationItem, 'status'>[];
  scoreAdjustments: {
    contentScore: number;
    geoScore: number;
    aeoScore: number;
    localScore: number;
  };
}

export interface CompleteAuditReport {
  id: string;
  createdAt: string;
  isDemo: boolean;
  input: AuditInput;
  ownerId: string;
  crawl: CrawlReport;
  pageSpeed: PageSpeedReport;
  scores: ScoreBreakdown;
  scoresMeta: AuditScoresMeta;
  technicalChecklist: TechnicalCheckItem[];
  ai: AiAnalysisPayload;
  recommendations: RecommendationItem[];
  competitors?: CompetitorComparison;
  unavailableMetrics: string[];
}

export interface RewriteResult {
  improvedMetaTitles: string[];
  improvedMetaDescriptions: string[];
  improvedH1s: string[];
  suggestedStructure: string[];
  missingSections: string[];
  suggestedFaqs: { question: string; answer: string }[];
  internalLinkIdeas: string[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  company: string;
  role: 'user' | 'admin';
  plan: 'Free' | 'Growth' | 'Agency';
  createdAt: string;
}

export interface AdminDashboardData {
  totalUsers: number;
  totalAudits: number;
  activeUsers: number;
  apiCallsToday: number;
  geminiCalls: number;
  pageSpeedCalls: number;
  systemErrors: { timestamp: string; route: string; message: string }[];
  users: AuthUser[];
  settings: {
    maxPagesPerCrawl: number;
    rateLimitPerMinute: number;
    allowGuestAudits: boolean;
    pageSpeedConfigured: boolean;
    geminiConfigured: boolean;
  };
}

export interface AuditProgressEvent {
  stage: string;
  message: string;
  completedModules: string[];
  progress: number;
  error?: string;
  report?: CompleteAuditReport;
}
