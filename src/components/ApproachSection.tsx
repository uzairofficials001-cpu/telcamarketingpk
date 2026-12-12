import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { SiteSectionContent } from '../shared/cmsTypes';
import { getCmsTextOverride, SectionCmsExtras } from './SectionCmsExtras';

gsap.registerPlugin(ScrollTrigger);

const APPROACH_STAGES = [
  {
    num: '01',
    title: 'UNDERSTAND',
    subtitle: 'Business, Offer & Audience Clarity',
    description:
      'We learn about your business, services, customers and objectives.',
    detail:
      'Before launching a single advertisement, we examine what you sell, your margins, your target cities in Pakistan, and how customers currently contact you.',
  },
  {
    num: '02',
    title: 'STRATEGIZE',
    subtitle: 'Platform & Targeting Direction',
    description:
      'We identify relevant audiences, advertising opportunities and campaign direction.',
    detail:
      'We determine whether Meta Ads, Google Ads, or a combination fits your buyer journey—mapping audience angles, search intent, and inquiry pathways.',
  },
  {
    num: '03',
    title: 'EXECUTE',
    subtitle: 'Structured Campaign Build',
    description:
      'We develop and manage campaigns across the appropriate advertising platform.',
    detail:
      'Campaign structures, tracking events, ad copy, and creative testing layers are launched inside your ad accounts with disciplined budget pacing.',
  },
  {
    num: '04',
    title: 'OPTIMIZE',
    subtitle: 'Data-Led Refinement',
    description:
      'We monitor performance, identify improvement opportunities and optimize campaigns.',
    detail:
      'We evaluate search terms, audience segments, click-to-inquiry efficiency, and ad fatigue to keep spend focused on genuine opportunities.',
  },
  {
    num: '05',
    title: 'IMPROVE',
    subtitle: 'Compounding Campaign Insights',
    description:
      'We use campaign insights to guide future marketing decisions.',
    detail:
      'Every campaign cycle informs stronger messaging, sharper audience filtering, and clearer commercial decision-making over time.',
  },
];

export function ApproachSection({
  cmsContent,
  onSectionAction,
}: {
  cmsContent?: SiteSectionContent;
  onSectionAction?: (href: string) => void;
}) {
  const kickerOverride = getCmsTextOverride(cmsContent?.kicker, '03 · OUR PROCESS');
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'Good Marketing Starts With a Clear Strategy.'
  );
  const descOverride = getCmsTextOverride(
    cmsContent?.description,
    'Every campaign follows a disciplined sequence built around your business realities in Pakistan—never guesswork or rushed post boosts.'
  );
  const [activeStage, setActiveStage] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      if (progressBarRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 55%',
              end: 'bottom 75%',
              scrub: true,
            },
          }
        );
      }

      stageRefs.current.forEach((el, idx) => {
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 62%',
          end: 'bottom 45%',
          onEnter: () => setActiveStage(idx),
          onEnterBack: () => setActiveStage(idx),
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="approach"
      ref={sectionRef}
      className="relative border-t border-[#26292E] bg-[#0D0E10] py-20 sm:py-28 text-[#F3EFE7]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Sticky Editorial Anchor */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C9B99B]">
                {kickerOverride || '02 · THE TELCA APPROACH'}
              </p>
              <h2
                className="headline-balance mt-4 font-display font-bold leading-[1.02] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.5rem)' }}
              >
                {headingOverride || "We Don't Start With Ads. We Start With Your Business."}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#9C978E]">
                {descOverride ||
                  "Every business has a different audience, offer and customer journey. That's why our approach starts with understanding what you sell, who you want to reach and what you want your marketing to achieve."}
              </p>

              {/* Dynamic Active Stage Readout */}
              <div className="mt-8 rounded-2xl border border-[#26292E] bg-[#15171A] p-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-num font-semibold text-[#C8F35B]">
                    STAGE {APPROACH_STAGES[activeStage].num} / 05
                  </span>
                  <span className="text-[#C9B99B]">
                    {APPROACH_STAGES[activeStage].title}
                  </span>
                </div>
                <p className="mt-3 font-display text-lg font-bold text-[#F3EFE7]">
                  {APPROACH_STAGES[activeStage].subtitle}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#CFCAC0]">
                  {APPROACH_STAGES[activeStage].detail}
                </p>
              </div>
            </div>
          </div>

          {/* Right Scroll-Scrubbed 5-Stage Process Rail */}
          <div className="relative lg:col-span-7">
            {/* Background & Scroll-Animated Vertical Rail */}
            <div
              aria-hidden="true"
              className="absolute top-4 bottom-4 left-5 w-px bg-[#26292E]"
            />
            <div
              ref={progressBarRef}
              aria-hidden="true"
              className="absolute top-4 bottom-4 left-5 w-px origin-top bg-[#C8F35B]"
            />

            <div className="space-y-8">
              {APPROACH_STAGES.map((stage, idx) => {
                const isActive = activeStage === idx;
                return (
                  <div
                    key={stage.num}
                    ref={(el) => {
                      stageRefs.current[idx] = el;
                    }}
                    onClick={() => setActiveStage(idx)}
                    className="relative cursor-pointer pl-14 group"
                  >
                    <div
                      className={`absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-full border font-mono-num text-xs font-bold transition-all duration-300 ${
                        isActive
                          ? 'border-[#C8F35B] bg-[#C8F35B] text-[#0D0E10]'
                          : 'border-[#2E3238] bg-[#15171A] text-[#C9B99B] group-hover:border-[#C9B99B]'
                      }`}
                    >
                      {stage.num}
                    </div>

                    <div
                      className={`border-b border-[#22252A] pb-8 transition-opacity duration-300 ${
                        isActive ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'
                      }`}
                    >
                      <span className="font-mono-num text-xs font-semibold tracking-[0.18em] text-[#C9B99B]">
                        {stage.num} – {stage.title}
                      </span>
                      <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F3EFE7]">
                        {stage.description}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-[#9C978E]">
                        {stage.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <SectionCmsExtras cmsContent={cmsContent} tone="dark" onAction={onSectionAction} />
      </div>
    </section>
  );
}
