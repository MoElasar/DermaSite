// Shared helpers and the page shell (head, nav, footer) for every generated page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT = path.join(ROOT, 'assets', 'client');

/** The language being built: 'en', then 'ar' for the pages under /ar/ (build.mjs sets it; templates/i18n.mjs). */
export const build = { lang: 'en' };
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
  const model = o.model ? `<model-viewer src="${root}assets/client/models/${esc(o.model)}" alt="${esc(v.alt)}, in 3D" camera-controls auto-rotate auto-rotate-delay="1500" rotation-per-second="16deg" interaction-prompt="none" shadow-intensity="0.7" touch-action="pan-y"></model-viewer><p class="model-hint" aria-hidden="true">Drag to turn</p>` : '';
  const chips = o.model ? '' : o.callouts ? `<ul class="callouts" aria-label="Key figures">${o.callouts.slice(0, 3).map(([k, val], i) => `<li class="callout callout--${i + 1}" style="--i: ${i}"><span class="callout__v">${esc(val)}</span><span class="callout__k">${esc(k)}</span></li>`).join('')}</ul>` : '';
  if (v.mode === 'cut') {
    const [w, h] = imgSize(v.image);
    return `<div class="hero-visual frame vis-cut${o.model ? ' has-model' : ''}${h * 1.25 < 500 ? ' hero-visual--43' : ''} span-6 start-7" style="view-transition-name: p-${key}${o.tint ? `; --tint: ${o.tint}` : ''}">
          <span class="aura aura--cloud" aria-hidden="true"><i></i></span>
          ${img(root, v.image, v.alt, { cls: 'hero-cut', eager: true, sizes: `(max-width: 639px) 60vw, ${Math.min(w, 520)}px`, style: `--nw: ${w}; --nh: ${h}` })}${chips}${model}
        </div>`;
  }
  const pos = v.pos ? `object-position: ${v.pos}` : '';
  return `<div class="hero-visual frame frame--photo${o.model ? ' has-model' : ''}${v.mode === 'photo43' ? ' hero-visual--43' : ''} span-6 start-7" style="view-transition-name: p-${key}${v.bg ? `; background: ${v.bg}` : ''}">
          ${img(root, v.image, v.alt, { cls: 'frame__img', eager: true, sizes: '(max-width: 1023px) 100vw, 628px', style: pos })}${chips}${model}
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

/** The way back up the site from an inner page: [[words, address], ...] and then the page itself. */
export const trail = (root, steps, here) => `<p class="field__crumb">${steps.map(([label, href]) => `<a href="${root}${href}">${esc(label)}</a><span aria-hidden="true">/</span>`).join('')}${esc(here)}</p>`;

export function heroSplit(root, o) {
  const buttons = (o.buttons || []).map(([label, href, kind], i) => `<a class="btn btn--${kind || (i ? 'secondary' : 'primary')}" href="${href}">${esc(label)}${i === 0 ? arrow : ''}</a>`).join('');
  return `<section class="hero hero--split${o.cls ? ' ' + o.cls : ''}" data-enter aria-labelledby="hero-h">
    <div class="wrap">
      <div class="hero-text grid hero-split">
        <div class="hero-copy span-6">
          ${o.trail || ''}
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

/** The company as search engines read it (schema.org LocalBusiness): the same name, address, phone and hours as the
    contact page, which are also the ones the Google Business Profile should carry. The hours come from the line
    "hours" in content/site.json ("Sunday to Thursday, 9:00 to 17:00") and are left out if that line changes shape. */
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function business(site) {
  const m = /^(\w+) to (\w+), (\d{1,2}):(\d{2}) to (\d{1,2}):(\d{2})$/.exec(site.hours || '');
  const a = m ? WEEK.indexOf(m[1]) : -1, b = m ? WEEK.indexOf(m[2]) : -1;
  const hours = a >= 0 && b >= a ? { openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: WEEK.slice(a, b + 1), opens: `${m[3].padStart(2, '0')}:${m[4]}`, closes: `${m[5].padStart(2, '0')}:${m[6]}` }] } : {};
  const parts = site.address.split(', ');
  return {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': `${site.url}/#business`, name: site.name, description: site.tagline, url: site.url,
    logo: `${site.url}/assets/client/logo-dermacity-520.png`, image: `${site.url}/share.jpg`, email: site.email, telephone: site.phone, foundingDate: String(site.founded),
    address: { '@type': 'PostalAddress', streetAddress: parts.slice(0, -1).join(', '), addressLocality: parts[parts.length - 1], addressCountry: 'SA' },
    areaServed: { '@type': 'Country', name: 'Saudi Arabia' }, ...hours, sameAs: Object.values(site.social),
  };
}

