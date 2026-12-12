import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, CheckCircle2, FileSearch } from 'lucide-react';
import type { SiteSectionContent } from '../shared/cmsTypes';
import { MagneticButton } from './MagneticButton';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';

gsap.registerPlugin(ScrollTrigger);

const AUDIT_CHECKLIST_ITEMS = [
  {
    code: '01',
    title: 'Online Presence & Offer Clarity',
    detail: 'How clearly your website or social pages explain what you offer and why it matters.',
  },
  {
    code: '02',
    title: 'Audience & Platform Fit',
    detail: 'Whether Meta Ads, Google Ads, or both match your local buyer intent in Pakistan.',
  },
  {
    code: '03',
    title: 'Messaging & Conversion Friction',
    detail: 'Where prospective customers drop off before calling, messaging on WhatsApp, or inquiring.',
  },
  {
    code: '04',
    title: 'Tracking & Campaign Visibility',
    detail: 'Whether your current setup clearly shows which ads generate real business interest.',
  },
];

export function FreeAuditSection({
  onOpenAudit,
  cmsContent,
  onSectionAction,
}: {
  onOpenAudit: () => void;
  cmsContent?: SiteSectionContent;
  onSectionAction?: (href: string) => void;
}) {
  const kickerOverride = getCmsTextOverride(cmsContent?.kicker, 'FREE BUSINESS AUDIT');
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    "Find Out What's Holding Your Marketing Back."
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    'Already advertising your business? Let us review your online presence and identify potential opportunities to improve your advertising approach.'
  );
  const ctaOverride = getCmsTextOverride(cmsContent?.ctaText, 'Claim Your Free Audit');
  const sectionRef = useRef<HTMLElement>(null);
  const highlightSweepRef = useRef<HTMLSpanElement>(null);
  const underlineRef = useRef<SVGPathElement>(null);
  const dossierRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const headlineLines = section.querySelectorAll('.audit-headline-line');
      if (headlineLines.length > 0) {
        gsap.fromTo(
          headlineLines,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.09,
            ease: 'power4.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      if (highlightSweepRef.current) {
        gsap.fromTo(
          highlightSweepRef.current,
          { xPercent: -115 },
          {
            xPercent: 130,
            duration: 1.35,
            delay: 0.25,
            ease: 'power2.inOut',
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      if (underlineRef.current) {
        gsap.fromTo(
          underlineRef.current,
          { strokeDashoffset: 280 },
          {
            strokeDashoffset: 0,
            duration: 0.95,
            delay: 0.3,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      const subReveal = section.querySelectorAll('.audit-stagger');
      if (subReveal.length > 0) {
        gsap.fromTo(
          subReveal,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.09,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 72%',
              once: true,
            },
          }
        );
      }

      if (dossierRef.current) {
        const docLines = dossierRef.current.querySelectorAll('.audit-doc-line');
        const checkMarks = dossierRef.current.querySelectorAll('.audit-check-draw');
        const rows = dossierRef.current.querySelectorAll('.audit-dossier-row');

        if (docLines.length > 0) {
          gsap.fromTo(
            docLines,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              duration: 0.65,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: dossierRef.current,
                start: 'top 80%',
                once: true,
              },
            }
          );
        }

        if (checkMarks.length > 0) {
          gsap.fromTo(
            checkMarks,
            { strokeDashoffset: 32 },
            {
              strokeDashoffset: 0,
              duration: 0.5,
              stagger: 0.14,
              delay: 0.25,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: dossierRef.current,
                start: 'top 80%',
                once: true,
              },
            }
          );
        }

        if (rows.length > 0) {
          gsap.fromTo(
            rows,
            { x: 16, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.1,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: dossierRef.current,
                start: 'top 80%',
                once: true,
              },
            }
          );
        }
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="free-audit"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-[#26292E] bg-[#0D0E10] py-20 sm:py-28 text-[#F3EFE7]"
    >
      {/* Ambient architectural warm highlight behind offer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[760px] -translate-x-1/2 rounded-full opacity-20 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(200,243,91,0.35) 0%, rgba(201,185,155,0.12) 55%, transparent 75%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          {/* Left: Prominent FREE BUSINESS AUDIT Editorial Offer */}
          <div className="lg:col-span-6">
            {/* Highlighted FREE BUSINESS AUDIT Accent Treatment */}
            <div className="inline-block">
              <div className="relative inline-flex items-center gap-2.5 overflow-hidden rounded-lg border border-[#C8F35B]/55 bg-[#15171A] px-4 py-2">
                <span
                  ref={highlightSweepRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#C8F35B]/30 to-transparent skew-x-[-20deg]"
                />
                <FileSearch className="relative z-10 h-4 w-4 text-[#C8F35B]" aria-hidden="true" />
                <span className="relative z-10 font-mono-num text-xs font-bold tracking-[0.2em] text-[#C8F35B]">
                  {kickerOverride || 'FREE BUSINESS AUDIT'}
                </span>
              </div>
              <svg
                viewBox="0 0 260 8"
                fill="none"
                className="mt-1.5 w-full max-w-[230px]"
                aria-hidden="true"
              >
                <path
                  ref={underlineRef}
                  d="M2 4 Q 130 1, 258 5"
                  stroke="#C8F35B"
                  strokeWidth="2"
                  strokeDasharray="280"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <h2
              className="headline-balance mt-6 font-display font-bold leading-[1.01] text-[#F3EFE7]"
              style={{ fontSize: 'clamp(2.2rem, 4.6vw, 3.85rem)' }}
            >
              {headingOverride ? (
                <span className="block overflow-hidden pb-1">
                  <span className="audit-headline-line block">{headingOverride}</span>
                </span>
              ) : (
                <>
                  <span className="block overflow-hidden pb-1">
                    <span className="audit-headline-line block">Find Out What&apos;s</span>
                  </span>
                  <span className="block overflow-hidden pb-1">
                    <span className="audit-headline-line block text-[#C8F35B]">
                      Holding Your Marketing Back.
                    </span>
                  </span>
                </>
              )}
            </h2>

            <p className="audit-stagger mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-[#CFCAC0]">
              {descOverride ||
                'Already advertising your business? Let us review your online presence and identify potential opportunities to improve your advertising approach.'}
            </p>

            {/* Clear Value Expectation without Pushy Sales Promises */}
            <div className="audit-stagger mt-7 grid grid-cols-1 gap-4 border-y border-[#26292E] py-5 sm:grid-cols-2 text-xs leading-relaxed">
              <div>
                <p className="font-semibold text-[#C9B99B]">Who This Is For</p>
                <p className="mt-1 text-[#9C978E]">
                  Pakistani businesses currently running Meta or Google ads, or preparing to refine
                  an existing online offer.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#C9B99B]">What Happens Next</p>
                <p className="mt-1 text-[#9C978E]">
                  Share your link and main challenge in our 60-second audit form—we review it
                  personally and reply with honest observations.
                </p>
              </div>
            </div>

            <div className="audit-stagger mt-8 flex flex-wrap items-center gap-4">
              <MagneticButton
                onClick={onOpenAudit}
                className="group inline-flex min-h-[54px] items-center justify-center gap-3 rounded-full bg-[#C8F35B] px-7 py-3.5 text-sm font-bold text-[#0D0E10] shadow-[0_14px_34px_rgba(200,243,91,0.22)] transition-all duration-200 hover:bg-[#d8fa7d] hover:shadow-[0_18px_40px_rgba(200,243,91,0.3)]"
              >
                <span>{ctaOverride || 'Claim Your Free Audit'}</span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </MagneticButton>

              <span className="text-xs font-medium text-[#9C978E]">
                Complimentary · Opens dedicated Audit Request Form
              </span>
            </div>
          </div>

          {/* Right: Animated Audit Assessment Document Visual */}
          <div ref={dossierRef} className="lg:col-span-6">
            <div className="rounded-3xl border border-[#2A2D32] bg-[#15171A] p-6 sm:p-8 shadow-[0_28px_75px_rgba(0,0,0,0.45)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26292E] pb-4">
                <div>
                  <p className="font-mono-num text-[11px] font-semibold text-[#C8F35B]">
                    AUDIT REVIEW SCOPE
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#F3EFE7]">
                    4-Point Advertising Assessment
                  </p>
                </div>
                <span className="font-mono-num text-[11px] text-[#C9B99B]">
                  Meta &amp; Google Review
                </span>
              </div>

              {/* Animated SVG Document Lines & Checkmarks */}
              <div className="my-6 py-2">
                <svg
                  viewBox="0 0 420 112"
                  fill="none"
                  className="w-full h-auto"
                  aria-hidden="true"
                >
                  {[
                    { y: 12, labelW: 165, subW: 245, status: 'OFFER & PRESENCE' },
                    { y: 40, labelW: 140, subW: 215, status: 'AUDIENCE FIT' },
                    { y: 68, labelW: 185, subW: 260, status: 'AD MESSAGING' },
                    { y: 96, labelW: 150, subW: 230, status: 'TRACKING CLARITY' },
                  ].map((row) => (
                    <g key={row.status}>
                      <circle cx="14" cy={row.y} r="9" fill="#0D0E10" stroke="#C8F35B" strokeWidth="1.2" />
                      <path
                        d={`M10 ${row.y} L13 ${row.y + 3} L19 ${row.y - 3}`}
                        stroke="#C8F35B"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="32"
                        className="audit-check-draw"
                      />
                      <rect
                        x="34"
                        y={row.y - 5}
                        width={row.labelW}
                        height="4.5"
                        rx="2.2"
                        fill="#F3EFE7"
                        opacity="0.75"
                        className="audit-doc-line"
                      />
                      <rect
                        x="34"
                        y={row.y + 3}
                        width={row.subW}
                        height="3"
                        rx="1.5"
                        fill="#54504A"
                        className="audit-doc-line"
                      />
                      <text
                        x="412"
                        y={row.y + 3}
                        textAnchor="end"
                        fill="#C9B99B"
                        fontSize="7.5"
                        fontFamily="monospace"
                      >
                        {row.status}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Staggered Assessment Points */}
              <div className="divide-y divide-[#26292E] border-t border-[#26292E]">
                {AUDIT_CHECKLIST_ITEMS.map((item) => (
                  <div
                    key={item.code}
                    className="audit-dossier-row flex items-start gap-3.5 py-3.5"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#F3EFE7]">
                        <span className="font-mono-num text-xs text-[#C9B99B] mr-2">
                          {item.code}
                        </span>
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#9C978E]">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <SectionCmsExtras cmsContent={cmsContent} tone="dark" onAction={onSectionAction} />
      </div>
    </section>
  );
}
