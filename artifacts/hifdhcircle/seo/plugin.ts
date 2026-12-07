import type { Plugin } from 'vite';
import { renderSeoHtml } from './html.ts';
import { robotsText, sitemapXml } from './metadata.ts';

export function seoPlugin(basePath: string): Plugin {
  return {
    name: 'hifdhcircle-seo',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        // Vite rewrites SPA requests to /index.html internally. Keep the original
        // route so non-JavaScript clients receive the requested page's metadata.
        const requested = context.originalUrl ?? context.path;
        const path = requested.startsWith(basePath) ? `/${requested.slice(basePath.length)}` : requested;
        return renderSeoHtml(html, path.replace(/\/index\.html$/, '/') || '/', { production: false, basePath });
      },
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || '').split('?')[0];
        if (pathname === `${basePath}robots.txt` || pathname === `${basePath}sitemap.xml`) {
          res.setHeader('Content-Type', pathname.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8');
          // Development previews must never be indexed.
          res.setHeader('X-Robots-Tag', 'noindex');
          res.end(pathname.endsWith('.xml') ? sitemapXml(basePath, '') : robotsText(basePath, ''));
          return;
        }
        if (!pathname.includes('.') && !pathname.startsWith('/api/')) res.setHeader('X-Robots-Tag', 'noindex');
        next();
      });
    },
  };
}
