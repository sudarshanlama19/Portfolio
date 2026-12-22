import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { storage, type ContactMessageRecord, type DeliveryChannel, type ProfileAssetRecord } from './server/storage.ts';

dotenv.config();

// Global crash guards — keep process alive and log safely without exposing secrets
process.on('uncaughtException', (err: Error) => {
  console.error('[Server Guard] Uncaught Exception:', err.message);
});

process.on('unhandledRejection', (reason: unknown) => {
  console.error('[Server Guard] Unhandled Rejection:', reason instanceof Error ? reason.message : String(reason));
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

// Trust first reverse proxy hop (Cloudflare, Render, Railway, Fly.io, Nginx) for accurate client IPs
app.set('trust proxy', 1);

function toOrigin(raw?: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Ignore invalid URL strings
  }
  return '';
}

function normalizeHttpUrl(raw?: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().replace(/\/+$/, '');
    }
  } catch {
    // Ignore invalid URL strings
  }
  return '';
}

const SITE_URL =
  toOrigin(process.env.SITE_URL) ||
  toOrigin(process.env.APP_URL) ||
  toOrigin(process.env.VITE_SITE_URL);
const GAMEHUB_URL =
  normalizeHttpUrl(process.env.GAMEHUB_URL) ||
  normalizeHttpUrl(process.env.VITE_GAMEHUB_URL);
const GAMEHUB_ORIGIN = toOrigin(GAMEHUB_URL);

// Optional framing configuration for production deployments hosted inside an iframe
const allowProductionEmbedding = process.env.ALLOW_FRAME_EMBEDDING === 'true';
const customFrameAncestors = (process.env.FRAME_ANCESTORS || '')
  .split(/[\s,]+/)
  .map((entry) => entry.trim())
  .filter((entry) => entry === "'self'" || Boolean(toOrigin(entry)) || /^https:\/\/\*\.[a-z0-9.-]+$/i.test(entry));

// Allowed CORS origins (explicit allowlist only — never wildcard '*')
const configuredOrigins = new Set<string>(
  [
    ...(process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((entry) => toOrigin(entry))
      .filter(Boolean),
    SITE_URL,
  ].filter(Boolean)
);

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true; // Same-origin or non-browser requests
  if (configuredOrigins.has(origin)) return true;
  if (!isProduction) {
    try {
      const parsed = new URL(origin);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

// ==========================================
// ENCRYPTION, HASHING & AUTH HELPERS
// ==========================================

const CONTACT_SECRET =
  process.env.CONTACT_SECRET && process.env.CONTACT_SECRET.trim().length >= 16
    ? process.env.CONTACT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

if (isProduction && (!process.env.CONTACT_SECRET || process.env.CONTACT_SECRET.trim().length < 16)) {
  console.warn(
    '[Security Notice] CONTACT_SECRET is unset or shorter than 16 chars. Using an ephemeral runtime key; set CONTACT_SECRET in your host environment so stored messages remain decryptable across restarts.'
  );
}

const SESSION_TTL_HOURS = Math.max(1, Math.min(168, Number(process.env.SESSION_TTL_HOURS) || 12));
const SESSION_TTL_MS = SESSION_TTL_HOURS * 60 * 60 * 1000;

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string, existingSaltHex?: string): { hash: string; salt: string } {
  const salt = existingSaltHex ? Buffer.from(existingSaltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return {
    hash: derived.toString('hex'),
    salt: salt.toString('hex'),
  };
}

function verifyPasswordHash(password: string, expectedHashHex: string, saltHex: string): boolean {
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (salt.length < 8 || expected.length === 0) return false;
    const derived = crypto.scryptSync(password, salt, expected.length);
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function getEnvPasswordHash(): { hash: string; salt: string } | null {
  const raw = (process.env.OWNER_PASSWORD_HASH || '').trim();
  if (!raw) return null;
  const parts = raw.split(':');
  if (parts.length !== 2) return null;
  const [saltHex, hashHex] = parts;
  if (!/^[a-f0-9]{16,}$/i.test(saltHex) || !/^[a-f0-9]{32,}$/i.test(hashHex)) return null;
  return { salt: saltHex, hash: hashHex };
}

function getEnvPlainPassword(): string {
  return (process.env.OWNER_PASSWORD || '').trim();
}

function getEnvAdminToken(): string {
  const token = (process.env.ADMIN_API_TOKEN || '').trim();
  return token.length >= 16 ? token : '';
}

function isEnvPasswordConfigured(): boolean {
  return Boolean(getEnvPasswordHash() || getEnvPlainPassword());
}

async function isFirstRunSetupRequired(): Promise<boolean> {
  if (isEnvPasswordConfigured()) return false;
  const stored = await storage.getOwnerCredential();
  return !stored;
}

async function verifyOwnerSecret(candidate: string): Promise<boolean> {
  if (!candidate || typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;

  // 1. Environment-configured scrypt hash always takes precedence
  const envHash = getEnvPasswordHash();
  if (envHash) {
    return verifyPasswordHash(trimmed, envHash.hash, envHash.salt);
  }

  // 2. Environment-configured OWNER_PASSWORD overrides claimed fallback hash
  const envPass = getEnvPlainPassword();
  if (envPass) {
    return timingSafeEqualStr(trimmed, envPass);
  }

  // 3. Server-stored scrypt hash created via one-time first-run setup
  const stored = await storage.getOwnerCredential();
  if (stored && verifyPasswordHash(trimmed, stored.passwordHash, stored.salt)) {
    return true;
  }

  // 4. Optional ADMIN_API_TOKEN also accepted for convenience in headless/owner sign-in
  const adminToken = getEnvAdminToken();
  if (adminToken && timingSafeEqualStr(trimmed, adminToken)) {
    return true;
  }

  return false;
}

async function issueOwnerSession(): Promise<{ token: string; expiresAt: string }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await storage.createSession(tokenHash, expiresAt);
  return { token: rawToken, expiresAt };
}

function extractBearerToken(req: Request): string {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

async function isValidBearerToken(token: string): Promise<{ valid: boolean; expiresAt?: string; kind?: 'session' | 'admin_token' }> {
  if (!token) return { valid: false };

  const adminToken = getEnvAdminToken();
  if (adminToken && timingSafeEqualStr(token, adminToken)) {
    return { valid: true, kind: 'admin_token' };
  }

  const session = await storage.getSession(sha256Hex(token));
  if (session) {
    return { valid: true, expiresAt: session.expiresAt, kind: 'session' };
  }

  return { valid: false };
}

async function requireOwnerAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ success: false, error: 'Authentication required. Please sign in as owner.' });
      return;
    }

    const verification = await isValidBearerToken(token);
    if (!verification.valid) {
      res.status(401).json({ success: false, error: 'Session expired or invalid. Please sign in again.' });
      return;
    }

    next();
  } catch (err) {
    console.error('[Auth Guard Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Unable to verify authorization right now.' });
  }
}

