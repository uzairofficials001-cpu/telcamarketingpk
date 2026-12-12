import { ArrowUpRight, Mail } from 'lucide-react';
import { getWhatsAppHref, siteConfig } from '../config/siteConfig';
import type { PublicEventType } from '../hooks/useAnalyticsTracker';
import type {
  CompanySettings,
  DesignSettings,
  PolicyRecord,
  SocialLinkRecord,
} from '../shared/cmsTypes';
import { SocialChannelIcon } from './SocialChannelIcon';
import { TelcaLogo } from './TelcaLogo';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
  onNavigatePath: (path: string) => void;
  company?: CompanySettings;
  socialLinks?: SocialLinkRecord[];
  policies?: PolicyRecord[];
  footerLayout?: DesignSettings['footerLayout'];
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}

export function Footer({
  onNavigateSection,
  onNavigatePath,
  company,
  socialLinks,
  policies,
  footerLayout = 'multi-column',
  onTrackEvent,
}: FooterProps) {
  if (company && company.footerVisible === false) {
    return null;
  }

  const email = company?.email || siteConfig.email;
  const whatsappNumber = company?.whatsappNumber || siteConfig.whatsappNumber;
  const whatsappDisplay = company?.whatsappDisplay || siteConfig.whatsappDisplay;
  const footerSummary =
    company?.footerText ||
    'A performance marketing agency serving businesses in Pakistan exclusively through strategic Meta Ads and Google Ads management.';
  const copyright =
    company?.copyrightText ||
    `© ${new Date().getFullYear()} ${company?.companyName || siteConfig.brandName}. ${
      company?.slogan || siteConfig.slogan
    }.`;

  const policyLinks =
    policies && policies.length > 0
      ? policies.map((p) => ({
          path: p.slug.startsWith('/') ? p.slug : `/${p.slug}`,
          label: p.title,
        }))
      : [
          { path: '/privacy-policy', label: 'Privacy Policy' },
          { path: '/terms-and-conditions', label: 'Terms & Conditions' },
          { path: '/cookie-policy', label: 'Cookie Policy' },
        ];

  const activeSocials = (socialLinks || []).filter(
    (s) => s.enabled && s.url && !/^(javascript|data|vbscript):/i.test(s.url)
  );

  if (footerLayout === 'minimal') {
    return (
      <footer className="border-t border-[#26292E] bg-[#0D0E10] text-[#F3EFE7]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <a
                href="/#home"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection('home');
                }}
                aria-label={`${company?.companyName || 'Telca Marketing'} Home`}
                className="inline-flex rounded-md"
              >
                <TelcaLogo
                  tone="light"
                  showTagline
                  logoUrl={company?.logoUrl}
                  brandName={company?.companyName}
                  slogan={company?.slogan}
                />
              </a>
              <p className="text-xs text-[#C9B99B]">
                Management fee and advertising budget are separate.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#CFCAC0]">
              {['services', 'pricing', 'contact'].map((sec) => (
                <a
                  key={sec}
                  href={`/#${sec}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection(sec);
                  }}
                  className="capitalize hover:text-[#C8F35B]"
                >
                  {sec}
                </a>
              ))}
              <a
                href={getWhatsAppHref(undefined, whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', {
                    eventLabel: 'Minimal Footer WhatsApp',
                    targetHref: whatsappDisplay,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2E3238] px-3 py-1.5 font-semibold text-[#C8F35B]"
              >
                <SocialChannelIcon platform="whatsapp" size="sm" />
                <span>{whatsappDisplay}</span>
              </a>
              <a
                href={`mailto:${email}`}
                onClick={() =>
                  onTrackEvent?.('email_click', { eventLabel: 'Minimal Footer Email', targetHref: email })
                }
                className="hover:text-[#F3EFE7]"
              >
                {email}
              </a>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-[#26292E] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#7A756D]">{copyright}</p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#9C978E]">
              <a
                href={getWhatsAppHref(undefined, whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', {
                    eventLabel: 'Minimal Footer Social WhatsApp',
                    targetHref: whatsappDisplay,
                  })
                }
                aria-label="WhatsApp"
                className="inline-flex items-center gap-1.5 hover:text-[#C8F35B]"
              >
                <SocialChannelIcon platform="whatsapp" size="sm" />
                <span>WhatsApp</span>
              </a>
              {activeSocials.map((s) => (
                <a
                  key={s.id}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('social_click', { eventLabel: s.platform, targetHref: s.url })
                  }
                  className="inline-flex items-center gap-1.5 hover:text-[#C8F35B]"
                >
                  {s.showIcon !== false && (
                    <SocialChannelIcon platform={s.platform} iconKey={s.iconKey} size="sm" />
                  )}
                  <span>{s.platform}</span>
                </a>
              ))}
              {policyLinks.map((pol) => (
                <a
                  key={pol.path}
                  href={pol.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(pol.path);
                  }}
                  className="hover:text-[#F3EFE7]"
                >
                  {pol.label}
                </a>
              ))}
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/admin');
                }}
                className="text-[#C9B99B] hover:text-[#C8F35B]"
              >
                Admin Portal
              </a>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-[#26292E] bg-[#0D0E10] text-[#F3EFE7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <a
              href="/#home"
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection('home');
              }}
              aria-label={`${company?.companyName || 'Telca Marketing'} Home`}
              className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8F35B]"
            >
              <TelcaLogo
                tone="light"
                showTagline
                logoUrl={company?.logoUrl}
                brandName={company?.companyName}
                slogan={company?.slogan}
              />
            </a>
            <p className="max-w-sm text-sm leading-relaxed text-[#9C978E]">{footerSummary}</p>
            <p className="max-w-sm text-xs leading-relaxed text-[#C9B99B]">
              Management fee and advertising budget are separate. Your ad spend is paid directly
              towards Meta or Google.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={getWhatsAppHref(undefined, whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', {
                    eventLabel: 'Footer Social Row WhatsApp',
                    targetHref: whatsappDisplay,
                  })
                }
                aria-label="WhatsApp"
                className="inline-flex items-center gap-2 rounded-lg border border-[#26292E] bg-[#15171A] px-3 py-1.5 text-xs font-medium text-[#CFCAC0] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
              >
                <SocialChannelIcon platform="whatsapp" size="sm" />
                <span>WhatsApp</span>
              </a>
              {activeSocials.map((s) => (
                <a
                  key={s.id}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('social_click', {
                      eventLabel: s.platform,
                      targetHref: s.url,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-[#26292E] bg-[#15171A] px-3 py-1.5 text-xs font-medium text-[#CFCAC0] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
                >
                  {s.showIcon !== false && (
                    <SocialChannelIcon platform={s.platform} iconKey={s.iconKey} size="sm" />
                  )}
                  <span>{s.platform}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="font-mono-num text-xs font-semibold tracking-wider text-[#C9B99B]">
              NAVIGATE
            </p>
            <ul className="space-y-2.5 text-sm text-[#CFCAC0]">
              {[
                { id: 'home', label: 'Home' },
                { id: 'approach', label: 'Our Approach' },
                { id: 'services', label: 'Services' },
                { id: 'pricing', label: 'Pricing' },
                { id: 'industries', label: 'Industries' },
                { id: 'work', label: 'Our Work' },
                { id: 'contact', label: 'Contact' },
              ].map((link) => (
                <li key={link.id}>
                  <a
                    href={`/#${link.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(link.id);
                    }}
                    className="hover:text-[#C8F35B] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="font-mono-num text-xs font-semibold tracking-wider text-[#C9B99B]">
              SERVICES &amp; PRICING
            </p>
            <ul className="space-y-2.5 text-sm text-[#CFCAC0]">
              <li>
                <a
                  href="/#services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('services');
                  }}
                  className="hover:text-[#C8F35B] transition-colors"
                >
                  Meta Ads Management
                </a>
              </li>
              <li>
                <a
                  href="/#services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('services');
                  }}
                  className="hover:text-[#C8F35B] transition-colors"
                >
                  Google Ads Management
                </a>
              </li>
              <li>
                <a
                  href="/#pricing"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('pricing');
                  }}
                  className="hover:text-[#C8F35B] transition-colors"
                >
                  Packages &amp; Bundles
                </a>
              </li>
              <li>
                <a
                  href="/#faq"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('faq');
                  }}
                  className="hover:text-[#C8F35B] transition-colors"
                >
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3.5">
            <p className="font-mono-num text-xs font-semibold tracking-wider text-[#C9B99B]">
              DIRECT CHANNELS
            </p>
            <div>
              <a
                href="/#contact"
                onClick={(e) => {
                  e.preventDefault();
                  onTrackEvent?.('cta_click', { eventLabel: 'Footer Consultation Form' });
                  onNavigateSection('contact');
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
              >
                <span>Open Consultation Form</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div>
              <a
                href={getWhatsAppHref(undefined, whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', {
                    eventLabel: 'Footer WhatsApp',
                    targetHref: whatsappDisplay,
                  })
                }
                className="inline-flex items-center gap-2 rounded-full border border-[#2E3238] px-4 py-2 text-xs font-semibold text-[#F3EFE7] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
              >
                <SocialChannelIcon platform="whatsapp" size="sm" />
                <span>WhatsApp {whatsappDisplay}</span>
              </a>
            </div>
            <div>
              <a
                href={`mailto:${email}`}
                onClick={() =>
                  onTrackEvent?.('email_click', {
                    eventLabel: 'Footer Email',
                    targetHref: email,
                  })
                }
                className="inline-flex items-center gap-2 text-xs text-[#CFCAC0] hover:text-[#F3EFE7] transition-colors break-all"
              >
                <Mail className="h-3.5 w-3.5 text-[#C9B99B] shrink-0" aria-hidden="true" />
                <span>{email}</span>
              </a>
            </div>
            {company?.address && (
              <p className="text-[11px] text-[#7A756D]">{company.address}</p>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[#26292E] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#7A756D]">{copyright}</p>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#9C978E]">
            {policyLinks.map((pol) => (
              <a
                key={pol.path}
                href={pol.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath(pol.path);
                }}
                className="hover:text-[#F3EFE7] transition-colors"
              >
                {pol.label}
              </a>
            ))}
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/admin');
              }}
              className="text-[#C9B99B] hover:text-[#C8F35B] transition-colors"
            >
              Admin Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
