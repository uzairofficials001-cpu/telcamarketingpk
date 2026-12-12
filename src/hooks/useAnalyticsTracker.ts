import { useCallback, useEffect, useRef } from 'react';

function getOrCreateId(storage: Storage, key: string, prefix: string): { id: string; isNew: boolean } {
  try {
    const existing = storage.getItem(key);
    if (existing) return { id: existing, isNew: false };
    const created = `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    storage.setItem(key, created);
    return { id: created, isNew: true };
  } catch {
    return { id: `${prefix}-anon`, isNew: false };
  }
}

export function getAttributionMeta() {
  const params = new URLSearchParams(window.location.search);
  return {
    landingPage: window.location.pathname || '/',
    utmSource: params.get('utm_source') || '',
    utmMedium: params.get('utm_medium') || '',
    utmCampaign: params.get('utm_campaign') || '',
  };
}

export type PublicEventType =
  | 'page_view'
  | 'section_view'
  | 'pricing_view'
  | 'service_view'
  | 'cta_click'
  | 'whatsapp_click'
  | 'phone_click'
  | 'email_click'
  | 'social_click'
  | 'audit_cta_click'
  | 'consultation_cta_click'
  | 'nav_click'
  | 'form_start'
  | 'form_submit'
  | 'form_abandon'
  | 'session_ping';

export function useAnalyticsTracker(enabled: boolean) {
  const startedAtRef = useRef<number>(Date.now());
  const sessionInfoRef = useRef<{
    sessionId: string;
    visitorId: string;
    isReturning: boolean;
  } | null>(null);

  if (!sessionInfoRef.current && typeof window !== 'undefined') {
    const vis = getOrCreateId(window.localStorage, 'telca_vid', 'v');
    const sess = getOrCreateId(window.sessionStorage, 'telca_sid', 's');
    sessionInfoRef.current = {
      sessionId: sess.id,
      visitorId: vis.id,
      isReturning: !vis.isNew && sess.isNew,
    };
  }

  const sendEvent = useCallback(
    (
      eventType: PublicEventType,
      opts?: {
        eventLabel?: string;
        pagePath?: string;
        sectionId?: string;
        targetHref?: string;
        metadata?: Record<string, unknown>;
        useBeacon?: boolean;
      }
    ) => {
      if (!enabled) return;
      const path = opts?.pagePath || window.location.pathname || '/';
      if (path.startsWith('/admin')) return;
      const sess = sessionInfoRef.current;
      if (!sess) return;

      const attr = getAttributionMeta();
      const payload = JSON.stringify({
        sessionId: sess.sessionId,
        visitorId: sess.visitorId,
        isReturning: sess.isReturning,
        eventType,
        eventLabel: opts?.eventLabel || '',
        pagePath: path,
        sectionId: opts?.sectionId || '',
        targetHref: opts?.targetHref || '',
        referrer: document.referrer || '',
        utmSource: attr.utmSource,
        utmMedium: attr.utmMedium,
        utmCampaign: attr.utmCampaign,
        durationSeconds: Math.round((Date.now() - startedAtRef.current) / 1000),
        metadata: opts?.metadata || {},
      });

      if (opts?.useBeacon && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/public/analytics', blob);
        return;
      }

      fetch('/api/public/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    },
    [enabled]
  );

  // Send initial session ping & duration update on unload
  useEffect(() => {
    if (!enabled) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        sendEvent('session_ping', { useBeacon: true });
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [enabled, sendEvent]);

  return { trackEvent: sendEvent };
}
