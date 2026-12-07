# HifdhCircle SEO

## Implemented

- Shared, page-specific titles and descriptions for public and authenticated routes.
- Initial HTML Open Graph and Twitter card metadata, including image dimensions and alternative text once the production origin is configured.
- A branded 1200×630 PNG sharing image using the supplied calligraphy and the site's palette.
- Build-time rendering of the actual homepage, privacy page and terms page: visible content, internal links, headings and source disclosures are in the initial HTML, without needing JavaScript.
- Static homepage WebSite and WebApplication JSON-LD. No invented ratings, testimonials, prices, legal entity or search feature.
- Query-free canonical URLs, generated sitemap and robots guidance from one production-origin setting.
- A separate **noindex** app shell for private/authentication routes and unknown fallback paths. Private route identifiers are not placed in social-sharing URLs or the sitemap.
- Development previews stay noindex. Without a verified production origin, the build keeps indexing disabled and emits no fabricated canonical, image or sitemap URLs.
- One main landmark and one H1 on each public page. The homepage H1 and introduction describe Quran memorisation and Muraja’ah naturally.
- Explicit image dimensions, high-priority hero image loading, lazy below-fold images, font preconnections and `display=swap`. Font styles load from the HTML rather than a chained CSS import.
- Browser zoom is enabled. The original calligraphy and Quran source text are not changed by SEO work.

## Required activation after the first publish

The deployment service reported that the app was not published when this work was performed. Do not use the `.replit.dev` preview domain for SEO.

1. Publish the app.
2. Obtain `primaryUrl` with `getDeploymentInfo()`. Use the canonical custom domain if that is the verified primary URL.
3. Set `PUBLIC_SITE_URL` in `artifacts/hifdhcircle/seo/metadata.ts` to that exact HTTPS **origin**, without a path, query or fragment.
4. Rebuild and publish the update. The build then adds the correct absolute canonical/social URLs, enables indexing on the three public pages and populates the sitemap. Development previews remain noindex.
5. Check the live `/`, `/privacy` and `/terms` responses, their canonical tags, `/robots.txt`, `/sitemap.xml` and `/images/social-preview.png`. Confirm `/dashboard`, `/sign-in` and a dynamic private URL return the noindex shell, never a copy of the public homepage.
6. Verify ownership in Google Search Console and Bing Webmaster Tools, then submit the live sitemap URL. Ownership verification requires the actual site owner's account; no submission or ownership claim has been made here.
7. Inspect the homepage in a structured-data validator and social-sharing debuggers. Search engines decide indexing, rankings and rich-result eligibility; implementation does not guarantee any of them.

## Public versus private

Only `/`, `/privacy` and `/terms` are sitemap entries. The reader, plans, revisions, progress, feedback, circles, settings, onboarding and auth screens are not public landing pages. Their metadata never includes a learner's name, private note, invite code or passage history.

`noindex` is crawler guidance, **not access control**. Existing authenticated API ownership/membership checks remain unchanged. Production robots allows crawlers to read noindex tags instead of blocking them from seeing the instruction; `/api/` is disallowed. A static SPA host can return HTTP 200 for an unknown application route; that fallback remains noindex and the client shows its existing not-found screen.

No hidden keyword blocks, fake FAQ rich results, fabricated backlinks, analytics trackers or third-party marketing cookies were added.

## Checks

```sh
pnpm --filter @workspace/hifdhcircle run typecheck
node --experimental-strip-types --test artifacts/hifdhcircle/seo/metadata.test.ts
PORT=21765 BASE_PATH=/ pnpm --filter @workspace/hifdhcircle run build
node artifacts/hifdhcircle/seo/verify-build.mjs
```

Inspect `dist/public/index.html`, `privacy/index.html`, `terms/index.html` and `app.html` after building. The three public documents contain their actual rendered content. The private fallback does not.

To regenerate the social card after an approved brand change:

```sh
python artifacts/hifdhcircle/seo/social-card.py
```
