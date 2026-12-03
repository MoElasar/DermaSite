// Shared helpers and the page shell (head, nav, footer) for every generated page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT = path.join(ROOT, 'assets', 'client');

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ------------------------------------------------------------------ images */
const sizeCache = new Map();
export function imgSize(file) {
  if (sizeCache.has(file)) return sizeCache.get(file);
  const b = fs.readFileSync(path.join(CLIENT, file));
  let wh = null;
  if (b.toString('ascii', 1, 4) === 'PNG') wh = [b.readUInt32BE(16), b.readUInt32BE(20)];
  else if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const t = b.toString('ascii', 12, 16);
    if (t === 'VP8 ') wh = [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    else if (t === 'VP8L') { const n = b.readUInt32LE(21); wh = [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1]; }
    else if (t === 'VP8X') wh = [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  }
  if (!wh) throw new Error(`cannot read the size of assets/client/${file} (use .webp or .png)`);
  sizeCache.set(file, wh);
  return wh;
}

let clientFiles = null;
// smaller copies of an image, named <name>-<width>.<ext>, are picked up as its srcset
function variants(file) {
  clientFiles ??= fs.readdirSync(CLIENT);
  const ext = path.extname(file), base = file.slice(0, -ext.length);
  const re = new RegExp('^' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '-(\\d+)\\' + ext + '$');
  return clientFiles.map((f) => { const m = f.match(re); return m ? { w: +m[1], file: f } : null; }).filter(Boolean).sort((a, b) => a.w - b.w);
}

/** An <img> for a file in assets/client, with its size, srcset and lazy loading filled in. */
export function img(root, file, alt, o = {}) {
  const [w, h] = imgSize(file);
  const vs = variants(file).filter((v) => v.w < w);
  let srcset = '';
  if (vs.length) {
    const all = [...vs, { w, file }];
    srcset = ` srcset="${all.map((v) => `${root}assets/client/${v.file} ${v.w}w`).join(', ')}" sizes="${o.sizes || '100vw'}"`;
  }
  const cls = o.cls ? ` class="${o.cls}"` : '';
  const load = o.eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"';
  const style = o.style ? ` style="${o.style}"` : '';
  const attrs = o.attrs ? ' ' + o.attrs : '';
  return `<img${cls} src="${root}assets/client/${file}"${srcset} alt="${esc(alt)}" width="${w}" height="${h}"${load}${style}${attrs} data-source="${o.source || 'client'}" data-subject="${o.subject || 'product'}">`;
}

/* ------------------------------------------------------------------ small parts */
export const arrow = '<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';
const chev = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const facts = (list, cls = 'facts') => `<dl class="${cls}">${list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;

/** A row of steps drawn by the diagram kit: steps are [label, sub, icon]. */
export function stepsDiagram(alt, steps, size = [1200, 240], orient = 'h', still = false) {
  const spec = { layout: 'timeline', orient, size, alt, steps: steps.map(([label, sub, icon], i) => ({ label, sub, icon, ...(i === steps.length - 1 ? { done: true } : {}) })) };
  return `<div class="dg" data-diagram${still ? ' data-dg-still' : ''}><script type="application/json">${JSON.stringify(spec).replace(/</g, '\\u003c')}</script></div>`;
}

let fxSeed = 0;
const seedOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 89, 7) + 5;
const GLASS = '{"ribWidth":30,"distortion":0.6,"highlight":0.22,"shadow":0.12,"blur":0.12,"speed":0.025,"calm":0.15,"calmX":0.5,"calmY":0.5}';

/** The picture of a split hero: a cut-out standing on fluted glass, or a photograph in its frame. */
export function heroVisual(root, v, key, o = {}) {
  const chips = o.callouts ? `<ul class="callouts" aria-label="Key figures">${o.callouts.slice(0, 3).map(([k, val], i) => `<li class="callout callout--${i + 1}" style="--i: ${i}"><span class="callout__v">${esc(val)}</span><span class="callout__k">${esc(k)}</span></li>`).join('')}</ul>` : '';
  if (v.mode === 'cut') {
    const [w, h] = imgSize(v.image);
    return `<div class="hero-visual frame vis-cut${h * 1.25 < 500 ? ' hero-visual--43' : ''} span-6 start-7" style="view-transition-name: p-${key}${o.tint ? `; --tint: ${o.tint}` : ''}">
          <span class="aura aura--cloud" aria-hidden="true"><i></i></span>
          ${img(root, v.image, v.alt, { cls: 'hero-cut', eager: true, sizes: `(max-width: 639px) 60vw, ${Math.min(w, 520)}px`, style: `--nw: ${w}; --nh: ${h}` })}${chips}
        </div>`;
  }
  const pos = v.pos ? `object-position: ${v.pos}` : '';
  return `<div class="hero-visual frame frame--photo${v.mode === 'photo43' ? ' hero-visual--43' : ''} span-6 start-7" style="view-transition-name: p-${key}${v.bg ? `; background: ${v.bg}` : ''}">
          ${img(root, v.image, v.alt, { cls: 'frame__img', eager: true, sizes: '(max-width: 1023px) 100vw, 628px', style: pos })}${chips}
        </div>`;
}

/** A picture in a section frame: cover (a photograph) or contain (a cut-out or drawing at its own size). */
export function sectionFrame(root, v, cls = 'span-6 start-7') {
  if (v.mode === 'contain' || v.mode === 'cut') {
    const [w, h] = imgSize(v.image);
    return `<div class="frame frame--photo frame--contain ${cls}" style="background: ${v.bg || 'var(--surface)'}">
          ${img(root, v.image, v.alt, { cls: 'frame-cut', sizes: `(max-width: 639px) 60vw, ${Math.min(w, 480)}px`, style: `--nw: ${w}; --nh: ${h}` })}
        </div>`;
  }
  return `<div class="frame frame--photo ${cls}">
          ${img(root, v.image, v.alt, { cls: 'frame__img', sizes: '(max-width: 1023px) 100vw, 628px', style: v.pos ? `object-position: ${v.pos}` : '' })}
        </div>`;
}

export function heroSplit(root, o) {
  const buttons = (o.buttons || []).map(([label, href, kind], i) => `<a class="btn btn--${kind || (i ? 'secondary' : 'primary')}" href="${href}">${esc(label)}${i === 0 ? arrow : ''}</a>`).join('');
  return `<section class="hero hero--split${o.cls ? ' ' + o.cls : ''}" data-enter aria-labelledby="hero-h">
    <div class="wrap">
      <div class="hero-text grid hero-split">
        <div class="hero-copy span-6">
          ${o.crumb ? `<p class="hero-notice">${o.crumb}</p>` : ''}
          ${o.logo || ''}
          <h1 id="hero-h">${esc(o.h1)}</h1>
          <p class="t-lead">${esc(o.lead)}</p>
          <div class="btn-row">${buttons}</div>
          ${o.facts ? facts(o.facts, 'hero-facts') : ''}
        </div>
        ${heroVisual(root, o.visual, o.key, o)}
      </div>
    </div>
  </section>`;
}

export function heroStatement(o) {
  const buttons = (o.buttons || []).map(([label, href], i) => `<a class="btn btn--${i ? 'secondary' : 'primary'}" href="${href}">${esc(label)}${i === 0 ? arrow : ''}</a>`).join('');
  return `<section class="hero hero--statement" data-enter aria-labelledby="hero-h">
    <span class="aura aura--side" aria-hidden="true"><i></i></span>
    <div class="wrap"><div class="hero-text hero__in">
      <div>
        ${o.crumb ? `<p class="hero-notice">${o.crumb}</p>` : ''}
        <h1 id="hero-h">${esc(o.h1)}</h1>
        <p class="hero__lead">${esc(o.lead)}</p>
        ${buttons ? `<div class="btn-row">${buttons}</div>` : ''}
      </div>
      ${o.facts ? facts(o.facts, 'hero__facts') : ''}
    </div></div>
  </section>`;
}

/** The three sharing tools every product and news page carries (requirement 7). */
export function shareRow(url, title) {
  const text = encodeURIComponent(`${title} ${url}`);
  return `<div class="share-row no-print" data-share-url="${esc(url)}" data-share-title="${esc(title)}">
          <button class="link" type="button" data-copy-link>Copy the link</button>
          <a class="link" href="https://wa.me/?text=${text}" target="_blank" rel="noopener">Share on WhatsApp</a>
          <button class="link" type="button" data-print>Print this page</button>
        </div>`;
}

/* ------------------------------------------------------------------ forms */
/** Where a form is sent: "<site.forms.endpoint>/<key>". Empty when the site has no server: the form then opens the mail app. */
export const formEndpoint = (site, key) => (site.forms && site.forms.endpoint ? `${site.forms.endpoint.replace(/\/+$/, '')}/${key}` : '');
/** What a form says when it could not be sent. */
export const formFailed = (site) => `Not sent. What you wrote is still here. Try again, or call ${site.phone}.`;
/** A field no person sees or fills in. The server drops a form that arrives with it filled (server/forms.mjs, TRAP). */
export const trapField = (id) => `<div class="form__hp" aria-hidden="true"><label for="${id}">Leave this field empty</label><input id="${id}" name="note2" type="text" tabindex="-1" autocomplete="off"></div>`;

/* ------------------------------------------------------------------ dates */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2025-07-10" -> "10 July 2025"; "2024-01" -> "January 2024". */
export function fmtDate(d) {
  const [y, m, day] = String(d).split('-').map(Number);
  return day ? `${day} ${MONTHS[m - 1]} ${y}` : `${MONTHS[m - 1]} ${y}`;
}

/* ------------------------------------------------------------------ the page shell */
function nav(ctx, root, current) {
  const { brands, products } = ctx;
  const cur = (k) => (current === k ? ' aria-current="page"' : '');
  const col = (slug) => {
    const b = brands.find((x) => x.slug === slug);
    const links = products.filter((p) => p.brand === slug).map((p) => `<a href="${root}products/${p.slug}.html">${esc(p.short || p.name)}<span>${esc(p.tag || p.kind)}</span></a>`).join('\n              ');
    return `<div class="menu-col span-3">
              <p class="t-label">${esc(b.name)}</p>
              ${links}
            </div>`;
  };
  const request = current === 'home' ? '#request' : `${root}index.html#request`;
  return `<header class="nav">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    <a class="nav__logo" href="${current === 'home' ? '#top' : root + 'index.html'}"><img src="${root}assets/client/logo-dermacity-130.png" srcset="${root}assets/client/logo-dermacity-130.png 1x, ${root}assets/client/logo-dermacity-260.png 2x" alt="Derma City" width="130" height="40"></a>
    <nav class="nav__links" aria-label="Main">
      <div class="nav__item">
        <a class="nav__link" href="${root}products.html"${cur('products')}>Products ${chev}</a>
        <div class="nav__menu">
          <div class="wrap grid">
            ${col('regenlab')}
            ${col('kysense')}
            ${col('innovyal')}
            <a class="menu-card span-3" href="${root}brands/jbp.html">
              <div class="panel">${img(root, 'jbp-ampoules-640.webp', 'A burgundy case of amber JBP placenta extract vials', { cls: 'frame__img' })}</div>
              <span class="t-card">JBP placenta extract</span>
              <span class="t-small muted">Curacen Essence and GHC</span>
            </a>
          </div>
        </div>
      </div>
      <div class="nav__item"><a class="nav__link" href="${root}science.html"${cur('science')}>Science</a></div>
      <div class="nav__item"><a class="nav__link" href="${root}news.html"${cur('news')}>News</a></div>
      <div class="nav__item"><a class="nav__link" href="${root}partners.html"${cur('partners')}>Partners</a></div>
      <div class="nav__item"><a class="nav__link" href="${root}about.html"${cur('about')}>About</a></div>${ctx.site.store && ctx.site.store.url ? `
      <div class="nav__item"><a class="nav__link" href="${ctx.site.store.url}">Store</a></div>` : ''}
    </nav>
    <div class="nav__actions">
      <a class="btn btn--primary" href="${request}">Request a rep visit</a>
    </div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>
  </div>
</header>`;
}

