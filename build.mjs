// Builds the Derma City site from content/ and templates/. No dependencies: run "node build.mjs".
//
//   content/site.json           company details, clients, the history and the standards
//   content/brands.json         the brands (a brand with "page": true gets brands/<slug>.html)
//   content/products/*.json     one file per product  -> products/<slug>.html
//   content/news/*.md           one file per article  -> news/<slug>.html
//   content/ar.json             the Arabic of every text   -> the same pages again under ar/
//
// See README.md for how to add a product, a brand or a news article.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { ROOT, page, build } from './templates/lib.mjs';
import { translator, localise } from './templates/i18n.mjs';
import gate, { fieldPage } from './templates/home.mjs';
import { about, story, manifestoPage } from './templates/about.mjs';
import { contact } from './templates/contact.mjs';
import { productPage, brandPage, productsIndex } from './templates/catalog.mjs';
import { brandsIndex } from './templates/brands.mjs';
import { science, training, newsIndex, article, partners, feedback, privacy, notFound } from './templates/pages.mjs';

const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const dir = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => !f.startsWith('.')).sort();

const site = json('content/site.json');
const brands = json('content/brands.json');
const brandOrder = brands.map((b) => b.slug);

// the fields (content/site.json, "divisions"): each gets a page, and every brand names the fields it belongs to
const fields = site.divisions || [];
for (const d of fields) for (const k of ['slug', 'name', 'sub', 'lead', 'hero']) if (!d[k]) throw new Error(`content/site.json: the field "${d.slug || d.name}" has no "${k}"`);
if (fields.length) for (const b of brands) {
  if (!b.division || !b.division.length) throw new Error(`content/brands.json: "${b.slug}" has no "division" (one or more of: ${fields.map((d) => d.slug).join(', ')})`);
  for (const k of b.division) if (!fields.some((d) => d.slug === k)) throw new Error(`content/brands.json: "${b.slug}" names the field "${k}", which is not in content/site.json`);
}

const products = dir('content/products').filter((f) => f.endsWith('.json')).map((f) => json(`content/products/${f}`))
  .sort((a, b) => brandOrder.indexOf(a.brand) - brandOrder.indexOf(b.brand) || (a.order || 0) - (b.order || 0));
for (const p of products) if (!brandOrder.includes(p.brand)) throw new Error(`content/products/${p.slug}.json: brand "${p.brand}" is not in content/brands.json`);

// a news file: "key: value" lines between two --- lines, then the article in Markdown
for (const p of products) if (p.model && !fs.existsSync(path.join(ROOT, 'assets/client/models', p.model))) throw new Error(`content/products/${p.slug}.json: the 3D file "${p.model}" is not in assets/client/models/`);

const news = dir('content/news').filter((f) => f.endsWith('.md')).map((f) => {
  const m = fs.readFileSync(path.join(ROOT, 'content/news', f), 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`content/news/${f}: start the file with a --- block of "key: value" lines`);
  const a = { slug: f.replace(/\.md$/, ''), body: m[2] };
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) a[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  for (const k of ['title', 'date', 'category', 'summary', 'image', 'imageAlt']) if (!a[k]) throw new Error(`content/news/${f}: "${k}" is missing`);
  return a;
}).sort((a, b) => b.date.localeCompare(a.date));

