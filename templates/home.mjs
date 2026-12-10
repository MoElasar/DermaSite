// The way in and the two field pages. (The main page of the site is about.html: templates/about.mjs.)
//
//   index.html        the way in: one screen with the identity line and the two doors that lead to the fields
//   medical.html      one page for each field in content/site.json ("divisions"). A brand joins a field through
//   aesthetics.html   its "division" list in content/brands.json. A field page holds what the field supplies and
//                     how it works, nothing else: its products, its brands, and the scene of each brand whose
//                     first field it is (the PRP tube with RegenLab, the face map with Kysense, the vials with
//                     Innovyal). The company, training, the figures and the request form each have one page of
//                     their own (about.html, training.html, contact.html).
import { esc, img, arrow, facts, fmtDate, build, trail, business } from './lib.mjs';
import { productCard, brandCard } from './catalog.mjs';
import { faceSection } from './face.mjs';

const TILE_SIZES = { photo: '(max-width: 639px) 230px, (max-width: 1023px) 220px, 320px', cut: '(max-width: 639px) 115px, (max-width: 1023px) 150px, 220px', logo: '(max-width: 639px) 100px, 200px' };

// where a country sits on the globe: [latitude, longitude]. Add a country here before using it as a brand's "origin".
const ORIGINS = { Switzerland: [46.8, 8.2], Japan: [36.2, 138.3], 'United Kingdom': [54, -2] };

// the pictures that travel past the vision sentence: [file, kind, left %, top %, width vw, speed, left and top % on a phone]
const FLOATS = [
  ['innovyal-models-shoulder.webp', 'photo', 4, 12, 18, 0.7, 5, 9],
  ['regenlab-tubes.webp', 'over', 80, 7, 10, 1.5, 72, 6],
  ['jbp-curacen.webp', 'over', 14, 62, 8, 1.9, 8, 79],
  ['jbp-curacen-vials.webp', 'photo', 74, 56, 20, 0.6, 52, 77],
  ['innovyal-regenerative-vials.webp', 'over hide', 60, 84, 10, 2.4],
];

const NUMBER = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
// a small number as a word; the Arabic pages take the figure, so one Arabic sentence serves every count (templates/i18n.mjs)
export const count = (n) => (build.lang === 'ar' ? String(n) : NUMBER[n] || String(n));
export const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const list = (a) => new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(a);
// "PRP kits" stays as it is, "Dermboosters" becomes "dermboosters" inside a sentence
const lowerFirst = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const NL = String.fromCharCode(10);

/** The brands, products and kinds of product of one field. */
export function fieldOf(ctx, d) {
  const mine = ctx.brands.filter((b) => (b.division || []).includes(d.slug));
  const items = ctx.products.filter((p) => mine.some((b) => b.slug === p.brand));
  const kinds = [...new Set(mine.map((b) => b.category))];
  return { mine, items, kinds };
}

/** Where to ask for a rep visit, with a field or a brand already chosen (assets/derma/blocks.js reads the query). */
export const visitHref = (root, o = {}) => `${root}contact.html${o.brand ? `?brand=${encodeURIComponent(o.brand)}` : o.field ? `?field=${o.field}` : ''}#visit`;

/** One brand tile; brands with a page link to it, the others to the request on the contact page. */
export function brandTile(root, b, span = 4) {
  const t = b.tile;
  const cls = t.mode === 'cut' ? ' brand-media--cut' : t.mode === 'logo' ? ' brand-media--logo' : t.mode === 'word' ? ' brand-media--word' : '';
  const style = [t.pos ? `object-position: ${t.pos}` : '', t.logoW ? `--logo-w: ${t.logoW}px` : ''].filter(Boolean).join('; ');
  const href = b.page ? `${root}brands/${b.slug}.html` : visitHref(root, { brand: b.name });
  const media = t.mode === 'word' ? `<span>${esc(b.name)}</span>` : img(root, t.image, t.alt, { sizes: TILE_SIZES[t.mode], style, subject: t.mode === 'logo' ? 'logo' : 'product' });
  return `<article class="card card--open span-${span}" id="brand-${b.slug}">
            <div class="tile__media brand-media${cls}">${media}</div>
            <h3>${esc(t.title)}</h3>
            <p>${esc(t.line)}</p>
            <a class="link" href="${href}">${esc(t.link)}</a>
          </article>`;
}

