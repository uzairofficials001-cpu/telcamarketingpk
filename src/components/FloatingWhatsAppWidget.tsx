import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import type { PricingCategory } from '../config/pakistanPricing';
import { getWhatsAppHref, siteConfig } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type { CompanySettings } from '../shared/cmsTypes';
import { SocialChannelIcon } from './SocialChannelIcon';

interface FloatingWhatsAppWidgetProps {
  company?: CompanySettings;
  activeSection: string;
  pathname: string;
  pricingCategory: PricingCategory;
  isModalOpen?: boolean;
  onInteract?: () => void;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string; sectionId?: string }
  ) => void;
}

const PRICING_CATEGORY_LABEL: Record<PricingCategory, string> = {
  meta: 'Meta Ads (PKR)',
  google: 'Google Ads (PKR)',
  bundle: 'Meta + Google Bundle (10% Off)',
};

function getWhatsAppPrefill(
  activeSection: string,
  pathname: string,
  pricingCategory: PricingCategory,
  brandName: string
): string {
  if (pathname !== '/' && pathname !== '') {
    return `Hi ${brandName}! I was browsing your website (${pathname}) and had a quick question about your advertising services.`;
  }

  switch (activeSection) {
    case 'services':
      return `Hi ${brandName}! I'm exploring your Meta Ads & Google Ads services and want guidance on which platform fits my business.`;
    case 'free-audit':
      return `Hi ${brandName}! I'd like a Free Business Audit of my website/social page and current ad setup.`;
    case 'industries':
      return `Hi ${brandName}! I saw your industry strategies and want to discuss Meta or Google Ads for my business sector.`;
    case 'difference':
    case 'work':
    case 'process':
      return `Hi ${brandName}! I reviewed your strategy blueprint & process and want to discuss a plan for my business.`;
    case 'pricing': {
      const catLabel = PRICING_CATEGORY_LABEL[pricingCategory];
      return `Hi ${brandName}! I'm reviewing your ${catLabel} pricing packages and would like help choosing the right scope.`;
    }
    case 'consultation-offer':
    case 'faq':
    case 'contact':
      return `Hi ${brandName}! I'd like to discuss advertising options for my business directly on WhatsApp.`;
    default:
      return siteConfig.defaultWhatsappMessage;
  }
}

export function FloatingWhatsAppWidget({
  company,
  activeSection,
  pathname,
  pricingCategory,
  isModalOpen = false,
  onInteract,
  onTrackEvent,
}: FloatingWhatsAppWidgetProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLAnchorElement>(null);
  const orbitRef = useRef<SVGCircleElement>(null);

  const brandName = company?.companyName || siteConfig.brandName;
  const whatsappNumber = company?.whatsappNumber || siteConfig.whatsappNumber;
  const whatsappDisplay = company?.whatsappDisplay || siteConfig.whatsappDisplay;

  const prefillMessage = useMemo(
    () => getWhatsAppPrefill(activeSection, pathname, pricingCategory, brandName),
    [activeSection, pathname, pricingCategory, brandName]
  );

  const whatsappHref = useMemo(
    () => getWhatsAppHref(prefillMessage, whatsappNumber),
    [prefillMessage, whatsappNumber]
  );

  // Smooth entrance + orbital ring rotation + desktop magnetic micro-physics
  useEffect(() => {
    const root = rootRef.current;
    const btn = buttonRef.current;
    if (!root || !btn || typeof window === 'undefined') return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;

    const ctx = gsap.context(() => {
      if (!reduced) {
        gsap.fromTo(
          root,
          { y: 24, scale: 0.9, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.65,
            delay: 0.45,
            ease: 'power3.out',
          }
        );

        if (orbitRef.current) {
          gsap.to(orbitRef.current, {
            rotation: 360,
            transformOrigin: 'center center',
            duration: 14,
            repeat: -1,
            ease: 'none',
          });
        }
      }
    }, rootRef);

    let cleanupMagnetic: (() => void) | undefined;
    if (!reduced && !coarse) {
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.32, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.32, ease: 'power3.out' });

      const onMove = (e: MouseEvent) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
        xTo(Math.max(-6, Math.min(6, dx)));
        yTo(Math.max(-5, Math.min(5, dy)));
      };

      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      btn.addEventListener('mousemove', onMove);
      btn.addEventListener('mouseleave', onLeave);
      cleanupMagnetic = () => {
        btn.removeEventListener('mousemove', onMove);
        btn.removeEventListener('mouseleave', onLeave);
      };
    }

    return () => {
      ctx.revert();
      cleanupMagnetic?.();
    };
  }, []);

  const handleTrackClick = () => {
    onInteract?.();
    onTrackEvent?.('whatsapp_click', {
      eventLabel: `Floating WhatsApp (Launcher): ${activeSection || pathname}`,
      targetHref: whatsappDisplay,
      sectionId: activeSection,
    });
  };

  return (
    <div
      ref={rootRef}
      className={`group/wa fixed right-4 bottom-14 sm:right-6 sm:bottom-16 z-40 transition-opacity duration-200 ${
        isModalOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Sleek minimal hover tooltip (never blocks direct click) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[calc(100%+10px)] right-0 flex items-center gap-2 whitespace-nowrap rounded-full border border-[#2E3238] bg-[#0D0E10]/95 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#F3EFE7] shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur-md translate-y-1.5 opacity-0 transition-all duration-200 ease-out group-hover/wa:translate-y-0 group-hover/wa:opacity-100 group-focus-within/wa:translate-y-0 group-focus-within/wa:opacity-100"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#25D366] shadow-[0_0_8px_#25D366]" />
        <span>Chat on WhatsApp</span>
      </div>

      {/* Main Floating WhatsApp Logo Button with Orbital Ring & Expanding Ripple Motion */}
      <a
        ref={buttonRef}
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleTrackClick}
        aria-label={`Chat with ${brandName} on WhatsApp (${whatsappDisplay})`}
        className="group relative inline-flex h-[52px] w-[52px] sm:h-14 sm:w-14 items-center justify-center rounded-full border border-[#C8F35B]/55 bg-[#0D0E10]/95 shadow-[0_14px_38px_rgba(0,0,0,0.48)] backdrop-blur-md transition-[transform,border-color,box-shadow] duration-200 ease-out hover:scale-105 hover:border-[#C8F35B] hover:shadow-[0_18px_46px_rgba(200,243,91,0.22)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8F35B]"
      >
        {/* Compositor-only soft expanding signal waves */}
        <span
          aria-hidden="true"
          className="wa-wave-ring pointer-events-none absolute inset-0 rounded-full border border-[#C8F35B]/50"
        />
        <span
          aria-hidden="true"
          className="wa-wave-ring-delayed pointer-events-none absolute inset-0 rounded-full border border-[#25D366]/40"
        />

        {/* Rotating geometric SVG orbital ring */}
        <svg
          viewBox="0 0 56 56"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle
            ref={orbitRef}
            cx="28"
            cy="28"
            r="25"
            stroke="#C8F35B"
            strokeWidth="1.5"
            strokeDasharray="12 7 4 7"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
        </svg>

        {/* Centered WhatsApp Logo Only */}
        <SocialChannelIcon
          platform="whatsapp"
          size="lg"
          className="relative z-10 transition-transform duration-200 group-hover:scale-110"
        />
      </a>
    </div>
  );
}
