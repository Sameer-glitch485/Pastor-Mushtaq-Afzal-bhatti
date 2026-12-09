import crypto from 'node:crypto';
import path from 'node:path';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  const expected = Buffer.from(hexKey, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length, { N: 16384, r: 8, p: 1 });
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Run equal-length compare to reduce length timing leak
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function validateStrongPassword(password: string): string | null {
  if (typeof password !== 'string' || password.length < 10) {
    return 'Password must be at least 10 characters long.';
  }
  if (password.length > 128) {
    return 'Password must not exceed 128 characters.';
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, and at least one number.';
  }
  return null;
}

export function generateSessionToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString('base64url');
  const hash = hashToken(raw);
  return { raw, hash };
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}

export function createSlug(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return base || `item-${crypto.randomBytes(3).toString('hex')}`;
}

export function parseYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  const allowedHosts = new Set([
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'youtu.be',
    'www.youtube-nocookie.com',
    'youtube-nocookie.com',
  ]);
  if (!allowedHosts.has(host)) {
    return null;
  }

  let candidate: string | null = null;
  if (host === 'youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v');
  } else if (parsed.pathname.startsWith('/embed/')) {
    candidate = parsed.pathname.split('/')[2] ?? null;
  } else if (parsed.pathname.startsWith('/shorts/')) {
    candidate = parsed.pathname.split('/')[2] ?? null;
  } else if (parsed.pathname.startsWith('/live/')) {
    candidate = parsed.pathname.split('/')[2] ?? null;
  }

  if (!candidate || !/^[A-Za-z0-9_-]{11}$/.test(candidate)) {
    return null;
  }
  return candidate;
}

export function isValidSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\');
  }
  return false;
}

export function detectImageTypeFromBuffer(
  buffer: Buffer,
  declaredMime: string,
  originalName: string
): { ext: '.jpg' | '.png' | '.webp'; mime: 'image/jpeg' | 'image/png' | 'image/webp' } | null {
  if (!buffer || buffer.length < 12) return null;

  const extLower = path.extname(originalName).toLowerCase();
  const mimeLower = declaredMime.toLowerCase();

  // JPEG: FF D8 FF
  const isJpegBytes = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (
    isJpegBytes &&
    (mimeLower === 'image/jpeg' || mimeLower === 'image/jpg') &&
    (extLower === '.jpg' || extLower === '.jpeg')
  ) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPngBytes =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  if (isPngBytes && mimeLower === 'image/png' && extLower === '.png') {
    return { ext: '.png', mime: 'image/png' };
  }

  // WebP: RIFF....WEBP
  const isWebpBytes =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if (isWebpBytes && mimeLower === 'image/webp' && extLower === '.webp') {
    return { ext: '.webp', mime: 'image/webp' };
  }

  return null;
}

export function resolveConfinedPath(baseDir: string, filename: string): string | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null;
  if (filename.includes('..')) return null;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

export function formatPhoneToTel(display: string): string {
  const cleaned = display.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('0')) return `+92${cleaned.slice(1)}`;
  return `+${cleaned}`;
}

export function formatPhoneToWhatsApp(display: string): string {
  return formatPhoneToTel(display).replace(/[^\d]/g, '');
}

export function isValidEmailFormat(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(str: string): string {
  return escapeHtml(str);
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

interface Bucket {
  count: number;
  resetAt: number;
}

export class MemoryRateLimiter {
  private buckets = new Map<string, Bucket>();
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(maxAttempts: number, windowMs: number) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  check(key: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    this.pruneIfNeeded(now);
    const entry = this.buckets.get(key);
    if (!entry || now >= entry.resetAt) {
      return { allowed: true, retryAfterSec: 0 };
    }
    if (entry.count >= this.maxAttempts) {
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  record(key: string): void {
    const now = Date.now();
    const entry = this.buckets.get(key);
    if (!entry || now >= entry.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
    } else {
      entry.count += 1;
    }
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }

  private pruneIfNeeded(now: number): void {
    if (this.buckets.size < 500) return;
    for (const [k, v] of this.buckets.entries()) {
      if (now >= v.resetAt) this.buckets.delete(k);
    }
  }
}

export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed);
}
