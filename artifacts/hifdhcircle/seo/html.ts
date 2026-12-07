import { IMAGE_ALT, pageMeta, pageUrls, siteOrigin } from './metadata.ts';

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function renderSeoHtml(html: string, path: string, options: { production?: boolean; basePath?: string; origin?: string } = {}) {
  const meta = pageMeta(path);
  const origin = options.origin ?? siteOrigin();
  const urls = pageUrls(meta.path, options.basePath, origin);
  const indexable = Boolean(options.production && origin && meta.public);
  const name = (key: string, content: string) => `<meta name="${key}" content="${escape(content)}" />`;
  const property = (key: string, content: string) => `<meta property="${key}" content="${escape(content)}" />`;
  const tags = [
    `<title>${escape(meta.title)}</title>`,
    name('description', meta.description),
    name('robots', indexable ? 'index, follow, max-image-preview:large' : 'noindex, follow'),
    property('og:site_name', 'HifdhCircle'),
    property('og:locale', 'en_GB'),
    property('og:type', 'website'),
    property('og:title', meta.title),
    property('og:description', meta.description),
    name('twitter:card', 'summary_large_image'),
    name('twitter:title', meta.title),
    name('twitter:description', meta.description),
  ];
  if (urls.home) {
    if (meta.public) tags.push(`<link rel="canonical" href="${escape(urls.canonical)}" />`);
    tags.push(property('og:url', meta.public ? urls.canonical : urls.home),
      property('og:image', urls.image), property('og:image:secure_url', urls.image),
      property('og:image:type', 'image/png'), property('og:image:width', '1200'),
      property('og:image:height', '630'), property('og:image:alt', IMAGE_ALT),
      name('twitter:image', urls.image), name('twitter:image:alt', IMAGE_ALT));
  }
  if (meta.path === '/') {
    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', name: 'HifdhCircle', inLanguage: 'en', ...(urls.home ? { '@id': `${urls.home}#website`, url: urls.home } : {}) },
        { '@type': 'WebApplication', name: 'HifdhCircle', description: meta.description,
          applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript and a modern web browser',
          featureList: ['Quran memorisation planning', 'Personalised Muraja’ah revision scheduling', 'Invite-only study circles', 'Private written teacher feedback'],
          ...(urls.home ? { '@id': `${urls.home}#application`, url: urls.home, image: urls.image } : {}) },
      ],
    };
    tags.push(`<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`);
  }
  const block = `<!-- seo:start -->\n${tags.join('\n')}\n<!-- seo:end -->`;
  if (!/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/.test(html)) throw new Error('SEO head markers are missing.');
  return html.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, block);
}
