import { useEffect, useState } from 'react';
import { ArrowDownRight, LogIn, Menu, ShieldCheck, X } from 'lucide-react';
import type { CompanySettings, DesignSettings, NavLinkItem, SocialLinkRecord } from '../shared/cmsTypes';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import { getWhatsAppHref } from '../config/siteConfig';
import { SocialChannelIcon } from './SocialChannelIcon';
import { TelcaLogo } from './TelcaLogo';
import type { PublicVisitorUser } from './VisitorAccountModal';

interface NavbarProps {
  activeSection: string;
  isPolicyPage: boolean;
  onNavigateSection: (sectionId: string) => void;
  onNavigatePath?: (path: string) => void;
  company?: CompanySettings;
  navigation?: NavLinkItem[];
  socialLinks?: SocialLinkRecord[];
  headerLayout?: DesignSettings['headerLayout'];
  visitorUser?: PublicVisitorUser | null;
  canAccessAdmin?: boolean;
  onOpenSignIn?: () => void;
  onSignOutVisitor?: () => void;
  onTrackNavClick?: (label: string, target: string) => void;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}

const DEFAULT_NAV_ITEMS: NavLinkItem[] = [
  { id: 'home', label: 'Home', target: 'home', type: 'section', visible: true, orderIndex: 0 },
  { id: 'approach', label: 'Our Approach', target: 'approach', type: 'section', visible: true, orderIndex: 1 },
  { id: 'services', label: 'Services', target: 'services', type: 'section', visible: true, orderIndex: 2 },
  { id: 'pricing', label: 'Pricing', target: 'pricing', type: 'section', visible: true, orderIndex: 3 },
  { id: 'industries', label: 'Industries', target: 'industries', type: 'section', visible: true, orderIndex: 4 },
  { id: 'work', label: 'Our Work', target: 'work', type: 'section', visible: true, orderIndex: 5 },
  { id: 'contact', label: 'Contact', target: 'contact', type: 'section', visible: true, orderIndex: 6 },
];

