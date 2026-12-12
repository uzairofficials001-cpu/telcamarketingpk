import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Compass } from 'lucide-react';
import {
  PricingPackageItem,
  bundlePackages,
  googleAdsPackages,
  metaAdsPackages,
} from '../config/pakistanPricing';
import { getWhatsAppHref } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { ContactPrefill } from './ConversionContactSection';
import { SocialChannelIcon } from './SocialChannelIcon';

interface PackageRecommenderProps {
  onOpenPackageDetails: (pkg: PricingPackageItem) => void;
  onProceedToContact: (prefill: ContactPrefill) => void;
  whatsappNumber?: string;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}

const BUSINESS_TYPES = [
  'Dental / Healthcare Clinic',
  'Visa & Immigration Consultancy',
  'Real Estate Business',
  'Solar Company',
  'Skin & Hair Clinic',
  'Car Dealership',
  'E-commerce / Retail Brand',
  'Local / Professional Service',
  'Other Business / Startup',
];

const OBJECTIVES = [
  'WhatsApp Inquiries',
  'Lead Generation Forms',
  'Phone Calls & Walk-ins',
  'Website Traffic & Sales',
  'Brand Awareness & Demand',
];

const PLATFORMS = ['Meta Ads', 'Google Ads', 'Both (Meta + Google Bundle)', 'Not Sure Yet'] as const;

const AD_STATUSES = [
  'Not running ads yet',
  'Ran ads before, restarting properly',
  'Currently running ads & want to expand',
  'Multiple services / locations running now',
] as const;

const BUDGET_RANGES = [
  'Exploring initial starting budget (PKR)',
  'PKR 50,000 – PKR 120,000 / month ad spend',
  'PKR 120,000 – PKR 300,000 / month ad spend',
  'Above PKR 300,000 / month ad spend',
];

