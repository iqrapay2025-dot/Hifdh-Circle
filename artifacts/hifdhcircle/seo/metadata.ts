// Populate only with primaryUrl returned by getDeploymentInfo after publishing.
// Preview domains must never become canonical or sitemap URLs.
export const PUBLIC_SITE_URL = '';
export const PUBLIC_PATHS = ['/', '/privacy', '/terms'] as const;
export const HOME_TITLE = 'Quran Memorisation & Muraja’ah Planner | HifdhCircle';
export const HOME_DESCRIPTION = 'Plan your Quran memorisation, keep a personalised Muraja’ah revision schedule, and learn with private circles and trusted teacher feedback. Start at your pace.';
export const IMAGE_ALT = 'HifdhCircle — Quran memorisation, consistent revision and private learning circles.';

const ROUTES: Record<string, [string, string]> = {
  '/': [HOME_TITLE, HOME_DESCRIPTION],
  '/privacy': ['Privacy Policy & Learning Data Protection | HifdhCircle', 'Understand how HifdhCircle handles accounts, learning records, private notes, circle sharing and teacher feedback, with clear disclosures about this early version.'],
  '/terms': ['Terms of Use & Quran Content Attribution | HifdhCircle', 'Read the terms for using HifdhCircle, including responsible participation, Quran source attribution, teacher feedback and the limits of this early learning tool.'],
  '/sign-in': ['Sign in | HifdhCircle', 'Sign in to your private Quran memorisation plans, revision queue and trusted learning circles.'],
  '/sign-up': ['Create your account | HifdhCircle', 'Create your personal space for Quran memorisation, consistent revision and private study circles.'],
  '/onboarding': ['Set your learning rhythm | HifdhCircle', 'Choose your display name, timezone, study days and revision intervals.'],
  '/dashboard': ['Today’s Quran memorisation & revision | HifdhCircle', 'Your next memorisation session, due revisions and private learning activity.'],
  '/plans': ['Quran memorisation plans | HifdhCircle', 'Create and manage passage-based memorisation plans that fit your study days and pace.'],
  '/quran': ['Quran reader & verse-by-verse audio | HifdhCircle', 'Read source Arabic with English translation and listen to verse-by-verse recitation for your selected passage.'],
  '/revision': ['Muraja’ah revision queue | HifdhCircle', 'Review due and upcoming Quran passages, prioritise weak portions and record your honest self-assessment.'],
  '/progress': ['Your memorisation & revision progress | HifdhCircle', 'See your personal memorised passages, revision outcomes, private notes and learning history.'],
  '/feedback': ['Private teacher feedback | HifdhCircle', 'Invite a trusted reviewer to comment on one selected passage and revoke access whenever you choose.'],
  '/circles': ['Your private Quran study circles | HifdhCircle', 'Create or join an invite-only learning circle and choose whether to share your progress summary.'],
  '/settings': ['Learning preferences & settings | HifdhCircle', 'Manage your profile, timezone, study days and personal revision intervals.'],
};

export function normalisePath(input: string) {
  const path = input.split(/[?#]/)[0] || '/';
  return path === '/' ? '/' : path.replace(/\/+$/, '');
}

export function siteOrigin(value = PUBLIC_SITE_URL) {
  if (!value) return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash
      || url.pathname !== '/' || url.hostname.endsWith('.replit.dev')
      || url.hostname === 'localhost') {
    throw new Error('PUBLIC_SITE_URL must be a verified HTTPS production origin, not a preview URL.');
  }
  return url.origin;
}

export function pageMeta(input: string) {
  const path = normalisePath(input);
  const exact = ROUTES[path];
  let content = exact;
  if (!content && /^\/plans\/[^/]+$/.test(path)) content = ['Your memorisation plan | HifdhCircle', 'Sessions, completed learning history and schedule settings for your private memorisation plan.'];
  if (!content && /^\/circles\/[^/]+$/.test(path)) content = ['Your private study circle | HifdhCircle', 'An invite-only learning circle with individually controlled progress sharing.'];
  if (!content && /^\/sign-(in|up)\//.test(path)) content = ROUTES[path.startsWith('/sign-in') ? '/sign-in' : '/sign-up'];
  return {
    path,
    title: content?.[0] ?? 'Page not found | HifdhCircle',
    description: content?.[1] ?? 'This page is not available. Return to HifdhCircle to continue your learning.',
    public: (PUBLIC_PATHS as readonly string[]).includes(path),
    known: Boolean(content),
  };
}

export function pageUrls(path: string, basePath = '/', origin = siteOrigin()) {
  if (!origin) return { canonical: '', image: '', home: '', logo: '' };
  const base = `/${basePath.split('/').filter(Boolean).join('/')}`.replace(/\/$/, '');
  const home = `${origin}${base}/`;
  return {
    home,
    canonical: path === '/' ? home : `${origin}${base}${normalisePath(path)}`,
    image: `${home}images/social-preview.png`,
    logo: `${home}logo.png`,
  };
}

export function robotsText(basePath = '/', origin = siteOrigin()) {
  if (!origin) return 'User-agent: *\nDisallow: /\n';
  // Let crawlers read the noindex tags on private shells. robots.txt is not access control.
  const urls = pageUrls('/', basePath, origin);
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${urls.home}sitemap.xml\n`;
}

export function sitemapXml(basePath = '/', origin = siteOrigin()) {
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const entries = origin ? PUBLIC_PATHS.map(path => `  <url><loc>${escape(pageUrls(path, basePath, origin).canonical)}</loc></url>`).join('\n') : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}
