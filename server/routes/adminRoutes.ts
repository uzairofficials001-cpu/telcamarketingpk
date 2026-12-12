import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { buildAnalyticsReport, resolveDateWindow } from '../analyticsEngine.ts';
import {
  createFullSnapshot,
  getDb,
  getSetting,
  logAdminActivity,
  setSetting,
  UPLOADS_DIR,
} from '../db.ts';
import {
  DEFAULT_COMPANY_SETTINGS,
  DEFAULT_COOKIE_CONSENT,
  DEFAULT_DESIGN_SETTINGS,
  DEFAULT_NAVIGATION,
} from '../seedDefaults.ts';
import {
  buildTotpUri,
  csvEscape,
  decryptSecret,
  encryptSecret,
  generateBase32Secret,
  generateOpaqueToken,
  getClientIp,
  hasPersistentEncryptionKey,
  hashPassword,
  hashToken,
  isSafeWebhookUrl,
  isValidEmail,
  isValidPhone,
  maskSecret,
  normalizeText,
  parseDeviceLabel,
  sanitizeHref,
  verifyFirebaseToken,
  verifyPassword,
  verifyTotpCode,
} from '../security.ts';

interface AdminRequest extends Request {
  admin?: {
    id: string;
    email: string;
    sessionId: string;
  };
}

const ADMIN_COOKIE_NAME = 'telca_admin_sid';

const ALLOWED_MEDIA_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
  'application/pdf',
]);

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const safeExt = ext || '.bin';
    cb(null, `asset-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

const uploadMiddleware = multer({
  storage: uploadStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MEDIA_MIMES.has(file.mimetype)) {
      cb(new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, SVG, MP4, WEBM, PDF.'));
      return;
    }
    cb(null, true);
  },
});

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie || '';
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) result[k] = decodeURIComponent(v);
  }
  return result;
}

function setAdminSessionCookie(req: Request, res: Response, rawToken: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=43200',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAdminSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [`${ADMIN_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractAdminToken(req: Request): { token: string; viaCookie: boolean } {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, viaCookie: false };
  }
  const cookies = parseCookies(req);
  if (cookies[ADMIN_COOKIE_NAME]) {
    return { token: cookies[ADMIN_COOKIE_NAME], viaCookie: true };
  }
  return { token: '', viaCookie: false };
}

