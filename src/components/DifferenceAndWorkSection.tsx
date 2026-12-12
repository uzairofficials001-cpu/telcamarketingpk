import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDownRight,
  ArrowUpRight,
  Compass,
  Sparkles,
} from 'lucide-react';
import { getWhatsAppHref } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings, SiteSectionContent } from '../shared/cmsTypes';
import type { ContactPrefill } from './ConversionContactSection';
import { MagneticButton } from './MagneticButton';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';
import { SocialChannelIcon } from './SocialChannelIcon';

gsap.registerPlugin(ScrollTrigger);

const PRINCIPLES = [
  {
    num: '01',
    title: 'Business-first thinking',
    detail: 'Campaign structure follows your actual margins, products, and daily sales workflow.',
  },
  {
    num: '02',
    title: 'Audience relevance',
    detail: 'Targeting is calibrated around people in Pakistan likely to buy your service.',
  },
  {
    num: '03',
    title: 'Strategic campaign planning',
    detail: 'Objectives, placements, and ad sets are mapped clearly before a single rupee is spent.',
  },
  {
    num: '04',
    title: 'Clear advertising objectives',
    detail: 'Every campaign serves a defined goal—awareness, active search capture, or inquiries.',
  },
  {
    num: '05',
    title: 'Continuous performance monitoring',
    detail: 'Consistent tracking checks keep your separate ad budget aligned with active signals.',
  },
  {
    num: '06',
    title: 'Practical optimization',
    detail: 'Adjustments are guided by real search terms, creative response, and inquiry quality.',
  },
  {
    num: '07',
    title: 'Transparent communication',
    detail: 'Plain-English reporting on what is working, what we are testing, and why.',
  },
  {
    num: '08',
    title: 'Meaningful business opportunities',
    detail: 'Prioritizing real WhatsApp conversations and inquiries over empty vanity likes.',
  },
];

interface ConceptualBlueprint {
  id: string;
  title: string;
  sector: string;
  industryName: string;
  serviceHint: 'Meta Ads' | 'Google Ads' | 'Both';
  platform: string;
  objective: string;
  audienceUnderstanding: string;
  campaignDirection: string;
  creativeApproach: string;
  optimizationConsiderations: string;
  simpleSummary: string;
}

