import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  db,
  DEFAULT_MINISTRY_SECTIONS,
  ensureUniqueSlug,
  getAdminProfile,
  getAdminSettings,
  getPublicProfile,
  getPublicSettings,
  isPersistentMediaConfigured,
  isPushConfigured,
  uploadsDir,
} from './src/server/db.ts';
import { injectMetaIntoHtml, PUBLIC_STATIC_PATHS } from './src/server/meta.ts';
import {
  cleanText,
  createSlug,
  detectImageTypeFromBuffer,
  escapeXml,
  generateSessionToken,
  hashPassword,
  hashToken,
  isValidEmailFormat,
  isValidIsoDate,
  isValidSafeImageUrl,
  MAX_IMAGE_SIZE_BYTES,
  MemoryRateLimiter,
  parseYouTubeVideoId,
  resolveConfinedPath,
  timingSafeStringEqual,
  validateStrongPassword,
  verifyPassword,
} from './src/server/security.ts';
import {
  EVENT_TYPES,
  INVITATION_SERVICES,
  MESSAGE_CATEGORIES,
  type EventState,
  type EventType,
  type InvitationStatus,
  type MessageCategory,
  type MinistrySectionItem,
  type PublishStatus,
  type RequestStatus,
} from './src/shared/types.ts';

const SUGGESTED_ADMIN_USERNAME = 'pastor.mushtaq.bhatti';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const loginLimiter = new MemoryRateLimiter(5, 15 * 60 * 1000); // 5 failed attempts / 15 min
const formLimiter = new MemoryRateLimiter(12, 15 * 60 * 1000); // 12 submissions / 15 min per IP
const setupLimiter = new MemoryRateLimiter(10, 15 * 60 * 1000);

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES, files: 1 },
});

interface AuthedRequest extends Request {
  adminUsername?: string;
  sessionTokenHash?: string;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function getBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol;
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function hasEnvAdminOverride(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function getEnvAdminUsername(): string {
  const raw = process.env.ADMIN_USERNAME?.trim();
  return raw && raw.length >= 3 ? raw.toLowerCase() : SUGGESTED_ADMIN_USERNAME;
}

function getDbAdminRow(): { username: string; password_hash: string } | undefined {
  return db.prepare('SELECT username, password_hash FROM admin_account WHERE id = 1').get() as
    | { username: string; password_hash: string }
    | undefined;
}

function pruneExpiredSessions(): void {
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(Date.now());
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length >= 20 ? token : null;
}

function lookupSession(req: Request): { username: string; tokenHash: string } | null {
  const raw = extractBearerToken(req);
  if (!raw) return null;
  const tokenHash = hashToken(raw);
  const now = Date.now();
  const row = db
    .prepare('SELECT username, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as { username: string; expires_at: number } | undefined;
  if (!row || row.expires_at <= now) {
    if (row) {
      db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    }
    return null;
  }
  // Sliding expiration update
  db.prepare(
    "UPDATE admin_sessions SET last_seen_at = datetime('now'), expires_at = ? WHERE token_hash = ?"
  ).run(now + SESSION_TTL_MS, tokenHash);
  return { username: row.username, tokenHash };
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = lookupSession(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.adminUsername = session.username;
  req.sessionTokenHash = session.tokenHash;
  next();
}

function checkSameOriginOrHeader(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const customHeader = req.headers['x-requested-with'];
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();

  if (customHeader === 'JUGNOO-Web') {
    next();
    return;
  }
  if (typeof origin === 'string' && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // fall through to reject
    }
  }
  res.status(403).json({ error: 'Cross-site request blocked.' });
}

function parseStatus(value: unknown, fallback: PublishStatus = 'draft'): PublishStatus {
  return value === 'published' ? 'published' : value === 'draft' ? 'draft' : fallback;
}

function parseIdParam(raw: string | string[] | undefined): number | null {
  const str = Array.isArray(raw) ? raw[0] : raw;
  if (!str || !/^\d+$/.test(str)) return null;
  const n = Number(str);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers (no X-Frame-Options so iframe preview works cleanly)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api/admin') || req.path.startsWith('/api/auth')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
    }
    next();
  });

  app.use(express.json({ limit: '256kb' }));
  app.use('/api', checkSameOriginOrHeader);

  // Health-check endpoint (Cloud Run & uptime probes)
  app.get('/health', (_req, res) => {
    try {
      db.prepare('SELECT 1').get();
      res.status(200).json({
        status: 'ok',
        service: 'JUGNOO A RAY OF HOPE',
        database: 'ok',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({ status: 'error', service: 'JUGNOO A RAY OF HOPE' });
    }
  });

  // robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin/',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n');
    res.type('text/plain; charset=utf-8').send(body);
  });

  // Dynamic XML sitemap
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const urls: Array<{ loc: string; lastmod?: string; priority: string }> = PUBLIC_STATIC_PATHS.map(
      (p) => ({
        loc: `${baseUrl}${p}`,
        priority: p === '/' ? '1.0' : '0.8',
      })
    );

    const publishedMessages = db
      .prepare("SELECT slug, updated_at FROM video_messages WHERE status = 'published' ORDER BY published_date DESC")
      .all() as Array<{ slug: string; updated_at: string }>;
    for (const m of publishedMessages) {
      urls.push({
        loc: `${baseUrl}/messages/${encodeURIComponent(m.slug)}/`,
        lastmod: m.updated_at.slice(0, 10),
        priority: '0.7',
      });
    }