export function newsCard(root, a) {
  const cut = a.imageMode === 'cut';
  return `<article class="card card--open span-4">
          <div class="tile__media brand-media${cut ? ' brand-media--cut' : ''}">${img(root, a.image, a.imageAlt, { sizes: cut ? TILE_SIZES.cut : '(max-width: 639px) 342px, (max-width: 1023px) 300px, 410px', style: a.imagePos ? `object-position: ${a.imagePos}` : '', subject: 'news' })}</div>
          <h3>${esc(a.title)}</h3>
          <p class="t-small muted">${fmtDate(a.date)} · ${esc(a.category)}</p>
          <a class="link" href="${root}news/${a.slug}.html">Read the article</a>
        </article>`;
}

/* ------------------------------------------------------------------ the bar that leads to a field
   A wide bar with the field's name. With a mouse, a band in the field's colour slides over it from the edge the
   pointer came in by, and the field's brands and products run across it; on a phone the band is a strip that
   always runs (assets/derma/bits.js, flowBar). After the Flowing Menu of React Bits. */
const GO = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
/** The row that runs across a field's bar or door: the field's kinds of product, each followed by a product picture. */
function fieldRun(ctx, root, d) {
  const { mine, items, kinds } = fieldOf(ctx, d);
  const words = [d.name, ...kinds];
  // the pictures: one product from each brand in turn, the brands that belong to this field alone first
  const order = [...mine].sort((a, b) => a.division.length - b.division.length);
  const pics = [];
  for (let k = 0; pics.length < Math.min(6, items.length); k++) for (const b of order) { const p = items.filter((x) => x.brand === b.slug)[k]; if (p && pics.length < 6) pics.push(p); }
  const pairs = Math.max(words.length, pics.length);
  return Array.from({ length: pairs * Math.max(1, Math.ceil(6 / pairs)) }, (_, k) => {
    const p = pics.length ? pics[k % pics.length] : null;
    return `<span class="fbar__t">${esc(words[k % words.length])}</span>${p ? img(root, p.hero.image, '', { cls: `fbar__img${p.hero.mode === 'cut' ? ' is-cut' : ''}`, sizes: '230px', style: p.hero.bg ? `background: ${p.hero.bg}` : '' }) : ''}`;
  }).join('');
}
export function fieldBar(ctx, root, d, no) {
  const { mine, items, kinds } = fieldOf(ctx, d);
  const run = fieldRun(ctx, root, d);
  return `<a class="fbar" href="${root}${d.slug}.html" data-fbar style="--tint: ${d.tint || '#007eb4'}; --i: ${no - 1}">
          <span class="fbar__base">
            <span class="fbar__no" aria-hidden="true">${String(no).padStart(2, '0')}</span>
            <span class="fbar__word" style="view-transition-name: field-${d.slug}">${esc(d.name)}</span>
            <span class="fbar__meta"><b>${esc(list(kinds.map((k, i) => (i ? lowerFirst(k) : k))))}</b><span>${plural(mine.length, 'brand')}, ${plural(items.length, 'product')}</span></span>
            <span class="fbar__go" aria-hidden="true">${GO}</span>
          </span>
          <span class="fbar__flow" aria-hidden="true"><span class="fbar__in"><span class="fbar__track">${run}${run}</span></span></span>
        </a>`;
}

