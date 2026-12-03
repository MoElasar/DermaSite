// Builds the Derma City site from content/ and templates/. No dependencies: run "node build.mjs".
//
//   content/site.json           company details, clients, milestones
//   content/brands.json         the brands (a brand with "page": true gets brands/<slug>.html)
//   content/products/*.json     one file per product  -> products/<slug>.html
//   content/news/*.md           one file per article  -> news/<slug>.html
//
// See README.md for how to add a product, a brand or a news article.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { ROOT, page } from './templates/lib.mjs';
import home from './templates/home.mjs';
import { productPage, brandPage, productsIndex } from './templates/catalog.mjs';
import { about, science, newsIndex, article, partners, feedback, privacy, notFound } from './templates/pages.mjs';

const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const dir = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => !f.startsWith('.')).sort();

const site = json('content/site.json');
const brands = json('content/brands.json');
const brandOrder = brands.map((b) => b.slug);

const products = dir('content/products').filter((f) => f.endsWith('.json')).map((f) => json(`content/products/${f}`))
  .sort((a, b) => brandOrder.indexOf(a.brand) - brandOrder.indexOf(b.brand) || (a.order || 0) - (b.order || 0));
for (const p of products) if (!brandOrder.includes(p.brand)) throw new Error(`content/products/${p.slug}.json: brand "${p.brand}" is not in content/brands.json`);

// a news file: "key: value" lines between two --- lines, then the article in Markdown
const news = dir('content/news').filter((f) => f.endsWith('.md')).map((f) => {
  const m = fs.readFileSync(path.join(ROOT, 'content/news', f), 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`content/news/${f}: start the file with a --- block of "key: value" lines`);
  const a = { slug: f.replace(/\.md$/, ''), body: m[2] };
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) a[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  for (const k of ['title', 'date', 'category', 'summary', 'image', 'imageAlt']) if (!a[k]) throw new Error(`content/news/${f}: "${k}" is missing`);
  return a;
}).sort((a, b) => b.date.localeCompare(a.date));

// a short fingerprint of the site's own styles and scripts, added to their addresses
const v = crypto.createHash('md5').update(['site.css', 'site.js', 'interactive.js'].map((f) => fs.readFileSync(path.join(ROOT, 'assets/derma', f))).join('')).digest('hex').slice(0, 8);
const ctx = { site, brands, products, news, v };
const pages = [
  home(ctx), productsIndex(ctx), about(ctx), science(ctx), newsIndex(ctx), partners(ctx), feedback(ctx), privacy(ctx), notFound(ctx),
  ...brands.filter((b) => b.page).map((b) => brandPage(ctx, b)),
  ...products.map((p) => productPage(ctx, p)),
  ...news.map((a) => article(ctx, a)),
];

for (const d of ['brands', 'products', 'news']) {
  const abs = path.join(ROOT, d);
  fs.mkdirSync(abs, { recursive: true });
  for (const f of fs.readdirSync(abs)) if (f.endsWith('.html')) fs.unlinkSync(path.join(abs, f));   // drop pages whose content file is gone
}
for (const p of pages) fs.writeFileSync(path.join(ROOT, p.file), page(ctx, p));

// content/redirects.json: every old address must lead to a page that exists
if (fs.existsSync(path.join(ROOT, 'content/redirects.json'))) {
  for (const [from, to] of Object.entries(json('content/redirects.json'))) {
    const file = to.split('#')[0].replace(/^\//, '') || 'index.html';
    if (!pages.some((p) => p.file === file)) throw new Error(`content/redirects.json: "${from}" leads to "${to}", which is not a page`);
  }
}

const urls = pages.filter((p) => !['privacy.html', '404.html'].includes(p.file)).map((p) => `  <url><loc>${site.url}/${p.file === 'index.html' ? '' : p.file}</loc></url>`).join('\n');
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /inbox\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`);

console.log(`built ${pages.length - 1} pages and the "not found" page: ${products.length} products, ${brands.filter((b) => b.page).length} brands, ${news.length} news articles`);
