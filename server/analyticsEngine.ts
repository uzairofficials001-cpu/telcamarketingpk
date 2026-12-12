import { getDb } from './db.ts';

export interface DateRangeWindow {
  preset: string;
  startIso: string;
  endIso: string;
  prevStartIso: string;
  prevEndIso: string;
}

export function resolveDateWindow(
  presetRaw?: string,
  customStart?: string,
  customEnd?: string
): DateRangeWindow {
  const now = new Date();
  const preset = presetRaw || 'last_30_days';

  const startOfDayUtc = (d: Date) =>
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  const endOfDayUtc = (d: Date) =>
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));

  let start: Date;
  let end: Date = endOfDayUtc(now);

  switch (preset) {
    case 'today': {
      start = startOfDayUtc(now);
      break;
    }
    case 'yesterday': {
      const y = new Date(now.getTime() - 86400_000);
      start = startOfDayUtc(y);
      end = endOfDayUtc(y);
      break;
    }
    case 'last_7_days': {
      start = startOfDayUtc(new Date(now.getTime() - 6 * 86400_000));
      break;
    }
    case 'last_90_days': {
      start = startOfDayUtc(new Date(now.getTime() - 89 * 86400_000));
      break;
    }
    case 'this_month': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
      break;
    }
    case 'last_month': {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0));
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999));
      break;
    }
    case 'custom': {
      const s = customStart ? new Date(customStart) : new Date(now.getTime() - 29 * 86400_000);
      const e = customEnd ? new Date(customEnd) : now;
      start = Number.isNaN(s.getTime()) ? startOfDayUtc(new Date(now.getTime() - 29 * 86400_000)) : startOfDayUtc(s);
      end = Number.isNaN(e.getTime()) ? endOfDayUtc(now) : endOfDayUtc(e);
      if (end < start) {
        const tmp = start;
        start = startOfDayUtc(end);
        end = endOfDayUtc(tmp);
      }
      break;
    }
    case 'last_30_days':
    default: {
      start = startOfDayUtc(new Date(now.getTime() - 29 * 86400_000));
      break;
    }
  }

  const durationMs = Math.max(86400_000, end.getTime() - start.getTime() + 1);
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs + 1);

  return {
    preset,
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    prevStartIso: prevStart.toISOString(),
    prevEndIso: prevEnd.toISOString(),
  };
}

