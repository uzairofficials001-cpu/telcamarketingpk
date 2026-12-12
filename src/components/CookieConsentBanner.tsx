import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import type { CookieConsentSettings } from '../shared/cmsTypes';

export function CookieConsentBanner({
  settings,
  decided,
  onAcceptAll,
  onEssentialOnly,
  onOpenPolicy,
  onOpenPrivacyPolicy,
}: {
  settings: CookieConsentSettings;
  decided: boolean;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onOpenPolicy: () => void;
  onOpenPrivacyPolicy?: () => void;
}) {
  const [revealReady, setRevealReady] = useState(false);

  // Activate smoothly within a few seconds (3.5s) after visiting the site
  useEffect(() => {
    if (!settings.enabled || decided) {
      setRevealReady(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setRevealReady(true);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [settings.enabled, decided]);

  if (!settings.enabled || decided || !revealReady) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and privacy consent"
      className="fixed bottom-20 left-4 right-4 sm:bottom-6 sm:left-1/2 sm:right-auto sm:w-full sm:max-w-lg sm:-translate-x-1/2 z-[80] rounded-2xl border border-[#2A2D32] bg-[#15171A]/96 p-4 sm:p-5 text-[#F3EFE7] shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-md animate-[fadeIn_0.28s_ease-out]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#C8F35B]">
          <Cookie className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{settings.bannerTitle || 'Your Privacy & Cookie Preferences'}</span>
        </div>
        <button
          type="button"
          onClick={onEssentialOnly}
          aria-label="Close and keep essential cookies only"
          className="rounded p-1 text-[#9C978E] transition-colors hover:text-[#F3EFE7]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[#CFCAC0]">
        {settings.bannerText}{' '}
        We use cookies responsibly to remember your preferences, measure site experience, and handle inquiries securely without selling personal data. Read our{' '}
        {onOpenPrivacyPolicy && (
          <>
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="font-semibold text-[#F3EFE7] underline underline-offset-2 transition-colors hover:text-[#C8F35B]"
            >
              Privacy Policy
            </button>
            {' & '}
          </>
        )}
        <button
          type="button"
          onClick={onOpenPolicy}
          className="font-semibold text-[#F3EFE7] underline underline-offset-2 transition-colors hover:text-[#C8F35B]"
        >
          Cookie Policy
        </button>
        .
      </p>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAcceptAll}
            className="rounded-full bg-[#C8F35B] px-4 py-1.5 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
          >
            Agree & Accept Cookies
          </button>
          <button
            type="button"
            onClick={onEssentialOnly}
            className="rounded-full border border-[#2E3238] px-4 py-1.5 text-xs font-semibold text-[#CFCAC0] transition-colors hover:border-[#C9B99B] hover:text-[#F3EFE7]"
          >
            Essential Only
          </button>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1 font-mono-num text-[10px] text-[#9C978E]">
          <ShieldCheck className="h-3 w-3 text-[#C8F35B]" aria-hidden="true" />
          <span>Data respected</span>
        </span>
      </div>
    </div>
  );
}
