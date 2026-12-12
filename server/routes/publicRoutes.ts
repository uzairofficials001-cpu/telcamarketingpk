import crypto from 'crypto';
import express, { type Request, type Response, Router } from 'express';
import fs from 'fs';
import path from 'path';
import { createNotification, getDb, getSetting, UPLOADS_DIR } from '../db.ts';
import {
  DEFAULT_COMPANY_SETTINGS,
  DEFAULT_COOKIE_CONSENT,
  DEFAULT_DESIGN_SETTINGS,
  DEFAULT_NAVIGATION,
} from '../seedDefaults.ts';
import {
  generateOpaqueToken,
  getClientIp,
  hashPassword,
  hashToken,
  isSafeWebhookUrl,
  isValidEmail,
  isValidPhone,
  normalizeText,
  parseDeviceLabel,
  sanitizeHref,
  verifyFirebaseToken,
  verifyPassword,
} from '../security.ts';

const ALLOWED_SERVICES = new Set([
  'Meta Ads',
  'Google Ads',
  'Both',
  'Not Sure',
  'Not Sure Yet',
]);
const ALLOWED_RUNNING_ADS = new Set(['Yes', 'No', 'Not Sure']);
const ALLOWED_AUDIT_PLATFORMS = new Set(['Meta', 'Google', 'Both', 'Not Sure']);

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 12;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

const ipSubmissions = new Map<string, number[]>();
const recentFingerprints = new Map<string, number>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipSubmissions.get(ip) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  ipSubmissions.set(ip, timestamps);
  if (timestamps.length >= RATE_LIMIT_MAX) return true;
  timestamps.push(now);
  ipSubmissions.set(ip, timestamps);
  return false;
}

function checkDuplicateAndMark(keyInput: string): boolean {
  const now = Date.now();
  for (const [key, ts] of recentFingerprints.entries()) {
    if (now - ts > DUPLICATE_WINDOW_MS) {
      recentFingerprints.delete(key);
    }
  }
  const fp = crypto.createHash('sha256').update(keyInput).digest('hex');
  if (recentFingerprints.has(fp)) return true;
  recentFingerprints.set(fp, now);
  return false;
}

