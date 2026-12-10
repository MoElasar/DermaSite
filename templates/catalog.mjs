// Product pages, brand pages and the products index: all generated from content/products and content/brands.json.
import { esc, img, facts, stepsDiagram, heroSplit, heroStatement, sectionFrame, shareRow, trail } from './lib.mjs';
import { faceSection } from './face.mjs';

// "PRP kit" stays as it is, "Dermbooster" becomes "dermbooster" inside a sentence
const lowerFirst = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const CARD_SIZES = '(max-width: 639px) 342px, (max-width: 1023px) 340px, 628px';

function band(id, moment, s) {
  return `  <section class="section ground-inverse band" id="${id}" aria-labelledby="${id}-h" data-moment="${moment}" data-moment-opts='{"from": "base"}'>
    <div class="wrap">
      <div class="section-head">
        <h2 id="${id}-h">${esc(s.heading)} <span class="muted">${esc(s.muted)}</span></h2>
        <p>${esc(s.lead)}</p>
      </div>
      ${s.steps ? `<div class="frame frame--steps" data-visual>
        ${stepsDiagram(s.alt, s.steps)}
      </div>` : ''}
      ${facts(s.facts)}
    </div>
  </section>`;
}

// The science of a product, told while the page scrolls: the section holds the screen, the product stays in the middle
// and the steps pass one at a time ("story" in assets/derma/blocks.js). With scripts off, or with "reduce motion" on,
// the same section shows every step at once.
function story(root, s, visual, tint) {
  const n = s.steps.length, two = (i) => String(i).padStart(2, '0');
  return `  <section class="section ground-inverse story" id="science" aria-labelledby="science-h" data-story style="--n: ${n}${tint ? `; --tint: ${tint}` : ''}">
    <div class="story__pin">
      <div class="wrap story__grid">
        <div class="story__head">
          <p class="kicker">The science</p>
          <h2 id="science-h">${esc(s.heading)} <span class="muted">${esc(s.muted)}</span></h2>
          <p class="story__lead">${esc(s.lead)}</p>
        </div>
        <div class="story__stage${visual.mode === 'cut' ? ' story__stage--cut' : ''}" aria-hidden="true">
          <span class="story__halo"></span>
          <svg class="story__ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/><circle class="story__arc" cx="50" cy="50" r="48" pathLength="1"/></svg>
          ${img(root, visual.image, '', { cls: 'story__img', sizes: '(max-width: 639px) 56vw, 380px', style: visual.pos ? `object-position: ${visual.pos}` : '' })}
          <span class="story__num" data-of="${two(n)}">01</span>
        </div>
        <ol class="story__steps">
          ${s.steps.map(([label, sub], i) => `<li${i ? '' : ' class="is-on"'}><span class="story__n">${two(i + 1)}</span><h3>${esc(label)}</h3><p>${esc(sub)}</p></li>`).join('\n          ')}
        </ol>
        ${facts(s.facts, 'facts story__facts')}
      </div>
    </div>
  </section>`;
}

/* ---- the parts a product or brand page may add from the maker's own documents (all optional) ----
   use       "In the clinic": what the maker prints about using the product, as rows beside a picture.
             { heading, lead?, rows: [[name, value]], image: { image, alt, pos? }, caption?, source }
             A value may be a figure out of a total, [3.5, 4]: it is drawn as dots ("volumizing power").
   docs      Pages of the maker's documents, as pictures that open at full size (assets/derma/blocks.js, docs).
             { heading, muted, lead?, items: [{ image, alt, title, note, source, group? }] }
             Items that name a group get a row of chips to show one group at a time.
   evidence  What the maker reports, each statement with where it is printed.
             { heading, muted, note, items: [[statement, source]] }
   A product may name its brand instead ("docs": "louna-fillers") to show the brand's own, or give a list of the
   brand's pictures ("docs": ["louna-doc-range.webp", ...]) to show only those, in that order. */
