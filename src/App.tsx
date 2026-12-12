import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { ApproachSection } from './components/ApproachSection';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import {
  ContactPrefill,
  ConversionContactSection,
} from './components/ConversionContactSection';
import { DifferenceAndWorkSection } from './components/DifferenceAndWorkSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { FreeAuditModal } from './components/FreeAuditModal';
import { FreeAuditSection } from './components/FreeAuditSection';
import { FreeConsultationModal } from './components/FreeConsultationModal';
import { HeroSection } from './components/HeroSection';
import { IndustriesSection } from './components/IndustriesSection';
import { Navbar } from './components/Navbar';
import { PartnershipAndPricingSection } from './components/PartnershipAndPricingSection';
import { PostPricingConsultationSection } from './components/PostPricingConsultationSection';
import { Preloader } from './components/Preloader';
import { ProblemDiagnosisSection } from './components/ProblemDiagnosisSection';
import { ServicesShowcaseSection } from './components/ServicesShowcaseSection';
import {
  type PublicVisitorUser,
  VisitorAccountModal,
} from './components/VisitorAccountModal';
import { FloatingWhatsAppWidget } from './components/FloatingWhatsAppWidget';
import { BotpressChatWidget } from './components/BotpressChatWidget';
import { ExpertHelpNudge } from './components/ExpertHelpNudge';
import { WhyMarketingMattersSection } from './components/WhyMarketingMattersSection';
import type { PricingCategory, PricingPackageItem } from './config/pakistanPricing';
import { getWhatsAppHref, siteConfig } from './config/siteConfig';
import { useAnalyticsTracker } from './hooks/useAnalyticsTracker';
import { useSeo } from './hooks/useSeo';
import { useSiteContent } from './hooks/useSiteContent';
import { CookiePolicyPage } from './pages/CookiePolicyPage';
import {
  DynamicCustomPage,
  DynamicPolicyPage,
  MaintenanceScreen,
} from './pages/DynamicCmsPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { getAdminToken } from './admin/adminApi';
import { testFirestoreConnection } from './lib/firebase';
import type { SiteSectionRecord } from './shared/cmsTypes';

const AdminApp = lazy(() => import('./admin/AdminApp'));

gsap.registerPlugin(ScrollTrigger);

const TRACKED_SECTIONS = [
  'home',
  'why-marketing',
  'problems',
  'approach',
  'services',
  'free-audit',
  'industries',
  'difference',
  'work',
  'process',
  'pricing',
  'consultation-offer',
  'faq',
  'contact',
];

const DEFAULT_SECTION_ORDER = [
  'hero',
  'why-marketing-matters',
  'problem-diagnosis',
  'approach',
  'services',
  'free-audit',
  'industries',
  'work',
  'pricing',
  'free-consultation',
  'faq',
  'contact',
];

const CONSENT_STORAGE_KEY = 'telca_cookie_consent';
const VISITOR_TOKEN_KEY = 'telca_visitor_token';

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

function isSafeClientHref(href: string): boolean {
  const clean = href.trim();
  if (!clean) return false;
  return !/^(javascript|data|vbscript|file):/i.test(clean);
}

