import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDownRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { getWhatsAppHref } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings, SiteSectionContent } from '../shared/cmsTypes';
import type { ContactPrefill } from './ConversionContactSection';
import { MagneticButton } from './MagneticButton';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';
import { SocialChannelIcon } from './SocialChannelIcon';

interface IndustryProfile {
  id: string;
  num: string;
  name: string;
  challenge: string;
  approach: string;
  platforms: string;
  recommendedService: 'Meta Ads' | 'Google Ads' | 'Both' | 'Not Sure';
  audienceFocus: string;
  conversionRoute: string;
}

const INDUSTRIES: IndustryProfile[] = [
  {
    id: 'dental',
    num: '01',
    name: 'Dental & Healthcare Clinics',
    challenge:
      'Reaching people in relevant local areas who may need dental treatments or clinic consultations.',
    approach:
      'Location-relevant Meta campaigns and Google Search campaigns where appropriate.',
    platforms: 'Meta Ads · Google Search',
    recommendedService: 'Both',
    audienceFocus: 'Radius-targeted residents within practical commuting distance of the clinic.',
    conversionRoute: 'Appointment booking inquiries via WhatsApp, inquiry form, or call tracking.',
  },
  {
    id: 'visa',
    num: '02',
    name: 'Visa & Immigration Consultants',
    challenge:
      'Reaching applicants interested in specific destinations and visa services rather than attracting unrelated inquiries.',
    approach:
      'Campaign messaging and audience strategy based on relevant services and applicant intent.',
    platforms: 'Google Search · Meta Lead Filtering',
    recommendedService: 'Both',
    audienceFocus: 'Applicants actively researching study, skilled, or visit pathways.',
    conversionRoute: 'Qualifying inquiry forms & structured WhatsApp consultations.',
  },
  {
    id: 'realestate',
    num: '03',
    name: 'Real Estate Businesses',
    challenge:
      'Reaching genuine property buyers or investors rather than casual social media clicks.',
    approach:
      'Campaign strategy aligned with property type, target location and buyer audience.',
    platforms: 'Meta Ads · Google Search',
    recommendedService: 'Meta Ads',
    audienceFocus: 'City-level buyers, overseas Pakistani investors, and residential plot seekers.',
    conversionRoute: 'Project inquiry leads & direct advisor WhatsApp or form handoff.',
  },
  {
    id: 'solar',
    num: '04',
    name: 'Solar Companies',
    challenge:
      'Reaching homeowners and commercial property owners who are actively comparing solar installations.',
    approach:
      'Relevant audience targeting and high-intent search advertising based on customer queries.',
    platforms: 'Google Search · Meta Discovery',
    recommendedService: 'Google Ads',
    audienceFocus: 'Homeowners, commercial facility managers, and industrial decision-makers.',
    conversionRoute: 'System sizing quote requests & site-survey consultation inquiries.',
  },
  {
    id: 'skin',
    num: '05',
    name: 'Skin & Hair Clinics',
    challenge:
      'Reaching relevant potential customers while communicating aesthetic services responsibly and professionally.',
    approach:
      'Compliant creative positioning, city targeting, and trust-focused inquiry flows.',
    platforms: 'Meta Ads · Google Search',
    recommendedService: 'Meta Ads',
    audienceFocus: 'Urban audiences seeking aesthetic dermatology and clinical consultations.',
    conversionRoute: 'Discreet WhatsApp booking inquiries & clinic consultation forms.',
  },
  {
    id: 'auto',
    num: '06',
    name: 'Car Dealerships',
    challenge:
      'Attracting serious buyers interested in specific vehicle categories and city availability.',
    approach:
      'Relevant vehicle-category creatives, city audience strategy and clear inquiry objectives.',
    platforms: 'Meta Ads · Google Search',
    recommendedService: 'Meta Ads',
    audienceFocus: 'Active vehicle buyers segmented by city, body style, and search intent.',
    conversionRoute: 'Vehicle inspection requests, showroom visits & WhatsApp inquiries.',
  },
  {
    id: 'professional',
    num: '07',
    name: 'Professional Service Businesses',
    challenge:
      'Connecting specialized B2B, legal, accounting, or advisory firms with decision-makers searching for expertise.',
    approach:
      'Search intent capture paired with clear value-focused Meta retargeting where appropriate.',
    platforms: 'Google Search · Meta Retargeting',
    recommendedService: 'Google Ads',
    audienceFocus: 'Business owners and executives searching for reliable professional advice.',
    conversionRoute: 'Discovery consultation requests & direct inquiry forms.',
  },
  {
    id: 'others',
    num: '08',
    name: 'Other Industries & Growing Brands',
    challenge:
      'Running an e-commerce store, educational institute, restaurant, gym, salon, or niche B2B service not listed above.',
    approach:
      'We study your specific offer, margins, and Pakistani customer journey first, then choose Meta Ads, Google Ads, or both.',
    platforms: 'Tailored Meta Ads · Google Ads',
    recommendedService: 'Not Sure',
    audienceFocus: 'Custom-researched buyer segments in your target Pakistani cities or nationwide.',
    conversionRoute: 'Direct consultation form, WhatsApp inquiries, or online store conversions.',
  },
];

