import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { getWhatsAppHref } from '../config/siteConfig';
import { getAttributionMeta, type PublicEventType } from '../hooks/useAnalyticsTracker';
import { saveInquiryToFirestore } from '../lib/firestoreDataset';
import type { CompanySettings, FormConfigRecord } from '../shared/cmsTypes';
import {
  DynamicExtraFields,
  getCustomFieldsForForm,
  validateCustomFormFields,
} from './DynamicExtraFields';
import { SocialChannelIcon } from './SocialChannelIcon';

interface FreeAuditModalProps {
  open: boolean;
  onClose: () => void;
  onNavigatePolicy: (path: string) => void;
  company?: CompanySettings;
  formConfig?: FormConfigRecord;
  onTrackEvent?: (
    eventType: PublicEventType,
    opts?: { eventLabel?: string; targetHref?: string }
  ) => void;
}

const RUNNING_ADS_OPTIONS = ['Yes', 'No', 'Not Sure'] as const;
const PLATFORM_OPTIONS = ['Meta', 'Google', 'Both', 'Not Sure'] as const;
const BUDGET_SUGGESTIONS = [
  'Not decided yet / Exploring',
  'Below PKR 50,000 / month',
  'PKR 50,000 – PKR 150,000 / month',
  'PKR 150,000 – PKR 300,000 / month',
  'Above PKR 300,000 / month',
];

interface AuditFormState {
  fullName: string;
  businessName: string;
  industry: string;
  city: string;
  businessUrl: string;
  currentlyRunningAds: (typeof RUNNING_ADS_OPTIONS)[number];
  platform: (typeof PLATFORM_OPTIONS)[number];
  mainChallenge: string;
  monthlyBudget: string;
  phone: string;
  privacyConsent: boolean;
  websiteTrap: string;
}

const INITIAL_AUDIT_FORM: AuditFormState = {
  fullName: '',
  businessName: '',
  industry: '',
  city: '',
  businessUrl: '',
  currentlyRunningAds: 'Yes',
  platform: 'Both',
  mainChallenge: '',
  monthlyBudget: BUDGET_SUGGESTIONS[2],
  phone: '',
  privacyConsent: false,
  websiteTrap: '',
};

