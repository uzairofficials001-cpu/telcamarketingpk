import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AlertCircle,
  ArrowUpRight,
  CalendarCheck2,
  CheckCircle2,
  FileSearch,
  Info,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import { getWhatsAppHref, siteConfig } from '../config/siteConfig';
import { getAttributionMeta, type PublicEventType } from '../hooks/useAnalyticsTracker';
import { saveInquiryToFirestore } from '../lib/firestoreDataset';
import type {
  CompanySettings,
  FormConfigRecord,
  SiteSectionContent,
  SocialLinkRecord,
} from '../shared/cmsTypes';
import {
  DynamicExtraFields,
  getCustomFieldsForForm,
  validateCustomFormFields,
} from './DynamicExtraFields';
import { MagneticButton } from './MagneticButton';
import { SectionCmsExtras } from './SectionCmsExtras';
import { SocialChannelIcon } from './SocialChannelIcon';

gsap.registerPlugin(ScrollTrigger);

export interface ContactPrefill {
  service?: 'Meta Ads' | 'Google Ads' | 'Both' | 'Not Sure';
  industry?: string;
  packageName?: string;
  objectiveHint?: string;
  nonce?: number;
}

const SERVICE_OPTIONS = ['Meta Ads', 'Google Ads', 'Both', 'Not Sure'] as const;

const CONSULTATION_WHATSAPP_PREFILL =
  "Hi Telca Marketing! I'd like a free consultation to discuss my business and advertising requirements.";

interface QuickFormState {
  fullName: string;
  businessName: string;
  industry: string;
  city: string;
  service: string;
  objective: string;
  phone: string;
  privacyConsent: boolean;
  websiteTrap: string;
}