/* ------------------------------------------------------------------ sections shared by the pages */
function ringSection(root, items, brands) {
  const brandName = (slug) => brands.find((b) => b.slug === slug).name;
  return `  <section class="section ringsec" id="products" aria-labelledby="products-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="products-h">${items.length} products, each with its own page. <span class="muted">Turn the ring, or open one.</span></h2></div>
        <a class="link" href="${root}products.html">See all products</a>
      </div>
      <div class="ring" data-ring role="group" aria-label="Our products. Drag to turn the ring, or use the arrow keys." style="--n: ${items.length}">
        <div class="ring__stage"><div class="ring__spin">
          ${items.map((p, i) => `<a class="ring__card" href="${root}products/${p.slug}.html" style="--i: ${i}"><span class="ring__in">${img(root, p.hero.image, p.hero.alt, { eager: i < 4, sizes: '(max-width: 639px) 128px, 204px', cls: p.hero.mode === 'cut' ? '' : 'is-photo' })}<span class="ring__cap"><b>${esc(brandName(p.brand))}</b>${esc(p.short || p.name)}</span></span></a>`).join('\n          ')}
        </div></div>
        <p class="ring__hint" aria-hidden="true">Drag to turn</p>
      </div>
    </div>
  </section>`;
}

// a field with only a few products shows them as cards, with the brand's own card beside them
function cardsSection(root, items, mine) {
  const cards = [...items.map((p) => (span) => productCard(root, p, span)), ...mine.filter((b) => b.page && b.logo).map((b) => (span) => brandCard(root, b, span))].slice(0, 4);
  const span = { 1: 6, 2: 6, 3: 4, 4: 3 }[cards.length];
  return `  <section class="section" id="products" aria-labelledby="products-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="products-h">${count(items.length)} ${items.length === 1 ? 'product with' : 'products, each with'} its own page</h2></div>
        <a class="link" href="${root}products.html">See all products</a>
      </div>
      <div class="grid range-grid${cards.length === 2 ? ' range-grid--2' : ''}">
        ${cards.map((c) => c(span)).join('\n        ')}
      </div>
    </div>
  </section>`;
}

/**
 * A sentence that lights up word by word while pictures pass (assets/derma/bits.js, vista).
 * o: { id, label, text, link: [words, address] }. The pictures are FLOATS, at the top of this file.
 */
export function vistaSection(root, o) {
  const words = o.text.split(' ');
  return `  <section class="section vista" id="${o.id}" data-vista aria-label="${esc(o.label)}">
    <div class="vista__pin">
      <div aria-hidden="true">
        ${FLOATS.map(([file, kind, x, y, w, sp, xm, ym]) => img(root, file, '', { cls: `vista__f ${kind.split(' ').map((k) => `vista__f--${k}`).join(' ')}`, sizes: `${w * 2}vw`, style: `--x: ${x}%; --y: ${y}%; --w: ${w}vw${xm === undefined ? '' : `; --xm: ${xm}%; --ym: ${ym}%`}`, attrs: `data-s="${sp}"`, subject: 'brand' })).join('\n        ')}
      </div>
      <div class="wrap vista__copy">
        <p class="t-label">${esc(o.label)}</p>
        <p class="vista__text">${words.map((w, i) => `<span class="w${i >= words.length - 2 ? ' w--hl' : ''}">${esc(w)}</span>`).join(' ')}</p>
        ${o.link ? `<a class="link" href="${o.link[1]}">${esc(o.link[0])}</a>` : ''}
      </div>
    </div>
  </section>`;
}

