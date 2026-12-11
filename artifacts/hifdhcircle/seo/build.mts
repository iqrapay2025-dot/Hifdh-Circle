import { createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_PATHS, robotsText, sitemapXml, siteOrigin } from './metadata.ts';
import { renderSeoHtml } from './html.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'dist/public');
const basePath = process.env.BASE_PATH ?? '/';
if (!basePath.startsWith('/')) throw new Error(`Invalid BASE_PATH value: "${basePath}"`);
const template = await readFile(resolve(output, 'index.html'), 'utf8');
const server = await createServer({ configFile: resolve(root, 'vite.config.ts'), server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' });
try {
  const { renderPublicPage } = await server.ssrLoadModule('/seo/prerender.tsx');
  for (const path of PUBLIC_PATHS) {
    const content = renderPublicPage(path);
    if (!/<h1[\s>]/.test(content)) throw new Error(`Missing public page content: ${path}`);
    const destination = path === '/' ? 'index.html' : `${path.slice(1)}/index.html`;
    await mkdir(dirname(resolve(output, destination)), { recursive: true });
    const html = renderSeoHtml(template, path, { production: true, basePath })
      .replace('<div id="root"></div>', `<div id="root">${content}</div>`);
    await writeFile(resolve(output, destination), html);
  }
  // The static catch-all serves this noindex shell, never an indexable copy of home.
  await writeFile(resolve(output, 'app.html'), renderSeoHtml(template, '/dashboard', { production: true, basePath }));
  await writeFile(resolve(output, 'robots.txt'), robotsText(basePath));
  await writeFile(resolve(output, 'sitemap.xml'), sitemapXml(basePath));
  console.log(`Pre-rendered ${PUBLIC_PATHS.length} public pages. Search indexing: ${siteOrigin() ? 'enabled for verified production origin' : 'disabled until a production domain is verified'}.`);
} finally {
  await server.close();
}
