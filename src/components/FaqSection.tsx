import { useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import type { CompanySettings, SiteSectionContent } from '../shared/cmsTypes';
import { getCmsTextOverride } from './SectionCmsExtras';

const FAQS = [
  {
    q: 'Is advertising spend included in your management fee?',
    a: 'No. Management fee and advertising budget are separate—your ad spend is paid directly to Meta or Google from your own ad account.',
  },
  {
    q: 'Should I choose Meta Ads or Google Ads?',
    a: 'Meta Ads create demand and drive WhatsApp or lead-form inquiries across Facebook and Instagram. Google Ads capture people actively searching for your service. We help you pick the right fit or bundle both.',
  },
  {
    q: 'How much ad budget do I need to get started?',
    a: 'Starting spend depends on your industry competition and target cities in Pakistan. During your free consultation, we help plan a practical monthly budget before anything goes live.',
  },
  {
    q: 'Do you guarantee leads or sales?',
    a: 'No credible agency guarantees sales, as results depend on your offer, pricing, market competition, ad budget, and follow-up speed. We focus on relevant targeting, clean tracking, and transparent optimization.',
  },
  {
    q: 'Do I need a website to run ads?',
    a: 'Not always for Meta Ads—you can run WhatsApp or native lead-form campaigns without a website. For Google Search Ads, a clear website or landing page is generally important.',
  },
  {
    q: 'Can you manage my existing ad accounts?',
    a: 'Yes. We work directly inside your own Meta Business Manager and Google Ads account so your business retains full ownership of ad history, audiences, and billing.',
  },
  {
    q: 'How do you monitor and report performance?',
    a: 'We configure conversion tracking where applicable, review search terms and audience signals regularly, and share clear updates on performance and next optimizations.',
  },
  {
    q: 'How can I get started?',
    a: 'Claim a Free Audit, book a Free Consultation, or message us on WhatsApp to discuss your goals and outline a practical starting plan.',
  },
];

const INITIAL_VISIBLE_COUNT = 4;

export function FaqSection({
  cmsContent,
  company,
}: {
  cmsContent?: SiteSectionContent;
  company?: CompanySettings;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [showAllDropdown, setShowAllDropdown] = useState(false);

  const kickerOverride = getCmsTextOverride(cmsContent?.kicker, '09 · FREQUENTLY ASKED QUESTIONS');
  const headingOverride = getCmsTextOverride(
    cmsContent?.heading,
    'Straightforward Answers Before We Start.'
  );
  const whatsappDisplay = company?.whatsappDisplay || '+92 337 4738403';

  const customFaqs = (cmsContent?.blocks || []).map((b) => ({
    q: b.title,
    a: b.description,
  }));

  const combinedFaqs = [
    ...FAQS.map((item, idx) =>
      idx === FAQS.length - 1
        ? {
            ...item,
            a: `Claim a Free Audit, book a Free Consultation, or message us on WhatsApp (${whatsappDisplay}) to discuss your goals and outline a practical starting plan.`,
          }
        : item
    ),
    ...customFaqs,
  ];

  const primaryFaqs = combinedFaqs.slice(0, INITIAL_VISIBLE_COUNT);
  const extraFaqs = combinedFaqs.slice(INITIAL_VISIBLE_COUNT);

  const renderFaqItem = (item: { q: string; a: string }, idx: number) => {
    const isOpen = openIndex === idx;
    return (
      <div key={`${item.q}-${idx}`}>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setOpenIndex(isOpen ? null : idx)}
          className="flex min-h-[60px] w-full items-center justify-between gap-6 py-4 text-left transition-colors hover:text-[#C8F35B]"
        >
          <div className="flex items-baseline gap-4">
            <span className="font-mono-num text-xs font-semibold text-[#C9B99B]">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="font-display text-base sm:text-lg font-bold text-[#F3EFE7]">
              {item.q}
            </span>
          </div>
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
              isOpen
                ? 'border-[#C8F35B] bg-[#C8F35B] text-[#0D0E10]'
                : 'border-[#2E3238] text-[#C9B99B]'
            }`}
            aria-hidden="true"
          >
            {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          </span>
        </button>

        {isOpen && (
          <div className="pb-5 pl-0 sm:pl-9 pr-4 text-sm sm:text-[15px] leading-relaxed text-[#CFCAC0]">
            {item.a}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      id="faq"
      className="border-t border-[#26292E] bg-[#0D0E10] py-16 sm:py-24 text-[#F3EFE7]"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C9B99B]">
            {kickerOverride || '09 · FREQUENTLY ASKED QUESTIONS'}
          </p>
          <h2
            className="headline-balance mt-4 font-display font-bold leading-[1.04] text-[#F3EFE7]"
            style={{ fontSize: 'clamp(2rem, 4vw, 3.3rem)' }}
          >
            {headingOverride || 'Straightforward Answers Before We Start.'}
          </h2>
          {cmsContent?.description && (
            <p className="mt-3 text-sm leading-relaxed text-[#CFCAC0]">{cmsContent.description}</p>
          )}
        </div>

        <div className="mt-10 divide-y divide-[#26292E] border-y border-[#26292E]">
          {primaryFaqs.map((item, idx) => renderFaqItem(item, idx))}
        </div>

        {extraFaqs.length > 0 && (
          <div className="mt-6">
            <button
              type="button"
              aria-expanded={showAllDropdown}
              onClick={() => setShowAllDropdown((v) => !v)}
              className="flex min-h-[48px] w-full items-center justify-between gap-4 rounded-xl border border-[#26292E] bg-[#15171A] px-5 py-3 text-left transition-colors hover:border-[#C8F35B]"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-[#F3EFE7]">
                <span>
                  {showAllDropdown
                    ? 'Hide Additional Questions'
                    : `More Questions (${extraFaqs.length})`}
                </span>
                <span className="font-mono-num text-xs text-[#C9B99B]">
                  {showAllDropdown ? 'Collapse' : 'Open dropdown to read all'}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#C8F35B] transition-transform duration-200 ${
                  showAllDropdown ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showAllDropdown && (
              <div className="mt-3 divide-y divide-[#26292E] rounded-xl border border-[#26292E] bg-[#121417] px-5">
                {extraFaqs.map((item, idx) =>
                  renderFaqItem(item, INITIAL_VISIBLE_COUNT + idx)
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

