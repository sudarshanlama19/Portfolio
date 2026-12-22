import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

// Global Crash Prevention
process.on('uncaughtException', (err: Error) => {
  console.error('[Server Guard] Uncaught Exception:', err.message);
});

process.on('unhandledRejection', (reason: unknown) => {
  console.error('[Server Guard] Unhandled Rejection:', reason);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

// Trust first reverse proxy hop (Nginx, Cloudflare, Render, Railway, etc.) for accurate rate limiting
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

// Build allowed CORS origins list from ALLOWED_ORIGINS + SITE_URL (no wildcard on sensitive endpoints)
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

// Encryption key for Secure Contact System (must be set via CONTACT_SECRET for persistence across restarts)
const CONTACT_SECRET =
  process.env.CONTACT_SECRET && process.env.CONTACT_SECRET.trim().length >= 16
    ? process.env.CONTACT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

if (isProduction && !process.env.CONTACT_SECRET) {
  console.warn(
    '[Security Notice] CONTACT_SECRET is not set. Generated an ephemeral runtime key; set CONTACT_SECRET in your host environment to keep stored messages decryptable across restarts.'
  );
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

function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const name = parts[0];
  const domain = parts[1];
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

// Constant-time admin Bearer token verification for privileged routes
function requireAdminToken(req: Request, res: Response, next: NextFunction): void {
  const configuredToken = process.env.ADMIN_API_TOKEN?.trim();
  if (!configuredToken) {
    res.status(503).json({
      success: false,
      error: 'Admin endpoint disabled: ADMIN_API_TOKEN is not configured on the server.',
    });
    return;
  }

  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ success: false, error: 'Unauthorized: Bearer token required.' });
    return;
  }

  const providedHash = crypto.createHash('sha256').update(match[1].trim()).digest();
  const expectedHash = crypto.createHash('sha256').update(configuredToken).digest();
  if (!crypto.timingSafeEqual(providedHash, expectedHash)) {
    res.status(403).json({ success: false, error: 'Forbidden: Invalid admin token.' });
    return;
  }

  next();
}

// ==========================================
// SECURITY HEADERS, CORS & REQUEST GUARDS
// ==========================================

app.use((req: Request, res: Response, next: NextFunction) => {
  const requestOrigin = req.headers.origin;
  if (requestOrigin && isAllowedOrigin(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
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

  // Allow cross-origin iframe embedding in development previews (or when explicitly enabled via env)
  // while keeping clickjacking protection active by default on standalone production domains.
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

// Sliding Window In-Memory Rate Limiter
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

const chatRateLimiter = createRateLimiter(30, 60 * 1000, 'ai_chat');
const contactRateLimiter = createRateLimiter(10, 10 * 60 * 1000, 'contact_form');
const generalApiRateLimiter = createRateLimiter(150, 60 * 1000, 'general_api');

app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Strip unsafe prototype keys and inline script tags from top-level request body
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (req.body && typeof req.body === 'object') {
    for (const key of Object.keys(req.body)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        delete req.body[key];
        continue;
      }
      if (typeof req.body[key] === 'string') {
        req.body[key] = req.body[key].replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      }
    }
  }
  next();
});

// Configurable writable data directory (defaults to ./data in dev, /tmp/data on read-only serverless/prod)
const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : isProduction
    ? '/tmp/data'
    : path.join(__dirname, 'data');
const messagesFile = path.join(dataDir, 'messages.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(messagesFile)) {
  fs.writeFileSync(messagesFile, JSON.stringify([], null, 2), 'utf-8');
}

interface ContactMessage {
  id: string;
  name: string;
  maskedEmail: string;
  subject?: string;
  encryptedPayload: string;
  salt: string;
  iv: string;
  authTag: string;
  checksum: string;
  timestamp: string;
  deliveredVia: 'smtp' | 'inbox_storage';
  securityProtocol: 'AES-256-GCM-ENCRYPTED';
}

const isRealEmail = (em?: string): boolean => Boolean(em && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em));
const DEFAULT_RECIPIENT_EMAIL = isRealEmail(process.env.RECIPIENT_EMAIL)
  ? process.env.RECIPIENT_EMAIL!
  : 'sudarshanlama09@gmail.com';