const dots = ([v, of]) => `<span class="power" role="img" aria-label="${v} of ${of}"><span class="power__dots" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i${v >= i + 1 ? ' class="is-on"' : v > i ? ' class="is-half"' : ''}></i>`).join('')}</span><span class="power__v" aria-hidden="true">${v} of ${of}</span></span>`;

const tinted = (t) => (t ? ` style="--tint: ${t}"` : '');

function clinic(root, u, tint) {
  return `  <section class="section clinic" id="use" aria-labelledby="use-h"${tinted(tint)}>
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-6 clinic__text">
          <p class="kicker">In the clinic</p>
          <h2 id="use-h">${esc(u.heading)}</h2>
          ${u.lead ? `<p class="t-lead">${esc(u.lead)}</p>` : ''}
          <ul class="rows rows--spec clinic__rows">
            ${u.rows.map(([k, v]) => `<li><span class="rows__name">${esc(k)}</span><span class="rows__value">${Array.isArray(v) ? dots(v) : esc(v)}</span></li>`).join('\n            ')}
          </ul>
          <p class="t-small muted clinic__src">${esc(u.source)}</p>
        </div>
        <figure class="clinic__pic span-5 start-8">
          <div class="frame frame--photo">${img(root, u.image.image, u.image.alt, { cls: 'frame__img', sizes: '(max-width: 1023px) 100vw, 520px', style: u.image.pos ? `object-position: ${u.image.pos}` : '' })}</div>
          ${u.caption ? `<figcaption class="t-small muted">${esc(u.caption)}</figcaption>` : ''}
        </figure>
      </div>
    </div>
  </section>`;
}

function docsGallery(root, d, tint) {
  const groups = [...new Set(d.items.map((x) => x.group).filter(Boolean))];
  const chips = groups.length > 1 ? `<div class="docs__chips no-print" role="group" aria-label="Show one group of pages" data-docs-chips hidden>
        <button class="docs__chip" type="button" aria-pressed="true" data-docs-group="">All ${d.items.length} pages</button>
        ${groups.map((g) => `<button class="docs__chip" type="button" aria-pressed="false" data-docs-group="${esc(g)}">${esc(g)}</button>`).join('\n        ')}
      </div>` : '';
  return `  <section class="section docs" id="documents" aria-labelledby="documents-h" data-docs${tinted(tint)}>
    <div class="wrap">
      <div class="section-head">
        <p class="kicker">Documents</p>
        <h2 id="documents-h">${esc(d.heading)} <span class="muted">${esc(d.muted)}</span></h2>
        ${d.lead ? `<p>${esc(d.lead)}</p>` : ''}
      </div>
      ${chips}
      <ul class="docs__grid">
        ${d.items.map((x, i) => `<li class="docs__item" style="--i: ${i}"${x.group ? ` data-group="${esc(x.group)}"` : ''}><a class="docs__open" href="${root}assets/client/${x.image}" data-doc>
          <span class="docs__pic">${img(root, x.image, x.alt, { sizes: '(max-width: 639px) 46vw, (max-width: 1023px) 31vw, 400px', subject: 'document' })}</span>
          <span class="docs__t">${esc(x.title)}</span>
          <span class="docs__n">${esc(x.note)}</span>
          <span class="docs__s">${esc(x.source)}</span>
        </a></li>`).join('\n        ')}
      </ul>
    </div>
    <dialog class="lightbox" data-docs-dialog aria-label="A page of the maker's documents">
      <div class="lightbox__stage"><img alt="" decoding="async"></div>
      <div class="lightbox__bar">
        <div class="lightbox__words"><p class="lightbox__t"></p><p class="lightbox__n"></p><p class="lightbox__s"></p></div>
        <div class="lightbox__nav">
          <button class="lightbox__btn" type="button" data-docs-step="-1" aria-label="Previous page"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5"/></svg></button>
          <span class="lightbox__count" aria-live="polite"></span>
          <button class="lightbox__btn" type="button" data-docs-step="1" aria-label="Next page"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>
          <button class="btn btn--secondary" type="button" data-docs-close>Close</button>
        </div>
      </div>
    </dialog>
  </section>`;
}

function evidence(e, tint) {
  return `  <section class="section evidence" id="evidence" aria-labelledby="evidence-h"${tinted(tint)}>
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-4 evidence__head">
          <p class="kicker">Evidence</p>
          <h2 id="evidence-h">${esc(e.heading)} <span class="muted">${esc(e.muted)}</span></h2>
          <p class="t-small muted">${esc(e.note)}</p>
        </div>
        <div class="evidence__body span-7 start-6">
          <p class="evidence__text">${e.items.map(([say], i) => `<span>${esc(say)}</span><sup><a href="#ref-${i + 1}" aria-label="Reference ${i + 1}">${i + 1}</a></sup>`).join(' ')}</p>
          <ol class="evidence__refs" aria-label="References">
            ${e.items.map(([, src], i) => `<li id="ref-${i + 1}">${esc(src)}</li>`).join('\n            ')}
          </ol>
        </div>
      </div>
    </div>
  </section>`;
}

// the brand's own block, or the pictures a product picks from it
function fromBrand(own, brands, key) {
  if (!own) return null;
  if (typeof own === 'string') { const b = brands.find((x) => x.slug === own); if (!b || !b[key]) throw new Error(`"${key}": the brand "${own}" has none in content/brands.json`); return b[key]; }
  return own;
}
function pickDocs(own, brand) {
  if (!Array.isArray(own)) return own;
  if (!brand.docs) throw new Error(`"docs": the brand "${brand.slug}" has none in content/brands.json`);
  return { ...brand.docs, items: own.map((file) => { const x = brand.docs.items.find((y) => y.image === file); if (!x) throw new Error(`"docs": "${file}" is not among the documents of "${brand.slug}"`); return { ...x, group: undefined }; }) };
}

// the row under the hero that names the parts of a long page and leads to each
const jump = (links, tint) => `  <nav class="jump no-print" aria-label="On this page" data-jump${tinted(tint)}>
    <div class="wrap"><ul class="jump__row">${links.map(([label, id]) => `<li><a href="#${id}">${esc(label)}</a></li>`).join('')}</ul></div>
  </nav>`;

// a linked card for a product (or its brand) in a "more from this brand" row
export function productCard(root, p, span) {
  const cut = p.hero.mode === 'cut';
  return `<article class="card card--open span-${span}">
          <div class="tile__media brand-media range-media${cut ? ' brand-media--cut' : ''}" style="view-transition-name: p-${p.slug}${p.hero.bg ? `; background: ${p.hero.bg}` : ''}">${img(root, p.hero.image, p.hero.alt, { sizes: cut ? '(max-width: 639px) 40vw, 260px' : CARD_SIZES, style: p.hero.pos ? `object-position: ${p.hero.pos}` : '' })}</div>
          <h3>${esc(p.h1)}</h3>
          <p>${esc(p.summary)}</p>
          <a class="link" href="${root}products/${p.slug}.html">See ${esc(p.short || p.name)}</a>
        </article>`;
}

export function brandCard(root, b, span) {
  return `<article class="card card--open span-${span}">
          ${b.logo ? `<div class="tile__media brand-media range-media brand-media--logo">${img(root, b.logo, b.name, { sizes: '260px', style: '--logo-w: 260px', subject: 'logo' })}</div>` : `<div class="tile__media brand-media range-media brand-media--word"><span>${esc(b.name)}</span></div>`}
          <h3>The ${esc(b.name)} brand</h3>
          <p>${esc(b.tile.line)}</p>
          <a class="link" href="${root}brands/${b.slug}.html">See the ${esc(b.name)} brand</a>
        </article>`;
}

export function productPage(ctx, p) {
  const brand = ctx.brands.find((b) => b.slug === p.brand);
  const science = p.science === brand.slug ? brand.tech : p.science;
  const specsImage = typeof p.specsImage === 'string' ? brand.specsImage : p.specsImage;
  const others = ctx.products.filter((x) => x.brand === p.brand && x.slug !== p.slug);
  const url = `${ctx.site.url}/products/${p.slug}.html`;
  const docs = pickDocs(fromBrand(p.docs, ctx.brands, 'docs'), brand);
  const proof = fromBrand(p.evidence, ctx.brands, 'evidence');
  const parts = [['The science', 'science'], p.use && ['In the clinic', 'use'], ['Specifications', 'specs'], docs && ['Documents', 'documents'], proof && ['Evidence', 'evidence'], ['More from the brand', 'range']].filter(Boolean);
  const body = (root) => {
    const request = `${root}contact.html?brand=${encodeURIComponent(brand.name)}#visit`;
    const cards = others.length >= 3 ? others.slice(0, 3).map((o) => productCard(root, o, 4)) : others.length === 2 ? [...others.map((o) => productCard(root, o, 4)), brandCard(root, brand, 4)] : [...others.map((o) => productCard(root, o, 6)), brandCard(root, brand, 6)];
    return `${heroSplit(root, { trail: trail(root, [['Products', 'products.html'], [brand.name, `brands/${brand.slug}.html`]], p.short || p.name), h1: p.h1, lead: p.lead, facts: p.heroFacts, visual: p.hero, key: p.slug, tint: brand.tint, model: p.model, callouts: p.callouts === false ? null : science.facts, logo: brand.logo ? `<a class="hero-brand" href="${root}brands/${brand.slug}.html" aria-label="${esc(brand.name)}: see the brand">${img(root, brand.logo, brand.name, { eager: true, sizes: '190px', subject: 'logo' })}</a>` : `<a class="hero-brand hero-brand--word" href="${root}brands/${brand.slug}.html" aria-label="${esc(brand.name)}: see the brand">${esc(brand.name)}</a>`, buttons: [['Request a rep visit', request], p.buy ? ['Buy online', p.buy] : ['See the specifications', '#specs']] })}

${parts.length > 3 ? `${jump(parts, brand.tint)}\n\n` : ''}${science.steps ? story(root, science, p.hero, brand.tint) : band('science', 'line-carries-colour', science)}

${p.use ? `${clinic(root, p.use, brand.tint)}\n\n` : ''}  <section class="section" id="specs" aria-labelledby="specs-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5">
          <p class="kicker">Specifications</p>
          <h2 id="specs-h">${esc(p.name)} specifications</h2>
          <ul class="rows rows--spec spec-rows">
            ${p.specs.map(([k, v]) => `<li${/\S{24,}/.test(String(v)) ? ' class="is-long"' : ''}><span class="rows__name">${esc(k)}</span><span class="rows__value">${esc(v)}</span></li>`).join('\n            ')}
          </ul>
          ${shareRow(url, `${p.name}, ${lowerFirst(p.kind)}, from Derma City:`)}
        </div>
        ${sectionFrame(root, specsImage)}
      </div>
    </div>
  </section>

${docs ? `${docsGallery(root, docs, brand.tint)}\n\n` : ''}${proof ? `${evidence(proof, brand.tint)}\n\n` : ''}  <section class="section no-print" id="range" aria-labelledby="range-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="range-h">${others.length ? `More ${esc(brand.name)} products` : `More from ${esc(brand.name)}`}</h2></div>
        <a class="link" href="${root}products.html">See all products</a>
      </div>
      <div class="grid range-grid range-grid--${cards.length}">
        ${cards.join('\n        ')}
      </div>
    </div>
  </section>

  <div class="buybar no-print" data-buybar hidden>
    <p><strong>${esc(p.name)}</strong> <span>${esc(p.kind)}</span></p>
    <a class="btn btn--primary" href="${request}">Request a rep visit</a>
  </div>`;
  };
  return {
    file: `products/${p.slug}.html`, model3d: Boolean(p.model), current: 'products', tint: brand.tint, diagram: false, next: ['products', 'science', 'training'],
    title: `${p.name}: ${lowerFirst(p.kind)} | Derma City`,
    description: p.lead,
    moments: ['line-carries-colour'],
    closeH2: `Stock ${p.name} at your clinic`,
    jsonld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.lead, brand: { '@type': 'Brand', name: brand.name }, category: p.category, url },
    body,
  };
}