function encryptContactData(text: string): { salt: string; iv: string; authTag: string; encryptedData: string } {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(CONTACT_SECRET, salt, 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return {
    salt: salt.toString('hex'),
    iv: iv.toString('hex'),
    authTag,
    encryptedData: encrypted,
  };
}

function decryptContactData(record: ContactMessageRecord): { message: string; senderEmail: string } | null {
  try {
    const salt = Buffer.from(record.salt, 'hex');
    const iv = Buffer.from(record.iv, 'hex');
    const authTag = Buffer.from(record.authTag, 'hex');
    const key = crypto.scryptSync(CONTACT_SECRET, salt, 32);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(record.encryptedPayload, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    const parsed = JSON.parse(decrypted);
    return {
      message: typeof parsed.message === 'string' ? parsed.message : '',
      senderEmail: typeof parsed.senderEmail === 'string' ? parsed.senderEmail : record.maskedEmail,
    };
  } catch {
    return null;
  }
}

function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [name, domain] = parts;
  const maskedName = name.length > 2 ? `${name[0]}***${name[name.length - 1]}` : `${name[0]}***`;
  return `${maskedName}@${domain}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

const isRealEmail = (em?: string): boolean => Boolean(em && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em));
const DEFAULT_RECIPIENT_EMAIL = isRealEmail(process.env.RECIPIENT_EMAIL)
  ? process.env.RECIPIENT_EMAIL!.trim()
  : 'sudarshanlama09@gmail.com';

function isSmtpConfigured(): boolean {
  const smtpHost = process.env.SMTP_HOST?.trim() || '';
  const smtpUser = process.env.SMTP_USER?.trim() || '';
  const smtpPass = process.env.SMTP_PASS || '';
  return Boolean(smtpHost.includes('.') && smtpHost.length > 3 && smtpUser && smtpPass);
}

function isGeminiConfigured(): boolean {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return key.length >= 10 && !/^\d+$/.test(key);
}

// Magic-byte verification so renamed non-image payloads cannot be stored
function verifyImageMagicBytes(buffer: Buffer, mimeType: ProfileAssetRecord['mimeType']): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

// ==========================================
// SECURITY HEADERS, CORS & REQUEST GUARDS
// ==========================================

app.disable('x-powered-by');

app.use((req: Request, res: Response, next: NextFunction) => {
  const requestOrigin = req.headers.origin;
  if (requestOrigin && isAllowedOrigin(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  }

  if (req.method === 'OPTIONS') {
    if (requestOrigin && !isAllowedOrigin(requestOrigin)) {
      res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
      return;
    }
    res.status(204).end();
    return;
  }

  const frameSrcList = ["'self'"];
  if (SITE_URL) frameSrcList.push(SITE_URL);
  if (GAMEHUB_ORIGIN && !frameSrcList.includes(GAMEHUB_ORIGIN)) {
    frameSrcList.push(GAMEHUB_ORIGIN);
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Origin-Agent-Cluster', '?1');

  let frameAncestorsDirective = "frame-ancestors 'self';";
  if (!isProduction) {
    frameAncestorsDirective = "frame-ancestors 'self' https: http://localhost:* http://127.0.0.1:*;";
  } else if (customFrameAncestors.length > 0) {
    const merged = Array.from(new Set(["'self'", ...customFrameAncestors]));
    frameAncestorsDirective = `frame-ancestors ${merged.join(' ')};`;
  } else if (allowProductionEmbedding) {
    frameAncestorsDirective = "frame-ancestors 'self' https:;";
  } else {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }

  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; ` +
      `script-src 'self' 'unsafe-inline'${isProduction ? '' : " 'unsafe-eval' https: blob:"}; ` +
      `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; ` +
      `font-src 'self' data: https://fonts.gstatic.com; ` +
      `img-src 'self' data: blob: https:; ` +
      `connect-src 'self' https:${isProduction ? '' : ' wss: ws: http://localhost:* http://127.0.0.1:*'}; ` +
      `frame-src ${frameSrcList.join(' ')}; ` +
      `object-src 'none'; ` +
      `base-uri 'self'; ` +
      frameAncestorsDirective +
      (isProduction ? ' upgrade-insecure-requests;' : '')
  );

  next();
});

