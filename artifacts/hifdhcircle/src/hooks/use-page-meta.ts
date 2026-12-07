import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { IMAGE_ALT, pageMeta, pageUrls, siteOrigin } from '../../seo/metadata';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!content) { el?.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

export function PageMeta() {
  const [location] = useLocation();
  useEffect(() => {
    const meta = pageMeta(location);
    const origin = siteOrigin();
    const urls = pageUrls(meta.path, import.meta.env.BASE_URL, origin);
    document.title = meta.title;
    setMeta('name', 'description', meta.description);
    setMeta('name', 'robots', import.meta.env.PROD && origin && meta.public ? 'index, follow, max-image-preview:large' : 'noindex, follow');
    setMeta('property', 'og:site_name', 'HifdhCircle');
    setMeta('property', 'og:title', meta.title);
    setMeta('property', 'og:description', meta.description);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', meta.public ? urls.canonical : urls.home);
    setMeta('property', 'og:image', urls.image);
    setMeta('property', 'og:image:secure_url', urls.image);
    setMeta('property', 'og:image:alt', urls.image ? IMAGE_ALT : '');
    setMeta('property', 'og:image:width', urls.image ? '1200' : '');
    setMeta('property', 'og:image:height', urls.image ? '630' : '');
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', meta.title);
    setMeta('name', 'twitter:description', meta.description);
    setMeta('name', 'twitter:image', urls.image);
    setMeta('name', 'twitter:image:alt', urls.image ? IMAGE_ALT : '');
    const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (meta.public && urls.canonical) {
      const link = existing ?? document.createElement('link');
      link.rel = 'canonical';
      link.href = urls.canonical;
      if (!existing) document.head.appendChild(link);
    } else existing?.remove();
  }, [location]);
  return null;
}
