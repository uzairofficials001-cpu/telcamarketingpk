import { useEffect } from 'react';
import { siteConfig } from '../config/siteConfig';

interface SeoConfig {
  title: string;
  description: string;
  path: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  noindex?: boolean;
  siteUrl?: string;
}

function upsertMeta(
  selector: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
) {
  let tag = document.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function useSeo({
  title,
  description,
  path,
  canonicalUrl,
  ogTitle,
  ogDescription,
  ogImage,
  noindex,
  siteUrl,
}: SeoConfig) {
  useEffect(() => {
    document.title = title;

    const baseUrl = siteUrl || siteConfig.siteUrl || window.location.origin;
    const normalizedPath = path === '/' ? '' : path;
    const resolvedCanonical =
      canonicalUrl && /^https?:\/\//i.test(canonicalUrl)
        ? canonicalUrl
        : `${baseUrl.replace(/\/+$/, '')}${normalizedPath}`;

    const resolvedOgTitle = ogTitle?.trim() || title;
    const resolvedOgDesc = ogDescription?.trim() || description;

    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', resolvedOgTitle);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', resolvedOgDesc);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', resolvedCanonical);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', resolvedOgTitle);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', resolvedOgDesc);
    upsertMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      noindex ? 'noindex, nofollow' : 'index, follow'
    );

    if (ogImage && !/^(javascript|data|vbscript):/i.test(ogImage)) {
      upsertMeta('meta[property="og:image"]', 'property', 'og:image', ogImage);
      upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);
    }

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', resolvedCanonical);
  }, [title, description, path, canonicalUrl, ogTitle, ogDescription, ogImage, noindex, siteUrl]);
}