// Prevent caching of sensitive API responses
app.use(['/api/auth', '/api/contact/messages', '/api/chat'], (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, private');
  next();
});

// Block common scanner probe paths
const BLOCKED_PATHS = [
  '/.env',
  '/.git',
  '/wp-login',
  '/wp-admin',
  '/xmlrpc.php',
  '/phpmyadmin',
  '/.aws',
  '/.config',
  '/etc/passwd',
  '/cgi-bin',
];

app.use((req: Request, res: Response, next: NextFunction) => {
  const normalizedUrl = req.url.toLowerCase();
  if (BLOCKED_PATHS.some((badPath) => normalizedUrl.includes(badPath))) {
    res.status(403).json({ error: 'Access forbidden.' });
    return;
  }
  next();
});

// Sliding window in-memory rate limiter
interface RateRecord {
  count: number;
  resetTime: number;
}
const rateLimitBuckets = new Map<string, RateRecord>();

setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitBuckets.entries()) {
    if (now > record.resetTime) {
      rateLimitBuckets.delete(key);
    }
  }
  storage.pruneExpiredSessions().catch(() => {});
}, 5 * 60 * 1000).unref();

const createRateLimiter = (maxRequests: number, windowMs: number, actionName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${actionName}:${ip}`;
    const now = Date.now();

    const record = rateLimitBuckets.get(key);
    if (!record || now > record.resetTime) {
      rateLimitBuckets.set(key, { count: 1, resetTime: now + windowMs });
      next();
      return;
    }

    if (record.count >= maxRequests) {
      const waitSeconds = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', String(waitSeconds));
      res.status(429).json({
        success: false,
        error: `Too many requests for ${actionName}. Please retry in ${waitSeconds}s.`,
        retryAfter: waitSeconds,
      });
      return;
    }

    record.count += 1;
    next();
  };
};

const authRateLimiter = createRateLimiter(8, 15 * 60 * 1000, 'owner_auth');
const chatRateLimiter = createRateLimiter(25, 60 * 1000, 'ai_chat');
const contactRateLimiter = createRateLimiter(8, 10 * 60 * 1000, 'contact_form');
const uploadRateLimiter = createRateLimiter(20, 10 * 60 * 1000, 'profile_upload');
const generalApiRateLimiter = createRateLimiter(150, 60 * 1000, 'general_api');

app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Strip unsafe prototype keys and inline script tags from top-level string fields
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (req.body && typeof req.body === 'object') {
    for (const key of Object.keys(req.body)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        delete req.body[key];
        continue;
      }
      if (typeof req.body[key] === 'string' && key !== 'imageBase64' && key !== 'password') {
        req.body[key] = req.body[key].replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      }
    }
  }
  next();
});

// ==========================================
// HEALTH & SECURITY STATUS
// ==========================================

app.get('/api/health', generalApiRateLimiter, async (_req: Request, res: Response) => {
  const info = storage.getInfo();
  res.json({
    status: 'ok',
    storage: info.mode,
    persistentStorage: info.persistent,
    aiConfigured: isGeminiConfigured(),
    emailConfigured: isSmtpConfigured(),
    serverTime: new Date().toISOString(),
  });
});

app.get('/api/security-status', generalApiRateLimiter, (_req: Request, res: Response) => {
  res.json({
    success: true,
    browserSecurityHeaders: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': isProduction && !allowProductionEmbedding && customFrameAncestors.length === 0 ? 'SAMEORIGIN' : 'frame-ancestors-policy',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=()',
      'Strict-Transport-Security': isProduction ? 'enabled' : 'production-only',
      'Content-Security-Policy': 'enabled',
    },
    authentication: {
      mode: 'server-side-bearer-session',
      passwordHashing: 'scrypt-random-salt',
      sessionTtlHours: SESSION_TTL_HOURS,
    },
    secureContactSystem: {
      encryption: 'AES-256-GCM with per-message random salt and IV',
      antiSpamHoneypot: 'active',
      piiMasking: 'active',
      rateLimit: '8 requests / 10 min',
    },
    verifiedAt: new Date().toISOString(),
  });
});

// ==========================================
// OWNER AUTHENTICATION ENDPOINTS (SERVER-SIDE)
// ==========================================

app.get('/api/auth/status', generalApiRateLimiter, async (req: Request, res: Response) => {
  try {
    const setupRequired = await isFirstRunSetupRequired();
    const token = extractBearerToken(req);
    const verification = token ? await isValidBearerToken(token) : { valid: false };
    res.json({
      success: true,
      setupRequired,
      passwordEnvConfigured: isEnvPasswordConfigured(),
      adminTokenConfigured: Boolean(getEnvAdminToken()),
      authenticated: verification.valid,
      expiresAt: verification.expiresAt || null,
    });
  } catch (err) {
    console.error('[Auth Status Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Unable to check authentication status.' });
  }
});

app.post('/api/auth/setup', authRateLimiter, async (req: Request, res: Response) => {
  try {
    if (isEnvPasswordConfigured()) {
      res.status(409).json({
        success: false,
        error: 'Owner password is already managed by server environment configuration.',
      });
      return;
    }

    const { password } = req.body ?? {};
    if (typeof password !== 'string' || password.trim().length < 10) {
      res.status(400).json({
        success: false,
        error: 'Choose a password of at least 10 characters.',
      });
      return;
    }

    if (password.length > 200) {
      res.status(400).json({
        success: false,
        error: 'Password exceeds maximum length.',
      });
      return;
    }

    const { hash, salt } = hashPassword(password.trim());
    const claimed = await storage.setOwnerCredential(hash, salt, 'scrypt');
    if (!claimed) {
      res.status(409).json({
        success: false,
        error: 'Owner account is already initialized. Please sign in.',
      });
      return;
    }

    const session = await issueOwnerSession();
    res.status(201).json({
      success: true,
      token: session.token,
      expiresAt: session.expiresAt,
      message: 'Owner password created and signed in.',
    });
  } catch (err) {
    console.error('[Auth Setup Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Could not initialize owner password.' });
  }
});

app.post('/api/auth/login', authRateLimiter, async (req: Request, res: Response) => {
  try {
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || !password.trim()) {
      res.status(400).json({ success: false, error: 'Password is required.' });
      return;
    }

    if (password.length > 256) {
      res.status(400).json({ success: false, error: 'Invalid credentials.' });
      return;
    }

    const setupRequired = await isFirstRunSetupRequired();
    if (setupRequired && !getEnvAdminToken()) {
      res.status(409).json({
        success: false,
        setupRequired: true,
        error: 'No owner password is set yet. Complete first-run setup first.',
      });
      return;
    }

    const valid = await verifyOwnerSecret(password);
    if (!valid) {
      res.status(401).json({ success: false, error: 'Invalid owner password.' });
      return;
    }

    const session = await issueOwnerSession();
    res.json({
      success: true,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  } catch (err) {
    console.error('[Auth Login Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Authentication service error.' });
  }
});

app.get('/api/auth/session', generalApiRateLimiter, async (req: Request, res: Response) => {
  try {
    const token = extractBearerToken(req);
    const verification = await isValidBearerToken(token);
    if (!verification.valid) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      expiresAt: verification.expiresAt || null,
      kind: verification.kind || 'session',
    });
  } catch {
    res.status(500).json({ authenticated: false });
  }
});

app.post('/api/auth/logout', generalApiRateLimiter, async (req: Request, res: Response) => {
  try {
    const token = extractBearerToken(req);
    if (token) {
      await storage.deleteSession(sha256Hex(token));
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Logout failed.' });
  }
});

// ==========================================
// AI PORTFOLIO ASSISTANT ENDPOINT (GEMINI)
// ==========================================

const gamehubLine = GAMEHUB_URL
  ? `GameHub Arcade: An interactive browser arcade platform featuring multiple games, responsive canvas loops, and audio/visual feedback. Live URL: ${GAMEHUB_URL}.`
  : `GameHub Arcade: An interactive browser arcade platform featuring multiple games, responsive canvas loops, and audio/visual feedback.`;

const SUDARSHAN_SYSTEM_INSTRUCTION = `
You are the official AI Portfolio Assistant for Sudarshan Lama.
Represent Sudarshan Lama clearly, warmly, and concisely to recruiters, visitors, and collaborators.

Key facts about Sudarshan Lama:
- Identity & Role: Bachelor in Information Technology (BIT) Student (Semester 1). Aspiring Web Developer & AI Enthusiast.
- Location: Budhanilkantha, Kathmandu, Nepal.
- Academic Background:
  * Grade 10 (SEE): Vibhuti Vidhya Mandir, 3.62 GPA (2024 AD).
  * Grade 12 (SLC): Southwestern State College, 2.94 GPA (2026 AD).
  * Higher Education: Currently enrolled in Semester 1 of Bachelor in Information Technology (BIT) at Southwestern School of Management and Technology.
  * Certification: Completed Basic AI Bootcamp Training Certificate in 2026 AD.
- Technical Skills & Stack:
  * Programming: C Programming (pointers, memory management, structs), JavaScript (ES6+), TypeScript.
  * Web Frontend: HTML5, CSS3, Tailwind CSS, Responsive Design, React.
  * Interactive: HTML5 Canvas 2D game loops, event handling, particle effects.
  * Tools: Git, GitHub (@sudarshanlama19), Vite, VS Code, Linux shell.
  * AI: Prompt engineering, Gemini API, generative AI developer workflows.
- Featured Project:
  * ${gamehubLine}
- Contact Details:
  * Email: sudarshanlama09@gmail.com
  * WhatsApp: +977 9744690125 (https://wa.me/9779744690125)
  * GitHub: https://github.com/sudarshanlama19
  * LinkedIn: https://www.linkedin.com/in/sudarshan-lama-779431354/?isSelfProfile=true
  * Instagram: https://www.instagram.com/_lama_sudarshan/

Do not invent facts outside what is listed above.
`;

function getFallbackAIResponse(userMessage: string): string {
  const lower = userMessage.toLowerCase();

  if (lower.includes('education') || lower.includes('slc') || lower.includes('see') || lower.includes('college') || lower.includes('gpa') || lower.includes('school')) {
    return "Sudarshan Lama is studying in Kathmandu, Nepal:\n• Current Degree: Bachelor in Information Technology (BIT) Semester 1 at Southwestern School of Management and Technology.\n• Grade 12: Southwestern State College — 2.94 GPA (2026 AD).\n• Grade 10 (SEE): Vibhuti Vidhya Mandir — 3.62 GPA (2024 AD).\n• Certification: Basic AI Bootcamp Training Certificate (2026 AD).";
  }

  if (lower.includes('project') || lower.includes('gamehub') || lower.includes('arcade') || lower.includes('work')) {
    const linkPart = GAMEHUB_URL ? ` (live at ${GAMEHUB_URL})` : '';
    return `Sudarshan's featured project is GameHub Arcade${linkPart}, an interactive multi-game browser platform built with HTML5 Canvas game loops, responsive controls, and modern dark styling.`;
  }

  if (lower.includes('skill') || lower.includes('stack') || lower.includes('tech') || lower.includes('c programming') || lower.includes('language')) {
    return "Sudarshan's core skills cover:\n• Systems & Logic: C Programming (pointers, memory management, structs).\n• Web Engineering: HTML5, CSS3, JavaScript ES6+, TypeScript, React, Tailwind CSS, Vite.\n• Interactive: HTML5 Canvas 2D game loops and responsive UI.\n• Tools: Git, GitHub (@sudarshanlama19), VS Code, Linux terminal.\n• AI: Prompt engineering and practical AI workflows.";
  }

  if (lower.includes('contact') || lower.includes('whatsapp') || lower.includes('email') || lower.includes('phone') || lower.includes('hire') || lower.includes('reach')) {
    return "You can reach Sudarshan directly:\n• WhatsApp: +977 9744690125 (https://wa.me/9779744690125)\n• Email: sudarshanlama09@gmail.com\n• GitHub: https://github.com/sudarshanlama19\n• Location: Budhanilkantha, Kathmandu, Nepal";
  }

  return "Hi! Sudarshan Lama is a BIT Semester 1 student in Budhanilkantha, Kathmandu focused on C programming, web development, and AI. Ask about his education, GameHub Arcade, skills, or how to reach him on WhatsApp (+977 9744690125).";
}

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!isGeminiConfigured()) return null;
  if (!cachedGeminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedGeminiKey = apiKey;
  }
  return cachedGeminiClient;
}