export function brandPage(ctx, b) {
  const items = ctx.products.filter((p) => p.brand === b.slug);
  const body = (root) => {
    const request = `${root}contact.html?brand=${encodeURIComponent(b.name)}#visit`;
    const anyCut = items.some((p) => p.hero.mode === 'cut');
    const range = items.length >= 3
      ? `<div class="grid grid--top" data-peek>
        <div class="span-5 stack-5">
          ${b.rangeLead ? `<p class="t-lead">${esc(b.rangeLead)}</p>` : ''}
          <ul class="rows">
            ${items.map((p) => `<li data-peek-to="${p.slug}"><span class="rows__name"><a href="${root}products/${p.slug}.html">${esc(p.short || p.name)}</a></span><p>${esc(p.summary)}</p><span class="rows__value">${esc(p.tag || p.category)}</span></li>`).join('\n            ')}
          </ul>
        </div>
        <div class="frame frame--photo ${anyCut ? 'frame--peekcut' : 'frame--box'} span-6 start-7">
          ${items.map((p, i) => img(root, p.hero.image, p.hero.alt, { cls: 'frame__img', sizes: '(max-width: 639px) 342px, (max-width: 1023px) 340px, 628px', attrs: `data-peek-for="${p.slug}"${i ? ' hidden' : ''}` })).join('\n          ')}
        </div>
      </div>`
      : `<div class="grid range-grid range-grid--2">
        ${items.map((p) => productCard(root, p, 6)).join('\n        ')}
      </div>`;
    return `${heroSplit(root, { trail: trail(root, [['Products', 'products.html'], ['Brands', 'brands.html']], b.name), h1: b.h1, lead: b.lead, facts: b.heroFacts, visual: b.hero, key: b.slug, tint: b.tint, buttons: [['Request a rep visit', request], [items.length === 1 ? `See ${items[0].short || items[0].name}` : `See the ${items.length} products`, '#range']] })}

  <section class="section" id="range" aria-labelledby="range-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="range-h">${esc(b.rangeHeading)}</h2></div>
        <a class="link" href="${root}products.html">See all products</a>
      </div>
      ${range}
    </div>
  </section>

${b.face ? `${faceSection(root, b, ctx.products)}\n\n` : ''}${band('technology', 'iris-opens', b.tech)}${b.docs ? `\n\n${docsGallery(root, b.docs, b.tint)}` : ''}${b.evidence ? `\n\n${evidence(b.evidence, b.tint)}` : ''}`;
  };
  return {
    file: `brands/${b.slug}.html`, current: 'products', tint: b.tint, diagram: !!b.tech.steps, next: ['brands', 'science', 'training'],
    title: `${b.name}: ${lowerFirst(b.category)} for clinics in Saudi Arabia | Derma City`,
    description: b.lead,
    moments: ['iris-opens'],
    closeH2: `Stock ${b.name} at your clinic`,
    body,
  };
}

