import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { SiteSectionContent } from '../shared/cmsTypes';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';

gsap.registerPlugin(ScrollTrigger);

interface BusinessReality {
  num: string;
  heading: string;
  leadLine: string;
  bodyCopy: string;
  contrastTitle: string;
  limitedStateLabel: string;
  limitedStateDetail: string;
  relevantStateLabel: string;
  relevantStateDetail: string;
}

const BUSINESS_REALITIES: BusinessReality[] = [
  {
    num: '01',
    heading: 'Visibility Creates Opportunities',
    leadLine: 'People cannot consider a business they never discover.',
    bodyCopy:
      'Relevant marketing helps businesses get in front of audiences who may be interested in their products or services.',
    contrastTitle: 'Unseen Offer vs. Meaningful Discovery',
    limitedStateLabel: 'Limited Visibility',
    limitedStateDetail:
      'Quality service remains hidden outside immediate word-of-mouth circles while potential buyers look elsewhere.',
    relevantStateLabel: 'Relevant Presence',
    relevantStateDetail:
      'Consistent, thoughtful presence puts your offer in front of people open to discovering what you provide.',
  },
  {
    num: '02',
    heading: 'The Right Audience Matters',
    leadLine: 'Reaching more people is not always the goal.',
    bodyCopy:
      'Reaching people who are relevant to your business, service and location can make advertising more meaningful.',
    contrastTitle: 'Wide Noise vs. Audience Relevance',
    limitedStateLabel: 'Unfiltered Reach',
    limitedStateDetail:
      'Broad exposure spreads attention thin across people who have no practical need or location fit.',
    relevantStateLabel: 'Aligned Audience',
    relevantStateDetail:
      'Location, context, and buyer-need alignment focus communication on people suited to your service.',
  },
  {
    num: '03',
    heading: 'Attention Needs a Clear Message',
    leadLine: "Getting someone's attention is only the beginning.",
    bodyCopy:
      'Your advertising should communicate what you offer, why it matters and what the customer can do next.',
    contrastTitle: 'Fleeting Glance vs. Clear Value',
    limitedStateLabel: 'Unclear Communication',
    limitedStateDetail:
      'Prospects pause briefly but leave uncertain about what is offered or how to take the next step.',
    relevantStateLabel: 'Structured Clarity',
    relevantStateDetail:
      'Clear offer framing explains the value simply and guides interested people toward an easy next step.',
  },
  {
    num: '04',
    heading: 'Marketing Needs Direction',
    leadLine: 'Random advertising activity is not a strategy.',
    bodyCopy:
      'Businesses need clear objectives, suitable platforms, relevant messaging and ongoing performance evaluation.',
    contrastTitle: 'Scattered Effort vs. Guided Direction',
    limitedStateLabel: 'Ad-Hoc Activity',
    limitedStateDetail:
      'Occasional boosts and disconnected posts leave owners unsure what worked or where to adjust.',
    relevantStateLabel: 'Cohesive Direction',
    relevantStateDetail:
      'Clear objectives, appropriate platforms, aligned messaging, and steady evaluation inform better decisions.',
  },
];

