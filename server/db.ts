import crypto from 'crypto';
import fs from 'fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import {
  DEFAULT_COMPANY_SETTINGS,
  DEFAULT_COOKIE_CONSENT,
  DEFAULT_DESIGN_SETTINGS,
  DEFAULT_FORMS,
  DEFAULT_INTEGRATIONS,
  DEFAULT_NAVIGATION,
  DEFAULT_POLICIES,
  DEFAULT_SECTIONS,
  DEFAULT_SOCIAL_LINKS,
} from './seedDefaults.ts';
import { getConfiguredFirebaseProjectId, hashPassword } from './security.ts';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'telca.db');
const LEGACY_INQUIRIES_FILE = path.resolve(DATA_DIR, 'inquiries.jsonl');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const db = new DatabaseSync(DB_FILE);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  createSchema(db);
  seedDatabase(db);

  dbInstance = db;
  return db;
}

function createSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_account (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      recovery_email TEXT NOT NULL DEFAULT '',
      password_hash TEXT,
      totp_secret_enc TEXT NOT NULL DEFAULT '',
      totp_enabled INTEGER NOT NULL DEFAULT 0,
      inactivity_minutes INTEGER NOT NULL DEFAULT 30,
      notify_on_inquiry INTEGER NOT NULL DEFAULT 1,
      notify_email TEXT NOT NULL DEFAULT 'telcamarketing@gmail.com',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      auth_method TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      user_agent TEXT NOT NULL,
      device_label TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_active_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS admin_login_events (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      method TEXT NOT NULL,
      status TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      user_agent TEXT NOT NULL,
      device_label TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_password_resets (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      used_at INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS global_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_sections (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      visible INTEGER NOT NULL DEFAULT 1,
      order_index INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      published_json TEXT NOT NULL,
      draft_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS site_pages (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      page_type TEXT NOT NULL DEFAULT 'custom',
      status TEXT NOT NULL DEFAULT 'published',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      canonical_url TEXT NOT NULL DEFAULT '',
      og_title TEXT NOT NULL DEFAULT '',
      og_description TEXT NOT NULL DEFAULT '',
      og_image TEXT NOT NULL DEFAULT '',
      noindex INTEGER NOT NULL DEFAULT 0,
      content_json TEXT NOT NULL,
      draft_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS social_links (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      username TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL,
      icon_key TEXT NOT NULL DEFAULT 'globe',
      show_icon INTEGER NOT NULL DEFAULT 1,
      enabled INTEGER NOT NULL DEFAULT 1,
      order_index INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS forms (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      submit_label TEXT NOT NULL DEFAULT 'Submit',
      success_message TEXT NOT NULL DEFAULT '',
      destination_type TEXT NOT NULL DEFAULT 'database',
      destination_value TEXT NOT NULL DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 1,
      fields_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      reference_id TEXT NOT NULL UNIQUE,
      source_type TEXT NOT NULL,
      form_slug TEXT NOT NULL DEFAULT '',
      full_name TEXT NOT NULL,
      business_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      whatsapp_number TEXT NOT NULL DEFAULT '',
      phone_number TEXT NOT NULL DEFAULT '',
      industry TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT 'Pakistan',
      service TEXT NOT NULL DEFAULT '',
      challenge TEXT NOT NULL DEFAULT '',
      monthly_budget TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      extra_fields_json TEXT NOT NULL DEFAULT '{}',
      landing_page TEXT NOT NULL DEFAULT '/',
      utm_source TEXT NOT NULL DEFAULT '',
      utm_medium TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New',
      notes TEXT NOT NULL DEFAULT '',
      archived INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_sessions (
      session_id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      entry_page TEXT NOT NULL DEFAULT '/',
      exit_page TEXT NOT NULL DEFAULT '/',
      referrer TEXT NOT NULL DEFAULT '',
      traffic_source TEXT NOT NULL DEFAULT 'Direct',
      utm_source TEXT NOT NULL DEFAULT '',
      utm_medium TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      device_type TEXT NOT NULL DEFAULT 'Desktop',
      browser TEXT NOT NULL DEFAULT 'Browser',
      country TEXT NOT NULL DEFAULT 'Unknown',
      city TEXT NOT NULL DEFAULT 'Unknown',
      is_returning INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      pages_visited_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      event_label TEXT NOT NULL DEFAULT '',
      page_path TEXT NOT NULL DEFAULT '/',
      section_id TEXT NOT NULL DEFAULT '',
      target_href TEXT NOT NULL DEFAULT '',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS seo_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      content_markdown TEXT NOT NULL,
      effective_date TEXT NOT NULL,
      last_updated_date TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS policy_versions (
      id TEXT PRIMARY KEY,
      policy_id TEXT NOT NULL,
      version INTEGER NOT NULL,
      title TEXT NOT NULL,
      content_markdown TEXT NOT NULL,
      effective_date TEXT NOT NULL,
      saved_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      folder TEXT NOT NULL DEFAULT 'general',
      mime_type TEXT NOT NULL,
      media_kind TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      alt_text TEXT NOT NULL DEFAULT '',
      public_url TEXT NOT NULL,
      storage_path TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS public_users (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL DEFAULT '',
      business_name TEXT NOT NULL DEFAULT '',
      provider TEXT NOT NULL DEFAULT 'email',
      password_hash TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      session_revoked_after INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS public_user_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS integrations (
      id TEXT PRIMARY KEY,
      provider_key TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      public_config_json TEXT NOT NULL DEFAULT '{}',
      secret_ciphertext TEXT NOT NULL DEFAULT '',
      secret_masked TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'not_configured',
      last_sync_at TEXT,
      last_error TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      module TEXT NOT NULL,
      target_id TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS backups (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      backup_type TEXT NOT NULL DEFAULT 'manual',
      snapshot_json TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS content_versions (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      version_number INTEGER NOT NULL,
      snapshot_json TEXT NOT NULL,
      status TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);
    CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started ON analytics_sessions(started_at);
    CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at);
    CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);
  `);
}

function seedDatabase(db: DatabaseSync): void {
  const now = new Date().toISOString();
  const configuredAdminEmail = (
    process.env.SUPER_ADMIN_EMAIL?.trim() || 'telcamarketing@gmail.com'
  ).toLowerCase();
  const envInitPassword = process.env.ADMIN_INITIAL_PASSWORD?.trim();

  // 1. Admin Account
  const existingAdmin = db
    .prepare('SELECT id, password_hash FROM admin_account LIMIT 1')
    .get() as { id: string; password_hash: string | null } | undefined;

  if (!existingAdmin) {
    db.prepare(
      `INSERT INTO admin_account (
        id, email, recovery_email, password_hash, totp_secret_enc, totp_enabled,
        inactivity_minutes, notify_on_inquiry, notify_email, created_at, updated_at
      ) VALUES (?, ?, ?, ?, '', 0, 30, 1, ?, ?, ?)`
    ).run(
      'super-admin-1',
      configuredAdminEmail,
      configuredAdminEmail,
      envInitPassword ? hashPassword(envInitPassword) : null,
      configuredAdminEmail,
      now,
      now
    );
  } else if (envInitPassword && !existingAdmin.password_hash) {
    db.prepare('UPDATE admin_account SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(envInitPassword),
      now,
      existingAdmin.id
    );
  }

  // 2. Global Settings
  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO global_settings (key, value_json, updated_at) VALUES (?, ?, ?)'
  );
  insertSetting.run('company', JSON.stringify(DEFAULT_COMPANY_SETTINGS), now);
  insertSetting.run('design', JSON.stringify(DEFAULT_DESIGN_SETTINGS), now);
  insertSetting.run('navigation', JSON.stringify(DEFAULT_NAVIGATION), now);
  insertSetting.run('cookie_consent', JSON.stringify(DEFAULT_COOKIE_CONSENT), now);

  // 3. Site Sections
  const insertSection = db.prepare(
    `INSERT OR IGNORE INTO site_sections (
      id, slug, title, visible, order_index, status, published_json, draft_json, updated_at, published_at
    ) VALUES (?, ?, ?, ?, ?, 'published', ?, ?, ?, ?)`
  );
  for (const sec of DEFAULT_SECTIONS) {
    const json = JSON.stringify(sec.content);
    insertSection.run(
      sec.id,
      sec.slug,
      sec.title,
      sec.visible ? 1 : 0,
      sec.orderIndex,
      json,
      json,
      now,
      now
    );
  }

  // 4. Site Pages
  const insertPage = db.prepare(
    `INSERT OR IGNORE INTO site_pages (
      id, slug, title, page_type, status, seo_title, seo_description, canonical_url,
      og_title, og_description, og_image, noindex, content_json, draft_json, created_at, updated_at, published_at
    ) VALUES (?, ?, ?, ?, 'published', ?, ?, '', ?, ?, '', 0, ?, ?, ?, ?, ?)`
  );
  const homePageContent = JSON.stringify({
    heroKicker: "TELCA MARKETING / PAKISTAN / PERFORMANCE THAT PAY'S",
    heroTitle: 'Your Business Deserves More Than Just Clicks.',
    heroSubtitle:
      'Turn smarter advertising into meaningful business opportunities through Meta Ads and Google Ads in Pakistan.',
    bodyMarkdown: 'Main Telca Marketing Pakistan landing experience managed via Sections.',
    ctaText: 'Get a Free Consultation',
    ctaHref: '#contact',
  });
  insertPage.run(
    'page-home',
    '/',
    'Telca Marketing Pakistan (Home)',
    'system',
    "Telca Marketing – Performance that Pay's | Meta & Google Ads Pakistan",
    'Performance marketing agency in Pakistan specializing in Meta Ads and Google Ads management. Management fee and advertising budget are separate.',
    "Telca Marketing – Performance that Pay's | Pakistan",
    'Strategic Meta Ads and Google Ads management for businesses in Pakistan.',
    homePageContent,
    homePageContent,
    now,
    now,
    now
  );

  // 5. Social Links
  const insertSocial = db.prepare(
    `INSERT OR IGNORE INTO social_links (
      id, platform, username, url, icon_key, show_icon, enabled, order_index, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const s of DEFAULT_SOCIAL_LINKS) {
    insertSocial.run(
      s.id,
      s.platform,
      s.username,
      s.url,
      s.iconKey,
      s.showIcon ? 1 : 0,
      s.enabled ? 1 : 0,
      s.orderIndex,
      now
    );
  }
  db.prepare(
    "UPDATE social_links SET enabled = 1, url = 'https://facebook.com/telcamarketing', updated_at = ? WHERE id = 'soc-fb' AND enabled = 0 AND url = 'https://facebook.com/'"
  ).run(now);
  db.prepare(
    "UPDATE social_links SET enabled = 1, url = 'https://instagram.com/telcamarketing', updated_at = ? WHERE id = 'soc-ig' AND enabled = 0 AND url = 'https://instagram.com/'"
  ).run(now);
  db.prepare(
    "UPDATE social_links SET enabled = 1, url = 'https://linkedin.com/company/telca-marketing', updated_at = ? WHERE id = 'soc-li' AND enabled = 0 AND url = 'https://linkedin.com/'"
  ).run(now);

  // 6. Forms
  const insertForm = db.prepare(
    `INSERT OR IGNORE INTO forms (
      id, slug, title, description, submit_label, success_message,
      destination_type, destination_value, enabled, fields_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const f of DEFAULT_FORMS) {
    insertForm.run(
      f.id,
      f.slug,
      f.title,
      f.description,
      f.submitLabel,
      f.successMessage,
      f.destinationType,
      f.destinationValue,
      f.enabled ? 1 : 0,
      JSON.stringify(f.fields),
      now
    );
  }

  // 7. Policies + initial versions
  const insertPolicy = db.prepare(
    `INSERT OR IGNORE INTO policies (
      id, slug, title, content_markdown, effective_date, last_updated_date,
      version, status, created_at, updated_at, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertPolicyVersion = db.prepare(
    `INSERT OR IGNORE INTO policy_versions (
      id, policy_id, version, title, content_markdown, effective_date, saved_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'system-seed', ?)`
  );
  for (const p of DEFAULT_POLICIES) {
    insertPolicy.run(
      p.id,
      p.slug,
      p.title,
      p.contentMarkdown,
      p.effectiveDate,
      p.lastUpdatedDate,
      p.version,
      p.status,
      now,
      now,
      p.status === 'published' ? now : null
    );
    insertPolicyVersion.run(
      `${p.id}-v1`,
      p.id,
      1,
      p.title,
      p.contentMarkdown,
      p.effectiveDate,
      now
    );
  }

  // 8. SEO Settings
  const insertSeo = db.prepare(
    'INSERT OR IGNORE INTO seo_settings (key, value_json, updated_at) VALUES (?, ?, ?)'
  );
  insertSeo.run(
    'config',
    JSON.stringify({
      siteUrl: '',
      sitemapEnabled: true,
      sitemapFrequency: 'monthly',
      robotsTxt: 'User-agent: *\nAllow: /\nDisallow: /admin',
      globalSchemaJson: JSON.stringify(
        {
          '@context': 'https://schema.org',
          '@type': 'ProfessionalService',
          name: 'Telca Marketing',
          slogan: "Performance that Pay's",
          description:
            'Performance marketing agency serving businesses in Pakistan through Meta Ads Management and Google Ads Management.',
          email: 'telcamarketing@gmail.com',
          telephone: '+92-337-4738403',
          areaServed: { '@type': 'Country', name: 'Pakistan' },
          serviceType: ['Meta Ads Management', 'Google Ads Management'],
        },
        null,
        2
      ),
    }),
    now
  );

  // 9. Media Assets (existing verified site assets)
  const insertMedia = db.prepare(
    `INSERT OR IGNORE INTO media_assets (
      id, filename, original_name, folder, mime_type, media_kind, size_bytes,
      alt_text, public_url, storage_path, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
  );
  insertMedia.run(
    'med-telca-logo',
    'telca_logo__fadbada3.png',
    'Telca Marketing Official Logo.png',
    'branding',
    'image/png',
    'logo',
    45000,
    'Telca Marketing Logo',
    '/assets/aistudio/telca_logo__fadbada3.png',
    now,
    now
  );
  insertMedia.run(
    'med-meta-studio',
    'meta_ads_creative_studio_1796457260566.jpg',
    'Meta Ads Creative Studio.jpg',
    'services',
    'image/jpeg',
    'image',
    120000,
    'Meta Ads strategy and creative testing planning workspace',
    '/src/assets/images/meta_ads_creative_studio_1796457260566.jpg',
    now,
    now
  );
  insertMedia.run(
    'med-google-strategy',
    'google_search_strategy_1796457261062.jpg',
    'Google Search Strategy.jpg',
    'services',
    'image/jpeg',
    'image',
    115000,
    'Google Search advertising intent research and keyword strategy overview',
    '/src/assets/images/google_search_strategy_1796457261062.jpg',
    now,
    now
  );

  // 10. Integrations
  const firebaseProjectId = getConfiguredFirebaseProjectId();
  const insertIntegration = db.prepare(
    `INSERT OR IGNORE INTO integrations (
      id, provider_key, display_name, enabled, public_config_json,
      secret_ciphertext, secret_masked, status, last_sync_at, last_error, updated_at
    ) VALUES (?, ?, ?, ?, ?, '', '', ?, ?, '', ?)`
  );
  for (const integ of DEFAULT_INTEGRATIONS) {
    const isGoogleAuth = integ.providerKey === 'google_auth';
    const status =
      isGoogleAuth && firebaseProjectId
        ? 'verified'
        : integ.providerKey === 'whatsapp_tracking'
        ? 'verified'
        : 'not_configured';
    const pubConfig = isGoogleAuth
      ? { ...integ.publicConfig, firebaseProjectId: firebaseProjectId || '' }
      : integ.publicConfig;

    insertIntegration.run(
      integ.id,
      integ.providerKey,
      integ.displayName,
      integ.enabled ? 1 : 0,
      JSON.stringify(pubConfig),
      status,
      status === 'verified' ? now : null,
      now
    );
  }

  // 11. Migrate legacy JSONL inquiries if present
  migrateLegacyInquiries(db);
}

function migrateLegacyInquiries(db: DatabaseSync): void {
  if (!fs.existsSync(LEGACY_INQUIRIES_FILE)) return;
  try {
    const lines = fs
      .readFileSync(LEGACY_INQUIRIES_FILE, 'utf8')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const insertInq = db.prepare(
      `INSERT OR IGNORE INTO inquiries (
        id, reference_id, source_type, form_slug, full_name, business_name, email,
        whatsapp_number, phone_number, industry, city, country, service, challenge,
        monthly_budget, message, extra_fields_json, landing_page, utm_source,
        utm_medium, utm_campaign, status, notes, archived, deleted_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pakistan', ?, ?, ?, ?, '{}', '/', '', '', '', 'New', '', 0, NULL, ?, ?)`
    );

    for (const line of lines) {
      try {
        const rec = JSON.parse(line) as Record<string, unknown>;
        const referenceId = String(rec.referenceId || '');
        if (!referenceId) continue;
        const typeRaw = String(rec.type || 'inquiry');
        const sourceType =
          typeRaw === 'free_audit'
            ? 'free_audit'
            : typeRaw === 'free_consultation'
            ? 'free_consultation'
            : 'contact_form';
        const formSlug =
          sourceType === 'free_audit'
            ? 'free-audit-form'
            : sourceType === 'free_consultation'
            ? 'free-consultation-form'
            : 'contact-form';
        const submittedAt = String(rec.submittedAt || new Date().toISOString());

        insertInq.run(
          crypto.randomUUID(),
          referenceId,
          sourceType,
          formSlug,
          String(rec.fullName || 'Unknown'),
          String(rec.businessName || ''),
          String(rec.email || ''),
          String(rec.phone || ''),
          String(rec.phone || ''),
          String(rec.industry || ''),
          String(rec.city || ''),
          String(rec.service || rec.platform || ''),
          String(rec.mainChallenge || ''),
          String(rec.monthlyBudget || ''),
          String(rec.objective || rec.goal || rec.mainChallenge || ''),
          submittedAt,
          submittedAt
        );
      } catch {
        // skip malformed line
      }
    }
  } catch {
    // ignore read error
  }
}

export function getSetting<T>(key: string, fallback: T): T {
  const db = getDb();
  const row = db.prepare('SELECT value_json FROM global_settings WHERE key = ?').get(key) as
    | { value_json: string }
    | undefined;
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return fallback;
  }
}

export function setSetting(key: string, value: unknown): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO global_settings (key, value_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).run(key, JSON.stringify(value), now);
}

export function logAdminActivity(params: {
  actorEmail: string;
  action: string;
  module: string;
  targetId?: string;
  summary: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO activity_logs (id, actor_email, action, module, target_id, summary, details_json, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    params.actorEmail,
    params.action,
    params.module,
    params.targetId || '',
    params.summary,
    JSON.stringify(params.details || {}),
    params.ipAddress || '',
    new Date().toISOString()
  );
}

export function createNotification(params: {
  type: string;
  title: string;
  message: string;
  referenceId?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO notifications (id, type, title, message, reference_id, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(
    crypto.randomUUID(),
    params.type,
    params.title,
    params.message,
    params.referenceId || '',
    new Date().toISOString()
  );
}

export function createFullSnapshot(label: string, backupType: 'manual' | 'auto_publish', createdBy: string): {
  id: string;
  createdAt: string;
  sizeBytes: number;
} {
  const db = getDb();
  const snapshot = {
    exportedAt: new Date().toISOString(),
    globalSettings: db.prepare('SELECT key, value_json, updated_at FROM global_settings').all(),
    sections: db.prepare('SELECT * FROM site_sections ORDER BY order_index ASC').all(),
    pages: db.prepare('SELECT * FROM site_pages ORDER BY created_at ASC').all(),
    socialLinks: db.prepare('SELECT * FROM social_links ORDER BY order_index ASC').all(),
    forms: db.prepare('SELECT * FROM forms').all(),
    policies: db.prepare('SELECT * FROM policies').all(),
    seoSettings: db.prepare('SELECT * FROM seo_settings').all(),
  };
  const json = JSON.stringify(snapshot);
  const id = `bak-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();
  const sizeBytes = Buffer.byteLength(json, 'utf8');

  db.prepare(
    `INSERT INTO backups (id, label, backup_type, snapshot_json, size_bytes, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, label, backupType, json, sizeBytes, createdBy, createdAt);

  return { id, createdAt, sizeBytes };
}
