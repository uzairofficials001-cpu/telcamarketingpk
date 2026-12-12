import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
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

interface FreeConsultationModalProps {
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

const SERVICE_CHOICES = ['Meta Ads', 'Google Ads', 'Both', 'Not Sure'] as const;

interface ConsultationFormState {
  fullName: string;
  businessName: string;
  industry: string;
  goal: string;
  service: (typeof SERVICE_CHOICES)[number];
  phone: string;
  privacyConsent: boolean;
  websiteTrap: string;
}

const INITIAL_CONSULTATION_FORM: ConsultationFormState = {
  fullName: '',
  businessName: '',
  industry: '',
  goal: '',
  service: 'Not Sure',
  phone: '',
  privacyConsent: false,
  websiteTrap: '',
};

const CONSULTATION_WHATSAPP_PREFILL =
  "Hi Telca Marketing! I'd like a free consultation to discuss my business and advertising requirements.";

export function FreeConsultationModal({
  open,
  onClose,
  onNavigatePolicy,
  company,
  formConfig,
  onTrackEvent,
}: FreeConsultationModalProps) {
  const [form, setForm] = useState<ConsultationFormState>(INITIAL_CONSULTATION_FORM);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{ referenceId: string } | null>(null);

  const customFields = getCustomFieldsForForm(formConfig, [
    'fullName',
    'businessName',
    'industry',
    'goal',
    'service',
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

  const updateField = <K extends keyof ConsultationFormState>(
    key: K,
    val: ConsultationFormState[K]
  ) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onTrackEvent?.('form_start', { eventLabel: 'Free Consultation Form' });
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
    if (form.goal.trim().length < 5) errors.goal = 'Please describe your main business goal.';
    const cleanPhone = form.phone.replace(/[\s\-()]/g, '');
    if (!/^\+?[0-9]{7,18}$/.test(cleanPhone))
      errors.phone = 'Enter a valid WhatsApp number (e.g. +92 337 4738403).';
    if (!form.privacyConsent)
      errors.privacyConsent = 'Please confirm consent to request a consultation.';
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
      const res = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          businessName: form.businessName.trim(),
          industry: form.industry.trim(),
          goal: form.goal.trim(),
          service: form.service,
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
          data.error ||
            'Could not save consultation request. Please start a WhatsApp chat instead.'
        );
        return;
      }

      onTrackEvent?.('form_submit', { eventLabel: 'Free Consultation Form' });
      startedRef.current = false;
      const refId = data.referenceId || 'RECEIVED';
      saveInquiryToFirestore({
        referenceId: refId,
        sourceType: 'free_consultation',
        formSlug: 'free-consultation-form',
        fullName: form.fullName.trim(),
        businessName: form.businessName.trim(),
        phoneNumber: form.phone.trim(),
        industry: form.industry.trim(),
        service: form.service,
        message: form.goal.trim(),
        landingPage: attr.landingPage,
        utmSource: attr.utmSource,
        utmMedium: attr.utmMedium,
        utmCampaign: attr.utmCampaign,
      }).catch(() => {});
      setConfirmation({ referenceId: refId });
    } catch {
      setSubmitError(
        'Network error while submitting. Please use the direct WhatsApp consultation button below.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (startedRef.current && !confirmation) {
      onTrackEvent?.('form_abandon', { eventLabel: 'Free Consultation Form' });
      startedRef.current = false;
    }
    onClose();
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="consult-modal-title"
      onClick={(e) => {
        if (e.target === overlayRef.current) handleClose();
      }}
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/80 backdrop-blur-sm p-0 sm:items-center sm:p-6"
    >
      <div
        ref={dialogRef}
        className="relative flex max-h-[92svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[#2A2D32] bg-[#0D0E10] text-[#F3EFE7] shadow-[0_32px_90px_rgba(0,0,0,0.72)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#26292E] bg-[#0D0E10] px-6 py-4 sm:px-8">
          <div className="min-w-0">
            <p className="font-mono-num text-[11px] font-semibold tracking-[0.16em] text-[#C9B99B]">
              FREE CONSULTATION · TELCA MARKETING
            </p>
            <h2
              id="consult-modal-title"
              className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#F3EFE7] truncate"
            >
              {formConfig?.title || "Let's Talk About Your Business Growth"}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            aria-label="Close consultation modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#2E3238] bg-[#15171A] text-[#F3EFE7] transition-colors hover:border-[#C8F35B] hover:text-[#C8F35B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain px-6 py-6 sm:px-8 sm:py-7 space-y-6"
        >
          {/* Direct WhatsApp Consultation Card */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#2E3238] bg-[#15171A] p-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono-num text-[11px] font-semibold text-[#C8F35B]">
                OPTION 01 · INSTANT WHATSAPP
              </p>
              <p className="mt-1 text-sm font-semibold text-[#F3EFE7]">
                Prefer a quick conversation directly on WhatsApp?
              </p>
              <p className="mt-1 text-xs text-[#9C978E]">
                Message us directly to coordinate a consultation time.
              </p>
            </div>
            <a
              href={getWhatsAppHref(CONSULTATION_WHATSAPP_PREFILL, company?.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                onTrackEvent?.('whatsapp_click', { eventLabel: 'Consultation Modal WhatsApp' })
              }
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
            >
              <SocialChannelIcon
                platform="whatsapp"
                size="md"
                className="ring-1 ring-[#0D0E10]/20"
              />
              <span>Chat on WhatsApp</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>

          {formConfig && formConfig.enabled === false ? (
            <div className="rounded-2xl border border-[#2A2D32] bg-[#15171A] p-6 space-y-3">
              <p className="font-display text-lg font-bold text-[#F3EFE7]">
                Consultation Form Temporarily Paused
              </p>
              <p className="text-xs leading-relaxed text-[#CFCAC0]">
                Online form submissions are paused. Use the instant WhatsApp button above to schedule
                your Free Consultation right away.
              </p>
            </div>
          ) : confirmation ? (
            <div className="rounded-2xl border border-[#C8F35B]/40 bg-[#15171A] p-6 sm:p-7 space-y-4">
              <CheckCircle2 className="h-9 w-9 text-[#C8F35B]" aria-hidden="true" />
              <h3 className="font-display text-2xl font-bold text-[#F3EFE7]">
                Consultation Request Received
              </h3>
              <p className="text-sm leading-relaxed text-[#CFCAC0]">
                {formConfig?.successMessage
                  ? `${formConfig.successMessage} (Reference: ${confirmation.referenceId})`
                  : `Thank you, ${form.fullName}. We have received your consultation request for ${form.businessName} (Reference: ${confirmation.referenceId}). Our team will reach out on WhatsApp to coordinate and confirm a suitable date and time—no slot is booked until confirmed with you.`}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={getWhatsAppHref(CONSULTATION_WHATSAPP_PREFILL, company?.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onTrackEvent?.('whatsapp_click', { eventLabel: 'Consultation Confirmation WhatsApp' })
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#C8F35B] px-5 py-2.5 text-xs font-bold text-[#0D0E10]"
                >
                  <SocialChannelIcon
                    platform="whatsapp"
                    size="md"
                    className="ring-1 ring-[#0D0E10]/20"
                  />
                  <span>Message on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setForm(INITIAL_CONSULTATION_FORM);
                    setExtraValues({});
                    onClose();
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[#2E3238] px-5 py-2.5 text-xs font-semibold text-[#F3EFE7]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="border-b border-[#26292E] pb-3">
                <p className="font-mono-num text-[11px] font-semibold text-[#C9B99B]">
                  OPTION 02 · SHORT CONSULTATION REQUEST FORM
                </p>
                <p className="mt-1 text-xs text-[#9C978E]">
                  {formConfig?.description ||
                    'Fill out these 6 quick details and we will contact you to schedule a conversation.'}
                </p>
              </div>

              {/* Honeypot */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="consult-trap">Website</label>
                <input
                  id="consult-trap"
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
                  <label htmlFor="consult-name" className="block text-xs font-semibold text-[#CFCAC0]">
                    Name
                  </label>
                  <input
                    id="consult-name"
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
                  <label htmlFor="consult-biz" className="block text-xs font-semibold text-[#CFCAC0]">
                    Business Name
                  </label>
                  <input
                    id="consult-biz"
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
                  <label htmlFor="consult-industry" className="block text-xs font-semibold text-[#CFCAC0]">
                    Industry
                  </label>
                  <input
                    id="consult-industry"
                    type="text"
                    placeholder="e.g. Clinic, E-commerce, Solar"
                    value={form.industry}
                    onChange={(e) => updateField('industry', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                  />
                  {fieldErrors.industry && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.industry}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="consult-service" className="block text-xs font-semibold text-[#CFCAC0]">
                    Interested Service
                  </label>
                  <select
                    id="consult-service"
                    value={form.service}
                    onChange={(e) =>
                      updateField('service', e.target.value as (typeof SERVICE_CHOICES)[number])
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                  >
                    {SERVICE_CHOICES.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 'Both' ? 'Meta + Google Bundle (Both)' : opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="consult-phone" className="block text-xs font-semibold text-[#CFCAC0]">
                    WhatsApp Number
                  </label>
                  <input
                    id="consult-phone"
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
                  <label htmlFor="consult-goal" className="block text-xs font-semibold text-[#CFCAC0]">
                    Main Business Goal
                  </label>
                  <textarea
                    id="consult-goal"
                    rows={3}
                    placeholder="Share what you want your advertising to achieve..."
                    value={form.goal}
                    onChange={(e) => updateField('goal', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
                  />
                  {fieldErrors.goal && (
                    <p className="mt-1 text-xs text-red-300">{fieldErrors.goal}</p>
                  )}
                </div>
              </div>

              <DynamicExtraFields
                fields={customFields}
                values={extraValues}
                errors={fieldErrors}
                idPrefix="consult"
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
                    I consent to Telca Marketing reviewing these details under the{' '}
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

              <div className="flex justify-end border-t border-[#26292E] pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#F3EFE7] px-7 py-3 text-sm font-bold text-[#0D0E10] transition-colors hover:bg-[#C8F35B] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Sending Request...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>{formConfig?.submitLabel || 'Request Free Consultation'}</span>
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
