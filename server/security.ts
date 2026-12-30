import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';

const PRIVATE_IPV4_CIDRS: Array<[number, number]> = [
  // 0.0.0.0/8
  [ipToInt('0.0.0.0'), ipToInt('0.255.255.255')],
  // 10.0.0.0/8
  [ipToInt('10.0.0.0'), ipToInt('10.255.255.255')],
  // 100.64.0.0/10 (Carrier-grade NAT)
  [ipToInt('100.64.0.0'), ipToInt('100.127.255.255')],
  // 127.0.0.0/8 (Loopback)
  [ipToInt('127.0.0.0'), ipToInt('127.255.255.255')],
  // 169.254.0.0/16 (Link-local & cloud metadata)
  [ipToInt('169.254.0.0'), ipToInt('169.254.255.255')],
  // 172.16.0.0/12
  [ipToInt('172.16.0.0'), ipToInt('172.31.255.255')],
  // 192.0.0.0/24
  [ipToInt('192.0.0.0'), ipToInt('192.0.0.255')],
  // 192.168.0.0/16
  [ipToInt('192.168.0.0'), ipToInt('192.168.255.255')],
  // 198.18.0.0/15
  [ipToInt('198.18.0.0'), ipToInt('198.19.255.255')],
  // 224.0.0.0/4 (Multicast) & 240.0.0.0/4 (Reserved)
  [ipToInt('224.0.0.0'), ipToInt('255.255.255.255')],
];

function ipToInt(ip: string): number {
  return ip
    .split('.')
    .reduce((acc, octet) => ((acc << 8) + (parseInt(octet, 10) & 255)) >>> 0, 0);
}

export function isBlockedIp(address: string): boolean {
  const family = net.isIP(address);
  if (family === 4) {
    const val = ipToInt(address);
    return PRIVATE_IPV4_CIDRS.some(([start, end]) => val >= start && val <= end);
  }
  if (family === 6) {
    const lower = address.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // Link-local
    }
    if (lower.startsWith('ff')) return true; // Multicast
    const mappedMatch = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mappedMatch) {
      return isBlockedIp(mappedMatch[1]);
    }
    return false;
  }
  return true;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata.goog',
  '169.254.169.254',
]);

export function normalizeTargetUrl(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Please enter a website URL.');
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Invalid website URL format. Please enter a valid domain like https://example.com.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only public HTTP and HTTPS websites can be audited.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not permitted.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes('.') || BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Only public internet domain names can be audited.');
  }
  if (net.isIP(hostname) && isBlockedIp(hostname)) {
    throw new Error('Private or internal network addresses cannot be audited.');
  }
  return parsed;
}

export async function assertPublicUrl(rawUrl: string): Promise<URL> {
  const parsed = normalizeTargetUrl(rawUrl);
  const hostname = parsed.hostname;
  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new Error('Access to private or loopback IP addresses is blocked.');
    }
    return parsed;
  }
  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error(`Unable to resolve domain "${hostname}". Please verify the website exists and is publicly reachable.`);
  }
  if (!records || records.length === 0) {
    throw new Error(`No DNS records found for "${hostname}".`);
  }
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error(`Domain "${hostname}" resolves to a restricted network address and cannot be audited.`);
    }
  }
  return parsed;
}

export interface SafeFetchResult {
  finalUrl: string;
  statusCode: number;
  headers: Headers;
  bodyText: string;
  redirectChain: string[];
  responseTimeMs: number;
}

export async function safeFetch(
  initialUrl: string,
  options?: {
    method?: 'GET' | 'HEAD';
    timeoutMs?: number;
    maxBytes?: number;
    maxRedirects?: number;
  },
): Promise<SafeFetchResult> {
  const method = options?.method ?? 'GET';
  const timeoutMs = options?.timeoutMs ?? 12000;
  const maxBytes = options?.maxBytes ?? 1_500_000;
  const maxRedirects = options?.maxRedirects ?? 5;

  let currentUrl = initialUrl;
  const redirectChain: string[] = [];
  const startTime = Date.now();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validatedUrl = await assertPublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res: Response;
    try {
      res = await fetch(validatedUrl.toString(), {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'AdRushAuditBot/1.0 (+https://adrush.app; website-audit)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      const message = err instanceof Error && err.name === 'AbortError'
        ? `Request timed out after ${Math.round(timeoutMs / 1000)}s`
        : err instanceof Error
          ? err.message
          : 'Network request failed';
      throw new Error(`Could not fetch ${validatedUrl.hostname}: ${message}`);
    }

    if (res.status >= 300 && res.status < 400) {
      clearTimeout(timer);
      const location = res.headers.get('location');
      if (!location) {
        return {
          finalUrl: validatedUrl.toString(),
          statusCode: res.status,
          headers: res.headers,
          bodyText: '',
          redirectChain,
          responseTimeMs: Date.now() - startTime,
        };
      }
      redirectChain.push(`${res.status} -> ${validatedUrl.toString()}`);
      const nextUrl = new URL(location, validatedUrl).toString();
      currentUrl = nextUrl;
      continue;
    }

    if (method === 'HEAD') {
      clearTimeout(timer);
      return {
        finalUrl: validatedUrl.toString(),
        statusCode: res.status,
        headers: res.headers,
        bodyText: '',
        redirectChain,
        responseTimeMs: Date.now() - startTime,
      };
    }

    try {
      const reader = res.body?.getReader();
      if (!reader) {
        clearTimeout(timer);
        return {
          finalUrl: validatedUrl.toString(),
          statusCode: res.status,
          headers: res.headers,
          bodyText: '',
          redirectChain,
          responseTimeMs: Date.now() - startTime,
        };
      }
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            const allowed = value.byteLength - (total - maxBytes);
            if (allowed > 0) chunks.push(value.subarray(0, allowed));
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }
      const merged = Buffer.concat(chunks);
      const bodyText = merged.toString('utf-8');
      return {
        finalUrl: validatedUrl.toString(),
        statusCode: res.status,
        headers: res.headers,
        bodyText,
        redirectChain,
        responseTimeMs: Date.now() - startTime,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects encountered while accessing this website.');
}

// Simple in-memory rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

// Password hashing & timing-safe verification using scrypt
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function createSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function sanitizeText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}