export function FreeAuditModal({
  open,
  onClose,
  onNavigatePolicy,
  company,
  formConfig,
  onTrackEvent,
}: FreeAuditModalProps) {
  const [form, setForm] = useState<AuditFormState>(INITIAL_AUDIT_FORM);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{ referenceId: string } | null>(null);

  const customFields = getCustomFieldsForForm(formConfig, [
    'fullName',
    'businessName',
    'industry',
    'city',
    'businessUrl',
    'currentlyRunningAds',
    'platform',
    'mainChallenge',
    'monthlyBudget',
    'phone',
  ]);

  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const formLoadedAtRef = useRef<number>(Date.now());
  const startedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!open) return;
    formLoadedAtRef.current = Date.now();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && overlayRef.current && dialogRef.current) {
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.24 });
      gsap.fromTo(
        dialogRef.current,
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.34, ease: 'power3.out' }
      );
    }

    closeBtnRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof AuditFormState>(key: K, val: AuditFormState[K]) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onTrackEvent?.('form_start', { eventLabel: 'Free Business Audit Form' });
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
    if (form.fullName.trim().length < 2) errors.fullName = 'Please enter your full name.';
    if (form.businessName.trim().length < 2)
      errors.businessName = 'Please enter your business name.';
    if (form.industry.trim().length < 2) errors.industry = 'Please enter your industry.';
    if (form.city.trim().length < 2) errors.city = 'Please enter your city in Pakistan.';

    const urlClean = form.businessUrl.trim();
    if (
      urlClean.length < 4 ||
      /^(javascript|data|vbscript|file):/i.test(urlClean) ||
      !urlClean.includes('.')
    ) {
      errors.businessUrl =
        'Enter your website, Facebook, or Instagram URL (e.g. yourbusiness.pk).';
    }

    if (form.mainChallenge.trim().length < 5)
      errors.mainChallenge = 'Please describe your main advertising challenge.';
    if (form.monthlyBudget.trim().length < 2)
      errors.monthlyBudget = 'Please share your approximate monthly ad budget.';

    const cleanPhone = form.phone.replace(/[\s\-()]/g, '');
    if (!/^\+?[0-9]{7,18}$/.test(cleanPhone))
      errors.phone = 'Enter a valid WhatsApp number (e.g. +92 337 4738403).';

    if (!form.privacyConsent)
      errors.privacyConsent = 'Please confirm consent to submit your audit request.';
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

    setSubmitting(true);
    try {
      const attr = getAttributionMeta();
      const res = await fetch('/api/audits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          fullName: form.fullName.trim(),
          businessName: form.businessName.trim(),
          industry: form.industry.trim(),
          city: form.city.trim(),
          businessUrl: form.businessUrl.trim(),
          mainChallenge: form.mainChallenge.trim(),
          monthlyBudget: form.monthlyBudget.trim(),
          phone: form.phone.trim(),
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
          data.error || 'Could not submit audit request. Please send your details on WhatsApp.'
        );
        return;
      }

      onTrackEvent?.('form_submit', { eventLabel: 'Free Business Audit Form' });
      startedRef.current = false;
      const refId = data.referenceId || 'RECEIVED';
      saveInquiryToFirestore({
        referenceId: refId,
        sourceType: 'free_audit',
        formSlug: 'free-audit-form',
        fullName: form.fullName.trim(),
        businessName: form.businessName.trim(),
        phoneNumber: form.phone.trim(),
        industry: form.industry.trim(),
        city: form.city.trim(),
        service: form.platform,
        challenge: form.mainChallenge.trim(),
        monthlyBudget: form.monthlyBudget.trim(),
        message: form.businessUrl.trim()
          ? `URL: ${form.businessUrl.trim()} | Running Ads: ${form.currentlyRunningAds}`
          : `Running Ads: ${form.currentlyRunningAds}`,
        landingPage: attr.landingPage,
        utmSource: attr.utmSource,
        utmMedium: attr.utmMedium,
        utmCampaign: attr.utmCampaign,
      }).catch(() => {});
      setConfirmation({ referenceId: refId });
    } catch {
      setSubmitError(
        'Network error while submitting. Please use the WhatsApp option below to send your audit request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappAuditFallback = getWhatsAppHref(
    `Hi Telca Marketing! I'd like to claim a FREE BUSINESS AUDIT:\n- Name: ${form.fullName || 'Business Owner'}\n- Business: ${form.businessName || 'My Business'}\n- Industry: ${form.industry || '-'}\n- City: ${form.city || 'Pakistan'}\n- URL: ${form.businessUrl || '-'}\n- Currently Running Ads: ${form.currentlyRunningAds}\n- Platform: ${form.platform}\n- Monthly Ad Budget: ${form.monthlyBudget}\n- Challenge: ${form.mainChallenge || '-'}`,
    company?.whatsappNumber
  );

  const handleClose = () => {
    if (startedRef.current && !confirmation) {
      onTrackEvent?.('form_abandon', { eventLabel: 'Free Business Audit Form' });
      startedRef.current = false;
    }
    onClose();
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-modal-title"
      onClick={(e) => {
        if (e.target === overlayRef.current) handleClose();
      }}
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/80 backdrop-blur-sm p-0 sm:items-center sm:p-6"
    >
      <div
        ref={dialogRef}
        className="relative flex max-h-[92svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[#2A2D32] bg-[#0D0E10] text-[#F3EFE7] shadow-[0_32px_90px_rgba(0,0,0,0.72)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#26292E] bg-[#0D0E10] px-6 py-4 sm:px-8">
          <div className="min-w-0">
            <p className="font-mono-num text-[11px] font-semibold tracking-[0.16em] text-[#C8F35B]">
              FREE BUSINESS AUDIT · PAKISTAN
            </p>
            <h2
              id="audit-modal-title"
              className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#F3EFE7] truncate"
            >
              {formConfig?.title || 'Claim Your Free Audit'}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            aria-label="Close audit form"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#2E3238] bg-[#15171A] text-[#F3EFE7] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain px-6 py-6 sm:px-8 sm:py-7"
        >
          {formConfig && formConfig.enabled === false ? (
            <div className="py-6 space-y-5">
              <p className="font-display text-xl font-bold text-[#F3EFE7]">
                Audit Form Temporarily Paused
              </p>
              <p className="text-sm leading-relaxed text-[#CFCAC0]">
                Online submissions for Free Business Audits are currently paused. Please share your
                website or social page directly with our team on WhatsApp.
              </p>
              <a
                href={whatsappAuditFallback}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onTrackEvent?.('whatsapp_click', { eventLabel: 'Paused Audit Form WhatsApp' })
                }
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs font-bold text-[#0D0E10]"
              >
                <SocialChannelIcon
                  platform="whatsapp"
                  size="md"
                  className="ring-1 ring-[#0D0E10]/20"
                />
                <span>Request Free Audit on WhatsApp</span>
              </a>
            </div>
          ) : confirmation ? (
            <div className="py-6 space-y-6">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="h-10 w-10 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#F3EFE7]">
                    Free Audit Request Received
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CFCAC0]">
                    {formConfig?.successMessage
                      ? `${formConfig.successMessage} (Reference: ${confirmation.referenceId})`
                      : `Thank you, ${form.fullName}. Your audit request for ${form.businessName} (${form.city}) has been received with reference ${confirmation.referenceId}. Our team will review your online presence and reach out via WhatsApp with observations and potential improvement areas.`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-[#26292E] pt-5">
                <a
                  href={whatsappAuditFallback}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', { eventLabel: 'Audit Confirmation WhatsApp' })
                  }
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs font-bold text-[#0D0E10]"
                >
                  <SocialChannelIcon
                    platform="whatsapp"
                    size="md"
                    className="ring-1 ring-[#0D0E10]/20"
                  />
                  <span>Follow Up on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setForm(INITIAL_AUDIT_FORM);
                    setExtraValues({});
                    onClose();
                  }}
                  className="inline-flex min-h-[46px] items-center rounded-full border border-[#2E3238] px-5 py-2.5 text-xs font-semibold text-[#F3EFE7] hover:border-[#C9B99B]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="flex items-start gap-3 border-b border-[#26292E] pb-4 text-xs sm:text-sm leading-relaxed text-[#CFCAC0]">
                <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F35B]" aria-hidden="true" />
                <p>
                  {formConfig?.description ||
                    "Share your business link and current advertising setup below. We'll inspect how your offer, targeting, and messaging appear to prospects—with zero obligation."}
                </p>
              </div>

              {/* Honeypot */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="audit-trap">Website</label>
                <input
                  id="audit-trap"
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
                  className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-950/40 p-3.5 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="audit-fullname" className="block text-xs font-semibold text-[#CFCAC0]">
                    Full Name
                  </label>
                  <input
                    id="audit-fullname"
                    type="text"
                    placeholder="Your full name"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="audit-bizname" className="block text-xs font-semibold text-[#CFCAC0]">
                    Business Name
                  </label>
                  <input
                    id="audit-bizname"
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
                  <label htmlFor="audit-industry" className="block text-xs font-semibold text-[#CFCAC0]">
                    Industry
                  </label>
                  <input
                    id="audit-industry"
                    type="text"
                    placeholder="e.g. Dental Clinic, Real Estate, Solar"
                    value={form.industry}
                    onChange={(e) => updateField('industry', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                  />
                  {fieldErrors.industry && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.industry}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="audit-city" className="block text-xs font-semibold text-[#CFCAC0]">
                    City
                  </label>
                  <input
                    id="audit-city"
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

                <div className="sm:col-span-2">
                  <label htmlFor="audit-url" className="block text-xs font-semibold text-[#CFCAC0]">
                    Website or Social Media URL
                  </label>
                  <input
                    id="audit-url"
                    type="url"
                    placeholder="https://yourbusiness.pk or instagram.com/yourbrand"
                    value={form.businessUrl}
                    onChange={(e) => updateField('businessUrl', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                  />
                  {fieldErrors.businessUrl && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.businessUrl}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="audit-running" className="block text-xs font-semibold text-[#CFCAC0]">
                    Currently Running Ads?
                  </label>
                  <select
                    id="audit-running"
                    value={form.currentlyRunningAds}
                    onChange={(e) =>
                      updateField(
                        'currentlyRunningAds',
                        e.target.value as (typeof RUNNING_ADS_OPTIONS)[number]
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                  >
                    {RUNNING_ADS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="audit-platform" className="block text-xs font-semibold text-[#CFCAC0]">
                    Advertising Platform
                  </label>
                  <select
                    id="audit-platform"
                    value={form.platform}
                    onChange={(e) =>
                      updateField(
                        'platform',
                        e.target.value as (typeof PLATFORM_OPTIONS)[number]
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                  >
                    {PLATFORM_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="audit-budget" className="block text-xs font-semibold text-[#CFCAC0]">
                    Approximate Monthly Advertising Budget
                  </label>
                  <select
                    id="audit-budget"
                    value={form.monthlyBudget}
                    onChange={(e) => updateField('monthlyBudget', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                  >
                    {BUDGET_SUGGESTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.monthlyBudget && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.monthlyBudget}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="audit-phone" className="block text-xs font-semibold text-[#CFCAC0]">
                    WhatsApp Number
                  </label>
                  <input
                    id="audit-phone"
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

                <div className="sm:col-span-2">
                  <label htmlFor="audit-challenge" className="block text-xs font-semibold text-[#CFCAC0]">
                    Main Advertising Challenge
                  </label>
                  <textarea
                    id="audit-challenge"
                    rows={3}
                    placeholder="e.g. Receiving clicks without qualified inquiries, high cost per message, unclear campaign visibility..."
                    value={form.mainChallenge}
                    onChange={(e) => updateField('mainChallenge', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                  />
                  {fieldErrors.mainChallenge && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.mainChallenge}</p>
                  )}
                </div>
              </div>

              <DynamicExtraFields
                fields={customFields}
                values={extraValues}
                errors={fieldErrors}
                idPrefix="audit"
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

              <div>
                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#9C978E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.privacyConsent}
                    onChange={(e) => updateField('privacyConsent', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#2E3238] bg-[#15171A] accent-[#C8F35B]"
                  />
                  <span>
                    I consent to Telca Marketing reviewing my submitted audit details under the{' '}
                    <a
                      href="/privacy-policy"
                      onClick={(e) => {
                        e.preventDefault();
                        onClose();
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#26292E] pt-5">
                <a
                  href={whatsappAuditFallback}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', { eventLabel: 'Audit Form WhatsApp Link' })
                  }
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#2E3238] bg-[#15171A] px-5 py-2.5 text-xs font-semibold text-[#C8F35B] hover:border-[#C8F35B]"
                >
                  <SocialChannelIcon platform="whatsapp" size="md" />
                  <span>Prefer WhatsApp? Send Directly</span>
                </a>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#C8F35B] px-7 py-3 text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>{formConfig?.submitLabel || 'Submit Free Audit Request'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