export function PackageRecommender({
  onOpenPackageDetails,
  onProceedToContact,
  whatsappNumber,
  onTrackEvent,
}: PackageRecommenderProps) {
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [objective, setObjective] = useState(OBJECTIVES[0]);
  const [platform, setPlatform] = useState<(typeof PLATFORMS)[number]>('Not Sure Yet');
  const [adStatus, setAdStatus] = useState<(typeof AD_STATUSES)[number]>(AD_STATUSES[0]);
  const [adBudget, setAdBudget] = useState(BUDGET_RANGES[0]);

  const suggestion = useMemo((): {
    pkg: PricingPackageItem;
    reason: string;
    serviceChoice: 'Meta Ads' | 'Google Ads' | 'Both' | 'Not Sure';
  } => {
    const isComplex =
      adStatus === AD_STATUSES[3] || adBudget === BUDGET_RANGES[3];
    const isExpanding =
      adStatus === AD_STATUSES[2] ||
      adBudget === BUDGET_RANGES[2] ||
      adStatus === AD_STATUSES[1];

    const tierIndex = isComplex ? 2 : isExpanding ? 1 : 0; // 0: Starter, 1: Growth, 2: Scale

    let resolvedCategory: 'meta' | 'google' | 'bundle' = 'meta';
    if (platform === 'Google Ads') {
      resolvedCategory = 'google';
    } else if (platform === 'Both (Meta + Google Bundle)') {
      resolvedCategory = 'bundle';
    } else if (platform === 'Not Sure Yet') {
      if (
        objective === 'Phone Calls & Walk-ins' ||
        businessType === 'Solar Company' ||
        businessType === 'Visa & Immigration Consultancy'
      ) {
        resolvedCategory = isExpanding || isComplex ? 'bundle' : 'google';
      } else {
        resolvedCategory = isComplex ? 'bundle' : 'meta';
      }
    }

    const pool =
      resolvedCategory === 'google'
        ? googleAdsPackages
        : resolvedCategory === 'bundle'
        ? bundlePackages
        : metaAdsPackages;

    const pkg = pool[tierIndex] || pool[0];

    const serviceChoice: 'Meta Ads' | 'Google Ads' | 'Both' | 'Not Sure' =
      resolvedCategory === 'google'
        ? 'Google Ads'
        : resolvedCategory === 'bundle'
        ? 'Both'
        : 'Meta Ads';

    const reason =
      tierIndex === 0
        ? 'An initial starting suggestion for focused setup and controlled weekly monitoring.'
        : tierIndex === 1
        ? 'An initial starting suggestion suited to structured testing, segmentation, and ongoing optimization.'
        : 'An initial starting suggestion suited to managing multiple offers, locations, or broader campaign scope.';

    return { pkg, reason, serviceChoice };
  }, [businessType, objective, platform, adStatus, adBudget]);

  const whatsappMessage = `Hi Telca Marketing! I used your package finder on the website and would like an initial recommendation:\n- Business Type: ${businessType}\n- Main Objective: ${objective}\n- Platform Interest: ${platform}\n- Current Ad Status: ${adStatus}\n- Approx. Monthly Ad Spend: ${adBudget}\n- Suggested Starting Point Shown: ${suggestion.pkg.name} (${suggestion.pkg.monthlyFeeDisplay})`;

  return (
    <div className="mt-14 rounded-2xl bg-[#0D0E10] p-7 sm:p-10 text-[#F3EFE7]">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Interactive 5-Question Guided Selector */}
        <div className="lg:col-span-7">
          <p className="font-mono-num text-xs font-semibold tracking-[0.18em] text-[#C8F35B]">
            GUIDED RECOMMENDATION
          </p>
          <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F3EFE7]">
            Not Sure Which Package Fits Your Business?
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#CFCAC0]">
            Tell us a little about your business and advertising goals. We&apos;ll help you
            identify a suitable starting point—simple and beginner-friendly.
          </p>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rec-business" className="block text-xs font-semibold text-[#C9B99B]">
                Business Type
              </label>
              <select
                id="rec-business"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              >
                {BUSINESS_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-objective" className="block text-xs font-semibold text-[#C9B99B]">
                Main Marketing Objective
              </label>
              <select
                id="rec-objective"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              >
                {OBJECTIVES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-platform" className="block text-xs font-semibold text-[#C9B99B]">
                Preferred Advertising Platform
              </label>
              <select
                id="rec-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as (typeof PLATFORMS)[number])}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              >
                {PLATFORMS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-status" className="block text-xs font-semibold text-[#C9B99B]">
                Current Advertising Activity
              </label>
              <select
                id="rec-status"
                value={adStatus}
                onChange={(e) => setAdStatus(e.target.value as (typeof AD_STATUSES)[number])}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              >
                {AD_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="rec-budget" className="block text-xs font-semibold text-[#C9B99B]">
                Approximate Monthly Advertising Budget (Paid Directly to Meta/Google)
              </label>
              <select
                id="rec-budget"
                value={adBudget}
                onChange={(e) => setAdBudget(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              >
                {BUDGET_RANGES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right: Non-Guaranteed Initial Starting Suggestion + Contact Form & Separate WhatsApp */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#2A2D32] bg-[#15171A] p-6 sm:p-7">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C9B99B]">
              <Compass className="h-4 w-4 text-[#C8F35B]" aria-hidden="true" />
              <span>INITIAL SUGGESTED STARTING POINT</span>
            </div>

            <h4 className="mt-3 font-display text-2xl font-bold text-[#F3EFE7]">
              {suggestion.pkg.name}
            </h4>
            <p className="mt-1 font-mono-num text-xl font-bold text-[#C8F35B]">
              {suggestion.pkg.monthlyFeeDisplay}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#C9B99B]">
              Management fee and advertising budget are separate.
            </p>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#CFCAC0]">
              {suggestion.reason}
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-[#9C978E]">
              This is an initial discussion starting point—final suitability is confirmed together
              with Telca Marketing after reviewing your actual business requirements.
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  onProceedToContact({
                    industry: businessType,
                    service: suggestion.serviceChoice,
                    packageName: `${suggestion.pkg.name} (${suggestion.pkg.monthlyFeeDisplay})`,
                    objectiveHint: `Recommended Starting Point: ${suggestion.pkg.name}. Objective: ${objective}. Activity: ${adStatus}. Est. Ad Spend: ${adBudget}.`,
                  })
                }
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#C8F35B] px-5 py-3 text-xs sm:text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
              >
                <span>Proceed to Contact Form</span>
                <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <a
                href={getWhatsAppHref(whatsappMessage, whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', {
                    eventLabel: `Package Recommender WhatsApp: ${suggestion.pkg.name}`,
                  })
                }
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#2E3238] bg-[#0D0E10] px-5 py-2.5 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
              >
                <SocialChannelIcon platform="whatsapp" size="md" />
                <span>Send Answers on WhatsApp</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => onOpenPackageDetails(suggestion.pkg)}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#26292E] px-5 py-2 text-xs font-medium text-[#CFCAC0] transition-colors hover:border-[#C9B99B] hover:text-[#F3EFE7]"
              >
                View {suggestion.pkg.shortName} Package Details
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