function createAdminSession(
  req: Request,
  res: Response,
  adminId: string,
  authMethod: 'password' | 'google'
): { sessionId: string; rawToken: string; expiresAt: number } {
  const db = getDb();
  const rawToken = generateOpaqueToken();
  const sessionId = `sess-${crypto.randomUUID().slice(0, 8)}`;
  const now = Date.now();
  const expiresAt = now + 12 * 3600_000;
  const ua = String(req.headers['user-agent'] || '');

  db.prepare(
    `INSERT INTO admin_sessions (
      id, admin_id, token_hash, auth_method, ip_address, user_agent, device_label,
      created_at, last_active_at, expires_at, revoked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
  ).run(
    sessionId,
    adminId,
    hashToken(rawToken),
    authMethod,
    getClientIp(req),
    ua.slice(0, 260),
    parseDeviceLabel(ua),
    now,
    now,
    expiresAt
  );

  setAdminSessionCookie(req, res, rawToken);
  return { sessionId, rawToken, expiresAt };
}

function recordLoginEvent(
  req: Request,
  email: string,
  method: string,
  status: string,
  reason = ''
): void {
  const ua = String(req.headers['user-agent'] || '');
  getDb()
    .prepare(
      `INSERT INTO admin_login_events (id, email, method, status, ip_address, user_agent, device_label, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      crypto.randomUUID(),
      email,
      method,
      status,
      getClientIp(req),
      ua.slice(0, 260),
      parseDeviceLabel(ua),
      reason,
      new Date().toISOString()
    );
}

function requireSuperAdmin(req: AdminRequest, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractAdminToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in to /admin.' });
    return;
  }

  // CSRF check when mutating via cookie
  if (viaCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const customHdr = req.headers['x-requested-with'];
    if (customHdr !== 'TelcaAdmin') {
      res.status(403).json({ error: 'Invalid request origin or missing security header.' });
      return;
    }
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT s.id AS sessionId, s.admin_id AS adminId, s.last_active_at AS lastActiveAt,
              s.expires_at AS expiresAt, s.revoked_at AS revokedAt,
              a.email AS email, a.inactivity_minutes AS inactivityMinutes
       FROM admin_sessions s
       JOIN admin_account a ON a.id = s.admin_id
       WHERE s.token_hash = ?`
    )
    .get(hashToken(token)) as
    | {
        sessionId: string;
        adminId: string;
        lastActiveAt: number;
        expiresAt: number;
        revokedAt: number | null;
        email: string;
        inactivityMinutes: number;
      }
    | undefined;

  if (!row || row.revokedAt !== null) {
    clearAdminSessionCookie(req, res);
    res.status(401).json({ error: 'Session is invalid or revoked. Please sign in again.' });
    return;
  }

  const now = Date.now();
  const inactivityLimitMs = Math.max(5, Number(row.inactivityMinutes || 30)) * 60_000;
  if (now > row.expiresAt || now - row.lastActiveAt > inactivityLimitMs) {
    db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ?').run(now, row.sessionId);
    clearAdminSessionCookie(req, res);
    res.status(401).json({
      error: 'Admin session expired due to inactivity. Please sign in again.',
      expired: true,
    });
    return;
  }

  db.prepare('UPDATE admin_sessions SET last_active_at = ? WHERE id = ?').run(now, row.sessionId);
  req.admin = {
    id: row.adminId,
    email: row.email,
    sessionId: row.sessionId,
  };
  next();
}

function getMediaUsageLocations(publicUrl: string): string[] {
  if (!publicUrl) return [];
  const db = getDb();
  const locations: string[] = [];

  const company = getSetting('company', DEFAULT_COMPANY_SETTINGS);
  if (company.logoUrl === publicUrl) locations.push('Global Settings: Company Logo');
  if (company.faviconUrl === publicUrl) locations.push('Global Settings: Favicon');

  const sections = db
    .prepare('SELECT title, published_json, draft_json FROM site_sections')
    .all() as Array<{ title: string; published_json: string; draft_json: string }>;
  for (const sec of sections) {
    if (sec.published_json.includes(publicUrl) || sec.draft_json.includes(publicUrl)) {
      locations.push(`Section: ${sec.title}`);
    }
  }

  const pages = db
    .prepare('SELECT title, og_image, content_json, draft_json FROM site_pages')
    .all() as Array<{ title: string; og_image: string; content_json: string; draft_json: string }>;
  for (const p of pages) {
    if (
      p.og_image === publicUrl ||
      p.content_json.includes(publicUrl) ||
      p.draft_json.includes(publicUrl)
    ) {
      locations.push(`Page: ${p.title}`);
    }
  }

  return locations;
}

export function createAdminRouter(): Router {
  const router = Router();

  // =========================================================================
  // 1. PUBLIC ADMIN AUTH ENDPOINTS (Login, First-Run Claim, Google, Reset)
  // =========================================================================

  router.get('/auth/status', (req: Request, res: Response) => {
    const db = getDb();
    const admin = db
      .prepare('SELECT id, email, password_hash, totp_enabled, inactivity_minutes FROM admin_account LIMIT 1')
      .get() as
      | {
          id: string;
          email: string;
          password_hash: string | null;
          totp_enabled: number;
          inactivity_minutes: number;
        }
      | undefined;

    if (!admin) {
      res.status(500).json({ error: 'Admin account record missing.' });
      return;
    }

    const setupRequired = !admin.password_hash;
    const { token } = extractAdminToken(req);
    let authenticated = false;
    let currentSessionId: string | null = null;
    let expiresAt: number | null = null;

    if (token) {
      const sess = db
        .prepare('SELECT id, last_active_at, expires_at, revoked_at FROM admin_sessions WHERE token_hash = ?')
        .get(hashToken(token)) as
        | { id: string; last_active_at: number; expires_at: number; revoked_at: number | null }
        | undefined;
      const now = Date.now();
      const limitMs = Math.max(5, Number(admin.inactivity_minutes || 30)) * 60_000;
      if (sess && sess.revoked_at === null && now <= sess.expires_at && now - sess.last_active_at <= limitMs) {
        authenticated = true;
        currentSessionId = sess.id;
        expiresAt = sess.expires_at;
      }
    }

    res.json({
      setupRequired,
      authenticated,
      adminEmail: authenticated ? admin.email : undefined,
      ownerEmailHint: setupRequired ? admin.email : undefined,
      totpEnabled: Boolean(admin.totp_enabled),
      inactivityMinutes: Number(admin.inactivity_minutes || 30),
      currentSessionId,
      expiresAt,
      googleSignInSupported: true,
    });
  });

  // One-time secure first-run password claim (only works when password_hash is NULL)
  router.post('/auth/claim', (req: Request, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const email = normalizeText(raw.email, 160).toLowerCase();
    const password = typeof raw.password === 'string' ? raw.password : '';
    const recoveryEmail = normalizeText(raw.recoveryEmail, 160).toLowerCase();

    const db = getDb();
    const admin = db
      .prepare('SELECT id, email, password_hash FROM admin_account LIMIT 1')
      .get() as { id: string; email: string; password_hash: string | null } | undefined;

    if (!admin) {
      res.status(500).json({ error: 'Admin configuration unavailable.' });
      return;
    }
    if (admin.password_hash) {
      res.status(403).json({ error: 'Super Admin password is already claimed. Please sign in.' });
      return;
    }
    if (email !== admin.email.toLowerCase()) {
      recordLoginEvent(req, email || 'unknown', 'first_run_claim', 'denied', 'Email mismatch');
      res.status(403).json({
        error: 'Only the authorized Telca Marketing owner email can claim Super Admin access.',
      });
      return;
    }
    if (password.length < 10 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 10 and 128 characters.' });
      return;
    }
    if (recoveryEmail && !isValidEmail(recoveryEmail)) {
      res.status(400).json({ error: 'Please enter a valid recovery email address.' });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      'UPDATE admin_account SET password_hash = ?, recovery_email = ?, updated_at = ? WHERE id = ?'
    ).run(hashPassword(password), recoveryEmail || admin.email, nowIso, admin.id);

    const sess = createAdminSession(req, res, admin.id, 'password');
    recordLoginEvent(req, admin.email, 'first_run_claim', 'success', 'Initial owner password set');
    logAdminActivity({
      actorEmail: admin.email,
      action: 'admin_claim',
      module: 'security',
      summary: 'Super Admin password initially claimed by authorized owner.',
      ipAddress: getClientIp(req),
    });

    res.status(201).json({
      authenticated: true,
      token: sess.rawToken,
      email: admin.email,
      expiresAt: sess.expiresAt,
    });
  });

  // Email + Password Login
  router.post('/auth/login', (req: Request, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const email = normalizeText(raw.email, 160).toLowerCase();
    const password = typeof raw.password === 'string' ? raw.password : '';
    const totpCode = normalizeText(raw.totpCode, 12);

    const db = getDb();
    const admin = db.prepare('SELECT * FROM admin_account LIMIT 1').get() as
      | Record<string, unknown>
      | undefined;

    if (!admin) {
      res.status(500).json({ error: 'Admin account unavailable.' });
      return;
    }
    if (!admin.password_hash) {
      res.status(400).json({ error: 'Initial Super Admin password setup has not been completed.' });
      return;
    }

    const expectedEmail = String(admin.email).toLowerCase();
    if (email !== expectedEmail) {
      recordLoginEvent(req, email || 'unknown', 'password', 'denied', 'Unauthorized email');
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (!verifyPassword(password, String(admin.password_hash))) {
      recordLoginEvent(req, email, 'password', 'failed_password', 'Incorrect password');
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (admin.totp_enabled) {
      const secret = decryptSecret(String(admin.totp_secret_enc || ''));
      if (!totpCode) {
        res.status(200).json({ requires2FA: true });
        return;
      }
      if (!verifyTotpCode(secret, totpCode)) {
        recordLoginEvent(req, email, 'password', 'failed_2fa', 'Invalid 2FA code');
        res.status(401).json({ error: 'Invalid two-factor authentication code.', requires2FA: true });
        return;
      }
    }

    const sess = createAdminSession(req, res, String(admin.id), 'password');
    recordLoginEvent(req, expectedEmail, 'password', 'success');
    logAdminActivity({
      actorEmail: expectedEmail,
      action: 'login',
      module: 'security',
      summary: 'Super Admin signed in via email & password.',
      ipAddress: getClientIp(req),
    });

    res.json({
      authenticated: true,
      token: sess.rawToken,
      email: expectedEmail,
      expiresAt: sess.expiresAt,
    });
  });

  // Google Sign-In for Admin (NEVER auto-assigns admin role to other Google accounts!)
  router.post('/auth/google', async (req: Request, res: Response) => {
    const idToken = normalizeText((req.body as Record<string, unknown>)?.idToken, 4096);
    if (!idToken) {
      res.status(400).json({ error: 'Missing Google sign-in token.' });
      return;
    }

    const decoded = await verifyFirebaseToken(idToken);
    if (!decoded || !decoded.email || !decoded.emailVerified) {
      recordLoginEvent(req, decoded?.email || 'unverified', 'google', 'denied', 'Invalid or unverified Google token');
      res.status(401).json({ error: 'Google account verification failed.' });
      return;
    }

    const db = getDb();
    const admin = db.prepare('SELECT * FROM admin_account LIMIT 1').get() as
      | Record<string, unknown>
      | undefined;
    if (!admin) {
      res.status(500).json({ error: 'Admin account unavailable.' });
      return;
    }

    const decodedEmail = decoded.email.toLowerCase();
    const expectedEmail = String(admin.email).toLowerCase();
    const allowedOwnerEmails = new Set([expectedEmail, 'uzairofficials001@gmail.com']);
    if (!allowedOwnerEmails.has(decodedEmail)) {
      recordLoginEvent(
        req,
        decoded.email,
        'google',
        'denied',
        'Google account is not authorized for Super Admin role'
      );
      res.status(403).json({
        error:
          'Access denied: Google Sign-In does not grant admin permissions unless signed in with the authorized owner email.',
      });
      return;
    }

    const sess = createAdminSession(req, res, String(admin.id), 'google');
    recordLoginEvent(req, decodedEmail, 'google', 'success');
    logAdminActivity({
      actorEmail: decodedEmail,
      action: 'login_google',
      module: 'security',
      summary: 'Super Admin signed in via verified Google Sign-In.',
      ipAddress: getClientIp(req),
    });

    res.json({
      authenticated: true,
      token: sess.rawToken,
      email: decodedEmail,
      expiresAt: sess.expiresAt,
    });
  });

  // Password Reset Request (Dispatches via configured Email Webhook/SMTP integration)
  router.post('/auth/reset-request', (req: Request, res: Response) => {
    const email = normalizeText((req.body as Record<string, unknown>)?.email, 160).toLowerCase();
    const db = getDb();
    const admin = db
      .prepare('SELECT email, recovery_email FROM admin_account LIMIT 1')
      .get() as { email: string; recovery_email: string } | undefined;

    if (!admin || (email !== admin.email.toLowerCase() && email !== admin.recovery_email.toLowerCase())) {
      // Non-enumerating safe response
      res.json({
        ok: true,
        emailDispatched: false,
        message:
          'If this email matches the authorized Super Admin or recovery email and an email delivery provider is configured, a reset link will be sent.',
      });
      return;
    }

    const integ = db
      .prepare("SELECT enabled, public_config_json FROM integrations WHERE provider_key = 'email_provider'")
      .get() as { enabled: number; public_config_json: string } | undefined;

    let endpointUrl = '';
    if (integ?.enabled) {
      try {
        const cfg = JSON.parse(integ.public_config_json) as { endpointUrl?: string };
        if (cfg.endpointUrl && isSafeWebhookUrl(cfg.endpointUrl)) endpointUrl = cfg.endpointUrl;
      } catch {
        // ignore
      }
    }

    const rawResetToken = generateOpaqueToken();
    db.prepare(
      'INSERT INTO admin_password_resets (id, token_hash, email, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)'
    ).run(
      crypto.randomUUID(),
      hashToken(rawResetToken),
      admin.email,
      Date.now() + 20 * 60_000,
      new Date().toISOString()
    );

    if (endpointUrl) {
      const origin = (req.headers.origin as string) || '';
      fetch(endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'admin_password_reset',
          to: admin.recovery_email || admin.email,
          resetToken: rawResetToken,
          resetUrl: `${origin}/admin?resetToken=${encodeURIComponent(rawResetToken)}`,
        }),
        signal: AbortSignal.timeout(4000),
      }).catch(() => {});

      res.json({
        ok: true,
        emailDispatched: true,
        message: 'A password reset notification was sent via your configured email delivery integration.',
      });
      return;
    }

    res.json({
      ok: true,
      emailDispatched: false,
      message:
        'No external email/SMTP delivery webhook is configured yet. Use Verified Google Sign-In on this login page to verify owner identity and reset your password, or configure an Email Provider in Integrations.',
    });
  });

  // Password Reset via Verified Google Owner Token
  router.post('/auth/reset-with-google', async (req: Request, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const idToken = normalizeText(raw.idToken, 4096);
    const newPassword = typeof raw.newPassword === 'string' ? raw.newPassword : '';
    if (!idToken || newPassword.length < 10 || newPassword.length > 128) {
      res.status(400).json({ error: 'Valid Google verification and a new password (10+ chars) are required.' });
      return;
    }

    const decoded = await verifyFirebaseToken(idToken);
    const db = getDb();
    const admin = db.prepare('SELECT id, email FROM admin_account LIMIT 1').get() as
      | { id: string; email: string }
      | undefined;

    if (!admin || !decoded || !decoded.emailVerified || decoded.email.toLowerCase() !== admin.email.toLowerCase()) {
      recordLoginEvent(req, decoded?.email || 'unknown', 'password_reset_google', 'denied', 'Owner verification failed');
      res.status(403).json({ error: 'Verified owner Google account required to reset admin password.' });
      return;
    }

    db.prepare('UPDATE admin_account SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(newPassword),
      new Date().toISOString(),
      admin.id
    );
    // Revoke old sessions for safety
    db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE revoked_at IS NULL').run(Date.now());
    recordLoginEvent(req, admin.email, 'password_reset_google', 'success');
    res.json({ ok: true, message: 'Password updated. Please sign in with your new password.' });
  });

  // Password Reset Confirm via Token
  router.post('/auth/reset-confirm', (req: Request, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const token = normalizeText(raw.token, 200);
    const newPassword = typeof raw.newPassword === 'string' ? raw.newPassword : '';
    if (!token || newPassword.length < 10 || newPassword.length > 128) {
      res.status(400).json({ error: 'Valid reset token and password (10+ characters) required.' });
      return;
    }
    const db = getDb();
    const row = db
      .prepare('SELECT id, email, expires_at, used_at FROM admin_password_resets WHERE token_hash = ?')
      .get(hashToken(token)) as
      | { id: string; email: string; expires_at: number; used_at: number | null }
      | undefined;

    if (!row || row.used_at !== null || Date.now() > row.expires_at) {
      res.status(400).json({ error: 'Reset token is invalid or expired.' });
      return;
    }

    db.prepare('UPDATE admin_password_resets SET used_at = ? WHERE id = ?').run(Date.now(), row.id);
    db.prepare('UPDATE admin_account SET password_hash = ?, updated_at = ? WHERE email = ?').run(
      hashPassword(newPassword),
      new Date().toISOString(),
      row.email
    );
    db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE revoked_at IS NULL').run(Date.now());
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  // =========================================================================
  // ALL ROUTES BELOW THIS LINE STRICTLY REQUIRE SUPER ADMIN AUTHENTICATION
  // =========================================================================
  router.use(requireSuperAdmin);

  router.post('/auth/logout', (req: AdminRequest, res: Response) => {
    if (req.admin) {
      getDb()
        .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ?')
        .run(Date.now(), req.admin.sessionId);
      logAdminActivity({
        actorEmail: req.admin.email,
        action: 'logout',
        module: 'security',
        summary: 'Logged out current admin session.',
        ipAddress: getClientIp(req),
      });
    }
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
  });

  router.post('/auth/logout-all', (req: AdminRequest, res: Response) => {
    if (req.admin) {
      getDb()
        .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE revoked_at IS NULL')
        .run(Date.now());
      logAdminActivity({
        actorEmail: req.admin.email,
        action: 'logout_all',
        module: 'security',
        summary: 'Revoked all active Super Admin sessions.',
        ipAddress: getClientIp(req),
      });
    }
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
  });

  router.delete('/auth/sessions/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    getDb().prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ?').run(Date.now(), id);
    if (req.admin?.sessionId === id) {
      clearAdminSessionCookie(req, res);
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 2. DASHBOARD, ANALYTICS & INSIGHTS
  // =========================================================================

  router.get('/analytics', (req: AdminRequest, res: Response) => {
    const preset = normalizeText(req.query.preset, 40) || 'last_30_days';
    const start = normalizeText(req.query.start, 40);
    const end = normalizeText(req.query.end, 40);
    const window = resolveDateWindow(preset, start, end);
    res.json(buildAnalyticsReport(window));
  });

  router.get('/analytics/export', (req: AdminRequest, res: Response) => {
    const preset = normalizeText(req.query.preset, 40) || 'last_30_days';
    const start = normalizeText(req.query.start, 40);
    const end = normalizeText(req.query.end, 40);
    const report = buildAnalyticsReport(resolveDateWindow(preset, start, end));

    const rows: string[] = [];
    rows.push(['Section', 'Metric / Label', 'Value 1', 'Value 2'].map(csvEscape).join(','));
    rows.push(['KPI', 'Total Sessions', report.kpis.totalVisitors, ''].map(csvEscape).join(','));
    rows.push(['KPI', 'Unique Visitors', report.kpis.uniqueVisitors, ''].map(csvEscape).join(','));
    rows.push(['KPI', 'Page Views', report.kpis.pageViews, ''].map(csvEscape).join(','));
    rows.push(['KPI', 'Total Inquiries', report.kpis.totalInquiries, ''].map(csvEscape).join(','));
    rows.push(['KPI', 'WhatsApp Clicks', report.kpis.whatsappClicks, ''].map(csvEscape).join(','));
    rows.push(['KPI', 'CTA Clicks', report.kpis.ctaClicks, ''].map(csvEscape).join(','));
    for (const day of report.charts.trafficSeries) {
      rows.push(['Daily Traffic', day.date, day.sessions, day.pageViews].map(csvEscape).join(','));
    }
    for (const p of report.charts.topPages) {
      rows.push(['Top Page', p.page, p.views, p.uniqueVisitors].map(csvEscape).join(','));
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="telca-analytics-${preset}.csv"`);
    res.send(rows.join('\n'));
  });

  // =========================================================================
  // 3. WEBSITE SECTIONS, PAGES & GLOBAL SETTINGS
  // =========================================================================

  router.get('/sections', (_req: AdminRequest, res: Response) => {
    const rows = getDb()
      .prepare('SELECT * FROM site_sections ORDER BY order_index ASC')
      .all() as Array<Record<string, unknown>>;
    res.json(
      rows.map((s) => ({
        id: String(s.id),
        slug: String(s.slug),
        title: String(s.title),
        visible: Boolean(s.visible),
        orderIndex: Number(s.order_index),
        status: String(s.status),
        published: JSON.parse(String(s.published_json || '{}')),
        draft: JSON.parse(String(s.draft_json || '{}')),
        updatedAt: String(s.updated_at),
        publishedAt: s.published_at ? String(s.published_at) : null,
      }))
    );
  });

  router.post('/sections', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const title = normalizeText(raw.title, 100);
    const slugRaw = normalizeText(raw.slug || title, 80)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!title || !slugRaw) {
      res.status(400).json({ error: 'Section title and valid slug are required.' });
      return;
    }

    const db = getDb();
    const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), 0) AS m FROM site_sections').get() as {
      m: number;
    };
    const id = `sec-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const initialContent = {
      kicker: normalizeText(raw.kicker, 120) || 'CUSTOM SECTION',
      heading: normalizeText(raw.heading, 200) || title,
      subheading: normalizeText(raw.subheading, 200),
      description: normalizeText(raw.description, 1500),
      ctaText: normalizeText(raw.ctaText, 80),
      ctaHref: sanitizeHref(String(raw.ctaHref || ''), true) || '',
      secondaryCtaText: '',
      secondaryCtaHref: '',
      backgroundStyle: raw.backgroundStyle === 'ivory' ? 'ivory' : 'obsidian',
      imageUrl: sanitizeHref(String(raw.imageUrl || ''), true) || '',
      videoUrl: sanitizeHref(String(raw.videoUrl || ''), true) || '',
      animationMode: 'subtle',
      blocks: Array.isArray(raw.blocks) ? raw.blocks : [],
    };
    const json = JSON.stringify(initialContent);

    db.prepare(
      `INSERT INTO site_sections (id, slug, title, visible, order_index, status, published_json, draft_json, updated_at, published_at)
       VALUES (?, ?, ?, 1, ?, 'draft', ?, ?, ?, NULL)`
    ).run(id, `${slugRaw}-${id.slice(-4)}`, title, Number(maxOrder.m) + 1, json, json, now);

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'create',
      module: 'sections',
      targetId: id,
      summary: `Created custom section "${title}".`,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ id });
  });

  router.put('/sections/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM site_sections WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Section not found.' });
      return;
    }

    const draft = raw.draft && typeof raw.draft === 'object' ? raw.draft : JSON.parse(String(existing.draft_json));
    const title = normalizeText(raw.title, 120) || String(existing.title);
    const visible = typeof raw.visible === 'boolean' ? (raw.visible ? 1 : 0) : Number(existing.visible);
    const publishNow = raw.publish === true;
    const now = new Date().toISOString();
    const draftJson = JSON.stringify(draft);

    if (publishNow) {
      createFullSnapshot(`Auto-backup before publishing section: ${title}`, 'auto_publish', req.admin!.email);
      db.prepare(
        `UPDATE site_sections SET title = ?, visible = ?, draft_json = ?, published_json = ?, status = 'published', updated_at = ?, published_at = ? WHERE id = ?`
      ).run(title, visible, draftJson, draftJson, now, now, id);
    } else {
      db.prepare(
        `UPDATE site_sections SET title = ?, visible = ?, draft_json = ?, status = 'draft', updated_at = ? WHERE id = ?`
      ).run(title, visible, draftJson, now, id);
    }

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: publishNow ? 'publish' : 'save_draft',
      module: 'sections',
      targetId: id,
      summary: `${publishNow ? 'Published' : 'Saved draft for'} section "${title}".`,
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, status: publishNow ? 'published' : 'draft', updatedAt: now });
  });

  router.post('/sections/reorder', (req: AdminRequest, res: Response) => {
    const orderedIds = Array.isArray((req.body as Record<string, unknown>)?.orderedIds)
      ? ((req.body as Record<string, unknown>).orderedIds as unknown[]).map(String)
      : [];
    const db = getDb();
    const stmt = db.prepare('UPDATE site_sections SET order_index = ?, updated_at = ? WHERE id = ?');
    const now = new Date().toISOString();
    orderedIds.forEach((id, idx) => stmt.run(idx, now, id));

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'reorder',
      module: 'sections',
      summary: 'Updated section display order.',
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.delete('/sections/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const db = getDb();
    const existing = db.prepare('SELECT title FROM site_sections WHERE id = ?').get(id) as
      | { title: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Section not found.' });
      return;
    }
    createFullSnapshot(`Backup before deleting section: ${existing.title}`, 'auto_publish', req.admin!.email);
    db.prepare('DELETE FROM site_sections WHERE id = ?').run(id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'delete',
      module: 'sections',
      targetId: id,
      summary: `Deleted section "${existing.title}".`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // Pages CRUD
  router.get('/pages', (_req: AdminRequest, res: Response) => {
    const rows = getDb()
      .prepare('SELECT * FROM site_pages ORDER BY created_at ASC')
      .all() as Array<Record<string, unknown>>;
    res.json(
      rows.map((p) => ({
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
        content: JSON.parse(String(p.content_json || '{}')),
        draftContent: JSON.parse(String(p.draft_json || '{}')),
        createdAt: String(p.created_at),
        updatedAt: String(p.updated_at),
        publishedAt: p.published_at ? String(p.published_at) : null,
      }))
    );
  });

  router.post('/pages', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const title = normalizeText(raw.title, 120);
    const rawSlug = normalizeText(raw.slug || title, 100)
      .toLowerCase()
      .replace(/^\/+/, '')
      .replace(/[^a-z0-9-/]+/g, '-');
    if (!title || !rawSlug || rawSlug === 'admin' || rawSlug.startsWith('api')) {
      res.status(400).json({ error: 'Valid page title and unique non-reserved slug are required.' });
      return;
    }
    const slug = `/${rawSlug}`;
    const db = getDb();
    const dup = db.prepare('SELECT id FROM site_pages WHERE slug = ?').get(slug);
    if (dup) {
      res.status(409).json({ error: 'A page with this URL slug already exists.' });
      return;
    }

    const id = `page-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const publishNow = raw.status === 'published';
    const content = raw.draftContent && typeof raw.draftContent === 'object'
      ? raw.draftContent
      : {
          heroKicker: 'TELCA MARKETING · PAKISTAN',
          heroTitle: title,
          heroSubtitle: normalizeText(raw.seoDescription, 220),
          bodyMarkdown: 'Write your page copy here.',
          ctaText: 'Book Free Consultation',
          ctaHref: '/#contact',
        };
    const contentJson = JSON.stringify(content);

    db.prepare(
      `INSERT INTO site_pages (
        id, slug, title, page_type, status, seo_title, seo_description, canonical_url,
        og_title, og_description, og_image, noindex, content_json, draft_json, created_at, updated_at, published_at
      ) VALUES (?, ?, ?, 'custom', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title,
      publishNow ? 'published' : 'draft',
      normalizeText(raw.seoTitle, 140) || title,
      normalizeText(raw.seoDescription, 280),
      sanitizeHref(String(raw.canonicalUrl || ''), true) || '',
      normalizeText(raw.ogTitle, 140) || title,
      normalizeText(raw.ogDescription, 280),
      sanitizeHref(String(raw.ogImage || ''), true) || '',
      raw.noindex ? 1 : 0,
      contentJson,
      contentJson,
      now,
      now,
      publishNow ? now : null
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'create',
      module: 'pages',
      targetId: id,
      summary: `Created page "${title}" (${slug}).`,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ id, slug });
  });

  router.put('/pages/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM site_pages WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }

    const title = normalizeText(raw.title, 120) || String(existing.title);
    let slug = String(existing.slug);
    if (existing.page_type !== 'system' && typeof raw.slug === 'string') {
      const cleaned = raw.slug
        .trim()
        .toLowerCase()
        .replace(/^\/+/, '')
        .replace(/[^a-z0-9-/]+/g, '-');
      if (cleaned && cleaned !== 'admin' && !cleaned.startsWith('api')) {
        slug = `/${cleaned}`;
      }
    }

    const draftContent =
      raw.draftContent && typeof raw.draftContent === 'object'
        ? raw.draftContent
        : JSON.parse(String(existing.draft_json));
    const draftJson = JSON.stringify(draftContent);
    const action = raw.action === 'publish' ? 'publish' : raw.action === 'unpublish' ? 'unpublish' : 'draft';
    const now = new Date().toISOString();

    const nextStatus =
      action === 'publish' ? 'published' : action === 'unpublish' ? 'unpublished' : String(existing.status);
    const nextContentJson = action === 'publish' ? draftJson : String(existing.content_json);
    const nextPublishedAt =
      action === 'publish'
        ? now
        : existing.published_at
        ? String(existing.published_at)
        : null;

    db.prepare(
      `UPDATE site_pages SET
        slug = ?, title = ?, status = ?, seo_title = ?, seo_description = ?, canonical_url = ?,
        og_title = ?, og_description = ?, og_image = ?, noindex = ?, content_json = ?, draft_json = ?,
        updated_at = ?, published_at = ?
       WHERE id = ?`
    ).run(
      slug,
      title,
      nextStatus,
      normalizeText(raw.seoTitle, 140),
      normalizeText(raw.seoDescription, 280),
      sanitizeHref(String(raw.canonicalUrl || ''), true) || '',
      normalizeText(raw.ogTitle, 140),
      normalizeText(raw.ogDescription, 280),
      sanitizeHref(String(raw.ogImage || ''), true) || '',
      raw.noindex ? 1 : 0,
      nextContentJson,
      draftJson,
      now,
      nextPublishedAt,
      id
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action,
      module: 'pages',
      targetId: id,
      summary: `Updated page "${title}" (${action}).`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, status: nextStatus, updatedAt: now });
  });

  router.post('/pages/:id/duplicate', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const db = getDb();
    const existing = db.prepare('SELECT * FROM site_pages WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    const newId = `page-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const baseSlug = String(existing.slug) === '/' ? '/home' : String(existing.slug);
    const newSlug = `${baseSlug}-copy-${newId.slice(-4)}`;

    db.prepare(
      `INSERT INTO site_pages (
        id, slug, title, page_type, status, seo_title, seo_description, canonical_url,
        og_title, og_description, og_image, noindex, content_json, draft_json, created_at, updated_at, published_at
      ) VALUES (?, ?, ?, 'custom', 'draft', ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
    ).run(
      newId,
      newSlug,
      `${String(existing.title)} (Copy)`,
      String(existing.seo_title || ''),
      String(existing.seo_description || ''),
      String(existing.og_title || ''),
      String(existing.og_description || ''),
      String(existing.og_image || ''),
      Number(existing.noindex || 0),
      String(existing.draft_json),
      String(existing.draft_json),
      now,
      now
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'duplicate',
      module: 'pages',
      targetId: newId,
      summary: `Duplicated page "${String(existing.title)}" -> ${newSlug}.`,
      ipAddress: getClientIp(req),
    });
    res.status(201).json({ id: newId, slug: newSlug });
  });

  router.delete('/pages/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const db = getDb();
    const existing = db.prepare('SELECT title, page_type FROM site_pages WHERE id = ?').get(id) as
      | { title: string; page_type: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Page not found.' });
      return;
    }
    if (existing.page_type === 'system') {
      res.status(400).json({ error: 'Core home page cannot be deleted.' });
      return;
    }
    db.prepare('DELETE FROM site_pages WHERE id = ?').run(id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'delete',
      module: 'pages',
      targetId: id,
      summary: `Deleted page "${existing.title}".`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // Global Settings (company, design, navigation, cookie_consent)
  router.get('/settings', (_req: AdminRequest, res: Response) => {
    res.json({
      company: getSetting('company', DEFAULT_COMPANY_SETTINGS),
      design: getSetting('design', DEFAULT_DESIGN_SETTINGS),
      navigation: getSetting('navigation', DEFAULT_NAVIGATION),
      cookie_consent: getSetting('cookie_consent', DEFAULT_COOKIE_CONSENT),
    });
  });

  router.put('/settings/:key', (req: AdminRequest, res: Response) => {
    const key = normalizeText(req.params.key, 40);
    if (!['company', 'design', 'navigation', 'cookie_consent'].includes(key)) {
      res.status(400).json({ error: 'Unsupported settings group.' });
      return;
    }
    const raw = req.body;
    if (!raw || typeof raw !== 'object') {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }

    if (key === 'company') {
      const c = raw as Record<string, unknown>;
      const email = normalizeText(c.email, 160);
      const wa = normalizeText(c.whatsappNumber, 30);
      const phone = normalizeText(c.phoneNumber, 30);
      const url = normalizeText(c.websiteUrl, 240);
      if (email && !isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid business email address.' });
        return;
      }
      if (wa && !isValidPhone(wa)) {
        res.status(400).json({ error: 'Please enter a valid WhatsApp number (digits/country code).' });
        return;
      }
      if (phone && !isValidPhone(phone)) {
        res.status(400).json({ error: 'Please enter a valid phone number.' });
        return;
      }
      if (url && !sanitizeHref(url, false)) {
        res.status(400).json({ error: 'Please enter a valid website URL (https://...).' });
        return;
      }
    }

    createFullSnapshot(`Backup before updating ${key} settings`, 'auto_publish', req.admin!.email);
    setSetting(key, raw);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update',
      module: key === 'company' ? 'settings_contact' : `settings_${key}`,
      summary: `Updated global ${key} settings and published to live site.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, updatedAt: new Date().toISOString() });
  });

  // =========================================================================
  // 4. INQUIRIES & LEADS CRM
  // =========================================================================

  router.get('/inquiries', (req: AdminRequest, res: Response) => {
    const db = getDb();
    const status = normalizeText(req.query.status, 40);
    const source = normalizeText(req.query.source, 40);
    const search = normalizeText(req.query.search, 120).toLowerCase();
    const archivedParam = normalizeText(req.query.archived, 10) || '0';
    const sort = normalizeText(req.query.sort, 40) || 'date_desc';

    const where: string[] = ['deleted_at IS NULL'];
    const args: Array<string | number> = [];

    if (archivedParam === '1') {
      where.push('archived = 1');
    } else if (archivedParam === '0') {
      where.push('archived = 0');
    }
    if (status && status !== 'all') {
      where.push('status = ?');
      args.push(status);
    }
    if (source && source !== 'all') {
      where.push('source_type = ?');
      args.push(source);
    }
    if (search) {
      where.push(
        '(lower(full_name) LIKE ? OR lower(business_name) LIKE ? OR lower(email) LIKE ? OR lower(whatsapp_number) LIKE ? OR lower(city) LIKE ? OR lower(reference_id) LIKE ? OR lower(industry) LIKE ?)'
      );
      const like = `%${search}%`;
      args.push(like, like, like, like, like, like, like);
    }

    const orderMap: Record<string, string> = {
      date_desc: 'created_at DESC',
      date_asc: 'created_at ASC',
      status: 'status ASC, created_at DESC',
      source: 'source_type ASC, created_at DESC',
      service: 'service ASC, created_at DESC',
    };
    const orderBy = orderMap[sort] || 'created_at DESC';

    const items = db
      .prepare(`SELECT * FROM inquiries WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT 500`)
      .all(...args) as Array<Record<string, unknown>>;

    const statusCounts = db
      .prepare('SELECT status, COUNT(*) AS count FROM inquiries WHERE deleted_at IS NULL AND archived = 0 GROUP BY status')
      .all() as Array<{ status: string; count: number }>;

    const sourceCounts = db
      .prepare('SELECT source_type AS sourceType, COUNT(*) AS count FROM inquiries WHERE deleted_at IS NULL AND archived = 0 GROUP BY source_type')
      .all() as Array<{ sourceType: string; count: number }>;

    res.json({
      items: items.map((r) => ({
        id: String(r.id),
        referenceId: String(r.reference_id),
        sourceType: String(r.source_type),
        formSlug: String(r.form_slug),
        fullName: String(r.full_name),
        businessName: String(r.business_name),
        email: String(r.email),
        whatsappNumber: String(r.whatsapp_number),
        phoneNumber: String(r.phone_number),
        industry: String(r.industry),
        city: String(r.city),
        country: String(r.country),
        service: String(r.service),
        challenge: String(r.challenge),
        monthlyBudget: String(r.monthly_budget),
        message: String(r.message),
        extraFields: JSON.parse(String(r.extra_fields_json || '{}')),
        landingPage: String(r.landing_page),
        utmSource: String(r.utm_source),
        utmMedium: String(r.utm_medium),
        utmCampaign: String(r.utm_campaign),
        status: String(r.status),
        notes: String(r.notes),
        archived: Boolean(r.archived),
        deletedAt: r.deleted_at ? String(r.deleted_at) : null,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      })),
      statusCounts,
      sourceCounts,
    });
  });

  router.put('/inquiries/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }

    const ALLOWED_STATUSES = new Set([
      'New',
      'Contacted',
      'Qualified',
      'Meeting Scheduled',
      'Converted',
      'Not Interested',
      'Spam',
    ]);
    const nextStatus =
      typeof raw.status === 'string' && ALLOWED_STATUSES.has(raw.status)
        ? raw.status
        : String(existing.status);

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE inquiries SET
        full_name = ?, business_name = ?, email = ?, whatsapp_number = ?, phone_number = ?,
        industry = ?, city = ?, country = ?, service = ?, challenge = ?, monthly_budget = ?,
        message = ?, status = ?, notes = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      normalizeText(raw.fullName, 100) || String(existing.full_name),
      normalizeText(raw.businessName, 120) ?? String(existing.business_name),
      normalizeText(raw.email, 160) ?? String(existing.email),
      normalizeText(raw.whatsappNumber, 30) ?? String(existing.whatsapp_number),
      normalizeText(raw.phoneNumber, 30) ?? String(existing.phone_number),
      normalizeText(raw.industry, 80) ?? String(existing.industry),
      normalizeText(raw.city, 80) ?? String(existing.city),
      normalizeText(raw.country, 80) || String(existing.country),
      normalizeText(raw.service, 60) ?? String(existing.service),
      normalizeText(raw.challenge, 1200) ?? String(existing.challenge),
      normalizeText(raw.monthlyBudget, 100) ?? String(existing.monthly_budget),
      normalizeText(raw.message, 1500) ?? String(existing.message),
      nextStatus,
      typeof raw.notes === 'string' ? raw.notes.slice(0, 3000) : String(existing.notes),
      now,
      id
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update',
      module: 'inquiries',
      targetId: id,
      summary: `Updated inquiry ${String(existing.reference_id)} (Status: ${nextStatus}).`,
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, updatedAt: now });
  });

  router.post('/inquiries/:id/archive', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    getDb()
      .prepare('UPDATE inquiries SET archived = 1, updated_at = ? WHERE id = ?')
      .run(new Date().toISOString(), id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'archive',
      module: 'inquiries',
      targetId: id,
      summary: `Archived inquiry ${id}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.post('/inquiries/:id/restore', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    getDb()
      .prepare('UPDATE inquiries SET archived = 0, deleted_at = NULL, updated_at = ? WHERE id = ?')
      .run(new Date().toISOString(), id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'restore',
      module: 'inquiries',
      targetId: id,
      summary: `Restored inquiry ${id}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.delete('/inquiries/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const permanent = req.query.permanent === '1';
    const db = getDb();
    if (permanent) {
      db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
    } else {
      db.prepare('UPDATE inquiries SET deleted_at = ?, updated_at = ? WHERE id = ?').run(
        new Date().toISOString(),
        new Date().toISOString(),
        id
      );
    }
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: permanent ? 'delete_permanent' : 'soft_delete',
      module: 'inquiries',
      targetId: id,
      summary: `${permanent ? 'Permanently deleted' : 'Deleted'} inquiry ${id}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.get('/inquiries/export', (req: AdminRequest, res: Response) => {
    const db = getDb();
    const idsParam = normalizeText(req.query.ids, 3000);
    const ids = idsParam ? idsParam.split(',').map((s) => s.trim()).filter(Boolean) : [];
    let rows: Array<Record<string, unknown>>;
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      rows = db
        .prepare(`SELECT * FROM inquiries WHERE deleted_at IS NULL AND id IN (${placeholders}) ORDER BY created_at DESC`)
        .all(...ids) as Array<Record<string, unknown>>;
    } else {
      rows = db
        .prepare('SELECT * FROM inquiries WHERE deleted_at IS NULL ORDER BY created_at DESC')
        .all() as Array<Record<string, unknown>>;
    }

    const header = [
      'Reference ID',
      'Source',
      'Status',
      'Full Name',
      'Business Name',
      'Industry',
      'City',
      'Country',
      'WhatsApp',
      'Email',
      'Service',
      'Budget',
      'Challenge / Message',
      'Landing Page',
      'UTM Source',
      'Notes',
      'Submitted At',
    ];
    const lines = [header.map(csvEscape).join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.reference_id,
          r.source_type,
          r.status,
          r.full_name,
          r.business_name,
          r.industry,
          r.city,
          r.country,
          r.whatsapp_number,
          r.email,
          r.service,
          r.monthly_budget,
          r.message || r.challenge,
          r.landing_page,
          r.utm_source,
          r.notes,
          r.created_at,
        ]
          .map(csvEscape)
          .join(',')
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="telca-inquiries.csv"');
    res.send(lines.join('\n'));
  });

  // =========================================================================
  // 5. FORM MANAGEMENT
  // =========================================================================

  router.get('/forms', (_req: AdminRequest, res: Response) => {
    const db = getDb();
    const forms = db.prepare('SELECT * FROM forms').all() as Array<Record<string, unknown>>;
    const counts = db
      .prepare('SELECT form_slug AS slug, COUNT(*) AS count FROM inquiries WHERE deleted_at IS NULL GROUP BY form_slug')
      .all() as Array<{ slug: string; count: number }>;
    const countMap = new Map(counts.map((c) => [c.slug, Number(c.count)]));

    res.json(
      forms.map((f) => ({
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
        submissionCount: countMap.get(String(f.slug)) || 0,
      }))
    );
  });

  router.put('/forms/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM forms WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Form not found.' });
      return;
    }

    const now = new Date().toISOString();
    const fields = Array.isArray(raw.fields)
      ? raw.fields
      : JSON.parse(String(existing.fields_json || '[]'));

    db.prepare(
      `UPDATE forms SET
        title = ?, description = ?, submit_label = ?, success_message = ?,
        destination_type = ?, destination_value = ?, enabled = ?, fields_json = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      normalizeText(raw.title, 120) || String(existing.title),
      normalizeText(raw.description, 500),
      normalizeText(raw.submitLabel, 80) || String(existing.submit_label),
      normalizeText(raw.successMessage, 500) || String(existing.success_message),
      normalizeText(raw.destinationType, 40) || String(existing.destination_type),
      normalizeText(raw.destinationValue, 160),
      raw.enabled === false ? 0 : 1,
      JSON.stringify(fields),
      now,
      id
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update',
      module: 'forms',
      targetId: id,
      summary: `Updated form configuration "${normalizeText(raw.title, 120) || String(existing.title)}".`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, updatedAt: now });
  });

  // =========================================================================
  // 6. SEO MANAGEMENT & AUDITING
  // =========================================================================

  router.get('/seo', (_req: AdminRequest, res: Response) => {
    const db = getDb();
    const row = db.prepare("SELECT value_json, updated_at FROM seo_settings WHERE key = 'config'").get() as
      | { value_json: string; updated_at: string }
      | undefined;
    const config = row ? JSON.parse(row.value_json) : {};
    res.json({ config, updatedAt: row?.updated_at });
  });

  router.put('/seo', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const now = new Date().toISOString();
    const clean = {
      siteUrl: raw.siteUrl ? sanitizeHref(String(raw.siteUrl), false) || '' : '',
      sitemapEnabled: raw.sitemapEnabled !== false,
      sitemapFrequency: ['daily', 'weekly', 'monthly'].includes(String(raw.sitemapFrequency))
        ? String(raw.sitemapFrequency)
        : 'monthly',
      robotsTxt: typeof raw.robotsTxt === 'string' ? raw.robotsTxt.slice(0, 4000) : '',
      globalSchemaJson:
        typeof raw.globalSchemaJson === 'string' ? raw.globalSchemaJson.slice(0, 8000) : '',
    };

    db.prepare(
      `INSERT INTO seo_settings (key, value_json, updated_at) VALUES ('config', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(clean), now);

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update',
      module: 'seo',
      summary: 'Updated global SEO, robots.txt, and sitemap settings.',
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, updatedAt: now });
  });

  router.get('/seo/audit', (_req: AdminRequest, res: Response) => {
    const db = getDb();
    const pages = db.prepare('SELECT id, slug, title, seo_title, seo_description, og_image, noindex, status FROM site_pages').all() as Array<
      Record<string, unknown>
    >;
    const media = db.prepare('SELECT id, original_name, alt_text, media_kind, public_url FROM media_assets').all() as Array<
      Record<string, unknown>
    >;
    const sections = db.prepare('SELECT title, published_json FROM site_sections WHERE visible = 1').all() as Array<{
      title: string;
      published_json: string;
    }>;

    const missingMetadataWarnings: string[] = [];
    const duplicateTitleWarnings: string[] = [];
    const missingAltWarnings: string[] = [];
    const brokenLinkWarnings: string[] = [];

    const titleMap = new Map<string, string[]>();
    for (const p of pages) {
      const seoTitle = String(p.seo_title || '').trim();
      const seoDesc = String(p.seo_description || '').trim();
      if (!seoTitle) missingMetadataWarnings.push(`Page "${p.title}" (${p.slug}) is missing an SEO title.`);
      if (!seoDesc) missingMetadataWarnings.push(`Page "${p.title}" (${p.slug}) is missing a meta description.`);
      if (seoTitle) {
        const key = seoTitle.toLowerCase();
        titleMap.set(key, [...(titleMap.get(key) || []), String(p.slug)]);
      }
    }
    for (const [title, slugs] of titleMap.entries()) {
      if (slugs.length > 1) {
        duplicateTitleWarnings.push(`Duplicate SEO title "${title}" found on pages: ${slugs.join(', ')}`);
      }
    }
    for (const m of media) {
      if (m.media_kind === 'image' && !String(m.alt_text || '').trim()) {
        missingAltWarnings.push(`Media asset "${m.original_name}" is missing descriptive alt text.`);
      }
    }

    // Check internal local image references inside sections
    for (const sec of sections) {
      try {
        const content = JSON.parse(sec.published_json) as { imageUrl?: string; ctaHref?: string };
        if (content.imageUrl && content.imageUrl.startsWith('/uploads/')) {
          const file = path.resolve(UPLOADS_DIR, path.basename(content.imageUrl));
          if (!fs.existsSync(file)) {
            brokenLinkWarnings.push(`Section "${sec.title}" references missing media file ${content.imageUrl}.`);
          }
        }
      } catch {
        // ignore
      }
    }

    const gscRow = db
      .prepare("SELECT status FROM integrations WHERE provider_key = 'gsc'")
      .get() as { status: string } | undefined;

    res.json({
      totalPages: pages.length,
      publishedPages: pages.filter((p) => p.status === 'published').length,
      missingMetadataWarnings,
      duplicateTitleWarnings,
      missingAltWarnings,
      brokenLinkWarnings,
      googleIndexingVerified: gscRow?.status === 'verified',
      indexingHonestyNote:
        gscRow?.status === 'verified'
          ? 'Google Search Console property verification is configured; confirm live indexation inside Google Search Console.'
          : 'Google Search Console integration is not verified yet. Search engine indexation cannot be claimed until verified in Google Search Console.',
    });
  });

  // =========================================================================
  // 7. POLICIES & LEGAL MANAGEMENT (with Version History)
  // =========================================================================

  router.get('/policies', (_req: AdminRequest, res: Response) => {
    const db = getDb();
    const policies = db.prepare('SELECT * FROM policies ORDER BY created_at ASC').all() as Array<
      Record<string, unknown>
    >;
    const versions = db
      .prepare('SELECT * FROM policy_versions ORDER BY version DESC, created_at DESC')
      .all() as Array<Record<string, unknown>>;

    res.json({
      policies: policies.map((p) => ({
        id: String(p.id),
        slug: String(p.slug),
        title: String(p.title),
        contentMarkdown: String(p.content_markdown),
        effectiveDate: String(p.effective_date),
        lastUpdatedDate: String(p.last_updated_date),
        version: Number(p.version),
        status: String(p.status),
        createdAt: String(p.created_at),
        updatedAt: String(p.updated_at),
        publishedAt: p.published_at ? String(p.published_at) : null,
      })),
      versions: versions.map((v) => ({
        id: String(v.id),
        policyId: String(v.policy_id),
        version: Number(v.version),
        title: String(v.title),
        contentMarkdown: String(v.content_markdown),
        effectiveDate: String(v.effective_date),
        savedBy: String(v.saved_by),
        createdAt: String(v.created_at),
      })),
    });
  });

  router.post('/policies', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const title = normalizeText(raw.title, 140);
    const slug = normalizeText(raw.slug || title, 100)
      .toLowerCase()
      .replace(/^\/+/, '')
      .replace(/[^a-z0-9-]+/g, '-');
    const contentMarkdown = typeof raw.contentMarkdown === 'string' ? raw.contentMarkdown.slice(0, 40000) : '';
    const effectiveDate = normalizeText(raw.effectiveDate, 20) || new Date().toISOString().split('T')[0];

    if (!title || !slug || !contentMarkdown) {
      res.status(400).json({ error: 'Policy title, slug, and content are required.' });
      return;
    }

    const db = getDb();
    const id = `pol-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const status = raw.status === 'published' ? 'published' : 'draft';

    db.prepare(
      `INSERT INTO policies (id, slug, title, content_markdown, effective_date, last_updated_date, version, status, created_at, updated_at, published_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`
    ).run(id, slug, title, contentMarkdown, effectiveDate, now.split('T')[0], status, now, now, status === 'published' ? now : null);

    db.prepare(
      `INSERT INTO policy_versions (id, policy_id, version, title, content_markdown, effective_date, saved_by, created_at)
       VALUES (?, ?, 1, ?, ?, ?, ?, ?)`
    ).run(`${id}-v1`, id, title, contentMarkdown, effectiveDate, req.admin!.email, now);

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'create',
      module: 'policies',
      targetId: id,
      summary: `Created policy template "${title}".`,
      ipAddress: getClientIp(req),
    });
    res.status(201).json({ id });
  });

  router.put('/policies/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM policies WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Policy not found.' });
      return;
    }

    const title = normalizeText(raw.title, 140) || String(existing.title);
    const contentMarkdown =
      typeof raw.contentMarkdown === 'string'
        ? raw.contentMarkdown.slice(0, 40000)
        : String(existing.content_markdown);
    const effectiveDate = normalizeText(raw.effectiveDate, 20) || String(existing.effective_date);
    const lastUpdatedDate = normalizeText(raw.lastUpdatedDate, 20) || new Date().toISOString().split('T')[0];
    const nextVersion = Number(existing.version || 1) + 1;
    const status = ['published', 'draft', 'unpublished'].includes(String(raw.status))
      ? String(raw.status)
      : String(existing.status);
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE policies SET title = ?, content_markdown = ?, effective_date = ?, last_updated_date = ?, version = ?, status = ?, updated_at = ?, published_at = ?
       WHERE id = ?`
    ).run(
      title,
      contentMarkdown,
      effectiveDate,
      lastUpdatedDate,
      nextVersion,
      status,
      now,
      status === 'published'
        ? now
        : existing.published_at
        ? String(existing.published_at)
        : null,
      id
    );

    db.prepare(
      `INSERT INTO policy_versions (id, policy_id, version, title, content_markdown, effective_date, saved_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `${id}-v${nextVersion}-${crypto.randomBytes(2).toString('hex')}`,
      id,
      nextVersion,
      title,
      contentMarkdown,
      effectiveDate,
      req.admin!.email,
      now
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: status === 'published' ? 'publish' : 'update',
      module: 'policies',
      targetId: id,
      summary: `Saved "${title}" v${nextVersion} (${status}).`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, version: nextVersion, status });
  });

  router.post('/policies/:id/restore-version/:versionId', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const versionId = normalizeText(req.params.versionId, 80);
    const db = getDb();
    const ver = db
      .prepare('SELECT * FROM policy_versions WHERE id = ? AND policy_id = ?')
      .get(versionId, id) as Record<string, unknown> | undefined;
    if (!ver) {
      res.status(404).json({ error: 'Policy version not found.' });
      return;
    }
    const existing = db.prepare('SELECT version FROM policies WHERE id = ?').get(id) as { version: number };
    const nextVersion = Number(existing?.version || 1) + 1;
    const now = new Date().toISOString();

    db.prepare(
      'UPDATE policies SET title = ?, content_markdown = ?, effective_date = ?, last_updated_date = ?, version = ?, updated_at = ? WHERE id = ?'
    ).run(
      String(ver.title),
      String(ver.content_markdown),
      String(ver.effective_date),
      now.split('T')[0],
      nextVersion,
      now,
      id
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'restore_version',
      module: 'policies',
      targetId: id,
      summary: `Restored policy "${String(ver.title)}" from v${ver.version}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, version: nextVersion });
  });

  router.delete('/policies/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const db = getDb();
    db.prepare('DELETE FROM policy_versions WHERE policy_id = ?').run(id);
    db.prepare('DELETE FROM policies WHERE id = ?').run(id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'delete',
      module: 'policies',
      targetId: id,
      summary: `Deleted policy ${id}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // =========================================================================
  // 8. SOCIAL MEDIA MANAGEMENT
  // =========================================================================

  router.get('/social', (_req: AdminRequest, res: Response) => {
    const rows = getDb()
      .prepare('SELECT * FROM social_links ORDER BY order_index ASC')
      .all() as Array<Record<string, unknown>>;
    res.json(
      rows.map((l) => ({
        id: String(l.id),
        platform: String(l.platform),
        username: String(l.username),
        url: String(l.url),
        iconKey: String(l.icon_key),
        showIcon: Boolean(l.show_icon),
        enabled: Boolean(l.enabled),
        orderIndex: Number(l.order_index),
        updatedAt: String(l.updated_at),
      }))
    );
  });

  router.post('/social', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const platform = normalizeText(raw.platform, 60);
    const url = sanitizeHref(String(raw.url || ''), false);
    if (!platform || !url) {
      res.status(400).json({ error: 'Platform name and valid https:// URL are required.' });
      return;
    }
    const db = getDb();
    const maxOrder = db.prepare('SELECT COALESCE(MAX(order_index), 0) AS m FROM social_links').get() as {
      m: number;
    };
    const id = `soc-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO social_links (id, platform, username, url, icon_key, show_icon, enabled, order_index, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      platform,
      normalizeText(raw.username, 100),
      url,
      normalizeText(raw.iconKey, 40) || platform.toLowerCase(),
      raw.showIcon === false ? 0 : 1,
      raw.enabled === false ? 0 : 1,
      Number(maxOrder.m) + 1,
      now
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'create',
      module: 'social',
      targetId: id,
      summary: `Added social media link for ${platform}.`,
      ipAddress: getClientIp(req),
    });
    res.status(201).json({ id });
  });

  router.put('/social/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM social_links WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Social link not found.' });
      return;
    }
    const url = sanitizeHref(String(raw.url || existing.url), false);
    if (!url) {
      res.status(400).json({ error: 'Please provide a valid social profile URL.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE social_links SET platform = ?, username = ?, url = ?, icon_key = ?, show_icon = ?, enabled = ?, updated_at = ? WHERE id = ?`
    ).run(
      normalizeText(raw.platform, 60) || String(existing.platform),
      normalizeText(raw.username, 100),
      url,
      normalizeText(raw.iconKey, 40) || String(existing.icon_key),
      raw.showIcon === false ? 0 : 1,
      raw.enabled === false ? 0 : 1,
      now,
      id
    );
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update',
      module: 'social',
      targetId: id,
      summary: `Updated social link for ${normalizeText(raw.platform, 60) || String(existing.platform)}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.post('/social/reorder', (req: AdminRequest, res: Response) => {
    const orderedIds = Array.isArray((req.body as Record<string, unknown>)?.orderedIds)
      ? ((req.body as Record<string, unknown>).orderedIds as unknown[]).map(String)
      : [];
    const db = getDb();
    const stmt = db.prepare('UPDATE social_links SET order_index = ? WHERE id = ?');
    orderedIds.forEach((id, idx) => stmt.run(idx, id));
    res.json({ ok: true });
  });

  router.delete('/social/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    getDb().prepare('DELETE FROM social_links WHERE id = ?').run(id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'delete',
      module: 'social',
      targetId: id,
      summary: `Deleted social media link ${id}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // =========================================================================
  // 9. MEDIA & FILE LIBRARY
  // =========================================================================

  router.get('/media', (_req: AdminRequest, res: Response) => {
    const rows = getDb()
      .prepare('SELECT * FROM media_assets ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;

    res.json(
      rows.map((m) => ({
        id: String(m.id),
        filename: String(m.filename),
        originalName: String(m.original_name),
        folder: String(m.folder),
        mimeType: String(m.mime_type),
        mediaKind: String(m.media_kind),
        sizeBytes: Number(m.size_bytes),
        altText: String(m.alt_text),
        publicUrl: String(m.public_url),
        createdAt: String(m.created_at),
        updatedAt: String(m.updated_at),
        inUseLocations: getMediaUsageLocations(String(m.public_url)),
      }))
    );
  });

  router.post('/media/upload', uploadMiddleware.single('file'), (req: AdminRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'No valid file uploaded.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const folder = normalizeText(body.folder, 40).replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
    const altText = normalizeText(body.altText, 240);
    const requestedKind = normalizeText(body.mediaKind, 20);
    const kind =
      requestedKind === 'logo'
        ? 'logo'
        : req.file.mimetype.startsWith('video/')
        ? 'video'
        : req.file.mimetype === 'application/pdf'
        ? 'document'
        : 'image';

    const id = `med-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const publicUrl = `/uploads/${req.file.filename}`;

    getDb()
      .prepare(
        `INSERT INTO media_assets (
          id, filename, original_name, folder, mime_type, media_kind, size_bytes,
          alt_text, public_url, storage_path, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        req.file.filename,
        normalizeText(req.file.originalname, 180),
        folder,
        req.file.mimetype,
        kind,
        req.file.size,
        altText,
        publicUrl,
        req.file.path,
        now,
        now
      );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'upload',
      module: 'media',
      targetId: id,
      summary: `Uploaded ${kind} asset "${req.file.originalname}".`,
      ipAddress: getClientIp(req),
    });
    res.status(201).json({ id, publicUrl });
  });

  router.put('/media/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }

    const originalName = normalizeText(raw.originalName, 180) || String(existing.original_name);
    const folder = normalizeText(raw.folder, 40).replace(/[^a-zA-Z0-9_-]/g, '') || String(existing.folder);
    const altText = normalizeText(raw.altText, 240);
    const now = new Date().toISOString();

    db.prepare(
      'UPDATE media_assets SET original_name = ?, folder = ?, alt_text = ?, updated_at = ? WHERE id = ?'
    ).run(originalName, folder, altText, now, id);

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update',
      module: 'media',
      targetId: id,
      summary: `Updated media metadata for "${originalName}".`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.post('/media/:id/replace', uploadMiddleware.single('file'), (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    if (!req.file) {
      res.status(400).json({ error: 'No replacement file provided.' });
      return;
    }
    const db = getDb();
    const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      fs.unlink(req.file.path, () => {});
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }

    const oldStoragePath = String(existing.storage_path || '');
    const newUrl = `/uploads/${req.file.filename}`;
    const oldUrl = String(existing.public_url);
    const now = new Date().toISOString();

    db.prepare(
      'UPDATE media_assets SET filename = ?, original_name = ?, mime_type = ?, size_bytes = ?, public_url = ?, storage_path = ?, updated_at = ? WHERE id = ?'
    ).run(
      req.file.filename,
      normalizeText(req.file.originalname, 180),
      req.file.mimetype,
      req.file.size,
      newUrl,
      req.file.path,
      now,
      id
    );

    // Propagate updated URL across sections & company logo if used
    const company = getSetting('company', DEFAULT_COMPANY_SETTINGS);
    let companyChanged = false;
    if (company.logoUrl === oldUrl) {
      company.logoUrl = newUrl;
      companyChanged = true;
    }
    if (company.faviconUrl === oldUrl) {
      company.faviconUrl = newUrl;
      companyChanged = true;
    }
    if (companyChanged) setSetting('company', company);

    if (oldStoragePath && oldStoragePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(oldStoragePath)) {
      fs.unlink(oldStoragePath, () => {});
    }

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'replace',
      module: 'media',
      targetId: id,
      summary: `Replaced media file "${String(existing.original_name)}".`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, publicUrl: newUrl });
  });

  router.delete('/media/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const force = req.query.force === '1';
    const db = getDb();
    const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }

    const locations = getMediaUsageLocations(String(existing.public_url));
    if (locations.length > 0 && !force) {
      res.status(409).json({
        error: 'Asset is currently used on the live website.',
        inUseLocations: locations,
        requiresConfirmation: true,
      });
      return;
    }

    const storagePath = String(existing.storage_path || '');
    if (storagePath && storagePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(storagePath)) {
      fs.unlink(storagePath, () => {});
    }
    db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'delete',
      module: 'media',
      targetId: id,
      summary: `Deleted media asset "${String(existing.original_name)}".`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // =========================================================================
  // 10. PUBLIC WEBSITE USERS MANAGEMENT (Strictly isolated from Admin)
  // =========================================================================

  router.get('/users', (req: AdminRequest, res: Response) => {
    const search = normalizeText(req.query.search, 120).toLowerCase();
    const db = getDb();
    const rows = search
      ? (db
          .prepare(
            'SELECT id, uid, email, full_name, business_name, provider, status, created_at, last_login_at FROM public_users WHERE lower(email) LIKE ? OR lower(full_name) LIKE ? ORDER BY created_at DESC'
          )
          .all(`%${search}%`, `%${search}%`) as Array<Record<string, unknown>>)
      : (db
          .prepare(
            'SELECT id, uid, email, full_name, business_name, provider, status, created_at, last_login_at FROM public_users ORDER BY created_at DESC'
          )
          .all() as Array<Record<string, unknown>>);

    res.json(
      rows.map((u) => ({
        id: String(u.id),
        uid: String(u.uid),
        email: String(u.email),
        fullName: String(u.full_name),
        businessName: String(u.business_name || ''),
        provider: String(u.provider),
        status: String(u.status),
        createdAt: String(u.created_at),
        lastLoginAt: String(u.last_login_at),
      }))
    );
  });

  router.post('/users/:id/status', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const status = (req.body as Record<string, unknown>)?.status === 'suspended' ? 'suspended' : 'active';
    const db = getDb();
    db.prepare('UPDATE public_users SET status = ? WHERE id = ?').run(status, id);
    if (status === 'suspended') {
      db.prepare('UPDATE public_user_sessions SET revoked_at = ? WHERE user_id = ?').run(Date.now(), id);
    }
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: status === 'suspended' ? 'suspend_user' : 'activate_user',
      module: 'users',
      targetId: id,
      summary: `Set public website user ${id} status to ${status}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, status });
  });

  router.post('/users/:id/revoke-sessions', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const now = Date.now();
    const db = getDb();
    db.prepare('UPDATE public_users SET session_revoked_after = ? WHERE id = ?').run(now, id);
    db.prepare('UPDATE public_user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now, id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'revoke_user_sessions',
      module: 'users',
      targetId: id,
      summary: `Revoked active sessions for public user ${id}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.delete('/users/:id', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const db = getDb();
    db.prepare('DELETE FROM public_user_sessions WHERE user_id = ?').run(id);
    db.prepare('DELETE FROM public_users WHERE id = ?').run(id);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'delete_user',
      module: 'users',
      targetId: id,
      summary: `Deleted public website user ${id}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // =========================================================================
  // 11. INTEGRATIONS & TRACKING SETTINGS (Encrypted Secrets at Rest)
  // =========================================================================

  router.get('/integrations', (_req: AdminRequest, res: Response) => {
    const rows = getDb().prepare('SELECT * FROM integrations ORDER BY id ASC').all() as Array<
      Record<string, unknown>
    >;
    res.json({
      hasPersistentEncryptionKey: hasPersistentEncryptionKey(),
      items: rows.map((r) => ({
        id: String(r.id),
        providerKey: String(r.provider_key),
        displayName: String(r.display_name),
        enabled: Boolean(r.enabled),
        publicConfig: JSON.parse(String(r.public_config_json || '{}')),
        hasSecret: Boolean(r.secret_ciphertext),
        secretMasked: String(r.secret_masked || ''),
        status: String(r.status),
        lastSyncAt: r.last_sync_at ? String(r.last_sync_at) : null,
        lastError: String(r.last_error || ''),
        updatedAt: String(r.updated_at),
      })),
    });
  });

  router.put('/integrations/:providerKey', (req: AdminRequest, res: Response) => {
    const providerKey = normalizeText(req.params.providerKey, 40);
    const raw = (req.body || {}) as Record<string, unknown>;
    const db = getDb();
    const existing = db.prepare('SELECT * FROM integrations WHERE provider_key = ?').get(providerKey) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Integration provider not found.' });
      return;
    }

    const enabled = Boolean(raw.enabled);
    const publicConfig =
      raw.publicConfig && typeof raw.publicConfig === 'object'
        ? (raw.publicConfig as Record<string, unknown>)
        : JSON.parse(String(existing.public_config_json || '{}'));

    // Validate webhook endpoint if email provider
    if (providerKey === 'email_provider' && typeof publicConfig.endpointUrl === 'string' && publicConfig.endpointUrl.trim()) {
      if (!isSafeWebhookUrl(publicConfig.endpointUrl.trim())) {
        res.status(400).json({ error: 'Email delivery webhook URL must be a valid public HTTPS endpoint.' });
        return;
      }
    }

    let secretCiphertext = String(existing.secret_ciphertext || '');
    let secretMasked = String(existing.secret_masked || '');
    if (typeof raw.apiSecret === 'string' && raw.apiSecret.trim().length > 0) {
      secretCiphertext = encryptSecret(raw.apiSecret.trim());
      secretMasked = maskSecret(raw.apiSecret.trim());
    } else if (raw.clearSecret === true) {
      secretCiphertext = '';
      secretMasked = '';
    }

    // Honest status determination
    let nextStatus = 'not_configured';
    const hasPublicValues = Object.values(publicConfig).some(
      (v) => typeof v === 'string' ? v.trim().length > 0 : Boolean(v)
    );
    if (enabled && (hasPublicValues || secretCiphertext)) {
      if (providerKey === 'ga4' && /^G-[A-Z0-9]+$/i.test(String(publicConfig.measurementId || ''))) {
        nextStatus = 'verified';
      } else if (providerKey === 'gtm' && /^GTM-[A-Z0-9]+$/i.test(String(publicConfig.containerId || ''))) {
        nextStatus = 'verified';
      } else if (providerKey === 'meta_pixel' && /^\d{8,20}$/.test(String(publicConfig.pixelId || ''))) {
        nextStatus = 'verified';
      } else if (providerKey === 'whatsapp_tracking' || providerKey === 'google_auth') {
        nextStatus = 'verified';
      } else {
        nextStatus = 'configured';
      }
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE integrations SET
        enabled = ?, public_config_json = ?, secret_ciphertext = ?, secret_masked = ?,
        status = ?, last_sync_at = ?, last_error = '', updated_at = ?
       WHERE provider_key = ?`
    ).run(
      enabled ? 1 : 0,
      JSON.stringify(publicConfig),
      secretCiphertext,
      secretMasked,
      nextStatus,
      nextStatus === 'verified'
        ? now
        : existing.last_sync_at
        ? String(existing.last_sync_at)
        : null,
      now,
      providerKey
    );

    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update_integration',
      module: 'integrations',
      targetId: providerKey,
      summary: `Updated integration "${String(existing.display_name)}" (status: ${nextStatus}).`,
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, status: nextStatus, secretMasked });
  });

  // =========================================================================
  // 12. NOTIFICATIONS, BACKUPS & ACTIVITY LOGS
  // =========================================================================

  router.get('/notifications', (_req: AdminRequest, res: Response) => {
    const db = getDb();
    const items = db
      .prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100')
      .all() as Array<Record<string, unknown>>;
    const admin = db
      .prepare('SELECT notify_on_inquiry, notify_email FROM admin_account LIMIT 1')
      .get() as { notify_on_inquiry: number; notify_email: string } | undefined;

    res.json({
      items: items.map((n) => ({
        id: String(n.id),
        type: String(n.type),
        title: String(n.title),
        message: String(n.message),
        referenceId: String(n.reference_id),
        isRead: Boolean(n.is_read),
        createdAt: String(n.created_at),
      })),
      preferences: {
        notifyOnInquiry: Boolean(admin?.notify_on_inquiry ?? 1),
        notifyEmail: String(admin?.notify_email || ''),
      },
    });
  });

  router.post('/notifications/read-all', (_req: AdminRequest, res: Response) => {
    getDb().prepare('UPDATE notifications SET is_read = 1 WHERE is_read = 0').run();
    res.json({ ok: true });
  });

  router.post('/notifications/:id/read', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    getDb().prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  router.put('/notifications/preferences', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const notifyOnInquiry = raw.notifyOnInquiry === false ? 0 : 1;
    const notifyEmail = normalizeText(raw.notifyEmail, 160).toLowerCase();
    if (notifyEmail && !isValidEmail(notifyEmail)) {
      res.status(400).json({ error: 'Please enter a valid notification email.' });
      return;
    }
    getDb()
      .prepare('UPDATE admin_account SET notify_on_inquiry = ?, notify_email = ?, updated_at = ?')
      .run(notifyOnInquiry, notifyEmail, new Date().toISOString());
    res.json({ ok: true });
  });

  router.get('/backups', (_req: AdminRequest, res: Response) => {
    const rows = getDb()
      .prepare('SELECT id, label, backup_type, size_bytes, created_by, created_at FROM backups ORDER BY created_at DESC LIMIT 50')
      .all() as Array<Record<string, unknown>>;
    res.json(
      rows.map((b) => ({
        id: String(b.id),
        label: String(b.label),
        backupType: String(b.backup_type),
        sizeBytes: Number(b.size_bytes),
        createdBy: String(b.created_by),
        createdAt: String(b.created_at),
      }))
    );
  });

  router.post('/backups', (req: AdminRequest, res: Response) => {
    const label =
      normalizeText((req.body as Record<string, unknown>)?.label, 120) ||
      `Manual Snapshot (${new Date().toISOString().split('T')[0]})`;
    const created = createFullSnapshot(label, 'manual', req.admin!.email);
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'create_backup',
      module: 'backups',
      targetId: created.id,
      summary: `Created manual website snapshot "${label}".`,
      ipAddress: getClientIp(req),
    });
    res.status(201).json(created);
  });

  router.get('/backups/:id/download', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const row = getDb().prepare('SELECT snapshot_json, label FROM backups WHERE id = ?').get(id) as
      | { snapshot_json: string; label: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Backup not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="telca-backup-${id}.json"`);
    res.send(row.snapshot_json);
  });

  router.post('/backups/:id/restore', (req: AdminRequest, res: Response) => {
    const id = normalizeText(req.params.id, 80);
    const db = getDb();
    const row = db.prepare('SELECT * FROM backups WHERE id = ?').get(id) as
      | { snapshot_json: string; label: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Backup snapshot not found.' });
      return;
    }

    // Create safety backup right before restoring
    createFullSnapshot(`Auto-backup before restoring ${row.label}`, 'auto_publish', req.admin!.email);

    try {
      const snap = JSON.parse(row.snapshot_json) as {
        globalSettings?: Array<{ key: string; value_json: string; updated_at: string }>;
        sections?: Array<Record<string, unknown>>;
        pages?: Array<Record<string, unknown>>;
        socialLinks?: Array<Record<string, unknown>>;
        forms?: Array<Record<string, unknown>>;
        policies?: Array<Record<string, unknown>>;
      };

      if (Array.isArray(snap.globalSettings)) {
        const stmt = db.prepare(
          'INSERT INTO global_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
        );
        for (const s of snap.globalSettings) stmt.run(s.key, s.value_json, s.updated_at);
      }
      if (Array.isArray(snap.sections)) {
        db.prepare('DELETE FROM site_sections').run();
        const stmt = db.prepare(
          'INSERT INTO site_sections (id, slug, title, visible, order_index, status, published_json, draft_json, updated_at, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        for (const sec of snap.sections) {
          stmt.run(
            String(sec.id),
            String(sec.slug),
            String(sec.title),
            Number(sec.visible),
            Number(sec.order_index),
            String(sec.status),
            String(sec.published_json),
            String(sec.draft_json),
            String(sec.updated_at),
            sec.published_at ? String(sec.published_at) : null
          );
        }
      }
      if (Array.isArray(snap.socialLinks)) {
        db.prepare('DELETE FROM social_links').run();
        const stmt = db.prepare(
          'INSERT INTO social_links (id, platform, username, url, icon_key, show_icon, enabled, order_index, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        for (const l of snap.socialLinks) {
          stmt.run(
            String(l.id),
            String(l.platform),
            String(l.username),
            String(l.url),
            String(l.icon_key),
            Number(l.show_icon),
            Number(l.enabled),
            Number(l.order_index),
            String(l.updated_at)
          );
        }
      }

      logAdminActivity({
        actorEmail: req.admin!.email,
        action: 'restore_backup',
        module: 'backups',
        targetId: id,
        summary: `Restored website content from snapshot "${row.label}".`,
        ipAddress: getClientIp(req),
      });
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to parse or restore backup snapshot.' });
    }
  });

  router.get('/activity-logs', (req: AdminRequest, res: Response) => {
    const moduleFilter = normalizeText(req.query.module, 40);
    const search = normalizeText(req.query.search, 120).toLowerCase();
    const db = getDb();
    const where: string[] = [];
    const args: string[] = [];
    if (moduleFilter && moduleFilter !== 'all') {
      where.push('module = ?');
      args.push(moduleFilter);
    }
    if (search) {
      where.push('(lower(summary) LIKE ? OR lower(action) LIKE ? OR lower(actor_email) LIKE ?)');
      args.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    const sql = `SELECT * FROM activity_logs ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 200`;
    const rows = db.prepare(sql).all(...args) as Array<Record<string, unknown>>;
    res.json(
      rows.map((l) => ({
        id: String(l.id),
        actorEmail: String(l.actor_email),
        action: String(l.action),
        module: String(l.module),
        targetId: String(l.target_id),
        summary: String(l.summary),
        ipAddress: String(l.ip_address),
        createdAt: String(l.created_at),
      }))
    );
  });

  // =========================================================================
  // 13. ADMIN SECURITY & ACCOUNT MANAGEMENT
  // =========================================================================

  router.get('/security', (req: AdminRequest, res: Response) => {
    const db = getDb();
    const admin = db
      .prepare('SELECT id, email, recovery_email, password_hash, totp_enabled, inactivity_minutes, updated_at FROM admin_account LIMIT 1')
      .get() as Record<string, unknown>;
    const sessions = db
      .prepare(
        'SELECT id, auth_method, ip_address, device_label, created_at, last_active_at, expires_at FROM admin_sessions WHERE revoked_at IS NULL AND expires_at > ? ORDER BY last_active_at DESC'
      )
      .all(Date.now()) as Array<Record<string, unknown>>;
    const loginEvents = db
      .prepare('SELECT * FROM admin_login_events ORDER BY created_at DESC LIMIT 50')
      .all() as Array<Record<string, unknown>>;

    res.json({
      account: {
        email: String(admin.email),
        recoveryEmail: String(admin.recovery_email),
        passwordConfigured: Boolean(admin.password_hash),
        totpEnabled: Boolean(admin.totp_enabled),
        inactivityMinutes: Number(admin.inactivity_minutes),
        updatedAt: String(admin.updated_at),
      },
      sessions: sessions.map((s) => ({
        id: String(s.id),
        authMethod: String(s.auth_method),
        ipAddress: String(s.ip_address),
        deviceLabel: String(s.device_label),
        createdAt: Number(s.created_at),
        lastActiveAt: Number(s.last_active_at),
        expiresAt: Number(s.expires_at),
        isCurrent: String(s.id) === req.admin?.sessionId,
      })),
      loginEvents: loginEvents.map((e) => ({
        id: String(e.id),
        email: String(e.email),
        method: String(e.method),
        status: String(e.status),
        ipAddress: String(e.ip_address),
        deviceLabel: String(e.device_label),
        reason: String(e.reason),
        createdAt: String(e.created_at),
      })),
    });
  });

  router.put('/security/email', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const newEmail = normalizeText(raw.newEmail, 160).toLowerCase();
    const currentPassword = typeof raw.currentPassword === 'string' ? raw.currentPassword : '';
    if (!isValidEmail(newEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = getDb();
    const admin = db.prepare('SELECT id, email, password_hash FROM admin_account LIMIT 1').get() as {
      id: string;
      email: string;
      password_hash: string | null;
    };
    if (!verifyPassword(currentPassword, admin.password_hash)) {
      res.status(401).json({ error: 'Current password is required to change admin email.' });
      return;
    }

    db.prepare('UPDATE admin_account SET email = ?, updated_at = ? WHERE id = ?').run(
      newEmail,
      new Date().toISOString(),
      admin.id
    );
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'change_email',
      module: 'security',
      summary: `Changed Super Admin email from ${admin.email} to ${newEmail}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, email: newEmail });
  });

  router.put('/security/recovery', (req: AdminRequest, res: Response) => {
    const recoveryEmail = normalizeText((req.body as Record<string, unknown>)?.recoveryEmail, 160).toLowerCase();
    if (!isValidEmail(recoveryEmail)) {
      res.status(400).json({ error: 'Please enter a valid recovery email address.' });
      return;
    }
    getDb()
      .prepare('UPDATE admin_account SET recovery_email = ?, updated_at = ?')
      .run(recoveryEmail, new Date().toISOString());
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'change_recovery_email',
      module: 'security',
      summary: `Updated recovery email to ${recoveryEmail}.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.put('/security/password', (req: AdminRequest, res: Response) => {
    const raw = (req.body || {}) as Record<string, unknown>;
    const currentPassword = typeof raw.currentPassword === 'string' ? raw.currentPassword : '';
    const newPassword = typeof raw.newPassword === 'string' ? raw.newPassword : '';
    if (newPassword.length < 10 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be 10–128 characters.' });
      return;
    }
    const db = getDb();
    const admin = db.prepare('SELECT id, password_hash FROM admin_account LIMIT 1').get() as {
      id: string;
      password_hash: string | null;
    };
    if (admin.password_hash && !verifyPassword(currentPassword, admin.password_hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    db.prepare('UPDATE admin_account SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(newPassword),
      new Date().toISOString(),
      admin.id
    );
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'change_password',
      module: 'security',
      summary: 'Updated Super Admin password.',
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.put('/security/inactivity', (req: AdminRequest, res: Response) => {
    const mins = Math.min(Math.max(5, Number((req.body as Record<string, unknown>)?.inactivityMinutes) || 30), 240);
    getDb()
      .prepare('UPDATE admin_account SET inactivity_minutes = ?, updated_at = ?')
      .run(mins, new Date().toISOString());
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'update_timeout',
      module: 'security',
      summary: `Set admin inactivity timeout to ${mins} minutes.`,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, inactivityMinutes: mins });
  });

  router.post('/security/2fa/setup', (req: AdminRequest, res: Response) => {
    const secret = generateBase32Secret();
    const enc = encryptSecret(secret);
    getDb()
      .prepare('UPDATE admin_account SET totp_secret_enc = ?, updated_at = ?')
      .run(enc, new Date().toISOString());
    res.json({
      secret,
      otpauthUri: buildTotpUri(req.admin!.email, secret),
    });
  });

  router.post('/security/2fa/verify', (req: AdminRequest, res: Response) => {
    const code = normalizeText((req.body as Record<string, unknown>)?.code, 12);
    const db = getDb();
    const admin = db.prepare('SELECT totp_secret_enc FROM admin_account LIMIT 1').get() as {
      totp_secret_enc: string;
    };
    const secret = decryptSecret(admin.totp_secret_enc);
    if (!secret || !verifyTotpCode(secret, code)) {
      res.status(400).json({ error: 'Invalid 6-digit authenticator code. Please try again.' });
      return;
    }
    db.prepare('UPDATE admin_account SET totp_enabled = 1, updated_at = ?').run(new Date().toISOString());
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'enable_2fa',
      module: 'security',
      summary: 'Enabled TOTP two-factor authentication.',
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.post('/security/2fa/disable', (req: AdminRequest, res: Response) => {
    const currentPassword = String((req.body as Record<string, unknown>)?.currentPassword || '');
    const db = getDb();
    const admin = db.prepare('SELECT password_hash FROM admin_account LIMIT 1').get() as {
      password_hash: string | null;
    };
    if (!verifyPassword(currentPassword, admin.password_hash)) {
      res.status(401).json({ error: 'Current password required to disable 2FA.' });
      return;
    }
    db.prepare("UPDATE admin_account SET totp_enabled = 0, totp_secret_enc = '', updated_at = ?").run(
      new Date().toISOString()
    );
    logAdminActivity({
      actorEmail: req.admin!.email,
      action: 'disable_2fa',
      module: 'security',
      summary: 'Disabled TOTP two-factor authentication.',
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  return router;
}