function footer(ctx, root, current, p) {
  const { site, brands } = ctx;
  const request = current === 'home' ? '#request' : `${root}index.html#request`;
  const brandLinks = brands.filter((b) => b.page).map((b) => `<li><a href="${root}brands/${b.slug}.html">${esc(b.name)}</a></li>`).join('');
  const credit = p.map ? 'Map data &copy; OpenStreetMap contributors. Product names and logos are trademarks of their owners.' : 'Product names and logos are trademarks of their owners.';
  return `<footer class="footer closing" id="contact" aria-labelledby="close-h">
  <div class="wrap">
    <div class="closing__cta close--type">
      <div class="section-head">
        <h2 id="close-h">${esc(p.closeH2 || 'Stock RegenLab, Kysense and Innovyal at your clinic')}</h2>
        <p class="t-small muted">${esc(site.address)}. ${esc(site.hours)}.</p>
      </div>
      <a class="btn btn--primary btn--xl btn--wide" href="${request}">Request a rep visit${arrow}</a>
    </div>
    <div class="closing__links">
      <div class="grid">
        <div class="span-4 stack-4">
          <a class="nav__logo" href="${current === 'home' ? '#top' : root + 'index.html'}"><img src="${root}assets/client/logo-dermacity-130.png" srcset="${root}assets/client/logo-dermacity-130.png 1x, ${root}assets/client/logo-dermacity-260.png 2x" alt="Derma City" width="130" height="40" loading="lazy"></a>
          <p class="footer__lede">${esc(site.tagline)}</p>
        </div>
        <div class="span-2 footer__col"><h3>Products</h3><ul>${brandLinks}<li><a href="${root}products.html">All products</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Company</h3><ul><li><a href="${root}about.html">About</a></li><li><a href="${root}science.html">Science</a></li><li><a href="${root}news.html">News</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Partners</h3><ul><li><a href="${root}partners.html">Partner resources</a></li><li><a href="${root}partners.html#visuals">Request visuals</a></li><li><a href="${root}feedback.html">Share feedback</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Contact</h3><ul><li><a href="mailto:${site.email}">${site.email}</a></li><li><a href="https://www.openstreetmap.org/search?query=${encodeURIComponent(site.mapQuery)}">Get directions</a></li><li><a href="${site.social.instagram}">Instagram</a></li><li><a href="${site.social.x}">X</a></li></ul></div>
      </div>
      <div class="footer__legal">
        <span>&copy; ${new Date().getFullYear()} Derma City &nbsp; <a href="${root}privacy.html">Privacy</a></span>
        <span class="credits">${credit}</span>
      </div>
    </div>
  </div>
</footer>`;
}