export function IndustriesSection({
  onSelectForContact,
  cmsContent,
  company,
  onSectionAction,
  onTrackEvent,
}: {
  onSelectForContact: (prefill: ContactPrefill) => void;
  cmsContent?: SiteSectionContent;
  company?: CompanySettings;
  onSectionAction?: (href: string) => void;
  onTrackEvent?: (eventType: PublicEventType, opts?: { eventLabel?: string }) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(INDUSTRIES[0].id);
  const panelRef = useRef<HTMLDivElement>(null);
  const kickerOverride = getCmsTextOverride(cmsContent?.kicker, '05 · INDUSTRIES WE SERVE');
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'Built Around How Pakistani Buyers Actually Decide.'
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    'Explore how Telca adapts platform selection, messaging, and inquiry routing for different business types in Pakistan.'
  );

  const selected = INDUSTRIES.find((i) => i.id === selectedId) || INDUSTRIES[0];

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    gsap.fromTo(
      panel,
      { opacity: 0.45, y: 10 },
      { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
    );
  }, [selectedId]);

  return (
    <section
      id="industries"
      className="bg-[#F3EFE7] py-20 sm:py-28 text-[#0D0E10]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="grid grid-cols-1 gap-6 border-b border-[#D8D0C2] pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#54504A]">
              {kickerOverride || '04 · INDUSTRIES & BUSINESS APPLICATIONS'}
            </p>
            <h2
              className="headline-balance mt-4 font-display font-bold leading-[1.02] text-[#0D0E10]"
              style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.75rem)' }}
            >
              {headingOverride || 'Different Businesses. Different Growth Challenges.'}
            </h2>
          </div>
          <p className="lg:col-span-5 text-sm sm:text-base leading-relaxed text-[#54504A]">
            {descOverride || (
              <>
                Select your business category—or choose{' '}
                <strong className="text-[#0D0E10]">08 · Other Industries</strong> if your sector is
                different—to see how Meta Ads and Google Ads adapt to your goals.
              </>
            )}
          </p>
        </div>

        {/* Interactive Editorial Industry Selector */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Category Index */}
          <div
            role="tablist"
            aria-label="Pakistani business categories"
            className="lg:col-span-5 divide-y divide-[#D8D0C2] border-y border-[#D8D0C2]"
          >
            {INDUSTRIES.map((industry) => {
              const active = industry.id === selectedId;
              const isOther = industry.id === 'others';
              return (
                <button
                  key={industry.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(industry.id)}
                  className={`flex w-full items-center justify-between gap-4 py-3.5 px-2 text-left transition-all ${
                    active
                      ? 'bg-[#0D0E10] text-[#F3EFE7] px-4 rounded-xl my-1 border-transparent'
                      : 'text-[#0D0E10] hover:pl-3'
                  }`}
                >
                  <div className="flex items-baseline gap-3.5">
                    <span
                      className={`font-mono-num text-xs font-semibold ${
                        active ? 'text-[#C8F35B]' : 'text-[#736D65]'
                      }`}
                    >
                      {industry.num}
                    </span>
                    <span className="font-display text-base sm:text-lg font-bold flex items-center gap-2">
                      <span>{industry.name}</span>
                      {isOther && !active && (
                        <Sparkles className="h-3.5 w-3.5 text-[#54504A]" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  <ArrowUpRight
                    className={`h-4 w-4 shrink-0 transition-transform ${
                      active ? 'text-[#C8F35B]' : 'text-[#736D65]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Right Dynamic Strategy Composition */}
          <div className="lg:col-span-7">
            <div
              ref={panelRef}
              className="flex h-full flex-col justify-between rounded-2xl bg-[#0D0E10] p-7 sm:p-10 text-[#F3EFE7] shadow-[0_24px_60px_rgba(13,14,16,0.16)]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#26292E] pb-5">
                  <span className="font-mono-num text-xs font-semibold text-[#C8F35B]">
                    SECTOR {selected.num} · PAKISTAN APPLICATION
                  </span>
                  <span className="text-xs font-medium text-[#C9B99B]">
                    {selected.platforms}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-3xl sm:text-4xl font-bold text-[#F3EFE7]">
                  {selected.name}
                </h3>

                <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#26292E] bg-[#15171A] p-5">
                    <p className="font-mono-num text-[11px] font-semibold text-[#C9B99B]">
                      TYPICAL CHALLENGE
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#CFCAC0]">
                      {selected.challenge}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#C8F35B]/35 bg-[#15171A] p-5">
                    <p className="font-mono-num text-[11px] font-semibold text-[#C8F35B]">
                      HOW WE HELP
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#F3EFE7]">
                      {selected.approach}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#26292E] pt-6 sm:grid-cols-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#C9B99B]">Audience Signal</p>
                    <p className="mt-1 leading-relaxed text-[#9C978E]">
                      {selected.audienceFocus}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#C9B99B]">Conversion Journey</p>
                    <p className="mt-1 leading-relaxed text-[#9C978E]">
                      {selected.conversionRoute}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 space-y-4 border-t border-[#26292E] pt-6">
                <p className="text-[11px] leading-relaxed text-[#9C978E]">
                  Management fee and advertising budget are separate. No strategy guarantees leads; results depend on offer, competition, and budget.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <MagneticButton
                    onClick={() =>
                      onSelectForContact({
                        industry:
                          selected.id === 'others'
                            ? 'Other / Custom Industry'
                            : selected.name,
                        service: selected.recommendedService,
                        objectiveHint: `Looking to discuss ${selected.platforms} strategy for my ${selected.name.toLowerCase()} business in Pakistan.`,
                      })
                    }
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
                  >
                    <span>
                      {selected.id === 'others'
                        ? 'Discuss Your Business'
                        : `Discuss ${selected.name}`}
                    </span>
                    <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </MagneticButton>

                  <a
                    href={getWhatsAppHref(
                      `Hi Telca Marketing! I run a ${selected.name} business in Pakistan and would like to discuss Meta Ads or Google Ads options.`,
                      company?.whatsappNumber
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onTrackEvent?.('whatsapp_click', { eventLabel: `Industry ${selected.name}` })
                    }
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-5 py-2.5 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                  >
                    <SocialChannelIcon platform="whatsapp" size="md" />
                    <span>Chat on WhatsApp</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
        <SectionCmsExtras cmsContent={cmsContent} tone="light" onAction={onSectionAction} />
      </div>
    </section>
  );
}
