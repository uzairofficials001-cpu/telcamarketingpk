export const siteConfig = {
  brandName: 'Telca Marketing',
  slogan: "Performance that Pay's",
  market: 'Pakistan',
  email: 'telcamarketing@gmail.com',
  whatsappDisplay: '+92 337 4738403',
  whatsappNumber: '923374738403',
  defaultWhatsappMessage:
    "Hi Telca Marketing! I'd like to discuss advertising for my business. Could you guide me through the available options?",
  logoImageUrl: '/assets/aistudio/telca_logo__fadbada3.png',
  siteUrl: (import.meta.env.VITE_SITE_URL || '').replace(/\/+$/, ''),
  images: {
    metaStudio: '/src/assets/images/meta_ads_creative_studio_1796457260566.jpg',
    googleStrategy: '/src/assets/images/google_search_strategy_1796457261062.jpg',
  },
} as const;

export function getWhatsAppHref(customMessage?: string, numberOverride?: string): string {
  const message = customMessage ?? siteConfig.defaultWhatsappMessage;
  const digits = (numberOverride || siteConfig.whatsappNumber).replace(/[^0-9]/g, '');
  return `https://wa.me/${digits || siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