app.post('/api/chat', chatRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { message } = req.body ?? {};
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ success: false, error: 'A message prompt is required.' });
      return;
    }

    if (message.length > 1000) {
      res.status(400).json({ success: false, error: 'Message exceeds the maximum limit of 1000 characters.' });
      return;
    }

    const trimmedMessage = message.trim();
    const ai = getGeminiClient();

    if (ai) {
      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: trimmedMessage,
          system_instruction: SUDARSHAN_SYSTEM_INSTRUCTION,
          store: false,
        });

        const replyText = interaction.output_text?.trim();
        if (replyText) {
          res.json({
            success: true,
            reply: replyText,
            source: 'gemini',
            timestamp: new Date().toISOString(),
          });
          return;
        }
      } catch (geminiErr) {
        console.warn('[Gemini Notice] Upstream request failed; serving grounded fallback:', (geminiErr as Error).message);
      }
    }

    res.json({
      success: true,
      reply: getFallbackAIResponse(trimmedMessage),
      source: 'fallback',
      aiConfigured: Boolean(ai),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Error in /api/chat]:', (err as Error).message);
    res.status(500).json({
      success: false,
      error: 'An unexpected issue occurred. Please retry your inquiry.',
    });
  }
});

// ==========================================
// SECURE CONTACT ENDPOINT (HONEST DELIVERY)
// ==========================================