// Health check endpoint
app.get('/api/health', generalApiRateLimiter, (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    serverTime: new Date().toISOString(),
  });
});

// Browser Security Headers & Contact Safeguards Summary
app.get('/api/security-status', generalApiRateLimiter, (_req: Request, res: Response) => {
  res.json({
    success: true,
    browserSecurityHeaders: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=()',
      'Strict-Transport-Security': isProduction ? 'enabled' : 'production-only',
      'Content-Security-Policy': 'enabled',
    },
    secureContactSystem: {
      encryption: 'AES-256-GCM with per-message random salt and IV',
      antiSpamHoneypot: 'active',
      piiMasking: 'active',
      rateLimit: '10 requests / 10 min',
    },
    verifiedAt: new Date().toISOString(),
  });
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
    return "Sudarshan Lama is studying in Kathmandu, Nepal:\n• **Current Degree**: **Bachelor in Information Technology (BIT)** Semester 1 at **Southwestern School of Management and Technology**.\n• **Grade 12 (SLC)**: Southwestern State College — **2.94 GPA** (2026 AD).\n• **Grade 10 (SEE)**: Vibhuti Vidhya Mandir — **3.62 GPA** (2024 AD).\n• **Certification**: Basic AI Bootcamp Training Certificate (2026 AD).";
  }

  if (lower.includes('project') || lower.includes('gamehub') || lower.includes('arcade') || lower.includes('work')) {
    const linkPart = GAMEHUB_URL ? ` (live at ${GAMEHUB_URL})` : '';
    return `Sudarshan's featured project is **GameHub Arcade**${linkPart}, an interactive multi-game browser platform built with HTML5 Canvas game loops, responsive controls, and modern dark styling.`;
  }

  if (lower.includes('skill') || lower.includes('stack') || lower.includes('tech') || lower.includes('c programming') || lower.includes('language')) {
    return "Sudarshan's core skills cover:\n• **Systems & Logic**: C Programming (pointers, memory management, structs).\n• **Web Engineering**: HTML5, CSS3, JavaScript ES6+, TypeScript, React, Tailwind CSS, Vite.\n• **Interactive**: HTML5 Canvas 2D game loops and responsive UI.\n• **Tools**: Git, GitHub (@sudarshanlama19), VS Code, Linux terminal.\n• **AI**: Prompt engineering and practical AI workflows.";
  }

  if (lower.includes('contact') || lower.includes('whatsapp') || lower.includes('email') || lower.includes('phone') || lower.includes('hire') || lower.includes('reach')) {
    return "You can reach Sudarshan directly:\n• **WhatsApp**: +977 9744690125 (https://wa.me/9779744690125)\n• **Email**: sudarshanlama09@gmail.com\n• **GitHub**: https://github.com/sudarshanlama19\n• **Location**: Budhanilkantha, Kathmandu, Nepal";
  }

  return "Hi! Sudarshan Lama is a BIT Semester 1 student in Budhanilkantha, Kathmandu focused on C programming, web development, and AI. Ask about his education, GameHub Arcade, skills, or how to reach him on WhatsApp (+977 9744690125).";
}

