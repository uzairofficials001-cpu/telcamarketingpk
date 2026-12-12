import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  CheckCircle2,
  Eye,
  Radar,
} from 'lucide-react';
import type { SiteSectionContent } from '../shared/cmsTypes';
import type { ContactPrefill } from './ConversionContactSection';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';

gsap.registerPlugin(ScrollTrigger);

interface DiagnosisItem {
  num: string;
  title: string;
  problem: string;
  solution: string;
  beginnerNote: string;
  beforeTag: string;
  afterTag: string;
  signalLabel: string;
  serviceHint: 'Meta Ads' | 'Google Ads' | 'Both';
  metricsPreview: string[];
}

const DIAGNOSIS_ITEMS: DiagnosisItem[] = [
  {
    num: '01',
    title: 'Reaching the Wrong Audience',
    problem:
      'Your advertisements may be reaching people who are unlikely to become customers.',
    solution: 'Audience research, relevant targeting and campaign strategy.',
    beginnerNote:
      'Instead of showing ads across all of Pakistan indiscriminately, we narrow down city, age, language, and genuine buyer intent.',
    beforeTag: 'Broad, unfocused impressions wasting daily spend',
    afterTag: 'Location & buyer-profile alignment locked on',
    signalLabel: 'Relevance Calibration',
    serviceHint: 'Meta Ads',
    metricsPreview: ['City Radius Filter', 'Buyer Demographics', 'Negative Exclusions'],
  },
  {
    num: '02',
    title: 'Clicks Without Meaningful Inquiries',
    problem:
      'Traffic and engagement do not automatically translate into genuine customer interest.',
    solution:
      'Relevant messaging, appropriate campaign objectives and better customer journeys.',
    beginnerNote:
      'Likes and random clicks do not pay the bills. We set campaign objectives specifically around WhatsApp messages, lead forms, or direct calls.',
    beforeTag: 'Passive scrolling & casual low-intent clicks',
    afterTag: 'Intent-filtered WhatsApp & form inquiries',
    signalLabel: 'Conversion Path Design',
    serviceHint: 'Both',
    metricsPreview: ['Qualifying Copy', 'Objective Match', 'Direct Inquiry Route'],
  },
  {
    num: '03',
    title: 'Advertising Without a Clear Strategy',
    problem:
      'Businesses sometimes spend on advertisements without understanding what they want to achieve.',
    solution:
      'Campaign planning aligned with business goals, customer intent and budget.',
    beginnerNote:
      'Boosting posts randomly burns budget quickly. Every rupee of ad spend works harder when tied to a clear step-by-step plan.',
    beforeTag: 'Unstructured ad boosts & daily guesswork',
    afterTag: 'Goal-mapped campaign architecture',
    signalLabel: 'Strategic Planning',
    serviceHint: 'Both',
    metricsPreview: ['Clear Monthly Goal', 'Separate Ad Spend Plan', 'Structured Testing'],
  },
  {
    num: '04',
    title: 'Poor Campaign Visibility',
    problem:
      'Without proper monitoring, business owners may struggle to understand how their advertising is performing.',
    solution: 'Performance monitoring, optimization and clear reporting.',
    beginnerNote:
      'You should never wonder where your ad budget went. We configure clear conversion tracking and share straightforward performance updates.',
    beforeTag: 'Unclear spend, blind spots & missing conversion tracking',
    afterTag: 'Tracked inquiries, live telemetry & plain-English reporting',
    signalLabel: 'Accountable Monitoring',
    serviceHint: 'Google Ads',
    metricsPreview: ['Pixel & Conversion Events', 'Spend Accountability', 'Weekly Optimization'],
  },
];