export function ConversionContactSection({
  prefill,
  onNavigatePolicy,
  onOpenAudit,
  onOpenConsultation,
  company,
  formConfig,
  socialLinks,
  cmsContent,
  onSectionAction,
  onTrackEvent,
}: {
  prefill?: ContactPrefill;
  onNavigatePolicy: (path: string) => void;
  onOpenAudit: () => void;
  onOpenConsultation: () => void;
  company?: CompanySettings;
  formConfig?: FormConfigRecord;
  socialLinks?: SocialLinkRecord[];
  cmsContent?: SiteSectionContent;
  onSectionAction?: (href: string) => void;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}) {
  const formLoadedAtRef = useRef<number>(Date.now());
  const lastSubmittedRef = useRef<string>('');
  const formRef = useRef<HTMLFormElement>(null);
  const offersRowRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef<boolean>(false);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});

  const customFields = getCustomFieldsForForm(formConfig, [
    'fullName',
    'businessName',
    'industry',
    'city',
    'service',
    'objective',
    'phone',
    'message',
  ]);

  const [form, setForm] = useState<QuickFormState>({
    fullName: '',
    businessName: '',
    industry: '',
    city: '',
    service: 'Meta Ads',
    objective: '',
    phone: '',
    privacyConsent: false,
    websiteTrap: '',
  });

  const [selectedContextBanner, setSelectedContextBanner] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{ referenceId: string } | null>(null);

  useEffect(() => {
    const row = offersRowRef.current;
    if (!row) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const cards = row.querySelectorAll('.final-offer-card');
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.14,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }

      const sweep = row.querySelector('.final-audit-sweep');
      if (sweep) {
        gsap.fromTo(
          sweep,
          { xPercent: -120 },
          {
            xPercent: 140,
            duration: 1.4,
            delay: 0.3,
            ease: 'power2.inOut',
            scrollTrigger: {
              trigger: row,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }
    }, offersRowRef);

    return () => ctx.revert();
  }, []);

  // Sync incoming prefill when user clicks Custom Requirements, Explore, or Industry CTA
  useEffect(() => {
    if (!prefill || !prefill.nonce) return;

    setConfirmation(null);
    setSubmitError('');

    setForm((prev) => ({
      ...prev,
      service: prefill.service ?? prev.service,
      industry: prefill.industry ?? prev.industry,
      objective:
        prefill.objectiveHint ??
        (prefill.packageName
          ? `Interested in ${prefill.packageName}. Looking to discuss scope and starting steps.`
          : prev.objective),
    }));

    if (prefill.packageName) {
      setSelectedContextBanner(`Selected Plan: ${prefill.packageName}`);
    } else if (prefill.industry) {
      setSelectedContextBanner(`Inquiry Focus: ${prefill.industry}`);
    } else if (prefill.service) {
      setSelectedContextBanner(`Interested Service: ${prefill.service}`);
    }
  }, [prefill]);

  const updateField = <K extends keyof QuickFormState>(key: K, val: QuickFormState[K]) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onTrackEvent?.('form_start', { eventLabel: 'Contact Qualification Form' });
    }
    setForm((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validate = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (form.fullName.trim().length < 2) errors.fullName = 'Please enter your name.';
    if (form.businessName.trim().length < 2)
      errors.businessName = 'Please enter your business name.';
    if (form.industry.trim().length < 2) errors.industry = 'Please enter your industry.';
    if (form.city.trim().length < 2) errors.city = 'Please enter your city in Pakistan.';
    if (form.objective.trim().length < 5)
      errors.objective = 'Please share your main marketing objective.';
    const cleanPhone = form.phone.replace(/[\s\-()]/g, '');
    if (!/^\+?[0-9]{7,18}$/.test(cleanPhone))
      errors.phone = 'Enter a valid WhatsApp number (e.g. +92 337 4738403).';
    if (!form.privacyConsent)
      errors.privacyConsent = 'Please confirm consent to submit this inquiry.';
    Object.assign(errors, validateCustomFormFields(customFields, extraValues));
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError('');
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const fingerprint = `${form.phone.trim()}|${form.businessName.trim()}|${form.service}|${form.objective.trim()}`;
    if (lastSubmittedRef.current === fingerprint) {
      setSubmitError(
        'This inquiry has already been submitted. You can also continue directly on WhatsApp.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const attr = getAttributionMeta();
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          businessName: form.businessName.trim(),
          industry: form.industry.trim(),
          city: form.city.trim(),
          service: form.service,
          objective: form.objective.trim(),
          phone: form.phone.trim(),
          privacyConsent: form.privacyConsent,
          websiteTrap: form.websiteTrap,
          formLoadedAt: formLoadedAtRef.current,
          extraFields: extraValues,
          ...attr,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fieldErrors && typeof data.fieldErrors === 'object') {
          setFieldErrors(data.fieldErrors);
        }
        setSubmitError(
          data.error || 'Could not submit inquiry. Please message us directly on WhatsApp.'
        );
        return;
      }

      onTrackEvent?.('form_submit', { eventLabel: 'Contact Qualification Form' });
      startedRef.current = false;
      lastSubmittedRef.current = fingerprint;
      const refId = data.referenceId || 'RECEIVED';
      saveInquiryToFirestore({
        referenceId: refId,
        sourceType: 'contact_form',
        formSlug: 'contact-form',
        fullName: form.fullName.trim(),
        businessName: form.businessName.trim(),
        phoneNumber: form.phone.trim(),
        industry: form.industry.trim(),
        city: form.city.trim(),
        service: form.service,
        message: form.objective.trim(),
        landingPage: attr.landingPage,
        utmSource: attr.utmSource,
        utmMedium: attr.utmMedium,
        utmCampaign: attr.utmCampaign,
      }).catch(() => {});
      setConfirmation({ referenceId: refId });
    } catch {
      setSubmitError(
        'Network error while submitting. Please continue directly via WhatsApp (+92 337 4738403).'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappNumber = company?.whatsappNumber || siteConfig.whatsappNumber;
  const whatsappDisplay = company?.whatsappDisplay || siteConfig.whatsappDisplay;
  const businessEmail = company?.email || siteConfig.email;

  const customWhatsappLink = getWhatsAppHref(
    form.businessName.trim() || selectedContextBanner
      ? `Hi Telca Marketing! ${selectedContextBanner ? `(${selectedContextBanner}) ` : ''}I'm ${form.fullName.trim() || 'reaching out'}${form.businessName.trim() ? ` from ${form.businessName.trim()}` : ''}${form.city.trim() ? ` in ${form.city.trim()}` : ''}. I'd like to discuss ${form.service} for my business.`
      : undefined,
    whatsappNumber
  );

  return (
    <section
      id="contact"
      className="border-t border-[#26292E] bg-[#15171A] py-20 sm:py-28 text-[#F3EFE7]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* SIDE-BY-SIDE DUAL OFFER SHOWCASE: FREE BUSINESS AUDIT vs FREE CONSULTATION */}
        <div
          ref={offersRowRef}
          className="mb-16 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch"
        >
          {/* Offer 01 — FREE BUSINESS AUDIT */}
          <article className="final-offer-card flex flex-col justify-between rounded-3xl border border-[#C8F35B]/55 bg-[#0D0E10] p-7 sm:p-9 shadow-[0_24px_65px_rgba(0,0,0,0.35)]">
            <div>
              <div className="relative inline-flex items-center gap-2 overflow-hidden rounded-lg border border-[#C8F35B]/50 bg-[#15171A] px-3.5 py-1.5">
                <span
                  aria-hidden="true"
                  className="final-audit-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#C8F35B]/30 to-transparent skew-x-[-20deg]"
                />
                <FileSearch className="relative z-10 h-4 w-4 text-[#C8F35B]" aria-hidden="true" />
                <span className="relative z-10 font-mono-num text-xs font-bold tracking-[0.18em] text-[#C8F35B]">
                  FREE BUSINESS AUDIT
                </span>
              </div>

              <h2
                className="headline-balance mt-5 font-display font-bold leading-[1.04] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)' }}
              >
                Find Out What&apos;s Holding Your Marketing Back.
              </h2>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
                Already advertising your business? Let us review your online presence and identify
                potential opportunities to improve your advertising approach.
              </p>

              <ul className="mt-5 space-y-2 border-t border-[#26292E] pt-5 text-xs text-[#9C978E]">
                <li>· Reviews website/social presence, ad platform fit &amp; messaging clarity</li>
                <li>· Dedicated 10-field Audit Request Form with clear follow-up</li>
              </ul>
            </div>

            <div className="mt-7 pt-2">
              <MagneticButton
                onClick={onOpenAudit}
                className="group inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-[#C8F35B] px-7 py-3.5 text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
              >
                <span>Claim Your Free Audit</span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </MagneticButton>
            </div>
          </article>

          {/* Offer 02 — FREE CONSULTATION */}
          <article className="final-offer-card flex flex-col justify-between rounded-3xl border border-[#C9B99B]/55 bg-[#0D0E10] p-7 sm:p-9 shadow-[0_24px_65px_rgba(0,0,0,0.35)]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#C9B99B]/45 bg-[#15171A] px-3.5 py-1.5">
                <CalendarCheck2 className="h-4 w-4 text-[#C9B99B]" aria-hidden="true" />
                <span className="font-mono-num text-xs font-bold tracking-[0.18em] text-[#C9B99B]">
                  FREE CONSULTATION
                </span>
              </div>

              <h2
                className="headline-balance mt-5 font-display font-bold leading-[1.04] text-[#F3EFE7]"
                style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)' }}
              >
                Let&apos;s Talk About Your Business Growth.
              </h2>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
                Not sure where to start with Meta Ads or Google Ads? Let&apos;s understand your
                business, discuss your goals and explore a suitable advertising approach.
              </p>

              <ul className="mt-5 space-y-2 border-t border-[#26292E] pt-5 text-xs text-[#9C978E]">
                <li>· Short consultation form or instant WhatsApp conversation</li>
                <li>· Clear guidance on Meta Ads, Google Ads &amp; separate ad spend planning</li>
              </ul>
            </div>

            <div className="mt-7 pt-2 flex flex-wrap items-center gap-3">
              <MagneticButton
                onClick={onOpenConsultation}
                className="group inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#F3EFE7] px-7 py-3.5 text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#C8F35B]"
              >
                <span>Book Your Free Consultation</span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </MagneticButton>

              <a
                href={getWhatsAppHref(CONSULTATION_WHATSAPP_PREFILL, company?.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', { eventLabel: 'Final Offer Consultation WhatsApp' })
                }
                className="inline-flex min-h-[52px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-5 py-3.5 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
              >
                <SocialChannelIcon platform="whatsapp" size="md" />
                <span>WhatsApp Directly</span>
              </a>
            </div>
          </article>
        </div>

        {/* Custom Requirements / General Business Inquiry Form + Direct Channels */}
        <div className="grid grid-cols-1 gap-12 border-t border-[#26292E] pt-14 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="font-mono-num text-xs font-semibold tracking-[0.2em] text-[#C9B99B]">
              CUSTOM SCOPE &amp; DIRECT CHANNELS
            </p>
            <h3
              className="headline-balance mt-4 font-display font-bold leading-[1.06] text-[#F3EFE7]"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
            >
              {company?.contactPageHeadline || 'Tell Us About Your Requirements.'}
            </h3>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#CFCAC0]">
              {company?.contactPageSubtext ||
                'Submitting custom scope requirements or pricing questions? Use this form or reach our Pakistan desk directly on WhatsApp or email.'}
            </p>

            <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#2A2D32] bg-[#0D0E10] p-4 text-xs sm:text-sm leading-relaxed text-[#CFCAC0]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
              <p>
                <span className="font-semibold text-[#F3EFE7]">
                  Management fee and advertising budget are separate.
                </span>{' '}
                Your ad spend goes directly to Meta or Google while our monthly fee covers strategy,
                management, and optimization.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <a
                href={customWhatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', {
                    eventLabel: 'Contact Card Direct WhatsApp',
                    targetHref: whatsappDisplay,
                  })
                }
                className="rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-5 transition-colors hover:border-[#C8F35B]/60"
              >
                <p className="flex items-center gap-2 font-mono-num text-[11px] font-semibold text-[#C8F35B]">
                  <SocialChannelIcon platform="whatsapp" size="sm" />
                  <span>DIRECT WHATSAPP</span>
                </p>
                <p className="mt-2 font-display text-lg font-bold text-[#F3EFE7]">
                  {whatsappDisplay}
                </p>
                <p className="mt-1 text-xs text-[#9C978E]">Quick business conversation</p>
              </a>

              <a
                href={`mailto:${businessEmail}`}
                onClick={() =>
                  onTrackEvent?.('email_click', {
                    eventLabel: 'Contact Card Official Email',
                    targetHref: businessEmail,
                  })
                }
                className="rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-5 transition-colors hover:border-[#C9B99B]"
              >
                <p className="font-mono-num text-[11px] font-semibold text-[#C9B99B]">
                  OFFICIAL EMAIL
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#F3EFE7] break-all">
                  <Mail className="h-4 w-4 shrink-0 text-[#C9B99B]" aria-hidden="true" />
                  <span>{businessEmail}</span>
                </p>
                <p className="mt-1 text-xs text-[#9C978E]">Pakistan-market inquiries</p>
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <span className="font-mono-num text-[11px] font-semibold text-[#9C978E] mr-1">
                SOCIAL CHANNELS:
              </span>
              <a
                href={customWhatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', {
                    eventLabel: 'Contact Social Channels WhatsApp',
                    targetHref: whatsappDisplay,
                  })
                }
                className="inline-flex items-center gap-2 rounded-lg border border-[#2A2D32] bg-[#0D0E10] px-3 py-1.5 text-xs font-medium text-[#CFCAC0] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
              >
                <SocialChannelIcon platform="whatsapp" size="sm" />
                <span>WhatsApp</span>
              </a>
              {(socialLinks || [])
                .filter((s) => s.enabled && s.url && !/^(javascript|data|vbscript):/i.test(s.url))
                .map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onTrackEvent?.('social_click', {
                        eventLabel: `Contact Section ${s.platform}`,
                        targetHref: s.url,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2A2D32] bg-[#0D0E10] px-3 py-1.5 text-xs font-medium text-[#CFCAC0] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
                  >
                    {s.showIcon !== false && (
                      <SocialChannelIcon platform={s.platform} iconKey={s.iconKey} size="sm" />
                    )}
                    <span>{s.platform}</span>
                  </a>
                ))}
            </div>
          </div>

          {/* Right: Qualification / Custom Requirements Form */}
          <div className="lg:col-span-7">
            {formConfig && formConfig.enabled === false ? (
              <div className="rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-8 space-y-4">
                <p className="font-display text-xl font-bold text-[#F3EFE7]">
                  {formConfig.title || 'Qualification & Scope Form'}
                </p>
                <p className="text-sm leading-relaxed text-[#CFCAC0]">
                  This inquiry form is temporarily paused. You can reach our Pakistan team
                  immediately on WhatsApp or email.
                </p>
                <a
                  href={customWhatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', { eventLabel: 'Paused Contact Form WhatsApp' })
                  }
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-sm font-bold text-[#0D0E10]"
                >
                  <SocialChannelIcon
                    platform="whatsapp"
                    size="md"
                    className="ring-1 ring-[#0D0E10]/20"
                  />
                  <span>Message on WhatsApp</span>
                </a>
              </div>
            ) : confirmation ? (
              <div className="rounded-2xl border border-[#C8F35B]/40 bg-[#0D0E10] p-8 sm:p-10">
                <CheckCircle2 className="h-10 w-10 text-[#C8F35B]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-2xl font-bold text-[#F3EFE7]">
                  Inquiry Received
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CFCAC0]">
                  {formConfig?.successMessage
                    ? `${formConfig.successMessage} (Reference: ${confirmation.referenceId})`
                    : `Thank you, ${form.fullName}. Your details for ${form.businessName} (${form.city}) have been saved with reference ${confirmation.referenceId}. We will follow up via WhatsApp to discuss next steps.`}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={customWhatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onTrackEvent?.('whatsapp_click', {
                        eventLabel: 'Contact Confirmation WhatsApp',
                      })
                    }
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-sm font-bold text-[#0D0E10]"
                  >
                    <SocialChannelIcon
                      platform="whatsapp"
                      size="md"
                      className="ring-1 ring-[#0D0E10]/20"
                    />
                    <span>Continue on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmation(null);
                      setExtraValues({});
                      formLoadedAtRef.current = Date.now();
                    }}
                    className="inline-flex min-h-[46px] items-center rounded-full border border-[#2E3238] px-5 py-2.5 text-sm font-semibold text-[#F3EFE7]"
                  >
                    Send Another Note
                  </button>
                </div>
              </div>
            ) : (
              <form
                ref={formRef}
                onSubmit={handleSubmit}
                noValidate
                className="rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-6 sm:p-8"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#26292E] pb-4">
                  <div>
                    <p className="font-display text-lg font-bold text-[#F3EFE7]">
                      {formConfig?.title || 'Qualification & Scope Form'}
                    </p>
                    {formConfig?.description && (
                      <p className="mt-1 text-xs text-[#9C978E]">{formConfig.description}</p>
                    )}
                  </div>
                  <span className="text-xs text-[#9C978E]">Simple &amp; quick</span>
                </div>

                {selectedContextBanner && (
                  <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#C8F35B]/45 bg-[#15171A] px-4 py-3 text-xs font-semibold text-[#C8F35B]">
                    <span>{selectedContextBanner}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedContextBanner('')}
                      className="text-[#9C978E] hover:text-[#F3EFE7]"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {/* Honeypot */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="websiteTrap">Website</label>
                  <input
                    id="websiteTrap"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.websiteTrap}
                    onChange={(e) => updateField('websiteTrap', e.target.value)}
                  />
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-950/40 p-3.5 text-xs text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quick-name" className="block text-xs font-semibold text-[#CFCAC0]">
                      Name
                    </label>
                    <input
                      id="quick-name"
                      type="text"
                      placeholder="Your name"
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1 text-xs text-red-300">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="quick-biz" className="block text-xs font-semibold text-[#CFCAC0]">
                      Business Name
                    </label>
                    <input
                      id="quick-biz"
                      type="text"
                      placeholder="Company or clinic name"
                      value={form.businessName}
                      onChange={(e) => updateField('businessName', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                    />
                    {fieldErrors.businessName && (
                      <p className="mt-1 text-xs text-red-300">{fieldErrors.businessName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="quick-industry" className="block text-xs font-semibold text-[#CFCAC0]">
                      Business Industry
                    </label>
                    <input
                      id="quick-industry"
                      type="text"
                      placeholder="e.g. Dental Clinic, Solar, Other"
                      value={form.industry}
                      onChange={(e) => updateField('industry', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                    />
                    {fieldErrors.industry && (
                      <p className="mt-1 text-xs text-red-300">{fieldErrors.industry}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="quick-city" className="block text-xs font-semibold text-[#CFCAC0]">
                      City
                    </label>
                    <input
                      id="quick-city"
                      type="text"
                      placeholder="e.g. Lahore, Karachi, Islamabad"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                    />
                    {fieldErrors.city && (
                      <p className="mt-1 text-xs text-red-300">{fieldErrors.city}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="quick-service" className="block text-xs font-semibold text-[#CFCAC0]">
                      Interested Service
                    </label>
                    <select
                      id="quick-service"
                      value={form.service}
                      onChange={(e) => updateField('service', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                    >
                      {SERVICE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt === 'Both' ? 'Meta + Google Bundle (Both)' : opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="quick-phone" className="block text-xs font-semibold text-[#CFCAC0]">
                      WhatsApp Number
                    </label>
                    <input
                      id="quick-phone"
                      type="tel"
                      placeholder="+92 3XX XXXXXXX"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1 text-xs text-red-300">{fieldErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="quick-objective" className="block text-xs font-semibold text-[#CFCAC0]">
                    Main Marketing Objective
                  </label>
                  <textarea
                    id="quick-objective"
                    rows={3}
                    placeholder="What would you like your Meta Ads or Google Ads to achieve?"
                    value={form.objective}
                    onChange={(e) => updateField('objective', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                  />
                  {fieldErrors.objective && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.objective}</p>
                  )}
                </div>

                {customFields.length > 0 && (
                  <div className="mt-4">
                    <DynamicExtraFields
                      fields={customFields}
                      values={extraValues}
                      errors={fieldErrors}
                      idPrefix="quick"
                      onChange={(name, val) => {
                        setExtraValues((prev) => ({ ...prev, [name]: val }));
                        if (fieldErrors[`extra_${name}`]) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next[`extra_${name}`];
                            return next;
                          });
                        }
                      }}
                    />
                  </div>
                )}

                <div className="mt-4">
                  <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#9C978E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.privacyConsent}
                      onChange={(e) => updateField('privacyConsent', e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#2E3238] bg-[#15171A] accent-[#C8F35B]"
                    />
                    <span>
                      I agree to Telca Marketing reviewing these details in accordance with the{' '}
                      <a
                        href="/privacy-policy"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigatePolicy('/privacy-policy');
                        }}
                        className="font-semibold text-[#F3EFE7] underline underline-offset-2 hover:text-[#C8F35B]"
                      >
                        Privacy Policy
                      </a>
                      .
                    </span>
                  </label>
                  {fieldErrors.privacyConsent && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.privacyConsent}</p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[48px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-full bg-[#F3EFE7] px-6 py-3 text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#C8F35B] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>{formConfig?.submitLabel || 'Submit Requirements'}</span>
                      </>
                    )}
                  </button>

                  <a
                    href={customWhatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onTrackEvent?.('whatsapp_click', { eventLabel: 'Contact Form WhatsApp Button' })
                    }
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#2E3238] px-5 py-3 text-xs font-semibold text-[#C8F35B] transition-colors hover:border-[#C8F35B]"
                  >
                    <SocialChannelIcon platform="whatsapp" size="md" />
                    <span>WhatsApp Directly</span>
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
        <SectionCmsExtras cmsContent={cmsContent} tone="dark" onAction={onSectionAction} />
      </div>
    </section>
  );
}
