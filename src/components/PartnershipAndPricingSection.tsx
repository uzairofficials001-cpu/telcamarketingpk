import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Info,
  Layers,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  PRICING_CLARIFICATION_BODY,
  PRICING_CLARIFICATION_HEADLINE,
  PRICING_CLARIFICATION_POINTS,
  PricingCategory,
  PricingPackageItem,
  bundlePackages,
  googleAdsPackages,
  metaAdsPackages,
} from '../config/pakistanPricing';
import { getWhatsAppHref } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings, SiteSectionContent } from '../shared/cmsTypes';
import type { ContactPrefill } from './ConversionContactSection';
import { MagneticButton } from './MagneticButton';
import { PackageComparison } from './PackageComparison';
import { PackageDetailsModal } from './PackageDetailsModal';
import { PackageRecommender } from './PackageRecommender';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';
import { SocialChannelIcon } from './SocialChannelIcon';

gsap.registerPlugin(ScrollTrigger);

const PARTNERSHIP_STEPS = [
  {
    num: '01',
    title: 'Tell Us About Your Business',
    description: 'Share your business, services and goals.',
  },
  {
    num: '02',
    title: 'Discuss Your Requirements',
    description: 'We understand your audience, challenges and advertising objectives.',
  },
  {
    num: '03',
    title: 'Get a Suitable Strategy',
    description: 'We recommend the relevant service and discuss an appropriate package.',
  },
  {
    num: '04',
    title: 'Campaign Planning and Setup',
    description: 'After agreement, we plan and prepare the agreed campaign.',
  },
  {
    num: '05',
    title: 'Management and Optimization',
    description: 'We manage the campaigns according to the agreed scope.',
  },
  {
    num: '06',
    title: 'Reporting and Communication',
    description: 'We share relevant campaign insights and discuss improvement opportunities.',
  },
];

const CATEGORY_META: Record<
  PricingCategory,
  { label: string; title: string; subtitle: string; packages: PricingPackageItem[] }
> = {
  meta: {
    label: 'Meta Ads',
    title: 'Meta Ads Management',
    subtitle: 'Facebook & Instagram campaign management quoted in PKR.',
    packages: metaAdsPackages,
  },
  google: {
    label: 'Google Ads',
    title: 'Google Ads Management',
    subtitle: 'Google Search advertising management quoted in PKR.',
    packages: googleAdsPackages,
  },
  bundle: {
    label: 'Meta + Google Bundle',
    title: 'Meta + Google Bundle',
    subtitle: '10% off the combined management fee when managing both platforms together.',
    packages: bundlePackages,
  },
};