/**
 * Wrap a page body in the site shell and return the HTML.
 * p: { file, title, description, current, body, moments: [ids], diagram, map, closeH2, jsonld, bare, root }
 * root: the path back to the site's top folder. Worked out from the file's depth; the "not found" page sets "/"
 * because the server shows it at any address.
 */
export function page(ctx, p) {
  const depth = p.file.split('/').length - 1;
  const root = p.root ?? '../'.repeat(depth);
  const moments = (p.moments || []).map((id) => `<link rel="modulepreload" href="${root}assets/moments/${id}/moment.js">`).join('\n');
  const desc = esc(p.description);
  return `<!doctype html>
<html lang="en" data-type="product" data-radius="soft" data-ground="sky" data-buttons="pill" data-motion>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="${p.article ? 'article' : 'website'}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${ctx.site.url}/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}favicon.png" type="image/png">
<link rel="apple-touch-icon" href="${root}apple-touch-icon.png">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${ctx.site.url}/${p.file === 'index.html' ? '' : p.file}">
<meta name="site-kind" content="tech">
<meta name="page-type" content="product">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,400..600&family=Geist+Mono:wght@400..500&family=Newsreader:opsz,wght@6..72,400..500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${root}assets/system.css">
<link rel="stylesheet" href="${root}assets/ui/cards.css">
<link rel="stylesheet" href="${root}assets/motion/motion.css">
<link rel="stylesheet" href="${root}assets/backgrounds/backgrounds.css">
<link rel="stylesheet" href="${root}assets/layout/layout.css">
<link rel="stylesheet" href="${root}assets/icons/icon.css">
<style>
:root {
  --p-bg: #ffffff; --p-surface: #f2f5f8; --p-ink: #1f2b4d; --p-muted: #5f6984;
  --p-accent: #007eb4; --p-accent-ink: #ffffff; --p-action: #007eb4; --p-action-ink: #ffffff;
  --p-inv-bg: #1f2b4d; --p-inv-surface: #2c3859; --p-inv-ink: #ffffff; --p-inv-muted: #a2a8b8;
  --p-inv-accent: #007eb4; --p-inv-accent-ink: #ffffff; --p-inv-action: #007eb4; --p-inv-action-ink: #ffffff;
  --font-display: "Newsreader", Georgia, "Times New Roman", serif;
  --font-text: "Mona Sans", system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 400;
  --display-tracking: -0.015em;
  --display-tracking-xl: -0.022em;
  --display-stretch: 100%;
  --ly-scale: 0.96;
}
</style>
${p.diagram ? `<link rel="stylesheet" href="${root}assets/diagrams/diagram.css">\n` : ''}${p.map ? `<link rel="stylesheet" href="${root}assets/components/base.css">\n<link rel="stylesheet" href="${root}assets/components/fx-map/component.css">\n` : ''}<link rel="stylesheet" href="${root}assets/derma/site.css?v=${ctx.v}">
<script>document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)</script>
<script src="${root}assets/backgrounds/backgrounds.js"></script>
${moments ? `<script>document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)</script>
<link rel="modulepreload" href="${root}assets/moments/moments.js">
<link rel="modulepreload" href="${root}assets/moments/lib.js">
${moments}
` : ''}${p.jsonld ? `<script type="application/ld+json">${JSON.stringify(p.jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<!-- Generated by build.mjs from content/ and templates/. Edit those, then run: node build.mjs -->
${nav(ctx, root, p.current)}

<main id="top">
${typeof p.body === 'function' ? p.body(root) : p.body}
</main>

${footer(ctx, root, p.current, p)}

<script type="module" src="${root}assets/system.js"></script>
<script type="module" src="${root}assets/motion/motion.js"></script>
<script type="module" src="${root}assets/layout/layout.js"></script>
${p.diagram ? `<script type="module" src="${root}assets/diagrams/mount.js"></script>\n` : ''}<script type="module" src="${root}assets/derma/site.js?v=${ctx.v}"></script>
<script type="module" src="${root}assets/derma/interactive.js?v=${ctx.v}"></script>
<script>(function(){var f=location.protocol==='file:',l=/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname),r=matchMedia('(prefers-reduced-motion: reduce)').matches;if(!f&&!(l&&r))return;var d=document.createElement('div');d.setAttribute('role','status');d.style.cssText='position:fixed;left:16px;right:16px;bottom:16px;z-index:999;background:#1f2b4d;color:#fff;font:500 15px/1.5 system-ui,sans-serif;padding:14px 18px;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.3)';d.textContent=f?'This page was opened as a file, so its animations and interactive parts are switched off. Double-click "Preview site.bat" in the project folder instead.':'Preview note: this device has animations turned off, so you are seeing the still version. On Windows: Settings, Accessibility, Visual effects, Animation effects.';document.body.appendChild(d);})();</script>
</body>
</html>
`;
}