// a short fingerprint of the site's own styles and scripts, added to their addresses
const v = crypto.createHash('md5').update(['site.css', 'site.js', 'interactive.js', 'bits.css', 'bits.js', 'blocks.css', 'blocks.js', 'rtl.css', 'prp3d.js', 'face3d.js'].map((f) => fs.readFileSync(path.join(ROOT, 'assets/derma', f))).join('')).digest('hex').slice(0, 8);
const ctx = { site, brands, products, news, v };
// the list of pages; made once for each language, because a page works out some of its words as it is made.
// Each page names its own sections; they are gathered in ctx.sections for the panels of the bar (templates/lib.mjs, nav).
const makePages = () => {
  const list = [
    gate(ctx), about(ctx), story(ctx), manifestoPage(ctx), productsIndex(ctx), ...fields.map((d) => fieldPage(ctx, d)), brandsIndex(ctx), science(ctx), training(ctx), newsIndex(ctx), partners(ctx), contact(ctx), feedback(ctx), privacy(ctx), notFound(ctx),
    ...brands.filter((b) => b.page).map((b) => brandPage(ctx, b)),
    ...products.map((p) => productPage(ctx, p)),
    ...news.map((a) => article(ctx, a)),
  ];
  ctx.sections = Object.fromEntries(list.filter((p) => p.sections).map((p) => [p.file, Array.isArray(p.sections[0]) ? [{ title: 'On this page', links: p.sections }] : p.sections]));
  return list;
};
const pages = makePages();

for (const d of ['brands', 'products', 'news', 'ar', 'ar/brands', 'ar/products', 'ar/news']) {
  const abs = path.join(ROOT, d);
  fs.mkdirSync(abs, { recursive: true });
  for (const f of fs.readdirSync(abs)) if (f.endsWith('.html')) fs.unlinkSync(path.join(abs, f));   // drop pages whose content file is gone
}
for (const p of pages) fs.writeFileSync(path.join(ROOT, p.file), page(ctx, p));

// the Arabic pages: every page again under /ar/, its text taken from content/ar.json (templates/i18n.mjs).
// A text with no Arabic yet stays in English on the page and is listed in content/ar.todo.json.
const dict = json('content/ar.json');
const t = translator(dict);
build.lang = 'ar';
const arPages = makePages().filter((p) => p.file !== '404.html');
for (const p of arPages) fs.writeFileSync(path.join(ROOT, 'ar', p.file), localise(page(ctx, { ...p, lang: 'ar' }), t, p.file));
build.lang = 'en';
const todo = path.join(ROOT, 'content/ar.todo.json');
if (t.missing.size) fs.writeFileSync(todo, JSON.stringify(Object.fromEntries([...t.missing].map(([text]) => [text, ''])), null, 2) + '\n');
else if (fs.existsSync(todo)) fs.unlinkSync(todo);

// content/redirects.json: every old address must lead to a page that exists
if (fs.existsSync(path.join(ROOT, 'content/redirects.json'))) {
  for (const [from, to] of Object.entries(json('content/redirects.json'))) {
    const file = to.split('#')[0].replace(/^\//, '') || 'index.html';
    if (!pages.some((p) => p.file === file)) throw new Error(`content/redirects.json: "${from}" leads to "${to}", which is not a page`);
  }
}

// the sitemap: each page with its address in both languages
const listed = pages.filter((p) => !['privacy.html', '404.html'].includes(p.file));
const loc = (p, ar) => `${site.url}/${ar ? 'ar/' : ''}${p.file === 'index.html' ? '' : p.file}`;
const both = (p) => `<xhtml:link rel="alternate" hreflang="en" href="${loc(p)}"/><xhtml:link rel="alternate" hreflang="ar" href="${loc(p, true)}"/>`;
const urls = listed.flatMap((p) => [`  <url><loc>${loc(p)}</loc>${both(p)}</url>`, `  <url><loc>${loc(p, true)}</loc>${both(p)}</url>`]).join('\n');
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /inbox\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`);

console.log(`built ${pages.length - 1} pages and the "not found" page: ${products.length} products, ${brands.filter((b) => b.page).length} brands, ${news.length} news articles`);
console.log(`built ${arPages.length} Arabic pages under /ar/${t.missing.size ? `: ${t.missing.size} texts have no Arabic yet and stay in English (listed in content/ar.todo.json)` : ': every text has its Arabic'}`);
if (t.missing.size <= 12) for (const [text, where] of t.missing) console.log(`  "${text}" on ${[...where].slice(0, 3).join(', ')}${where.size > 3 ? ` and ${where.size - 3} more` : ''}`);