function checkFormGuards(
  req: Request,
  res: Response,
  prefix: string
): Record<string, unknown> | null {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'Invalid request payload.' });
    return null;
  }
  const raw = body as Record<string, unknown>;
  const honeypot = normalizeText(raw.websiteTrap, 200);
  if (honeypot.length > 0) {
    res.status(200).json({
      success: true,
      referenceId: `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      submittedAt: new Date().toISOString(),
    });
    return null;
  }
  const formLoadedAt = Number(raw.formLoadedAt);
  if (!Number.isFinite(formLoadedAt) || Date.now() - formLoadedAt < 900) {
    res.status(400).json({ error: 'Please complete the form fields before submitting.' });
    return null;
  }
  if (isRateLimited(getClientIp(req))) {
    res.status(429).json({
      error:
        'Too many requests from this connection. Please message us directly on WhatsApp (+92 337 4738403).',
    });
    return null;
  }
  return raw;
}

function dispatchLeadWebhook(record: Record<string, unknown>): void {
  const db = getDb();
  const envWebhook = process.env.INQUIRY_WEBHOOK_URL?.trim();
  const integ = db
    .prepare(
      "SELECT enabled, public_config_json FROM integrations WHERE provider_key = 'email_provider'"
    )
    .get() as { enabled: number; public_config_json: string } | undefined;

  let endpoint = envWebhook || '';
  if (!endpoint && integ && integ.enabled) {
    try {
      const cfg = JSON.parse(integ.public_config_json) as { endpointUrl?: string };
      if (cfg.endpointUrl) endpoint = cfg.endpointUrl;
    } catch {
      // ignore
    }
  }
  if (endpoint && isSafeWebhookUrl(endpoint)) {
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
      signal: AbortSignal.timeout(4000),
    }).catch(() => {});
  }
}

function parseDeviceType(ua: string): 'Desktop' | 'Mobile' | 'Tablet' {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'Tablet';
  if (/Mobile|Android|iPhone|iPod/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

function deriveTrafficSource(referrer: string, utmSource: string, utmMedium: string): string {
  if (utmSource) {
    const src = utmSource.toLowerCase();
    if (src.includes('facebook') || src.includes('instagram') || src.includes('meta') || src === 'fb' || src === 'ig') {
      return utmMedium ? `Meta (${utmMedium})` : 'Meta / Social';
    }
    if (src.includes('google')) {
      return utmMedium?.toLowerCase().includes('cpc') ? 'Google Ads' : 'Google';
    }
    return utmMedium ? `${utmSource} (${utmMedium})` : utmSource;
  }
  if (!referrer) return 'Direct';
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (host.includes('google.')) return 'Organic Search (Google)';
    if (host.includes('bing.') || host.includes('duckduckgo.') || host.includes('yahoo.')) {
      return 'Organic Search';
    }
    if (host.includes('facebook.') || host.includes('instagram.') || host.includes('l.instagram.')) {
      return 'Meta / Social';
    }
    if (host.includes('linkedin.')) return 'LinkedIn';
    if (host.includes('whatsapp.') || host.includes('wa.me')) return 'WhatsApp';
    return host;
  } catch {
    return 'Referral';
  }
}

function isValidAdminPreviewToken(req: Request): boolean {
  const token = typeof req.query.previewToken === 'string' ? req.query.previewToken : '';
  if (!token) return false;
  const db = getDb();
  const row = db
    .prepare(
      'SELECT s.last_active_at, s.expires_at, s.revoked_at, a.inactivity_minutes FROM admin_sessions s JOIN admin_account a ON a.id = s.admin_id WHERE s.token_hash = ?'
    )
    .get(hashToken(token)) as
    | {
        last_active_at: number;
        expires_at: number;
        revoked_at: number | null;
        inactivity_minutes: number;
      }
    | undefined;

  if (!row || row.revoked_at !== null) return false;
  const now = Date.now();
  if (now > row.expires_at) return false;
  if (now - row.last_active_at > row.inactivity_minutes * 60_000) return false;
  return true;
}

export function createPublicRouter(): Router {
  const router = Router();

  // Live CMS Payload for Public Website
  router.get('/api/public/site', (req: Request, res: Response) => {
    const db = getDb();
    const isPreview = req.query.preview === '1' && isValidAdminPreviewToken(req);

    const company = getSetting('company', DEFAULT_COMPANY_SETTINGS);
    const design = getSetting('design', DEFAULT_DESIGN_SETTINGS);
    const navigation = getSetting('navigation', DEFAULT_NAVIGATION);
    const cookieConsent = getSetting('cookie_consent', DEFAULT_COOKIE_CONSENT);

    const rawSections = db
      .prepare('SELECT * FROM site_sections ORDER BY order_index ASC')
      .all() as Array<Record<string, unknown>>;

    const sections = rawSections
      .filter((s) => (isPreview ? true : Boolean(s.visible)))
      .map((s) => {
        const published = JSON.parse(String(s.published_json || '{}'));
        const draft = JSON.parse(String(s.draft_json || '{}'));
        return {
          id: String(s.id),
          slug: String(s.slug),
          title: String(s.title),
          visible: Boolean(s.visible),
          orderIndex: Number(s.order_index),
          status: String(s.status),
          published: isPreview ? draft : published,
          draft,
          updatedAt: String(s.updated_at),
          publishedAt: s.published_at ? String(s.published_at) : null,
        };
      });

    const rawPages = db
      .prepare(
        isPreview
          ? 'SELECT * FROM site_pages ORDER BY created_at ASC'
          : "SELECT * FROM site_pages WHERE status = 'published' ORDER BY created_at ASC"
      )
      .all() as Array<Record<string, unknown>>;

    const pages = rawPages.map((p) => {
      const content = JSON.parse(String(p.content_json || '{}'));
      const draftContent = JSON.parse(String(p.draft_json || '{}'));
      return {
        id: String(p.id),
        slug: String(p.slug),
        title: String(p.title),
        pageType: String(p.page_type),
        status: String(p.status),
        seoTitle: String(p.seo_title || ''),
        seoDescription: String(p.seo_description || ''),
        canonicalUrl: String(p.canonical_url || ''),
        ogTitle: String(p.og_title || ''),
        ogDescription: String(p.og_description || ''),
        ogImage: String(p.og_image || ''),
        noindex: Boolean(p.noindex),
        content: isPreview ? draftContent : content,
        draftContent,
        createdAt: String(p.created_at),
        updatedAt: String(p.updated_at),
        publishedAt: p.published_at ? String(p.published_at) : null,
      };
    });

    const socialLinks = (
      db
        .prepare('SELECT * FROM social_links WHERE enabled = 1 ORDER BY order_index ASC')
        .all() as Array<Record<string, unknown>>
    ).map((l) => ({
      id: String(l.id),
      platform: String(l.platform),
      username: String(l.username),
      url: String(l.url),
      iconKey: String(l.icon_key),
      showIcon: Boolean(l.show_icon),
      enabled: Boolean(l.enabled),
      orderIndex: Number(l.order_index),
      updatedAt: String(l.updated_at),
    }));

    const forms = (
      db.prepare('SELECT * FROM forms').all() as Array<Record<string, unknown>>
    ).map((f) => ({
      id: String(f.id),
      slug: String(f.slug),
      title: String(f.title),
      description: String(f.description),
      submitLabel: String(f.submit_label),
      successMessage: String(f.success_message),
      destinationType: String(f.destination_type),
      destinationValue: String(f.destination_value),
      enabled: Boolean(f.enabled),
      fields: JSON.parse(String(f.fields_json || '[]')),
      updatedAt: String(f.updated_at),
    }));

    const policies = (
      db
        .prepare(
          isPreview
            ? 'SELECT * FROM policies ORDER BY created_at ASC'
            : "SELECT * FROM policies WHERE status = 'published' ORDER BY created_at ASC"
        )
        .all() as Array<Record<string, unknown>>
    ).map((pol) => ({
      id: String(pol.id),
      slug: String(pol.slug),
      title: String(pol.title),
      contentMarkdown: String(pol.content_markdown),
      effectiveDate: String(pol.effective_date),
      lastUpdatedDate: String(pol.last_updated_date),
      version: Number(pol.version),
      status: String(pol.status),
      createdAt: String(pol.created_at),
      updatedAt: String(pol.updated_at),
      publishedAt: pol.published_at ? String(pol.published_at) : null,
    }));

    const seoRow = db.prepare("SELECT value_json FROM seo_settings WHERE key = 'config'").get() as
      | { value_json: string }
      | undefined;
    const seo = seoRow ? JSON.parse(seoRow.value_json) : {};

    const integRows = db
      .prepare('SELECT provider_key, enabled, public_config_json, status FROM integrations')
      .all() as Array<{
      provider_key: string;
      enabled: number;
      public_config_json: string;
      status: string;
    }>;

    const integPublic: {
      ga4MeasurementId?: string;
      gtmContainerId?: string;
      metaPixelId?: string;
      gscVerificationMeta?: string;
      whatsappTrackingEnabled: boolean;
      googleAuthEnabled: boolean;
    } = {
      whatsappTrackingEnabled: true,
      googleAuthEnabled: true,
    };

    for (const row of integRows) {
      if (!row.enabled) continue;
      try {
        const cfg = JSON.parse(row.public_config_json || '{}') as Record<string, unknown>;
        if (row.provider_key === 'ga4' && typeof cfg.measurementId === 'string' && cfg.measurementId) {
          integPublic.ga4MeasurementId = cfg.measurementId;
        }
        if (row.provider_key === 'gtm' && typeof cfg.containerId === 'string' && cfg.containerId) {
          integPublic.gtmContainerId = cfg.containerId;
        }
        if (row.provider_key === 'meta_pixel' && typeof cfg.pixelId === 'string' && cfg.pixelId) {
          integPublic.metaPixelId = cfg.pixelId;
        }
        if (row.provider_key === 'gsc' && typeof cfg.verificationMetaTag === 'string' && cfg.verificationMetaTag.trim()) {
          const rawTag = cfg.verificationMetaTag.trim();
          const contentMatch = rawTag.match(/content=["']([^"']+)["']/i);
          integPublic.gscVerificationMeta = normalizeText(contentMatch ? contentMatch[1] : rawTag, 180);
        }
        if (row.provider_key === 'whatsapp_tracking') {
          integPublic.whatsappTrackingEnabled = Boolean(row.enabled);
        }
        if (row.provider_key === 'google_auth') {
          integPublic.googleAuthEnabled = Boolean(row.enabled);
        }
      } catch {
        // ignore
      }
    }

    res.json({
      company,
      design,
      navigation,
      cookieConsent,
      sections,
      pages,
      socialLinks,
      forms,
      policies,
      seo,
      integrations: integPublic,
      isPreview,
    });
  });

  // First-Party Privacy-Conscious Analytics Ingestion
  router.post('/api/public/analytics', (req: Request, res: Response) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Invalid event payload' });
      return;
    }
    const raw = body as Record<string, unknown>;
    const sessionId = normalizeText(raw.sessionId, 80);
    const visitorId = normalizeText(raw.visitorId, 80);
    const eventType = normalizeText(raw.eventType, 40);
    const eventLabel = normalizeText(raw.eventLabel, 140);
    const pagePath = normalizeText(raw.pagePath, 180) || '/';
    const sectionId = normalizeText(raw.sectionId, 80);
    const targetHref = normalizeText(raw.targetHref, 300);
    const referrer = normalizeText(raw.referrer, 300);
    const utmSource = normalizeText(raw.utmSource, 80);
    const utmMedium = normalizeText(raw.utmMedium, 80);
    const utmCampaign = normalizeText(raw.utmCampaign, 120);
    const isReturning = Boolean(raw.isReturning);
    const durationDelta = Math.min(Math.max(0, Number(raw.durationSeconds) || 0), 36000);

    const ALLOWED_EVENTS = new Set([
      'page_view',
      'section_view',
      'pricing_view',
      'service_view',
      'cta_click',
      'whatsapp_click',
      'phone_click',
      'email_click',
      'social_click',
      'audit_cta_click',
      'consultation_cta_click',
      'nav_click',
      'form_start',
      'form_submit',
      'form_abandon',
      'session_ping',
    ]);

    if (!sessionId || !visitorId || !ALLOWED_EVENTS.has(eventType)) {
      res.status(400).json({ error: 'Unsupported event' });
      return;
    }

    // Never record analytics for /admin routes
    if (pagePath.startsWith('/admin')) {
      res.status(204).end();
      return;
    }

    const db = getDb();
    const nowIso = new Date().toISOString();
    const ua = String(req.headers['user-agent'] || '');
    const deviceType = parseDeviceType(ua);
    const browser = parseDeviceLabel(ua).split(' on ')[0] || 'Browser';
    const countryHeader =
      (req.headers['cf-ipcountry'] as string) ||
      (req.headers['x-appengine-country'] as string) ||
      (req.headers['x-vercel-ip-country'] as string) ||
      '';
    const cityHeader =
      (req.headers['x-appengine-city'] as string) ||
      (req.headers['x-vercel-ip-city'] as string) ||
      '';
    const country = normalizeText(countryHeader, 60) || 'Pakistan / Unresolved';
    const city = normalizeText(cityHeader, 80) || 'Unresolved';
    const trafficSource = deriveTrafficSource(referrer, utmSource, utmMedium);

    const existingSession = db
      .prepare('SELECT session_id, pages_visited_json, duration_seconds FROM analytics_sessions WHERE session_id = ?')
      .get(sessionId) as
      | { session_id: string; pages_visited_json: string; duration_seconds: number }
      | undefined;

    if (!existingSession) {
      db.prepare(
        `INSERT INTO analytics_sessions (
          session_id, visitor_id, entry_page, exit_page, referrer, traffic_source,
          utm_source, utm_medium, utm_campaign, device_type, browser, country, city,
          is_returning, started_at, last_seen_at, duration_seconds, pages_visited_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        sessionId,
        visitorId,
        pagePath,
        pagePath,
        referrer,
        trafficSource,
        utmSource,
        utmMedium,
        utmCampaign,
        deviceType,
        browser,
        country,
        city,
        isReturning ? 1 : 0,
        nowIso,
        nowIso,
        durationDelta,
        JSON.stringify([pagePath])
      );
    } else {
      let pages: string[] = [];
      try {
        pages = JSON.parse(existingSession.pages_visited_json);
      } catch {
        pages = [];
      }
      if (eventType === 'page_view' && pages[pages.length - 1] !== pagePath && pages.length < 40) {
        pages.push(pagePath);
      }
      const nextDuration = Math.max(Number(existingSession.duration_seconds || 0), durationDelta);
      db.prepare(
        `UPDATE analytics_sessions
         SET exit_page = ?, last_seen_at = ?, duration_seconds = ?, pages_visited_json = ?
         WHERE session_id = ?`
      ).run(pagePath, nowIso, nextDuration, JSON.stringify(pages), sessionId);
    }

    if (eventType !== 'session_ping') {
      db.prepare(
        `INSERT INTO analytics_events (
          id, session_id, visitor_id, event_type, event_label, page_path, section_id, target_href, metadata_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        sessionId,
        visitorId,
        eventType,
        eventLabel,
        pagePath,
        sectionId,
        targetHref,
        JSON.stringify(raw.metadata && typeof raw.metadata === 'object' ? raw.metadata : {}),
        nowIso
      );
    }

    res.status(202).json({ recorded: true });
  });

  // 1. Contact / Qualification Form
  router.post('/api/inquiries', (req: Request, res: Response) => {
    const db = getDb();
    const formRow = db
      .prepare("SELECT enabled, success_message FROM forms WHERE slug = 'contact-form'")
      .get() as { enabled: number; success_message: string } | undefined;
    if (formRow && !formRow.enabled) {
      res.status(403).json({
        error: 'This inquiry form is currently paused. Please reach out directly on WhatsApp.',
      });
      return;
    }

    const raw = checkFormGuards(req, res, 'TM-PK');
    if (!raw) return;

    const fullName = normalizeText(raw.fullName, 100);
    const businessName = normalizeText(raw.businessName, 120);
    const industry = normalizeText(raw.industry, 80);
    const city = normalizeText(raw.city, 80);
    const service = normalizeText(raw.service, 40);
    const objective = normalizeText(raw.objective ?? raw.message, 1200);
    const phone = normalizeText(raw.phone, 25);
    const email = normalizeText(raw.email, 160).toLowerCase();
    const privacyConsent = raw.privacyConsent === true;
    const landingPage = normalizeText(raw.landingPage, 180) || '/';
    const utmSource = normalizeText(raw.utmSource, 80);
    const utmMedium = normalizeText(raw.utmMedium, 80);
    const utmCampaign = normalizeText(raw.utmCampaign, 120);
    const isCustom = raw.sourceType === 'custom_inquiry';

    const fieldErrors: Record<string, string> = {};
    if (fullName.length < 2) fieldErrors.fullName = 'Please enter your name.';
    if (businessName.length < 2) fieldErrors.businessName = 'Please enter your business name.';
    if (industry.length < 2) fieldErrors.industry = 'Please enter or select your business industry.';
    if (city.length < 2) fieldErrors.city = 'Please enter your city in Pakistan.';
    if (!ALLOWED_SERVICES.has(service)) {
      fieldErrors.service = 'Please select Meta Ads, Google Ads, Both, or Not Sure.';
    }
    if (objective.length < 5) fieldErrors.objective = 'Please share your main marketing objective.';
    if (!isValidPhone(phone)) {
      fieldErrors.phone = 'Please enter a valid WhatsApp number (e.g. +92 300 1234567).';
    }
    if (email && !isValidEmail(email)) fieldErrors.email = 'Please enter a valid email address.';
    if (!privacyConsent) {
      fieldErrors.privacyConsent = 'Please confirm consent so we can respond to your inquiry.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({ error: 'Please review the highlighted fields below.', fieldErrors });
      return;
    }

    const normalizedPhone = phone.replace(/[\s\-()]/g, '');
    if (
      checkDuplicateAndMark(
        `inquiry|${normalizedPhone}|${businessName.toLowerCase()}|${service}|${objective.toLowerCase()}`
      )
    ) {
      res.status(409).json({
        error: 'This inquiry was already received. You can also continue directly on WhatsApp.',
      });
      return;
    }

    const referenceId = `TM-PK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const submittedAt = new Date().toISOString();
    const extraFields =
      raw.extraFields && typeof raw.extraFields === 'object' ? raw.extraFields : {};

    db.prepare(
      `INSERT INTO inquiries (
        id, reference_id, source_type, form_slug, full_name, business_name, email,
        whatsapp_number, phone_number, industry, city, country, service, challenge,
        monthly_budget, message, extra_fields_json, landing_page, utm_source,
        utm_medium, utm_campaign, status, notes, archived, deleted_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pakistan', ?, '', '', ?, ?, ?, ?, ?, ?, 'New', '', 0, NULL, ?, ?)`
    ).run(
      crypto.randomUUID(),
      referenceId,
      isCustom ? 'custom_inquiry' : 'contact_form',
      isCustom ? 'custom-inquiry-form' : 'contact-form',
      fullName,
      businessName,
      email,
      phone,
      phone,
      industry,
      city,
      service,
      objective,
      JSON.stringify(extraFields),
      landingPage,
      utmSource,
      utmMedium,
      utmCampaign,
      submittedAt,
      submittedAt
    );

    createNotification({
      type: 'inquiry',
      title: `New ${isCustom ? 'Custom Scope' : 'Contact'} Inquiry`,
      message: `${fullName} (${businessName}, ${city}) inquired about ${service}.`,
      referenceId,
    });
    dispatchLeadWebhook({
      type: isCustom ? 'custom_inquiry' : 'contact_form',
      referenceId,
      submittedAt,
      fullName,
      businessName,
      industry,
      city,
      service,
      objective,
      phone,
      email,
    });

    res.status(201).json({
      success: true,
      referenceId,
      submittedAt,
      message: formRow?.success_message || undefined,
    });
  });

  // 2. Dedicated Free Business Audit Form Endpoint
  router.post('/api/audits', (req: Request, res: Response) => {
    const db = getDb();
    const formRow = db
      .prepare("SELECT enabled, success_message FROM forms WHERE slug = 'free-audit-form'")
      .get() as { enabled: number; success_message: string } | undefined;
    if (formRow && !formRow.enabled) {
      res.status(403).json({
        error: 'The Free Business Audit form is currently paused. Please reach out on WhatsApp.',
      });
      return;
    }

    const raw = checkFormGuards(req, res, 'TM-AUD');
    if (!raw) return;

    const fullName = normalizeText(raw.fullName, 100);
    const businessName = normalizeText(raw.businessName, 120);
    const industry = normalizeText(raw.industry, 80);
    const city = normalizeText(raw.city, 80);
    const rawUrl = normalizeText(raw.businessUrl, 300);
    const currentlyRunningAds = normalizeText(raw.currentlyRunningAds, 30);
    const platform = normalizeText(raw.platform, 30);
    const mainChallenge = normalizeText(raw.mainChallenge, 1200);
    const monthlyBudget = normalizeText(raw.monthlyBudget, 100);
    const phone = normalizeText(raw.phone, 25);
    const privacyConsent = raw.privacyConsent === true;
    const landingPage = normalizeText(raw.landingPage, 180) || '/';
    const utmSource = normalizeText(raw.utmSource, 80);
    const utmMedium = normalizeText(raw.utmMedium, 80);
    const utmCampaign = normalizeText(raw.utmCampaign, 120);

    const fieldErrors: Record<string, string> = {};
    if (fullName.length < 2) fieldErrors.fullName = 'Please enter your full name.';
    if (businessName.length < 2) fieldErrors.businessName = 'Please enter your business name.';
    if (industry.length < 2) fieldErrors.industry = 'Please enter your business industry.';
    if (city.length < 2) fieldErrors.city = 'Please enter your city in Pakistan.';

    const validatedUrl = sanitizeHref(rawUrl, false);
    if (!validatedUrl) {
      fieldErrors.businessUrl =
        'Please enter a valid website, Facebook, or Instagram URL (e.g. https://yourbusiness.pk).';
    }
    if (!ALLOWED_RUNNING_ADS.has(currentlyRunningAds)) {
      fieldErrors.currentlyRunningAds = 'Please select whether you are currently running ads.';
    }
    if (!ALLOWED_AUDIT_PLATFORMS.has(platform)) {
      fieldErrors.platform = 'Please select Meta, Google, Both, or Not Sure.';
    }
    if (mainChallenge.length < 5) {
      fieldErrors.mainChallenge = 'Please describe your main advertising challenge.';
    }
    if (monthlyBudget.length < 2) {
      fieldErrors.monthlyBudget = 'Please select or enter an approximate monthly ad budget.';
    }
    if (!isValidPhone(phone)) {
      fieldErrors.phone = 'Please enter a valid WhatsApp number (e.g. +92 300 1234567).';
    }
    if (!privacyConsent) {
      fieldErrors.privacyConsent = 'Please confirm consent so we can review your audit request.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({ error: 'Please review the highlighted audit fields.', fieldErrors });
      return;
    }

    const normalizedPhone = phone.replace(/[\s\-()]/g, '');
    if (
      checkDuplicateAndMark(
        `audit|${normalizedPhone}|${businessName.toLowerCase()}|${validatedUrl}`
      )
    ) {
      res.status(409).json({
        error:
          'An audit request for this business was already submitted. You can also follow up on WhatsApp.',
      });
      return;
    }

    const referenceId = `TM-AUD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const submittedAt = new Date().toISOString();
    const extraCustom: Record<string, unknown> = {};
    if (raw.extraFields && typeof raw.extraFields === 'object' && !Array.isArray(raw.extraFields)) {
      for (const [k, v] of Object.entries(raw.extraFields as Record<string, unknown>).slice(0, 20)) {
        const cleanKey = normalizeText(k, 60);
        if (cleanKey) extraCustom[cleanKey] = normalizeText(v, 500);
      }
    }

    db.prepare(
      `INSERT INTO inquiries (
        id, reference_id, source_type, form_slug, full_name, business_name, email,
        whatsapp_number, phone_number, industry, city, country, service, challenge,
        monthly_budget, message, extra_fields_json, landing_page, utm_source,
        utm_medium, utm_campaign, status, notes, archived, deleted_at, created_at, updated_at
      ) VALUES (?, ?, 'free_audit', 'free-audit-form', ?, ?, '', ?, ?, ?, ?, 'Pakistan', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', '', 0, NULL, ?, ?)`
    ).run(
      crypto.randomUUID(),
      referenceId,
      fullName,
      businessName,
      phone,
      phone,
      industry,
      city,
      platform,
      mainChallenge,
      monthlyBudget,
      mainChallenge,
      JSON.stringify({
        ...extraCustom,
        businessUrl: validatedUrl,
        currentlyRunningAds,
      }),
      landingPage,
      utmSource,
      utmMedium,
      utmCampaign,
      submittedAt,
      submittedAt
    );

    createNotification({
      type: 'free_audit',
      title: 'New Free Business Audit Request',
      message: `${fullName} (${businessName}, ${city}) requested a Free Business Audit for ${platform}.`,
      referenceId,
    });
    dispatchLeadWebhook({
      type: 'free_audit',
      referenceId,
      submittedAt,
      fullName,
      businessName,
      industry,
      city,
      businessUrl: validatedUrl,
      currentlyRunningAds,
      platform,
      mainChallenge,
      monthlyBudget,
      phone,
    });

    res.status(201).json({
      success: true,
      referenceId,
      submittedAt,
      message: formRow?.success_message || undefined,
    });
  });

  // 3. Dedicated Free Consultation Endpoint
  router.post('/api/consultations', (req: Request, res: Response) => {
    const db = getDb();
    const formRow = db
      .prepare("SELECT enabled, success_message FROM forms WHERE slug = 'free-consultation-form'")
      .get() as { enabled: number; success_message: string } | undefined;
    if (formRow && !formRow.enabled) {
      res.status(403).json({
        error: 'The consultation form is currently paused. Please connect directly on WhatsApp.',
      });
      return;
    }

    const raw = checkFormGuards(req, res, 'TM-CON');
    if (!raw) return;

    const fullName = normalizeText(raw.fullName, 100);
    const businessName = normalizeText(raw.businessName, 120);
    const industry = normalizeText(raw.industry, 80);
    const goal = normalizeText(raw.goal, 1200);
    const service = normalizeText(raw.service, 40);
    const phone = normalizeText(raw.phone, 25);
    const privacyConsent = raw.privacyConsent === true;
    const landingPage = normalizeText(raw.landingPage, 180) || '/';
    const utmSource = normalizeText(raw.utmSource, 80);
    const utmMedium = normalizeText(raw.utmMedium, 80);
    const utmCampaign = normalizeText(raw.utmCampaign, 120);

    const fieldErrors: Record<string, string> = {};
    if (fullName.length < 2) fieldErrors.fullName = 'Please enter your name.';
    if (businessName.length < 2) fieldErrors.businessName = 'Please enter your business name.';
    if (industry.length < 2) fieldErrors.industry = 'Please enter your business industry.';
    if (goal.length < 5) fieldErrors.goal = 'Please share your main business goal.';
    if (!ALLOWED_SERVICES.has(service)) {
      fieldErrors.service = 'Please select Meta Ads, Google Ads, Both, or Not Sure.';
    }
    if (!isValidPhone(phone)) {
      fieldErrors.phone = 'Please enter a valid WhatsApp number (e.g. +92 300 1234567).';
    }
    if (!privacyConsent) {
      fieldErrors.privacyConsent = 'Please confirm consent so we can coordinate your consultation.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({ error: 'Please review the highlighted fields.', fieldErrors });
      return;
    }

    const normalizedPhone = phone.replace(/[\s\-()]/g, '');
    if (
      checkDuplicateAndMark(
        `consultation|${normalizedPhone}|${businessName.toLowerCase()}|${service}|${goal.toLowerCase()}`
      )
    ) {
      res.status(409).json({
        error: 'This consultation request was already received. You can also reach out on WhatsApp.',
      });
      return;
    }

    const referenceId = `TM-CON-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const submittedAt = new Date().toISOString();
    const extraCustom: Record<string, unknown> = {};
    if (raw.extraFields && typeof raw.extraFields === 'object' && !Array.isArray(raw.extraFields)) {
      for (const [k, v] of Object.entries(raw.extraFields as Record<string, unknown>).slice(0, 20)) {
        const cleanKey = normalizeText(k, 60);
        if (cleanKey) extraCustom[cleanKey] = normalizeText(v, 500);
      }
    }

    db.prepare(
      `INSERT INTO inquiries (
        id, reference_id, source_type, form_slug, full_name, business_name, email,
        whatsapp_number, phone_number, industry, city, country, service, challenge,
        monthly_budget, message, extra_fields_json, landing_page, utm_source,
        utm_medium, utm_campaign, status, notes, archived, deleted_at, created_at, updated_at
      ) VALUES (?, ?, 'free_consultation', 'free-consultation-form', ?, ?, '', ?, ?, ?, '', 'Pakistan', ?, ?, '', ?, ?, ?, ?, ?, ?, 'New', '', 0, NULL, ?, ?)`
    ).run(
      crypto.randomUUID(),
      referenceId,
      fullName,
      businessName,
      phone,
      phone,
      industry,
      service,
      goal,
      goal,
      JSON.stringify(extraCustom),
      landingPage,
      utmSource,
      utmMedium,
      utmCampaign,
      submittedAt,
      submittedAt
    );

    createNotification({
      type: 'free_consultation',
      title: 'New Free Consultation Request',
      message: `${fullName} (${businessName}) requested a consultation for ${service}.`,
      referenceId,
    });
    dispatchLeadWebhook({
      type: 'free_consultation',
      referenceId,
      submittedAt,
      fullName,
      businessName,
      industry,
      goal,
      service,
      phone,
    });

    res.status(201).json({
      success: true,
      referenceId,
      submittedAt,
      message: formRow?.success_message || undefined,
    });
  });

  // 4. Generic Dynamic Form Submission Endpoint (for custom/edited fields)
  router.post('/api/forms/:slug/submit', (req: Request, res: Response) => {
    const db = getDb();
    const slug = normalizeText(req.params.slug, 80);
    const form = db.prepare('SELECT * FROM forms WHERE slug = ?').get(slug) as
      | Record<string, unknown>
      | undefined;

    if (!form) {
      res.status(404).json({ error: 'Form not found.' });
      return;
    }
    if (!form.enabled) {
      res.status(403).json({ error: 'This form is currently disabled.' });
      return;
    }

    const raw = checkFormGuards(req, res, 'TM-FRM');
    if (!raw) return;

    const fields = JSON.parse(String(form.fields_json || '[]')) as Array<{
      name: string;
      label: string;
      type: string;
      required: boolean;
      minLength?: number;
      maxLength?: number;
    }>;

    const fieldErrors: Record<string, string> = {};
    const values: Record<string, string> = {};

    for (const f of fields) {
      const val = normalizeText(raw[f.name], f.maxLength || 1000);
      if (f.required && !val) {
        fieldErrors[f.name] = `${f.label} is required.`;
        continue;
      }
      if (val) {
        if (f.type === 'email' && !isValidEmail(val)) {
          fieldErrors[f.name] = 'Please enter a valid email address.';
        } else if (f.type === 'phone' && !isValidPhone(val)) {
          fieldErrors[f.name] = 'Please enter a valid phone/WhatsApp number.';
        } else if (f.type === 'url' && !sanitizeHref(val, false)) {
          fieldErrors[f.name] = 'Please enter a valid URL.';
        } else if (f.minLength && val.length < f.minLength) {
          fieldErrors[f.name] = `${f.label} must be at least ${f.minLength} characters.`;
        }
      }
      values[f.name] = val;
    }

    if (raw.privacyConsent !== true) {
      fieldErrors.privacyConsent = 'Please confirm consent before submitting.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({ error: 'Please review the highlighted fields.', fieldErrors });
      return;
    }

    const referenceId = `TM-FRM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const submittedAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO inquiries (
        id, reference_id, source_type, form_slug, full_name, business_name, email,
        whatsapp_number, phone_number, industry, city, country, service, challenge,
        monthly_budget, message, extra_fields_json, landing_page, utm_source,
        utm_medium, utm_campaign, status, notes, archived, deleted_at, created_at, updated_at
      ) VALUES (?, ?, 'other_form', ?, ?, ?, ?, ?, ?, ?, ?, 'Pakistan', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', '', 0, NULL, ?, ?)`
    ).run(
      crypto.randomUUID(),
      referenceId,
      slug,
      values.fullName || 'Visitor',
      values.businessName || '',
      values.email || '',
      values.phone || '',
      values.phone || '',
      values.industry || '',
      values.city || '',
      values.service || '',
      values.objective || values.goal || values.mainChallenge || '',
      values.monthlyBudget || '',
      values.objective || values.goal || values.message || '',
      JSON.stringify(values),
      normalizeText(raw.landingPage, 180) || '/',
      normalizeText(raw.utmSource, 80),
      normalizeText(raw.utmMedium, 80),
      normalizeText(raw.utmCampaign, 120),
      submittedAt,
      submittedAt
    );

    createNotification({
      type: 'form_submission',
      title: `New Submission: ${String(form.title)}`,
      message: `${values.fullName || 'Visitor'} submitted ${String(form.title)}.`,
      referenceId,
    });

    res.status(201).json({
      success: true,
      referenceId,
      submittedAt,
      message: String(form.success_message || 'Submitted successfully.'),
    });
  });

  // Public Website Visitor Accounts (STRICTLY SEPARATE FROM ADMIN)
  router.post('/api/public/auth/google', async (req: Request, res: Response) => {
    const idToken = normalizeText((req.body as Record<string, unknown>)?.idToken, 4096);
    if (!idToken) {
      res.status(400).json({ error: 'Missing Google sign-in token.' });
      return;
    }
    const decoded = await verifyFirebaseToken(idToken);
    if (!decoded || !decoded.email || !decoded.emailVerified) {
      res.status(401).json({ error: 'Unable to verify Google account.' });
      return;
    }

    const db = getDb();
    const nowIso = new Date().toISOString();
    let user = db
      .prepare('SELECT * FROM public_users WHERE email = ?')
      .get(decoded.email) as Record<string, unknown> | undefined;

    if (user && user.status === 'suspended') {
      res.status(403).json({ error: 'This website account has been suspended.' });
      return;
    }

    if (!user) {
      const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(
        `INSERT INTO public_users (id, uid, email, full_name, business_name, provider, password_hash, status, session_revoked_after, created_at, last_login_at)
         VALUES (?, ?, ?, ?, '', 'google', NULL, 'active', 0, ?, ?)`
      ).run(id, decoded.uid, decoded.email, decoded.name || decoded.email.split('@')[0], nowIso, nowIso);
      user = db.prepare('SELECT * FROM public_users WHERE id = ?').get(id) as Record<string, unknown>;
    } else {
      db.prepare('UPDATE public_users SET last_login_at = ?, uid = ?, provider = ? WHERE id = ?').run(
        nowIso,
        decoded.uid,
        'google',
        String(user.id)
      );
      user.provider = 'google';
    }

    const adminRow = db.prepare('SELECT email FROM admin_account LIMIT 1').get() as
      | { email: string }
      | undefined;
    const isAdminOwner = Boolean(
      adminRow && decoded.email.toLowerCase() === adminRow.email.toLowerCase()
    );

    const rawToken = generateOpaqueToken();
    const nowMs = Date.now();
    db.prepare(
      `INSERT INTO public_user_sessions (id, user_id, token_hash, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, NULL)`
    ).run(
      crypto.randomUUID(),
      String(user.id),
      hashToken(rawToken),
      nowMs,
      nowMs + 7 * 86400_000
    );

    res.json({
      token: rawToken,
      user: {
        id: String(user.id),
        email: String(user.email),
        fullName: String(user.full_name),
        provider: 'google',
        isAdminOwner,
      },
    });
  });

  router.post('/api/public/auth/register', (req: Request, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const email = normalizeText(raw.email, 160).toLowerCase();
    const password = typeof raw.password === 'string' ? raw.password : '';
    const fullName = normalizeText(raw.fullName, 100);
    const businessName = normalizeText(raw.businessName, 120);

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }

    const db = getDb();
    const adminRow = db.prepare('SELECT email FROM admin_account LIMIT 1').get() as
      | { email: string }
      | undefined;
    if (adminRow && email === adminRow.email.toLowerCase()) {
      res.status(403).json({
        error:
          'This email belongs to the agency owner. Use "Continue with Google" or open the Super Admin Portal.',
      });
      return;
    }

    const existing = db.prepare('SELECT id FROM public_users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const uid = `local_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const nowIso = new Date().toISOString();

    db.prepare(
      `INSERT INTO public_users (id, uid, email, full_name, business_name, provider, password_hash, status, session_revoked_after, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, 'email', ?, 'active', 0, ?, ?)`
    ).run(id, uid, email, fullName, businessName, hashPassword(password), nowIso, nowIso);

    const rawToken = generateOpaqueToken();
    const nowMs = Date.now();
    db.prepare(
      `INSERT INTO public_user_sessions (id, user_id, token_hash, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, NULL)`
    ).run(crypto.randomUUID(), id, hashToken(rawToken), nowMs, nowMs + 7 * 86400_000);

    res.status(201).json({
      token: rawToken,
      user: {
        id,
        email,
        fullName,
        businessName,
        provider: 'email',
        isAdminOwner: false,
      },
    });
  });

  router.post('/api/public/auth/login', (req: Request, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const email = normalizeText(raw.email, 160).toLowerCase();
    const password = typeof raw.password === 'string' ? raw.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter both email and password.' });
      return;
    }

    const db = getDb();
    const user = db
      .prepare('SELECT * FROM public_users WHERE email = ?')
      .get(email) as Record<string, unknown> | undefined;

    if (!user || !verifyPassword(password, user.password_hash ? String(user.password_hash) : null)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This website account has been suspended.' });
      return;
    }

    db.prepare('UPDATE public_users SET last_login_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      String(user.id)
    );

    const rawToken = generateOpaqueToken();
    const nowMs = Date.now();
    db.prepare(
      `INSERT INTO public_user_sessions (id, user_id, token_hash, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, NULL)`
    ).run(
      crypto.randomUUID(),
      String(user.id),
      hashToken(rawToken),
      nowMs,
      nowMs + 7 * 86400_000
    );

    res.json({
      token: rawToken,
      user: {
        id: String(user.id),
        email: String(user.email),
        fullName: String(user.full_name),
        businessName: String(user.business_name || ''),
        provider: String(user.provider),
        isAdminOwner: false,
      },
    });
  });

  router.get('/api/public/auth/me', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Not signed in' });
      return;
    }
    const db = getDb();
    const row = db
      .prepare(
        `SELECT u.id, u.email, u.full_name, u.business_name, u.provider, u.status, u.session_revoked_after,
                s.created_at, s.expires_at, s.revoked_at
         FROM public_user_sessions s
         JOIN public_users u ON u.id = s.user_id
         WHERE s.token_hash = ?`
      )
      .get(hashToken(token)) as Record<string, unknown> | undefined;

    if (
      !row ||
      row.revoked_at !== null ||
      Date.now() > Number(row.expires_at) ||
      row.status === 'suspended' ||
      Number(row.created_at) < Number(row.session_revoked_after || 0)
    ) {
      res.status(401).json({ error: 'Session expired or revoked' });
      return;
    }

    const adminRow = db.prepare('SELECT email FROM admin_account LIMIT 1').get() as
      | { email: string }
      | undefined;
    const isAdminOwner = Boolean(
      adminRow &&
        String(row.provider) === 'google' &&
        String(row.email).toLowerCase() === adminRow.email.toLowerCase()
    );

    res.json({
      user: {
        id: String(row.id),
        email: String(row.email),
        fullName: String(row.full_name),
        businessName: String(row.business_name || ''),
        provider: String(row.provider),
        isAdminOwner,
      },
    });
  });

  router.post('/api/public/auth/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      getDb()
        .prepare('UPDATE public_user_sessions SET revoked_at = ? WHERE token_hash = ?')
        .run(Date.now(), hashToken(token));
    }
    res.json({ ok: true });
  });

  // Safe Uploaded Media Serving (path traversal hardened)
  router.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = path.basename(String(req.params.filename || ''));
    if (!rawName || !/^[a-zA-Z0-9_.\-]+$/.test(rawName)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Dynamic robots.txt & sitemap.xml driven by SEO settings & published pages/policies
  router.get('/robots.txt', (req: Request, res: Response) => {
    const db = getDb();
    const seoRow = db.prepare("SELECT value_json FROM seo_settings WHERE key = 'config'").get() as
      | { value_json: string }
      | undefined;
    const seo = seoRow ? (JSON.parse(seoRow.value_json) as { siteUrl?: string; robotsTxt?: string; sitemapEnabled?: boolean }) : {};
    const baseUrl = resolveBaseUrl(req, seo.siteUrl);
    const body = (seo.robotsTxt || 'User-agent: *\nAllow: /\nDisallow: /admin').trim();
    const sitemapLine = seo.sitemapEnabled !== false ? `\n\nSitemap: ${baseUrl}/sitemap.xml\n` : '\n';
    res.type('text/plain');
    res.send(`${body}${sitemapLine}`);
  });

  router.get('/sitemap.xml', (req: Request, res: Response) => {
    const db = getDb();
    const seoRow = db.prepare("SELECT value_json FROM seo_settings WHERE key = 'config'").get() as
      | { value_json: string }
      | undefined;
    const seo = seoRow ? (JSON.parse(seoRow.value_json) as { siteUrl?: string; sitemapEnabled?: boolean; sitemapFrequency?: string }) : {};
    if (seo.sitemapEnabled === false) {
      res.status(404).send('Sitemap disabled');
      return;
    }
    const baseUrl = resolveBaseUrl(req, seo.siteUrl);
    const pages = db
      .prepare("SELECT slug, noindex, updated_at FROM site_pages WHERE status = 'published'")
      .all() as Array<{ slug: string; noindex: number; updated_at: string }>;
    const policies = db
      .prepare("SELECT slug, updated_at FROM policies WHERE status = 'published'")
      .all() as Array<{ slug: string; updated_at: string }>;

    const freq = seo.sitemapFrequency || 'monthly';
    const entries: Array<{ loc: string; lastmod: string }> = [];
    for (const p of pages) {
      if (p.noindex) continue;
      const route = p.slug === '/' ? '/' : p.slug.startsWith('/') ? p.slug : `/p/${p.slug}`;
      entries.push({ loc: `${baseUrl}${route}`, lastmod: String(p.updated_at).split('T')[0] });
    }
    for (const pol of policies) {
      const route = pol.slug.startsWith('/') ? pol.slug : `/${pol.slug}`;
      entries.push({ loc: `${baseUrl}${route}`, lastmod: String(pol.updated_at).split('T')[0] });
    }

    const xmlUrls = entries
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <changefreq>${escapeXml(freq)}</changefreq>\n  </url>`
      )
      .join('\n');

    res.type('application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlUrls}\n</urlset>\n`
    );
  });

  return router;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveBaseUrl(req: Request, configuredSiteUrl?: string): string {
  const configured = configuredSiteUrl || process.env.APP_URL || process.env.VITE_SITE_URL;
  if (configured && /^https?:\/\//i.test(configured) && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}