// the globe: brands with an "origin" in content/brands.json, grouped by country (ORIGINS gives each country's place)
export function originSection(root, site, brands) {
  const made = brands.filter((b) => b.origin && ORIGINS[b.origin]);
  const byOrigin = {};
  for (const b of made) (byOrigin[b.origin] ||= []).push(b.name);
  const countries = Object.keys(byOrigin);
  return `  <section class="section ground-inverse origin" id="origins" aria-labelledby="origins-h">
    <div class="wrap">
      <div class="grid origin__grid">
        <div class="span-5 origin__copy">
          <h2 id="origins-h">From ${esc(list(countries.map((c) => (c === 'United Kingdom' ? 'the United Kingdom' : c))))} to Riyadh</h2>
          <p>Where ${made.length} of our brands are made, and where we supply them from.</p>
          <dl class="origin__list">
            ${countries.map((c) => `<div><dt>${esc(c)}</dt><dd>${esc(byOrigin[c].join(', '))}</dd></div>`).join(NL + '            ')}
            <div><dt>Riyadh</dt><dd>${esc(site.name)}, supplying more than 400 clinics and hospitals</dd></div>
          </dl>
        </div>
        <div class="span-7 origin__globe">
          <canvas data-globe data-land="${root}assets/derma/globe-land.json" data-points='${JSON.stringify([...countries.map((c) => ({ name: c, lat: ORIGINS[c][0], lon: ORIGINS[c][1] })), { name: 'Riyadh', lat: 24.7, lon: 46.7, home: true }])}' role="img" aria-label="A turning globe. Lines run from ${esc(countries.join(', '))} to Riyadh."></canvas>
        </div>
      </div>
    </div>
  </section>`;
}

function wheelSection(root, brands, heading) {
  const n = brands.length, two = (i) => String(i).padStart(2, '0');
  return `  <section class="section bwheel" id="brands" data-bwheel aria-labelledby="brands-h" style="--n: ${n}">
    <div class="bwheel__pin"><div class="wrap">
      <div class="section-head">
        <h2 id="brands-h">${esc(heading)}</h2>
      </div>
      <div class="grid bwheel__grid">
        <div class="span-5 bwheel__left">
          <ul class="wheel" role="listbox" tabindex="0" aria-label="Choose a brand" aria-activedescendant="bw-0">
            ${brands.map((b, i) => `<li class="wheel__item${i ? '' : ' is-on'}" id="bw-${i}" role="option" aria-selected="${i ? 'false' : 'true'}">${esc(b.name)}</li>`).join('\n            ')}
          </ul>
        </div>
        <div class="span-7 bwheel__stage">
          ${brands.map((b, i) => { const t = b.tile; return `<article class="bwheel__panel${i ? '' : ' is-on'}" id="brand-${b.slug}" style="--tint: ${b.tint || '#007eb4'}">
            <span class="aura" aria-hidden="true"><i></i></span>
            <div class="bwheel__media bwheel__media--${t.mode}">${t.mode === 'word' ? `<span class="bwheel__word">${esc(b.name)}</span>` : img(root, t.image, t.alt, { sizes: '(max-width: 1023px) 80vw, 560px', style: t.pos ? `object-position: ${t.pos}` : '', subject: t.mode === 'logo' ? 'logo' : 'product' })}</div>
            <div class="bwheel__text">
              <p class="t-label">${two(i + 1)} / ${two(n)}</p>
              <h3>${esc(t.title)}</h3>
              <p>${esc(t.line)}</p>
              <a class="btn btn--secondary" href="${b.page ? `${root}brands/${b.slug}.html` : visitHref(root, { brand: b.name })}">${esc(t.link)}</a>
            </div>
          </article>`; }).join('\n          ')}
        </div>
      </div>
    </div></div>
  </section>`;
}

const tilesSection = (root, brands, heading) => `  <section class="section" id="brands" aria-labelledby="brands-h">
    <div class="wrap">
      <div class="section-head"><h2 id="brands-h">${esc(heading)}</h2></div>
      <div class="grid">
        ${brands.map((b) => brandTile(root, b, 6)).join('\n        ')}
      </div>
    </div>
  </section>`;