const CONCEPTUAL_BLUEPRINTS: ConceptualBlueprint[] = [
  {
    id: 'clinic-blueprint',
    title: 'Local Dental Clinic Inquiry Architecture',
    sector: 'Healthcare · Conceptual Model',
    industryName: 'Dental & Healthcare Clinics',
    serviceHint: 'Both',
    platform: 'Meta Ads + Google Search',
    objective:
      'Generate qualified local consultation inquiries for dental procedures within a defined city radius.',
    audienceUnderstanding:
      'Patients typically compare proximity, clinic credibility, and consultation clarity before messaging.',
    campaignDirection:
      'Pair local Google Search ads for active treatment searches with Meta WhatsApp inquiry campaigns targeted by city radius.',
    creativeApproach:
      'Clear service explanation, clean clinic positioning, and straightforward WhatsApp appointment booking prompts.',
    optimizationConsiderations:
      'Monitor inquiry quality by service type, refine negative search keywords, and test creative messaging clarity.',
    simpleSummary:
      'Ideal when a clinic wants both urgent Google searchers and local Facebook/Instagram neighborhood awareness.',
  },
  {
    id: 'solar-blueprint',
    title: 'Residential & Commercial Solar Lead Structure',
    sector: 'Solar Energy · Conceptual Model',
    industryName: 'Solar Companies',
    serviceHint: 'Both',
    platform: 'Google Search + Meta Retargeting',
    objective:
      'Connect property owners researching solar installations with an accurate quotation process.',
    audienceUnderstanding:
      'Buyers evaluate system sizing, component trust, and realistic installation timelines before requesting a survey.',
    campaignDirection:
      'Capture high-intent search queries on Google while using Meta retargeting to answer common technical questions.',
    creativeApproach:
      'Educational breakdowns highlighting system capacity planning and transparent quotation steps.',
    optimizationConsiderations:
      'Filter out unrelated informational queries, track form vs. WhatsApp completion rates, and monitor regional lead cost.',
    simpleSummary:
      'Helps filter out price-only shoppers and attract property owners ready for a realistic kW quotation.',
  },
  {
    id: 'visa-blueprint',
    title: 'Destination-Filtered Visa Consultation Funnel',
    sector: 'Visa & Immigration · Conceptual Model',
    industryName: 'Visa & Immigration Consultants',
    serviceHint: 'Both',
    platform: 'Meta Lead Generation + Google Search',
    objective:
      'Reduce unrelated inquiries and connect consultants with applicants interested in specific supported destinations.',
    audienceUnderstanding:
      'Broad ads often attract unqualified messages; asking qualifying questions upfront improves sales follow-up.',
    campaignDirection:
      'Separate ad groups and messaging by destination country and visa category rather than running generic broad offers.',
    creativeApproach:
      'Requirement-focused messaging stating eligibility criteria clearly before inviting WhatsApp or form submission.',
    optimizationConsiderations:
      'Review consultant feedback on lead eligibility and tighten audience and copy filters continuously.',
    simpleSummary:
      'Saves your counselors hours by filtering destination and eligibility before the prospect messages you.',
  },
];

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  el.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function DifferenceAndWorkSection({
  onGoToContact,
  cmsContent,
  company,
  onSectionAction,
  onTrackEvent,
}: {
  onGoToContact: (prefill: ContactPrefill) => void;
  cmsContent?: SiteSectionContent;
  company?: CompanySettings;
  onSectionAction?: (href: string) => void;
  onTrackEvent?: (eventType: PublicEventType, opts?: { eventLabel?: string }) => void;
}) {
  const [activeBlueprint, setActiveBlueprint] = useState(0);
  const kickerOverride = getCmsTextOverride(
    cmsContent?.kicker,
    '06 · WHY TELCA & CONCEPTUAL BLUEPRINTS'
  );
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'Eight Principles. Clear Strategy Models.'
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    'We never inflate results with fake vanity metrics. Inspect how we structure real Meta and Google Ads pathways across core Pakistani sectors.'
  );
  const diffSectionRef = useRef<HTMLElement>(null);
  const diffGridRef = useRef<HTMLDivElement>(null);
  const workSectionRef = useRef<HTMLElement>(null);
  const blueprintPanelRef = useRef<HTMLDivElement>(null);

  const current = CONCEPTUAL_BLUEPRINTS[activeBlueprint];

  // Scroll-triggered animations for both Difference & Work sections
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const diffCards = diffGridRef.current?.querySelectorAll('.diff-card');
      if (diffCards && diffCards.length > 0) {
        gsap.fromTo(
          diffCards,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.07,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: diffGridRef.current,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }

      if (workSectionRef.current) {
        gsap.fromTo(
          workSectionRef.current.querySelector('.work-header-animate'),
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: workSectionRef.current,
              start: 'top 82%',
              once: true,
            },
          }
        );
      }
    });

    return () => ctx.revert();
  }, []);

  // Animate 3-column blueprint cards whenever user switches conceptual preview
  useEffect(() => {
    const panel = blueprintPanelRef.current;
    if (!panel) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const cards = panel.querySelectorAll('.bp-card');
    if (cards.length > 0) {
      gsap.fromTo(
        cards,
        { y: 14, opacity: 0.25 },
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.06,
          ease: 'power2.out',
        }
      );
    }
  }, [activeBlueprint]);

  return (
    <>
      {/* SECTION 05 — WHAT MAKES OUR APPROACH DIFFERENT (BALANCED 3-COLUMN GRID WITH CURSOR + BUTTON MOTION) */}
      <section
        id="difference"
        ref={diffSectionRef}
        className="border-t border-[#26292E] bg-[#0D0E10] py-20 sm:py-28 text-[#F3EFE7]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-[#26292E] pb-10 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C9B99B]">
                05 · WHAT MAKES OUR APPROACH DIFFERENT
              </p>
              <h2
                className="headline-balance mt-4 font-display font-bold leading-[1.02] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(2.2rem, 4.6vw, 3.85rem)' }}
              >
                Marketing Should Have a Purpose.{' '}
                <span className="text-[#C8F35B]">Not Just a Budget.</span>
              </h2>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-[#9C978E]">
              Every pillar below works together as one simple system—so beginners and growing
              Pakistani brands always understand why each campaign decision is made.
            </p>
          </div>

          {/* 3-Column Balanced Grid (8 Principles + 1 Interactive Action Tile = 9 balanced cells) */}
          <div
            ref={diffGridRef}
            className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {PRINCIPLES.map((item) => (
              <article
                key={item.num}
                onMouseMove={handleSpotlightMove}
                style={
                  {
                    '--mx': '50%',
                    '--my': '50%',
                  } as React.CSSProperties
                }
                className="diff-card group relative overflow-hidden rounded-2xl border border-[#26292E] bg-[#15171A]/75 p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#C8F35B]/50"
              >
                {/* Cursor-reactive subtle radial highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      'radial-gradient(280px circle at var(--mx) var(--my), rgba(200,243,91,0.12), transparent 65%)',
                  }}
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-bold text-[#C8F35B]">
                    {item.num}
                  </span>
                  <span
                    className="h-px w-8 bg-[#2E3238] transition-all duration-300 group-hover:w-14 group-hover:bg-[#C8F35B]/60"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="relative z-10 mt-5 font-display text-xl font-bold text-[#F3EFE7] transition-colors group-hover:text-[#C8F35B]">
                  {item.title}
                </h3>
                <p className="relative z-10 mt-2.5 text-sm leading-relaxed text-[#CFCAC0]">
                  {item.detail}
                </p>
              </article>
            ))}

            {/* 9th Balanced Cell — Interactive Animated CTA Card */}
            <article
              onMouseMove={handleSpotlightMove}
              style={
                {
                  '--mx': '50%',
                  '--my': '50%',
                } as React.CSSProperties
              }
              className="diff-card group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#C8F35B]/45 bg-gradient-to-br from-[#15171A] via-[#121512] to-[#0D0E10] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#C8F35B]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(320px circle at var(--mx) var(--my), rgba(200,243,91,0.16), transparent 65%)',
                }}
              />

              <div className="relative z-10">
                <div className="flex items-center gap-2 font-mono-num text-xs font-semibold text-[#C8F35B]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>09 · PUT IT IN ACTION</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-[#F3EFE7]">
                  Ready for Purpose-Built Ads?
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#CFCAC0]">
                  Management fee and advertising budget are separate—so you always control your
                  ad spend directly.
                </p>
              </div>

              <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
                <MagneticButton
                  onClick={() =>
                    onGoToContact({
                      service: 'Not Sure',
                      objectiveHint:
                        'Looking for a structured Meta Ads or Google Ads strategy tailored to my business goals.',
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs font-bold text-[#0D0E10] transition-all hover:bg-[#d8fa7d] hover:scale-[1.02]"
                >
                  <span>Start a Conversation</span>
                  <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </MagneticButton>

                <a
                  href={getWhatsAppHref(
                    "Hi Telca Marketing! I like your structured approach and want to discuss ads for my business.",
                    company?.whatsappNumber
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', { eventLabel: 'Difference Section WhatsApp' })
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#2E3238] bg-[#0D0E10] px-4 py-2.5 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                >
                  <SocialChannelIcon platform="whatsapp" size="md" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION 06 — OUR WORK / STRATEGY PREVIEW (ANIMATED 3-COLUMN STRATEGY ARCHITECTURE) */}
      <section
        id="work"
        ref={workSectionRef}
        className="border-t border-[#26292E] bg-[#15171A] py-20 sm:py-28 text-[#F3EFE7]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="work-header-animate flex flex-col justify-between gap-6 border-b border-[#26292E] pb-10 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C8F35B]">
                {kickerOverride || '06 · STRATEGY PREVIEW / CONCEPTUAL WORK'}
              </p>
              <h2
                className="headline-balance mt-4 font-display font-bold leading-[1.02] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.6rem)' }}
              >
                {headingOverride || 'Good Marketing Starts With a Clear Strategy.'}
              </h2>
            </div>

            <p className="max-w-md text-xs leading-relaxed text-[#9C978E]">
              {descOverride ||
                'Explore these illustrative 3-column blueprints showing how Telca Marketing connects your audience, ad message, and conversion path—without fabricated performance claims.'}
            </p>
          </div>

          {/* Blueprint Switcher */}
          <div className="mt-10 flex flex-wrap gap-3">
            {CONCEPTUAL_BLUEPRINTS.map((bp, idx) => {
              const active = idx === activeBlueprint;
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => setActiveBlueprint(idx)}
                  className={`rounded-full border px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'border-[#C8F35B] bg-[#C8F35B] text-[#0D0E10] shadow-[0_8px_24px_rgba(200,243,91,0.22)]'
                      : 'border-[#2E3238] bg-[#0D0E10] text-[#CFCAC0] hover:border-[#C9B99B] hover:-translate-y-0.5'
                  }`}
                >
                  {bp.title}
                </button>
              );
            })}
          </div>

          {/* Selected Conceptual Blueprint — Balanced 3-Column Grid (6 Cards) */}
          <div
            ref={blueprintPanelRef}
            className="mt-8 rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-7 sm:p-10"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#26292E] pb-6">
              <div>
                <p className="font-mono-num text-xs font-semibold text-[#C9B99B]">
                  {current.sector.toUpperCase()}
                </p>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F3EFE7]">
                  {current.title}
                </h3>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-[#2A2D32] bg-[#15171A] px-4 py-2 text-xs font-medium text-[#C8F35B]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{current.platform}</span>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[
                { label: '01 · BUSINESS OBJECTIVE', text: current.objective },
                { label: '02 · AUDIENCE UNDERSTANDING', text: current.audienceUnderstanding },
                { label: '03 · CAMPAIGN DIRECTION', text: current.campaignDirection },
                { label: '04 · CREATIVE APPROACH', text: current.creativeApproach },
                { label: '05 · OPTIMIZATION CHECKS', text: current.optimizationConsiderations },
              ].map((cell) => (
                <div
                  key={cell.label}
                  onMouseMove={handleSpotlightMove}
                  style={{ '--mx': '50%', '--my': '50%' } as React.CSSProperties}
                  className="bp-card group relative overflow-hidden rounded-xl border border-[#22252A] bg-[#15171A] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#C9B99B]/50"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        'radial-gradient(240px circle at var(--mx) var(--my), rgba(201,185,155,0.1), transparent 65%)',
                    }}
                  />
                  <p className="relative z-10 font-mono-num text-[11px] font-semibold text-[#C9B99B]">
                    {cell.label}
                  </p>
                  <p className="relative z-10 mt-2.5 text-sm leading-relaxed text-[#CFCAC0]">
                    {cell.text}
                  </p>
                </div>
              ))}

              {/* 6th Balanced Blueprint Cell: Plain-English Takeaway + Contact / WhatsApp CTAs */}
              <div className="bp-card flex flex-col justify-between rounded-xl border border-[#C8F35B]/45 bg-[#15171A] p-5">
                <div>
                  <p className="font-mono-num text-[11px] font-semibold text-[#C8F35B]">
                    06 · WHY THIS WORKS FOR BEGINNERS
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#F3EFE7]">
                    {current.simpleSummary}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#26292E]">
                  <MagneticButton
                    onClick={() =>
                      onGoToContact({
                        industry: current.industryName,
                        service: current.serviceHint,
                        objectiveHint: `Reviewed the "${current.title}" blueprint and want to discuss a similar structure for my business.`,
                      })
                    }
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
                  >
                    <span>Discuss This Structure</span>
                    <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </MagneticButton>

                  <a
                    href={getWhatsAppHref(
                      `Hi Telca Marketing! I reviewed your "${current.title}" strategy preview and want to discuss something similar for my business.`,
                      company?.whatsappNumber
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onTrackEvent?.('whatsapp_click', {
                        eventLabel: `Blueprint WhatsApp: ${current.title}`,
                      })
                    }
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#2E3238] bg-[#0D0E10] px-3.5 py-2 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                  >
                    <SocialChannelIcon platform="whatsapp" size="md" />
                    <span>WhatsApp</span>
                    <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
          <SectionCmsExtras cmsContent={cmsContent} tone="dark" onAction={onSectionAction} />
        </div>
      </section>
    </>
  );
}