async function sendViaSmtp(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  timestamp: string;
}): Promise<boolean> {
  if (!isSmtpConfigured()) return false;
  try {
    const smtpHost = process.env.SMTP_HOST!.trim();
    const smtpUser = process.env.SMTP_USER!.trim();
    const smtpPass = process.env.SMTP_PASS!;
    const port = Number(process.env.SMTP_PORT) || 587;

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465,
      connectionTimeout: 5000,
      greetingTimeout: 4000,
      socketTimeout: 7000,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const escapedName = escapeHtml(payload.name);
    const escapedEmail = escapeHtml(payload.email);
    const escapedMessage = escapeHtml(payload.message);

    await transporter.sendMail({
      from: `"Portfolio Contact" <${smtpUser}>`,
      to: DEFAULT_RECIPIENT_EMAIL,
      replyTo: payload.email,
      subject: payload.subject || `New Inquiry from ${payload.name} (Portfolio)`,
      text: `New inquiry from your portfolio website\n\nName: ${payload.name}\nEmail: ${payload.email}\nDate: ${payload.timestamp}\n\nMessage:\n${payload.message}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #172554; margin-top: 0;">New Message from Portfolio Website</h2>
          <p><strong>From:</strong> ${escapedName} &lt;<a href="mailto:${escapedEmail}">${escapedEmail}</a>&gt;</p>
          <p><strong>Date:</strong> ${escapeHtml(payload.timestamp)}</p>
          <div style="margin-top: 20px; padding: 15px; background: #f8fafc; border-left: 4px solid #8b5cf6; border-radius: 4px;">
            <p style="white-space: pre-wrap; margin: 0; color: #1e293b;">${escapedMessage}</p>
          </div>
          <p style="margin-top: 25px; font-size: 12px; color: #64748b;">
            Delivered via your portfolio backend.
          </p>
        </div>
      `,
    });
    return true;
  } catch (smtpErr) {
    console.warn('[SMTP Notice] Delivery failed:', (smtpErr as Error).message);
    return false;
  }
}