/* products.html: the page above everything that is supplied. Three ways in, in this order: by field (a card for each
   field in content/site.json), one by one (the stack), and the whole list. The brands as a whole are on brands.html. */
function fieldCard(ctx, root, d) {
  const mine = ctx.brands.filter((b) => (b.division || []).includes(d.slug));
  const items = ctx.products.filter((p) => mine.some((b) => b.slug === p.brand));
  const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
  const v = d.hero, cut = v.mode === 'cut';
  return `<article class="card card--open span-6 fieldcard" style="--tint: ${d.tint || '#007eb4'}">
          <a class="tile__media brand-media fieldcard__media${cut ? ' brand-media--cut' : ''}" href="${root}${d.slug}.html" tabindex="-1" aria-hidden="true">${img(root, v.image, '', { sizes: cut ? '(max-width: 639px) 40vw, 260px' : CARD_SIZES, style: v.pos ? `object-position: ${v.pos}` : '' })}</a>
          <h3>${esc(d.name)}</h3>
          <p>${esc(d.sub)}. ${n(mine.length, 'brand')}, ${n(items.length, 'product')}.</p>
          <a class="link" href="${root}${d.slug}.html">See ${esc(d.name)}</a>
        </article>`;
}

export function productsIndex(ctx) {
  const { products, brands, site } = ctx;
  const fields = site.divisions || [];
  const without = brands.filter((b) => !b.page);
  const body = (root) => `${heroStatement({ ground: 'pixels',
    h1: 'Products for aesthetic clinics in Saudi Arabia',
    lead: `${products.length} products from ${brands.length} brands: PRP kits, hyaluronic acid fillers, dermboosters, botulinum toxin and skin care. Each has its own page with specifications and the maker’s figures.`,
    buttons: [['Request a rep visit', `${root}contact.html#visit`], ['See the product list', '#list']],
    facts: [['Products', `${products.length}, each with a page`], ['Brands', String(brands.length)], ['PRP kits', 'RegenLab, CE Class III'], ['Fillers', `${new Intl.ListFormat('en-GB', { type: 'conjunction' }).format([...new Set(products.filter((p) => p.category === 'HA fillers').map((p) => brands.find((b) => b.slug === p.brand).name))])}, ${products.filter((p) => p.category === 'HA fillers').length} fillers`]],
  })}