export function buildAnalyticsReport(window: DateRangeWindow) {
  const db = getDb();
  const { startIso, endIso, prevStartIso, prevEndIso } = window;

  // Sessions & Visitors
  const sessionStats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalSessions,
        COUNT(DISTINCT visitor_id) AS uniqueVisitors,
        COUNT(DISTINCT CASE WHEN is_returning = 0 THEN visitor_id END) AS newVisitors,
        COUNT(DISTINCT CASE WHEN is_returning = 1 THEN visitor_id END) AS returningVisitors,
        COALESCE(AVG(duration_seconds), 0) AS avgEngagementSeconds
      FROM analytics_sessions
      WHERE started_at >= ? AND started_at <= ?`
    )
    .get(startIso, endIso) as {
      totalSessions: number;
      uniqueVisitors: number;
      newVisitors: number;
      returningVisitors: number;
      avgEngagementSeconds: number;
    };

  const prevSessionStats = db
    .prepare(
      `SELECT COUNT(DISTINCT visitor_id) AS uniqueVisitors
       FROM analytics_sessions
       WHERE started_at >= ? AND started_at <= ?`
    )
    .get(prevStartIso, prevEndIso) as { uniqueVisitors: number };

  // Event counts
  const eventRows = db
    .prepare(
      `SELECT event_type AS eventType, COUNT(*) AS count
       FROM analytics_events
       WHERE created_at >= ? AND created_at <= ?
       GROUP BY event_type`
    )
    .all(startIso, endIso) as { eventType: string; count: number }[];

  const eventMap = new Map<string, number>();
  for (const r of eventRows) eventMap.set(r.eventType, Number(r.count));

  const pageViews = eventMap.get('page_view') || 0;
  const whatsappClicks = eventMap.get('whatsapp_click') || 0;
  const emailClicks = eventMap.get('email_click') || 0;
  const phoneClicks = eventMap.get('phone_click') || 0;
  const socialClicks = eventMap.get('social_click') || 0;
  const auditCtaClicks = eventMap.get('audit_cta_click') || 0;
  const consultationCtaClicks = eventMap.get('consultation_cta_click') || 0;
  const ctaClicks =
    (eventMap.get('cta_click') || 0) +
    whatsappClicks +
    emailClicks +
    phoneClicks +
    auditCtaClicks +
    consultationCtaClicks;
  const pricingViews = eventMap.get('pricing_view') || 0;
  const serviceViews = eventMap.get('service_view') || 0;
  const formStarts = eventMap.get('form_start') || 0;
  const formSubmits = eventMap.get('form_submit') || 0;
  const formAbandons = eventMap.get('form_abandon') || 0;

  // Inquiries from real CRM table
  const inqOverview = db
    .prepare(
      `SELECT
        COUNT(*) AS totalInquiries,
        SUM(CASE WHEN status = 'New' THEN 1 ELSE 0 END) AS newInquiries,
        SUM(CASE WHEN status IN ('New', 'Contacted', 'Qualified', 'Meeting Scheduled') THEN 1 ELSE 0 END) AS pendingInquiries,
        SUM(CASE WHEN source_type = 'contact_form' OR source_type = 'custom_inquiry' THEN 1 ELSE 0 END) AS contactSubmissions,
        SUM(CASE WHEN source_type = 'free_audit' THEN 1 ELSE 0 END) AS auditRequests,
        SUM(CASE WHEN source_type = 'free_consultation' THEN 1 ELSE 0 END) AS consultationRequests
      FROM inquiries
      WHERE deleted_at IS NULL AND created_at >= ? AND created_at <= ?`
    )
    .get(startIso, endIso) as {
      totalInquiries: number;
      newInquiries: number;
      pendingInquiries: number;
      contactSubmissions: number;
      auditRequests: number;
      consultationRequests: number;
    };

  const prevInquiries = db
    .prepare(
      `SELECT COUNT(*) AS totalInquiries
       FROM inquiries
       WHERE deleted_at IS NULL AND created_at >= ? AND created_at <= ?`
    )
    .get(prevStartIso, prevEndIso) as { totalInquiries: number };

  const totalInquiries = Number(inqOverview.totalInquiries || 0);
  const totalVisitors = Number(sessionStats.totalSessions || 0);
  const uniqueVisitors = Number(sessionStats.uniqueVisitors || 0);

  const formCompletionRate =
    formStarts > 0
      ? Number(((Math.min(formSubmits || totalInquiries, formStarts) / formStarts) * 100).toFixed(1))
      : null;

  const conversionRate =
    uniqueVisitors > 0
      ? Number(((totalInquiries / uniqueVisitors) * 100).toFixed(2))
      : null;

  // Daily traffic series
  const dailyTraffic = db
    .prepare(
      `SELECT
        substr(started_at, 1, 10) AS date,
        COUNT(*) AS sessions,
        COUNT(DISTINCT visitor_id) AS uniqueVisitors,
        SUM(CASE WHEN is_returning = 0 THEN 1 ELSE 0 END) AS newVisitors,
        SUM(CASE WHEN is_returning = 1 THEN 1 ELSE 0 END) AS returningVisitors
      FROM analytics_sessions
      WHERE started_at >= ? AND started_at <= ?
      GROUP BY substr(started_at, 1, 10)
      ORDER BY date ASC`
    )
    .all(startIso, endIso) as Array<{
    date: string;
    sessions: number;
    uniqueVisitors: number;
    newVisitors: number;
    returningVisitors: number;
  }>;

  const dailyPageViews = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS date, COUNT(*) AS pageViews
       FROM analytics_events
       WHERE event_type = 'page_view' AND created_at >= ? AND created_at <= ?
       GROUP BY substr(created_at, 1, 10)
       ORDER BY date ASC`
    )
    .all(startIso, endIso) as Array<{ date: string; pageViews: number }>;

  const pvByDate = new Map(dailyPageViews.map((d) => [d.date, Number(d.pageViews)]));
  const trafficSeries = dailyTraffic.map((d) => ({
    ...d,
    pageViews: pvByDate.get(d.date) || 0,
  }));

  // Most visited pages
  const topPages = db
    .prepare(
      `SELECT page_path AS page, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS uniqueVisitors
       FROM analytics_events
       WHERE event_type = 'page_view' AND created_at >= ? AND created_at <= ?
       GROUP BY page_path
       ORDER BY views DESC
       LIMIT 12`
    )
    .all(startIso, endIso) as Array<{ page: string; views: number; uniqueVisitors: number }>;

  // Traffic sources
  const trafficSources = db
    .prepare(
      `SELECT traffic_source AS source, COUNT(*) AS sessions, COUNT(DISTINCT visitor_id) AS visitors
       FROM analytics_sessions
       WHERE started_at >= ? AND started_at <= ?
       GROUP BY traffic_source
       ORDER BY sessions DESC`
    )
    .all(startIso, endIso) as Array<{ source: string; sessions: number; visitors: number }>;

  // Device breakdown
  const deviceBreakdown = db
    .prepare(
      `SELECT device_type AS device, COUNT(*) AS sessions
       FROM analytics_sessions
       WHERE started_at >= ? AND started_at <= ?
       GROUP BY device_type
       ORDER BY sessions DESC`
    )
    .all(startIso, endIso) as Array<{ device: string; sessions: number }>;

  // Browser breakdown
  const browserBreakdown = db
    .prepare(
      `SELECT browser, COUNT(*) AS sessions
       FROM analytics_sessions
       WHERE started_at >= ? AND started_at <= ?
       GROUP BY browser
       ORDER BY sessions DESC`
    )
    .all(startIso, endIso) as Array<{ browser: string; sessions: number }>;

  // Geographic breakdown (from sessions + inquiry cities)
  const geoBreakdown = db
    .prepare(
      `SELECT country, city, COUNT(*) AS sessions
       FROM analytics_sessions
       WHERE started_at >= ? AND started_at <= ?
       GROUP BY country, city
       ORDER BY sessions DESC
       LIMIT 15`
    )
    .all(startIso, endIso) as Array<{ country: string; city: string; sessions: number }>;

  // CTA Breakdown
  const ctaBreakdown = db
    .prepare(
      `SELECT
        event_type AS eventType,
        COALESCE(NULLIF(event_label, ''), event_type) AS label,
        COUNT(*) AS clicks
       FROM analytics_events
       WHERE event_type IN ('cta_click', 'whatsapp_click', 'phone_click', 'email_click', 'social_click', 'audit_cta_click', 'consultation_cta_click', 'nav_click')
         AND created_at >= ? AND created_at <= ?
       GROUP BY event_type, label
       ORDER BY clicks DESC
       LIMIT 20`
    )
    .all(startIso, endIso) as Array<{ eventType: string; label: string; clicks: number }>;

  // Inquiry Source & Status distributions
  const inquirySources = db
    .prepare(
      `SELECT source_type AS sourceType, COUNT(*) AS count
       FROM inquiries
       WHERE deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY source_type
       ORDER BY count DESC`
    )
    .all(startIso, endIso) as Array<{ sourceType: string; count: number }>;

  const leadStatuses = db
    .prepare(
      `SELECT status, COUNT(*) AS count
       FROM inquiries
       WHERE deleted_at IS NULL AND created_at >= ? AND created_at <= ?
       GROUP BY status
       ORDER BY count DESC`
    )
    .all(startIso, endIso) as Array<{ status: string; count: number }>;

  // Landing page performance
  const landingPages = db
    .prepare(
      `SELECT
        entry_page AS landingPage,
        COUNT(*) AS sessions,
        ROUND(AVG(duration_seconds), 1) AS avgDurationSeconds,
        exit_page AS topExit
       FROM analytics_sessions
       WHERE started_at >= ? AND started_at <= ?
       GROUP BY entry_page
       ORDER BY sessions DESC
       LIMIT 10`
    )
    .all(startIso, endIso) as Array<{
    landingPage: string;
    sessions: number;
    avgDurationSeconds: number;
    topExit: string;
  }>;

  // Exit pages
  const exitPages = db
    .prepare(
      `SELECT exit_page AS exitPage, COUNT(*) AS exits
       FROM analytics_sessions
       WHERE started_at >= ? AND started_at <= ?
       GROUP BY exit_page
       ORDER BY exits DESC
       LIMIT 10`
    )
    .all(startIso, endIso) as Array<{ exitPage: string; exits: number }>;

  // Recent visitor journeys (anonymized session summaries — no PII)
  const recentJourneys = db
    .prepare(
      `SELECT
        session_id AS sessionId,
        entry_page AS entryPage,
        exit_page AS exitPage,
        traffic_source AS trafficSource,
        device_type AS deviceType,
        browser,
        country,
        city,
        is_returning AS isReturning,
        duration_seconds AS durationSeconds,
        pages_visited_json AS pagesVisitedJson,
        started_at AS startedAt
      FROM analytics_sessions
      WHERE started_at >= ? AND started_at <= ?
      ORDER BY started_at DESC
      LIMIT 25`
    )
    .all(startIso, endIso) as Array<{
    sessionId: string;
    entryPage: string;
    exitPage: string;
    trafficSource: string;
    deviceType: string;
    browser: string;
    country: string;
    city: string;
    isReturning: number;
    durationSeconds: number;
    pagesVisitedJson: string;
    startedAt: string;
  }>;

  // Funnel stages (strictly counted from actual stored sessions/events/inquiries)
  const journeyFunnel = [
    { step: 'Landing Visit', count: totalVisitors },
    { step: 'Services Viewed', count: serviceViews },
    { step: 'Pricing Viewed', count: pricingViews },
    { step: 'CTA Clicked', count: ctaClicks },
    { step: 'Form Started', count: formStarts },
    { step: 'Inquiry Submitted', count: totalInquiries },
  ];

  // Form performance by form slug
  const formPerformance = db
    .prepare(
      `SELECT
        f.slug,
        f.title,
        COUNT(i.id) AS submissions
      FROM forms f
      LEFT JOIN inquiries i ON i.form_slug = f.slug
        AND i.deleted_at IS NULL
        AND i.created_at >= ?
        AND i.created_at <= ?
      GROUP BY f.slug, f.title`
    )
    .all(startIso, endIso) as Array<{ slug: string; title: string; submissions: number }>;

  const insights = buildDataDrivenInsights({
    totalVisitors,
    uniqueVisitors,
    prevUniqueVisitors: Number(prevSessionStats.uniqueVisitors || 0),
    pageViews,
    avgEngagementSeconds: Math.round(Number(sessionStats.avgEngagementSeconds || 0)),
    pricingViews,
    serviceViews,
    ctaClicks,
    whatsappClicks,
    emailClicks,
    phoneClicks,
    formStarts,
    formSubmits,
    formAbandons,
    totalInquiries,
    prevInquiries: Number(prevInquiries.totalInquiries || 0),
    topPages,
    exitPages,
    deviceBreakdown,
    trafficSources,
    formPerformance,
  });

  return {
    window,
    kpis: {
      totalVisitors,
      uniqueVisitors,
      newVisitors: Number(sessionStats.newVisitors || 0),
      returningVisitors: Number(sessionStats.returningVisitors || 0),
      pageViews,
      avgEngagementSeconds: Math.round(Number(sessionStats.avgEngagementSeconds || 0)),
      totalInquiries,
      newInquiries: Number(inqOverview.newInquiries || 0),
      pendingInquiries: Number(inqOverview.pendingInquiries || 0),
      contactSubmissions: Number(inqOverview.contactSubmissions || 0),
      auditRequests: Number(inqOverview.auditRequests || 0),
      consultationRequests: Number(inqOverview.consultationRequests || 0),
      whatsappClicks,
      emailClicks,
      phoneClicks,
      socialClicks,
      ctaClicks,
      auditCtaClicks,
      consultationCtaClicks,
      pricingViews,
      serviceViews,
      formStarts,
      formSubmits,
      formAbandons,
      formCompletionRate,
      conversionRate,
      visitorDeltaPct:
        prevSessionStats.uniqueVisitors > 0
          ? Number(
              (
                ((uniqueVisitors - prevSessionStats.uniqueVisitors) /
                  prevSessionStats.uniqueVisitors) *
                100
              ).toFixed(1)
            )
          : null,
      inquiryDeltaPct:
        prevInquiries.totalInquiries > 0
          ? Number(
              (
                ((totalInquiries - prevInquiries.totalInquiries) /
                  prevInquiries.totalInquiries) *
                100
              ).toFixed(1)
            )
          : null,
    },
    charts: {
      trafficSeries,
      topPages,
      trafficSources,
      deviceBreakdown,
      browserBreakdown,
      geoBreakdown,
      ctaBreakdown,
      inquirySources,
      leadStatuses,
      landingPages,
      exitPages,
      journeyFunnel,
      formPerformance,
    },
    recentJourneys: recentJourneys.map((j) => {
      let pages: string[] = [];
      try {
        pages = JSON.parse(j.pagesVisitedJson);
      } catch {
        pages = [];
      }
      return {
        ...j,
        isReturning: Boolean(j.isReturning),
        pagesVisited: pages,
      };
    }),
    insights,
  };
}

