import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings, SiteSectionContent } from '../shared/cmsTypes';
import { MagneticButton } from './MagneticButton';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    id: 0,
    code: '01',
    label: 'ATTENTION',
    title: 'Raw Market Activity',
    description: 'Broad impressions and scattered digital signals across Pakistan.',
  },
  {
    id: 1,
    code: '02',
    label: 'RELEVANCE',
    title: 'Audience & Intent Filtering',
    description: 'Selecting real buyers by location, behavior, and search intent.',
  },
  {
    id: 2,
    code: '03',
    label: 'INQUIRIES',
    title: 'Qualified Conversations',
    description: 'Guiding prospects directly to WhatsApp, calls, and inquiry forms.',
  },
  {
    id: 3,
    code: '04',
    label: 'OPPORTUNITIES',
    title: 'Meaningful Business Growth',
    description: 'Turning structured ad spend into measurable commercial demand.',
  },
] as const;

export function HeroSection({
  onExploreApproach,
  onOpenConsultation,
  onOpenAudit,
  onSectionAction,
  cmsContent,
  company,
  onTrackEvent,
}: {
  onExploreApproach: () => void;
  onOpenConsultation: () => void;
  onOpenAudit: () => void;
  onSectionAction?: (href: string) => void;
  cmsContent?: SiteSectionContent;
  company?: CompanySettings;
  onTrackEvent?: (eventType: PublicEventType, opts?: { eventLabel?: string }) => void;
}) {
  const defaultHeading = 'Your Business Deserves More Than Just Clicks.';
  const headingOverride = getCmsTextOverride(cmsContent?.heading, defaultHeading);
  const kickerOverride = getCmsTextOverride(
    cmsContent?.kicker,
    "TELCA MARKETING / PAKISTAN / PERFORMANCE THAT PAY'S"
  );
  const subheadingOverride = getCmsTextOverride(cmsContent?.subheading, "Performance that Pay's");
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    'Turn smarter advertising into meaningful business opportunities. We help Pakistani businesses reach the right audience through strategic Meta and Google Ads.'
  );
  const [activeStage, setActiveStage] = useState<number>(3);
  const sectionRef = useRef<HTMLElement>(null);
  const parallaxLayerRef = useRef<HTMLDivElement>(null);
  const svgCanvasRef = useRef<SVGSVGElement>(null);
  const headlineWordsRef = useRef<HTMLDivElement>(null);
  const subCopyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const lines = headlineWordsRef.current?.querySelectorAll('.hero-line');
      if (lines && lines.length > 0) {
        gsap.fromTo(
          lines,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.09,
            delay: 0.35,
            ease: 'power4.out',
          }
        );
      }

      gsap.fromTo(
        subCopyRef.current,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, delay: 0.7, ease: 'power3.out' }
      );

      const signalPaths = svgCanvasRef.current?.querySelectorAll('.signal-flow');
      if (signalPaths && signalPaths.length > 0) {
        gsap.to(signalPaths, {
          strokeDashoffset: -180,
          duration: 6,
          repeat: -1,
          ease: 'none',
        });
      }

      if (parallaxLayerRef.current) {
        gsap.to(parallaxLayerRef.current, {
          yPercent: 14,
          opacity: 0.35,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, sectionRef);

    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let cleanupMouse: (() => void) | undefined;
    if (!coarse && parallaxLayerRef.current) {
      const xTo = gsap.quickTo(parallaxLayerRef.current, 'x', {
        duration: 0.7,
        ease: 'power3.out',
      });
      const yTo = gsap.quickTo(parallaxLayerRef.current, 'y', {
        duration: 0.7,
        ease: 'power3.out',
      });

      const onMove = (e: MouseEvent) => {
        const nx = (e.clientX / window.innerWidth - 0.5) * -18;
        const ny = (e.clientY / window.innerHeight - 0.5) * -12;
        xTo(nx);
        yTo(ny);
      };

      section.addEventListener('mousemove', onMove);
      cleanupMouse = () => section.removeEventListener('mousemove', onMove);
    }

    return () => {
      ctx.revert();
      cleanupMouse?.();
    };
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0D0E10] pt-24 pb-10 sm:pt-28 sm:pb-12 text-[#F3EFE7]"
    >
      {/* Layered Architectural Backdrop + Animated Signal Transformation Composition */}
      <div
        ref={parallaxLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #C9B99B 1px, transparent 1px), linear-gradient(to bottom, #C9B99B 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }}
        />

        <div
          className="absolute -right-28 top-12 h-[540px] w-[540px] rounded-full opacity-20 blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(200,243,91,0.35) 0%, rgba(201,185,155,0.12) 45%, transparent 72%)',
          }}
        />

        <svg
          ref={svgCanvasRef}
          viewBox="0 0 1440 760"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full opacity-75"
        >
          <path
            d="M-40 160 C 260 150, 460 280, 740 365 C 990 440, 1180 390, 1480 280"
            stroke="rgba(201,185,155,0.22)"
            strokeWidth="1.2"
          />
          <path
            d="M-40 320 C 280 340, 490 360, 740 365 C 980 370, 1200 320, 1480 280"
            stroke="rgba(200,243,91,0.35)"
            strokeWidth="1.4"
            strokeDasharray="10 14"
            className="signal-flow"
          />
          <path
            d="M-40 540 C 270 500, 480 430, 740 365 C 1010 300, 1210 290, 1480 280"
            stroke="rgba(201,185,155,0.18)"
            strokeWidth="1.2"
          />
          <path
            d="M120 690 C 380 560, 560 440, 740 365 C 960 275, 1180 240, 1460 210"
            stroke="rgba(200,243,91,0.22)"
            strokeWidth="1"
            strokeDasharray="6 12"
            className="signal-flow"
          />

          <circle
            cx="740"
            cy="365"
            r={activeStage === 1 ? 128 : 112}
            stroke="rgba(201,185,155,0.2)"
            strokeWidth="1"
          />
          <circle
            cx="740"
            cy="365"
            r="64"
            stroke={activeStage >= 2 ? 'rgba(200,243,91,0.45)' : 'rgba(201,185,155,0.25)'}
            strokeWidth="1.2"
          />
          <circle cx="1165" cy="316" r="6" fill="#C8F35B" opacity="0.9" />
          <circle cx="1165" cy="316" r="22" stroke="rgba(200,243,91,0.35)" strokeWidth="1" />
        </svg>
      </div>

      {/* Main Editorial Hero Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 my-auto py-8 sm:py-12">
        <div className="max-w-5xl">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium tracking-[0.16em] text-[#C9B99B]">
            {kickerOverride ? (
              <span>{kickerOverride}</span>
            ) : (
              <>
                <span>{(company?.companyName || 'TELCA MARKETING').toUpperCase()}</span>
                <span aria-hidden="true">/</span>
                <span>{(company?.location || 'PAKISTAN').toUpperCase()}</span>
                <span aria-hidden="true">/</span>
                <span className="text-[#C8F35B]">{company?.slogan || siteConfig.slogan}</span>
              </>
            )}
          </div>

          <h1
            ref={headlineWordsRef}
            className="headline-balance mt-6 font-display font-bold tracking-tight text-[#F3EFE7] leading-[0.98]"
            style={{ fontSize: 'clamp(2.5rem, 6vw, 5.25rem)' }}
          >
            {headingOverride ? (
              <span className="block overflow-hidden pb-2">
                <span className="hero-line block">{headingOverride}</span>
              </span>
            ) : (
              <>
                <span className="block overflow-hidden pb-1">
                  <span className="hero-line block">Your Business Deserves</span>
                </span>
                <span className="block overflow-hidden pb-2">
                  <span className="hero-line block text-[#C9B99B]">
                    More Than Just <span className="text-[#C8F35B]">Clicks.</span>
                  </span>
                </span>
              </>
            )}
          </h1>

          <div ref={subCopyRef} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6 space-y-3">
              <p className="text-base sm:text-lg leading-relaxed text-[#CFCAC0] max-w-xl">
                {descOverride ||
                  'Turn smarter advertising into meaningful business opportunities. We help Pakistani businesses reach the right audience through strategic Meta and Google Ads.'}
              </p>
              <p className="text-xs font-medium text-[#C9B99B]">
                {subheadingOverride ||
                  'Management fee and advertising budget are separate · Paid directly to Meta or Google.'}
              </p>
            </div>

            <div className="lg:col-span-6 flex flex-wrap items-center gap-3.5 lg:justify-end">
              <MagneticButton
                onClick={() => {
                  onTrackEvent?.('consultation_cta_click', { eventLabel: 'Hero Free Consultation' });
                  if (cmsContent?.ctaHref && cmsContent.ctaHref !== '#consultation' && onSectionAction) {
                    onSectionAction(cmsContent.ctaHref);
                  } else {
                    onOpenConsultation();
                  }
                }}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#C8F35B] px-6 py-3.5 text-sm font-bold text-[#0D0E10] whitespace-nowrap shadow-[0_12px_32px_rgba(200,243,91,0.2)] transition-colors hover:bg-[#d8fa7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8F35B]"
              >
                <span>{cmsContent?.ctaText || 'Get a Free Consultation'}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </MagneticButton>

              <button
                type="button"
                onClick={() => {
                  onTrackEvent?.('audit_cta_click', { eventLabel: 'Hero Claim Free Audit' });
                  if (
                    cmsContent?.secondaryCtaHref &&
                    cmsContent.secondaryCtaHref !== '#free-audit-modal' &&
                    onSectionAction
                  ) {
                    onSectionAction(cmsContent.secondaryCtaHref);
                  } else {
                    onOpenAudit();
                  }
                }}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#C8F35B]/55 bg-[#15171A] px-5 py-3.5 text-sm font-semibold text-[#C8F35B] whitespace-nowrap transition-colors hover:border-[#C8F35B] hover:bg-[#1C1F24]"
              >
                <span>{cmsContent?.secondaryCtaText || 'Claim Free Audit'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onTrackEvent?.('cta_click', { eventLabel: 'Hero Explore Approach' });
                  onExploreApproach();
                }}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A]/90 px-5 py-3.5 text-sm font-semibold text-[#F3EFE7] whitespace-nowrap transition-colors hover:border-[#C9B99B]"
              >
                <span>Explore Approach</span>
              </button>
            </div>
          </div>

          <SectionCmsExtras cmsContent={cmsContent} tone="dark" onAction={onSectionAction} />
        </div>
      </div>

      {/* Phase 3 Interactive Journey Bar */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-t border-[#26292E] pt-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((stage) => {
              const isSelected = activeStage === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onMouseEnter={() => setActiveStage(stage.id)}
                  onFocus={() => setActiveStage(stage.id)}
                  onClick={() => setActiveStage(stage.id)}
                  className={`group text-left rounded-xl border p-4 transition-all duration-200 ${
                    isSelected
                      ? 'border-[#C8F35B]/60 bg-[#15171A]'
                      : 'border-[#22252A] bg-[#0D0E10]/70 hover:border-[#3A3E46]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-num text-[11px] font-semibold tracking-widest ${
                        isSelected ? 'text-[#C8F35B]' : 'text-[#C9B99B]'
                      }`}
                    >
                      {stage.code} · {stage.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#F3EFE7]">{stage.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#9C978E]">
                    {stage.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
