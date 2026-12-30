import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { crawlCompetitor, crawlWebsite } from './server/crawler.ts';
import { runPageSpeedInsights } from './server/pagespeed.ts';
import { buildTechnicalChecklist, computeScores } from './server/scoring.ts';
import {
  generateAiAuditAnalysis,
  generateCompetitorComparison,
  generateContentRewrite,
} from './server/gemini.ts';
import {
  assertPublicUrl,
  checkRateLimit,
  createSessionToken,
  hashPassword,
  sanitizeText,
  verifyPassword,
} from './server/security.ts';
import type {
  AdminDashboardData,
  AuditProgressEvent,
  AuthUser,
  CompleteAuditReport,
} from './src/types/audit.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// In-memory runtime stores (Firebase was declined by user)
interface StoredUser extends AuthUser {
  passwordHash: string;
}

const usersById = new Map<string, StoredUser>();
const userIdByEmail = new Map<string, string>();
const sessions = new Map<string, string>(); // token -> userId
const systemErrors: { timestamp: string; route: string; message: string }[] = [];
let adminClaimed = false;
let totalAuditsCount = 0;
let apiCallsToday = 0;
let geminiCalls = 0;
let pageSpeedCalls = 0;
const appSettings = {
  maxPagesPerCrawl: 5,
  rateLimitPerMinute: 12,
  allowGuestAudits: true,
};

function recordError(route: string, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  systemErrors.unshift({
    timestamp: new Date().toISOString(),
    route,
    message: message.slice(0, 260),
  });
  if (systemErrors.length > 40) systemErrors.pop();
}

function toPublicUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    company: u.company,
    role: u.role,
    plan: u.plan,
    createdAt: u.createdAt,
  };
}

function getAuthenticatedUser(req: Request): StoredUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const userId = sessions.get(token);
  if (!userId) return null;
  return usersById.get(userId) || null;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to access this resource.' });
    return;
  }
  (req as Request & { user?: StoredUser }).user = user;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges are required.' });
    return;
  }
  (req as Request & { user?: StoredUser }).user = user;
  next();
}

// ---------- Health ----------
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    pageSpeedConfigured: Boolean(process.env.PAGESPEED_API_KEY),
  });
});

// ---------- Authentication ----------
const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  password: z.string().min(8).max(128),
  company: z.string().max(100).optional(),
});

app.post('/api/auth/register', (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid name, email, and password (8+ characters).' });
      return;
    }
    const email = parsed.data.email.toLowerCase().trim();
    if (userIdByEmail.has(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const id = crypto.randomUUID();
    const user: StoredUser = {
      id,
      name: sanitizeText(parsed.data.name, 80),
      email,
      company: sanitizeText(parsed.data.company || '', 100),
      role: 'user',
      plan: 'Free',
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(parsed.data.password),
    };
    usersById.set(id, user);
    userIdByEmail.set(email, id);
    const token = createSessionToken();
    sessions.set(token, id);
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    recordError('/api/auth/register', err);
    res.status(500).json({ error: 'Unable to create account.' });
  }
});

const loginSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(1).max(128),
});

app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a minute and try again.' });
    return;
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const userId = userIdByEmail.get(email);
  const user = userId ? usersById.get(userId) : null;
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = createSessionToken();
  sessions.set(token, user.id);
  res.json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    sessions.delete(authHeader.slice(7).trim());
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  res.json({ user: toPublicUser(user) });
});

app.patch('/api/auth/profile', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const schema = z.object({
    name: z.string().min(2).max(80).optional(),
    company: z.string().max(100).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details.' });
    return;
  }
  if (parsed.data.name) user.name = sanitizeText(parsed.data.name, 80);
  if (parsed.data.company !== undefined) user.company = sanitizeText(parsed.data.company, 100);
  res.json({ user: toPublicUser(user) });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  // Honest messaging when SMTP is not configured
  res.json({
    ok: true,
    message:
      'Password reset emails require an SMTP or Firebase Auth provider. If you forgot a local workspace password, register a new account or contact your workspace admin.',
  });
});

// Admin claim & passcode verification (for preview usability when ADMIN_PASSCODE is unset)
app.get('/api/admin/status', (_req, res) => {
  res.json({
    envPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE?.trim()),
    adminClaimed,
  });
});