app.post('/api/chat', chatRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ success: false, error: 'A message prompt is required.' });
      return;
    }

    if (message.length > 1000) {
      res.status(400).json({ success: false, error: 'Message exceeds the maximum limit of 1000 characters.' });
      return;
    }

    const trimmedMessage = message.trim();

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI();
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: trimmedMessage,
          config: {
            systemInstruction: SUDARSHAN_SYSTEM_INSTRUCTION,
            temperature: 0.6,
          },
        });

        const reply = response.text || getFallbackAIResponse(trimmedMessage);
        res.json({
          success: true,
          reply,
          timestamp: new Date().toISOString(),
        });
        return;
      } catch (geminiErr) {
        console.warn('[Gemini Notice] Falling back to grounded portfolio response:', geminiErr);
      }
    }

    res.json({
      success: true,
      reply: getFallbackAIResponse(trimmedMessage),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Error in /api/chat]:', err);
    res.status(500).json({
      success: false,
      error: 'An unexpected issue occurred. Please retry your inquiry.',
    });
  }
});

// Secure Contact API endpoint with AES-256-GCM Encryption & Anti-Spam Honeypot
app.post('/api/contact', contactRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, subject, message, botField, website_trap } = req.body;

    if (botField || website_trap) {
      res.status(200).json({
        success: true,
        messageId: `msg_${Date.now()}`,
        message: 'Your inquiry has been received and queued securely.',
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

    const messageId = `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const timestamp = new Date().toISOString();

    const { salt, iv, authTag, encryptedData } = encryptContactData(
      JSON.stringify({ message: cleanMessage, senderEmail: cleanEmail })
    );
    const checksum = crypto.createHash('sha256').update(cleanMessage).digest('hex');
    const maskedSenderEmail = maskEmail(cleanEmail);

    const contactRecord: ContactMessage = {
      id: messageId,
      name: cleanName,
      maskedEmail: maskedSenderEmail,
      subject: cleanSubject || 'Portfolio Inquiry',
      encryptedPayload: encryptedData,
      salt,
      iv,
      authTag,
      checksum,
      timestamp,
      deliveredVia: 'inbox_storage',
      securityProtocol: 'AES-256-GCM-ENCRYPTED',
    };

    try {
      const rawData = fs.readFileSync(messagesFile, 'utf-8');
      const messages: ContactMessage[] = JSON.parse(rawData || '[]');
      messages.unshift(contactRecord);
      fs.writeFileSync(messagesFile, JSON.stringify(messages.slice(0, 100), null, 2), 'utf-8');
    } catch (saveErr) {
      console.error('[Storage Error] Could not persist encrypted contact message:', saveErr);
    }

    res.status(200).json({
      success: true,
      messageId,
      message: `Thank you, ${cleanName}! Your message was encrypted and queued for delivery to ${maskEmail(DEFAULT_RECIPIENT_EMAIL)}.`,
      timestamp,
    });

    // Background email delivery
    (async () => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        };
        if (SITE_URL) {
          headers.Referer = SITE_URL;
        }
        await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(DEFAULT_RECIPIENT_EMAIL)}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            _subject: cleanSubject || `Portfolio Contact from ${cleanName}`,
            message: cleanMessage,
            _template: 'table',
          }),
        });
      } catch (fsErr) {
        console.warn('[FormSubmit Notice] Gateway forwarding error:', fsErr);
      }

      const smtpHost = process.env.SMTP_HOST?.trim();
      const smtpUser = process.env.SMTP_USER?.trim();
      const smtpPass = process.env.SMTP_PASS;
      const isValidSmtpHost = Boolean(smtpHost && smtpHost.includes('.') && smtpHost.length > 3);

      if (isValidSmtpHost && smtpUser && smtpPass) {
        try {
          const transporter = nodemailer.createTransport({
            host: smtpHost,
            port: Number(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_PORT === '465',
            connectionTimeout: 4000,
            greetingTimeout: 3000,
            socketTimeout: 5000,
            auth: {
              user: smtpUser,
              pass: smtpPass,
            },
          });

          const escapedName = escapeHtml(cleanName);
          const escapedEmail = escapeHtml(cleanEmail);
          const escapedMessage = escapeHtml(cleanMessage);

          await transporter.sendMail({
            from: `"Portfolio Contact" <${smtpUser}>`,
            to: DEFAULT_RECIPIENT_EMAIL,
            replyTo: cleanEmail,
            subject: cleanSubject || `New Inquiry from ${cleanName} (Portfolio)`,
            text: `New inquiry from your portfolio website\n\nName: ${cleanName}\nEmail: ${cleanEmail}\nDate: ${timestamp}\n\nMessage:\n${cleanMessage}`,
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                <h2 style="color: #172554; margin-top: 0;">New Message from Portfolio Website</h2>
                <p><strong>From:</strong> ${escapedName} &lt;<a href="mailto:${escapedEmail}">${escapedEmail}</a>&gt;</p>
                <p><strong>Date:</strong> ${escapeHtml(new Date().toISOString())}</p>
                <div style="margin-top: 20px; padding: 15px; background: #f8fafc; border-left: 4px solid #8b5cf6; border-radius: 4px;">
                  <p style="white-space: pre-wrap; margin: 0; color: #1e293b;">${escapedMessage}</p>
                </div>
                <p style="margin-top: 25px; font-size: 12px; color: #64748b;">
                  Delivered via your portfolio backend.
                </p>
              </div>
            `,
          });
        } catch (smtpErr) {
          console.warn('[SMTP Notice] Background dispatch error:', smtpErr);
        }
      }
    })();
  } catch (error) {
    console.error('[Error handling contact request]:', error);
    res.status(500).json({
      success: false,
      error: 'An internal server error occurred while processing your message.',
    });
  }
});

