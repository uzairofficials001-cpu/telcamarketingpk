import { ArrowUpRight } from 'lucide-react';
import type { SectionBlock, SiteSectionContent } from '../shared/cmsTypes';

export function isSafeMediaHref(url: string | undefined): boolean {
  if (!url) return false;
  const clean = url.trim();
  if (!clean) return false;
  return !/^(javascript|data|vbscript|file):/i.test(clean);
}

/**
 * Returns the CMS string when an admin has customized it away from the initial seed value.
 * Preserves rich component JSX defaults while untouched.
 */
export function getCmsTextOverride(
  cmsValue: string | undefined,
  seedDefault: string
): string | null {
  const clean = (cmsValue || '').trim();
  if (!clean) return null;
  if (seedDefault && clean === seedDefault.trim()) return null;
  return clean;
}

export function SectionCmsExtras({
  cmsContent,
  tone = 'dark',
  skipImageUrls = [],
  skipBlockIds = [],
  onAction,
}: {
  cmsContent?: SiteSectionContent;
  tone?: 'dark' | 'light';
  skipImageUrls?: string[];
  skipBlockIds?: string[];
  onAction?: (href: string) => void;
}) {
  if (!cmsContent) return null;

  const hasCustomImage =
    isSafeMediaHref(cmsContent.imageUrl) &&
    !skipImageUrls.includes(cmsContent.imageUrl.trim());
  const hasVideo = isSafeMediaHref(cmsContent.videoUrl);
  const customBlocks: SectionBlock[] = (cmsContent.blocks || []).filter(
    (b) => !skipBlockIds.includes(b.id)
  );

  if (!hasCustomImage && !hasVideo && customBlocks.length === 0) {
    return null;
  }

  const isLight = tone === 'light';

  return (
    <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
      {hasCustomImage && (
        <div
          className={`overflow-hidden rounded-2xl border ${
            isLight ? 'border-[#D8D0C2] bg-white' : 'border-[#26292E] bg-[#15171A]'
          }`}
        >
          <img
            src={cmsContent.imageUrl}
            alt={cmsContent.heading || 'Section visual'}
            loading="lazy"
            className="max-h-[440px] w-full object-cover"
          />
        </div>
      )}

      {hasVideo && (
        <div
          className={`overflow-hidden rounded-2xl border ${
            isLight ? 'border-[#D8D0C2] bg-white' : 'border-[#26292E] bg-[#15171A]'
          }`}
        >
          <video
            src={cmsContent.videoUrl}
            controls
            playsInline
            preload="metadata"
            className="max-h-[440px] w-full object-cover"
          />
        </div>
      )}

      {customBlocks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {customBlocks.map((block) => (
            <article
              key={block.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${
                isLight
                  ? 'border-[#D8D0C2] bg-white text-[#0D0E10]'
                  : 'border-[#26292E] bg-[#15171A] text-[#F3EFE7]'
              }`}
            >
              <div>
                {block.badge && (
                  <p
                    className={`font-mono-num text-[11px] font-semibold tracking-[0.16em] ${
                      isLight ? 'text-[#54504A]' : 'text-[#C8F35B]'
                    }`}
                  >
                    {block.badge}
                  </p>
                )}
                <h4 className="mt-1.5 font-display text-lg font-bold">{block.title}</h4>
                {block.subtitle && (
                  <p
                    className={`mt-1 text-xs font-medium ${
                      isLight ? 'text-[#54504A]' : 'text-[#C9B99B]'
                    }`}
                  >
                    {block.subtitle}
                  </p>
                )}
                {block.description && (
                  <p
                    className={`mt-2.5 text-sm leading-relaxed ${
                      isLight ? 'text-[#433F3A]' : 'text-[#CFCAC0]'
                    }`}
                  >
                    {block.description}
                  </p>
                )}
              </div>

              {block.ctaText && block.ctaHref && isSafeMediaHref(block.ctaHref) && onAction && (
                <button
                  type="button"
                  onClick={() => onAction(block.ctaHref!)}
                  className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold ${
                    isLight ? 'text-[#0D0E10]' : 'text-[#C8F35B]'
                  }`}
                >
                  <span>{block.ctaText}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
