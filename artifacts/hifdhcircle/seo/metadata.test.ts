import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PUBLIC_PATHS, HOME_TITLE, HOME_DESCRIPTION, normalisePath, pageMeta, pageUrls, robotsText, sitemapXml, siteOrigin } from './metadata.ts';
import { renderSeoHtml } from './html.ts';
import { seoPlugin } from './plugin.ts';

const template = '<html><head><!-- seo:start --><!-- seo:end --></head><body><div id="root"></div></body></html>';
const origin = 'https://example.com'; // Test fixture only, never a production default.

test('SPA history fallback keeps the original request metadata', async () => {
  const transform = seoPlugin('/').transformIndexHtml as { handler: (html: string, context: { path: string; originalUrl: string }) => string };
  const html = await transform.handler(template, { path: '/index.html', originalUrl: '/privacy?source=test' });
  assert.match(html, /Privacy Policy &amp; Learning Data Protection/);
  assert.doesNotMatch(html, /<title>Quran Memorisation/);
});
test('public titles and descriptions are unique and descriptive', () => {
  assert.ok(HOME_TITLE.length >= 45 && HOME_TITLE.length <= 65);
  assert.ok(HOME_DESCRIPTION.length >= 140 && HOME_DESCRIPTION.length <= 165);
  assert.equal(new Set(PUBLIC_PATHS.map(p => pageMeta(p).title)).size, PUBLIC_PATHS.length);
  for (const path of PUBLIC_PATHS) {
    assert.equal(pageMeta(path).public, true);
    assert.ok(pageMeta(path).description.length >= 120);
  }
});
test('private, authentication, dynamic and unknown routes never become indexable', () => {
  for (const path of ['/dashboard', '/quran', '/plans/id', '/circles/id', '/feedback', '/settings', '/sign-in/factor-one', '/missing']) {
    assert.equal(pageMeta(path).public, false);
    const html = renderSeoHtml(template, path, { production: true, origin });
    assert.match(html, /name="robots" content="noindex, follow"/);
    assert.doesNotMatch(html, /rel="canonical"/);
    assert.doesNotMatch(html, new RegExp(`property="og:url" content="${origin}${path}"`));
  }
});
test('canonical links strip query strings and support the artifact prefix', () => {
  assert.equal(normalisePath('/privacy/?tracking=yes#top'), '/privacy');
  assert.equal(pageUrls('/privacy?tracking=yes', '/learn/', origin).canonical, `${origin}/learn/privacy`);
  assert.equal(pageUrls('/', '/learn/', origin).canonical, `${origin}/learn/`);
});
test('unpublished and development pages stay noindex without guessed URLs', () => {
  assert.equal(siteOrigin(''), '');
  assert.deepEqual(pageUrls('/', '/', ''), { canonical: '', image: '', home: '', logo: '' });
  assert.match(renderSeoHtml(template, '/', { production: true, origin: '' }), /noindex, follow/);
  assert.match(renderSeoHtml(template, '/', { production: false, origin }), /noindex, follow/);
  assert.equal(robotsText('/', ''), 'User-agent: *\nDisallow: /\n');
  assert.doesNotMatch(sitemapXml('/', ''), /<loc>/);
});
test('preview and unsafe domains are rejected', () => {
  for (const value of ['http://example.com', 'https://test.replit.dev', 'https://localhost', 'https://user:pass@example.com', 'https://example.com/?q=1']) {
    assert.throws(() => siteOrigin(value));
  }
});
test('production sitemap includes only the three real public pages', () => {
  const xml = sitemapXml('/', origin);
  assert.equal((xml.match(/<loc>/g) || []).length, 3);
  assert.match(xml, /https:\/\/example.com\/privacy/);
  assert.doesNotMatch(xml, /dashboard|circles|feedback|sign-in|lastmod/);
  assert.match(robotsText('/', origin), /Sitemap: https:\/\/example.com\/sitemap.xml/);
});
test('static social tags and structured data use truthful production URLs', () => {
  const html = renderSeoHtml(template, '/', { production: true, origin });
  assert.match(html, /content="index, follow, max-image-preview:large"/);
  assert.match(html, /property="og:image:width" content="1200"/);
  assert.match(html, /name="twitter:image" content="https:\/\/example.com\/images\/social-preview.png"/);
  const script = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const data = JSON.parse(script);
  assert.equal(data['@graph'][1].applicationCategory, 'EducationalApplication');
  assert.doesNotMatch(script, /AggregateRating|reviewCount|offers|price/);
  assert.equal((html.match(/<title>/g) || []).length, 1);
});