async function sendViaFormSubmit(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (SITE_URL) {
      headers.Referer = SITE_URL;
    }
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(DEFAULT_RECIPIENT_EMAIL)}`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        _subject: payload.subject || `Portfolio Contact from ${payload.name}`,
        message: payload.message,
        _template: 'table',
      }),
    });

    if (!res.ok) return false;
    const json = (await res.json().catch(() => null)) as { success?: string | boolean } | null;
    if (json && (json.success === true || json.success === 'true')) {
      return true;
    }
    return false;
  } catch (fsErr) {
    console.warn('[FormSubmit Notice] Delivery failed:', (fsErr as Error).message);
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

app.post('/api/contact', contactRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, subject, message, botField, website_trap } = req.body ?? {};

    // Silent drop for spam bots triggering hidden honeypot fields
    if (botField || website_trap) {
      res.status(200).json({
        success: true,
        emailDelivered: false,
        deliveredVia: 'ignored',
        message: 'Thank you for your inquiry.',
      });
      return;
    }

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof message !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !message.trim()
    ) {
      res.status(400).json({
        success: false,
        error: 'Name, email, and message are required fields.',
      });
      return;
    }

    const cleanName = safeHeaderValue(name).slice(0, 120);
    const cleanEmail = safeHeaderValue(email).slice(0, 180);
    const cleanSubject = typeof subject === 'string' ? safeHeaderValue(subject).slice(0, 180) : '';
    const cleanMessage = message.trim().slice(0, 5000);

    if (!isRealEmail(cleanEmail)) {
      res.status(400).json({
        success: false,
        error: 'Please provide a valid email address.',
      });
      return;
    }

    if (cleanMessage.length < 3) {
      res.status(400).json({
        success: false,
        error: 'Please enter a slightly longer message.',
      });
      return;
    }

    const messageId = `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const timestamp = new Date().toISOString();

    // Attempt real email dispatch before claiming delivery success
    let deliveredVia: DeliveryChannel = 'failed';
    let emailDelivered = false;

    const smtpOk = await sendViaSmtp({
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      timestamp,
    });

    if (smtpOk) {
      deliveredVia = 'smtp';
      emailDelivered = true;
    } else if (process.env.DISABLE_FORMSUBMIT_FALLBACK !== 'true') {
      const formSubmitOk = await sendViaFormSubmit({
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
      });
      if (formSubmitOk) {
        deliveredVia = 'formsubmit';
        emailDelivered = true;
      }
    }

    // Persist AES-256-GCM encrypted copy in storage
    let savedToInbox = false;
    try {
      const { salt, iv, authTag, encryptedData } = encryptContactData(
        JSON.stringify({ message: cleanMessage, senderEmail: cleanEmail })
      );
      const checksum = crypto.createHash('sha256').update(cleanMessage).digest('hex');

      const record: ContactMessageRecord = {
        id: messageId,
        name: cleanName,
        maskedEmail: maskEmail(cleanEmail),
        subject: cleanSubject || 'Portfolio Inquiry',
        encryptedPayload: encryptedData,
        salt,
        iv,
        authTag,
        checksum,
        timestamp,
        deliveredVia: emailDelivered ? deliveredVia : 'inbox_storage',
        securityProtocol: 'AES-256-GCM-ENCRYPTED',
      };

      await storage.saveContactMessage(record);
      savedToInbox = true;
      if (!emailDelivered) {
        deliveredVia = 'inbox_storage';
      }
    } catch (saveErr) {
      console.error('[Storage Error] Could not persist encrypted contact message:', (saveErr as Error).message);
    }

    if (!emailDelivered && !savedToInbox) {
      res.status(502).json({
        success: false,
        emailDelivered: false,
        savedToInbox: false,
        deliveredVia: 'failed',
        error: 'Unable to send or store your message right now. Please email directly or use WhatsApp.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      messageId,
      emailDelivered,
      savedToInbox,
      deliveredVia,
      message: emailDelivered
        ? `Your message was sent to ${maskEmail(DEFAULT_RECIPIENT_EMAIL)}.`
        : 'Your message was saved in the owner’s encrypted inbox, though direct email forwarding is currently unavailable.',
      timestamp,
    });
  } catch (error) {
    console.error('[Error handling contact request]:', (error as Error).message);
    res.status(500).json({
      success: false,
      error: 'An internal server error occurred while processing your message.',
    });
  }
});