const PRP_STEPS = [['Blood collection', '10 ml of the patient’s blood is drawn into the closed tube.'], ['Centrifugation', '5 minutes. The separating gel moves between the plasma and the cells.'], ['Resuspension', 'The platelets are resuspended in the plasma.'], ['Ready to use', '5 to 6 ml of PRP is drawn into a syringe.'], ['Injection', 'The practitioner injects the PRP at the point of care.']];
const prpSection = (root) => `  <section class="section ground-inverse" id="prp" aria-labelledby="prp-h" data-moment="line-carries-colour" data-moment-opts='{"from": "base"}'>
    <div class="wrap">
      <div class="section-head">
        <h2 id="prp-h">RegenLab PRP kits. <span class="muted">One closed tube from blood draw to injection.</span></h2>
        <p>A separating gel holds red and white cells below the platelets, so every RegenKit gives the same PRP, whoever prepares it. <a class="link" href="${root}brands/regenlab.html">See the RegenLab kits</a></p>
      </div>
      <div class="frame prp-lab" data-visual data-prplab data-prp3d>
        <canvas class="prp3d__canvas" role="img" aria-label="A RegenLab tube in 3D. The five steps beside it show blood collection, centrifugation, resuspension, the PRP drawn into a syringe, and injection."></canvas>
        <ol class="prp3d__steps" aria-label="How PRP is prepared and used, in five steps">
          ${PRP_STEPS.map(([name, text], i) => `<li><button type="button" data-step="${i + 1}"><span aria-hidden="true">0${i + 1}</span><span><b>${name}</b>${text}</span></button></li>`).join(NL + '          ')}
        </ol>
        <div class="prp3d__ctrl"><button class="btn btn--secondary" type="button" data-play>Play the steps</button><span>Drag the tube to turn it. Figures for RegenKit ACP.</span></div>
        <div class="tube" role="img" aria-label="A RegenLab tube after centrifugation: plasma on top, platelets on the gel, the separating gel, and the red and white cells below">
          <div class="tube__cap"></div>
          <div class="tube__glass">
            <div class="tube__air"></div>
            <div class="tube__layer tube__plasma"></div>
            <div class="tube__layer tube__platelets"></div>
            <div class="tube__layer tube__gel"></div>
            <div class="tube__layer tube__cells"></div>
          </div>
        </div>
        <ul class="prp-legend">
          <li data-layer="plasma" style="--sw: #f0bd3a"><span><strong>Plasma</strong> carries the platelets: this is the PRP.</span></li>
          <li data-layer="platelets" style="--sw: #fff4c8"><span><strong>Platelets</strong> settle on the surface of the gel.</span></li>
          <li data-layer="gel" style="--sw: #dcd6c6"><span><strong>The separating gel</strong> moves between the layers.</span></li>
          <li data-layer="cells" style="--sw: #a3211f"><span><strong>Red and white cells</strong> stay below the gel.</span></li>
        </ul>
        <div class="prp-ctrl">
          <button class="btn btn--secondary" type="button" data-spin>Spin the tube</button>
          <label for="prp-t">Centrifugation <output data-out for="prp-t">5:00</output></label>
          <input id="prp-t" type="range" min="0" max="100" value="100" data-t>
        </div>
      </div>
      ${facts([['Production', 'ISO 13485 certified'], ['Devices', 'CE Class IIb and III'], ['Evidence', '200+ published studies'], ['Use', '2 million+ patients treated']])}
    </div>
  </section>`;