// Admin-protected endpoint to inspect encrypted inbox records
app.get('/api/contact/messages', generalApiRateLimiter, requireAdminToken, (_req: Request, res: Response) => {
  try {
    const rawData = fs.readFileSync(messagesFile, 'utf-8');
    const messages: ContactMessage[] = JSON.parse(rawData || '[]');
    res.json({
      count: messages.length,
      recipient: maskEmail(DEFAULT_RECIPIENT_EMAIL),
      messages,
    });
  } catch {
    res.status(500).json({ error: 'Could not retrieve inbox messages.' });
  }
});

// Profile photo read/write endpoints (write/reset require ADMIN_API_TOKEN)
const customProfileFile = path.join(dataDir, 'custom_profile.json');
const MAX_PROFILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;

app.post('/api/upload-profile', generalApiRateLimiter, requireAdminToken, (req: Request, res: Response) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ success: false, error: 'Valid image base64 data URL required.' });
      return;
    }

    const match = imageBase64.match(ALLOWED_IMAGE_DATA_URL);
    if (!match) {
      res.status(400).json({ success: false, error: 'Only PNG, JPEG, or WebP base64 images are allowed.' });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_PROFILE_BYTES) {
      res.status(413).json({ success: false, error: 'Image exceeds the 4 MB size limit.' });
      return;
    }

    fs.writeFileSync(customProfileFile, JSON.stringify({ image: imageBase64, updatedAt: new Date().toISOString() }));

    res.json({ success: true, message: 'Profile photo updated.' });
  } catch (err) {
    console.error('Failed to save profile photo on server:', err);
    res.status(500).json({ success: false, error: 'Failed to save photo.' });
  }
});

app.get('/api/upload-profile', generalApiRateLimiter, (_req: Request, res: Response) => {
  try {
    if (fs.existsSync(customProfileFile)) {
      const data = JSON.parse(fs.readFileSync(customProfileFile, 'utf-8'));
      res.json({ image: typeof data.image === 'string' ? data.image : null });
      return;
    }
    res.json({ image: null });
  } catch {
    res.json({ image: null });
  }
});

app.post('/api/upload-profile/reset', generalApiRateLimiter, requireAdminToken, (_req: Request, res: Response) => {
  try {
    if (fs.existsSync(customProfileFile)) {
      fs.unlinkSync(customProfileFile);
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to reset photo.' });
  }
});

// Return JSON 404 for unknown API endpoints before SPA fallback
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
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
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT} in ${isProduction ? 'production' : 'development'} mode.`);
  });
}

startServer();
