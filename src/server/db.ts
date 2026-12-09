import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import type {
  MinistryProfile,
  MinistrySectionItem,
  PublicMinistryProfile,
  PublicPhone,
  PublicSiteSettings,
  SiteSettings,
} from '../shared/types.ts';
import { formatPhoneToTel, formatPhoneToWhatsApp } from './security.ts';

const defaultDataDir = path.resolve(process.cwd(), 'data');
const dbPath = process.env.SQLITE_DB_PATH
  ? path.resolve(process.env.SQLITE_DB_PATH)
  : path.join(defaultDataDir, 'jugnoo_ministry.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const uploadsDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(process.cwd(), 'uploads');

fs.mkdirSync(uploadsDir, { recursive: true });

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

export const DEFAULT_MINISTRY_SECTIONS: MinistrySectionItem[] = [
  {
    id: 'bible-preaching',
    title: 'Bible Preaching & Teaching',
    summary: 'Sharing Scripture-centered messages across churches and Christian gatherings.',
    details:
      'Pastor Mushtaq Afzal Bhatti shares Bible messages focused on faith, encouragement, and practical Christian living when invited by churches, organizers, and believers.',
  },
  {
    id: 'worship-ministry',
    title: 'Worship Ministry',
    summary: 'Participating in and leading Christian worship when invited.',
    details:
      'Whether leading worship or joining with local congregations and fellowships, the ministry seeks to bring reverent praise and spiritual encouragement to every gathering.',
  },
  {
    id: 'prayer-ministry',
    title: 'Prayer Ministry',
    summary: 'Standing with individuals and families in prayer gatherings and private prayer.',
    details:
      'The ministry participates in prayer meetings at different locations and receives private prayer requests online. Every submitted prayer request is kept confidential.',
  },
  {
    id: 'community-help',
    title: 'Community Help & Service',
    summary: 'Serving neighbors with compassion, care, and practical goodwill.',
    details:
      'Guided by a commitment to serve others faithfully, Pastor Mushtaq Afzal Bhatti seeks to help people and encourage compassionate community service as God provides opportunity.',
  },
  {
    id: 'church-visits',
    title: 'Ministry Visits to Different Churches',
    summary: 'Serving as an independent visiting minister across varied locations.',
    details:
      'JUGNOO A RAY OF HOPE does not currently operate a permanent church building or fixed weekly congregation. Pastor Mushtaq visits and serves in different churches and locations based in and around Lahore, Pakistan, and wherever invited.',
  },
  {
    id: 'event-invitations',
    title: 'Invitations to Christian Events',
    summary: 'Available by invitation for programs, fellowships, and special gatherings.',
    details:
      'Churches, fellowships, organizers, and individuals may invite Pastor Mushtaq Afzal Bhatti for Bible preaching, worship services, prayer meetings, church programs, and special Christian events.',
  },
];

db.exec(`
  CREATE TABLE IF NOT EXISTS admin_account (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);

  CREATE TABLE IF NOT EXISTS ministry_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    leader_name TEXT NOT NULL,
    ministry_type TEXT NOT NULL,
    base_city TEXT NOT NULL,
    short_intro TEXT NOT NULL,
    personal_introduction TEXT NOT NULL,
    education_degree TEXT NOT NULL DEFAULT '',
    education_subject TEXT NOT NULL DEFAULT '',
    education_institution TEXT NOT NULL DEFAULT '',
    education_year TEXT NOT NULL DEFAULT '',
    show_education INTEGER NOT NULL DEFAULT 0,
    ministry_history TEXT NOT NULL DEFAULT '',
    show_ministry_history INTEGER NOT NULL DEFAULT 0,
    additional_details TEXT NOT NULL DEFAULT '',
    show_additional_details INTEGER NOT NULL DEFAULT 0,
    ministry_sections_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    brand_name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    base_city TEXT NOT NULL,
    phone1_display TEXT NOT NULL,
    phone1_raw TEXT NOT NULL,
    phone1_show INTEGER NOT NULL DEFAULT 1,
    phone1_whatsapp INTEGER NOT NULL DEFAULT 0,
    phone2_display TEXT NOT NULL,
    phone2_raw TEXT NOT NULL,
    phone2_show INTEGER NOT NULL DEFAULT 1,
    phone2_whatsapp INTEGER NOT NULL DEFAULT 0,
    public_email TEXT NOT NULL DEFAULT '',
    email_verified INTEGER NOT NULL DEFAULT 0,
    show_email INTEGER NOT NULL DEFAULT 0,
    logo_url TEXT NOT NULL DEFAULT '',
    logo_alt TEXT NOT NULL DEFAULT '',
    use_uploaded_logo INTEGER NOT NULL DEFAULT 0,
    poster_url TEXT NOT NULL DEFAULT '/assets/aistudio/JUGNOO__A_Ray_of_Hope_Poster_15087118.png',
    show_poster_on_home INTEGER NOT NULL DEFAULT 1,
    show_poster_on_about INTEGER NOT NULL DEFAULT 1,
    scripture_text TEXT NOT NULL,
    scripture_reference TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS video_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    published_date TEXT NOT NULL,
    bible_reference TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    video_source TEXT NOT NULL DEFAULT 'none',
    youtube_url TEXT NOT NULL DEFAULT '',
    youtube_id TEXT NOT NULL DEFAULT '',
    video_file_url TEXT NOT NULL DEFAULT '',
    thumbnail_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_video_messages_status_date ON video_messages(status, published_date DESC);

  CREATE TABLE IF NOT EXISTS photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_url TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT '',
    photo_date TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Ministry',
    alt_text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_photos_status_date ON photos(status, photo_date DESC);

  CREATE TABLE IF NOT EXISTS daily_updates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    update_date TEXT NOT NULL,
    photo_url TEXT NOT NULL DEFAULT '',
    photo_alt TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_daily_updates_status_date ON daily_updates(status, update_date DESC);

  CREATE TABLE IF NOT EXISTS ministry_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    event_date TEXT NOT NULL,
    event_time TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL,
    host_organizer TEXT NOT NULL DEFAULT '',
    event_type TEXT NOT NULL,
    event_state TEXT NOT NULL DEFAULT 'upcoming',
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_ministry_events_status_date ON ministry_events(status, event_date ASC);

  CREATE TABLE IF NOT EXISTS help_service_updates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    activity_date TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    photo_url TEXT NOT NULL DEFAULT '',
    photo_alt TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_help_updates_status_date ON help_service_updates(status, activity_date DESC);

  CREATE TABLE IF NOT EXISTS prayer_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL DEFAULT '',
    contact_info TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    consent INTEGER NOT NULL DEFAULT 1,
    workflow_status TEXT NOT NULL DEFAULT 'new',
    admin_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_prayer_requests_status ON prayer_requests(workflow_status, created_at DESC);

  CREATE TABLE IF NOT EXISTS pastor_invitations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requester_name TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT '',
    contact_number TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL,
    venue TEXT NOT NULL,
    requested_service TEXT NOT NULL,
    preferred_date TEXT NOT NULL,
    preferred_time TEXT NOT NULL DEFAULT '',
    additional_message TEXT NOT NULL DEFAULT '',
    consent INTEGER NOT NULL DEFAULT 1,
    workflow_status TEXT NOT NULL DEFAULT 'new',
    admin_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_pastor_invitations_status ON pastor_invitations(workflow_status, created_at DESC);

  CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_info TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    consent INTEGER NOT NULL DEFAULT 1,
    workflow_status TEXT NOT NULL DEFAULT 'new',
    admin_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(workflow_status, created_at DESC);

  CREATE TABLE IF NOT EXISTS help_inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_info TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    consent INTEGER NOT NULL DEFAULT 1,
    workflow_status TEXT NOT NULL DEFAULT 'new',
    admin_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_help_inquiries_status ON help_inquiries(workflow_status, created_at DESC);

  CREATE TABLE IF NOT EXISTS notification_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth_key TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Seed verified initial MinistryProfile & SiteSettings ONLY if absent.
// Zero fictional posts, messages, photos, updates, or events are ever seeded.
const existingProfile = db.prepare('SELECT id FROM ministry_profile WHERE id = 1').get();
if (!existingProfile) {
  db.prepare(`
    INSERT INTO ministry_profile (
      id, leader_name, ministry_type, base_city, short_intro, personal_introduction,
      education_degree, education_subject, education_institution, education_year, show_education,
      ministry_history, show_ministry_history,
      additional_details, show_additional_details,
      ministry_sections_json
    ) VALUES (
      1, ?, ?, ?, ?, ?,
      '', '', '', '', 0,
      '', 0,
      '', 0,
      ?
    )
  `).run(
    'Pastor Mushtaq Afzal Bhatti',
    'Independent Christian Ministry',
    'Lahore, Pakistan',
    'Pastor Mushtaq Afzal Bhatti is an independent Christian minister based in Lahore, Pakistan, serving people through Bible preaching, worship, prayer gatherings, and practical community care across different churches and locations.',
    'Pastor Mushtaq Afzal Bhatti leads JUGNOO A RAY OF HOPE, an independent Christian ministry based in Lahore, Pakistan. He does not currently own or operate a permanent church building or fixed weekly congregation. Instead, he visits and serves in different churches and locations—sharing Bible messages, participating in or leading worship when invited, joining in prayer gatherings, and helping people in the community. While a church may be established in the future, the ministry presently serves as a visiting and outreach ministry available by invitation.',
    JSON.stringify(DEFAULT_MINISTRY_SECTIONS)
  );
}

const existingSettings = db.prepare('SELECT id FROM site_settings WHERE id = 1').get();
if (!existingSettings) {
  db.prepare(`
    INSERT INTO site_settings (
      id, brand_name, tagline, base_city,
      phone1_display, phone1_raw, phone1_show, phone1_whatsapp,
      phone2_display, phone2_raw, phone2_show, phone2_whatsapp,
      public_email, email_verified, show_email,
      logo_url, logo_alt, use_uploaded_logo,
      poster_url, show_poster_on_home, show_poster_on_about,
      scripture_text, scripture_reference
    ) VALUES (
      1, ?, ?, ?,
      ?, ?, 1, 0,
      ?, ?, 1, 0,
      '', 0, 0,
      '', 'JUGNOO A RAY OF HOPE official logo', 0,
      '/assets/aistudio/JUGNOO__A_Ray_of_Hope_Poster_15087118.png', 1, 1,
      ?, ?
    )
  `).run(
    'JUGNOO A RAY OF HOPE',
    'Share Faith • Serve People • Bring Hope',
    'Lahore, Pakistan',
    '+92 323 4280546',
    '03234280546',
    '+92 333 4782491',
    '03334738491',
    'Each of you should use whatever gift you have received to serve others, as faithful stewards of God’s grace.',
    '1 Peter 4:10'
  );
}

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim()
  );
}

export function isPersistentMediaConfigured(): boolean {
  return process.env.PERSISTENT_MEDIA_STORAGE === 'true';
}

export function getAdminProfile(): MinistryProfile {
  const row = db.prepare('SELECT * FROM ministry_profile WHERE id = 1').get() as Record<string, unknown>;
  let sections: MinistrySectionItem[] = DEFAULT_MINISTRY_SECTIONS;
  try {
    const parsed = JSON.parse(String(row.ministry_sections_json || '[]'));
    if (Array.isArray(parsed) && parsed.length > 0) {
      sections = parsed;
    }
  } catch {
    sections = DEFAULT_MINISTRY_SECTIONS;
  }

  return {
    leader_name: String(row.leader_name),
    ministry_type: String(row.ministry_type),
    base_city: String(row.base_city),
    short_intro: String(row.short_intro),
    personal_introduction: String(row.personal_introduction),
    education_degree: String(row.education_degree || ''),
    education_subject: String(row.education_subject || ''),
    education_institution: String(row.education_institution || ''),
    education_year: String(row.education_year || ''),
    show_education: Boolean(row.show_education),
    ministry_history: String(row.ministry_history || ''),
    show_ministry_history: Boolean(row.show_ministry_history),
    additional_details: String(row.additional_details || ''),
    show_additional_details: Boolean(row.show_additional_details),
    ministry_sections: sections,
    updated_at: String(row.updated_at),
  };
}

export function getPublicProfile(): PublicMinistryProfile {
  const full = getAdminProfile();
  const hasAnyEducation = Boolean(
    full.education_degree ||
      full.education_subject ||
      full.education_institution ||
      full.education_year
  );

  return {
    leader_name: full.leader_name,
    ministry_type: full.ministry_type,
    base_city: full.base_city,
    short_intro: full.short_intro,
    personal_introduction: full.personal_introduction,
    education:
      full.show_education && hasAnyEducation
        ? {
            degree: full.education_degree,
            subject: full.education_subject,
            institution: full.education_institution,
            year: full.education_year,
          }
        : null,
    ministry_history:
      full.show_ministry_history && full.ministry_history.trim()
        ? full.ministry_history
        : null,
    additional_details:
      full.show_additional_details && full.additional_details.trim()
        ? full.additional_details
        : null,
    ministry_sections: full.ministry_sections,
    updated_at: full.updated_at,
  };
}

export function getAdminSettings(): SiteSettings {
  const row = db.prepare('SELECT * FROM site_settings WHERE id = 1').get() as Record<string, unknown>;
  return {
    brand_name: String(row.brand_name),
    tagline: String(row.tagline),
    base_city: String(row.base_city),
    phone1_display: String(row.phone1_display),
    phone1_raw: String(row.phone1_raw),
    phone1_show: Boolean(row.phone1_show),
    phone1_whatsapp: Boolean(row.phone1_whatsapp),
    phone2_display: String(row.phone2_display),
    phone2_raw: String(row.phone2_raw),
    phone2_show: Boolean(row.phone2_show),
    phone2_whatsapp: Boolean(row.phone2_whatsapp),
    public_email: String(row.public_email || ''),
    email_verified: Boolean(row.email_verified),
    show_email: Boolean(row.show_email),
    logo_url: String(row.logo_url || ''),
    logo_alt: String(row.logo_alt || 'JUGNOO A RAY OF HOPE logo'),
    use_uploaded_logo: Boolean(row.use_uploaded_logo),
    poster_url: String(row.poster_url || '/assets/aistudio/JUGNOO__A_Ray_of_Hope_Poster_15087118.png'),
    show_poster_on_home: Boolean(row.show_poster_on_home),
    show_poster_on_about: Boolean(row.show_poster_on_about),
    scripture_text: String(row.scripture_text),
    scripture_reference: String(row.scripture_reference),
    updated_at: String(row.updated_at),
  };
}

export function getPublicSettings(): PublicSiteSettings {
  const full = getAdminSettings();
  const phones: PublicPhone[] = [];
  if (full.phone1_show && full.phone1_display.trim()) {
    phones.push({
      id: 'phone1',
      display: full.phone1_display.trim(),
      tel: formatPhoneToTel(full.phone1_display),
      whatsapp_enabled: full.phone1_whatsapp,
      whatsapp_number: full.phone1_whatsapp ? formatPhoneToWhatsApp(full.phone1_display) : '',
    });
  }
  if (full.phone2_show && full.phone2_display.trim()) {
    phones.push({
      id: 'phone2',
      display: full.phone2_display.trim(),
      tel: formatPhoneToTel(full.phone2_display),
      whatsapp_enabled: full.phone2_whatsapp,
      whatsapp_number: full.phone2_whatsapp ? formatPhoneToWhatsApp(full.phone2_display) : '',
    });
  }

  const pushConfigured = isPushConfigured();

  return {
    brand_name: full.brand_name,
    tagline: full.tagline,
    base_city: full.base_city,
    phones,
    verified_email:
      full.email_verified && full.show_email && full.public_email.trim()
        ? full.public_email.trim()
        : null,
    logo_url: full.use_uploaded_logo && full.logo_url ? full.logo_url : null,
    logo_alt: full.logo_alt || 'JUGNOO A RAY OF HOPE logo',
    use_uploaded_logo: Boolean(full.use_uploaded_logo && full.logo_url),
    poster_url: full.poster_url,
    show_poster_on_home: full.show_poster_on_home,
    show_poster_on_about: full.show_poster_on_about,
    scripture_text: full.scripture_text,
    scripture_reference: full.scripture_reference,
    push_configured: pushConfigured,
    vapid_public_key: pushConfigured ? process.env.VAPID_PUBLIC_KEY!.trim() : null,
  };
}

export function ensureUniqueSlug(
  table: 'video_messages' | 'daily_updates' | 'ministry_events' | 'help_service_updates',
  baseSlug: string,
  excludeId?: number
): string {
  let candidate = baseSlug;
  let counter = 2;
  const checkStmt = excludeId
    ? db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`)
    : db.prepare(`SELECT id FROM ${table} WHERE slug = ?`);

  while (true) {
    const existing = excludeId ? checkStmt.get(candidate, excludeId) : checkStmt.get(candidate);
    if (!existing) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}
