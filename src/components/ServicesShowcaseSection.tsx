import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Info,
  Layers,
  Search,
  Target,
  TrendingUp,
} from 'lucide-react';
import { getWhatsAppHref, siteConfig } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings, SiteSectionContent } from '../shared/cmsTypes';
import { MagneticButton } from './MagneticButton';
import { getCmsTextOverride, isSafeMediaHref, SectionCmsExtras } from './SectionCmsExtras';
import { SocialChannelIcon } from './SocialChannelIcon';

gsap.registerPlugin(ScrollTrigger);

const META_OBJECTIVES = [
  {
    id: 'whatsapp',
    label: 'WhatsApp Inquiries',
    audience: 'Local & city-targeted Pakistani buyers',
    hook: 'Direct problem-solution visual creative',
    action: 'Opens pre-context WhatsApp business chat',
  },
  {
    id: 'leads',
    label: 'Lead Generation',
    audience: 'Service-intent demographics & lookalikes',
    hook: 'Qualifying ad copy & native lead form',
    action: 'Captures verified name, phone & need',
  },
  {
    id: 'inquiries',
    label: 'Customer Inquiries',
    audience: 'High-relevance interest & engagement clusters',
    hook: 'Offer clarity built for fast decision-making',
    action: 'Routes prospects directly to your sales team',
  },
  {
    id: 'traffic',
    label: 'Website Traffic',
    audience: 'Prospects exploring product or clinic details',
    hook: 'Curated social preview linking to key pages',
    action: 'Sends qualified visitors to dedicated landing pages',
  },
  {
    id: 'sales',
    label: 'Sales & Conversions',
    audience: 'E-commerce shoppers & warm retargeting pools',
    hook: 'Product showcase & dynamic retargeting loops',
    action: 'Tracks purchase & checkout actions cleanly',
  },
  {
    id: 'awareness',
    label: 'Brand Awareness',
    audience: 'Regional discovery across Facebook & Instagram',
    hook: 'Memorable brand storytelling & positioning',
    action: 'Builds qualified top-of-funnel retargeting pools',
  },
] as const;

const META_CAPABILITIES = [
  'Campaign strategy',
  'Audience research',
  'Campaign setup',
  'Ad set and campaign management',
  'Audience targeting',
  'Retargeting strategy',
  'Advertising performance monitoring',
  'Campaign optimization',
  'Reporting',
];

const GOOGLE_SEARCH_EXAMPLES = [
  {
    query: 'dental clinic near me dha lahore',
    intent: 'High Local Service Intent',
    adTitle: 'Specialist Dental Care in DHA Lahore · Book Consultation',
    adDetail: 'Location-focused Search ad + call & appointment tracking.',
    signal: 'Exact & phrase match keywords · Negative filters applied',
  },
  {
    query: '10kw solar system price in pakistan',
    intent: 'Active Buyer Research Intent',
    adTitle: 'Residential & Commercial Solar Solutions · Custom PKR Quote',
    adDetail: 'Intent-matched landing destination + WhatsApp/form conversion tracking.',
    signal: 'Filtered against job-seeker & unrelated DIY terms',
  },
  {
    query: 'study visa consultant islamabad',
    intent: 'Destination-Specific Consultation Intent',
    adTitle: 'Guidance for UK, Australia & Canada Study Applications',
    adDetail: 'Structured ad groups by destination + qualifying inquiry form.',
    signal: 'Bid focus prioritized on qualified inquiry conversions',
  },
] as const;

const GOOGLE_CAPABILITIES = [
  'Keyword research',
  'Search intent analysis',
  'Campaign planning',
  'Search advertising',
  'Ad copywriting',
  'Campaign management',
  'Conversion tracking planning',
  'Performance monitoring',
  'Optimization',
  'Reporting',
];