/** An opening of words only. "ground" names what moves behind it when the pointer passes: "pixels", "dots" (the default),
    "lines", or "off" ("ground" in assets/derma/blocks.js). */
export function heroStatement(o) {
  const buttons = (o.buttons || []).map(([label, href, kind], i) => `<a class="btn btn--${i ? 'secondary' : 'primary'}" href="${href}"${kind === 'rate' ? ' data-rate-open' : ''}>${esc(label)}${i === 0 ? arrow : ''}</a>`).join('');
  return `<section class="hero hero--statement" data-enter aria-labelledby="hero-h">
    <span class="aura aura--side" aria-hidden="true"><i></i></span>${o.ground === 'off' ? '' : `
    <canvas class="pfield" data-pfield="${o.ground || 'dots'}" aria-hidden="true"></canvas>`}
    <div class="wrap"><div class="hero-text hero__in">
      <div>
        ${o.trail || ''}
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
/** The send button of a form. With a mouse or a finger it is held down to send (assets/derma/bits.js); the keyboard sends at once. */
export const holdButton = (label, hold = 'Hold to send') => `<button class="btn btn--primary holdbtn" type="submit" data-hold="${esc(hold)}"><span class="holdbtn__fill" aria-hidden="true"><svg viewBox="0 0 12 96" preserveAspectRatio="none"><path d="M0 0h4q8 6 0 12t0 12 0 12 0 12 0 12 0 12 0 12 0 12H0z"/></svg></span><span class="holdbtn__label">${esc(label)}</span></button>`;
/** The bell switch: a real checkbox, sent as updates=Yes when it is on (server/forms.mjs). */
export const bellToggle = (id, off = 'Email me product news', on = 'You will get product news') => `<label class="bell" for="${id}" data-bell>
                <input id="${id}" name="updates" type="checkbox" value="Yes">
                <span class="bell__btn">
                  <span class="bell__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><g class="bell__body"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M12 3.2v1.8"/></g><path class="bell__clap" d="M10 20.4a2 2 0 0 0 4 0"/></svg><i></i><i></i></span>
                  <span class="bell__label"><span class="bell__off">${esc(off)}</span><span class="bell__on">${esc(on)}</span></span>
                </span>
              </label>`;
/** One labelled field of a form: an input, a select (o.select: the choices) or a text area (o.area). */
export const formField = (id, label, o = {}) => `<div class="field${o.full ? ' field--full' : ''}"><label for="${id}">${label}</label>
              ${o.select ? `<select id="${id}" name="${o.name || id}"${o.prefill ? ` data-prefill="${o.prefill}"` : ''}>${o.select.map((x) => `<option>${esc(x)}</option>`).join('')}</select>` : o.area ? `<textarea id="${id}" name="${o.name || id}" rows="4"${o.required ? ` required aria-describedby="${id}-err"` : ''}></textarea>` : `<input id="${id}" name="${o.name || id}" type="${o.type || 'text'}"${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.type === 'tel' || o.type === 'email' ? ` inputmode="${o.type}"` : ''}${o.required ? ` required aria-describedby="${id}-err"` : ''}>`}
              ${o.required ? `<p class="field__error" id="${id}-err" hidden>${o.error}</p>` : ''}</div>`;
export const trapField = (id) => `<div class="form__hp" aria-hidden="true"><label for="${id}">Leave this field empty</label><input id="${id}" name="note2" type="text" tabindex="-1" autocomplete="off"></div>`;

/* ------------------------------------------------------------------ dates */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2025-07-10" -> "10 July 2025"; "2024-01" -> "January 2024". */
export function fmtDate(d) {
  const [y, m, day] = String(d).split('-').map(Number);
  return day ? `${day} ${MONTHS[m - 1]} ${y}` : `${MONTHS[m - 1]} ${y}`;
}

/* ------------------------------------------------------------------ the page shell */
const GLASS_FILTER = `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position: absolute"><defs><filter id="glass-f" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">
  <feImage x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>
  <feDisplacementMap in="SourceGraphic" in2="map" scale="-58" xChannelSelector="R" yChannelSelector="G" result="dr"/><feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
  <feDisplacementMap in="SourceGraphic" in2="map" scale="-52" xChannelSelector="R" yChannelSelector="G" result="dg"/><feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
  <feDisplacementMap in="SourceGraphic" in2="map" scale="-46" xChannelSelector="R" yChannelSelector="G" result="db"/><feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
  <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="out"/><feGaussianBlur in="out" stdDeviation="0.7"/>
</filter></defs></svg>`;

const logoLink = (root, href, lazy) => `<a class="nav__logo" href="${href}"><img src="${root}assets/client/logo-dermacity-260.png" srcset="${root}assets/client/logo-dermacity-260.png 1x, ${root}assets/client/logo-dermacity-520.png 2x" alt="Derma City" width="130" height="40"${lazy ? ' loading="lazy"' : ''}></a>`;
/** Where the logo leads: the About page is the main page of the site (index.html is the way in, with the two fields). */
const homeHref = (root, current) => (current === 'about' ? '#top' : `${root}about.html`);

/**
 * The bar at the top. Five main words, one for each part of the site, and two quieter ones on the far side:
 *
 *   About        the company: the main page, then its two pages (our story, mission and manifesto)
 *   Products     everything that is supplied, three ways in: by field, by brand, or the whole list
 *   Science      how the products work, the figures, the standards
 *   Training     the page's sections
 *   News         the page's sections and the latest articles
 *   Partners     (quiet) resources for clinics that already work with Derma City, and the ways to give feedback
 *   Contact      (quiet) the page's sections, and the direct lines
 *
 * A panel lists the pages of its part first, then the sections of the part's own page. A page names its sections
 * ("sections" in what its template returns: [label, '#id', line under it]) and build.mjs gathers them in
 * ctx.sections, so a panel never lists a section its page does not have.
 * On the way in (index.html, "gate") the bar holds the logo, the language link and one link into the site.
 */
function nav(ctx, root, current, request, gate, alt) {
  const { brands, products, news, site } = ctx;
  // the switch to the same page in the other language
  const lang = (cls) => (alt ? `<a class="${cls}" href="${alt.href}" lang="${alt.lang}" hreflang="${alt.lang}" dir="${alt.lang === 'ar' ? 'rtl' : 'ltr'}" translate="no">${alt.label}</a>` : '');
  if (gate) return `<header class="nav nav--gate">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    ${logoLink(root, '#top')}
    ${lang('gate__lang')}
    <a class="gate__about" href="${root}about.html">About ${esc(site.name)}${arrow}</a>
  </div>
</header>
${GLASS_FILTER}`;
  const S = ctx.sections || {};
  const fields = site.divisions || [];
  const cur = (k) => (current === k ? ' aria-current="page"' : '');
  const NLI = '\n              ';
  // a link of a panel: [words, address, the line under them, extra attributes]. An address inside the site starts at its top folder.
  const link = ([label, href, sub, attrs]) => `<a href="${/^(https?:|tel:|mailto:)/.test(href) ? esc(href) : root + href}"${attrs || ''}>${esc(label)}${sub ? `<span>${esc(sub)}</span>` : ''}</a>`;
  const col = (title, links, span = 3) => `<div class="menu-col${span ? ` span-${span}` : ''}">
              <p class="t-label">${esc(title)}</p>
              ${links.map(link).join(NLI)}
            </div>`;
  // the sections a page names for itself, one column a group
  const own = (file) => (S[file] || []).map((g) => col(g.title, g.links.map(([label, hash, sub]) => [label, file + (hash || ''), sub]))).join('\n            ');
  // what the part is, in one line, at the start of its panel
  const intro = (label, say) => `<div class="menu-intro span-3">
              <p class="t-label">${esc(label)}</p>
              <p class="menu-intro__say">${esc(say)}</p>
            </div>`;
  const card = (href, v, title, sub, tint) => `<a class="menu-card span-3 start-10${v.mode === 'cut' ? ' menu-card--cut' : ''}${v.keep ? ' menu-card--keep' : ''}" href="${root}${href}"${tint ? ` style="--tint: ${tint}"` : ''}>
              <div class="panel">${img(root, v.image, v.alt || '', { cls: 'frame__img', sizes: '300px', style: v.pos ? `object-position: ${v.pos}` : '' })}</div>
              <span class="t-card">${esc(title)}</span>
              <span class="t-small muted">${esc(sub)}</span>
            </a>`;
  const item = (key, label, file, panel, o = {}) => `<div class="nav__item${o.cls ? ' ' + o.cls : ''}">
        <a class="nav__link" href="${root}${file}"${cur(key)}>${esc(label)}</a>
        <div class="nav__menu">
          <div class="wrap grid${o.grid ? ' ' + o.grid : ''}">
            ${panel.filter(Boolean).join('\n            ')}
          </div>
        </div>
      </div>`;
  const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

  // the scenes on the field pages that show a technology at work
  const scenes = fields.flatMap((d) => ((S[`${d.slug}.html`] || [])[0] || { links: [] }).links.filter(([, hash]) => ['#prp', '#fillers', '#boosters'].includes(hash)).map(([label, hash]) => [label, `${d.slug}.html${hash}`, d.name]));
  const paged = brands.filter((b) => b.page);
  const latest = news.slice(0, 3);
  const directions = `https://www.openstreetmap.org/search?query=${encodeURIComponent(site.mapQuery)}`;

  return `<header class="nav">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    ${logoLink(root, homeHref(root, current))}
    <nav class="nav__links" aria-label="Main">
      ${item('about', 'About', 'about.html', [
        col('The company', [[`About ${site.name}`, 'about.html', site.identity], ['Our story', 'story.html', `Since ${site.founded}`], ['Mission and manifesto', 'manifesto.html', `${site.manifesto.length} commitments`]]),
        own('about.html'),
        card('index.html', { image: 'innovyal-models-four.webp', alt: 'Four women with clear, glowing skin, smiling, from the Innovyal campaign', pos: '50% 30%', keep: true }, 'Choose your field', 'Back to the way in'),
      ], { cls: 'nav__item--first' })}
      ${item('products', 'Products', 'products.html', [
        col('By field', fields.map((d) => [d.name, `${d.slug}.html`, d.sub])),
        col('By brand', [...paged.map((b) => [b.name, `brands/${b.slug}.html`, b.category]), ['All brands', 'brands.html', count(brands.length, 'brand')]]),
        col('All products', [['All products', 'products.html', count(products.length, 'product')], ['One by one', 'products.html#gallery'], ['The full list', 'products.html#list'], ['The range in numbers', 'brands.html#range']]),
        card('products.html#gallery', { image: 'jbp-curacen-group.webp', alt: 'A group of JBP Curacen Essence vials, one lying on its side', pos: '40% 50%' }, 'Every product has its own page', 'To open, share or print'),
      ])}
      ${item('science', 'Science', 'science.html', [
        intro('Science', 'How PRP, fillers and dermboosters work'),
        own('science.html'),
        scenes.length ? col('See it at work', scenes) : '',
        card('science.html#figures', { image: 'kysense-molecule.webp', alt: 'The Kysense molecule drawing in pale blue on deep blue' }, 'Clinical figures by product', 'The makers’ own published figures'),
      ])}
      ${item('training', 'Training', 'training.html', [
        intro('Training', 'Every product comes with training'),
        own('training.html'),
        col('Next', [['Request a rep visit', 'contact.html#visit', 'At your clinic'], ['Upcoming events', 'news.html#events']]),
        card('training.html', { image: 'regenlab-bct-ha-tubes.webp', alt: 'Two RegenLab Cellular Matrix tubes held up in a gloved hand', mode: 'cut' }, 'Education, education, education.', `${site.founder}, founder`, '#1d5a96'),
      ])}
      ${item('news', 'News', 'news.html', [
        intro('News', 'Company highlights, product updates and events'),
        own('news.html'),
        col('Latest articles', latest.map((a) => [a.title, `news/${a.slug}.html`, `${fmtDate(a.date)} · ${a.category}`]), 6),
      ])}
      ${item('partners', 'Partners', 'partners.html', [
        intro('Partners', 'Partner resources for clinics'),
        own('partners.html'),
        col('Your feedback', [['Share feedback', 'feedback.html', 'In your own words'], ['Rate this site', 'feedback.html', 'One tap', ' data-rate-open']]),
        card('partners.html#share', { image: 'shot-product.webp', alt: 'The Kysense Precise product page on this site, with its three sharing tools', pos: '50% 0' }, 'Product pages your clinic can share', `${products.length} to share`),
      ], { cls: 'nav__item--quiet nav__item--aside' })}
      ${item('contact', 'Contact', 'contact.html', [
        intro('Contact', site.address),
        own('contact.html'),
        col('Direct', [[site.phone, `tel:${site.phoneHref}`, 'Phone'], [site.email, `mailto:${site.email}`, 'Email'], ['Get directions', directions, 'OpenStreetMap', ' target="_blank" rel="noopener"']]),
        card('contact.html#visit', { image: 'innovyal-portrait-duo.webp', alt: 'Two women with clear, even skin, from the Innovyal campaign', pos: '40% 30%' }, 'Request a rep visit', `We call back ${site.hours}`),
      ], { cls: 'nav__item--quiet' })}${site.store && site.store.url ? `
      <div class="nav__item"><a class="nav__link" href="${site.store.url}">Store</a></div>` : ''}
    </nav>
    <div class="nav__actions">
      ${lang('nav__link nav__lang')}
      <a class="btn btn--primary" href="${request}">Request a rep visit</a>
    </div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>
  </div>
</header>
${GLASS_FILTER}`;
}

