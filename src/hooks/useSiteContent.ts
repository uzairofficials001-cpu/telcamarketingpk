import { useCallback, useEffect, useState } from 'react';
import type { PublicSitePayload, SiteSectionRecord } from '../shared/cmsTypes';

const EXTRA_FONT_URLS: Record<string, string> = {
  Outfit: 'https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&display=swap',
  Manrope: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap',
  'DM Sans': 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=swap',
};

function ensureGoogleFont(family: string) {
  const href = EXTRA_FONT_URLS[family];
  if (!href) return;
  const id = `telca-font-${family.toLowerCase().replace(/\s+/g, '-')}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

export function useSiteContent(analyticsAllowed: boolean, isAdminRoute = false) {
  const [site, setSite] = useState<PublicSitePayload | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSite = useCallback(async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const isPreview = params.get('preview') === '1';
      const previewToken = params.get('previewToken') || '';
      const qs =
        isPreview && previewToken
          ? `?preview=1&previewToken=${encodeURIComponent(previewToken)}`
          : '';
      const res = await fetch(`/api/public/site${qs}`);
      if (!res.ok) return;
      const data = (await res.json()) as PublicSitePayload;
      setSite(data);
    } catch {
      // Keep graceful static fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  // Apply live design variables, typography, favicon, GSC meta, and Schema JSON-LD on public routes only
  useEffect(() => {
    const root = document.documentElement;
    if (isAdminRoute) {
      root.style.fontSize = '';
      return;
    }
    if (!site) return;

    const d = site.design;
    if (d?.primaryAccent && /^#[0-9A-Fa-f]{6}$/.test(d.primaryAccent)) {
      root.style.setProperty('--accent-lime', d.primaryAccent);
    }
    if (d?.secondaryChampagne && /^#[0-9A-Fa-f]{6}$/.test(d.secondaryChampagne)) {
      root.style.setProperty('--accent-champagne', d.secondaryChampagne);
    }
    if (d?.darkBg && /^#[0-9A-Fa-f]{6}$/.test(d.darkBg)) {
      root.style.setProperty('--bg-obsidian', d.darkBg);
    }
    if (d?.lightBg && /^#[0-9A-Fa-f]{6}$/.test(d.lightBg)) {
      root.style.setProperty('--bg-ivory', d.lightBg);
    }

    if (d?.displayFont) {
      ensureGoogleFont(d.displayFont);
      root.style.setProperty(
        '--font-display',
        `'${d.displayFont}', system-ui, -apple-system, sans-serif`
      );
    }
    if (d?.bodyFont) {
      ensureGoogleFont(d.bodyFont);
      root.style.setProperty(
        '--font-body',
        `'${d.bodyFont}', system-ui, -apple-system, sans-serif`
      );
    }
    if (d?.baseFontSizePx && d.baseFontSizePx >= 14 && d.baseFontSizePx <= 18) {
      root.style.fontSize = `${d.baseFontSizePx}px`;
    }

    if (site.company?.faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = site.company.faviconUrl;
    }

    // Google Search Console verification meta tag (only when enabled)
    const gscToken = site.integrations?.gscVerificationMeta?.trim();
    const existingGsc = document.querySelector<HTMLMetaElement>(
      'meta[name="google-site-verification"]'
    );
    if (gscToken) {
      const tag = existingGsc || document.createElement('meta');
      tag.setAttribute('name', 'google-site-verification');
      tag.setAttribute('content', gscToken);
      if (!existingGsc) document.head.appendChild(tag);
    } else if (existingGsc) {
      existingGsc.remove();
    }

    // Global Schema.org JSON-LD from SEO settings
    if (site.seo?.globalSchemaJson) {
      try {
        const parsed = JSON.parse(site.seo.globalSchemaJson);
        let schemaTag = document.getElementById('telca-global-schema') as HTMLScriptElement | null;
        if (!schemaTag) {
          schemaTag = document.createElement('script');
          schemaTag.id = 'telca-global-schema';
          schemaTag.type = 'application/ld+json';
          document.head.appendChild(schemaTag);
        }
        schemaTag.textContent = JSON.stringify(parsed);
      } catch {
        // Ignore invalid JSON
      }
    }
  }, [site, isAdminRoute]);

  // Load GA4 / GTM / Meta Pixel scripts ONLY on public routes when enabled and user consented
  useEffect(() => {
    if (!site || !analyticsAllowed || isAdminRoute) return;
    const { ga4MeasurementId, gtmContainerId, metaPixelId } = site.integrations || {};

    if (ga4MeasurementId && /^G-[A-Z0-9]+$/i.test(ga4MeasurementId)) {
      if (!document.getElementById('telca-ga4-script')) {
        const s = document.createElement('script');
        s.id = 'telca-ga4-script';
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4MeasurementId)}`;
        document.head.appendChild(s);

        const inline = document.createElement('script');
        inline.id = 'telca-ga4-init';
        inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(
          ga4MeasurementId
        )});`;
        document.head.appendChild(inline);
      }
    }

    if (gtmContainerId && /^GTM-[A-Z0-9]+$/i.test(gtmContainerId)) {
      if (!document.getElementById('telca-gtm-script')) {
        const s = document.createElement('script');
        s.id = 'telca-gtm-script';
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmContainerId)}`;
        document.head.appendChild(s);
      }
    }

    if (metaPixelId && /^\d{8,22}$/.test(metaPixelId.trim())) {
      if (!document.getElementById('telca-meta-pixel')) {
        const cleanId = metaPixelId.trim();
        const s = document.createElement('script');
        s.id = 'telca-meta-pixel';
        s.textContent = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(
          cleanId
        )});fbq('track','PageView');`;
        document.head.appendChild(s);
      }
    }
  }, [site, analyticsAllowed, isAdminRoute]);

  const getSection = useCallback(
    (slug: string): SiteSectionRecord | undefined =>
      site?.sections?.find((s) => s.slug === slug),
    [site]
  );

  return { site, loading, refreshSite, getSection };
}