export function Navbar({
  activeSection,
  isPolicyPage,
  onNavigateSection,
  onNavigatePath,
  company,
  navigation,
  socialLinks,
  headerLayout = 'standard',
  visitorUser,
  canAccessAdmin = false,
  onOpenSignIn,
  onSignOutVisitor,
  onTrackNavClick,
  onTrackEvent,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (company && company.headerVisible === false) {
    return null;
  }

  const navItems = (navigation && navigation.length > 0 ? navigation : DEFAULT_NAV_ITEMS)
    .filter((n) => n.visible)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const ctaText = company?.headerCtaText || "Let's Talk";
  const ctaTarget = company?.headerCtaTarget || 'contact';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, item: NavLinkItem) => {
    onTrackNavClick?.(item.label, item.target);
    setMobileOpen(false);
    if (item.type === 'external') return;
    e.preventDefault();
    if (item.type === 'page' && onNavigatePath) {
      onNavigatePath(item.target.startsWith('/') ? item.target : `/${item.target}`);
      return;
    }
    onNavigateSection(item.target.replace(/^#/, ''));
  };

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onTrackNavClick?.(ctaText, ctaTarget);
    setMobileOpen(false);
    if (ctaTarget.startsWith('http')) return;
    e.preventDefault();
    if (ctaTarget.startsWith('/') && onNavigatePath) {
      onNavigatePath(ctaTarget);
      return;
    }
    onNavigateSection(ctaTarget.replace(/^\/?#/, ''));
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || isPolicyPage || mobileOpen
          ? 'bg-[#0D0E10]/94 backdrop-blur-md border-b border-[#26292E]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      {company?.announcementBarEnabled && company.announcementBarText && (
        <div className="border-b border-[#C8F35B]/25 bg-[#C8F35B] px-4 py-1.5 text-center text-xs font-bold text-[#0D0E10]">
          {company.announcementBarLink ? (
            <a
              href={company.announcementBarLink}
              onClick={(e) => {
                if (company.announcementBarLink.startsWith('/#')) {
                  e.preventDefault();
                  onNavigateSection(company.announcementBarLink.replace('/#', ''));
                }
              }}
              className="underline-offset-2 hover:underline"
            >
              {company.announcementBarText}
            </a>
          ) : (
            <span>{company.announcementBarText}</span>
          )}
        </div>
      )}

      <div
        className={`mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 ${
          headerLayout === 'centered' ? 'lg:grid lg:grid-cols-12' : ''
        }`}
      >
        <a
          href="/#home"
          onClick={(e) => {
            e.preventDefault();
            setMobileOpen(false);
            onNavigateSection('home');
          }}
          aria-label={`${company?.companyName || 'Telca Marketing'} Home`}
          className={`inline-flex items-center shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8F35B] ${
            headerLayout === 'centered' ? 'lg:col-span-3' : ''
          }`}
        >
          <TelcaLogo
            tone="light"
            logoUrl={company?.logoUrl}
            brandName={company?.companyName}
            slogan={company?.slogan}
          />
        </a>

        <nav
          aria-label="Primary Navigation"
          className={`hidden lg:flex items-center gap-3.5 xl:gap-5 ${
            headerLayout === 'centered' ? 'lg:col-span-6 lg:justify-center' : ''
          }`}
        >
          {navItems.map((item) => {
            const isActive =
              !isPolicyPage && item.type === 'section' && activeSection === item.target;
            const href =
              item.type === 'external'
                ? item.target
                : item.type === 'page'
                ? item.target.startsWith('/')
                  ? item.target
                  : `/${item.target}`
                : `/#${item.target}`;
            return (
              <a
                key={item.id}
                href={href}
                target={item.type === 'external' ? '_blank' : undefined}
                rel={item.type === 'external' ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleLinkClick(e, item)}
                data-active={isActive ? 'true' : 'false'}
                className={`editorial-link py-1 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8F35B] ${
                  isActive
                    ? 'text-[#C8F35B]'
                    : 'text-[#CFCAC0] hover:text-[#F3EFE7]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div
          className={`flex items-center gap-2.5 sm:gap-3 shrink-0 ${
            headerLayout === 'centered' ? 'lg:col-span-3 lg:justify-end' : ''
          }`}
        >
          {(canAccessAdmin || visitorUser?.isAdminOwner) && onNavigatePath && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigatePath('/admin');
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C8F35B]/60 bg-[#C8F35B]/15 px-3.5 py-2 text-xs font-bold text-[#C8F35B] whitespace-nowrap shrink-0 transition-colors hover:bg-[#C8F35B] hover:text-[#0D0E10]"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Admin Panel</span>
            </button>
          )}

          {visitorUser ? (
            <button
              type="button"
              onClick={onSignOutVisitor}
              title={`Signed in as ${visitorUser.email}. Click to sign out.`}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#2E3238] bg-[#15171A]/85 px-4 py-2 text-xs font-medium text-[#CFCAC0] whitespace-nowrap shrink-0 transition-colors hover:border-[#C8F35B] hover:text-[#F3EFE7]"
            >
              <span>{visitorUser.fullName.split(' ')[0]}</span>
              <span className="text-[#7A756D]">· Sign out</span>
            </button>
          ) : (
            onOpenSignIn && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSignIn();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#2E3238] bg-[#15171A]/90 px-4 py-2 text-xs font-semibold text-[#F3EFE7] whitespace-nowrap shrink-0 transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8F35B]"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )
          )}

          <a
            href={ctaTarget.startsWith('http') || ctaTarget.startsWith('/') ? ctaTarget : `/#${ctaTarget}`}
            onClick={handleCtaClick}
            className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C8F35B] px-5 py-2 text-xs font-bold tracking-wide text-[#0D0E10] whitespace-nowrap shrink-0 transition-all duration-200 hover:bg-[#d8fa7d] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8F35B]"
          >
            <span>{ctaText}</span>
            <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#2A2D32] bg-[#15171A] text-[#F3EFE7] lg:hidden transition-colors hover:border-[#C8F35B]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#26292E] bg-[#0D0E10] lg:hidden"
        >
          <nav
            aria-label="Mobile Navigation"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 sm:px-6"
          >
            {navItems.map((item) => {
              const isActive =
                !isPolicyPage && item.type === 'section' && activeSection === item.target;
              const href =
                item.type === 'external'
                  ? item.target
                  : item.type === 'page'
                  ? item.target
                  : `/#${item.target}`;
              return (
                <a
                  key={item.id}
                  href={href}
                  onClick={(e) => handleLinkClick(e, item)}
                  className={`flex min-h-[46px] items-center justify-between border-b border-[#1E2025] px-2 py-3 text-base font-medium transition-colors ${
                    isActive ? 'text-[#C8F35B]' : 'text-[#F3EFE7] hover:text-[#C8F35B]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="font-mono-num text-xs text-[#C8F35B]">Active</span>}
                </a>
              );
            })}
            <div className="pt-4 space-y-2">
              {!visitorUser && onOpenSignIn && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSignIn();
                  }}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-5 py-3 text-sm font-semibold text-[#F3EFE7] hover:border-[#C8F35B] hover:text-[#C8F35B]"
                >
                  <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Sign In</span>
                </button>
              )}
              <a
                href={ctaTarget.startsWith('http') || ctaTarget.startsWith('/') ? ctaTarget : `/#${ctaTarget}`}
                onClick={handleCtaClick}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#C8F35B] px-5 py-3 text-sm font-bold text-[#0D0E10]"
              >
                <span>{ctaText}</span>
                <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              {(canAccessAdmin || visitorUser?.isAdminOwner) && onNavigatePath && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigatePath('/admin');
                  }}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#C8F35B]/60 bg-[#C8F35B]/15 px-5 py-3 text-sm font-bold text-[#C8F35B]"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Open Super Admin Panel</span>
                </button>
              )}
              {visitorUser && onSignOutVisitor && (
                <button
                  type="button"
                  onClick={onSignOutVisitor}
                  className="w-full py-2 text-center text-xs text-[#9C978E]"
                >
                  Signed in as {visitorUser.fullName} · Sign out
                </button>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[#1E2025] pt-3">
                <a
                  href={getWhatsAppHref(undefined, company?.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', {
                      eventLabel: 'Mobile Nav WhatsApp',
                      targetHref: company?.whatsappDisplay || '+92 337 4738403',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#26292E] px-2.5 py-1 text-[11px] font-medium text-[#CFCAC0] hover:border-[#C8F35B] hover:text-[#C8F35B]"
                >
                  <SocialChannelIcon platform="whatsapp" size="sm" />
                  <span>WhatsApp</span>
                </a>
                {socialLinks &&
                  socialLinks
                    .filter((s) => s.enabled && s.url && !/^(javascript|data|vbscript):/i.test(s.url))
                    .map((s) => (
                      <a
                        key={s.id}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          onTrackEvent?.('social_click', {
                            eventLabel: `Mobile Nav ${s.platform}`,
                            targetHref: s.url,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#26292E] px-2.5 py-1 text-[11px] font-medium text-[#CFCAC0] hover:border-[#C8F35B] hover:text-[#C8F35B]"
                      >
                        {s.showIcon !== false && (
                          <SocialChannelIcon platform={s.platform} iconKey={s.iconKey} size="sm" />
                        )}
                        <span>{s.platform}</span>
                      </a>
                    ))}
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