app.post('/api/admin/claim', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();

  if (envPasscode) {
    const providedBuf = Buffer.from(passcode);
    const expectedBuf = Buffer.from(envPasscode);
    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      res.status(403).json({ error: 'Invalid admin passcode.' });
      return;
    }
    user.role = 'admin';
    user.plan = 'Agency';
    adminClaimed = true;
    res.json({ user: toPublicUser(user) });
    return;
  }

  if (adminClaimed && user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access has already been claimed. Set ADMIN_PASSCODE in Secrets to grant additional admins.' });
    return;
  }

  user.role = 'admin';
  user.plan = 'Agency';
  adminClaimed = true;
  res.json({ user: toPublicUser(user) });
});

// ---------- Admin Dashboard API (RBAC protected) ----------
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const data: AdminDashboardData = {
    totalUsers: usersById.size,
    totalAudits: totalAuditsCount,
    activeUsers: new Set(sessions.values()).size,
    apiCallsToday,
    geminiCalls,
    pageSpeedCalls,
    systemErrors,
    users: Array.from(usersById.values()).map(toPublicUser),
    settings: {
      ...appSettings,
      pageSpeedConfigured: Boolean(process.env.PAGESPEED_API_KEY),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    },
  };
  res.json(data);
});

app.patch('/api/admin/users/:userId', requireAdmin, (req, res) => {
  const target = usersById.get(req.params.userId);
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const schema = z.object({
    plan: z.enum(['Free', 'Growth', 'Agency']).optional(),
    role: z.enum(['user', 'admin']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload.' });
    return;
  }
  if (parsed.data.plan) target.plan = parsed.data.plan;
  if (parsed.data.role) target.role = parsed.data.role;
  res.json({ user: toPublicUser(target) });
});

app.patch('/api/admin/settings', requireAdmin, (req, res) => {
  const schema = z.object({
    maxPagesPerCrawl: z.number().int().min(1).max(10).optional(),
    rateLimitPerMinute: z.number().int().min(2).max(60).optional(),
    allowGuestAudits: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings payload.' });
    return;
  }
  Object.assign(appSettings, parsed.data);
  res.json({
    ...appSettings,
    pageSpeedConfigured: Boolean(process.env.PAGESPEED_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// ---------- Core Website Audit (SSE Streaming Progress) ----------
const auditInputSchema = z.object({
  url: z.string().min(3).max(300),
  businessName: z.string().max(120).optional(),
  targetCountry: z.string().min(2).max(80).default('Global'),
  targetLocation: z.string().max(120).optional(),
  industry: z.string().min(2).max(120).default('Digital Business'),
  targetAudience: z.string().min(2).max(200).default('Potential customers and decision makers'),
  businessObjective: z.string().min(2).max(200).default('Increase organic traffic and qualified leads'),
  competitors: z.array(z.string().max(250)).max(3).optional(),
});

app.post('/api/audit/stream', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`audit:${ip}`, appSettings.rateLimitPerMinute, 60_000)) {
    res.status(429).json({ error: 'Audit rate limit reached. Please wait a minute before running another audit.' });
    return;
  }

  const caller = getAuthenticatedUser(req);
  if (!appSettings.allowGuestAudits && !caller) {
    res.status(401).json({ error: 'Sign in is required to run audits.' });
    return;
  }

  const parsed = auditInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete the required audit fields with a valid website URL.' });
    return;
  }

  const input = {
    ...parsed.data,
    url: sanitizeText(parsed.data.url, 300),
    businessName: parsed.data.businessName ? sanitizeText(parsed.data.businessName, 120) : undefined,
    targetCountry: sanitizeText(parsed.data.targetCountry, 80),
    targetLocation: parsed.data.targetLocation ? sanitizeText(parsed.data.targetLocation, 120) : undefined,
    industry: sanitizeText(parsed.data.industry, 120),
    targetAudience: sanitizeText(parsed.data.targetAudience, 200),
    businessObjective: sanitizeText(parsed.data.businessObjective, 200),
    competitors: (parsed.data.competitors || [])
      .map((u) => sanitizeText(u, 250))
      .filter((u) => u.length > 3)
      .slice(0, 3),
  };

  // Validate URL & SSRF check before opening stream
  let validatedUrl: URL;
  try {
    validatedUrl = await assertPublicUrl(input.url);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid website URL.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const keepaliveTimer = setInterval(() => {
    if (!clientClosed && !res.writableEnded) {
      res.write(': keepalive\n\n');
    }
  }, 4000);

  const send = (event: AuditProgressEvent) => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  };

  const completed: string[] = [];
  apiCallsToday += 1;

  try {
    send({
      stage: 'Crawling Website',
      message: `Fetching ${validatedUrl.hostname}, robots.txt, XML sitemap, and key internal pages...`,
      completedModules: [...completed],
      progress: 14,
    });

    const crawl = await crawlWebsite(validatedUrl.toString(), appSettings.maxPagesPerCrawl);
    completed.push('Website Crawl & HTML Parsing');

    send({
      stage: 'Performance & Technical Checks',
      message: 'Running Google PageSpeed Insights (mobile & desktop) and evaluating technical SEO signals...',
      completedModules: [...completed],
      progress: 34,
    });

    pageSpeedCalls += 2;
    const [pageSpeed, competitorSnapshots] = await Promise.all([
      runPageSpeedInsights(crawl.finalUrl),
      input.competitors && input.competitors.length > 0
        ? Promise.all(input.competitors.map((compUrl) => crawlCompetitor(compUrl)))
        : Promise.resolve([]),
    ]);
    completed.push('PageSpeed Insights');

    const technicalChecklist = buildTechnicalChecklist(crawl, pageSpeed);
    completed.push('Technical SEO Checklist');

    send({
      stage: 'AI Intelligence Analysis',
      message: 'Running parallel AI diagnostics for SEO, Keywords, Content, GEO, AEO, and Local SEO...',
      completedModules: [...completed],
      progress: 54,
    });

    geminiCalls += 3;
    let aiDoneCount = 0;
    const ai = await generateAiAuditAnalysis(crawl, pageSpeed, input, (moduleName) => {
      aiDoneCount += 1;
      completed.push(moduleName);
      send({
        stage: 'AI Intelligence Analysis',
        message: `Completed ${moduleName} (${aiDoneCount}/3)...`,
        completedModules: [...completed],
        progress: 54 + aiDoneCount * 10,
      });
    });

    let competitorsData = undefined;
    if (competitorSnapshots.length > 0) {
      send({
        stage: 'Competitor Comparison',
        message: `Comparing positioning, content depth, and technical signals across ${competitorSnapshots.length} competitor site(s)...`,
        completedModules: [...completed],
        progress: 89,
      });
      geminiCalls += 1;
      try {
        competitorsData = await generateCompetitorComparison(
          crawl.pages[0].title,
          crawl.finalUrl,
          crawl.pages[0].wordCount,
          crawl.pages[0].schemaTypes,
          competitorSnapshots,
        );
        completed.push('Competitor Comparison');
      } catch (compErr) {
        recordError('/api/audit/competitors', compErr);
        competitorsData = {
          competitors: competitorSnapshots,
          positioningSummary: 'Automated AI competitor synthesis encountered an issue; raw crawled snapshots are shown below.',
          contentGaps: [],
          keywordThemesToCapture: [],
          conversionAdvantages: [],
          technicalComparisonSummary: 'See side-by-side crawled technical indicators.',
        };
      }
    }

    const { scores, scoresMeta } = computeScores(crawl, pageSpeed, technicalChecklist, ai);

    const unavailableMetrics: string[] = [
      'Backlink profile, referring domains, and domain authority (requires third-party SEO data provider)',
      'Verified keyword search volume and ranking difficulty (requires keyword metrics API)',
      'Google Business Profile verification and live review rating (requires GBP API connection)',
      'Live AI platform citation counts across ChatGPT, Perplexity, Gemini, Copilot, and AI Overviews',
    ];
    if (!pageSpeed.mobile.available || !pageSpeed.desktop.available) {
      unavailableMetrics.push(
        `Google PageSpeed Insights (${!pageSpeed.mobile.available && !pageSpeed.desktop.available ? 'mobile & desktop' : !pageSpeed.mobile.available ? 'mobile' : 'desktop'}): ${pageSpeed.mobile.errorMessage || pageSpeed.desktop.errorMessage}`,
      );
    }

    const report: CompleteAuditReport = {
      id: `aud_${crypto.randomUUID().slice(0, 12)}`,
      createdAt: new Date().toISOString(),
      isDemo: false,
      input: { ...input, url: crawl.finalUrl },
      ownerId: caller?.id || 'guest',
      crawl,
      pageSpeed,
      scores,
      scoresMeta,
      technicalChecklist,
      ai,
      recommendations: ai.recommendations.map((rec, i) => ({
        ...rec,
        id: rec.id || `rec_${i + 1}`,
        status: 'pending',
      })),
      competitors: competitorsData,
      unavailableMetrics,
    };

    totalAuditsCount += 1;
    completed.push('Report Compilation');

    send({
      stage: 'Complete',
      message: 'Your complete digital marketing audit is ready.',
      completedModules: completed,
      progress: 100,
      report,
    });
    if (!res.writableEnded) res.end();
  } catch (err) {
    recordError('/api/audit/stream', err);
    send({
      stage: 'Error',
      message: err instanceof Error ? err.message : 'An unexpected error occurred while auditing this website.',
      completedModules: completed,
      progress: 100,
      error: err instanceof Error ? err.message : 'Audit failed.',
    });
    if (!res.writableEnded) res.end();
  } finally {
    clearInterval(keepaliveTimer);
  }
});

// ---------- On-demand AI Content Rewrite Assistant ----------
app.post('/api/assistant/rewrite', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`rewrite:${ip}`, 20, 60_000)) {
    res.status(429).json({ error: 'Rate limit reached. Please try again shortly.' });
    return;
  }
  const schema = z.object({
    url: z.string().max(300),
    title: z.string().max(300),
    metaDescription: z.string().max(500),
    h1: z.string().max(300),
    targetKeyword: z.string().min(2).max(120),
    industry: z.string().max(120),
    audience: z.string().max(200),
    bodySample: z.string().max(3000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid target keyword (at least 2 characters).' });
    return;
  }
  try {
    geminiCalls += 1;
    apiCallsToday += 1;
    const result = await generateContentRewrite({
      url: sanitizeText(parsed.data.url, 300),
      title: sanitizeText(parsed.data.title, 300),
      metaDescription: sanitizeText(parsed.data.metaDescription, 500),
      h1: sanitizeText(parsed.data.h1, 300),
      targetKeyword: sanitizeText(parsed.data.targetKeyword, 120),
      industry: sanitizeText(parsed.data.industry, 120),
      audience: sanitizeText(parsed.data.audience, 200),
      bodySample: sanitizeText(parsed.data.bodySample, 3000),
    });
    res.json(result);
  } catch (err) {
    recordError('/api/assistant/rewrite', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to generate rewrites.' });
  }
});

// ---------- On-demand Competitor Analysis ----------
app.post('/api/audit/competitors', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`comp:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Rate limit reached. Please wait a moment.' });
    return;
  }
  const schema = z.object({
    primaryUrl: z.string().max(300),
    primaryTitle: z.string().max(300),
    primaryWordCount: z.number().int().min(0).max(500000),
    primarySchema: z.array(z.string().max(60)).max(20),
    competitors: z.array(z.string().min(3).max(250)).min(1).max(3),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide between 1 and 3 valid competitor website URLs.' });
    return;
  }
  try {
    apiCallsToday += 1;
    const snapshots = await Promise.all(parsed.data.competitors.map((u) => crawlCompetitor(u)));
    geminiCalls += 1;
    const comparison = await generateCompetitorComparison(
      parsed.data.primaryTitle,
      parsed.data.primaryUrl,
      parsed.data.primaryWordCount,
      parsed.data.primarySchema,
      snapshots,
    );
    res.json(comparison);
  } catch (err) {
    recordError('/api/audit/competitors', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Competitor analysis failed.' });
  }
});

// ---------- Vite Dev / Static Prod Server ----------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AD RUSH server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AD RUSH server:', err);
  process.exit(1);
});
