import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Lightbulb, RefreshCw } from 'lucide-react';
import { adminFetch, downloadAdminFile } from '../adminApi';
import {
  AreaTrafficChart,
  DonutDistributionChart,
  HorizontalBarBreakdown,
} from '../AdminCharts';
import { AdminPanelCard, DateFilterBar, type DateFilterState } from '../AdminUi';
import type { AnalyticsReportPayload } from './DashboardOverviewModule';

export function AnalyticsModule() {
  const [filter, setFilter] = useState<DateFilterState>({
    preset: 'last_30_days',
    customStart: '',
    customEnd: '',
  });
  const [report, setReport] = useState<AnalyticsReportPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async (f: DateFilterState) => {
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
    load(filter);
  }, [filter.preset, filter.customStart, filter.customEnd]);

  const k = report?.kpis;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Analytics &amp; Visitor Journeys
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Privacy-conscious first-party analytics tracking real public traffic, CTA clicks, form funnel, and anonymized session paths.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateFilterBar value={filter} onChange={setFilter} />
          <button
            type="button"
            onClick={() => load(filter)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2 text-xs font-semibold"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadAdminFile(
                `/api/admin/analytics/export?preset=${filter.preset}`,
                `telca-analytics-${filter.preset}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Funnel & Daily Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AdminPanelCard title="Daily Sessions & Page Views">
            <AreaTrafficChart data={report?.charts.trafficSeries || []} />
          </AdminPanelCard>
        </div>
        <div className="lg:col-span-5">
          <AdminPanelCard
            title="Conversion Funnel"
            subtitle="Measured drop-off across recorded public steps"
          >
            <HorizontalBarBreakdown
              items={(report?.charts.journeyFunnel || []).map((f) => ({
                label: f.step,
                value: f.count,
              }))}
              accentClass="bg-lime-500"
              emptyMessage="No visitor funnel activity recorded in this window."
            />
          </AdminPanelCard>
        </div>
      </div>

      {/* Breakdown Row */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <AdminPanelCard title="CTA & Channel Clicks">
          <HorizontalBarBreakdown
            items={(report?.charts.ctaBreakdown || []).map((c) => ({
              label: c.label,
              value: c.clicks,
              secondary: c.eventType,
            }))}
            accentClass="bg-sky-500"
            emptyMessage="No CTA or WhatsApp clicks recorded yet."
          />
        </AdminPanelCard>

        <AdminPanelCard title="Lead Status Distribution">
          <DonutDistributionChart
            segments={(report?.charts.leadStatuses || []).map((s, idx) => ({
              label: s.status,
              value: s.count,
              color: ['#84CC16', '#0EA5E9', '#F59E0B', '#A855F7', '#10B981', '#EF4444', '#6B7280'][
                idx % 7
              ],
            }))}
            emptyMessage="No leads in selected date range."
          />
        </AdminPanelCard>

        <AdminPanelCard title="Browser & Device Mix">
          <div className="space-y-4">
            <HorizontalBarBreakdown
              items={(report?.charts.browserBreakdown || []).map((b) => ({
                label: b.browser,
                value: b.sessions,
              }))}
              accentClass="bg-amber-500"
              emptyMessage="No browser sessions recorded yet."
            />
            <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <p className="text-[11px] text-neutral-500">Pricing Views</p>
                <p className="font-mono-num text-base font-bold">{k?.pricingViews ?? 0}</p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-500">Service Views</p>
                <p className="font-mono-num text-base font-bold">{k?.serviceViews ?? 0}</p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-500">Form Abandons</p>
                <p className="font-mono-num text-base font-bold">{k?.formAbandons ?? 0}</p>
              </div>
            </div>
          </div>
        </AdminPanelCard>
      </div>

      {/* Landing Pages, Exit Pages & Form Performance */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <AdminPanelCard title="Landing Pages">
          <HorizontalBarBreakdown
            items={(report?.charts.landingPages || []).map((l) => ({
              label: l.landingPage,
              value: l.sessions,
              secondary: `${Math.round(l.avgDurationSeconds || 0)}s avg`,
            }))}
            emptyMessage="No landing routes recorded yet."
          />
        </AdminPanelCard>

        <AdminPanelCard title="Exit Pages">
          <HorizontalBarBreakdown
            items={(report?.charts.exitPages || []).map((e) => ({
              label: e.exitPage,
              value: e.exits,
            }))}
            accentClass="bg-rose-500"
            emptyMessage="No exit pages recorded yet."
          />
        </AdminPanelCard>

        <AdminPanelCard title="Form Submission Volume">
          <HorizontalBarBreakdown
            items={(report?.charts.formPerformance || []).map((f) => ({
              label: f.title,
              value: f.submissions,
            }))}
            emptyMessage="No form submissions in this range."
          />
        </AdminPanelCard>
      </div>

      {/* Anonymized Recent Visitor Journeys */}
      <AdminPanelCard
        title="Recent Anonymized Visitor Journeys"
        subtitle="Session-level path summaries with zero personally identifiable information"
      >
        {!report || report.recentJourneys.length === 0 ? (
          <p className="py-8 text-center text-xs text-neutral-500">
            No visitor sessions recorded in this date window yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500">
                  <th className="pb-2 pr-3">Session</th>
                  <th className="pb-2 pr-3">Source</th>
                  <th className="pb-2 pr-3">Device / Location</th>
                  <th className="pb-2 pr-3">Pages Visited</th>
                  <th className="pb-2 pr-3">Duration</th>
                  <th className="pb-2">Started</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {report.recentJourneys.map((j) => (
                  <tr key={j.sessionId}>
                    <td className="py-2.5 pr-3 font-mono-num text-[11px]">
                      {j.sessionId.slice(0, 12)} · {j.isReturning ? 'Returning' : 'New'}
                    </td>
                    <td className="py-2.5 pr-3">{j.trafficSource}</td>
                    <td className="py-2.5 pr-3 text-neutral-500">
                      {j.deviceType} ({j.browser}) ·{' '}
                      {j.city !== 'Unresolved' ? `${j.city}, ${j.country}` : j.country}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num text-[11px]">
                      {j.pagesVisited.join(' -> ') || j.entryPage}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num">{j.durationSeconds}s</td>
                    <td className="py-2.5 font-mono-num text-[11px] text-neutral-500">
                      {new Date(j.startedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanelCard>
    </div>
  );
}

export function PerformanceInsightsModule() {
  const [filter, setFilter] = useState<DateFilterState>({
    preset: 'last_30_days',
    customStart: '',
    customEnd: '',
  });
  const [report, setReport] = useState<AnalyticsReportPayload | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams({ preset: filter.preset });
    if (filter.preset === 'custom' && filter.customStart) qs.set('start', filter.customStart);
    if (filter.preset === 'custom' && filter.customEnd) qs.set('end', filter.customEnd);
    adminFetch<AnalyticsReportPayload>(`/api/admin/analytics?${qs.toString()}`).then(setReport);
  }, [filter.preset, filter.customStart, filter.customEnd]);

  const ins = report?.insights;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Performance Insights Engine
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Separates directly measured website facts from data-backed optimization recommendations. Never fabricates results.
          </p>
        </div>
        <DateFilterBar value={filter} onChange={setFilter} />
      </div>

      {ins && (
        <>
          <AdminPanelCard
            title="Sample Confidence & Summary"
            subtitle={`Minimum recommended statistical threshold: ${ins.minimumSampleThreshold} sessions (Observed: ${ins.observedSessions} sessions, ${ins.observedInquiries} inquiries)`}
          >
            <div className="flex items-start gap-3">
              {ins.sampleSufficient ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-lime-500 mt-0.5" />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
              )}
              <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-200">
                {ins.summary}
              </p>
            </div>
          </AdminPanelCard>

          {ins.items.length === 0 ? (
            <AdminPanelCard>
              <p className="py-8 text-center text-xs text-neutral-500">
                Not enough real visitor or inquiry data yet to surface diagnostic observations for this range.
              </p>
            </AdminPanelCard>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {ins.items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A] p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-bold uppercase text-neutral-500">
                      <Lightbulb className="h-3.5 w-3.5 text-lime-500" />
                      {item.kind === 'measured_fact' ? 'Measured Fact' : 'Data-Backed Suggestion'}
                    </span>
                    <span
                      className={`font-mono-num text-[11px] font-semibold ${
                        item.category === 'positive'
                          ? 'text-lime-600 dark:text-[#C8F35B]'
                          : item.category === 'bottleneck' || item.category === 'negative'
                          ? 'text-amber-500'
                          : 'text-sky-500'
                      }`}
                    >
                      {item.category}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-neutral-900 dark:text-neutral-100">
                    {item.title}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300">{item.evidence}</p>
                  <p className="border-t border-neutral-200 dark:border-neutral-800 pt-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <strong className="text-neutral-800 dark:text-neutral-200">Action: </strong>
                    {item.recommendation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