export function ProblemDiagnosisSection({
  onGoToContact,
  cmsContent,
  onSectionAction,
}: {
  onGoToContact: (prefill: ContactPrefill) => void;
  cmsContent?: SiteSectionContent;
  onSectionAction?: (href: string) => void;
}) {
  const kickerOverride = getCmsTextOverride(cmsContent?.kicker, '02 · DIAGNOSTIC REALITY CHECK');
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'Marketing Should Have a Purpose. Not Just a Budget.'
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    'Click any challenge below to inspect what usually goes wrong—and how a disciplined Meta & Google Ads architecture fixes it.'
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'solution' | 'problem'>('solution');
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const diagramRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const rows = listRef.current?.querySelectorAll('.diagnosis-row');
      if (rows && rows.length > 0) {
        gsap.fromTo(
          rows,
          { x: -24, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: listRef.current,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      if (diagramRef.current) {
        gsap.fromTo(
          diagramRef.current,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: diagramRef.current,
              start: 'top 82%',
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Rich GSAP motion graphics timeline per active diagnosis item & mode
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const flows = svg.querySelectorAll('.mg-flow');
      if (flows.length > 0) {
        gsap.fromTo(
          flows,
          { strokeDashoffset: 120 },
          {
            strokeDashoffset: 0,
            duration: 2.4,
            repeat: -1,
            ease: 'none',
          }
        );
      }

      const pulses = svg.querySelectorAll('.mg-pulse');
      if (pulses.length > 0) {
        gsap.fromTo(
          pulses,
          { scale: 0.85, opacity: 0.9, transformOrigin: 'center center' },
          {
            scale: 1.35,
            opacity: 0.15,
            duration: 1.6,
            stagger: 0.25,
            repeat: -1,
            ease: 'sine.out',
          }
        );
      }

      const sweep = svg.querySelector('.mg-sweep');
      if (sweep) {
        gsap.fromTo(
          sweep,
          { x: -40 },
          {
            x: 340,
            duration: 2.6,
            repeat: -1,
            ease: 'power1.inOut',
          }
        );
      }

      const bars = svg.querySelectorAll('.mg-bar');
      if (bars.length > 0) {
        gsap.fromTo(
          bars,
          { scaleY: 0.25, transformOrigin: 'bottom center' },
          {
            scaleY: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: 'back.out(1.4)',
          }
        );
      }

      const radarRing = svg.querySelector('.mg-radar-rotate');
      if (radarRing) {
        gsap.to(radarRing, {
          rotation: 360,
          transformOrigin: 'center center',
          duration: 8,
          repeat: -1,
          ease: 'none',
        });
      }

      const driftNodes = svg.querySelectorAll('.mg-drift');
      if (driftNodes.length > 0) {
        gsap.to(driftNodes, {
          y: 'random(-6, 6)',
          x: 'random(-5, 5)',
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          stagger: 0.2,
          ease: 'sine.inOut',
        });
      }
    }, svgRef);

    return () => ctx.revert();
  }, [activeIdx, viewMode]);

  const current = DIAGNOSIS_ITEMS[activeIdx];

  const renderMotionGraphic = () => {
    if (viewMode === 'problem') {
      // Before state tailored for each diagnosis, especially #04 Poor Campaign Visibility
      if (activeIdx === 3) {
        return (
          <svg ref={svgRef} viewBox="0 0 360 135" fill="none" className="w-full h-auto" aria-hidden="true">
            <rect x="12" y="14" width="336" height="106" rx="10" stroke="#2A2D32" strokeDasharray="4 4" />
            {/* Blind / unclear telemetry bars */}
            {[40, 82, 124, 166, 208, 250, 292].map((x, idx) => (
              <g key={x}>
                <rect
                  x={x}
                  y={60 + (idx % 3) * 10}
                  width="18"
                  height={42 - (idx % 3) * 10}
                  rx="3"
                  fill="#26292E"
                  opacity="0.7"
                />
                <text
                  x={x + 9}
                  y={52 + (idx % 3) * 10}
                  textAnchor="middle"
                  fill="#68645D"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  ?
                </text>
              </g>
            ))}
            {/* Unmonitored drift signals */}
            <path
              d="M20 40 Q 110 15, 180 65 T 340 35"
              stroke="#68645D"
              strokeWidth="1.4"
              strokeDasharray="5 6"
              className="mg-flow"
            />
            <circle cx="95" cy="36" r="4" fill="#9C978E" className="mg-drift" />
            <circle cx="235" cy="60" r="4" fill="#68645D" className="mg-drift" />
            <text x="180" y="114" textAnchor="middle" fill="#9C978E" fontSize="9.5" fontFamily="monospace">
              UNTRACKED AD SPEND · NO CONVERSION VISIBILITY
            </text>
          </svg>
        );
      }

      return (
        <svg ref={svgRef} viewBox="0 0 360 135" fill="none" className="w-full h-auto" aria-hidden="true">
          <path
            d="M15 26 Q 110 92, 190 28 T 345 86"
            stroke="#9C978E"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            className="mg-flow"
          />
          <path
            d="M15 96 Q 95 28, 185 88 T 345 32"
            stroke="#68645D"
            strokeWidth="1.3"
            strokeDasharray="4 6"
            className="mg-flow"
          />
          <circle cx="85" cy="58" r="5" fill="#9C978E" className="mg-drift" />
          <circle cx="185" cy="48" r="4" fill="#68645D" className="mg-drift" />
          <circle cx="285" cy="72" r="5" fill="#9C978E" className="mg-drift" />
          <circle cx="315" cy="36" r="3.5" fill="#68645D" className="mg-drift" />
          <text x="180" y="122" textAnchor="middle" fill="#9C978E" fontSize="9.5" fontFamily="monospace">
            SCATTERED REACH · UNQUALIFIED CLICKS
          </text>
        </svg>
      );
    }

    // Telca Shift state — bespoke motion graphics per diagnosis
    if (activeIdx === 3) {
      // #04 Poor Campaign Visibility — Premium Live Telemetry Scanner & Attribution Matrix
      return (
        <svg ref={svgRef} viewBox="0 0 360 140" fill="none" className="w-full h-auto" aria-hidden="true">
          <defs>
            <linearGradient id="telcaScanGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#C8F35B" stopOpacity="0" />
              <stop offset="50%" stopColor="#C8F35B" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#C8F35B" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Architectural Grid Backdrop */}
          <line x1="20" y1="30" x2="340" y2="30" stroke="#26292E" strokeWidth="1" />
          <line x1="20" y1="62" x2="340" y2="62" stroke="#26292E" strokeWidth="1" />
          <line x1="20" y1="94" x2="340" y2="94" stroke="#26292E" strokeWidth="1" />

          {/* Sweeping Telemetry Scanner */}
          <rect x="0" y="14" width="54" height="92" fill="url(#telcaScanGrad)" className="mg-sweep" />

          {/* Live Monitored Signal Bars */}
          {[
            { x: 34, h: 36, label: 'META' },
            { x: 80, h: 48, label: 'SEARCH' },
            { x: 126, h: 58, label: 'PIXEL' },
            { x: 172, h: 68, label: 'INQ' },
            { x: 218, h: 54, label: 'OPT' },
            { x: 264, h: 74, label: 'REPORT' },
          ].map((bar) => (
            <g key={bar.label}>
              <rect
                x={bar.x}
                y={96 - bar.h}
                width="22"
                height={bar.h}
                rx="4"
                fill="#1D2026"
                stroke="#C8F35B"
                strokeOpacity="0.45"
                className="mg-bar"
              />
              <rect
                x={bar.x + 4}
                y={96 - bar.h + 4}
                width="14"
                height="4"
                rx="2"
                fill="#C8F35B"
              />
              <text
                x={bar.x + 11}
                y="112"
                textAnchor="middle"
                fill="#C9B99B"
                fontSize="7.5"
                fontFamily="monospace"
              >
                {bar.label}
              </text>
            </g>
          ))}

          {/* Connected Attribution Line */}
          <path
            d="M45 60 L91 48 L137 38 L183 28 L229 42 L275 22 L326 22"
            stroke="#C8F35B"
            strokeWidth="2"
            strokeDasharray="6 4"
            className="mg-flow"
          />

          {/* Live Monitored Destination Node */}
          <circle cx="326" cy="22" r="11" stroke="#C8F35B" strokeOpacity="0.4" className="mg-pulse" />
          <circle cx="326" cy="22" r="5" fill="#C8F35B" />
          <text x="326" y="46" textAnchor="middle" fill="#C8F35B" fontSize="8" fontFamily="monospace">
            LIVE
          </text>
          <text x="180" y="131" textAnchor="middle" fill="#F3EFE7" fontSize="9" fontFamily="monospace">
            TRACKED SIGNALS · CLEAR WEEKLY &amp; MONTHLY VISIBILITY
          </text>
        </svg>
      );
    }

    if (activeIdx === 0) {
      // #01 Reaching the Wrong Audience — Concentric Radar Target Lock
      return (
        <svg ref={svgRef} viewBox="0 0 360 135" fill="none" className="w-full h-auto" aria-hidden="true">
          <circle cx="180" cy="60" r="46" stroke="#2A2D32" strokeDasharray="4 4" />
          <circle cx="180" cy="60" r="32" stroke="#C9B99B" strokeOpacity="0.5" strokeDasharray="8 6" className="mg-radar-rotate" />
          <circle cx="180" cy="60" r="16" stroke="#C8F35B" strokeWidth="1.5" className="mg-pulse" />
          <circle cx="180" cy="60" r="5" fill="#C8F35B" />
          <path d="M28 60 L164 60" stroke="#C9B99B" strokeWidth="1.4" strokeDasharray="5 4" className="mg-flow" />
          <path d="M196 60 L332 60" stroke="#C8F35B" strokeWidth="1.8" strokeDasharray="6 4" className="mg-flow" />
          <circle cx="332" cy="60" r="5" fill="#C8F35B" />
          <text x="180" y="122" textAnchor="middle" fill="#C9B99B" fontSize="9" fontFamily="monospace">
            RELEVANT AUDIENCE MATCHED · PAKISTAN CITIES
          </text>
        </svg>
      );
    }

    if (activeIdx === 1) {
      // #02 Clicks Without Meaningful Inquiries — Funnel Convergence
      return (
        <svg ref={svgRef} viewBox="0 0 360 135" fill="none" className="w-full h-auto" aria-hidden="true">
          <path d="M20 22 C 115 24, 150 56, 195 58 L 332 58" stroke="#C9B99B" strokeWidth="1.4" strokeDasharray="6 5" className="mg-flow" />
          <path d="M20 58 L 332 58" stroke="#C8F35B" strokeWidth="2.2" strokeDasharray="8 4" className="mg-flow" />
          <path d="M20 94 C 115 92, 150 60, 195 58 L 332 58" stroke="#C9B99B" strokeWidth="1.4" strokeDasharray="6 5" className="mg-flow" />
          <rect x="172" y="42" width="44" height="32" rx="8" fill="#15171A" stroke="#C8F35B" strokeWidth="1.5" />
          <text x="194" y="61" textAnchor="middle" fill="#C8F35B" fontSize="8.5" fontFamily="monospace">
            FILTER
          </text>
          <circle cx="332" cy="58" r="11" stroke="#C8F35B" strokeOpacity="0.4" className="mg-pulse" />
          <circle cx="332" cy="58" r="5.5" fill="#C8F35B" />
          <text x="180" y="122" textAnchor="middle" fill="#C9B99B" fontSize="9" fontFamily="monospace">
            HIGH-INTENT CLICKS TO QUALIFIED INQUIRIES
          </text>
        </svg>
      );
    }

    // #03 Advertising Without a Clear Strategy — Synchronized Step Timeline
    return (
      <svg ref={svgRef} viewBox="0 0 360 135" fill="none" className="w-full h-auto" aria-hidden="true">
        <path d="M36 56 L 324 56" stroke="#C8F35B" strokeWidth="2" strokeDasharray="7 5" className="mg-flow" />
        {[
          { x: 46, label: 'GOAL' },
          { x: 135, label: 'AUDIENCE' },
          { x: 224, label: 'OFFER' },
          { x: 314, label: 'GROWTH' },
        ].map((step, i) => (
          <g key={step.label}>
            <circle cx={step.x} cy="56" r="14" fill="#15171A" stroke={i === 3 ? '#C8F35B' : '#C9B99B'} strokeWidth="1.6" />
            {i === 3 && <circle cx={step.x} cy="56" r="18" stroke="#C8F35B" strokeOpacity="0.4" className="mg-pulse" />}
            <circle cx={step.x} cy="56" r="4" fill="#C8F35B" />
            <text x={step.x} y="88" textAnchor="middle" fill="#F3EFE7" fontSize="8" fontFamily="monospace">
              {step.label}
            </text>
          </g>
        ))}
        <text x="180" y="122" textAnchor="middle" fill="#C9B99B" fontSize="9" fontFamily="monospace">
          PURPOSE-FIRST CAMPAIGN ROADMAP
        </text>
      </svg>
    );
  };

  return (
    <section
      id="problems"
      ref={sectionRef}
      className="relative bg-[#F3EFE7] py-20 sm:py-28 text-[#0D0E10]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Heading */}
        <div className="grid grid-cols-1 gap-8 border-b border-[#D8D0C2] pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#54504A]">
              {kickerOverride || '01 · THE REAL BUSINESS PROBLEM'}
            </p>
            <h2
              className="headline-balance mt-4 font-display font-bold leading-[1.02] text-[#0D0E10]"
              style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.75rem)' }}
            >
              {headingOverride || "More Activity Doesn't Always Mean More Business."}
            </h2>
          </div>
          <div className="lg:col-span-5 space-y-2">
            <p className="text-base sm:text-lg leading-relaxed text-[#433F3A]">
              {descOverride ||
                'Running advertisements is only one part of the equation. What matters is whether your marketing reaches the right people, communicates clearly and creates real inquiries.'}
            </p>
            <p className="text-xs font-semibold text-[#54504A]">
              Tap any challenge below—especially <span className="text-[#0D0E10]">04 · Poor Campaign Visibility</span>—to preview the live shift.
            </p>
          </div>
        </div>

        {/* Interactive Editorial Diagnosis Split */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Numbered Interactive Rows */}
          <div ref={listRef} className="lg:col-span-7 divide-y divide-[#D8D0C2] border-b border-[#D8D0C2]">
            {DIAGNOSIS_ITEMS.map((item, idx) => {
              const isActive = idx === activeIdx;
              const isVisibility = idx === 3;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => {
                    setActiveIdx(idx);
                    setViewMode('solution');
                  }}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`diagnosis-row group flex w-full flex-col gap-3 py-6 text-left transition-all sm:py-7 ${
                    isActive
                      ? 'opacity-100 bg-white/60 px-4 -mx-4 rounded-2xl'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-wrap items-baseline gap-3 sm:gap-5">
                      <span
                        className={`font-mono-num text-sm font-bold transition-colors ${
                          isActive ? 'text-[#0D0E10]' : 'text-[#736D65]'
                        }`}
                      >
                        {item.num}
                      </span>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0D0E10]">
                        {item.title}
                      </h3>
                      {isVisibility && (
                        <span className="inline-flex items-center gap-1 font-mono-num text-[11px] font-semibold text-[#54504A]">
                          <Eye className="h-3.5 w-3.5 text-[#0D0E10]" aria-hidden="true" />
                          <span>Tracking &amp; Clarity Focus</span>
                        </span>
                      )}
                    </div>
                    <ArrowRight
                      className={`h-5 w-5 shrink-0 transition-transform duration-300 ${
                        isActive ? 'translate-x-1 text-[#0D0E10]' : 'text-[#8C857B]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="pl-0 sm:pl-10 grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
                    <p className="text-sm leading-relaxed text-[#54504A]">
                      <span className="font-semibold text-[#0D0E10]">Problem:</span> {item.problem}
                    </p>
                    <p
                      className={`text-sm leading-relaxed transition-colors ${
                        isActive ? 'text-[#0D0E10] font-medium' : 'text-[#54504A]'
                      }`}
                    >
                      <span className="font-semibold">Solution:</span> {item.solution}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Problem -> Solution Motion Graphics Panel */}
          <div ref={diagramRef} className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 rounded-2xl border border-[#26292E] bg-[#0D0E10] p-7 sm:p-8 text-[#F3EFE7] shadow-[0_24px_60px_rgba(13,14,16,0.18)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#26292E] pb-4">
                <div className="flex items-center gap-2">
                  <Radar className="h-4 w-4 text-[#C8F35B]" aria-hidden="true" />
                  <span className="font-mono-num text-xs text-[#C9B99B]">
                    DIAGNOSIS {current.num} · {current.signalLabel}
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label="Diagnosis state comparison"
                  className="inline-flex rounded-full border border-[#2A2D32] bg-[#15171A] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'problem'}
                    onClick={() => setViewMode('problem')}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      viewMode === 'problem'
                        ? 'bg-[#2A2D32] text-[#F3EFE7]'
                        : 'text-[#9C978E] hover:text-[#F3EFE7]'
                    }`}
                  >
                    Before
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'solution'}
                    onClick={() => setViewMode('solution')}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      viewMode === 'solution'
                        ? 'bg-[#C8F35B] text-[#0D0E10]'
                        : 'text-[#9C978E] hover:text-[#F3EFE7]'
                    }`}
                  >
                    Telca Shift
                  </button>
                </div>
              </div>

              <h4 className="mt-5 font-display text-2xl font-bold text-[#F3EFE7]">
                {current.title}
              </h4>

              {/* Animated Motion Graphics Canvas */}
              <div className="my-5 rounded-xl border border-[#26292E] bg-[#15171A] p-4 sm:p-5">
                {renderMotionGraphic()}

                <p
                  className={`mt-3 text-xs font-medium ${
                    viewMode === 'solution' ? 'text-[#C8F35B]' : 'text-[#C9B99B]'
                  }`}
                >
                  {viewMode === 'problem' ? current.beforeTag : current.afterTag}
                </p>
              </div>

              {/* Plain-English Beginner Explanation */}
              <div className="space-y-4 text-sm leading-relaxed">
                <div className="flex items-start gap-3">
                  {viewMode === 'problem' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C9B99B]" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                  )}
                  <p className="text-[#F3EFE7]">
                    {viewMode === 'problem' ? current.problem : current.solution}
                  </p>
                </div>

                <p className="rounded-xl border border-[#22252A] bg-[#15171A]/80 p-3.5 text-xs leading-relaxed text-[#CFCAC0]">
                  <span className="font-semibold text-[#C9B99B]">In simple terms: </span>
                  {current.beginnerNote}
                </p>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {current.metricsPreview.map((checkpoint) => (
                    <div
                      key={checkpoint}
                      className="rounded-lg border border-[#26292E] bg-[#15171A] px-2.5 py-2 text-[11px] font-medium text-[#CFCAC0] text-center"
                    >
                      {checkpoint}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 border-t border-[#26292E] pt-5 flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#9C978E]">
                  Want us to fix this for you?
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onGoToContact({
                      service: current.serviceHint,
                      objectiveHint: `Need help solving "${current.title}" (${current.solution}).`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
                >
                  <span>Solve This With Us</span>
                  <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <SectionCmsExtras cmsContent={cmsContent} tone="light" onAction={onSectionAction} />
      </div>
    </section>
  );
}