export function WhyMarketingMattersSection({
  cmsContent,
  onSectionAction,
}: {
  cmsContent?: SiteSectionContent;
  onSectionAction?: (href: string) => void;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [contrastFocus, setContrastFocus] = useState<'split' | 'limited' | 'relevant'>('split');

  const kickerOverride = getCmsTextOverride(cmsContent?.kicker, '01 · WHY MARKETING MATTERS');
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    "Having a Great Business Is Not Enough If People Can't Find You."
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    "You may have a great service, a valuable product and a team ready to serve customers. But if the right people don't discover your business, understand your value or consider your offer, growth opportunities can be missed."
  );

  const hydratedRealities = BUSINESS_REALITIES.map((item, idx) => {
    const blk = cmsContent?.blocks?.find((b) => b.id === `wmm-${idx + 1}`);
    if (!blk) return item;
    const cleanTitle = blk.title.replace(/^0[1-4]\s*[–-]\s*/, '').trim();
    return {
      ...item,
      heading: cleanTitle || item.heading,
      leadLine: blk.subtitle?.trim() || item.leadLine,
      bodyCopy: blk.description?.trim() || item.bodyCopy,
    };
  });

  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const chapterRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const visualSvgRef = useRef<SVGSVGElement>(null);
  const closingRef = useRef<HTMLDivElement>(null);

  // Scroll-triggered cinematic editorial reveals & chapter tracking
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const headlineLines = headlineRef.current?.querySelectorAll('.wmm-headline-line');
      if (headlineLines && headlineLines.length > 0) {
        gsap.fromTo(
          headlineLines,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: 'power4.out',
            scrollTrigger: {
              trigger: headlineRef.current,
              start: 'top 82%',
              once: true,
            },
          }
        );
      }

      chapterRefs.current.forEach((el, idx) => {
        if (!el) return;

        gsap.fromTo(
          el,
          { y: 24, opacity: 0.35 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              once: true,
            },
          }
        );

        ScrollTrigger.create({
          trigger: el,
          start: 'top 58%',
          end: 'bottom 42%',
          onEnter: () => setActiveIdx(idx),
          onEnterBack: () => setActiveIdx(idx),
        });
      });

      if (closingRef.current) {
        const rule = closingRef.current.querySelector('.wmm-closing-rule');
        const quote = closingRef.current.querySelector('.wmm-closing-quote');
        if (rule) {
          gsap.fromTo(
            rule,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.9,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: closingRef.current,
                start: 'top 85%',
                once: true,
              },
            }
          );
        }
        if (quote) {
          gsap.fromTo(
            quote,
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: closingRef.current,
                start: 'top 85%',
                once: true,
              },
            }
          );
        }
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Subtle ambient motion inside the layered SVG visual composition
  useEffect(() => {
    const svg = visualSvgRef.current;
    if (!svg) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const flowLines = svg.querySelectorAll('.wmm-flow');
      if (flowLines.length > 0) {
        gsap.fromTo(
          flowLines,
          { strokeDashoffset: 96 },
          { strokeDashoffset: 0, duration: 3.2, repeat: -1, ease: 'none' }
        );
      }

      const orbitRing = svg.querySelector('.wmm-orbit');
      if (orbitRing) {
        gsap.to(orbitRing, {
          rotation: 360,
          transformOrigin: 'center center',
          duration: 18,
          repeat: -1,
          ease: 'none',
        });
      }

      const nodes = svg.querySelectorAll('.wmm-node-reveal');
      if (nodes.length > 0) {
        gsap.fromTo(
          nodes,
          { scale: 0.88, opacity: 0.2, transformOrigin: 'center center' },
          {
            scale: 1,
            opacity: 1,
            duration: 0.55,
            stagger: 0.08,
            ease: 'power2.out',
          }
        );
      }
    }, visualSvgRef);

    return () => ctx.revert();
  }, [activeIdx, contrastFocus]);

  const activeReality = hydratedRealities[activeIdx];
  const showLimitedStrong = contrastFocus === 'limited';
  const showRelevantStrong = contrastFocus === 'relevant' || contrastFocus === 'split';

  const renderLayeredContrastDiagram = () => {
    const limitedOpacity = contrastFocus === 'relevant' ? 0.28 : 0.9;
    const relevantOpacity = contrastFocus === 'limited' ? 0.28 : 1;

    return (
      <svg
        ref={visualSvgRef}
        viewBox="0 0 460 250"
        fill="none"
        className="w-full h-auto"
        aria-hidden="true"
      >
        {/* Background Layer Divider */}
        <line x1="215" y1="16" x2="215" y2="234" stroke="#26292E" strokeDasharray="3 5" />

        {/* LEFT HALF: Business With Limited Visibility */}
        <g opacity={limitedOpacity} className="transition-opacity duration-300">
          <text
            x="16"
            y="28"
            fill="#9C978E"
            fontSize="9"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            LIMITED VISIBILITY
          </text>

          {/* Obscured / Isolated Business Core */}
          <rect
            x="38"
            y="92"
            width="92"
            height="64"
            rx="10"
            fill="#15171A"
            stroke="#3A3E46"
            strokeDasharray="4 4"
          />
          <text x="84" y="121" textAnchor="middle" fill="#CFCAC0" fontSize="10" fontWeight="600">
            Great Offer
          </text>
          <text x="84" y="136" textAnchor="middle" fill="#736D65" fontSize="8.5" fontFamily="monospace">
            Unseen Outside Circle
          </text>

          {/* Passing audience signals drifting past without discovering the business */}
          <path
            d="M16 58 Q 95 42, 195 62"
            stroke="#54504A"
            strokeWidth="1.2"
            strokeDasharray="4 6"
            className="wmm-flow"
          />
          <path
            d="M16 190 Q 105 206, 195 184"
            stroke="#54504A"
            strokeWidth="1.2"
            strokeDasharray="4 6"
            className="wmm-flow"
          />
          <circle cx="152" cy="54" r="3.5" fill="#68645D" />
          <circle cx="166" cy="192" r="3.5" fill="#68645D" />
        </g>

        {/* RIGHT HALF: Communicating Value to Relevant Audiences (Adapts per Reality 01-04) */}
        <g opacity={relevantOpacity} className="transition-opacity duration-300">
          <text
            x="236"
            y="28"
            fill="#C8F35B"
            fontSize="9"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            RELEVANT MARKETING
          </text>

          {activeIdx === 0 && (
            <>
              {/* 01: Visibility Creates Opportunities */}
              <circle cx="338" cy="126" r="64" stroke="#26292E" strokeWidth="1" />
              <circle
                cx="338"
                cy="126"
                r="46"
                stroke="#C9B99B"
                strokeOpacity="0.45"
                strokeDasharray="6 5"
                className="wmm-orbit"
              />
              <rect
                x="294"
                y="102"
                width="88"
                height="48"
                rx="10"
                fill="#15171A"
                stroke="#C8F35B"
                strokeWidth="1.5"
                className="wmm-node-reveal"
              />
              <text x="338" y="124" textAnchor="middle" fill="#F3EFE7" fontSize="10" fontWeight="600">
                Your Business
              </text>
              <text x="338" y="138" textAnchor="middle" fill="#C8F35B" fontSize="8" fontFamily="monospace">
                DISCOVERABLE
              </text>
              <path d="M242 78 L 296 106" stroke="#C8F35B" strokeWidth="1.4" strokeDasharray="5 4" className="wmm-flow" />
              <path d="M242 174 L 296 146" stroke="#C9B99B" strokeWidth="1.4" strokeDasharray="5 4" className="wmm-flow" />
              <path d="M434 78 L 380 106" stroke="#C9B99B" strokeWidth="1.4" strokeDasharray="5 4" className="wmm-flow" />
              <path d="M434 174 L 380 146" stroke="#C8F35B" strokeWidth="1.4" strokeDasharray="5 4" className="wmm-flow" />
              <circle cx="242" cy="78" r="4" fill="#C8F35B" />
              <circle cx="242" cy="174" r="4" fill="#C9B99B" />
              <circle cx="434" cy="78" r="4" fill="#C9B99B" />
              <circle cx="434" cy="174" r="4" fill="#C8F35B" />
            </>
          )}

          {activeIdx === 1 && (
            <>
              {/* 02: The Right Audience Matters */}
              <circle cx="338" cy="126" r="68" stroke="#26292E" strokeDasharray="3 4" />
              <circle cx="338" cy="126" r="46" stroke="#C9B99B" strokeOpacity="0.4" />
              <circle cx="338" cy="126" r="24" stroke="#C8F35B" strokeWidth="1.6" className="wmm-node-reveal" />
              <circle cx="338" cy="126" r="6" fill="#C8F35B" />
              {/* Unaligned outer noise */}
              <circle cx="256" cy="68" r="3" fill="#54504A" />
              <circle cx="422" cy="82" r="3" fill="#54504A" />
              <circle cx="262" cy="186" r="3" fill="#54504A" />
              {/* Relevant inner audience */}
              <circle cx="316" cy="112" r="4" fill="#C8F35B" className="wmm-node-reveal" />
              <circle cx="362" cy="118" r="4" fill="#C8F35B" className="wmm-node-reveal" />
              <circle cx="342" cy="150" r="4" fill="#C8F35B" className="wmm-node-reveal" />
              <text x="338" y="212" textAnchor="middle" fill="#C9B99B" fontSize="8.5" fontFamily="monospace">
                SERVICE · LOCATION · BUYER RELEVANCE
              </text>
            </>
          )}

          {activeIdx === 2 && (
            <>
              {/* 03: Attention Needs a Clear Message */}
              {[
                { y: 58, step: '01 · OFFER', title: 'What You Offer', accent: '#C9B99B' },
                { y: 110, step: '02 · VALUE', title: 'Why It Matters', accent: '#F3EFE7' },
                { y: 162, step: '03 · ACTION', title: 'Clear Next Step', accent: '#C8F35B' },
              ].map((block, i) => (
                <g key={block.step} className="wmm-node-reveal">
                  <rect
                    x="248"
                    y={block.y}
                    width="180"
                    height="36"
                    rx="8"
                    fill="#15171A"
                    stroke={i === 2 ? '#C8F35B' : '#2E3238'}
                    strokeWidth={i === 2 ? '1.5' : '1'}
                  />
                  <text x="262" y={block.y + 15} fill="#9C978E" fontSize="7.5" fontFamily="monospace">
                    {block.step}
                  </text>
                  <text x="262" y={block.y + 28} fill={block.accent} fontSize="10" fontWeight="600">
                    {block.title}
                  </text>
                </g>
              ))}
              <path d="M338 94 L338 110" stroke="#C9B99B" strokeWidth="1.5" className="wmm-flow" />
              <path d="M338 146 L338 162" stroke="#C8F35B" strokeWidth="1.5" className="wmm-flow" />
            </>
          )}

          {activeIdx === 3 && (
            <>
              {/* 04: Marketing Needs Direction */}
              <path
                d="M250 175 C 295 170, 325 115, 422 72"
                stroke="#C8F35B"
                strokeWidth="2.2"
                strokeDasharray="7 5"
                className="wmm-flow"
              />
              {[
                { x: 256, y: 172, label: 'OBJECTIVE' },
                { x: 308, y: 146, label: 'PLATFORM' },
                { x: 364, y: 106, label: 'MESSAGE' },
                { x: 416, y: 74, label: 'REVIEW' },
              ].map((pt, i) => (
                <g key={pt.label} className="wmm-node-reveal">
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="11"
                    fill="#0D0E10"
                    stroke={i === 3 ? '#C8F35B' : '#C9B99B'}
                    strokeWidth="1.5"
                  />
                  <circle cx={pt.x} cy={pt.y} r="3.5" fill="#C8F35B" />
                  <text
                    x={pt.x}
                    y={pt.y + 23}
                    textAnchor="middle"
                    fill="#CFCAC0"
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </>
          )}
        </g>
      </svg>
    );
  };

  return (
    <section
      id="why-marketing"
      ref={sectionRef}
      className="relative border-t border-[#26292E] bg-[#15171A] py-24 sm:py-32 text-[#F3EFE7]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Part 1: Oversized Editorial Opening */}
        <div className="border-b border-[#26292E] pb-14">
          <p className="font-mono-num text-xs font-medium tracking-[0.18em] text-[#C9B99B]">
            {kickerOverride || 'Why Marketing Matters · Business Perspective'}
          </p>

          <h2
            ref={headlineRef}
            className="headline-balance mt-6 max-w-5xl font-display font-bold tracking-tight leading-[0.98] text-[#F3EFE7]"
            style={{ fontSize: 'clamp(2.35rem, 5.4vw, 4.75rem)' }}
          >
            {headingOverride ? (
              <span className="block overflow-hidden pb-2">
                <span className="wmm-headline-line block">{headingOverride}</span>
              </span>
            ) : (
              <>
                <span className="block overflow-hidden pb-1">
                  <span className="wmm-headline-line block">
                    Having a Great Business Is Not Enough
                  </span>
                </span>
                <span className="block overflow-hidden pb-2">
                  <span className="wmm-headline-line block text-[#C9B99B]">
                    If People <span className="text-[#C8F35B]">Can&apos;t Find You.</span>
                  </span>
                </span>
              </>
            )}
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="hidden lg:block lg:col-span-5" aria-hidden="true">
              <div className="mt-3 h-px w-28 bg-[#C9B99B]/45" />
            </div>
            <p className="lg:col-span-7 text-base sm:text-xl leading-relaxed text-[#CFCAC0]">
              {descOverride ||
                "You may have a great service, a valuable product and a team ready to serve customers. But if the right people don't discover your business, understand your value or consider your offer, growth opportunities can be missed."}
            </p>
          </div>
        </div>

        {/* Part 2: Immersive Storytelling Split (4 Architectural Realities + Layered Contrast Stage) */}
        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: 4 Editorial Business Realities (Unboxed typographic chapters separated by hairlines) */}
          <div className="lg:col-span-6 divide-y divide-[#26292E] border-b border-[#26292E]">
            {hydratedRealities.map((item, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={item.num}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  className="group block w-full py-8 text-left transition-opacity duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8F35B]"
                >
                  <div className="flex items-start gap-5 sm:gap-7">
                    <span
                      className={`font-display text-3xl sm:text-4xl font-bold tabular-nums-clean leading-none transition-colors duration-300 ${
                        isActive ? 'text-[#C8F35B]' : 'text-[#54504A] group-hover:text-[#C9B99B]'
                      }`}
                    >
                      {item.num}
                    </span>

                    <div className="flex-1 space-y-2.5">
                      <h3
                        className={`font-display text-xl sm:text-2xl font-bold transition-colors duration-300 ${
                          isActive
                            ? 'text-[#F3EFE7]'
                            : 'text-[#CFCAC0] group-hover:text-[#F3EFE7]'
                        }`}
                      >
                        {item.heading}
                      </h3>

                      <p
                        className={`text-base font-medium leading-snug transition-colors duration-300 ${
                          isActive ? 'text-[#C9B99B]' : 'text-[#9C978E]'
                        }`}
                      >
                        {item.leadLine}
                      </p>

                      <p className="text-sm leading-relaxed text-[#9C978E]">
                        {item.bodyCopy}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Sticky Layered Contrast Composition */}
          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-24 overflow-hidden rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#26292E] pb-5">
                <div>
                  <p className="font-mono-num text-xs text-[#C9B99B]">
                    Reality {activeReality.num} / 04
                  </p>
                  <h4 className="mt-1 font-display text-xl font-bold text-[#F3EFE7]">
                    {activeReality.contrastTitle}
                  </h4>
                </div>

                {/* Interactive Perspective Switch */}
                <div
                  role="tablist"
                  aria-label="Compare business visibility states"
                  className="inline-flex rounded-lg border border-[#26292E] bg-[#15171A] p-1"
                >
                  {(
                    [
                      { id: 'split', label: 'Side by Side' },
                      { id: 'limited', label: 'Limited Visibility' },
                      { id: 'relevant', label: 'Clear Marketing' },
                    ] as const
                  ).map((tab) => {
                    const selected = contrastFocus === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setContrastFocus(tab.id)}
                        className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          selected
                            ? 'bg-[#F3EFE7] text-[#0D0E10]'
                            : 'text-[#9C978E] hover:text-[#F3EFE7]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Layered SVG & Typographic Visual Stage */}
              <div className="mt-6 py-4">
                {renderLayeredContrastDiagram()}
              </div>

              {/* Dual Narrative Contrast Columns (Separated by Hairline Divider, Zero Nested Boxes) */}
              <div className="mt-7 grid grid-cols-1 gap-6 border-t border-[#26292E] pt-6 sm:grid-cols-2">
                <div
                  className={`transition-opacity duration-300 ${
                    contrastFocus === 'relevant' ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <p
                    className={`font-mono-num text-xs font-semibold ${
                      showLimitedStrong ? 'text-[#F3EFE7]' : 'text-[#9C978E]'
                    }`}
                  >
                    {activeReality.limitedStateLabel}
                  </p>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#9C978E]">
                    {activeReality.limitedStateDetail}
                  </p>
                </div>

                <div
                  className={`sm:border-l sm:border-[#26292E] sm:pl-6 transition-opacity duration-300 ${
                    contrastFocus === 'limited' ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <p
                    className={`font-mono-num text-xs font-semibold ${
                      showRelevantStrong ? 'text-[#C8F35B]' : 'text-[#C9B99B]'
                    }`}
                  >
                    {activeReality.relevantStateLabel}
                  </p>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#CFCAC0]">
                    {activeReality.relevantStateDetail}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Part 3: Editorial Closing Statement */}
        <div ref={closingRef} className="mt-20 pt-4">
          <div className="wmm-closing-rule h-px w-full origin-left bg-[#2E3238]" />

          <div className="wmm-closing-quote mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-9">
              <p
                className="headline-balance font-display font-bold leading-[1.12] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(1.65rem, 3.2vw, 2.75rem)' }}
              >
                &ldquo;Marketing isn&apos;t simply about being seen. It&apos;s about helping the
                right people{' '}
                <span className="text-[#C8F35B]">discover, understand and consider</span> your
                business.&rdquo;
              </p>
            </div>
            <div className="lg:col-span-3 lg:text-right">
              <p className="text-xs leading-relaxed text-[#9C978E]">
                Thoughtful visibility builds consideration over time—without shortcuts or
                unrealistic guarantees.
              </p>
            </div>
          </div>
        </div>
        <SectionCmsExtras
          cmsContent={cmsContent}
          tone="dark"
          skipBlockIds={['wmm-1', 'wmm-2', 'wmm-3', 'wmm-4']}
          onAction={onSectionAction}
        />
      </div>
    </section>
  );
}
