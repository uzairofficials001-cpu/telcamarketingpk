import { ArrowUpRight } from 'lucide-react';
import { ComparisonAttributes, PricingPackageItem } from '../config/pakistanPricing';

interface PackageComparisonProps {
  packages: PricingPackageItem[];
  categoryTitle: string;
  onSelectDetails: (pkg: PricingPackageItem) => void;
}

const COMPARISON_ROWS: { key: keyof ComparisonAttributes; label: string }[] = [
  { key: 'monthlyFee', label: 'Monthly management fee' },
  { key: 'campaignScope', label: 'Campaign scope' },
  { key: 'audienceResearch', label: 'Audience research' },
  { key: 'campaignStrategy', label: 'Campaign strategy' },
  { key: 'adCopywriting', label: 'Ad copywriting' },
  { key: 'creativeTesting', label: 'Creative testing' },
  { key: 'retargetingApproach', label: 'Retargeting approach' },
  { key: 'optimizationFrequency', label: 'Optimization frequency' },
  { key: 'reporting', label: 'Reporting' },
  { key: 'strategicReviews', label: 'Strategic reviews' },
];

export function PackageComparison({
  packages,
  categoryTitle,
  onSelectDetails,
}: PackageComparisonProps) {
  const comparable = packages.filter((p) => Boolean(p.comparison));
  if (comparable.length === 0) return null;

  return (
    <div className="mt-14 rounded-2xl border border-[#D8D0C2] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D5] px-6 py-5 sm:px-8">
        <div>
          <p className="font-mono-num text-[11px] font-semibold tracking-[0.18em] text-[#54504A]">
            SIDE-BY-SIDE SCOPE COMPARISON
          </p>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#0D0E10]">
            Compare {categoryTitle} Tiers
          </h3>
        </div>
        <p className="text-xs text-[#54504A]">
          Only deliverables included in each tier are shown.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E6E0D5] bg-[#FAF8F4]">
              <th className="w-56 px-6 py-4 text-xs font-semibold text-[#54504A]">
                Scope Dimension
              </th>
              {comparable.map((pkg) => {
                const isGrowth = pkg.tier === 'growth';
                return (
                  <th
                    key={pkg.id}
                    className={`px-6 py-4 align-top ${
                      isGrowth ? 'bg-[#0D0E10] text-[#F3EFE7]' : 'text-[#0D0E10]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold">
                        {pkg.shortName}
                      </span>
                      {isGrowth && (
                        <span className="font-mono-num text-[10px] font-semibold text-[#C8F35B]">
                          POPULAR SCOPE
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-1 font-mono-num text-xs font-semibold ${
                        isGrowth ? 'text-[#C9B99B]' : 'text-[#54504A]'
                      }`}
                    >
                      {pkg.monthlyFeeDisplay}
                    </p>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E6E0D5] text-sm">
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.key} className="hover:bg-[#FAF8F4]/70 transition-colors">
                <td className="px-6 py-3.5 text-xs font-semibold text-[#54504A]">
                  {row.label}
                </td>
                {comparable.map((pkg) => {
                  const isGrowth = pkg.tier === 'growth';
                  const value = pkg.comparison?.[row.key] || '—';
                  const muted = value.startsWith('Not included');
                  return (
                    <td
                      key={`${pkg.id}-${row.key}`}
                      className={`px-6 py-3.5 text-xs sm:text-sm leading-relaxed ${
                        isGrowth
                          ? 'bg-[#0D0E10]/[0.03] font-medium text-[#0D0E10]'
                          : muted
                          ? 'text-[#847D73]'
                          : 'text-[#2B2926]'
                      }`}
                    >
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))}

            <tr className="bg-[#FAF8F4]">
              <td className="px-6 py-4 text-xs font-semibold text-[#54504A]">
                Full Scope Breakdown
              </td>
              {comparable.map((pkg) => (
                <td key={`${pkg.id}-action`} className="px-6 py-4">
                  <button
                    type="button"
                    onClick={() => onSelectDetails(pkg)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D0E10] underline underline-offset-4 hover:text-[#54504A]"
                  >
                    <span>View {pkg.shortName} Details</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