function CustomCmsSection({
  section,
  onAction,
}: {
  section: SiteSectionRecord;
  onAction: (href: string) => void;
}) {
  const c = section.published;
  const isIvory = c.backgroundStyle === 'ivory';
  const bgClass =
    c.backgroundStyle === 'ivory'
      ? 'bg-[#F3EFE7] text-[#0D0E10] border-[#D8D0C2]'
      : c.backgroundStyle === 'charcoal'
      ? 'bg-[#15171A] text-[#F3EFE7] border-[#26292E]'
      : c.backgroundStyle === 'gradient'
      ? 'bg-gradient-to-b from-[#15171A] to-[#0D0E10] text-[#F3EFE7] border-[#26292E]'
      : 'bg-[#0D0E10] text-[#F3EFE7] border-[#26292E]';

  const cardBg = isIvory
    ? 'border-[#D8D0C2] bg-white/75 text-[#0D0E10]'
    : 'border-[#26292E] bg-[#15171A] text-[#F3EFE7]';

  return (
    <section
      id={section.slug}
      className={`border-t py-20 sm:py-24 ${bgClass}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          {c.kicker && (
            <p
              className={`font-mono-num text-xs font-semibold tracking-[0.2em] ${
                isIvory ? 'text-[#5A5347]' : 'text-[#C8F35B]'
              }`}
            >
              {c.kicker}
            </p>
          )}
          <h2
            className="headline-balance mt-3 font-display font-bold leading-[1.06]"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 3rem)' }}
          >
            {c.heading || section.title}
          </h2>
          {c.subheading && (
            <p
              className={`mt-2 text-sm font-semibold ${
                isIvory ? 'text-[#444038]' : 'text-[#C9B99B]'
              }`}
            >
              {c.subheading}
            </p>
          )}
          {c.description && (
            <p
              className={`mt-4 text-sm sm:text-base leading-relaxed ${
                isIvory ? 'text-[#3D3A34]' : 'text-[#CFCAC0]'
              }`}
            >
              {c.description}
            </p>
          )}
        </div>

        {c.imageUrl && isSafeClientHref(c.imageUrl) && (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[#26292E]">
            <img
              src={c.imageUrl}
              alt={c.heading || section.title}
              className="max-h-[420px] w-full object-cover"
              loading="lazy"
            />
          </div>
        )}

        {Array.isArray(c.blocks) && c.blocks.length > 0 && (
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {c.blocks.map((block) => (
              <article
                key={block.id}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${cardBg}`}
              >
                <div>
                  {block.badge && (
                    <p
                      className={`font-mono-num text-[11px] font-semibold tracking-[0.16em] ${
                        isIvory ? 'text-[#5A5347]' : 'text-[#C8F35B]'
                      }`}
                    >
                      {block.badge}
                    </p>
                  )}
                  <h3 className="mt-2 font-display text-lg font-bold">{block.title}</h3>
                  {block.subtitle && (
                    <p
                      className={`mt-1 text-xs font-medium ${
                        isIvory ? 'text-[#5A5347]' : 'text-[#C9B99B]'
                      }`}
                    >
                      {block.subtitle}
                    </p>
                  )}
                  {block.description && (
                    <p
                      className={`mt-3 text-sm leading-relaxed ${
                        isIvory ? 'text-[#3D3A34]' : 'text-[#CFCAC0]'
                      }`}
                    >
                      {block.description}
                    </p>
                  )}
                </div>
                {block.ctaText && block.ctaHref && isSafeClientHref(block.ctaHref) && (
                  <button
                    type="button"
                    onClick={() => onAction(block.ctaHref!)}
                    className={`mt-5 inline-flex items-center gap-1.5 text-xs font-bold ${
                      isIvory ? 'text-[#0D0E10]' : 'text-[#C8F35B]'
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

        {c.ctaText && c.ctaHref && isSafeClientHref(c.ctaHref) && (
          <div className="mt-8">
            <button
              type="button"
              onClick={() => onAction(c.ctaHref)}
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-colors ${
                isIvory
                  ? 'bg-[#0D0E10] text-[#F3EFE7] hover:bg-[#1E2025]'
                  : 'bg-[#C8F35B] text-[#0D0E10] hover:bg-[#d8fa7d]'
              }`}
            >
              <span>{c.ctaText}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => normalizePath(window.location.pathname));
  const [activeSection, setActiveSection] = useState<string>('home');
  const [pricingCategory, setPricingCategory] = useState<PricingCategory>('meta');
  const [contactPrefill, setContactPrefill] = useState<ContactPrefill>({});
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [consultationModalOpen, setConsultationModalOpen] = useState(false);
  const [visitorAuthModalOpen, setVisitorAuthModalOpen] = useState(false);
  const [visitorDialogOpen, setVisitorDialogOpen] = useState(false);
  const [botpressOpen, setBotpressOpen] = useState(false);
  const [hasTakenInquiryAction, setHasTakenInquiryAction] = useState(false);
  const [visitorUser, setVisitorUser] = useState<PublicVisitorUser | null>(null);
  const [adminSessionActive, setAdminSessionActive] = useState(false);

  useEffect(() => {
    testFirestoreConnection();
  }, []);

  useEffect(() => {
    if (auditModalOpen || consultationModalOpen) {
      setHasTakenInquiryAction(true);
    }
  }, [auditModalOpen, consultationModalOpen]);
  const [consentChoice, setConsentChoice] = useState<'all' | 'essential' | null>(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      return saved === 'all' || saved === 'essential' ? saved : null;
    } catch {
      return null;
    }
  });

  const lenisRef = useRef<Lenis | null>(null);
  const lastTrackedPathRef = useRef<string>('');
  const viewedFlagsRef = useRef<{ pricing: boolean; services: boolean }>({
    pricing: false,
    services: false,
  });

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isPreviewMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === '1';

  // Fetch live CMS state (initially without GA4 injection until consent evaluates)
  const [analyticsConsentFlag, setAnalyticsConsentFlag] = useState<boolean>(
    consentChoice === 'all'
  );
  const { site, refreshSite } = useSiteContent(analyticsConsentFlag, isAdminRoute);

  useEffect(() => {
    if (isAdminRoute) {
      setAnalyticsConsentFlag(false);
      return;
    }
    if (consentChoice === 'all') {
      setAnalyticsConsentFlag(true);
    } else if (consentChoice === 'essential') {
      setAnalyticsConsentFlag(false);
    } else if (site) {
      setAnalyticsConsentFlag(
        site.cookieConsent.enabled ? site.cookieConsent.analyticsDefaultConsent : true
      );
    }
  }, [isAdminRoute, consentChoice, site]);

  const { trackEvent: rawTrackEvent } = useAnalyticsTracker(analyticsConsentFlag && !isAdminRoute);

  const trackEvent = useCallback<typeof rawTrackEvent>(
    (eventType, opts) => {
      if (
        eventType === 'whatsapp_click' ||
        eventType === 'audit_cta_click' ||
        eventType === 'consultation_cta_click' ||
        eventType === 'form_submit'
      ) {
        setHasTakenInquiryAction(true);
      }
      rawTrackEvent(eventType, opts);
    },
    [rawTrackEvent]
  );

  const navigatePath = useCallback((to: string) => {
    const normalized = normalizePath(to);
    window.history.pushState({}, '', normalized);
    setPathname(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    let cancelled = false;
    const token = getAdminToken();
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    fetch('/api/admin/auth/status', { headers, credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) {
          setAdminSessionActive(Boolean(data?.authenticated));
        }
      })
      .catch(() => {
        if (!cancelled) setAdminSessionActive(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdminRoute, pathname]);

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const matchedPolicy = useMemo(() => {
    if (!site?.policies) return undefined;
    return site.policies.find(
      (p) => normalizePath(p.slug.startsWith('/') ? p.slug : `/${p.slug}`) === pathname
    );
  }, [site, pathname]);

  const matchedCustomPage = useMemo(() => {
    if (!site?.pages) return undefined;
    return site.pages.find((p) => {
      if (p.pageType === 'system') return false;
      const slugNorm = normalizePath(p.slug.startsWith('/') ? p.slug : `/p/${p.slug}`);
      const altNorm = normalizePath(p.slug.startsWith('/') ? p.slug : `/${p.slug}`);
      return slugNorm === pathname || altNorm === pathname;
    });
  }, [site, pathname]);

  const isStaticPolicyPage =
    pathname === '/privacy-policy' ||
    pathname === '/terms-and-conditions' ||
    pathname === '/cookie-policy';

  const isSubPage = Boolean(matchedPolicy || matchedCustomPage || isStaticPolicyPage);

  const activeSeoPage = useMemo(() => {
    if (!site?.pages) return undefined;
    return (
      matchedCustomPage ||
      site.pages.find((p) => normalizePath(p.slug) === pathname) ||
      site.pages.find((p) => p.slug === '/')
    );
  }, [site, matchedCustomPage, pathname]);

  const seoTitle = isAdminRoute
    ? `Super Admin · ${site?.company?.companyName || siteConfig.brandName}`
    : matchedPolicy
    ? `${matchedPolicy.title} · ${site?.company?.companyName || siteConfig.brandName}`
    : activeSeoPage?.seoTitle ||
      `${site?.company?.companyName || siteConfig.brandName} – ${
        site?.company?.slogan || siteConfig.slogan
      } | Meta & Google Ads Pakistan`;

  const seoDescription =
    activeSeoPage?.seoDescription ||
    'Performance marketing agency in Pakistan specializing in Meta Ads and Google Ads management. Turn advertising into meaningful business opportunities.';

  useSeo({
    title: seoTitle,
    description: seoDescription,
    path: isSubPage ? pathname : '/',
    canonicalUrl: activeSeoPage?.canonicalUrl,
    ogTitle: activeSeoPage?.ogTitle,
    ogDescription: activeSeoPage?.ogDescription,
    ogImage: activeSeoPage?.ogImage,
    noindex: activeSeoPage?.noindex,
    siteUrl: site?.seo?.siteUrl,
  });

  // Track page views on public routes
  useEffect(() => {
    if (isAdminRoute || !analyticsConsentFlag) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    trackEvent('page_view', { pagePath: pathname, eventLabel: pathname });
  }, [isAdminRoute, analyticsConsentFlag, pathname, trackEvent]);

  // Initialize Lenis smooth scrolling synced with GSAP ScrollTrigger on landing page
  useEffect(() => {
    if (isAdminRoute || isSubPage || site?.company?.maintenanceMode) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isAdminRoute, isSubPage, site?.company?.maintenanceMode]);

  // Active section & conversion visibility tracking
  useEffect(() => {
    if (isAdminRoute || isSubPage || site?.company?.maintenanceMode) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            setActiveSection(id);
            if (id === 'pricing' && !viewedFlagsRef.current.pricing) {
              viewedFlagsRef.current.pricing = true;
              trackEvent('pricing_view', { sectionId: 'pricing', eventLabel: 'Pricing Section' });
            }
            if (id === 'services' && !viewedFlagsRef.current.services) {
              viewedFlagsRef.current.services = true;
              trackEvent('service_view', { sectionId: 'services', eventLabel: 'Services Section' });
            }
          }
        });
      },
      { rootMargin: '-38% 0px -50% 0px', threshold: 0.05 }
    );

    TRACKED_SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [isAdminRoute, isSubPage, site?.company?.maintenanceMode, site?.sections, trackEvent]);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      const cleanId = sectionId.replace(/^\/?#/, '');
      if (isSubPage) {
        window.history.pushState({}, '', `/#${cleanId}`);
        setPathname('/');
        setTimeout(() => {
          const target = document.getElementById(cleanId);
          target?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
        return;
      }

      const target = document.getElementById(cleanId);
      if (!target) return;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -40 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [isSubPage]
  );

  const handleGoToPricing = useCallback(
    (category: PricingCategory) => {
      setPricingCategory(category);
      scrollToSection('pricing');
    },
    [scrollToSection]
  );

  const handleGoToContact = useCallback(
    (prefill: ContactPrefill = {}) => {
      setContactPrefill({ ...prefill, nonce: Date.now() });
      scrollToSection('contact');
    },
    [scrollToSection]
  );

  const handleChoosePackageForContact = useCallback(
    (pkg: PricingPackageItem) => {
      const mappedService: ContactPrefill['service'] =
        pkg.category === 'meta'
          ? 'Meta Ads'
          : pkg.category === 'google'
          ? 'Google Ads'
          : 'Both';

      handleGoToContact({
        service: mappedService,
        packageName: `${pkg.name} (${pkg.monthlyFeeDisplay})`,
        objectiveHint: `Selected ${pkg.name} (${pkg.monthlyFeeDisplay}). Looking to discuss next steps, campaign scope, and separate ad spend.`,
      });
    },
    [handleGoToContact]
  );

  const handleSectionActionHref = useCallback(
    (href: string) => {
      const clean = href.trim();
      if (!isSafeClientHref(clean)) return;
      if (clean === '#free-audit-modal') {
        trackEvent('audit_cta_click', { eventLabel: 'CMS Section Audit Trigger' });
        setAuditModalOpen(true);
        return;
      }
      if (clean === '#consultation' || clean === '#consultation-modal') {
        trackEvent('consultation_cta_click', { eventLabel: 'CMS Section Consultation Trigger' });
        setConsultationModalOpen(true);
        return;
      }
      if (clean.startsWith('#') || clean.startsWith('/#')) {
        scrollToSection(clean);
        return;
      }
      if (/^https?:\/\//i.test(clean)) {
        window.open(clean, '_blank', 'noopener,noreferrer');
        return;
      }
      if (clean.startsWith('/')) {
        navigatePath(clean);
      }
    },
    [navigatePath, scrollToSection, trackEvent]
  );

  const handleSignOutVisitor = useCallback(async () => {
    try {
      const token = localStorage.getItem(VISITOR_TOKEN_KEY);
      if (token) {
        await fetch('/api/public/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }
      localStorage.removeItem(VISITOR_TOKEN_KEY);
    } catch {
      // ignore
    }
    setVisitorUser(null);
  }, []);

  const handleConsentDecision = useCallback((choice: 'all' | 'essential') => {
    setConsentChoice(choice);
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // ignore
    }
  }, []);

  // Isolated /admin route (never wrapped in Preloader, MaintenanceScreen, or Visitor Popup)
  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#0D0E10] text-[#F3EFE7]">
            <div className="flex items-center gap-3 text-sm font-medium">
              <Loader2 className="h-5 w-5 animate-spin text-[#C8F35B]" />
              <span>Loading Super Admin Console...</span>
            </div>
          </div>
        }
      >
        <AdminApp
          onBackPublic={() => navigatePath('/')}
          onSiteUpdated={() => {
            refreshSite();
          }}
        />
      </Suspense>
    );
  }

  // Maintenance mode check (public visitors only; /admin stays accessible above)
  if (site?.company?.maintenanceMode && !isPreviewMode) {
    return (
      <MaintenanceScreen
        brandName={site.company.companyName || siteConfig.brandName}
        message={
          site.company.maintenanceMessage ||
          'We are performing scheduled updates. Please contact us via WhatsApp or email.'
        }
        email={site.company.email || siteConfig.email}
        whatsappDisplay={site.company.whatsappDisplay || siteConfig.whatsappDisplay}
        whatsappHref={getWhatsAppHref(undefined, site.company.whatsappNumber)}
      />
    );
  }

  const getFormConfig = (slug: string) => site?.forms?.find((f) => f.slug === slug);

  const renderPolicyOrCustomPage = () => {
    const backHome = () => navigatePath('/');
    if (matchedPolicy) {
      return <DynamicPolicyPage policy={matchedPolicy} onBackHome={backHome} />;
    }
    if (matchedCustomPage) {
      return (
        <DynamicCustomPage
          page={matchedCustomPage}
          onBackHome={backHome}
          onNavigateCta={handleSectionActionHref}
        />
      );
    }
    switch (pathname) {
      case '/privacy-policy':
        return <PrivacyPolicyPage onBackHome={backHome} />;
      case '/terms-and-conditions':
        return <TermsPage onBackHome={backHome} />;
      case '/cookie-policy':
        return <CookiePolicyPage onBackHome={backHome} />;
      default:
        return null;
    }
  };

  const renderSectionBySlug = (slug: string, sectionRecord?: SiteSectionRecord) => {
    switch (slug) {
      case 'hero':
        return (
          <HeroSection
            key="hero"
            onExploreApproach={() => scrollToSection('approach')}
            onOpenConsultation={() => setConsultationModalOpen(true)}
            onOpenAudit={() => setAuditModalOpen(true)}
            onSectionAction={handleSectionActionHref}
            cmsContent={sectionRecord?.published}
            company={site?.company}
            onTrackEvent={trackEvent}
          />
        );
      case 'why-marketing-matters':
        return (
          <WhyMarketingMattersSection
            key="why-marketing-matters"
            cmsContent={sectionRecord?.published}
            onSectionAction={handleSectionActionHref}
          />
        );
      case 'problem-diagnosis':
        return (
          <ProblemDiagnosisSection
            key="problem-diagnosis"
            onGoToContact={handleGoToContact}
            cmsContent={sectionRecord?.published}
            onSectionAction={handleSectionActionHref}
          />
        );
      case 'approach':
        return (
          <ApproachSection
            key="approach"
            cmsContent={sectionRecord?.published}
            onSectionAction={handleSectionActionHref}
          />
        );
      case 'services':
        return (
          <ServicesShowcaseSection
            key="services"
            onGoToPricing={handleGoToPricing}
            cmsContent={sectionRecord?.published}
            company={site?.company}
            onSectionAction={handleSectionActionHref}
            onTrackEvent={trackEvent}
          />
        );
      case 'free-audit':
        return (
          <FreeAuditSection
            key="free-audit"
            onOpenAudit={() => {
              trackEvent('audit_cta_click', { eventLabel: 'Free Audit Section CTA' });
              setAuditModalOpen(true);
            }}
            cmsContent={sectionRecord?.published}
            onSectionAction={handleSectionActionHref}
          />
        );
      case 'industries':
        return (
          <IndustriesSection
            key="industries"
            onSelectForContact={handleGoToContact}
            cmsContent={sectionRecord?.published}
            company={site?.company}
            onSectionAction={handleSectionActionHref}
            onTrackEvent={trackEvent}
          />
        );
      case 'work':
        return (
          <DifferenceAndWorkSection
            key="work"
            onGoToContact={handleGoToContact}
            cmsContent={sectionRecord?.published}
            company={site?.company}
            onSectionAction={handleSectionActionHref}
            onTrackEvent={trackEvent}
          />
        );
      case 'pricing':
        return (
          <PartnershipAndPricingSection
            key="pricing"
            category={pricingCategory}
            onCategoryChange={setPricingCategory}
            onChoosePackageForContact={handleChoosePackageForContact}
            onRecommenderContact={handleGoToContact}
            cmsContent={sectionRecord?.published}
            company={site?.company}
            onSectionAction={handleSectionActionHref}
            onTrackEvent={trackEvent}
          />
        );
      case 'free-consultation':
        return (
          <PostPricingConsultationSection
            key="free-consultation"
            onOpenConsultation={() => {
              trackEvent('consultation_cta_click', {
                eventLabel: 'Post-Pricing Consultation Section',
              });
              setConsultationModalOpen(true);
            }}
            cmsContent={sectionRecord?.published}
            company={site?.company}
            onSectionAction={handleSectionActionHref}
            onTrackEvent={trackEvent}
          />
        );
      case 'faq':
        return (
          <FaqSection
            key="faq"
            cmsContent={sectionRecord?.published}
            company={site?.company}
          />
        );
      case 'contact':
        return (
          <ConversionContactSection
            key="contact"
            prefill={contactPrefill}
            onNavigatePolicy={navigatePath}
            onOpenAudit={() => {
              trackEvent('audit_cta_click', { eventLabel: 'Final Dual Offer Audit' });
              setAuditModalOpen(true);
            }}
            onOpenConsultation={() => {
              trackEvent('consultation_cta_click', {
                eventLabel: 'Final Dual Offer Consultation',
              });
              setConsultationModalOpen(true);
            }}
            company={site?.company}
            formConfig={getFormConfig('contact-form') || getFormConfig('custom-inquiry-form')}
            socialLinks={site?.socialLinks}
            cmsContent={sectionRecord?.published}
            onSectionAction={handleSectionActionHref}
            onTrackEvent={trackEvent}
          />
        );
      default:
        if (!sectionRecord) return null;
        return (
          <CustomCmsSection
            key={sectionRecord.id}
            section={sectionRecord}
            onAction={handleSectionActionHref}
          />
        );
    }
  };

  const renderHomeSections = () => {
    if (site?.sections && site.sections.length > 0) {
      return [...site.sections]
        .filter((s) => (isPreviewMode ? true : s.visible))
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((s) => renderSectionBySlug(s.slug, s));
    }
    return DEFAULT_SECTION_ORDER.map((slug) => renderSectionBySlug(slug));
  };

  return (
    <div
      data-public-site="true"
      data-spacing={site?.design?.sectionSpacing || 'editorial'}
      data-motion={site?.design?.animationIntensity || 'full'}
      className="flex min-h-screen flex-col bg-[#0D0E10] text-[#F3EFE7] overflow-x-clip"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[110] focus:rounded-full focus:bg-[#C8F35B] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#0D0E10]"
      >
        Skip to main content
      </a>

      <Preloader />

      <Navbar
        activeSection={activeSection}
        isPolicyPage={isSubPage}
        onNavigateSection={scrollToSection}
        onNavigatePath={navigatePath}
        company={site?.company}
        navigation={site?.navigation}
        socialLinks={site?.socialLinks}
        headerLayout={site?.design?.headerLayout}
        visitorUser={visitorUser}
        canAccessAdmin={Boolean(adminSessionActive || visitorUser?.isAdminOwner)}
        onOpenSignIn={() => {
          trackEvent('cta_click', { eventLabel: 'Header Sign In' });
          setVisitorAuthModalOpen(true);
        }}
        onSignOutVisitor={handleSignOutVisitor}
        onTrackNavClick={(label, target) =>
          trackEvent('nav_click', { eventLabel: label, targetHref: target })
        }
        onTrackEvent={trackEvent}
      />

      <main id="main-content" className="flex-1">
        {isSubPage ? renderPolicyOrCustomPage() : renderHomeSections()}
      </main>

      <Footer
        onNavigateSection={scrollToSection}
        onNavigatePath={navigatePath}
        company={site?.company}
        socialLinks={site?.socialLinks}
        policies={site?.policies}
        footerLayout={site?.design?.footerLayout}
        onTrackEvent={trackEvent}
      />

      <FreeAuditModal
        open={auditModalOpen}
        onClose={() => setAuditModalOpen(false)}
        onNavigatePolicy={navigatePath}
        company={site?.company}
        formConfig={getFormConfig('free-audit-form')}
        onTrackEvent={trackEvent}
      />

      <FreeConsultationModal
        open={consultationModalOpen}
        onClose={() => setConsultationModalOpen(false)}
        onNavigatePolicy={navigatePath}
        company={site?.company}
        formConfig={getFormConfig('free-consultation-form')}
        onTrackEvent={trackEvent}
      />

      <VisitorAccountModal
        isAdminRoute={isAdminRoute}
        googleAuthEnabled={site?.integrations?.googleAuthEnabled ?? true}
        externalOpen={visitorAuthModalOpen}
        initialTab="signin"
        cookieBannerPending={Boolean(site?.cookieConsent?.enabled && consentChoice === null)}
        onExternalClose={() => setVisitorAuthModalOpen(false)}
        onUserChange={setVisitorUser}
        onOpenStateChange={setVisitorDialogOpen}
        onOpenAdminPortal={() => {
          setVisitorAuthModalOpen(false);
          navigatePath('/admin');
        }}
      />

      {site?.cookieConsent && (
        <CookieConsentBanner
          settings={site.cookieConsent}
          decided={consentChoice !== null}
          onAcceptAll={() => handleConsentDecision('all')}
          onEssentialOnly={() => handleConsentDecision('essential')}
          onOpenPolicy={() => navigatePath('/cookie-policy')}
          onOpenPrivacyPolicy={() => navigatePath('/privacy-policy')}
        />
      )}

      {/* Polite idle/scroll-only prompt directing unsure visitors to WhatsApp expert */}
      <ExpertHelpNudge
        company={site?.company}
        isAdminRoute={isAdminRoute}
        isSubPage={isSubPage}
        hasTakenAction={hasTakenInquiryAction}
        blockedByOtherOverlay={
          Boolean(site?.cookieConsent?.enabled && consentChoice === null) ||
          auditModalOpen ||
          consultationModalOpen ||
          visitorDialogOpen ||
          botpressOpen
        }
        onInteract={() => setHasTakenInquiryAction(true)}
        onTrackEvent={trackEvent}
      />

      {/* Bottom-Left Official Botpress AI Chatbot with Compact Panel & Soft Orbital Motion */}
      <BotpressChatWidget
        hidden={isAdminRoute}
        modalActive={auditModalOpen || consultationModalOpen || visitorDialogOpen}
        onChatOpen={() => setHasTakenInquiryAction(true)}
        onOpenStateChange={setBotpressOpen}
      />

      {/* Site-Wide Animated Floating WhatsApp Launcher */}
      <FloatingWhatsAppWidget
        company={site?.company}
        activeSection={activeSection}
        pathname={pathname}
        pricingCategory={pricingCategory}
        isModalOpen={auditModalOpen || consultationModalOpen || visitorDialogOpen}
        onInteract={() => setHasTakenInquiryAction(true)}
        onTrackEvent={trackEvent}
      />
    </div>
  );
}