    const publishedUpdates = db
      .prepare("SELECT slug, updated_at FROM daily_updates WHERE status = 'published' ORDER BY update_date DESC")
      .all() as Array<{ slug: string; updated_at: string }>;
    for (const u of publishedUpdates) {
      urls.push({
        loc: `${baseUrl}/updates/${encodeURIComponent(u.slug)}/`,
        lastmod: u.updated_at.slice(0, 10),
        priority: '0.7',
      });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${
        u.lastmod ? `\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : ''
      }\n    <priority>${u.priority}</priority>\n  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // Confined uploaded image serving (JPEG, PNG, WebP only)
  app.get('/uploads/:filename', (req, res) => {
    const rawName = Array.isArray(req.params.filename)
      ? req.params.filename[0]
      : req.params.filename;
    const resolved = resolveConfinedPath(uploadsDir, rawName);
    if (!resolved || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    };
    const contentType = mimeMap[ext];
    if (!contentType) {
      res.status(403).json({ error: 'Unsupported media type.' });
      return;
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // =========================================================================
  // AUTH ROUTES (Single Administrator — Public Registration Disabled)
  // =========================================================================
  app.get('/api/auth/status', (req, res) => {
    pruneExpiredSessions();
    const envOverride = hasEnvAdminOverride();
    const dbAdmin = getDbAdminRow();
    const needsSetup = !envOverride && !dbAdmin;
    const session = lookupSession(req);

    res.json({
      needs_setup: needsSetup,
      env_override: envOverride,
      suggested_username: envOverride
        ? getEnvAdminUsername()
        : dbAdmin?.username || SUGGESTED_ADMIN_USERNAME,
      authenticated: Boolean(session),
      username: session?.username || null,
    });
  });

  // One-time atomic first-run administrator setup
  app.post('/api/auth/setup', (req, res) => {
    const ip = getClientIp(req);
    const rate = setupLimiter.check(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many setup attempts. Please wait ${rate.retryAfterSec} seconds.`,
      });
      return;
    }
    setupLimiter.record(ip);

    if (hasEnvAdminOverride()) {
      res.status(403).json({
        error: 'Administrator credentials are managed via server environment variables.',
      });
      return;
    }

    const username = cleanText(req.body?.username, 64).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirm_password === 'string' ? req.body.confirm_password : '';

    if (!/^[a-z0-9._-]{3,50}$/.test(username)) {
      res.status(400).json({
        error:
          'Username must be 3–50 characters using letters, numbers, dots, hyphens, or underscores.',
      });
      return;
    }

    const pwError = validateStrongPassword(password);
    if (pwError) {
      res.status(400).json({ error: pwError });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const { raw, hash } = generateSessionToken();
    const expiresAt = Date.now() + SESSION_TTL_MS;

    try {
      const claimTx = db.transaction(() => {
        const existing = db.prepare('SELECT id FROM admin_account WHERE id = 1').get();
        if (existing) {
          return false;
        }
        db.prepare(
          'INSERT INTO admin_account (id, username, password_hash) VALUES (1, ?, ?)'
        ).run(username, passwordHash);
        db.prepare(
          'INSERT INTO admin_sessions (token_hash, username, expires_at) VALUES (?, ?, ?)'
        ).run(hash, username, expiresAt);
        return true;
      });

      const created = claimTx();
      if (!created) {
        res.status(403).json({
          error: 'Public registration is disabled. The administrator account is already configured.',
        });
        return;
      }

      res.status(201).json({
        token: raw,
        username,
        expires_at: expiresAt,
      });
    } catch {
      res.status(403).json({
        error: 'Public registration is disabled. The administrator account is already configured.',
      });
    }
  });

  // Explicitly disable any registration attempt
  app.all('/api/auth/register', (_req, res) => {
    res.status(403).json({ error: 'Public registration is disabled.' });
  });

  app.post('/api/auth/login', (req, res) => {
    pruneExpiredSessions();
    const ip = getClientIp(req);
    const username = cleanText(req.body?.username, 64).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const key = `${ip}:${username || 'anon'}`;

    const rate = loginLimiter.check(key);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed sign-in attempts. Please wait ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`,
      });
      return;
    }

    if (!username || !password) {
      loginLimiter.record(key);
      res.status(400).json({ error: 'Please enter both username and password.' });
      return;
    }

    let valid = false;
    let resolvedUsername = username;

    if (hasEnvAdminOverride()) {
      const expectedUser = getEnvAdminUsername();
      const expectedPass = process.env.ADMIN_PASSWORD!.trim();
      const userOk = timingSafeStringEqual(username, expectedUser);
      const passOk = timingSafeStringEqual(password, expectedPass);
      valid = userOk && passOk;
      resolvedUsername = expectedUser;
    } else {
      const adminRow = getDbAdminRow();
      if (!adminRow) {
        res.status(409).json({
          error: 'First-time setup is required before signing in.',
          needs_setup: true,
        });
        return;
      }
      const userOk = timingSafeStringEqual(username, adminRow.username.toLowerCase());
      const passOk = verifyPassword(password, adminRow.password_hash);
      valid = userOk && passOk;
      resolvedUsername = adminRow.username;
    }

    if (!valid) {
      loginLimiter.record(key);
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    loginLimiter.reset(key);
    const { raw, hash } = generateSessionToken();
    const expiresAt = Date.now() + SESSION_TTL_MS;
    db.prepare(
      'INSERT INTO admin_sessions (token_hash, username, expires_at) VALUES (?, ?, ?)'
    ).run(hash, resolvedUsername, expiresAt);

    res.json({
      token: raw,
      username: resolvedUsername,
      expires_at: expiresAt,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const raw = extractBearerToken(req);
    if (raw) {
      db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashToken(raw));
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/logout-all', requireAdmin, (_req: AuthedRequest, res) => {
    db.prepare('DELETE FROM admin_sessions').run();
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', requireAdmin, (req: AuthedRequest, res) => {
    if (hasEnvAdminOverride()) {
      res.status(400).json({
        error:
          'Password is currently overridden by the server ADMIN_PASSWORD environment variable. Update it in your server secrets.',
      });
      return;
    }
    const currentPassword =
      typeof req.body?.current_password === 'string' ? req.body.current_password : '';
    const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';
    const confirmPassword =
      typeof req.body?.confirm_password === 'string' ? req.body.confirm_password : '';

    const adminRow = getDbAdminRow();
    if (!adminRow || !verifyPassword(currentPassword, adminRow.password_hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const pwErr = validateStrongPassword(newPassword);
    if (pwErr) {
      res.status(400).json({ error: pwErr });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New passwords do not match.' });
      return;
    }

    const newHash = hashPassword(newPassword);
    db.prepare(
      "UPDATE admin_account SET password_hash = ?, updated_at = datetime('now') WHERE id = 1"
    ).run(newHash);

    // Revoke other sessions while preserving current one
    if (req.sessionTokenHash) {
      db.prepare('DELETE FROM admin_sessions WHERE token_hash != ?').run(req.sessionTokenHash);
    }

    res.json({ ok: true, message: 'Password updated successfully. Other sessions were signed out.' });
  });

  // =========================================================================
  // PUBLIC READ-ONLY API (Strict separation: ONLY published items & safe settings)
  // =========================================================================
  app.get('/api/public/site', (_req, res) => {
    res.json({
      settings: getPublicSettings(),
      profile: getPublicProfile(),
    });
  });

  app.get('/api/public/home', (_req, res) => {
    const latestMessages = db
      .prepare(
        `SELECT * FROM video_messages
         WHERE status = 'published'
         ORDER BY published_date DESC, id DESC
         LIMIT 3`
      )
      .all();
    const latestUpdates = db
      .prepare(
        `SELECT * FROM daily_updates
         WHERE status = 'published'
         ORDER BY update_date DESC, id DESC
         LIMIT 3`
      )
      .all();
    const latestPhotos = db
      .prepare(
        `SELECT * FROM photos
         WHERE status = 'published'
         ORDER BY photo_date DESC, id DESC
         LIMIT 6`
      )
      .all();
    const upcomingEvents = db
      .prepare(
        `SELECT * FROM ministry_events
         WHERE status = 'published' AND event_state = 'upcoming'
         ORDER BY event_date ASC, id ASC
         LIMIT 3`
      )
      .all();

    res.json({
      settings: getPublicSettings(),
      profile: getPublicProfile(),
      latest_messages: latestMessages,
      latest_updates: latestUpdates,
      latest_photos: latestPhotos,
      upcoming_events: upcomingEvents,
    });
  });

  app.get('/api/public/messages', (req, res) => {
    const category = cleanText(req.query.category, 40);
    if (category && category !== 'All') {
      const rows = db
        .prepare(
          `SELECT * FROM video_messages
           WHERE status = 'published' AND category = ?
           ORDER BY published_date DESC, id DESC`
        )
        .all(category);
      res.json({ items: rows });
      return;
    }
    const rows = db
      .prepare(
        `SELECT * FROM video_messages
         WHERE status = 'published'
         ORDER BY published_date DESC, id DESC`
      )
      .all();
    res.json({ items: rows });
  });

  app.get('/api/public/messages/:slug', (req, res) => {
    const slug = cleanText(req.params.slug, 100);
    const row = db
      .prepare("SELECT * FROM video_messages WHERE slug = ? AND status = 'published'")
      .get(slug);
    if (!row) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ item: row });
  });

  app.get('/api/public/photos', (req, res) => {
    const category = cleanText(req.query.category, 40);
    if (category && category !== 'All') {
      const rows = db
        .prepare(
          `SELECT * FROM photos
           WHERE status = 'published' AND category = ?
           ORDER BY photo_date DESC, id DESC`
        )
        .all(category);
      res.json({ items: rows });
      return;
    }
    const rows = db
      .prepare(
        `SELECT * FROM photos
         WHERE status = 'published'
         ORDER BY photo_date DESC, id DESC`
      )
      .all();
    res.json({ items: rows });
  });

  app.get('/api/public/updates', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT * FROM daily_updates
         WHERE status = 'published'
         ORDER BY update_date DESC, id DESC`
      )
      .all();
    res.json({ items: rows });
  });

  app.get('/api/public/updates/:slug', (req, res) => {
    const slug = cleanText(req.params.slug, 100);
    const row = db
      .prepare("SELECT * FROM daily_updates WHERE slug = ? AND status = 'published'")
      .get(slug);
    if (!row) {
      res.status(404).json({ error: 'Update not found.' });
      return;
    }
    res.json({ item: row });
  });

  app.get('/api/public/events', (req, res) => {
    const state = cleanText(req.query.state, 20);
    if (state === 'upcoming' || state === 'completed' || state === 'cancelled') {
      const rows = db
        .prepare(
          `SELECT * FROM ministry_events
           WHERE status = 'published' AND event_state = ?
           ORDER BY event_date ${state === 'upcoming' ? 'ASC' : 'DESC'}, id DESC`
        )
        .all(state);
      res.json({ items: rows });
      return;
    }
    const rows = db
      .prepare(
        `SELECT * FROM ministry_events
         WHERE status = 'published'
         ORDER BY
           CASE event_state WHEN 'upcoming' THEN 0 WHEN 'completed' THEN 1 ELSE 2 END,
           event_date DESC, id DESC`
      )
      .all();
    res.json({ items: rows });
  });

  app.get('/api/public/help-updates', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT * FROM help_service_updates
         WHERE status = 'published'
         ORDER BY activity_date DESC, id DESC`
      )
      .all();
    res.json({ items: rows });
  });

  // =========================================================================
  // PUBLIC PRIVATE-SUBMISSION FORMS (Write-only — NEVER readable publicly)
  // =========================================================================
  function guardPublicForm(req: Request, res: Response, formKey: string): boolean {
    const ip = getClientIp(req);
    const rate = formLimiter.check(`${formKey}:${ip}`);
    if (!rate.allowed) {
      res.status(429).json({
        error: 'You have sent several requests recently. Please try again in a few minutes.',
      });
      return false;
    }
    // Honeypot spam check
    const honeypot = typeof req.body?.website_url === 'string' ? req.body.website_url.trim() : '';
    if (honeypot.length > 0) {
      res.status(400).json({ error: 'Unable to submit form.' });
      return false;
    }
    formLimiter.record(`${formKey}:${ip}`);
    return true;
  }

  app.post('/api/public/prayer-requests', (req, res) => {
    if (!guardPublicForm(req, res, 'prayer')) return;
    const name = cleanText(req.body?.name, 120);
    const contactInfo = cleanText(req.body?.contact_info, 160);
    const message = cleanText(req.body?.message, 4000);
    const consent = req.body?.consent === true;

    if (!message || message.length < 5) {
      res.status(400).json({ error: 'Please write your prayer request message.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please confirm your privacy consent before submitting.' });
      return;
    }

    db.prepare(
      `INSERT INTO prayer_requests (name, contact_info, message, consent, workflow_status)
       VALUES (?, ?, ?, 1, 'new')`
    ).run(name, contactInfo, message);

    res.status(201).json({
      ok: true,
      message:
        'Your prayer request has been received privately and stored securely for Pastor Mushtaq Afzal Bhatti. It will never be displayed publicly.',
    });
  });

  app.post('/api/public/invitations', (req, res) => {
    if (!guardPublicForm(req, res, 'invite')) return;
    const requesterName = cleanText(req.body?.requester_name, 120);
    const organization = cleanText(req.body?.organization, 160);
    const contactNumber = cleanText(req.body?.contact_number, 60);
    const email = cleanText(req.body?.email, 160);
    const city = cleanText(req.body?.city, 120);
    const venue = cleanText(req.body?.venue, 240);
    const requestedService = cleanText(req.body?.requested_service, 120);
    const preferredDate = cleanText(req.body?.preferred_date, 20);
    const preferredTime = cleanText(req.body?.preferred_time, 40);
    const additionalMessage = cleanText(req.body?.additional_message, 4000);
    const consent = req.body?.consent === true;

    if (!requesterName) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!contactNumber || contactNumber.length < 7) {
      res.status(400).json({ error: 'Please enter a valid contact phone number.' });
      return;
    }
    if (email && !isValidEmailFormat(email)) {
      res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
      return;
    }
    if (!city) {
      res.status(400).json({ error: 'Please enter the city.' });
      return;
    }
    if (!venue) {
      res.status(400).json({ error: 'Please enter the venue or location details.' });
      return;
    }
    if (!INVITATION_SERVICES.includes(requestedService)) {
      res.status(400).json({ error: 'Please choose a requested ministry service.' });
      return;
    }
    if (!isValidIsoDate(preferredDate)) {
      res.status(400).json({ error: 'Please choose a valid preferred date.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please confirm your privacy consent before submitting.' });
      return;
    }

    db.prepare(
      `INSERT INTO pastor_invitations (
        requester_name, organization, contact_number, email, city, venue,
        requested_service, preferred_date, preferred_time, additional_message,
        consent, workflow_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'new')`
    ).run(
      requesterName,
      organization,
      contactNumber,
      email,
      city,
      venue,
      requestedService,
      preferredDate,
      preferredTime,
      additionalMessage
    );

    res.status(201).json({
      ok: true,
      message:
        'Thank you. Your invitation has been saved privately for Pastor Mushtaq Afzal Bhatti to review. Submitting an invitation does not automatically confirm availability.',
    });
  });

  app.post('/api/public/contact', (req, res) => {
    if (!guardPublicForm(req, res, 'contact')) return;
    const name = cleanText(req.body?.name, 120);
    const contactInfo = cleanText(req.body?.contact_info, 160);
    const subject = cleanText(req.body?.subject, 160);
    const message = cleanText(req.body?.message, 4000);
    const consent = req.body?.consent === true;

    if (!name) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!contactInfo || contactInfo.length < 5) {
      res.status(400).json({ error: 'Please provide a phone number or email address.' });
      return;
    }
    if (!subject) {
      res.status(400).json({ error: 'Please enter a subject.' });
      return;
    }
    if (!message || message.length < 5) {
      res.status(400).json({ error: 'Please enter your message.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please confirm your privacy consent before submitting.' });
      return;
    }

    db.prepare(
      `INSERT INTO contact_messages (name, contact_info, subject, message, consent, workflow_status)
       VALUES (?, ?, ?, ?, 1, 'new')`
    ).run(name, contactInfo, subject, message);

    res.status(201).json({
      ok: true,
      message: 'Your message has been saved privately for Pastor Mushtaq Afzal Bhatti to review.',
    });
  });

  app.post('/api/public/help-inquiries', (req, res) => {
    if (!guardPublicForm(req, res, 'help')) return;
    const name = cleanText(req.body?.name, 120);
    const contactInfo = cleanText(req.body?.contact_info, 160);
    const city = cleanText(req.body?.city, 120);
    const message = cleanText(req.body?.message, 4000);
    const consent = req.body?.consent === true;

    if (!name) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!contactInfo || contactInfo.length < 5) {
      res.status(400).json({ error: 'Please provide a phone number or email address.' });
      return;
    }
    if (!message || message.length < 5) {
      res.status(400).json({ error: 'Please share a brief note about your inquiry.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please confirm your privacy consent before submitting.' });
      return;
    }

    db.prepare(
      `INSERT INTO help_inquiries (name, contact_info, city, message, consent, workflow_status)
       VALUES (?, ?, ?, ?, 1, 'new')`
    ).run(name, contactInfo, city, message);

    res.status(201).json({
      ok: true,
      message:
        'Your inquiry has been saved privately for review. Please note that the ministry cannot guarantee financial assistance or specific services.',
    });
  });

  // Optional Browser Push Notification subscription
  app.post('/api/public/push/subscribe', (req, res) => {
    if (!isPushConfigured()) {
      res.status(503).json({
        error: 'Push notifications are not configured on this server yet.',
      });
      return;
    }
    const endpoint = cleanText(req.body?.endpoint, 1000);
    const p256dh = cleanText(req.body?.keys?.p256dh, 500);
    const authKey = cleanText(req.body?.keys?.auth, 500);
    if (!endpoint.startsWith('https://') || !p256dh || !authKey) {
      res.status(400).json({ error: 'Invalid push subscription payload.' });
      return;
    }
    db.prepare(
      `INSERT INTO notification_subscriptions (endpoint, p256dh, auth_key)
       VALUES (?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth_key = excluded.auth_key`
    ).run(endpoint, p256dh, authKey);

    res.status(201).json({ ok: true });
  });

  app.post('/api/public/push/unsubscribe', (req, res) => {
    const endpoint = cleanText(req.body?.endpoint, 1000);
    if (endpoint) {
      db.prepare('DELETE FROM notification_subscriptions WHERE endpoint = ?').run(endpoint);
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // PROTECTED SINGLE-ADMIN ROUTES (Strictly gated by requireAdmin)
  // =========================================================================
  const admin = express.Router();
  admin.use(requireAdmin);

  admin.get('/overview', (_req, res) => {
    const count = (sql: string) =>
      Number((db.prepare(sql).get() as { c: number } | undefined)?.c || 0);

    res.json({
      published_messages: count("SELECT COUNT(*) as c FROM video_messages WHERE status = 'published'"),
      draft_messages: count("SELECT COUNT(*) as c FROM video_messages WHERE status = 'draft'"),
      published_photos: count("SELECT COUNT(*) as c FROM photos WHERE status = 'published'"),
      draft_photos: count("SELECT COUNT(*) as c FROM photos WHERE status = 'draft'"),
      published_updates: count("SELECT COUNT(*) as c FROM daily_updates WHERE status = 'published'"),
      draft_updates: count("SELECT COUNT(*) as c FROM daily_updates WHERE status = 'draft'"),
      upcoming_events: count(
        "SELECT COUNT(*) as c FROM ministry_events WHERE status = 'published' AND event_state = 'upcoming'"
      ),
      total_events: count('SELECT COUNT(*) as c FROM ministry_events'),
      published_help_updates: count(
        "SELECT COUNT(*) as c FROM help_service_updates WHERE status = 'published'"
      ),
      new_prayer_requests: count(
        "SELECT COUNT(*) as c FROM prayer_requests WHERE workflow_status = 'new'"
      ),
      total_prayer_requests: count('SELECT COUNT(*) as c FROM prayer_requests'),
      new_invitations: count(
        "SELECT COUNT(*) as c FROM pastor_invitations WHERE workflow_status = 'new'"
      ),
      total_invitations: count('SELECT COUNT(*) as c FROM pastor_invitations'),
      new_contact_messages: count(
        "SELECT COUNT(*) as c FROM contact_messages WHERE workflow_status = 'new'"
      ),
      total_contact_messages: count('SELECT COUNT(*) as c FROM contact_messages'),
      new_help_inquiries: count(
        "SELECT COUNT(*) as c FROM help_inquiries WHERE workflow_status = 'new'"
      ),
      total_help_inquiries: count('SELECT COUNT(*) as c FROM help_inquiries'),
      push_subscriptions: count('SELECT COUNT(*) as c FROM notification_subscriptions'),
      push_configured: isPushConfigured(),
      persistent_media_storage: isPersistentMediaConfigured(),
      gcs_bucket_name: process.env.GCS_BUCKET_NAME?.trim() || '',
    });
  });

  // Safe image upload (JPEG, PNG, WebP verified by magic bytes + MIME + extension)
  admin.post('/upload/image', (req, res) => {
    imageUpload.single('file')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'Image exceeds the maximum allowed size of 5 MB.' });
          return;
        }
        res.status(400).json({ error: 'Upload failed. Please try a valid JPEG, PNG, or WebP image.' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'No image file was provided.' });
        return;
      }

      const detected = detectImageTypeFromBuffer(
        req.file.buffer,
        req.file.mimetype,
        req.file.originalname
      );
      if (!detected) {
        res.status(400).json({
          error:
            'Only real JPEG, PNG, and WebP images are accepted. The file signature, extension, and MIME type must match.',
        });
        return;
      }

      const filename = `${Date.now()}-${crypto.randomUUID()}${detected.ext}`;
      const targetPath = resolveConfinedPath(uploadsDir, filename);
      if (!targetPath) {
        res.status(500).json({ error: 'Could not resolve safe upload path.' });
        return;
      }

      try {
        fs.writeFileSync(targetPath, req.file.buffer, { flag: 'wx' });
        res.status(201).json({
          url: `/uploads/${filename}`,
          mime: detected.mime,
          size: req.file.size,
          persistent: isPersistentMediaConfigured(),
        });
      } catch {
        res.status(500).json({ error: 'Failed to save uploaded image.' });
      }
    });
  });

  // Direct video uploads blocked unless persistent object storage is explicitly configured
  admin.post('/upload/video', (_req, res) => {
    if (!isPersistentMediaConfigured()) {
      res.status(400).json({
        error:
          'Direct video upload is disabled because persistent object storage (such as Google Cloud Storage) is not configured in this environment. Please embed a YouTube video URL instead.',
      });
      return;
    }
    res.status(501).json({
      error:
        'Connect your Google Cloud Storage signed-upload handler before accepting direct video uploads. YouTube URL embedding is ready to use now.',
    });
  });

  // --- Messages & Videos CRUD ---
  admin.get('/messages', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM video_messages ORDER BY published_date DESC, id DESC')
      .all();
    res.json({ items });
  });

  admin.post('/messages', (req, res) => {
    const title = cleanText(req.body?.title, 180);
    const description = cleanText(req.body?.description, 5000);
    const publishedDate = cleanText(req.body?.published_date, 20);
    const bibleReference = cleanText(req.body?.bible_reference, 120);
    const category = cleanText(req.body?.category, 40) as MessageCategory;
    const youtubeUrl = cleanText(req.body?.youtube_url, 500);
    const thumbnailUrl = cleanText(req.body?.thumbnail_url, 500);
    const status = parseStatus(req.body?.status, 'draft');

    if (!title) {
      res.status(400).json({ error: 'Title is required.' });
      return;
    }
    if (!isValidIsoDate(publishedDate)) {
      res.status(400).json({ error: 'Please select a valid publication date.' });
      return;
    }
    if (!MESSAGE_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid message category.' });
      return;
    }
    let youtubeId = '';
    let videoSource: 'youtube' | 'none' = 'none';
    if (youtubeUrl) {
      const parsedId = parseYouTubeVideoId(youtubeUrl);
      if (!parsedId) {
        res.status(400).json({
          error: 'Please enter a valid YouTube video URL (youtube.com or youtu.be) or leave it blank.',
        });
        return;
      }
      youtubeId = parsedId;
      videoSource = 'youtube';
    }
    if (thumbnailUrl && !isValidSafeImageUrl(thumbnailUrl)) {
      res.status(400).json({ error: 'Thumbnail must be an uploaded ministry image.' });
      return;
    }

    const slug = ensureUniqueSlug('video_messages', createSlug(title));
    const info = db
      .prepare(
        `INSERT INTO video_messages (
          slug, title, description, published_date, bible_reference, category,
          video_source, youtube_url, youtube_id, video_file_url, thumbnail_url, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
      )
      .run(
        slug,
        title,
        description,
        publishedDate,
        bibleReference,
        category,
        videoSource,
        youtubeUrl,
        youtubeId,
        thumbnailUrl,
        status
      );

    const created = db
      .prepare('SELECT * FROM video_messages WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    res.status(201).json({ item: created });
  });

  admin.put('/messages/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const existing = db.prepare('SELECT * FROM video_messages WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    const title = cleanText(req.body?.title, 180);
    const description = cleanText(req.body?.description, 5000);
    const publishedDate = cleanText(req.body?.published_date, 20);
    const bibleReference = cleanText(req.body?.bible_reference, 120);
    const category = cleanText(req.body?.category, 40) as MessageCategory;
    const youtubeUrl = cleanText(req.body?.youtube_url, 500);
    const thumbnailUrl = cleanText(req.body?.thumbnail_url, 500);
    const status = parseStatus(req.body?.status, 'draft');

    if (!title) {
      res.status(400).json({ error: 'Title is required.' });
      return;
    }
    if (!isValidIsoDate(publishedDate)) {
      res.status(400).json({ error: 'Please select a valid publication date.' });
      return;
    }
    if (!MESSAGE_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid message category.' });
      return;
    }
    let youtubeId = '';
    let videoSource: 'youtube' | 'none' = 'none';
    if (youtubeUrl) {
      const parsedId = parseYouTubeVideoId(youtubeUrl);
      if (!parsedId) {
        res.status(400).json({ error: 'Please enter a valid YouTube video URL or leave it blank.' });
        return;
      }
      youtubeId = parsedId;
      videoSource = 'youtube';
    }
    if (thumbnailUrl && !isValidSafeImageUrl(thumbnailUrl)) {
      res.status(400).json({ error: 'Thumbnail must be an uploaded ministry image.' });
      return;
    }

    const slug = ensureUniqueSlug('video_messages', createSlug(title), id);
    db.prepare(
      `UPDATE video_messages SET
        slug = ?, title = ?, description = ?, published_date = ?, bible_reference = ?,
        category = ?, video_source = ?, youtube_url = ?, youtube_id = ?, thumbnail_url = ?,
        status = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      slug,
      title,
      description,
      publishedDate,
      bibleReference,
      category,
      videoSource,
      youtubeUrl,
      youtubeId,
      thumbnailUrl,
      status,
      id
    );

    const updated = db.prepare('SELECT * FROM video_messages WHERE id = ?').get(id);
    res.json({ item: updated });
  });

  admin.patch('/messages/:id/status', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const status = parseStatus(req.body?.status);
    const info = db
      .prepare("UPDATE video_messages SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM video_messages WHERE id = ?').get(id) });
  });

  admin.delete('/messages/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM video_messages WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Photos CRUD ---
  admin.get('/photos', (_req, res) => {
    const items = db.prepare('SELECT * FROM photos ORDER BY photo_date DESC, id DESC').all();
    res.json({ items });
  });

  admin.post('/photos', (req, res) => {
    const imageUrl = cleanText(req.body?.image_url, 500);
    const caption = cleanText(req.body?.caption, 300);
    const photoDate = cleanText(req.body?.photo_date, 20);
    const location = cleanText(req.body?.location, 160);
    const category = cleanText(req.body?.category, 60) || 'Ministry';
    const altText = cleanText(req.body?.alt_text, 240);
    const status = parseStatus(req.body?.status, 'draft');

    if (!imageUrl || !isValidSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Please upload a valid photograph (JPEG, PNG, or WebP).' });
      return;
    }
    if (!isValidIsoDate(photoDate)) {
      res.status(400).json({ error: 'Please choose a valid photo date.' });
      return;
    }
    if (!altText) {
      res.status(400).json({ error: 'Descriptive alt text is required for accessibility.' });
      return;
    }

    const info = db
      .prepare(
        `INSERT INTO photos (image_url, caption, photo_date, location, category, alt_text, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(imageUrl, caption, photoDate, location, category, altText, status);

    res.status(201).json({
      item: db.prepare('SELECT * FROM photos WHERE id = ?').get(Number(info.lastInsertRowid)),
    });
  });

  admin.put('/photos/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const imageUrl = cleanText(req.body?.image_url, 500);
    const caption = cleanText(req.body?.caption, 300);
    const photoDate = cleanText(req.body?.photo_date, 20);
    const location = cleanText(req.body?.location, 160);
    const category = cleanText(req.body?.category, 60) || 'Ministry';
    const altText = cleanText(req.body?.alt_text, 240);
    const status = parseStatus(req.body?.status, 'draft');

    if (!imageUrl || !isValidSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Please upload a valid photograph.' });
      return;
    }
    if (!isValidIsoDate(photoDate)) {
      res.status(400).json({ error: 'Please choose a valid photo date.' });
      return;
    }
    if (!altText) {
      res.status(400).json({ error: 'Descriptive alt text is required.' });
      return;
    }

    const info = db
      .prepare(
        `UPDATE photos SET
          image_url = ?, caption = ?, photo_date = ?, location = ?,
          category = ?, alt_text = ?, status = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(imageUrl, caption, photoDate, location, category, altText, status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM photos WHERE id = ?').get(id) });
  });

  admin.patch('/photos/:id/status', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const status = parseStatus(req.body?.status);
    const info = db
      .prepare("UPDATE photos SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM photos WHERE id = ?').get(id) });
  });

  admin.delete('/photos/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM photos WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Daily Updates CRUD ---
  admin.get('/updates', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM daily_updates ORDER BY update_date DESC, id DESC')
      .all();
    res.json({ items });
  });

  admin.post('/updates', (req, res) => {
    const title = cleanText(req.body?.title, 180);
    const content = cleanText(req.body?.content, 10000);
    const updateDate = cleanText(req.body?.update_date, 20);
    const photoUrl = cleanText(req.body?.photo_url, 500);
    const photoAlt = cleanText(req.body?.photo_alt, 240);
    const status = parseStatus(req.body?.status, 'draft');

    if (!title) {
      res.status(400).json({ error: 'Title is required.' });
      return;
    }
    if (!content) {
      res.status(400).json({ error: 'Update content is required.' });
      return;
    }
    if (!isValidIsoDate(updateDate)) {
      res.status(400).json({ error: 'Please select a valid update date.' });
      return;
    }
    if (photoUrl && !isValidSafeImageUrl(photoUrl)) {
      res.status(400).json({ error: 'Photo must be an uploaded ministry image.' });
      return;
    }

    const slug = ensureUniqueSlug('daily_updates', createSlug(title));
    const info = db
      .prepare(
        `INSERT INTO daily_updates (slug, title, content, update_date, photo_url, photo_alt, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(slug, title, content, updateDate, photoUrl, photoAlt, status);

    res.status(201).json({
      item: db.prepare('SELECT * FROM daily_updates WHERE id = ?').get(Number(info.lastInsertRowid)),
    });
  });

  admin.put('/updates/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const title = cleanText(req.body?.title, 180);
    const content = cleanText(req.body?.content, 10000);
    const updateDate = cleanText(req.body?.update_date, 20);
    const photoUrl = cleanText(req.body?.photo_url, 500);
    const photoAlt = cleanText(req.body?.photo_alt, 240);
    const status = parseStatus(req.body?.status, 'draft');

    if (!title || !content || !isValidIsoDate(updateDate)) {
      res.status(400).json({ error: 'Title, content, and a valid date are required.' });
      return;
    }
    if (photoUrl && !isValidSafeImageUrl(photoUrl)) {
      res.status(400).json({ error: 'Photo must be an uploaded ministry image.' });
      return;
    }

    const slug = ensureUniqueSlug('daily_updates', createSlug(title), id);
    const info = db
      .prepare(
        `UPDATE daily_updates SET
          slug = ?, title = ?, content = ?, update_date = ?,
          photo_url = ?, photo_alt = ?, status = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(slug, title, content, updateDate, photoUrl, photoAlt, status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Update not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM daily_updates WHERE id = ?').get(id) });
  });

  admin.patch('/updates/:id/status', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const status = parseStatus(req.body?.status);
    const info = db
      .prepare("UPDATE daily_updates SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Update not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM daily_updates WHERE id = ?').get(id) });
  });

  admin.delete('/updates/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM daily_updates WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Update not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Events CRUD ---
  admin.get('/events', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM ministry_events ORDER BY event_date DESC, id DESC')
      .all();
    res.json({ items });
  });

  admin.post('/events', (req, res) => {
    const title = cleanText(req.body?.title, 180);
    const description = cleanText(req.body?.description, 5000);
    const eventDate = cleanText(req.body?.event_date, 20);
    const eventTime = cleanText(req.body?.event_time, 60);
    const location = cleanText(req.body?.location, 200);
    const hostOrganizer = cleanText(req.body?.host_organizer, 180);
    const eventType = cleanText(req.body?.event_type, 60) as EventType;
    const rawState = cleanText(req.body?.event_state, 20);
    const eventState: EventState =
      rawState === 'completed' || rawState === 'cancelled' ? rawState : 'upcoming';
    const status = parseStatus(req.body?.status, 'draft');

    if (!title || !location || !isValidIsoDate(eventDate)) {
      res.status(400).json({ error: 'Title, city/location, and a valid date are required.' });
      return;
    }
    if (!EVENT_TYPES.includes(eventType)) {
      res.status(400).json({ error: 'Please select a valid event type.' });
      return;
    }

    const slug = ensureUniqueSlug('ministry_events', createSlug(title));
    const info = db
      .prepare(
        `INSERT INTO ministry_events (
          slug, title, description, event_date, event_time, location,
          host_organizer, event_type, event_state, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        title,
        description,
        eventDate,
        eventTime,
        location,
        hostOrganizer,
        eventType,
        eventState,
        status
      );

    res.status(201).json({
      item: db.prepare('SELECT * FROM ministry_events WHERE id = ?').get(Number(info.lastInsertRowid)),
    });
  });

  admin.put('/events/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const title = cleanText(req.body?.title, 180);
    const description = cleanText(req.body?.description, 5000);
    const eventDate = cleanText(req.body?.event_date, 20);
    const eventTime = cleanText(req.body?.event_time, 60);
    const location = cleanText(req.body?.location, 200);
    const hostOrganizer = cleanText(req.body?.host_organizer, 180);
    const eventType = cleanText(req.body?.event_type, 60) as EventType;
    const rawState = cleanText(req.body?.event_state, 20);
    const eventState: EventState =
      rawState === 'completed' || rawState === 'cancelled' ? rawState : 'upcoming';
    const status = parseStatus(req.body?.status, 'draft');

    if (!title || !location || !isValidIsoDate(eventDate) || !EVENT_TYPES.includes(eventType)) {
      res.status(400).json({ error: 'Please complete all required event fields.' });
      return;
    }

    const slug = ensureUniqueSlug('ministry_events', createSlug(title), id);
    const info = db
      .prepare(
        `UPDATE ministry_events SET
          slug = ?, title = ?, description = ?, event_date = ?, event_time = ?,
          location = ?, host_organizer = ?, event_type = ?, event_state = ?,
          status = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(
        slug,
        title,
        description,
        eventDate,
        eventTime,
        location,
        hostOrganizer,
        eventType,
        eventState,
        status,
        id
      );
    if (info.changes === 0) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM ministry_events WHERE id = ?').get(id) });
  });

  admin.patch('/events/:id/status', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const status = parseStatus(req.body?.status);
    const info = db
      .prepare("UPDATE ministry_events SET status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM ministry_events WHERE id = ?').get(id) });
  });

  admin.delete('/events/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM ministry_events WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Help & Community Service Updates CRUD ---
  admin.get('/help-updates', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM help_service_updates ORDER BY activity_date DESC, id DESC')
      .all();
    res.json({ items });
  });

  admin.post('/help-updates', (req, res) => {
    const title = cleanText(req.body?.title, 180);
    const content = cleanText(req.body?.content, 10000);
    const activityDate = cleanText(req.body?.activity_date, 20);
    const location = cleanText(req.body?.location, 180);
    const photoUrl = cleanText(req.body?.photo_url, 500);
    const photoAlt = cleanText(req.body?.photo_alt, 240);
    const status = parseStatus(req.body?.status, 'draft');

    if (!title || !content || !isValidIsoDate(activityDate)) {
      res.status(400).json({ error: 'Title, content, and a valid date are required.' });
      return;
    }
    if (photoUrl && !isValidSafeImageUrl(photoUrl)) {
      res.status(400).json({ error: 'Photo must be an uploaded ministry image.' });
      return;
    }

    const slug = ensureUniqueSlug('help_service_updates', createSlug(title));
    const info = db
      .prepare(
        `INSERT INTO help_service_updates (
          slug, title, content, activity_date, location, photo_url, photo_alt, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(slug, title, content, activityDate, location, photoUrl, photoAlt, status);

    res.status(201).json({
      item: db
        .prepare('SELECT * FROM help_service_updates WHERE id = ?')
        .get(Number(info.lastInsertRowid)),
    });
  });

  admin.put('/help-updates/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const title = cleanText(req.body?.title, 180);
    const content = cleanText(req.body?.content, 10000);
    const activityDate = cleanText(req.body?.activity_date, 20);
    const location = cleanText(req.body?.location, 180);
    const photoUrl = cleanText(req.body?.photo_url, 500);
    const photoAlt = cleanText(req.body?.photo_alt, 240);
    const status = parseStatus(req.body?.status, 'draft');

    if (!title || !content || !isValidIsoDate(activityDate)) {
      res.status(400).json({ error: 'Title, content, and a valid date are required.' });
      return;
    }
    if (photoUrl && !isValidSafeImageUrl(photoUrl)) {
      res.status(400).json({ error: 'Photo must be an uploaded ministry image.' });
      return;
    }

    const slug = ensureUniqueSlug('help_service_updates', createSlug(title), id);
    const info = db
      .prepare(
        `UPDATE help_service_updates SET
          slug = ?, title = ?, content = ?, activity_date = ?, location = ?,
          photo_url = ?, photo_alt = ?, status = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(slug, title, content, activityDate, location, photoUrl, photoAlt, status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Service update not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM help_service_updates WHERE id = ?').get(id) });
  });

  admin.patch('/help-updates/:id/status', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const status = parseStatus(req.body?.status);
    const info = db
      .prepare(
        "UPDATE help_service_updates SET status = ?, updated_at = datetime('now') WHERE id = ?"
      )
      .run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Service update not found.' });
      return;
    }
    res.json({ item: db.prepare('SELECT * FROM help_service_updates WHERE id = ?').get(id) });
  });

  admin.delete('/help-updates/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM help_service_updates WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Service update not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Private Prayer Requests (Admin Only) ---
  admin.get('/prayer-requests', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM prayer_requests ORDER BY created_at DESC, id DESC')
      .all()
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return { ...row, consent: Boolean(row.consent) };
      });
    res.json({ items });
  });

  admin.patch('/prayer-requests/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const rawStatus = cleanText(req.body?.workflow_status, 20);
    const allowed: RequestStatus[] = ['new', 'in_progress', 'completed'];
    if (!allowed.includes(rawStatus as RequestStatus)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const adminNotes = cleanText(req.body?.admin_notes, 4000);
    const info = db
      .prepare(
        `UPDATE prayer_requests
         SET workflow_status = ?, admin_notes = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(rawStatus, adminNotes, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Prayer request not found.' });
      return;
    }
    const row = db.prepare('SELECT * FROM prayer_requests WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ item: { ...row, consent: Boolean(row.consent) } });
  });

  admin.delete('/prayer-requests/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM prayer_requests WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Prayer request not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Private Pastor Invitations (Admin Only) ---
  admin.get('/invitations', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM pastor_invitations ORDER BY created_at DESC, id DESC')
      .all()
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return { ...row, consent: Boolean(row.consent) };
      });
    res.json({ items });
  });

  admin.patch('/invitations/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const rawStatus = cleanText(req.body?.workflow_status, 20);
    const allowed: InvitationStatus[] = ['new', 'contacted', 'accepted', 'declined', 'completed'];
    if (!allowed.includes(rawStatus as InvitationStatus)) {
      res.status(400).json({ error: 'Invalid invitation status.' });
      return;
    }
    const adminNotes = cleanText(req.body?.admin_notes, 4000);
    const info = db
      .prepare(
        `UPDATE pastor_invitations
         SET workflow_status = ?, admin_notes = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(rawStatus, adminNotes, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Invitation not found.' });
      return;
    }
    const row = db.prepare('SELECT * FROM pastor_invitations WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ item: { ...row, consent: Boolean(row.consent) } });
  });

  admin.delete('/invitations/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM pastor_invitations WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Invitation not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Private Contact Messages (Admin Only) ---
  admin.get('/contact-messages', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC')
      .all()
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return { ...row, consent: Boolean(row.consent) };
      });
    res.json({ items });
  });

  admin.patch('/contact-messages/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const rawStatus = cleanText(req.body?.workflow_status, 20);
    const allowed: RequestStatus[] = ['new', 'in_progress', 'completed'];
    if (!allowed.includes(rawStatus as RequestStatus)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const adminNotes = cleanText(req.body?.admin_notes, 4000);
    const info = db
      .prepare(
        `UPDATE contact_messages
         SET workflow_status = ?, admin_notes = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(rawStatus, adminNotes, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    const row = db.prepare('SELECT * FROM contact_messages WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ item: { ...row, consent: Boolean(row.consent) } });
  });

  admin.delete('/contact-messages/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Private Help Inquiries (Admin Only) ---
  admin.get('/help-inquiries', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM help_inquiries ORDER BY created_at DESC, id DESC')
      .all()
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return { ...row, consent: Boolean(row.consent) };
      });
    res.json({ items });
  });

  admin.patch('/help-inquiries/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const rawStatus = cleanText(req.body?.workflow_status, 20);
    const allowed: RequestStatus[] = ['new', 'in_progress', 'completed'];
    if (!allowed.includes(rawStatus as RequestStatus)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const adminNotes = cleanText(req.body?.admin_notes, 4000);
    const info = db
      .prepare(
        `UPDATE help_inquiries
         SET workflow_status = ?, admin_notes = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(rawStatus, adminNotes, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const row = db.prepare('SELECT * FROM help_inquiries WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json({ item: { ...row, consent: Boolean(row.consent) } });
  });

  admin.delete('/help-inquiries/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM help_inquiries WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Pastor Biography & Ministry Profile ---
  admin.get('/profile', (_req, res) => {
    res.json({ profile: getAdminProfile() });
  });

  admin.put('/profile', (req, res) => {
    const current = getAdminProfile();
    const shortIntro = cleanText(req.body?.short_intro, 1000) || current.short_intro;
    const personalIntroduction =
      cleanText(req.body?.personal_introduction, 5000) || current.personal_introduction;
    const educationDegree = cleanText(req.body?.education_degree, 180);
    const educationSubject = cleanText(req.body?.education_subject, 180);
    const educationInstitution = cleanText(req.body?.education_institution, 220);
    const educationYear = cleanText(req.body?.education_year, 20);
    const showEducation = req.body?.show_education === true ? 1 : 0;
    const ministryHistory = cleanText(req.body?.ministry_history, 6000);
    const showMinistryHistory = req.body?.show_ministry_history === true ? 1 : 0;
    const additionalDetails = cleanText(req.body?.additional_details, 4000);
    const showAdditionalDetails = req.body?.show_additional_details === true ? 1 : 0;

    let sections: MinistrySectionItem[] = current.ministry_sections;
    if (Array.isArray(req.body?.ministry_sections)) {
      const sanitized: MinistrySectionItem[] = req.body.ministry_sections
        .slice(0, 12)
        .map((item: unknown, idx: number) => {
          const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          return {
            id: cleanText(obj.id, 60) || `section-${idx + 1}`,
            title: cleanText(obj.title, 120),
            summary: cleanText(obj.summary, 300),
            details: cleanText(obj.details, 2000),
          };
        })
        .filter((s: MinistrySectionItem) => s.title.length > 0);
      if (sanitized.length > 0) {
        sections = sanitized;
      } else {
        sections = DEFAULT_MINISTRY_SECTIONS;
      }
    }

    db.prepare(
      `UPDATE ministry_profile SET
        short_intro = ?, personal_introduction = ?,
        education_degree = ?, education_subject = ?, education_institution = ?, education_year = ?,
        show_education = ?,
        ministry_history = ?, show_ministry_history = ?,
        additional_details = ?, show_additional_details = ?,
        ministry_sections_json = ?,
        updated_at = datetime('now')
       WHERE id = 1`
    ).run(
      shortIntro,
      personalIntroduction,
      educationDegree,
      educationSubject,
      educationInstitution,
      educationYear,
      showEducation,
      ministryHistory,
      showMinistryHistory,
      additionalDetails,
      showAdditionalDetails,
      JSON.stringify(sections)
    );

    res.json({ profile: getAdminProfile() });
  });

  // --- Site, Contact, & Branding Settings ---
  admin.get('/settings', (_req, res) => {
    res.json({ settings: getAdminSettings() });
  });

  admin.put('/settings', (req, res) => {
    const current = getAdminSettings();
    const tagline = cleanText(req.body?.tagline, 180) || current.tagline;
    const baseCity = cleanText(req.body?.base_city, 120) || current.base_city;
    const phone1Display = cleanText(req.body?.phone1_display, 40);
    const phone1Raw = cleanText(req.body?.phone1_raw, 40);
    const phone1Show = req.body?.phone1_show === true ? 1 : 0;
    const phone1Whatsapp = req.body?.phone1_whatsapp === true ? 1 : 0;

    const phone2Display = cleanText(req.body?.phone2_display, 40);
    const phone2Raw = cleanText(req.body?.phone2_raw, 40);
    const phone2Show = req.body?.phone2_show === true ? 1 : 0;
    const phone2Whatsapp = req.body?.phone2_whatsapp === true ? 1 : 0;

    const publicEmail = cleanText(req.body?.public_email, 254);
    const emailVerified = req.body?.email_verified === true ? 1 : 0;
    const showEmail = req.body?.show_email === true ? 1 : 0;

    if (publicEmail && !isValidEmailFormat(publicEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address with no spaces.' });
      return;
    }
    if ((emailVerified || showEmail) && !publicEmail) {
      res.status(400).json({ error: 'Enter an email address before marking it verified or visible.' });
      return;
    }

    const logoUrl = cleanText(req.body?.logo_url, 500);
    if (logoUrl && !isValidSafeImageUrl(logoUrl)) {
      res.status(400).json({ error: 'Logo must be an uploaded image file.' });
      return;
    }
    const logoAlt = cleanText(req.body?.logo_alt, 180) || 'JUGNOO A RAY OF HOPE official logo';
    const useUploadedLogo = req.body?.use_uploaded_logo === true && logoUrl ? 1 : 0;
    const showPosterOnHome = req.body?.show_poster_on_home === false ? 0 : 1;
    const showPosterOnAbout = req.body?.show_poster_on_about === false ? 0 : 1;

    db.prepare(
      `UPDATE site_settings SET
        tagline = ?, base_city = ?,
        phone1_display = ?, phone1_raw = ?, phone1_show = ?, phone1_whatsapp = ?,
        phone2_display = ?, phone2_raw = ?, phone2_show = ?, phone2_whatsapp = ?,
        public_email = ?, email_verified = ?, show_email = ?,
        logo_url = ?, logo_alt = ?, use_uploaded_logo = ?,
        show_poster_on_home = ?, show_poster_on_about = ?,
        updated_at = datetime('now')
       WHERE id = 1`
    ).run(
      tagline,
      baseCity,
      phone1Display,
      phone1Raw,
      phone1Show,
      phone1Whatsapp,
      phone2Display,
      phone2Raw,
      phone2Show,
      phone2Whatsapp,
      publicEmail,
      emailVerified,
      showEmail,
      logoUrl,
      logoAlt,
      useUploadedLogo,
      showPosterOnHome,
      showPosterOnAbout
    );

    res.json({ settings: getAdminSettings() });
  });

  // --- Notification Settings ---
  admin.get('/notifications', (_req, res) => {
    const countRow = db
      .prepare('SELECT COUNT(*) as c FROM notification_subscriptions')
      .get() as { c: number };
    const recent = db
      .prepare('SELECT id, created_at FROM notification_subscriptions ORDER BY created_at DESC LIMIT 20')
      .all();
    res.json({
      configured: isPushConfigured(),
      has_public_key: Boolean(process.env.VAPID_PUBLIC_KEY?.trim()),
      has_private_key: Boolean(process.env.VAPID_PRIVATE_KEY?.trim()),
      has_subject: Boolean(process.env.VAPID_SUBJECT?.trim()),
      subscriber_count: Number(countRow?.c || 0),
      recent_subscriptions: recent,
    });
  });

  admin.delete('/notifications/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    db.prepare('DELETE FROM notification_subscriptions WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.use('/api/admin', admin);

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // =========================================================================
  // FRONTEND SERVING (Vite dev middleware or production dist with SSR meta)
  // =========================================================================
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawTemplate = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const withMeta = injectMetaIntoHtml(transformed, req.path, getBaseUrl(req));
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(withMeta);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    const distIndex = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

    app.use((req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const withMeta = injectMetaIntoHtml(distIndex, req.path, getBaseUrl(req));
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(withMeta);
    });
  }

  // Generic error handler — never leaks stack traces to clients
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'An internal server error occurred. Please try again.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JUGNOO A RAY OF HOPE server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