// Owner-protected inbox inspection (decrypts payloads only for verified owner)
app.get('/api/contact/messages', generalApiRateLimiter, requireOwnerAuth, async (_req: Request, res: Response) => {
  try {
    const records = await storage.listContactMessages(100);
    const messages = records.map((rec) => {
      const decrypted = decryptContactData(rec);
      return {
        id: rec.id,
        name: rec.name,
        email: decrypted?.senderEmail || rec.maskedEmail,
        maskedEmail: rec.maskedEmail,
        subject: rec.subject,
        message: decrypted?.message ?? null,
        decryptionAvailable: Boolean(decrypted),
        deliveredVia: rec.deliveredVia,
        timestamp: rec.timestamp,
      };
    });

    res.json({
      success: true,
      count: messages.length,
      recipient: maskEmail(DEFAULT_RECIPIENT_EMAIL),
      messages,
    });
  } catch (err) {
    console.error('[Inbox Fetch Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Could not retrieve inbox messages.' });
  }
});

app.delete('/api/contact/messages/:id', generalApiRateLimiter, requireOwnerAuth, async (req: Request, res: Response) => {
  try {
    const id = req.params.id || '';
    if (!/^msg_[a-zA-Z0-9_]+$/.test(id)) {
      res.status(400).json({ success: false, error: 'Invalid message ID.' });
      return;
    }

    const deleted = await storage.deleteContactMessage(id);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Message not found.' });
      return;
    }

    res.json({ success: true });
  } catch (err) {
    console.error('[Inbox Delete Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Could not delete message.' });
  }
});