export function ServicesShowcaseSection({
  onGoToPricing,
  cmsContent,
  company,
  onSectionAction,
  onTrackEvent,
}: {
  onGoToPricing: (category: 'meta' | 'google') => void;
  cmsContent?: SiteSectionContent;
  company?: CompanySettings;
  onSectionAction?: (href: string) => void;
  onTrackEvent?: (eventType: PublicEventType, opts?: { eventLabel?: string; targetHref?: string }) => void;
}) {
  const [selectedObjective, setSelectedObjective] = useState(0);
  const [selectedQuery, setSelectedQuery] = useState(0);
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'Two Platforms. Total Focus. Zero Distractions.'
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    'We specialize exclusively in Meta Ads Management and Google Ads Management so every campaign receives dedicated strategic attention.'
  );
  const metaStudioSrc =
    isSafeMediaHref(cmsContent?.imageUrl) &&
    cmsContent?.imageUrl?.trim() !== '/src/assets/images/meta_ads_creative_studio_1796457260566.jpg'
      ? cmsContent!.imageUrl
      : siteConfig.images.metaStudio;
  const sectionRef = useRef<HTMLElement>(null);
  const metaImgRef = useRef<HTMLDivElement>(null);
  const googleImgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      [metaImgRef.current, googleImgRef.current].forEach((el) => {
        if (!el) return;
        gsap.fromTo(
          el,
          { clipPath: 'inset(10% 0% 10% 0% round 16px)', opacity: 0.7 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 80%',
              once: true,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const currentObjective = META_OBJECTIVES[selectedObjective];
  const currentQuery = GOOGLE_SEARCH_EXAMPLES[selectedQuery];

  return (
    <section id="services" ref={sectionRef} className="bg-[#15171A] text-[#F3EFE7]">
      {/* SERVICE 01 — META ADS MANAGEMENT */}
      <div className="border-t border-[#26292E] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#26292E] pb-6">
            <span className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C8F35B]">
              SERVICE 01 · META ADS MANAGEMENT
            </span>
            <span className="text-xs font-medium text-[#C9B99B]">
              Facebook &amp; Instagram Advertising · Pakistan
            </span>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            {/* Editorial Copy & Capabilities */}
            <div className="lg:col-span-6">
              <h2
                className="headline-balance font-display font-bold leading-[1.02] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.85rem)' }}
              >
                {headingOverride || 'Be Where Your Customers Are.'}
              </h2>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#CFCAC0]">
                {descOverride ||
                  'Reach relevant Pakistani customers across Facebook and Instagram with structured campaigns built around real inquiries—not guesswork boosts.'}
              </p>

              {/* Interactive Meta Objectives Selector */}
              <div className="mt-8">
                <p className="text-xs font-semibold tracking-wider text-[#C9B99B]">
                  EXPLORE CAMPAIGN OBJECTIVES (CLICK TO SEE HOW IT WORKS)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {META_OBJECTIVES.map((obj, idx) => {
                    const active = idx === selectedObjective;
                    return (
                      <button
                        key={obj.id}
                        type="button"
                        onClick={() => setSelectedObjective(idx)}
                        className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[#C8F35B] bg-[#C8F35B] text-[#0D0E10]'
                            : 'border-[#2E3238] bg-[#0D0E10] text-[#CFCAC0] hover:border-[#C9B99B]'
                        }`}
                      >
                        {obj.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Service Scope List */}
              <div className="mt-8 border-t border-[#26292E] pt-6">
                <p className="text-xs font-semibold tracking-wider text-[#C9B99B]">
                  WHAT THIS SERVICE INVOLVES
                </p>
                <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {META_CAPABILITIES.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-[#CFCAC0]"
                    >
                      <Check className="h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#26292E] bg-[#0D0E10] p-4 text-xs leading-relaxed text-[#CFCAC0]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                <span>
                  <strong className="text-[#F3EFE7]">
                    Management fee and advertising budget are separate.
                  </strong>{' '}
                  You pay your ad spend directly to Meta while we manage strategy, setup, and optimization.
                </span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <MagneticButton
                  onClick={() => onGoToPricing('meta')}
                  className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-[#C8F35B] px-6 py-3 text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
                >
                  <span>Explore Meta Ads Pricing</span>
                  <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </MagneticButton>

                <a
                  href={getWhatsAppHref(
                    `Hi Telca Marketing! I'd like to explore Meta Ads Management for my business (Objective: ${currentObjective.label}).`,
                    company?.whatsappNumber
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', { eventLabel: 'Services Meta WhatsApp' })
                  }
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#0D0E10] px-5 py-3 text-xs sm:text-sm font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                >
                  <SocialChannelIcon platform="whatsapp" size="md" />
                  <span>Chat on WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Right Visual Composition: Marketing Studio Image + Social Campaign Framing */}
            <div className="lg:col-span-6 space-y-6">
              <div
                ref={metaImgRef}
                className="relative overflow-hidden rounded-2xl border border-[#2A2D32] bg-[#0D0E10] aspect-[4/3]"
              >
                <img
                  src={metaStudioSrc}
                  alt="Meta Ads campaign creative production and social media advertising studio"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-80"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0D0E10] via-[#0D0E10]/30 to-[#0D0E10]/20"
                />
                {/* Marketing Context Overlay */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <div className="rounded-lg border border-[#2A2D32] bg-[#0D0E10]/90 px-3 py-1.5 backdrop-blur-sm">
                    <p className="font-mono-num text-[10px] font-semibold text-[#C8F35B]">
                      META ADS MANAGER WORKFLOW
                    </p>
                    <p className="text-[11px] text-[#F3EFE7]">
                      Feeds · Reels · Stories · WhatsApp Clicks
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#C8F35B]/40 bg-[#0D0E10]/90 px-2.5 py-1.5 text-right backdrop-blur-sm">
                    <p className="font-mono-num text-[10px] text-[#C9B99B]">STARTING FEE</p>
                    <p className="font-mono-num text-xs font-bold text-[#C8F35B]">PKR 25,000/mo</p>
                  </div>
                </div>

                <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-xs font-medium text-[#F3EFE7]">
                    <Layers className="h-4 w-4 text-[#C8F35B]" aria-hidden="true" />
                    <span>Meta Audience &amp; Creative Architecture</span>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#C9B99B]">FB · IG · WA</span>
                </div>
              </div>

              {/* Dynamic Objective Signal Card */}
              <div className="rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-6">
                <div className="flex items-center justify-between gap-2 border-b border-[#22252A] pb-3">
                  <span className="font-mono-num text-xs font-semibold text-[#C8F35B]">
                    ACTIVE OBJECTIVE · {currentObjective.label.toUpperCase()}
                  </span>
                  <span className="text-[11px] text-[#9C978E]">Easy-to-follow flow</span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-medium text-[#9C978E]">01. Audience Layer</p>
                    <p className="mt-1 text-xs font-semibold text-[#F3EFE7]">
                      {currentObjective.audience}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#9C978E]">02. Creative Message</p>
                    <p className="mt-1 text-xs font-semibold text-[#F3EFE7]">
                      {currentObjective.hook}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#9C978E]">03. Conversion Path</p>
                    <p className="mt-1 text-xs font-semibold text-[#C8F35B]">
                      {currentObjective.action}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SERVICE 02 — GOOGLE ADS MANAGEMENT */}
      <div className="border-t border-[#26292E] bg-[#0D0E10] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#26292E] pb-6">
            <span className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C8F35B]">
              SERVICE 02 · GOOGLE ADS MANAGEMENT
            </span>
            <span className="text-xs font-medium text-[#C9B99B]">
              Search Intent &amp; Conversion Tracking · Pakistan
            </span>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            {/* Left Visual Composition: Live Search Intent Simulator + Marketing Analytics Image */}
            <div className="order-2 lg:order-1 lg:col-span-6 space-y-6">
              {/* Interactive Search Intent Simulator */}
              <div className="rounded-2xl border border-[#2A2D32] bg-[#15171A] p-6">
                <p className="text-xs font-semibold tracking-wider text-[#C9B99B]">
                  SELECT A SAMPLE PAKISTAN SEARCH QUERY
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {GOOGLE_SEARCH_EXAMPLES.map((item, idx) => {
                    const active = idx === selectedQuery;
                    return (
                      <button
                        key={item.query}
                        type="button"
                        onClick={() => setSelectedQuery(idx)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors text-left ${
                          active
                            ? 'border-[#C8F35B] bg-[#C8F35B] text-[#0D0E10] font-semibold'
                            : 'border-[#2E3238] bg-[#0D0E10] text-[#CFCAC0] hover:border-[#C9B99B]'
                        }`}
                      >
                        &ldquo;{item.query}&rdquo;
                      </button>
                    );
                  })}
                </div>

                {/* Simulated Search Bar -> Ad Discovery */}
                <div className="mt-5 rounded-xl border border-[#2A2D32] bg-[#0D0E10] p-5">
                  <div className="flex items-center gap-2.5 rounded-lg border border-[#26292E] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7]">
                    <Search className="h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                    <span className="truncate">{currentQuery.query}</span>
                  </div>

                  <div className="mt-4 border-t border-[#22252A] pt-4">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono-num font-semibold text-[#C8F35B]">
                        {currentQuery.intent}
                      </span>
                      <span className="text-[#9C978E]">Conceptual Search Placement</span>
                    </div>
                    <p className="mt-2 font-display text-lg font-bold text-[#F3EFE7]">
                      {currentQuery.adTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#CFCAC0]">
                      {currentQuery.adDetail}
                    </p>
                    <p className="mt-3 font-mono-num text-[11px] text-[#C9B99B]">
                      {currentQuery.signal}
                    </p>
                  </div>
                </div>
              </div>

              <div
                ref={googleImgRef}
                className="relative overflow-hidden rounded-2xl border border-[#2A2D32] bg-[#15171A] aspect-[4/3]"
              >
                <img
                  src={siteConfig.images.googleStrategy}
                  alt="Google Ads search keyword strategy and conversion analytics preparation"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-80"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0D0E10] via-[#0D0E10]/30 to-[#0D0E10]/20"
                />
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <div className="rounded-lg border border-[#2A2D32] bg-[#0D0E10]/90 px-3 py-1.5 backdrop-blur-sm">
                    <p className="font-mono-num text-[10px] font-semibold text-[#C8F35B]">
                      GOOGLE SEARCH CAMPAIGN SETUP
                    </p>
                    <p className="text-[11px] text-[#F3EFE7]">
                      Keyword Filtering · Negative Lists · Call/Form Tracking
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#C8F35B]/40 bg-[#0D0E10]/90 px-2.5 py-1.5 text-right backdrop-blur-sm">
                    <p className="font-mono-num text-[10px] text-[#C9B99B]">STARTING FEE</p>
                    <p className="font-mono-num text-xs font-bold text-[#C8F35B]">PKR 30,000/mo</p>
                  </div>
                </div>

                <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#F3EFE7]">
                    <TrendingUp className="h-4 w-4 text-[#C8F35B]" aria-hidden="true" />
                    <span>High-Intent Search &amp; Conversion Planning</span>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#C9B99B]">SEARCH INTENT</span>
                </div>
              </div>
            </div>

            {/* Right Editorial Copy & Capabilities */}
            <div className="order-1 lg:order-2 lg:col-span-6">
              <h2
                className="headline-balance font-display font-bold leading-[1.02] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.85rem)' }}
              >
                Show Up When Intent Matters.
              </h2>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#CFCAC0]">
                Connect your business with Pakistani buyers actively searching on Google for the
                exact services or products you provide—with negative keywords blocking wasted clicks.
              </p>

              <div className="mt-8 border-t border-[#26292E] pt-6">
                <p className="text-xs font-semibold tracking-wider text-[#C9B99B]">
                  WHAT THIS SERVICE INVOLVES
                </p>
                <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {GOOGLE_CAPABILITIES.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-[#CFCAC0]"
                    >
                      <Check className="h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#26292E] bg-[#15171A] p-4 text-xs leading-relaxed text-[#CFCAC0]">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                <span>
                  <strong className="text-[#F3EFE7]">
                    Management fee and advertising budget are separate.
                  </strong>{' '}
                  Focused exclusively on Meta Ads and Google Ads—never diluted by unrelated agency services.
                </span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <MagneticButton
                  onClick={() => onGoToPricing('google')}
                  className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-[#C8F35B] px-6 py-3 text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
                >
                  <span>Explore Google Ads Pricing</span>
                  <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </MagneticButton>

                <a
                  href={getWhatsAppHref(
                    "Hi Telca Marketing! I'd like to explore Google Ads Management for my business.",
                    company?.whatsappNumber
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', { eventLabel: 'Services Google WhatsApp' })
                  }
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-5 py-3 text-xs sm:text-sm font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                >
                  <SocialChannelIcon platform="whatsapp" size="md" />
                  <span>Chat on WhatsApp</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
          <SectionCmsExtras
            cmsContent={cmsContent}
            tone="dark"
            skipImageUrls={[
              metaStudioSrc,
              '/src/assets/images/meta_ads_creative_studio_1796457260566.jpg',
            ]}
            onAction={onSectionAction}
          />
        </div>
      </div>
    </section>
  );
}