const boostersSection = (root) => `  <section class="section" id="boosters" aria-labelledby="boosters-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div>
          <h2 id="boosters-h">Innovyal dermboosters. <span class="muted">Three sterile 3 ml vials a box.</span></h2>
          <p>Lightening Action pairs hyaluronic acid with tranexamic acid and niacinamide. Regenerative Action pairs it with polynucleotides. Both use the patented Boost and Shield technology.</p>
        </div>
        <a class="link" href="${root}brands/innovyal.html">See the Innovyal range</a>
      </div>
      <div class="grid">
        <div class="frame frame--photo span-6">
          ${img(root, 'innovyal-pack.webp', 'Innovyal Lightening Action and Regenerative Action boxes with a vial, laid flat', { cls: 'frame__img', sizes: '(max-width: 639px) 260px, (max-width: 1023px) 340px, 628px', style: 'object-position: 50% 40%' })}
        </div>
        <div class="frame frame--photo frame--cut span-6">
          ${img(root, 'innovyal-regenerative-vials.webp', 'Three vials of Innovyal Regenerative Action dermbooster', { cls: 'frame__img', sizes: '(max-width: 639px) 172px, (max-width: 1023px) 260px, 460px' })}
        </div>
      </div>
    </div>
  </section>`;

/**
 * A row of cards that turn over (assets/derma/bits.js, flip): a figure and what it counts on the front, a sentence
 * on the back. figures: [figure, what it counts, the back of the card, tint]. The figure counts up when it is seen.
 */