// ==========================================
// PERSISTENT PROFILE PHOTO ENDPOINTS
// ==========================================

const MAX_PROFILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_DATA_URL = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

app.post('/api/upload-profile', uploadRateLimiter, requireOwnerAuth, async (req: Request, res: Response) => {
  try {
    const { imageBase64 } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ success: false, error: 'Valid image data URL required.' });
      return;
    }

    const match = imageBase64.match(ALLOWED_IMAGE_DATA_URL);
    if (!match) {
      res.status(400).json({ success: false, error: 'Only PNG, JPEG, or WebP images are allowed.' });
      return;
    }

    const mimeType = match[1] as ProfileAssetRecord['mimeType'];
    const rawBase64 = match[2];
    const buffer = Buffer.from(rawBase64, 'base64');

    if (buffer.length === 0 || buffer.length > MAX_PROFILE_BYTES) {
      res.status(413).json({ success: false, error: 'Image exceeds the 4 MB size limit.' });
      return;
    }

    if (!verifyImageMagicBytes(buffer, mimeType)) {
      res.status(400).json({ success: false, error: 'Uploaded file does not match a valid image header.' });
      return;
    }

    const saved = await storage.saveProfileAsset(mimeType, rawBase64, buffer.length);

    res.json({
      success: true,
      message: 'Profile photo updated.',
      updatedAt: saved.updatedAt,
      storage: storage.getInfo().mode,
    });
  } catch (err) {
    console.error('[Profile Upload Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Failed to save profile photo.' });
  }
});

app.get('/api/upload-profile', generalApiRateLimiter, async (_req: Request, res: Response) => {
  try {
    const asset = await storage.getProfileAsset();
    if (!asset) {
      res.json({ image: null, updatedAt: null, storage: storage.getInfo().mode });
      return;
    }
    res.json({
      image: `data:${asset.mimeType};base64,${asset.dataBase64}`,
      updatedAt: asset.updatedAt,
      storage: storage.getInfo().mode,
    });
  } catch {
    res.json({ image: null, updatedAt: null, storage: storage.getInfo().mode });
  }
});

app.get('/api/profile-photo/raw', generalApiRateLimiter, async (req: Request, res: Response) => {
  try {
    const asset = await storage.getProfileAsset();
    if (!asset) {
      res.status(404).end();
      return;
    }

    const etag = `"${sha256Hex(asset.updatedAt + ':' + asset.byteLength).slice(0, 16)}"`;
    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    const buffer = Buffer.from(asset.dataBase64, 'base64');
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('ETag', etag);
    res.send(buffer);
  } catch {
    res.status(500).end();
  }
});

app.post('/api/upload-profile/reset', uploadRateLimiter, requireOwnerAuth, async (_req: Request, res: Response) => {
  try {
    await storage.deleteProfileAsset();
    res.json({ success: true, message: 'Profile photo reset to default.' });
  } catch (err) {
    console.error('[Profile Reset Error]:', (err as Error).message);
    res.status(500).json({ success: false, error: 'Failed to reset profile photo.' });
  }
});

// Return JSON 404 for unknown API endpoints before SPA fallback
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: 'API endpoint not found.' });
});

// Clean JSON error handler for malformed JSON / oversized payloads / unexpected errors
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ success: false, error: 'Malformed JSON request body.' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ success: false, error: 'Request payload is too large.' });
    return;
  }
  console.error('[Express Error]:', err?.message || 'Unknown error');
  res.status(500).json({ success: false, error: 'Internal server error.' });
});

async function startServer() {
  await storage.init();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      app.get('/', (_req: Request, res: Response) => {
        res.json({
          status: 'ok',
          service: 'portfolio-api',
          message: 'Backend API running. Static frontend build (dist/) is hosted separately.',
        });
      });
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    const info = storage.getInfo();
    console.log(
      `Server running on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'}, storage: ${info.mode}).`
    );
  });

  const shutdown = () => {
    server.close(async () => {
      await storage.close();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer();