interface InsightInput {
  totalVisitors: number;
  uniqueVisitors: number;
  prevUniqueVisitors: number;
  pageViews: number;
  avgEngagementSeconds: number;
  pricingViews: number;
  serviceViews: number;
  ctaClicks: number;
  whatsappClicks: number;
  emailClicks: number;
  phoneClicks: number;
  formStarts: number;
  formSubmits: number;
  formAbandons: number;
  totalInquiries: number;
  prevInquiries: number;
  topPages: Array<{ page: string; views: number; uniqueVisitors: number }>;
  exitPages: Array<{ exitPage: string; exits: number }>;
  deviceBreakdown: Array<{ device: string; sessions: number }>;
  trafficSources: Array<{ source: string; sessions: number; visitors: number }>;
  formPerformance: Array<{ slug: string; title: string; submissions: number }>;
}

export interface PerformanceInsightItem {
  id: string;
  category: 'positive' | 'negative' | 'bottleneck' | 'recommendation';
  kind: 'measured_fact' | 'data_backed_suggestion';
  title: string;
  evidence: string;
  recommendation: string;
}

function buildDataDrivenInsights(data: InsightInput): {
  sampleSufficient: boolean;
  minimumSampleThreshold: number;
  observedSessions: number;
  observedInquiries: number;
  summary: string;
  items: PerformanceInsightItem[];
} {
  const MIN_SESSIONS = 15;
  const sampleSufficient = data.totalVisitors >= MIN_SESSIONS;
  const items: PerformanceInsightItem[] = [];

  if (data.totalVisitors === 0 && data.totalInquiries === 0) {
    return {
      sampleSufficient: false,
      minimumSampleThreshold: MIN_SESSIONS,
      observedSessions: 0,
      observedInquiries: 0,
      summary:
        'No visitor tracking events or inquiry records exist in the selected date window yet. Real insights will appear automatically once visitors browse the website and interact with forms or CTAs.',
      items: [],
    };
  }

  if (data.topPages.length > 0) {
    const top = data.topPages[0];
    items.push({
      id: 'ins-top-page',
      category: 'positive',
      kind: 'measured_fact',
      title: `Most visited route: ${top.page}`,
      evidence: `Measured ${top.views} page views across ${top.uniqueVisitors} unique visitors in this period.`,
      recommendation:
        'Keep the highest-visibility offers (Free Consultation & Free Business Audit) clearly positioned on this entry route.',
    });
  }

  if (data.totalVisitors > 0 && data.prevUniqueVisitors > 0) {
    const pct = (((data.uniqueVisitors - data.prevUniqueVisitors) / data.prevUniqueVisitors) * 100).toFixed(1);
    items.push({
      id: 'ins-traffic-trend',
      category: Number(pct) >= 0 ? 'positive' : 'negative',
      kind: 'measured_fact',
      title: Number(pct) >= 0 ? `Unique visitors increased by ${pct}%` : `Unique visitors decreased by ${Math.abs(Number(pct))}%`,
      evidence: `Compared ${data.uniqueVisitors} unique visitors vs ${data.prevUniqueVisitors} in the immediately preceding window.`,
      recommendation:
        Number(pct) >= 0
          ? 'Review top traffic sources to see which channel drove the lift.'
          : 'Check landing page traffic sources and campaign pacing for the preceding period.',
    });
  }

  // WhatsApp vs other direct contact channels
  const otherContacts = data.emailClicks + data.phoneClicks + data.totalInquiries;
  if (data.whatsappClicks > 0 && data.whatsappClicks > otherContacts) {
    items.push({
      id: 'ins-whatsapp-preference',
      category: 'positive',
      kind: 'measured_fact',
      title: 'Visitors click WhatsApp more than form or email channels',
      evidence: `Measured ${data.whatsappClicks} WhatsApp clicks vs ${data.totalInquiries} form inquiries and ${data.emailClicks} email clicks.`,
      recommendation:
        'Keep pre-filled WhatsApp CTAs prominent beside package tiers and consultation options.',
    });
  }

  // Pricing views without inquiries bottleneck
  if (data.pricingViews >= 5 && data.totalInquiries === 0) {
    items.push({
      id: 'ins-pricing-dropoff',
      category: 'bottleneck',
      kind: 'data_backed_suggestion',
      title: 'Visitors are inspecting Pricing without submitting an inquiry yet',
      evidence: `Measured ${data.pricingViews} Pricing section views and 0 form submissions in this range.`,
      recommendation:
        'Evaluate whether the post-pricing Free Consultation offer or PKR ad-spend clarity needs stronger emphasis for first-time buyers.',
    });
  }

  // Form starts vs completion drop-off
  if (data.formStarts >= 3 && data.formAbandons > 0) {
    const abandonPct = ((data.formAbandons / data.formStarts) * 100).toFixed(0);
    items.push({
      id: 'ins-form-abandon',
      category: 'bottleneck',
      kind: 'data_backed_suggestion',
      title: 'Form start drop-off detected',
      evidence: `Measured ${data.formStarts} form starts and ${data.formAbandons} unsubmitted exits (~${abandonPct}%).`,
      recommendation:
        'Review optional vs required fields in Form Management to reduce friction on mobile devices.',
    });
  }

  // Device share note
  if (data.deviceBreakdown.length > 0 && data.totalVisitors >= 5) {
    const topDev = data.deviceBreakdown[0];
    const pct = ((topDev.sessions / data.totalVisitors) * 100).toFixed(0);
    items.push({
      id: 'ins-device-share',
      category: 'recommendation',
      kind: 'measured_fact',
      title: `${topDev.device} accounts for ${pct}% of recorded sessions`,
      evidence: `${topDev.sessions} of ${data.totalVisitors} tracked sessions came from ${topDev.device}.`,
      recommendation: `Verify above-the-fold CTA clarity and form input ergonomics primarily on ${topDev.device} viewports.`,
    });
  }

  // Most submitted form
  const topForm = [...data.formPerformance].sort((a, b) => b.submissions - a.submissions)[0];
  if (topForm && topForm.submissions > 0) {
    items.push({
      id: 'ins-top-form',
      category: 'positive',
      kind: 'measured_fact',
      title: `Highest converting form: ${topForm.title}`,
      evidence: `${topForm.submissions} saved submission(s) recorded in the selected range.`,
      recommendation: 'Use this offer framing as a benchmark when reviewing lower-volume forms.',
    });
  }

  // Traffic source breakdown
  if (data.trafficSources.length > 0 && data.totalVisitors >= 5) {
    const topSrc = data.trafficSources[0];
    items.push({
      id: 'ins-top-source',
      category: 'recommendation',
      kind: 'measured_fact',
      title: `Primary traffic source: ${topSrc.source}`,
      evidence: `${topSrc.sessions} sessions (${topSrc.visitors} visitors) attributed to ${topSrc.source}.`,
      recommendation: 'Cross-check UTM campaign tags on paid ads to maintain clean attribution.',
    });
  }

  return {
    sampleSufficient,
    minimumSampleThreshold: MIN_SESSIONS,
    observedSessions: data.totalVisitors,
    observedInquiries: data.totalInquiries,
    summary: sampleSufficient
      ? `Analyzed ${data.totalVisitors} tracked sessions (${data.uniqueVisitors} unique visitors) and ${data.totalInquiries} stored inquiries.`
      : `Sample size is currently small (${data.totalVisitors} sessions; minimum ${MIN_SESSIONS} sessions recommended before drawing statistical conclusions). Facts shown below reflect exact counts recorded so far.`,
    items,
  };
}
