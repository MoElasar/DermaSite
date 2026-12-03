// Product pages, brand pages and the products index: all generated from content/products and content/brands.json.
import { esc, img, facts, stepsDiagram, heroSplit, heroStatement, sectionFrame, shareRow } from './lib.mjs';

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

// a linked card for a product (or its brand) in a "more from this brand" row
function productCard(root, p, span) {
  const cut = p.hero.mode === 'cut';
  return `<article class="card card--open span-${span}">
          <div class="tile__media brand-media range-media${cut ? ' brand-media--cut' : ''}" style="view-transition-name: p-${p.slug}${p.hero.bg ? `; background: ${p.hero.bg}` : ''}">${img(root, p.hero.image, p.hero.alt, { sizes: cut ? '(max-width: 639px) 40vw, 260px' : CARD_SIZES, style: p.hero.pos ? `object-position: ${p.hero.pos}` : '' })}</div>
          <h3>${esc(p.h1)}</h3>
          <p>${esc(p.summary)}</p>
          <a class="link" href="${root}products/${p.slug}.html">See ${esc(p.short || p.name)}</a>
        </article>`;
}

function brandCard(root, b, span) {
  return `<article class="card card--open span-${span}">
          <div class="tile__media brand-media range-media brand-media--logo">${img(root, b.logo, b.name, { sizes: '260px', style: '--logo-w: 260px', subject: 'logo' })}</div>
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
  const body = (root) => {
    const request = `${root}index.html?brand=${encodeURIComponent(brand.name)}#request`;
    const cards = others.length >= 3 ? others.slice(0, 3).map((o) => productCard(root, o, 4)) : others.length === 2 ? [...others.map((o) => productCard(root, o, 4)), brandCard(root, brand, 4)] : [...others.map((o) => productCard(root, o, 6)), brandCard(root, brand, 6)];
    return `${heroSplit(root, { h1: p.h1, lead: p.lead, facts: p.heroFacts, visual: p.hero, key: p.slug, tint: brand.tint, callouts: science.facts, logo: `<a class="hero-brand" href="${root}brands/${brand.slug}.html" aria-label="${esc(brand.name)}: see the brand">${img(root, brand.logo, brand.name, { eager: true, sizes: '190px', subject: 'logo' })}</a>`, buttons: [['Request a rep visit', request], p.buy ? ['Buy online', p.buy] : ['See the specifications', '#specs']] })}

${band('science', 'line-carries-colour', science)}

  <section class="section" id="specs" aria-labelledby="specs-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5">
          <h2 id="specs-h">${esc(p.name)} specifications</h2>
          <ul class="rows rows--spec spec-rows">
            ${p.specs.map(([k, v]) => `<li><span class="rows__name">${esc(k)}</span><span class="rows__value">${esc(v)}</span></li>`).join('\n            ')}
          </ul>
          ${shareRow(url, `${p.name}, ${lowerFirst(p.kind)}, from Derma City:`)}
        </div>
        ${sectionFrame(root, specsImage)}
      </div>
    </div>
  </section>

  <section class="section no-print" id="range" aria-labelledby="range-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="range-h">More ${esc(brand.name)} products</h2></div>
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
    file: `products/${p.slug}.html`, current: 'products', diagram: !!science.steps,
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
    const request = `${root}index.html?brand=${encodeURIComponent(b.name)}#request`;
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
    return `${heroSplit(root, { h1: b.h1, lead: b.lead, facts: b.heroFacts, visual: b.hero, key: b.slug, tint: b.tint, buttons: [['Request a rep visit', request], [`See the ${items.length} products`, '#range']] })}

  <section class="section" id="range" aria-labelledby="range-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="range-h">${esc(b.rangeHeading)}</h2></div>
        <a class="link" href="${root}products.html">See all products</a>
      </div>
      ${range}
    </div>
  </section>

${band('technology', 'iris-opens', b.tech)}`;
  };
  return {
    file: `brands/${b.slug}.html`, current: 'products', diagram: !!b.tech.steps,
    title: `${b.name}: ${lowerFirst(b.category)} for clinics in Saudi Arabia | Derma City`,
    description: b.lead,
    moments: ['iris-opens'],
    closeH2: `Stock ${b.name} at your clinic`,
    body,
  };
}

export function productsIndex(ctx) {
  const { products, brands } = ctx;
  const withPage = brands.filter((b) => b.page);
  const without = brands.filter((b) => !b.page);
  const body = (root) => `${heroStatement({
    h1: 'Products for aesthetic clinics in Saudi Arabia',
    lead: `${products.length} products from ${brands.length} brands: PRP kits, hyaluronic acid fillers, dermboosters and skin care. Each has its own page with specifications and the maker’s figures.`,
    buttons: [['Request a rep visit', `${root}index.html#request`], ['See the product list', '#list']],
    facts: [['Products', `${products.length}, each with a page`], ['Brands', String(brands.length)], ['PRP kits', 'RegenLab, CE Class III'], ['Fillers', 'Kysense, 4 strengths']],
  })}

  <section class="section" id="list" aria-labelledby="list-h" style="--h: 1; --hm: 2">
    <div class="wrap">
      <div class="section-head">
        <h2 id="list-h">All ${products.length} products</h2>
        <p>${esc(new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(without.map((b) => b.name)))} are supplied on request. <a class="link" href="${root}index.html#request">Ask for details</a></p>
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
  </section>

  <section class="section ground-inverse band" id="training" aria-labelledby="training-h" data-moment="line-carries-colour" data-moment-opts='{"from": "base"}'>
    <div class="wrap">
      <div class="section-head">
        <h2 id="training-h">Every product comes with training. <span class="muted">A rep who knows the brand visits your clinic.</span></h2>
        <p>Our reps have academic medical backgrounds and learn each brand in depth before they present it.</p>
      </div>
      <div class="frame frame--steps" data-visual>
        ${stepsDiagram('What comes with every product: a rep trained on the brand, product training at your clinic, and support beside your doctors during procedures.', [['A trained rep', 'Medical background', 'ui:graduation-cap'], ['At your clinic', 'Product training', 'ui:map-pin'], ['During procedures', 'Beside your doctors', 'ui:stethoscope']])}
      </div>
      <dl class="points points--band">
        <div><dt>In the clinic</dt><dd>Our consultants work beside your dermatologists during procedures.</dd></div>
        <div><dt>Brand by brand</dt><dd>${withPage.map((b) => esc(b.name)).join(', ')} each have reps trained on them.</dd></div>
        <div><dt>Kept current</dt><dd>Courses, symposia and international congresses run through the year.</dd></div>
      </dl>
    </div>
  </section>`;
  return {
    file: 'products.html', current: 'products', diagram: true,
    title: 'Derma City products: PRP kits, fillers and dermboosters for clinics',
    description: `All ${products.length} products Derma City supplies to clinics in Saudi Arabia, from ${brands.length} brands, each with its own page and specifications.`,
    moments: ['line-carries-colour'],
    closeH2: 'See the products at your clinic',
    body,
  };
}
