import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const output = new URL('../dist/public/', import.meta.url);
const titles = new Set();
for (const path of ['index.html', 'privacy/index.html', 'terms/index.html']) {
  const html = await readFile(new URL(path, output), 'utf8');
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  assert.ok(title, `${path}: title missing`);
  assert.ok(!titles.has(title), `${path}: duplicate title`);
  titles.add(title);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${path}: expected one H1`);
  assert.equal((html.match(/<main[\s>]/g) || []).length, 1, `${path}: expected one main`);
  assert.ok(!html.includes('<div id="root"></div>'), `${path}: public content was not pre-rendered`);
  assert.ok(!/Update this description|built on Replit/.test(html), `${path}: placeholder copy`);
  assert.match(html, /property="og:title"/);
  assert.match(html, /name="twitter:description"/);
  for (const image of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(image[0], /\balt=/);
    assert.match(image[0], /\bwidth=/);
    assert.match(image[0], /\bheight=/);
  }
  for (const script of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(script[1]);
  console.log(`PASS: ${path} contains initial HTML content, one H1/main, unique metadata and dimensioned images.`);
}
const shell = await readFile(new URL('app.html', output), 'utf8');
assert.match(shell, /name="robots" content="noindex, follow"/);
assert.match(shell, /<div id="root"><\/div>/);
assert.doesNotMatch(shell, /rel="canonical"|application\/ld\+json/);
console.log('PASS: private fallback is noindex and contains no public landing content or canonical.');
const sitemap = await readFile(new URL('sitemap.xml', output), 'utf8');
assert.doesNotMatch(sitemap, /dashboard|sign-in|circles|feedback|replit\.dev/);
const png = await readFile(new URL('images/social-preview.png', output));
assert.equal(png.readUInt32BE(16), 1200);
assert.equal(png.readUInt32BE(20), 630);
console.log(`PASS: private URLs excluded from sitemap; branded social image is 1200×630 (${fileURLToPath(new URL('images/social-preview.png', output))}).`);
