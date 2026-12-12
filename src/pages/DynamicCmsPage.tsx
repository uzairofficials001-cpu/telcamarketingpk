import { ArrowLeft, Wrench } from 'lucide-react';
import { PolicyLayout } from '../components/PolicyLayout';
import { SocialChannelIcon } from '../components/SocialChannelIcon';
import type { PolicyRecord, SitePageRecord } from '../shared/cmsTypes';

function renderMarkdownBlocks(md: string) {
  return md
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, idx) => {
      if (block.startsWith('## ')) {
        return (
          <h2 key={idx} className="font-display text-xl font-bold text-[#F3EFE7] pt-3">
            {block.replace(/^##\s+/, '')}
          </h2>
        );
      }
      if (block.startsWith('# ')) {
        return (
          <h2 key={idx} className="font-display text-2xl font-bold text-[#F3EFE7] pt-2">
            {block.replace(/^#\s+/, '')}
          </h2>
        );
      }
      return (
        <p key={idx} className="leading-relaxed text-[#CFCAC0]">
          {block}
        </p>
      );
    });
}

export function DynamicPolicyPage({
  policy,
  onBackHome,
}: {
  policy: PolicyRecord;
  onBackHome: () => void;
}) {
  return (
    <PolicyLayout
      kicker={`LEGAL · VERSION ${policy.version}`}
      title={policy.title}
      subtitle={`Effective date: ${policy.effectiveDate}`}
      lastUpdated={policy.lastUpdatedDate}
      onBackHome={onBackHome}
    >
      <div className="space-y-4">{renderMarkdownBlocks(policy.contentMarkdown)}</div>
    </PolicyLayout>
  );
}

export function DynamicCustomPage({
  page,
  onBackHome,
  onNavigateCta,
}: {
  page: SitePageRecord;
  onBackHome: () => void;
  onNavigateCta: (href: string) => void;
}) {
  const c = page.content;
  return (
    <div className="bg-[#0D0E10] pt-24 pb-20 text-[#F3EFE7]">
      <section className="border-b border-[#26292E] pb-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#C9B99B] hover:text-[#C8F35B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Telca Marketing</span>
          </button>
          <p className="mt-6 font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C8F35B]">
            {c.heroKicker || 'TELCA MARKETING'}
          </p>
          <h1
            className="headline-balance mt-3 font-display font-bold tracking-tight text-[#F3EFE7]"
            style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)' }}
          >
            {c.heroTitle || page.title}
          </h1>
          {c.heroSubtitle && (
            <p className="mt-3 text-base leading-relaxed text-[#CFCAC0]">{c.heroSubtitle}</p>
          )}
        </div>
      </section>

      <section className="pt-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8 text-sm sm:text-base">
          {renderMarkdownBlocks(c.bodyMarkdown || '')}
          {c.ctaText && (
            <div className="pt-4">
              <button
                type="button"
                onClick={() => onNavigateCta(c.ctaHref || '/#contact')}
                className="inline-flex min-h-[48px] items-center rounded-full bg-[#C8F35B] px-6 py-3 text-sm font-bold text-[#0D0E10]"
              >
                {c.ctaText}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function MaintenanceScreen({
  brandName,
  message,
  email,
  whatsappDisplay,
  whatsappHref,
}: {
  brandName: string;
  message: string;
  email: string;
  whatsappDisplay: string;
  whatsappHref: string;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D0E10] px-6 py-16 text-center text-[#F3EFE7]">
      <div className="max-w-lg rounded-3xl border border-[#26292E] bg-[#15171A] p-8 sm:p-10 space-y-4">
        <Wrench className="mx-auto h-8 w-8 text-[#C8F35B]" aria-hidden="true" />
        <p className="font-mono-num text-xs font-semibold tracking-[0.18em] text-[#C9B99B]">
          {brandName.toUpperCase()} · SCHEDULED UPDATE
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Website Temporarily Under Maintenance
        </h1>
        <p className="text-sm leading-relaxed text-[#CFCAC0]">{message}</p>
        <div className="pt-4 flex flex-wrap justify-center gap-3 text-xs">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 font-bold text-[#0D0E10]"
          >
            <SocialChannelIcon
              platform="whatsapp"
              size="md"
              className="ring-1 ring-[#0D0E10]/20"
            />
            <span>WhatsApp {whatsappDisplay}</span>
          </a>
          <a
            href={`mailto:${email}`}
            className="rounded-full border border-[#2E3238] px-5 py-2.5 font-semibold text-[#F3EFE7]"
          >
            {email}
          </a>
        </div>
      </div>
    </div>
  );
}
