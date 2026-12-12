import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { adminFetch, downloadAdminFile } from '../adminApi';
import {
  AreaTrafficChart,
  DonutDistributionChart,
  HorizontalBarBreakdown,
} from '../AdminCharts';
import { AdminPanelCard, DateFilterBar, type DateFilterState } from '../AdminUi';

export interface AnalyticsReportPayload {
  window: { preset: string; startIso: string; endIso: string };
  kpis: {
    totalVisitors: number;
    uniqueVisitors: number;
    newVisitors: number;
    returningVisitors: number;
    pageViews: number;
    avgEngagementSeconds: number;
    totalInquiries: number;
    newInquiries: number;
    pendingInquiries: number;
    contactSubmissions: number;
    auditRequests: number;
    consultationRequests: number;
    whatsappClicks: number;
    emailClicks: number;
    phoneClicks: number;
    socialClicks: number;
    ctaClicks: number;
    auditCtaClicks: number;
    consultationCtaClicks: number;
    pricingViews: number;
    serviceViews: number;
    formStarts: number;
    formSubmits: number;
    formAbandons: number;
    formCompletionRate: number | null;
    conversionRate: number | null;
    visitorDeltaPct: number | null;
    inquiryDeltaPct: number | null;
  };
  charts: {
    trafficSeries: Array<{ date: string; sessions: number; uniqueVisitors: number; pageViews: number }>;
    topPages: Array<{ page: string; views: number; uniqueVisitors: number }>;
    trafficSources: Array<{ source: string; sessions: number; visitors: number }>;
    deviceBreakdown: Array<{ device: string; sessions: number }>;
    browserBreakdown: Array<{ browser: string; sessions: number }>;
    geoBreakdown: Array<{ country: string; city: string; sessions: number }>;
    ctaBreakdown: Array<{ eventType: string; label: string; clicks: number }>;
    inquirySources: Array<{ sourceType: string; count: number }>;
    leadStatuses: Array<{ status: string; count: number }>;
    landingPages: Array<{ landingPage: string; sessions: number; avgDurationSeconds: number; topExit: string }>;
    exitPages: Array<{ exitPage: string; exits: number }>;
    journeyFunnel: Array<{ step: string; count: number }>;
    formPerformance: Array<{ slug: string; title: string; submissions: number }>;
  };
  recentJourneys: Array<{
    sessionId: string;
    entryPage: string;
    exitPage: string;
    trafficSource: string;
    deviceType: string;
    browser: string;
    country: string;
    city: string;
    isReturning: boolean;
    durationSeconds: number;
    pagesVisited: string[];
    startedAt: string;
  }>;
  insights: {
    sampleSufficient: boolean;
    minimumSampleThreshold: number;
    observedSessions: number;
    observedInquiries: number;
    summary: string;
    items: Array<{
      id: string;
      category: 'positive' | 'negative' | 'bottleneck' | 'recommendation';
      kind: 'measured_fact' | 'data_backed_suggestion';
      title: string;
      evidence: string;
      recommendation: string;
    }>;
  };
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function DashboardOverviewModule({
  onJumpSection,
}: {
  onJumpSection: (sec: 'inquiries' | 'analytics' | 'insights') => void;
}) {
  const [filter, setFilter] = useState<DateFilterState>({
    preset: 'last_30_days',
    customStart: '',
    customEnd: '',
  });
  const [report, setReport] = useState<AnalyticsReportPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async (f: DateFilterState) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ preset: f.preset });
      if (f.preset === 'custom' && f.customStart) qs.set('start', f.customStart);
      if (f.preset === 'custom' && f.customEnd) qs.set('end', f.customEnd);
      const data = await adminFetch<AnalyticsReportPayload>(`/api/admin/analytics?${qs.toString()}`);
      setReport(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filter);
  }, [filter.preset, filter.customStart, filter.customEnd]);

  const k = report?.kpis;

  const kpiCards = [
    { label: 'Website Sessions', value: k?.totalVisitors ?? 0, sub: `${k?.uniqueVisitors ?? 0} unique` },
    { label: 'New Visitors', value: k?.newVisitors ?? 0, sub: `${k?.returningVisitors ?? 0} returning` },
    { label: 'Total Page Views', value: k?.pageViews ?? 0, sub: `Avg time ${formatDuration(k?.avgEngagementSeconds ?? 0)}` },
    { label: 'Total Inquiries', value: k?.totalInquiries ?? 0, sub: `${k?.newInquiries ?? 0} new · ${k?.pendingInquiries ?? 0} pending` },
    { label: 'Contact Submissions', value: k?.contactSubmissions ?? 0, sub: 'Contact & custom forms' },
    { label: 'Business Audit Requests', value: k?.auditRequests ?? 0, sub: `${k?.auditCtaClicks ?? 0} audit CTA clicks` },
    { label: 'Consultation Requests', value: k?.consultationRequests ?? 0, sub: `${k?.consultationCtaClicks ?? 0} consult CTA clicks` },
    { label: 'WhatsApp Clicks', value: k?.whatsappClicks ?? 0, sub: `${k?.phoneClicks ?? 0} phone · ${k?.emailClicks ?? 0} email` },
    { label: 'Social & CTA Clicks', value: k?.ctaClicks ?? 0, sub: `${k?.socialClicks ?? 0} social profile clicks` },
    {
      label: 'Form Completion Rate',
      value: k?.formCompletionRate !== null && k?.formCompletionRate !== undefined ? `${k.formCompletionRate}%` : '—',
      sub: `${k?.formStarts ?? 0} starts`,
    },
    {
      label: 'Visitor Conversion Rate',
      value: k?.conversionRate !== null && k?.conversionRate !== undefined ? `${k.conversionRate}%` : '—',
      sub: 'Inquiries / unique visitors',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Executive Overview
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Real database metrics from actual visitor tracking events and stored inquiries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DateFilterBar value={filter} onChange={setFilter} />
          <button
            type="button"
            onClick={() => loadData(filter)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A] px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:border-lime-500"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => downloadAdminFile(`/api/admin/analytics/export?preset=${filter.preset}`, `telca-overview-${filter.preset}.csv`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#d8fa7d]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A] p-4"
          >
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {card.label}
            </p>
            <p className="mt-1.5 font-mono-num text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              {loading && !report ? '...' : card.value}
            </p>
            <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Traffic & Most Visited Pages */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AdminPanelCard
            title="Website Traffic & Page Views Over Time"
            subtitle="Daily unique sessions vs page views in the selected window"
            action={
              <button
                type="button"
                onClick={() => onJumpSection('analytics')}
                className="text-xs font-semibold text-lime-600 dark:text-[#C8F35B] hover:underline"
              >
                Full Analytics
              </button>
            }
          >
            <AreaTrafficChart data={report?.charts.trafficSeries || []} />
          </AdminPanelCard>
        </div>

        <div className="lg:col-span-4">
          <AdminPanelCard
            title="New vs Returning Visitors"
            subtitle="First-party privacy-conscious session split"
          >
            <DonutDistributionChart
              segments={[
                { label: 'New Visitors', value: k?.newVisitors ?? 0, color: '#84CC16' },
                { label: 'Returning Visitors', value: k?.returningVisitors ?? 0, color: '#0EA5E9' },
              ]}
              emptyMessage="No visitor session distribution recorded yet."
            />
          </AdminPanelCard>
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <AdminPanelCard title="Most Visited Pages" subtitle="Top routes by total recorded views">
          <HorizontalBarBreakdown
            items={(report?.charts.topPages || []).map((p) => ({
              label: p.page,
              value: p.views,
              secondary: `${p.uniqueVisitors} unique`,
            }))}
            emptyMessage="No page views recorded yet."
          />
        </AdminPanelCard>

        <AdminPanelCard title="Traffic Sources" subtitle="Attributed by UTM parameters and referrers">
          <HorizontalBarBreakdown
            items={(report?.charts.trafficSources || []).map((s) => ({
              label: s.source,
              value: s.sessions,
              secondary: `${s.visitors} visitors`,
            }))}
            accentClass="bg-sky-500"
            emptyMessage="No traffic sources recorded yet."
          />
        </AdminPanelCard>

        <AdminPanelCard title="Device & Geo Snapshot" subtitle="Desktop, mobile & available region headers">
          <div className="space-y-4">
            <HorizontalBarBreakdown
              items={(report?.charts.deviceBreakdown || []).map((d) => ({
                label: d.device,
                value: d.sessions,
              }))}
              accentClass="bg-amber-500"
              emptyMessage="No device data recorded yet."
            />
            {report && report.charts.geoBreakdown.length > 0 && (
              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3">
                <p className="mb-2 text-[11px] font-semibold text-neutral-500">Top Locations</p>
                <div className="space-y-1.5">
                  {report.charts.geoBreakdown.slice(0, 4).map((g, i) => (
                    <div key={`${g.country}-${g.city}-${i}`} className="flex justify-between text-xs">
                      <span className="text-neutral-700 dark:text-neutral-300">
                        {g.city !== 'Unresolved' ? `${g.city}, ${g.country}` : g.country}
                      </span>
                      <span className="font-mono-num text-neutral-500">{g.sessions}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </AdminPanelCard>
      </div>

      {/* Quick Action Bar */}
      <AdminPanelCard
        title="Live Performance Observation"
        subtitle="Sample-aware evaluation of recorded behavior"
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onJumpSection('inquiries')}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold hover:border-lime-500"
            >
              Open Inquiries CRM
            </button>
            <button
              type="button"
              onClick={() => onJumpSection('insights')}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold hover:border-lime-500"
            >
              View Performance Insights
            </button>
          </div>
        }
      >
        <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
          {report?.insights.summary || 'Loading analytics summary...'}
        </p>
      </AdminPanelCard>
    </div>
  );
}