export function flipSection(id, heading, muted, figures) {
  const row = figures.length <= 4;                                // a single row of cards needs less than a screen
  return `  <section class="section${row ? ' figs-row' : ''}" id="${id}" aria-labelledby="${id}-h" style="--h: ${row ? '.76' : '1'}; --hm: 2">
    <div class="wrap">
      <div class="section-head">
        <h2 id="${id}-h">${esc(heading)} <span class="muted">${esc(muted)}</span></h2>
      </div>
      <div class="flips${row ? ` flips--${figures.length}` : ''}">
        ${figures.map(([fig, what, text, tint]) => `<div class="flip" data-flip style="--tint: ${tint}"><button class="flip__card" type="button" aria-pressed="false">
          <span class="flip__face flip__front"><span class="flip__turn" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M13.5 8a5.5 5.5 0 1 1-1.7-4"/><path d="M13.6 1.8v3h-3"/></svg></span><span class="flip__fig" data-count>${esc(fig)}</span><span class="flip__k">${esc(what)}</span></span>
          <span class="flip__face flip__back"><span class="flip__t">${esc(text)}</span></span>
        </button></div>`).join('\n        ')}
      </div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ the way in (index.html): two doors
   One screen before the site. The two fields stand side by side as two doors, floor to ceiling, hinged at the edges
   of the screen. A door is a pane of glass over the page's moving ground, with a window that shows the field. Under
   the pointer it fills with the field's colour and comes ajar; chosen, it swings open, the room behind it takes the
   whole screen, and the field's page follows (assets/derma/blocks.js, doors). A sign over the doors carries the
   identity line and one sentence; the seal sits where the doors meet. The bar at the top holds only the logo, the
   language link and the way to About, and there is no footer (templates/lib.mjs, "gate"). */
function door(ctx, root, d, no) {
  const { mine, items } = fieldOf(ctx, d);
  const run = fieldRun(ctx, root, d);
  const h = d.hero;
  return `<a class="door" href="${root}${d.slug}.html" data-field="${d.slug}" style="--tint: ${d.tint || '#007eb4'}; --i: ${no - 1}">
        <span class="door__room" aria-hidden="true"><span class="door__beyond">${esc(d.name)}</span></span>
        <span class="door__leaf">
          <span class="door__fill" aria-hidden="true"></span>
          ${h ? `<span class="door__arch${h.mode === 'cut' ? ' is-cut' : ''}" aria-hidden="true">${img(root, h.image, '', { eager: true, sizes: '(max-width: 639px) 42vw, 320px', style: h.pos ? `object-position: ${h.pos}` : '' })}</span>` : '<span class="door__arch" aria-hidden="true"></span>'}
          <span class="door__say">
            <span class="door__no" aria-hidden="true">${String(no).padStart(2, '0')}</span>
            <span class="door__word" style="view-transition-name: field-${d.slug}">${esc(d.name)}</span>
            <span class="door__pull" aria-hidden="true">${GO}</span>
            <span class="door__meta"><b>${esc(d.sub)}</b><span>${plural(mine.length, 'brand')}, ${plural(items.length, 'product')}</span></span>
          </span>
          <span class="door__run" aria-hidden="true"><span class="fbar__track">${run}${run}</span></span>
        </span>
      </a>`;
}
export default function gate(ctx) {
  const { site } = ctx;
  const fields = site.divisions || [];
  const body = (root) => `  <section class="section gate" id="choose" aria-labelledby="hero-h" data-doors>
    <span class="aura" aria-hidden="true"><i></i></span>
    <div class="gate__sign">
      <p class="t-label who__label">${esc(site.identity)}</p>
      <h1 id="hero-h">${esc(site.name)} supplies Saudi clinics in ${count(fields.length).toLowerCase()} fields. <span class="muted">Choose yours.</span></h1>
      <p class="gate__lead">From Riyadh since ${site.founded}, for more than 400 clinics and hospitals.</p>
    </div>
    <div class="doors">
      ${fields.map((d, i) => door(ctx, root, d, i + 1)).join(NL + '      ')}
      <div class="lead__badge gate__badge" aria-hidden="true">
        <svg class="lead__spin" viewBox="0 0 132 132"><defs><path id="badge-c" d="M66 66m-49 0a49 49 0 1 1 98 0a49 49 0 1 1-98 0"/></defs><text><textPath href="#badge-c" textLength="302">${esc(`${site.name} · ${site.identity} · `.toUpperCase())}</textPath></text></svg>
        <svg class="lead__star" viewBox="0 0 24 24"><path d="M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4-6.4-2.1 6.4-2.1z"/></svg>
      </div>
    </div>
    <p class="gate__wrap gate__foot"><span>&copy; ${new Date().getFullYear()} ${esc(site.name)} · ${esc(site.address)}</span><span><a href="${root}contact.html">Contact</a><a href="${root}privacy.html">Privacy</a></span></p>
  </section>`;
  return {
    file: 'index.html', current: 'gate', gate: true,
    title: `${site.name}: ${site.identity.toLowerCase()} for Saudi clinics | ${fields.map((d) => d.name).join(' and ')}`,
    description: 'Riyadh supplier of RegenLab PRP kits, Kysense fillers, Innovyal dermboosters, JBP Curacen placenta extract, Cimel peels and Meditopic skin care for 400+ clinics.',
    jsonld: business(site),
    body,
  };
}

/* ------------------------------------------------------------------ a field page (medical.html, aesthetics.html)
   A field is one of the ways into the products (products.html is the page above it, so the way back up reads
   "Products / Medical"). What the field supplies and how it works: the opening, the products, the brands, then the scene of each brand
   that has this field first in its "division" list (so no scene stands on two pages), then the way to the other
   field. "sections" names them for the field's menu in the bar (templates/lib.mjs). */
export function fieldPage(ctx, d) {
  const { site, brands } = ctx;
  const { mine, items, kinds } = fieldOf(ctx, d);
  const others = (site.divisions || []).filter((x) => x.slug !== d.slug);
  const home = (slug) => mine.some((b) => b.slug === slug && b.division[0] === d.slug);
  const v = d.hero;
  const brandsHeading = `${count(mine.length)} ${d.brandsHeading || 'brands from one supplier'}`;
  const prpFirst = home('regenlab') && mine.length < 3;            // a field built on the PRP kits opens with the scene
  const body = (root) => {
    const request = visitHref(root, { field: d.slug });
    return [
      `  <section class="hero hero--lead hero--field" data-enter aria-labelledby="hero-h" style="--tint: ${d.tint || '#007eb4'}">
    <span class="aura" aria-hidden="true"><i></i></span>
    <canvas class="pixels" data-pixels aria-hidden="true"></canvas>
    <div class="wrap"><div class="hero-text lead">
      <div class="lead__copy">
        ${trail(root, [['Products', 'products.html']], d.name)}
        <h1 id="hero-h"><span class="field__word" style="view-transition-name: field-${d.slug}">${esc(d.name)}</span> <span class="field__sub">${esc(d.sub)}</span></h1>
        <p class="lead__text">${esc(d.lead)}</p>
        <div class="btn-row"><a class="btn btn--primary" href="${request}">Request a rep visit${arrow}</a><a class="btn btn--secondary" href="#products">See the products</a></div>
        <dl class="field__facts">
          <div><dt>${mine.length === 1 ? 'Brand' : `${mine.length} brands`}</dt><dd>${esc(list(mine.map((b) => b.name)))}</dd></div>
          <div><dt>${plural(items.length, 'product')}</dt><dd>${esc(list(kinds.map((k, i) => (i ? lowerFirst(k) : k))))}</dd></div>
        </dl>
      </div>
    </div></div>
    <figure class="lead__photo${v.mode === 'cut' ? ' lead__photo--cut' : ''}">${v.mode === 'cut' ? '<span class="aura aura--cloud" aria-hidden="true"><i></i></span>' : ''}${img(root, v.image, v.alt, { eager: true, sizes: v.mode === 'cut' ? '(max-width: 1023px) 60vw, 30vw' : '(max-width: 1023px) 100vw, 46vw', style: v.pos ? `object-position: ${v.pos}` : '', subject: v.mode === 'cut' ? 'product' : 'brand' })}</figure>
  </section>`,
      prpFirst ? prpSection(root) : '',
      items.length >= 5 ? ringSection(root, items, brands) : items.length ? cardsSection(root, items, mine) : '',
      mine.length >= 3 ? wheelSection(root, mine, brandsHeading) : mine.length === 2 ? tilesSection(root, mine, brandsHeading) : '',
      home('regenlab') && !prpFirst ? prpSection(root) : '',
      home('kysense') ? faceSection(root, ctx.brands.find((x) => x.slug === 'kysense'), ctx.products, { id: 'fillers', link: ['See the Kysense range', `${root}brands/kysense.html`] }) : '',
      home('innovyal') ? boostersSection(root) : '',
      d.vision ? vistaSection(root, { id: 'vision', label: 'Our vision', text: site.vision, link: ['Read about Derma City', `${root}about.html`] }) : '',
      others.length ? `  <section class="section fields fields--next" id="fields" aria-labelledby="fields-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="fields-h">Also from ${esc(site.name)}</h2></div>
        <a class="link" href="${root}index.html">Back to the two fields</a>
      </div>
      <div class="fields__bars">
        ${others.map((x) => fieldBar(ctx, root, x, (site.divisions || []).indexOf(x) + 1)).join(NL + '        ')}
      </div>
    </div>
  </section>` : '',
    ].filter(Boolean).join(NL + NL);
  };
  const front = mine.filter((b) => b.page).slice(0, 3).map((b) => b.name);
  const sections = [
    ['Overview', '', d.sub],
    prpFirst && ['How PRP is prepared', '#prp'],
    items.length && ['The products', '#products'],
    mine.length >= 2 && ['The brands', '#brands'],
    home('regenlab') && !prpFirst && ['How PRP is prepared', '#prp'],
    home('kysense') && ['Where each filler goes', '#fillers'],
    home('innovyal') && ['Dermboosters', '#boosters'],
  ].filter(Boolean);
  return {
    file: `${d.slug}.html`, current: 'products', tint: d.tint, door: true, sections, next: ['brands', 'science', 'training'],
    request: (root) => visitHref(root, { field: d.slug }),
    title: `${d.name}: ${lowerFirst(d.sub)} for Saudi clinics | ${site.name}`,
    description: d.lead,
    moments: home('regenlab') ? ['line-carries-colour'] : [],
    closeH2: front.length ? `Stock ${list(front)} at your clinic` : undefined,
    body,
  };
}