${fields.length ? `  <section class="section byfield" id="fields" aria-labelledby="fields-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="fields-h">Start with your field. <span class="muted">Each one opens its own pages.</span></h2></div>
        <a class="link" href="${root}brands.html">See all brands</a>
      </div>
      <div class="grid byfield__grid">
        ${fields.map((d) => fieldCard(ctx, root, d)).join('\n        ')}
      </div>
    </div>
  </section>

` : ''}  <section class="section pstack" id="gallery" data-pstack aria-label="Browse the products one by one">
    <p class="pstack__name" aria-hidden="true">${esc(products[0].short || products[0].name)}</p>
    <div class="wrap">
      <div class="pstack__top"><p class="t-label pstack__brand">${esc(brands.find((x) => x.slug === products[0].brand).name)}</p><p class="t-label pstack__count">No. 01 / ${String(products.length).padStart(2, '0')}</p></div>
      <ul class="pstack__cards" tabindex="0" aria-label="Products: swipe, or use the arrow keys">
        ${products.map((p) => { const b = brands.find((x) => x.slug === p.brand); return `<li class="pstack__card" data-name="${esc(p.name)}" data-short="${esc(p.short || p.name)}" data-brand="${esc(b.name)}" data-line="${esc(p.summary)}" data-href="${root}products/${p.slug}.html" data-tint="${b.tint || '#007eb4'}">${img(root, p.hero.image, p.hero.alt, { sizes: '300px', cls: p.hero.mode === 'cut' ? '' : 'is-photo' })}</li>`; }).join('\n        ')}
      </ul>
      <div class="pstack__foot">
        <button class="pstack__nav" type="button" data-dir="-1" aria-label="Previous product"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5"/></svg></button>
        <div class="pstack__info" aria-live="polite"><p class="pstack__title">${esc(products[0].name)}</p><p class="pstack__line">${esc(products[0].summary)}</p></div>
        <a class="btn btn--secondary pstack__open" href="${root}products/${products[0].slug}.html">Open the product</a>
        <button class="pstack__nav" type="button" data-dir="1" aria-label="Next product"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>
      </div>
    </div>
  </section>

  <section class="section" id="list" aria-labelledby="list-h" style="--h: 1; --hm: 2">
    <div class="wrap">
      <div class="section-head">
        <h2 id="list-h">All ${products.length} products</h2>
        <p>${esc(new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(without.map((b) => b.name)))} are supplied on request. <a class="link" href="${root}brands.html">See all brands</a></p>
      </div>
      <div class="grid grid--top" data-peek>
        <ul class="rows rows--list span-7">
          ${products.map((p) => { const b = brands.find((x) => x.slug === p.brand); return `<li data-peek-to="${p.slug}"><span class="rows__name"><a href="${root}products/${p.slug}.html">${esc(p.name)}</a></span><span class="rows__kind">${esc(p.kind)}</span><span class="rows__value"><a href="${root}brands/${b.slug}.html">${esc(b.name)}</a></span></li>`; }).join('\n          ')}
        </ul>
        <div class="frame frame--photo frame--peekcut span-5 start-8">
          ${products.map((p, i) => img(root, p.hero.image, p.hero.alt, { cls: 'frame__img', sizes: '(max-width: 639px) 342px, 520px', attrs: `data-peek-for="${p.slug}"${i ? ' hidden' : ''}` })).join('\n          ')}
        </div>
      </div>
    </div>
  </section>`;
  return {
    file: 'products.html', current: 'products', next: ['brands', 'science', 'training'],
    sections: [['All products', '', `${products.length} products`], ['By field', '#fields'], ['One by one', '#gallery'], ['The full list', '#list']],
    title: 'Derma City products: PRP kits, fillers and dermboosters for clinics',
    description: `All ${products.length} products Derma City supplies to clinics in Saudi Arabia, from ${brands.length} brands, each with its own page and specifications.`,
    closeH2: 'See the products at your clinic',
    body,
  };
}