export function PartnershipAndPricingSection({
  category,
  onCategoryChange,
  onChoosePackageForContact,
  onRecommenderContact,
  cmsContent,
  company,
  onSectionAction,
  onTrackEvent,
}: {
  category: PricingCategory;
  onCategoryChange: (cat: PricingCategory) => void;
  onChoosePackageForContact: (pkg: PricingPackageItem) => void;
  onRecommenderContact: (prefill: ContactPrefill) => void;
  cmsContent?: SiteSectionContent;
  company?: CompanySettings;
  onSectionAction?: (href: string) => void;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}) {
  const pricingKickerOverride = getCmsTextOverride(
    cmsContent?.kicker,
    '08 · PRICING & PACKAGES · PAKISTAN (PKR)'
  );
  const pricingHeadingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'The Right Strategy. The Right Level of Support.'
  );
  const pricingDescOverride = getCmsTextOverride(
    cmsContent?.description,
    'Every business has different advertising requirements. Click any package below to select it, explore details, or go straight to our consultation form.'
  );
  const [activeStep, setActiveStep] = useState(0);
  // Track selected package ID per category so ALL 4 plans (Starter, Growth, Scale, Custom) are genuinely selectable
  const [selectedPlanIds, setSelectedPlanIds] = useState<Record<PricingCategory, string>>({
    meta: metaAdsPackages[1].id,
    google: googleAdsPackages[1].id,
    bundle: bundlePackages[1].id,
  });
  const [showComparison, setShowComparison] = useState(true);
  const [modalPackage, setModalPackage] = useState<PricingPackageItem | null>(null);

  const pricingSectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const bundleMotionRef = useRef<SVGSVGElement>(null);
  const customCardRef = useRef<HTMLElement>(null);

  const currentCategory = CATEGORY_META[category];
  const standardPackages = currentCategory.packages.filter((p) => p.tier !== 'custom');
  const customPackage = currentCategory.packages.find((p) => p.tier === 'custom');
  const activeSelectedPlanId = selectedPlanIds[category];
  const activeSelectedPkg =
    currentCategory.packages.find((p) => p.id === activeSelectedPlanId) ||
    currentCategory.packages[1];

  const handleSelectPlan = (pkg: PricingPackageItem) => {
    setSelectedPlanIds((prev) => ({
      ...prev,
      [category]: pkg.id,
    }));
  };

  // GSAP Animations for Pricing Cards, Bundle Motion Graphics, and Custom Highlight
  useEffect(() => {
    const section = pricingSectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      // Bundle spotlight continuous dual-channel flow motion graphic
      if (bundleMotionRef.current) {
        const lines = bundleMotionRef.current.querySelectorAll('.bundle-flow');
        if (lines.length > 0) {
          gsap.fromTo(
            lines,
            { strokeDashoffset: 100 },
            { strokeDashoffset: 0, duration: 2.2, repeat: -1, ease: 'none' }
          );
        }
        const pulses = bundleMotionRef.current.querySelectorAll('.bundle-pulse');
        if (pulses.length > 0) {
          gsap.fromTo(
            pulses,
            { scale: 0.85, opacity: 0.85, transformOrigin: 'center center' },
            {
              scale: 1.45,
              opacity: 0.1,
              duration: 1.7,
              repeat: -1,
              stagger: 0.35,
              ease: 'sine.out',
            }
          );
        }
      }

      if (customCardRef.current) {
        const orbit = customCardRef.current.querySelector('.custom-orbit');
        if (orbit) {
          gsap.to(orbit, {
            rotation: 360,
            transformOrigin: 'center center',
            duration: 14,
            repeat: -1,
            ease: 'none',
          });
        }
      }
    }, pricingSectionRef);

    return () => ctx.revert();
  }, [category]);

  // Animate cards cleanly when switching categories (Meta / Google / Bundle)
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const cards = grid.querySelectorAll('.pricing-tier-card');
    if (cards.length > 0) {
      gsap.fromTo(
        cards,
        { y: 18, opacity: 0.35 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.08,
          ease: 'power3.out',
        }
      );
    }
  }, [category]);

  return (
    <>
      {/* SECTION 07 — HOW WE WORK TOGETHER */}
      <section
        id="process"
        className="border-t border-[#26292E] bg-[#0D0E10] py-20 sm:py-28 text-[#F3EFE7]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C9B99B]">
              07 · HOW WE WORK TOGETHER
            </p>
            <h2
              className="headline-balance mt-4 font-display font-bold leading-[1.02] text-[#F3EFE7]"
              style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.6rem)' }}
            >
              A Clear Process. A Focused Partnership.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PARTNERSHIP_STEPS.map((step, idx) => {
              const active = idx === activeStep;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  onMouseEnter={() => setActiveStep(idx)}
                  className={`flex flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-200 ${
                    active
                      ? 'border-[#C8F35B]/60 bg-[#15171A]'
                      : 'border-[#26292E] bg-[#0D0E10] hover:border-[#3A3E46]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-num text-sm font-bold ${
                        active ? 'text-[#C8F35B]' : 'text-[#C9B99B]'
                      }`}
                    >
                      {step.num}
                    </span>
                    <span className="h-px flex-1 mx-3 bg-[#26292E]" aria-hidden="true" />
                  </div>
                  <div className="mt-6">
                    <h3 className="font-display text-xl font-bold text-[#F3EFE7]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#9C978E]">
                      {step.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 08 — PREMIUM PRICING & PACKAGE EXPERIENCE */}
      <section
        id="pricing"
        ref={pricingSectionRef}
        className="bg-[#F3EFE7] py-20 sm:py-28 text-[#0D0E10]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Pricing Header */}
          <div className="grid grid-cols-1 gap-8 border-b border-[#D8D0C2] pb-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#54504A]">
                {pricingKickerOverride || '08 · PRICING & PACKAGES · PAKISTAN (PKR)'}
              </p>
              <h2
                className="headline-balance mt-4 font-display font-bold leading-[1.02] text-[#0D0E10]"
                style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.85rem)' }}
              >
                {pricingHeadingOverride || 'The Right Strategy. The Right Level of Support.'}
              </h2>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <p className="text-base leading-relaxed text-[#433F3A]">
                {pricingDescOverride ||
                  'Every business has different advertising requirements. Click any package below to select it, explore details, or go straight to our consultation form.'}
              </p>
              <p className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0C2] bg-white px-3.5 py-2 text-xs font-semibold text-[#0D0E10]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#0D0E10]" aria-hidden="true" />
                <span>Management fee and advertising budget are separate.</span>
              </p>
            </div>
          </div>

          {/* MOST HIGHLIGHTED FEATURE: ANIMATED META + GOOGLE BUNDLE SPOTLIGHT */}
          <div className="mt-10 relative overflow-hidden rounded-3xl border-2 border-[#0D0E10] bg-[#0D0E10] p-6 sm:p-8 lg:p-10 text-[#F3EFE7] shadow-[0_28px_70px_rgba(13,14,16,0.22)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25 blur-[90px]"
              style={{
                background:
                  'radial-gradient(circle, rgba(200,243,91,0.55) 0%, rgba(201,185,155,0.12) 60%, transparent 75%)',
              }}
            />

            <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8F35B] px-3 py-1 font-mono-num text-[11px] font-bold text-[#0D0E10]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>RECOMMENDED COMBINATION · 10% SAVINGS</span>
                  </span>
                  <span className="font-mono-num text-xs text-[#C9B99B]">
                    META + GOOGLE BUNDLE
                  </span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-[#F3EFE7]">
                  Two Platforms. One Connected Growth Engine.
                </h3>

                <p className="text-sm leading-relaxed text-[#CFCAC0]">
                  Capture people scrolling Facebook &amp; Instagram AND people actively searching on
                  Google—with <strong className="text-[#C8F35B]">10% off the combined management fee</strong>{' '}
                  (starting at PKR 49,500/month instead of PKR 55,000/month). Management fee and ad spend are separate.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onCategoryChange('bundle')}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-all ${
                      category === 'bundle'
                        ? 'bg-[#F3EFE7] text-[#0D0E10]'
                        : 'bg-[#C8F35B] text-[#0D0E10] hover:bg-[#d8fa7d]'
                    }`}
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {category === 'bundle'
                        ? 'Viewing Bundle Packages Below'
                        : 'Explore Meta + Google Bundles (10% Off)'}
                    </span>
                  </button>

                  <a
                    href={getWhatsAppHref(
                      'Hi Telca Marketing! I want to discuss the Meta + Google Bundle with 10% combined management fee savings.',
                      company?.whatsappNumber
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onTrackEvent?.('whatsapp_click', { eventLabel: 'Pricing Bundle Spotlight WhatsApp' })
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-4 py-2.5 text-xs font-semibold text-[#C8F35B] hover:border-[#C8F35B]"
                  >
                    <SocialChannelIcon platform="whatsapp" size="md" />
                    <span>Ask on WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Animated Motion Graphic: Dual-Platform Convergence */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-[#26292E] bg-[#15171A] p-4 sm:p-5">
                  <svg
                    ref={bundleMotionRef}
                    viewBox="0 0 420 150"
                    fill="none"
                    className="w-full h-auto"
                    aria-hidden="true"
                  >
                    {/* Meta Input Node */}
                    <rect x="14" y="18" width="118" height="44" rx="10" fill="#0D0E10" stroke="#C9B99B" strokeWidth="1.2" />
                    <text x="73" y="37" textAnchor="middle" fill="#C9B99B" fontSize="9" fontFamily="monospace">
                      META ADS
                    </text>
                    <text x="73" y="51" textAnchor="middle" fill="#F3EFE7" fontSize="8.5">
                      FB · IG Discovery
                    </text>

                    {/* Google Input Node */}
                    <rect x="14" y="88" width="118" height="44" rx="10" fill="#0D0E10" stroke="#C8F35B" strokeWidth="1.2" />
                    <text x="73" y="107" textAnchor="middle" fill="#C8F35B" fontSize="9" fontFamily="monospace">
                      GOOGLE ADS
                    </text>
                    <text x="73" y="121" textAnchor="middle" fill="#F3EFE7" fontSize="8.5">
                      High-Intent Search
                    </text>

                    {/* Animated Signal Streams */}
                    <path
                      d="M132 40 C 185 40, 200 75, 250 75"
                      stroke="#C9B99B"
                      strokeWidth="2"
                      strokeDasharray="6 5"
                      className="bundle-flow"
                    />
                    <path
                      d="M132 110 C 185 110, 200 75, 250 75"
                      stroke="#C8F35B"
                      strokeWidth="2.2"
                      strokeDasharray="6 5"
                      className="bundle-flow"
                    />
                    <path
                      d="M250 75 L 296 75"
                      stroke="#C8F35B"
                      strokeWidth="2.5"
                      strokeDasharray="8 4"
                      className="bundle-flow"
                    />

                    {/* Convergence Hub */}
                    <circle cx="250" cy="75" r="17" stroke="#C8F35B" strokeOpacity="0.4" className="bundle-pulse" />
                    <circle cx="250" cy="75" r="10" fill="#0D0E10" stroke="#C8F35B" strokeWidth="2" />
                    <text x="250" y="78" textAnchor="middle" fill="#C8F35B" fontSize="8" fontFamily="monospace">
                      10%
                    </text>

                    {/* Unified Result Node */}
                    <rect x="296" y="42" width="112" height="66" rx="12" fill="#0D0E10" stroke="#C8F35B" strokeWidth="1.6" />
                    <text x="352" y="64" textAnchor="middle" fill="#C8F35B" fontSize="9" fontFamily="monospace">
                      UNIFIED GROWTH
                    </text>
                    <text x="352" y="80" textAnchor="middle" fill="#F3EFE7" fontSize="9.5" fontWeight="bold">
                      From PKR 49,500
                    </text>
                    <text x="352" y="95" textAnchor="middle" fill="#9C978E" fontSize="7.5">
                      Ad budget separate
                    </text>
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Category Selector + Comparison Toggle */}
          <div className="mt-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Select advertising service pricing category"
              className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#D8D0C2] bg-white p-1.5"
            >
              {(['meta', 'google', 'bundle'] as PricingCategory[]).map((key) => {
                const active = category === key;
                const isBundle = key === 'bundle';
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onCategoryChange(key)}
                    className={`min-h-[42px] rounded-full px-5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#0D0E10] text-[#F3EFE7] shadow-sm'
                        : isBundle
                        ? 'bg-[#0D0E10]/5 text-[#0D0E10] hover:bg-[#0D0E10]/10'
                        : 'text-[#54504A] hover:text-[#0D0E10]'
                    }`}
                  >
                    <span>{CATEGORY_META[key].label}</span>
                    {isBundle && (
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                          active
                            ? 'bg-[#C8F35B] text-[#0D0E10]'
                            : 'bg-[#0D0E10] text-[#C8F35B]'
                        }`}
                      >
                        10% OFF
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-full border border-[#D8D0C2] bg-white px-4 py-2 text-xs font-medium text-[#54504A]">
                Selected: <strong className="text-[#0D0E10]">{activeSelectedPkg.name}</strong>
              </div>

              <button
                type="button"
                onClick={() => setShowComparison((v) => !v)}
                aria-expanded={showComparison}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#D8D0C2] bg-white px-4 py-2 text-xs font-semibold text-[#0D0E10] transition-colors hover:border-[#0D0E10]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showComparison ? 'Hide Tier Comparison' : 'Compare Tiers'}</span>
              </button>
            </div>
          </div>

          {/* Bundle Fee Schedule Table when Bundle Category is Active */}
          {category === 'bundle' && (
            <div className="mt-8 rounded-2xl border-2 border-[#0D0E10] bg-white p-6 sm:p-8 shadow-sm">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-5">
                  <p className="font-mono-num text-xs font-semibold tracking-[0.16em] text-[#54504A]">
                    10% COMBINED MANAGEMENT FEE DISCOUNT
                  </p>
                  <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0D0E10]">
                    Bundle Pricing Breakdown (PKR)
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#54504A]">
                    The 10% discount applies strictly to the combined management fee—not
                    advertising spend, platform charges, taxes, or separately quoted additional
                    services. Management fee and advertising budget are separate.
                  </p>
                </div>

                <div className="lg:col-span-7 overflow-x-auto">
                  <table className="w-full min-w-[460px] text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#E6E0D5] text-[#54504A]">
                        <th className="py-2.5 pr-4 font-semibold">Bundle</th>
                        <th className="py-2.5 px-4 font-semibold">Original monthly fee</th>
                        <th className="py-2.5 pl-4 font-semibold text-[#0D0E10]">
                          Discounted monthly fee
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] tabular-nums-clean">
                      <tr>
                        <td className="py-3 pr-4 font-semibold text-[#0D0E10]">
                          Starter + Starter
                        </td>
                        <td className="py-3 px-4 font-mono-num text-[#54504A]">PKR 55,000</td>
                        <td className="py-3 pl-4 font-mono-num font-bold text-[#0D0E10]">
                          PKR 49,500
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 pr-4 font-semibold text-[#0D0E10]">
                          Growth + Growth
                        </td>
                        <td className="py-3 px-4 font-mono-num text-[#54504A]">PKR 95,000</td>
                        <td className="py-3 pl-4 font-mono-num font-bold text-[#0D0E10]">
                          PKR 85,500
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 pr-4 font-semibold text-[#0D0E10]">
                          Scale + Scale
                        </td>
                        <td className="py-3 px-4 font-mono-num text-[#54504A]">PKR 160,000</td>
                        <td className="py-3 pl-4 font-mono-num font-bold text-[#0D0E10]">
                          PKR 144,000
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 pr-4 font-semibold text-[#0D0E10]">
                          Custom + Custom
                        </td>
                        <td className="py-3 px-4 text-[#54504A]">Based on scope</td>
                        <td className="py-3 pl-4 font-semibold text-[#0D0E10]">
                          10% off agreed combined fee
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Package Tiers Container */}
          <div ref={gridRef} className="mt-8 space-y-6">
            {/* 3 Standard Tiers: ALL interactively selectable */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
              {standardPackages.map((pkg) => {
                const isSelected = pkg.id === activeSelectedPlanId;
                const isGrowth = pkg.tier === 'growth';
                const isBundleCat = pkg.category === 'bundle';

                return (
                  <article
                    key={pkg.id}
                    onClick={() => handleSelectPlan(pkg)}
                    className={`pricing-tier-card group relative flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-7 sm:p-8 transition-all duration-300 hover:-translate-y-1 ${
                      isSelected
                        ? 'border-[#C8F35B] bg-[#0D0E10] text-[#F3EFE7] shadow-[0_24px_60px_rgba(13,14,16,0.2)]'
                        : isBundleCat
                        ? 'border-[#C9B99B] bg-white text-[#0D0E10] hover:border-[#0D0E10]'
                        : 'border-[#D8D0C2] bg-white text-[#0D0E10] hover:border-[#0D0E10]/60'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`font-mono-num text-xs font-semibold tracking-wider ${
                            isSelected ? 'text-[#C9B99B]' : 'text-[#54504A]'
                          }`}
                        >
                          {pkg.shortName.toUpperCase()}
                        </span>

                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#C8F35B] px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[#0D0E10]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>SELECTED PLAN</span>
                          </span>
                        ) : isGrowth ? (
                          <span className="font-mono-num text-[11px] font-semibold text-[#54504A]">
                            POPULAR SCOPE
                          </span>
                        ) : (
                          <span className="font-mono-num text-[11px] font-medium text-[#736D65] group-hover:text-[#0D0E10]">
                            Click to select
                          </span>
                        )}
                      </div>

                      <h3
                        className={`mt-3 font-display text-2xl font-bold ${
                          isSelected ? 'text-[#F3EFE7]' : 'text-[#0D0E10]'
                        }`}
                      >
                        {pkg.name}
                      </h3>

                      {/* Large Editorial Price Typography + Explicit Ad Spend Separate Notice */}
                      <div
                        className={`mt-5 border-y py-5 ${
                          isSelected ? 'border-[#26292E]' : 'border-[#E6E0D5]'
                        }`}
                      >
                        {pkg.originalCombinedFeeDisplay && (
                          <p
                            className={`mb-1 font-mono-num text-xs ${
                              isSelected ? 'text-[#9C978E]' : 'text-[#54504A]'
                            }`}
                          >
                            Original combined fee: {pkg.originalCombinedFeeDisplay}
                          </p>
                        )}
                        <p
                          className={`font-mono-num text-2xl sm:text-[28px] font-bold tracking-tight ${
                            isSelected ? 'text-[#C8F35B]' : 'text-[#0D0E10]'
                          }`}
                        >
                          {pkg.monthlyFeeDisplay}
                        </p>
                        {pkg.discountNote && (
                          <p
                            className={`mt-1 text-xs font-medium ${
                              isSelected ? 'text-[#C9B99B]' : 'text-[#54504A]'
                            }`}
                          >
                            {pkg.discountNote}
                          </p>
                        )}
                        <p
                          className={`mt-2 text-[11px] font-semibold ${
                            isSelected ? 'text-[#C9B99B]' : 'text-[#54504A]'
                          }`}
                        >
                          Management fee only · Ad spend is separate
                        </p>
                      </div>

                      <p
                        className={`mt-5 text-sm leading-relaxed ${
                          isSelected ? 'text-[#CFCAC0]' : 'text-[#433F3A]'
                        }`}
                      >
                        {pkg.positioning}
                      </p>

                      {/* Key Deliverables */}
                      <ul className="mt-5 space-y-2.5">
                        {pkg.highlights.map((item) => (
                          <li
                            key={item}
                            className={`flex items-start gap-2.5 text-sm ${
                              isSelected ? 'text-[#F3EFE7]' : 'text-[#0D0E10]'
                            }`}
                          >
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                isSelected ? 'text-[#C8F35B]' : 'text-[#0D0E10]'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <p
                        className={`mt-5 border-t pt-4 text-xs leading-relaxed ${
                          isSelected
                            ? 'border-[#26292E] text-[#9C978E]'
                            : 'border-[#E6E0D5] text-[#54504A]'
                        }`}
                      >
                        <span
                          className={`font-semibold ${
                            isSelected ? 'text-[#C9B99B]' : 'text-[#0D0E10]'
                          }`}
                        >
                          Suitable for:{' '}
                        </span>
                        {pkg.suitableFor}
                      </p>
                    </div>

                    {/* Package Actions: Choose This Package (Package-Specific WhatsApp), Details, & Qualification Form */}
                    <div
                      className="mt-7 space-y-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MagneticButton
                        href={getWhatsAppHref(pkg.whatsappChooseMessage, company?.whatsappNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          handleSelectPlan(pkg);
                          onTrackEvent?.('whatsapp_click', {
                            eventLabel: `Pricing Choose WhatsApp: ${pkg.name}`,
                          });
                        }}
                        className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs sm:text-sm font-bold transition-colors ${
                          isSelected
                            ? 'bg-[#C8F35B] text-[#0D0E10] hover:bg-[#d8fa7d]'
                            : 'bg-[#0D0E10] text-[#F3EFE7] hover:bg-[#1C1F24]'
                        }`}
                      >
                        <SocialChannelIcon
                          platform="whatsapp"
                          size="md"
                          className={isSelected ? 'ring-1 ring-[#0D0E10]/20' : ''}
                        />
                        <span>{pkg.ctaChooseLabel}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </MagneticButton>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectPlan(pkg);
                            setModalPackage(pkg);
                          }}
                          className={`inline-flex min-h-[42px] items-center justify-center rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'border-[#2E3238] bg-[#15171A] text-[#F3EFE7] hover:border-[#C9B99B]'
                              : 'border-[#D8D0C2] bg-[#FAF8F4] text-[#0D0E10] hover:border-[#0D0E10]'
                          }`}
                        >
                          Package Details
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleSelectPlan(pkg);
                            onChoosePackageForContact(pkg);
                          }}
                          className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'border-[#C8F35B]/40 bg-[#15171A] text-[#C8F35B] hover:border-[#C8F35B]'
                              : 'border-[#D8D0C2] bg-[#FAF8F4] text-[#0D0E10] hover:border-[#0D0E10]'
                          }`}
                        >
                          <span>Inquiry Form</span>
                          <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* 4th Tier: Attractively Highlighted & Selectable Custom Package Showcase */}
            {customPackage && (() => {
              const isCustomSelected = customPackage.id === activeSelectedPlanId;
              return (
                <article
                  ref={customCardRef}
                  onClick={() => handleSelectPlan(customPackage)}
                  className={`pricing-tier-card relative cursor-pointer overflow-hidden rounded-3xl border-2 p-7 sm:p-9 transition-all duration-300 ${
                    isCustomSelected
                      ? 'border-[#C8F35B] bg-gradient-to-br from-[#0D0E10] via-[#15171A] to-[#0D0E10] text-[#F3EFE7] shadow-[0_26px_70px_rgba(13,14,16,0.24)]'
                      : 'border-[#C9B99B] bg-gradient-to-br from-[#15171A] via-[#1A1C20] to-[#0D0E10] text-[#F3EFE7] hover:border-[#C8F35B]/70'
                  }`}
                >
                  <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono-num text-xs font-semibold tracking-wider text-[#C9B99B]">
                          TAILORED SCOPE · {customPackage.platformLabel.toUpperCase()}
                        </span>
                        {isCustomSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#C8F35B] px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[#0D0E10]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>SELECTED PLAN</span>
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#C9B99B]/40 px-2.5 py-0.5 font-mono-num text-[10px] text-[#C9B99B]">
                            CUSTOM ARCHITECTURE
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#F3EFE7]">
                        {customPackage.name}
                      </h3>
                      <p className="mt-2 font-mono-num text-xl sm:text-2xl font-bold text-[#C8F35B]">
                        {customPackage.monthlyFeeDisplay}
                      </p>
                      {customPackage.discountNote && (
                        <p className="mt-1 text-xs font-medium text-[#C9B99B]">
                          {customPackage.discountNote}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs font-semibold text-[#C9B99B]">
                        Management fee and advertising budget are separate.
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#CFCAC0]">
                        {customPackage.positioning}
                      </p>
                    </div>

                    <div className="lg:col-span-4 rounded-2xl border border-[#26292E] bg-[#0D0E10]/80 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono-num text-[11px] font-semibold text-[#C9B99B]">
                          POSSIBLE CUSTOM SCOPE
                        </p>
                        <svg
                          width="28"
                          height="28"
                          viewBox="0 0 28 28"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="14"
                            cy="14"
                            r="11"
                            stroke="#C8F35B"
                            strokeOpacity="0.45"
                            strokeDasharray="4 3"
                            className="custom-orbit"
                          />
                          <circle cx="14" cy="14" r="4" fill="#C8F35B" />
                        </svg>
                      </div>
                      <ul className="mt-3 space-y-2">
                        {customPackage.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[#F3EFE7]"
                          >
                            <Check
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className="lg:col-span-3 flex flex-col gap-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MagneticButton
                        onClick={() => {
                          handleSelectPlan(customPackage);
                          onChoosePackageForContact(customPackage);
                        }}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#C8F35B] px-5 py-3 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
                      >
                        <span>{customPackage.ctaChooseLabel}</span>
                        <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </MagneticButton>

                      <button
                        type="button"
                        onClick={() => {
                          handleSelectPlan(customPackage);
                          setModalPackage(customPackage);
                        }}
                        className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#2E3238] bg-[#0D0E10] px-5 py-2 text-xs font-semibold text-[#F3EFE7] transition-colors hover:border-[#C9B99B]"
                      >
                        View Package Details
                      </button>

                      <a
                        href={getWhatsAppHref(
                          customPackage.whatsappChooseMessage,
                          company?.whatsappNumber
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          onTrackEvent?.('whatsapp_click', {
                            eventLabel: `Pricing Custom WhatsApp: ${customPackage.name}`,
                          })
                        }
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-[#2E3238] bg-[#15171A] px-5 py-2 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                      >
                        <SocialChannelIcon platform="whatsapp" size="md" />
                        <span>Discuss on WhatsApp</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })()}
          </div>

          {/* Interactive Comparison Experience */}
          {showComparison && (
            <PackageComparison
              packages={currentCategory.packages}
              categoryTitle={currentCategory.label}
              onSelectDetails={(pkg) => {
                handleSelectPlan(pkg);
                setModalPackage(pkg);
              }}
            />
          )}

          {/* Package Recommendation Experience */}
          <PackageRecommender
            onOpenPackageDetails={(pkg) => setModalPackage(pkg)}
            onProceedToContact={onRecommenderContact}
            whatsappNumber={company?.whatsappNumber}
            onTrackEvent={onTrackEvent}
          />

          {/* Mandatory Visible Pricing Clarifications */}
          <div className="mt-12 rounded-2xl border border-[#D8D0C2] bg-white p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <Info className="mt-1 h-5 w-5 shrink-0 text-[#0D0E10]" aria-hidden="true" />
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#0D0E10]">
                    {PRICING_CLARIFICATION_HEADLINE}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#433F3A]">
                    {PRICING_CLARIFICATION_BODY}
                  </p>
                </div>

                <ul className="grid grid-cols-1 gap-2.5 border-t border-[#E6E0D5] pt-4 sm:grid-cols-2">
                  {PRICING_CLARIFICATION_POINTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed text-[#54504A]"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D0E10]" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <SectionCmsExtras cmsContent={cmsContent} tone="light" onAction={onSectionAction} />
        </div>
      </section>

      {/* Package Details Full Modal Experience */}
      <PackageDetailsModal
        pkg={modalPackage}
        onClose={() => setModalPackage(null)}
        whatsappNumber={company?.whatsappNumber}
        onTrackEvent={onTrackEvent}
        onChoosePackage={(pkg) => {
          handleSelectPlan(pkg);
          setModalPackage(null);
          onChoosePackageForContact(pkg);
        }}
      />
    </>
  );
}
