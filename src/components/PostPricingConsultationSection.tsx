import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { getWhatsAppHref } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings, SiteSectionContent } from '../shared/cmsTypes';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';
import { MagneticButton } from './MagneticButton';
import { SocialChannelIcon } from './SocialChannelIcon';

gsap.registerPlugin(ScrollTrigger);

const CONSULTATION_WHATSAPP_PREFILL =
  "Hi Telca Marketing! I'd like a free consultation to discuss my business and advertising requirements.";

export function PostPricingConsultationSection({
  onOpenConsultation,
  cmsContent,
  company,
  onSectionAction,
  onTrackEvent,
}: {
  onOpenConsultation: () => void;
  cmsContent?: SiteSectionContent;
  company?: CompanySettings;
  onSectionAction?: (href: string) => void;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const kickerOverride = getCmsTextOverride(cmsContent?.kicker, 'FREE CONSULTATION');
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'Not Sure Which Package Is Right for Your Business?'
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    "Not sure where to start with Meta Ads or Google Ads? Let's understand your business, discuss your goals and explore a suitable advertising approach—without guessing or overcommitting."
  );
  const ctaOverride = getCmsTextOverride(cmsContent?.ctaText, 'Get a Free Consultation');

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const items = section.querySelectorAll('.post-consult-reveal');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }

      const underline = section.querySelector('.consult-accent-line');
      if (underline) {
        gsap.fromTo(
          underline,
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 0.85,
            delay: 0.25,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }

      if (svgRef.current) {
        const flow = svgRef.current.querySelectorAll('.consult-flow');
        if (flow.length > 0) {
          gsap.fromTo(
            flow,
            { strokeDashoffset: 80 },
            { strokeDashoffset: 0, duration: 2.6, repeat: -1, ease: 'none' }
          );
        }
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="consultation-offer"
      ref={sectionRef}
      className="border-t border-[#D8D0C2] bg-[#F3EFE7] pb-20 sm:pb-28 text-[#0D0E10]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12">
        <div className="relative overflow-hidden rounded-3xl border-2 border-[#0D0E10] bg-[#0D0E10] p-7 sm:p-11 text-[#F3EFE7] shadow-[0_28px_72px_rgba(13,14,16,0.2)]">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="post-consult-reveal inline-block">
                <span className="font-mono-num text-xs font-bold tracking-[0.2em] text-[#C8F35B]">
                  {kickerOverride || 'FREE CONSULTATION'}
                </span>
                <span
                  aria-hidden="true"
                  className="consult-accent-line mt-1.5 block h-0.5 w-full bg-[#C8F35B]"
                />
              </div>

              <h2
                className="post-consult-reveal headline-balance mt-4 font-display font-bold leading-[1.03] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(1.95rem, 3.8vw, 3.25rem)' }}
              >
                {headingOverride || 'Not Sure Which Package Is Right for Your Business?'}
              </h2>

              <p className="post-consult-reveal mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
                {descOverride ||
                  "Not sure where to start with Meta Ads or Google Ads? Let's understand your business, discuss your goals and explore a suitable advertising approach—without guessing or overcommitting."}
              </p>

              <div className="post-consult-reveal mt-7 flex flex-wrap items-center gap-3.5">
                <MagneticButton
                  onClick={onOpenConsultation}
                  className="group inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#C8F35B] px-7 py-3.5 text-sm font-bold text-[#0D0E10] transition-all duration-200 hover:bg-[#d8fa7d]"
                >
                  <span>{ctaOverride || 'Get a Free Consultation'}</span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </MagneticButton>

                <a
                  href={getWhatsAppHref(CONSULTATION_WHATSAPP_PREFILL, company?.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', {
                      eventLabel: 'Post-Pricing Consultation WhatsApp',
                    })
                  }
                  className="inline-flex min-h-[52px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-6 py-3.5 text-xs sm:text-sm font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                >
                  <SocialChannelIcon platform="whatsapp" size="md" />
                  <span>Discuss on WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Subtle Conversation & Strategy Connection Visual */}
            <div className="post-consult-reveal lg:col-span-5">
              <div className="rounded-2xl border border-[#26292E] bg-[#15171A] p-5 sm:p-6">
                <svg
                  ref={svgRef}
                  viewBox="0 0 360 155"
                  fill="none"
                  className="w-full h-auto"
                  aria-hidden="true"
                >
                  <rect
                    x="14"
                    y="24"
                    width="120"
                    height="56"
                    rx="12"
                    fill="#0D0E10"
                    stroke="#C9B99B"
                    strokeWidth="1.2"
                  />
                  <text x="74" y="48" textAnchor="middle" fill="#C9B99B" fontSize="8.5" fontFamily="monospace">
                    YOUR BUSINESS
                  </text>
                  <text x="74" y="64" textAnchor="middle" fill="#F3EFE7" fontSize="9">
                    Goals &amp; Budget
                  </text>

                  <path
                    d="M134 52 C 165 52, 195 96, 226 96"
                    stroke="#C8F35B"
                    strokeWidth="1.8"
                    strokeDasharray="6 5"
                    className="consult-flow"
                  />
                  <path
                    d="M134 104 C 170 104, 190 52, 226 52"
                    stroke="#C9B99B"
                    strokeWidth="1.2"
                    strokeDasharray="5 5"
                    className="consult-flow"
                  />

                  <rect
                    x="226"
                    y="72"
                    width="120"
                    height="56"
                    rx="12"
                    fill="#0D0E10"
                    stroke="#C8F35B"
                    strokeWidth="1.5"
                  />
                  <text x="286" y="96" textAnchor="middle" fill="#C8F35B" fontSize="8.5" fontFamily="monospace">
                    CLEAR PLAN
                  </text>
                  <text x="286" y="112" textAnchor="middle" fill="#F3EFE7" fontSize="9">
                    Right Platform Fit
                  </text>

                  <text x="180" y="146" textAnchor="middle" fill="#9C978E" fontSize="8" fontFamily="monospace">
                    CONVERSATION FIRST · NO PRESSURE · PAKISTAN MARKET
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
        <SectionCmsExtras cmsContent={cmsContent} tone="light" onAction={onSectionAction} />
      </div>
    </section>
  );
}
