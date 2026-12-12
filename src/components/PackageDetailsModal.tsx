import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  MinusCircle,
  X,
} from 'lucide-react';
import {
  PACKAGE_BUSINESS_BENEFITS,
  PACKAGE_NOT_INCLUDED,
  PricingPackageItem,
} from '../config/pakistanPricing';
import { getWhatsAppHref } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import { SocialChannelIcon } from './SocialChannelIcon';

interface PackageDetailsModalProps {
  pkg: PricingPackageItem | null;
  onClose: () => void;
  onChoosePackage: (pkg: PricingPackageItem) => void;
  whatsappNumber?: string;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}

const BEFORE_ITEMS = [
  'Campaigns without a clear objective',
  'Unclear audience selection',
  'Limited performance monitoring',
  'No structured optimization process',
];

const AFTER_ITEMS = [
  'Clearer campaign objectives',
  'More relevant audience planning',
  'Structured performance monitoring',
  'Ongoing optimization and reporting',
];

export function PackageDetailsModal({
  pkg,
  onClose,
  onChoosePackage,
  whatsappNumber,
  onTrackEvent,
}: PackageDetailsModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!pkg) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && overlayRef.current && dialogRef.current) {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: 'power2.out' }
      );
      gsap.fromTo(
        dialogRef.current,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }
      );
    }

    closeBtnRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pkg, onClose]);

  if (!pkg) return null;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pkg-modal-title"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/80 backdrop-blur-sm p-0 sm:items-center sm:p-6"
    >
      <div
        ref={dialogRef}
        className="relative flex max-h-[92svh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[#2A2D32] bg-[#0D0E10] text-[#F3EFE7] shadow-[0_32px_90px_rgba(0,0,0,0.65)]"
      >
        {/* Sticky Top Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#26292E] bg-[#0D0E10]/95 px-6 py-4 sm:px-8">
          <div className="min-w-0">
            <p className="font-mono-num text-[11px] font-semibold tracking-[0.16em] text-[#C9B99B] truncate">
              {pkg.platformLabel.toUpperCase()}
            </p>
            <h2
              id="pkg-modal-title"
              className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#F3EFE7] truncate"
            >
              {pkg.name}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close package details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#2E3238] bg-[#15171A] text-[#F3EFE7] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain px-6 py-7 sm:px-8 sm:py-8 space-y-9"
        >
          {/* A. Package Introduction */}
          <section className="rounded-2xl border border-[#26292E] bg-[#15171A] p-6 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#26292E] pb-5">
              <div>
                <span className="font-mono-num text-xs text-[#C9B99B]">
                  MONTHLY MANAGEMENT FEE
                </span>
                <p className="mt-1 font-mono-num text-2xl sm:text-3xl font-bold text-[#C8F35B]">
                  {pkg.monthlyFeeDisplay}
                </p>
                {pkg.originalCombinedFeeDisplay && (
                  <p className="mt-1 text-xs text-[#9C978E]">
                    Standard combined fee: {pkg.originalCombinedFeeDisplay}
                    {pkg.discountNote ? ` · ${pkg.discountNote}` : ''}
                  </p>
                )}
              </div>
              <div className="rounded-lg border border-[#2A2D32] bg-[#0D0E10] px-3.5 py-2 text-xs font-semibold text-[#C9B99B]">
                Management fee and advertising budget are separate
              </div>
            </div>

            <p className="mt-5 text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
              {pkg.overviewParagraph}
            </p>
            <p className="mt-4 text-xs sm:text-sm text-[#F3EFE7]">
              <span className="font-semibold text-[#C9B99B]">Designed for: </span>
              {pkg.suitableFor}
            </p>
          </section>

          {/* B. What's Included */}
          <section>
            <h3 className="font-display text-xl font-bold text-[#F3EFE7]">
              What&apos;s Included
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[#9C978E]">
              Every deliverable included in this package, explained in plain language.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {pkg.deliverables.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#22252A] bg-[#15171A] p-4"
                >
                  <div className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#F3EFE7]">{item.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#9C978E]">
                        {item.plainExplanation}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* C & D: Business Benefits + Who Should Choose */}
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#26292E] bg-[#15171A] p-6">
              <h3 className="font-display text-lg font-bold text-[#F3EFE7]">
                Practical Business Benefits
              </h3>
              <ul className="mt-4 space-y-2.5">
                {PACKAGE_BUSINESS_BENEFITS.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[#CFCAC0]"
                  >
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9B99B]"
                      aria-hidden="true"
                    />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[11px] leading-relaxed text-[#9C978E]">
                Advertising management improves structure and visibility, though no package
                guarantees a fixed number of leads or sales.
              </p>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-[#26292E] bg-[#15171A] p-6">
                <h3 className="font-display text-lg font-bold text-[#F3EFE7]">
                  Who Should Choose This Package?
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#CFCAC0]">
                  {pkg.whoShouldChooseExample}
                </p>
              </div>

              <div className="rounded-2xl border border-[#26292E] bg-[#15171A] p-6">
                <h3 className="font-display text-lg font-bold text-[#F3EFE7]">
                  Why Choose This Scope?
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#CFCAC0]">
                  {pkg.whyChooseCopy}
                </p>
              </div>
            </div>
          </section>

          {/* E. Before & After — Conceptual Process Comparison */}
          <section className="rounded-2xl border border-[#26292E] bg-[#15171A] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26292E] pb-4">
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#F3EFE7]">
                Before &amp; After — Conceptual Business Scenario
              </h3>
              <span className="font-mono-num text-[11px] text-[#C9B99B]">
                Illustrative Process Comparison · Not a Client Case Study
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-[#2A2D32] bg-[#0D0E10] p-5">
                <p className="font-mono-num text-xs font-semibold text-[#9C978E]">
                  BEFORE · UNSTRUCTURED APPROACH
                </p>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[#9C978E]">
                  {BEFORE_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#C8F35B]/40 bg-[#0D0E10] p-5">
                <p className="font-mono-num text-xs font-semibold text-[#C8F35B]">
                  AFTER · ORGANIZED MANAGEMENT
                </p>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[#F3EFE7]">
                  {AFTER_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* G. What Is Not Included */}
          <section className="rounded-2xl border border-[#2A2D32] bg-[#15171A] p-6">
            <h3 className="font-display text-lg font-bold text-[#F3EFE7]">
              What Is Not Included
            </h3>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PACKAGE_NOT_INCLUDED.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-[#CFCAC0]"
                >
                  <MinusCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C9B99B]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sticky Footer CTA Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#26292E] bg-[#0D0E10] px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[#9C978E] hover:text-[#F3EFE7] transition-colors"
          >
            Back to Packages
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={getWhatsAppHref(pkg.whatsappChooseMessage, whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                onTrackEvent?.('whatsapp_click', {
                  eventLabel: `Package Modal WhatsApp: ${pkg.name}`,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-4 py-2.5 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
            >
              <SocialChannelIcon platform="whatsapp" size="md" />
              <span>Chat on WhatsApp</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => onChoosePackage(pkg)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
            >
              <span>{pkg.ctaChooseLabel}</span>
              <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
