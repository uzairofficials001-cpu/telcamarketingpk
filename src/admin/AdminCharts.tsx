import { useState } from 'react';

export function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 px-4 py-8 text-center">
      <p className="max-w-sm text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        {message}
      </p>
    </div>
  );
}

export function AreaTrafficChart({
  data,
}: {
  data: Array<{ date: string; sessions: number; pageViews: number }>;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <EmptyChartState message="No traffic data recorded in this date window yet. Real visits to the website will populate this chart automatically." />
    );
  }

  const width = 760;
  const height = 220;
  const padX = 36;
  const padY = 20;
  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.sessions, d.pageViews))
  );

  const getX = (idx: number) =>
    data.length === 1
      ? width / 2
      : padX + (idx / (data.length - 1)) * (width - padX * 2);
  const getY = (val: number) =>
    height - padY - (val / maxVal) * (height - padY * 2);

  const pvPoints = data.map((d, i) => `${getX(i)},${getY(d.pageViews)}`).join(' ');
  const sessPoints = data.map((d, i) => `${getX(i)},${getY(d.sessions)}`).join(' ');
  const pvArea = `${getX(0)},${height - padY} ${pvPoints} ${getX(data.length - 1)},${height - padY}`;

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#84CC16]" />
          <span>Page Views</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#0EA5E9]" />
          <span>Sessions</span>
        </span>
        {hoverIdx !== null && data[hoverIdx] && (
          <span className="ml-auto font-mono-num text-xs font-semibold text-neutral-800 dark:text-neutral-100">
            {data[hoverIdx].date}: {data[hoverIdx].sessions} sessions · {data[hoverIdx].pageViews} views
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="Website traffic over time"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((step) => {
          const y = height - padY - step * (height - padY * 2);
          return (
            <g key={step}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="currentColor"
                className="text-neutral-200 dark:text-neutral-800"
                strokeDasharray="3 4"
              />
              <text
                x={0}
                y={y + 4}
                className="fill-neutral-400 text-[10px] font-mono-num"
              >
                {Math.round(step * maxVal)}
              </text>
            </g>
          );
        })}

        <polygon points={pvArea} fill="rgba(132,204,22,0.14)" />
        {data.length > 1 && (
          <>
            <polyline
              fill="none"
              stroke="#84CC16"
              strokeWidth="2.4"
              points={pvPoints}
            />
            <polyline
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2"
              points={sessPoints}
            />
          </>
        )}

        {data.map((d, idx) => {
          const cx = getX(idx);
          return (
            <g key={d.date}>
              <circle cx={cx} cy={getY(d.pageViews)} r={hoverIdx === idx ? 5 : 3} fill="#84CC16" />
              <circle cx={cx} cy={getY(d.sessions)} r={hoverIdx === idx ? 5 : 3} fill="#0EA5E9" />
              <rect
                x={cx - 14}
                y={0}
                width={28}
                height={height}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      <div className="mt-1 flex justify-between font-mono-num text-[10px] text-neutral-500">
        <span>{data[0]?.date}</span>
        {data.length > 2 && <span>{data[Math.floor(data.length / 2)]?.date}</span>}
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
}

export function HorizontalBarBreakdown({
  items,
  emptyMessage,
  accentClass = 'bg-lime-500',
}: {
  items: Array<{ label: string; value: number; secondary?: string }>;
  emptyMessage: string;
  accentClass?: string;
}) {
  if (!items || items.length === 0) {
    return <EmptyChartState message={emptyMessage} />;
  }
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-neutral-800 dark:text-neutral-200">
                {item.label}
              </span>
              <span className="font-mono-num shrink-0 font-semibold text-neutral-700 dark:text-neutral-300">
                {item.value}
                {item.secondary ? ` (${item.secondary})` : ''}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              <div
                className={`h-full rounded-full ${accentClass}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutDistributionChart({
  segments,
  emptyMessage,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  emptyMessage: string;
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  if (total === 0) {
    return <EmptyChartState message={emptyMessage} />;
  }

  let cumulative = 0;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox="0 0 150 150" className="h-36 w-36 shrink-0" role="img" aria-label="Distribution chart">
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="20"
          className="text-neutral-100 dark:text-neutral-800"
        />
        {segments.map((seg) => {
          const frac = seg.value / total;
          const dash = frac * circumference;
          const offset = -(cumulative * circumference);
          cumulative += frac;
          return (
            <circle
              key={seg.label}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="20"
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={offset}
              transform="rotate(-90 75 75)"
            />
          );
        })}
        <text
          x="75"
          y="72"
          textAnchor="middle"
          className="fill-neutral-900 dark:fill-neutral-100 text-lg font-bold font-mono-num"
        >
          {total}
        </text>
        <text
          x="75"
          y="88"
          textAnchor="middle"
          className="fill-neutral-500 text-[10px]"
        >
          Total
        </text>
      </svg>

      <div className="flex-1 space-y-2 w-full">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate text-neutral-700 dark:text-neutral-300">{seg.label}</span>
            </div>
            <span className="font-mono-num shrink-0 font-semibold text-neutral-900 dark:text-neutral-100">
              {seg.value} · {Math.round((seg.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
