import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, Sparkles, X } from 'lucide-react';
import { getWhatsAppHref, siteConfig } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings } from '../shared/cmsTypes';
import { SocialChannelIcon } from './SocialChannelIcon';

const DISMISSED_KEY = 'telca_expert_nudge_dismissed';
const REQUIRED_ACTIVE_SECONDS = 75;

interface ExpertHelpNudgeProps {
  company?: CompanySettings;
  isAdminRoute: boolean;
  isSubPage: boolean;
  hasTakenAction: boolean;
  blockedByOtherOverlay: boolean;
  onInteract: () => void;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string; sectionId?: string }
  ) => void;
}

export function ExpertHelpNudge({
  company,
  isAdminRoute,
  isSubPage,
  hasTakenAction,
  blockedByOtherOverlay,
  onInteract,
  onTrackEvent,
}: ExpertHelpNudgeProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [hasScrolledEnough, setHasScrolledEnough] = useState(false);
  const [activeSeconds, setActiveSeconds] = useState(0);

  const cardRef = useRef<HTMLDivElement>(null);
  const scrollEventsRef = useRef(0);

  const brandName = company?.companyName || siteConfig.brandName;
  const whatsappNumber = company?.whatsappNumber || siteConfig.whatsappNumber;
  const whatsappDisplay = company?.whatsappDisplay || siteConfig.whatsappDisplay;

  const whatsappHref = useMemo(
    () =>
      getWhatsAppHref(
        `Hi ${brandName}! I was browsing your website and would like to discuss which marketing plan fits my business.`,
        whatsappNumber
      ),
    [brandName, whatsappNumber]
  );

  // Track genuine scroll exploration on the public landing page
  useEffect(() => {
    if (isAdminRoute || isSubPage || dismissed || hasTakenAction || hasScrolledEnough) return;

    const handleScroll = () => {
      scrollEventsRef.current += 1;
      if (window.scrollY > 360 || scrollEventsRef.current >= 3) {
        setHasScrolledEnough(true);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isAdminRoute, isSubPage, dismissed, hasTakenAction, hasScrolledEnough]);

  // Count active browsing seconds while user stays on page without converting/acting
  useEffect(() => {
    if (isAdminRoute || isSubPage || dismissed || hasTakenAction || visible) return;

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setActiveSeconds((prev) => (prev < REQUIRED_ACTIVE_SECONDS ? prev + 1 : prev));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isAdminRoute, isSubPage, dismissed, hasTakenAction, visible]);

  // Reveal polite expert WhatsApp window only after spending time & scrolling with no action taken
  useEffect(() => {
    if (
      visible ||
      dismissed ||
      hasTakenAction ||
      isAdminRoute ||
      isSubPage ||
      blockedByOtherOverlay
    ) {
      return;
    }

    if (activeSeconds >= REQUIRED_ACTIVE_SECONDS && hasScrolledEnough) {
      if (document.querySelector('[role="dialog"]')) return;
      setVisible(true);
    }
  }, [
    visible,
    dismissed,
    hasTakenAction,
    isAdminRoute,
    isSubPage,
    blockedByOtherOverlay,
    activeSeconds,
    hasScrolledEnough,
  ]);

  // Smooth GSAP pop-in
  useEffect(() => {
    const el = cardRef.current;
    if (!el || !visible || blockedByOtherOverlay) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    gsap.fromTo(
      el,
      { y: 18, scale: 0.96, opacity: 0 },
      { y: 0, scale: 1, opacity: 1, duration: 0.34, ease: 'power3.out' }
    );
  }, [visible, blockedByOtherOverlay]);

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleWhatsAppRedirect = () => {
    onInteract();
    onTrackEvent?.('whatsapp_click', {
      eventLabel: 'Expert Idle/Scroll WhatsApp Prompt',
      targetHref: whatsappDisplay,
      sectionId: 'expert-help-nudge',
    });
    handleDismiss();
  };

  if (
    !visible ||
    dismissed ||
    hasTakenAction ||
    isAdminRoute ||
    isSubPage ||
    blockedByOtherOverlay
  ) {
    return null;
  }

  return (
    <div
      ref={cardRef}
      role="region"
      aria-label="Marketing expert assistance"
      className="fixed bottom-24 left-4 right-4 sm:bottom-8 sm:left-1/2 sm:right-auto sm:w-full sm:max-w-md sm:-translate-x-1/2 z-[65] rounded-2xl border border-[#2E3238] bg-[#0D0E10]/96 p-5 text-[#F3EFE7] shadow-[0_24px_70px_rgba(0,0,0,0.72)] backdrop-blur-md"
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss marketing expert prompt"
        className="absolute right-3.5 top-3.5 rounded-full border border-[#2A2D32] p-1 text-[#9C978E] transition-colors hover:border-[#C8F35B] hover:text-[#F3EFE7]"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="flex items-center gap-2 font-mono-num text-[10px] font-semibold tracking-[0.16em] text-[#C8F35B]">
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>QUICK GUIDANCE · {brandName.toUpperCase()}</span>
      </div>

      <h3 className="mt-2 pr-6 font-display text-lg font-bold leading-snug text-[#F3EFE7]">
        Not sure about your marketing? Let&apos;s discuss with our expert.
      </h3>

      <p className="mt-1.5 text-xs leading-relaxed text-[#CFCAC0]">
        Still deciding between Meta Ads, Google Ads, or a monthly PKR plan? Message our strategist directly on WhatsApp so none of your questions go unanswered.
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsAppRedirect}
          className="group inline-flex min-h-[44px] flex-1 items-center justify-center gap-2.5 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs font-bold text-[#0D0E10] transition-all hover:bg-[#d8fa7d] active:scale-[0.98]"
        >
          <SocialChannelIcon
            platform="whatsapp"
            size="sm"
            className="ring-1 ring-[#0D0E10]/20"
          />
          <span>Discuss on WhatsApp</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </a>

        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-full border border-[#2A2D32] px-4 py-2.5 text-xs font-medium text-[#9C978E] transition-colors hover:border-[#C9B99B] hover:text-[#F3EFE7]"
        >
          Keep Browsing
        </button>
      </div>
    </div>
  );
}