const SOCIAL = {
  instagram: ['Instagram', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>'],
  x: ['X', '<svg class="is-solid" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>'],
  youtube: ['YouTube', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.2 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none"/></svg>'],
};
const LINK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>';
/** The social accounts in content/site.json ("social"), as a row that loops (assets/derma/bits.js). Add an account there and it joins the row. */
function socialLoop(site) {
  const list = Object.entries(site.social || {}).filter(([, url]) => url);
  if (!list.length) return '';
  const item = ([key, url]) => {
    const [name, icon] = SOCIAL[key] || [key.charAt(0).toUpperCase() + key.slice(1), LINK_ICON];
    const handle = new URL(url).pathname.split('/').filter(Boolean).pop();
    return `<li><a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(site.name)} on ${esc(name)}">${icon}${esc(name)}${handle ? `<span>@${esc(handle.replace(/^@/, ''))}</span>` : ''}</a></li>`;
  };
  return `<div class="sloop" data-loop><ul class="sloop__track" aria-label="${esc(site.name)} on social media">${list.map(item).join('')}</ul></div>`;
}

/** A profile card: a person in content/site.json ("people": name, title, and a photo file in assets/client, or none for initials). */
export function profileCard(root, site, person) {
  const initials = person.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const face = person.photo ? img(root, person.photo, '', { sizes: '340px', subject: 'person' }) : `<span class="pcard__mono">${esc(initials)}</span>`;
  const mini = person.photo ? img(root, person.photo, '', { sizes: '38px', subject: 'person' }) : esc(initials);
  return `<article class="pcard" data-pcard aria-label="${esc(person.name)}, ${esc(person.title)}">
            <div class="pcard__in">
              <span class="aura" aria-hidden="true"><i></i></span>
              <div class="pcard__top"><h3 class="pcard__name">${esc(person.name)}</h3><p class="pcard__title">${esc(person.title)}</p></div>
              <div class="pcard__face" aria-hidden="true">${face}</div>
              <div class="pcard__bar"><span class="pcard__mini" aria-hidden="true">${mini}</span><span class="pcard__who"><b>${esc(site.name)}</b><span>${esc(site.address.split(',').pop().trim())}</span></span><a class="pcard__btn" href="mailto:${site.email}">Contact</a></div>
              <span class="pcard__holo" aria-hidden="true"></span><span class="pcard__glare" aria-hidden="true"></span>
            </div>
          </article>`;
}

/**
 * The close and the footer. The footer is a box with a rule down each side: the logo, the identity line and the
 * moving row of social accounts on the left, four columns of links on the right, and a striped bar along the foot
 * with the legal links (layout after shadcnblocks.com, Footer 51).
 */
function footer(ctx, root, current, p, request) {
  const { site, brands } = ctx;
  const li = (label, href) => `<li><a href="${href}">${esc(label)}</a></li>`;
  const fieldLinks = (site.divisions || []).map((d) => li(d.name, `${root}${d.slug}.html`)).join('');
  const brandLinks = brands.filter((b) => b.page).map((b) => li(b.name, `${root}brands/${b.slug}.html`)).join('');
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
    <div class="closing__links fbox">
      <div class="fbox__main">
        <div class="fbox__brand">
          ${logoLink(root, homeHref(root, current), true)}
          <p class="fbox__id">${esc(site.identity || site.tagline)}<span>${esc(site.tagline)}</span></p>
          ${socialLoop(site)}
        </div>
        <div class="fbox__cols">
          <div class="footer__col"><h3>Company</h3><ul>${li('About', `${root}about.html`)}${li('Our story', `${root}story.html`)}${li('Mission and manifesto', `${root}manifesto.html`)}${li('News', `${root}news.html`)}${li('Contact', `${root}contact.html`)}</ul></div>
          <div class="footer__col"><h3>Products</h3><ul>${fieldLinks}${li('All products', `${root}products.html`)}${li('All brands', `${root}brands.html`)}</ul></div>
          <div class="footer__col"><h3>Brands</h3><ul>${brandLinks}</ul></div>
          <div class="footer__col"><h3>For clinics</h3><ul>${li('Science', `${root}science.html`)}${li('Training', `${root}training.html`)}${li('Partner resources', `${root}partners.html`)}${li('Share feedback', `${root}feedback.html`)}</ul></div>
        </div>
      </div>
      <div class="fbox__bar">
        <span>&copy; ${new Date().getFullYear()} ${esc(site.name)}. <span class="credits">${credit}</span></span>
        <span class="fbox__legal"><a href="${root}privacy.html">Privacy</a><a href="${root}privacy.html#cookies">Cookies</a><a href="${root}feedback.html" data-rate-open>Rate this site</a></span>
      </div>
    </div>
  </div>
</footer>`;
}

// the five faces of the quick rating: the same head, a different mouth and brow each
const FACE = (mouth, extra = '') => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16.5"/><circle class="f-eye" cx="14.2" cy="16.5" r="1.7"/><circle class="f-eye" cx="25.8" cy="16.5" r="1.7"/><path d="${mouth}"/>${extra}</svg>`;
const FACES = [
  ['Poor', FACE('M13.5 27.5q6.5-6 13 0', '<path d="M11.5 12.2l5 1.6M28.5 12.2l-5 1.6"/>')],
  ['Fair', FACE('M14.5 26.5q5.5-2.6 11 0')],
  ['Good', FACE('M14.5 25.2h11')],
  ['Great', FACE('M13.5 23.8q6.5 5.4 13 0')],
  ['Superb', FACE('M12.6 22.6q7.4 9 14.8 0z', '<path d="M11.2 12.6q3-2.4 6 0M22.8 12.6q3-2.4 6 0"/>')],
];
/**
 * The quick rating, on every page: five faces over a slider from 1 to 5, in a dialog the footer's "Rate this site"
 * link opens (layout after shadcnblocks.com, Feedback 6). It is sent as the "quick" form (server/forms.mjs).
 * Without its script the link simply leads to the feedback page.
 */
function rateDialog(ctx, root) {
  const { site } = ctx;
  return `<dialog class="rate" data-rate aria-labelledby="rate-h">
  <form class="form rate__form" action="mailto:${site.email}?subject=Website%20rating" method="post" enctype="text/plain" data-endpoint="${formEndpoint(site, 'quick')}" data-sent="Thank you. Your rating is in." data-failed="${esc(formFailed(site))}" novalidate>
    <h2 id="rate-h">How was your visit to this site?</h2>
    <p class="rate__sub">Move the slider. Your rating goes to the ${esc(site.name)} team, with no name on it.</p>
    <div class="rate__faces" aria-hidden="true">${FACES.map(([, svg], i) => `<span class="rate__face" data-v="${i + 1}">${svg}</span>`).join('')}</div>
    <input class="rate__range" id="rate-range" name="rating" type="range" min="1" max="5" step="1" value="4" aria-label="Your rating, from 1 (poor) to 5 (superb)">
    <div class="rate__nums" aria-hidden="true">${FACES.map((_, i) => `<span>${i + 1}</span>`).join('')}</div>
    <p class="rate__say"><output class="rate__pill" for="rate-range" data-words="${FACES.map(([w]) => w).join(',')}">Great</output></p>
    ${trapField('rate-note2')}
    <div class="rate__actions">
      <button class="btn btn--secondary" type="button" data-rate-close>Close</button>
      <button class="btn btn--primary" type="submit">Send rating</button>
    </div>
    <p class="form__status" role="status" data-form-status></p>
    <p class="rate__more"><a class="link" href="${root}feedback.html">Write feedback in your own words</a></p>
  </form>
</dialog>`;
}

/**
 * Where to go next: three cards at the foot of a page, so no page is a dead end. A page names its next steps by key
 * ("next" in what its template returns, for example ['science', 'training', 'news']); the words are kept here so
 * every page says them the same way.
 */
const NEXT_GO = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
function nextSteps(ctx, root, keys) {
  if (!keys || !keys.length) return '';
  const { site, brands, products } = ctx;
  const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
  const all = {
    about: [`About ${site.name}`, 'about.html', site.identity],
    story: ['Our story', 'story.html', `Since ${site.founded}`],
    manifesto: ['Mission and manifesto', 'manifesto.html', `${site.manifesto.length} commitments`],
    products: ['Products', 'products.html', n(products.length, 'product')],
    brands: ['All brands', 'brands.html', n(brands.length, 'brand')],
    science: ['Science', 'science.html', 'How PRP, fillers and dermboosters work'],
    training: ['Training', 'training.html', 'Every product comes with training'],
    news: ['News', 'news.html', 'Company highlights, product updates and events'],
    events: ['Upcoming events', 'news.html#events', 'Courses, symposia and congresses'],
    partners: ['Partner resources', 'partners.html', 'Partner resources for clinics'],
    feedback: ['Share feedback', 'feedback.html', 'In your own words'],
    visit: ['Request a rep visit', 'contact.html#visit', 'At your clinic'],
  };
  const list = keys.map((k) => (Array.isArray(k) ? k : all[k]));
  return `
  <section class="section section--flow next no-print" aria-labelledby="next-h">
    <div class="wrap">
      <h2 class="t-label next__h" id="next-h">Where to next</h2>
      <div class="next__row">
        ${list.map(([label, href, sub], i) => `<a class="next__card" href="${root}${href}"><span class="next__no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="next__t">${esc(label)}</span>${sub ? `<span class="next__s">${esc(sub)}</span>` : ''}<span class="next__go" aria-hidden="true">${NEXT_GO}</span></a>`).join('\n        ')}
      </div>
    </div>
  </section>`;
}

/** The floating action button: the ways to reach Derma City, one tap away on every page (assets/derma/bits.js). */
function fabMenu(ctx, root, request) {
  const { site } = ctx;
  const items = [
    ['Request a rep visit', request, '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M9 15l2 2 4-4"/></svg>'],
    [`Call ${site.phone}`, `tel:${site.phoneHref}`, '<svg viewBox="0 0 24 24"><path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/></svg>'],
    ['Email us', `mailto:${site.email}`, '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 6 8-6"/></svg>'],
    ['Get directions', `https://www.openstreetmap.org/search?query=${encodeURIComponent(site.mapQuery)}`, '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'],
  ];
  return `<div class="fab no-print" data-fab>
  <ul class="fab__menu" id="fab-menu" style="--n: ${items.length}">${items.map(([label, href, icon], i) => `<li><a class="fab__item" href="${href}" style="--i: ${items.length - 1 - i}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><span class="fab__label">${esc(label)}</span><span class="fab__icon" aria-hidden="true">${icon}</span></a></li>`).join('')}</ul>
  <button class="fab__btn" type="button" aria-expanded="false" aria-controls="fab-menu" aria-label="Contact ${esc(site.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
</div>`;
}

/**
 * Wrap a page body in the site shell and return the HTML.
 * p: { file, title, description, current, body, moments: [ids], diagram, map, closeH2, jsonld, root, request, gate, sections, next }
 * request: where the page's "Request a rep visit" buttons lead when it is not plain contact.html#visit: the contact
 * page points at its own form ('#visit'), and a field page gives a function of root, so its field is already chosen.
 * sections: the page's own sections, for its panel in the bar (see nav above).
 * next: the keys of up to three next steps, shown as cards at the foot of the page (see nextSteps above).
 * gate: the way in (index.html): the bar holds only the logo and one link, and there is no footer.
 * root: the path back to the site's top folder. Worked out from the file's depth; the "not found" page sets "/"
 * because the server shows it at any address.
 */
export function page(ctx, p) {
  const depth = p.file.split('/').length - 1;
  const root = p.root ?? '../'.repeat(depth);
  const request = typeof p.request === 'function' ? p.request(root) : p.request || `${root}contact.html#visit`;
  const moments = (p.moments || []).map((id) => `<link rel="modulepreload" href="${root}assets/moments/${id}/moment.js">`).join('\n');
  const desc = esc(p.description);
  // the same page in the other language: English at /<file>, Arabic at /ar/<file> (the "not found" page has one language)
  const ar = p.lang === 'ar';
  const alt = p.file === '404.html' ? null : ar ? { href: `${root}../${p.file}`, lang: 'en', label: 'English' } : { href: `${root}ar/${p.file}`, lang: 'ar', label: 'العربية' };
  const address = (l) => `${ctx.site.url}/${l === 'ar' ? 'ar/' : ''}${p.file === 'index.html' ? '' : p.file}`;
  const arabicFace = ar ? '"IBM Plex Sans Arabic", ' : '';
  return `<!doctype html>
<html lang="${ar ? 'ar" dir="rtl' : 'en'}" data-type="product" data-radius="soft" data-ground="sky" data-buttons="pill" data-motion>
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
<link rel="canonical" href="${address(ar ? 'ar' : 'en')}">${alt ? `
<link rel="alternate" hreflang="en" href="${address('en')}">
<link rel="alternate" hreflang="ar" href="${address('ar')}">
<link rel="alternate" hreflang="x-default" href="${address('en')}">` : ''}
<meta name="site-kind" content="tech">
<meta name="page-type" content="product">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,400..700&family=Geist+Mono:wght@400..500&family=Newsreader:ital,opsz,wght@0,6..72,400..500;1,6..72,400..500${ar ? '&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700' : ''}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${root}assets/system.css">
<link rel="stylesheet" href="${root}assets/ui/cards.css">
<link rel="stylesheet" href="${root}assets/motion/motion.css">
<link rel="stylesheet" href="${root}assets/backgrounds/backgrounds.css">
<link rel="stylesheet" href="${root}assets/layout/layout.css">
<link rel="stylesheet" href="${root}assets/icons/icon.css">
<style>
:root {
  --p-bg: #ffffff; --p-surface: #f2f5f8; --p-ink: #1f2b4d; --p-muted: #535d77;
  --p-accent: #007eb4; --p-accent-ink: #ffffff; --p-action: #007eb4; --p-action-ink: #ffffff;
  --p-inv-bg: #1f2b4d; --p-inv-surface: #2c3859; --p-inv-ink: #ffffff; --p-inv-muted: #a2a8b8;
  --p-inv-accent: #007eb4; --p-inv-accent-ink: #ffffff; --p-inv-action: #007eb4; --p-inv-action-ink: #ffffff;
  --font-display: "Mona Sans", ${arabicFace}system-ui, sans-serif;
  --font-serif: "Newsreader", ${arabicFace}Georgia, "Times New Roman", serif;
  --font-text: "Mona Sans", ${arabicFace}system-ui, sans-serif;
  --font-mono: "Geist Mono", ${arabicFace}ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 500;
  --display-tracking: -0.03em;
  --display-tracking-xl: -0.038em;
  --display-stretch: 96%;
  --ly-scale: 0.96;
}
</style>
${p.diagram ? `<link rel="stylesheet" href="${root}assets/diagrams/diagram.css">\n` : ''}${p.map ? `<link rel="stylesheet" href="${root}assets/components/base.css">\n<link rel="stylesheet" href="${root}assets/components/fx-map/component.css">\n` : ''}<link rel="stylesheet" href="${root}assets/derma/site.css?v=${ctx.v}">
<link rel="stylesheet" href="${root}assets/derma/bits.css?v=${ctx.v}">
<link rel="stylesheet" href="${root}assets/derma/blocks.css?v=${ctx.v}">${ar ? `
<link rel="stylesheet" href="${root}assets/derma/rtl.css?v=${ctx.v}">` : ''}
${p.door ? `<script>addEventListener('pagereveal',function(e){try{var r=document.referrer,p=new URL(r).pathname;if(e.viewTransition&&r.indexOf(location.origin)===0&&(p==='/'||p==='/ar/'||p.slice(-11)==='/index.html'))e.viewTransition.types.add('door')}catch(_){}})</script>
` : ""}<script>document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)</script>
<script src="${root}assets/backgrounds/backgrounds.js"></script>
${moments ? `<script>document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)</script>
<link rel="modulepreload" href="${root}assets/moments/moments.js">
<link rel="modulepreload" href="${root}assets/moments/lib.js">
${moments}
` : ''}${p.jsonld ? `<script type="application/ld+json">${JSON.stringify(p.jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body${p.gate ? ' class="is-gate"' : ''}>
<!-- Generated by build.mjs from content/ and templates/. Edit those, then run: node build.mjs -->
<div class="flow" data-flow aria-hidden="true"${p.tint ? ` style="--flow-a: ${p.tint}"` : ""}><canvas></canvas></div>
${nav(ctx, root, p.current, request, p.gate, alt)}

<main id="top">
${typeof p.body === 'function' ? p.body(root) : p.body}${nextSteps(ctx, root, p.next)}
</main>

${p.gate ? '' : `${footer(ctx, root, p.current, p, request)}

${fabMenu(ctx, root, request)}

${rateDialog(ctx, root)}
`}
<script type="module" src="${root}assets/system.js"></script>
<script type="module" src="${root}assets/motion/motion.js"></script>
<script type="module" src="${root}assets/layout/layout.js"></script>
${p.diagram ? `<script type="module" src="${root}assets/diagrams/mount.js"></script>\n` : ''}<script type="module" src="${root}assets/derma/site.js?v=${ctx.v}"></script>
<script type="module" src="${root}assets/derma/interactive.js?v=${ctx.v}"></script>
<script src="${root}assets/derma/vendor/lenis.min.js" defer></script>
<script type="module" src="${root}assets/derma/bits.js?v=${ctx.v}"></script>
<script type="module" src="${root}assets/derma/blocks.js?v=${ctx.v}"></script>${p.model3d ? `\n<script type="module" src="${root}assets/derma/vendor/model-viewer.min.js"></script>` : ''}
<script>(function(){var f=location.protocol==='file:',l=/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname),r=matchMedia('(prefers-reduced-motion: reduce)').matches;if(!f&&!(l&&r))return;var d=document.createElement('div');d.setAttribute('role','status');d.style.cssText='position:fixed;left:16px;right:16px;bottom:16px;z-index:999;background:#1f2b4d;color:#fff;font:500 15px/1.5 system-ui,sans-serif;padding:14px 18px;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.3)';d.textContent=f?'This page was opened as a file, so its animations and interactive parts are switched off. Double-click "Preview site.bat" in the project folder instead.':'Preview note: this device has animations turned off, so you are seeing the still version. On Windows: Settings, Accessibility, Visual effects, Animation effects.';document.body.appendChild(d);})();</script>
</body>
</html>
`;
}
