// The company, in three pages (the split follows the "About" and "Our Company" pages of roche.com and sanofi.com:
// an overview that leads on, and one page for each longer chapter; the layouts follow blocks from shadcnblocks.com,
// written here from scratch).
//
// about.html, the main page of the site: who Derma City is, at a glance
//   the opening        the identity line and one paragraph, a cluster of three pictures that lean towards the
//                      pointer, three figures and a cue to scroll (content/site.json, "opening")
//   the two fields     the bars that lead to medical.html and aesthetics.html
//   who we are         a row of photographs that travels as the page scrolls, then the statement
//   in figures         four cards that turn over, their figures counting up                   (React Bits, Flip Card, Count Up)
//   our vision         a photograph that opens to the whole screen as the page scrolls        (React Bits, Scroll Expand)
//   origins            the globe
//   brands and clinics two rows that travel in opposite directions                            (Logos 24)
//
// story.html, "Our story": the history, a line to drag, one stop for each step in content/site.json "history" (Timeline 25)
// manifesto.html, "Mission and manifesto": the mission with the profile card, then the eight commitments
//
// rangeSection and standardsSection are written in this file too; brands.html and science.html use them.
import { esc, img, arrow, imgSize, profileCard, fmtDate, heroStatement, trail, business } from './lib.mjs';
import { fieldBar, originSection, flipSection, count, list, plural } from './home.mjs';

const NL = String.fromCharCode(10);
const two = (i) => String(i).padStart(2, '0');

/** The turning badge with the identity line around it. */
export const badge = (site, cls = '') => `<div class="lead__badge${cls ? ' ' + cls : ''}" aria-hidden="true">
      <svg class="lead__spin" viewBox="0 0 132 132"><defs><path id="badge-c" d="M66 66m-49 0a49 49 0 1 1 98 0a49 49 0 1 1-98 0"/></defs><text><textPath href="#badge-c" textLength="302">${esc(`${site.name} · ${site.identity} · `.toUpperCase())}</textPath></text></svg>
      <svg class="lead__star" viewBox="0 0 24 24"><path d="M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4-6.4-2.1 6.4-2.1z"/></svg>
    </div>`;

/* ------------------------------------------------------------------ who we are: the photographs
   [file, alt, shape, where the picture is cropped]. A cut-out stands on a tinted card. */
const PHOTOS = [
  ['innovyal-models-four.webp', 'Four women with clear, glowing skin, smiling, from the Innovyal campaign', 'wide', '50% 30%'],
  ['regenlab-bct-ha-tubes.webp', 'Two RegenLab Cellular Matrix tubes held up in a gloved hand', 'cut', '', '#1d5a96'],
  ['jbp-curacen-group.webp', 'A group of JBP Curacen Essence vials, one lying on its side', 'wide', '50% 50%'],
  ['innovyal-model-close.webp', 'A close portrait of a woman with clear skin, from the Innovyal campaign', 'tall', '40% 28%'],
  ['kysense-volume.webp', 'Kysense Volume filler box, royal blue', 'wide', '50% 50%'],
  ['innovyal-models-shoulder.webp', 'Two women with glowing skin, one looking over her shoulder, from the Innovyal campaign', 'tall', '70% 24%'],
  ['jbp-curacen-pair.webp', 'Two vials of Curacen Essence in front of their burgundy boxes', 'wide', '50% 50%'],
];

function whoSection(root, site) {
  const say = site.whoWeAre.split(' ');
  return `  <section class="section strip" id="who" aria-labelledby="who-h">
    <div class="wrap">
      <div class="pstrip" data-pstrip>
        <ul class="pstrip__track">
          ${PHOTOS.map(([file, alt, shape, pos, tint]) => `<li class="pstrip__item pstrip__item--${shape}"${tint ? ` style="--tint: ${tint}"` : ''}>${img(root, file, alt, { sizes: shape === 'cut' ? '200px' : '(max-width: 639px) 78vw, 560px', style: pos ? `object-position: ${pos}` : '', subject: shape === 'cut' ? 'product' : 'brand' })}</li>`).join(NL + '          ')}
        </ul>
      </div>
      <div class="grid strip__text">
        <div class="span-7">
          <p class="t-label who__label">Who we are</p>
          <h2 class="who__say" id="who-h" data-lit>${say.map((w, i) => `<span class="w${i >= say.length - 2 ? ' w--hl' : ''}">${esc(w)}</span>`).join(' ')}</h2>
        </div>
        <dl class="span-4 start-9 who__list">
          <div><dt>What we do</dt><dd>${esc(site.whatWeDo)}</dd></div>
          <div><dt>Our ambition</dt><dd>${esc(site.ambition)}</dd></div>
        </dl>
      </div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ our vision: a photograph that opens as the page scrolls
   After Scroll Expand (React Bits): a framed picture grows to the whole screen while its title leaves and the words
   arrive on it. Without the script it is simply the full picture with the words on it. */
function visionSection(root, site) {
  return `  <section class="section sx" id="vision" data-sx aria-labelledby="vision-h">
    <div class="sx__stage">
      <div class="sx__frame">
        ${img(root, 'innovyal-models-four.webp', '', { cls: 'sx__media', sizes: '100vw', subject: 'brand' })}
        <span class="sx__scrim" aria-hidden="true"></span>
        <div class="sx__over">
          <h2 class="t-label" id="vision-h">Our vision</h2>
          <p class="sx__text">${esc(site.vision)}</p>
          <a class="btn btn--light" href="${root}manifesto.html">Read the manifesto${arrow}</a>
        </div>
      </div>
      <p class="sx__title" aria-hidden="true">Our vision</p>
      <p class="sx__hint" aria-hidden="true">Scroll</p>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ our history: a line to drag
   One stop for each entry of "history" in content/site.json. A stop with a "date" shows it; when every stop has one,
   the large figure and the ruler show years, and until then they count the steps (01, 02 ...). */
function historySection(root, site) {
  const stops = site.history || [];
  const dated = stops.every((s) => s.date);
  const when = (s) => (s.date ? (s.date.length > 4 ? fmtDate(s.date) : s.date) : '');
  const pic = (s) => {
    if (s.figure) return `<span class="tl__pic tl__pic--fig"><b>${esc(s.figure)}</b></span>`;
    const [w] = imgSize(s.image);
    return `<span class="tl__pic tl__pic--${s.mode || 'photo'}">${img(root, s.image, s.alt || '', { sizes: s.mode === 'photo' ? '(max-width: 639px) 240px, 330px' : `${Math.min(w, 220)}px`, subject: s.mode === 'logo' ? 'logo' : 'product' })}</span>`;
  };
  return `  <section class="section tl" id="history" aria-labelledby="history-h">
    <div class="wrap">
      <div class="tl__head">
        <div class="section-head">
          <h2 id="history-h">Our history, step by step</h2>
          <p>From the first PRP kits to ${count(site.brandCount).toLowerCase()} brands. Drag the line, or use the arrow keys.</p>
        </div>
        <p class="tl__big" aria-hidden="true"><span data-tl-big>${dated ? esc(stops[0].date.slice(0, 4)) : '01'}</span>${dated ? '' : `<small>of ${two(stops.length)}</small>`}</p>
      </div>
      <div class="tl__view" data-tl tabindex="0" role="group" aria-roledescription="timeline" aria-label="The history of ${esc(site.name)} in ${stops.length} steps. Use the left and right arrow keys to move along it.">
        <ol class="tl__track" style="--n: ${stops.length}">
          ${stops.map((s, i) => { const inner = `${pic(s)}<span class="tl__cap"><b>${esc(s.title)}</b><span>${esc(s.text)}</span>${when(s) ? `<em>${esc(when(s))}</em>` : ''}</span>`; return `<li class="tl__stop" data-big="${dated ? esc(s.date.slice(0, 4)) : two(i + 1)}">${s.href ? `<a class="tl__card" href="${root}${s.href}">${inner}</a>` : `<div class="tl__card">${inner}</div>`}<span class="tl__tick" aria-hidden="true">${dated ? esc(s.date.slice(0, 4)) : two(i + 1)}${!dated && s.date ? `<i>${esc(s.date.slice(0, 4))}</i>` : ''}</span></li>`; }).join(NL + '          ')}
        </ol>
        <span class="tl__line" aria-hidden="true"><i class="tl__grip"><svg viewBox="0 0 16 16"><path d="M6 4.5 2.5 8 6 11.5M10 4.5 13.5 8 10 11.5"/></svg></i></span>
      </div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ the range, counted (isometric bars)
   Every figure is counted from content/products and content/brands.json when the site is built. The first set is
   drawn into the page; assets/derma/blocks.js redraws the bars when another set is chosen. */
const ISO = { w: 44, d: 24, h: 230 };
export function isoBar(v, tint) {
  const { w, d } = ISO, h = Math.round(v * ISO.h);
  return `<svg class="iso__bar" width="1" height="1" aria-hidden="true"${tint ? ` style="--tint: ${tint}"` : ''}><polygon class="iso__l" points="${-w},${-d} 0,0 0,${-h} ${-w},${-(d + h)}"/><polygon class="iso__r" points="0,0 ${w},${-d} ${w},${-(d + h)} 0,${-h}"/><polygon class="iso__t" points="0,${-h} ${w},${-(d + h)} 0,${-(2 * d + h)} ${-w},${-(d + h)}"/></svg>`;
}

export function rangeSection(root, ctx, request) {
  const { brands, products } = ctx;
  const tally = (items, key) => { const m = new Map(); for (const x of items) { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
  const tintOf = (name) => (brands.find((b) => b.name === name) || {}).tint || '';
  const byBrand = tally(products, (p) => brands.find((b) => b.slug === p.brand).name);
  const byKind = tally(brands, (b) => b.category);
  const byOrigin = tally(brands, (b) => b.origin);
  const made = byOrigin.reduce((n, [, v]) => n + v, 0);
  const sets = [
    { tab: 'Products', total: plural(products.length, 'product'), note: 'each with its own page, by brand', bars: byBrand.map(([name, v]) => ({ name, v, tint: tintOf(name) })) },
    { tab: 'Brands', total: plural(brands.length, 'brand'), note: 'by kind of product', bars: byKind.map(([name, v]) => ({ name, v })) },
    { tab: 'Origins', total: plural(made, 'brand'), note: 'by the country they are made in', bars: byOrigin.map(([name, v]) => ({ name, v })) },
  ].filter((s) => s.bars.length);
  const first = sets[0];
  // every set is drawn into the page; assets/derma/blocks.js shows one at a time and lets its bars rise
  const bars = (s) => { const max = Math.max(...s.bars.map((b) => b.v)); return s.bars.map((b) => { const v = (b.v / max).toFixed(3); return `<li style="--v: ${v}" data-v="${v}"><span class="iso__val">${b.v}</span>${isoBar(b.v / max, b.tint)}<span class="iso__name">${esc(b.name)}</span></li>`; }).join(NL + '            '); };
  return `  <section class="section range" id="range" aria-labelledby="range-h">
    <div class="wrap">
      <div class="range__head">
        <h2 id="range-h">The range, counted</h2>
        <div>
          <p>Counted from this site’s own product and brand pages, so the figures move when the range does.</p>
          <div class="btn-row"><a class="btn btn--primary" href="${root}products.html">See all products${arrow}</a><a class="btn btn--secondary" href="${request}">Request a rep visit</a></div>
        </div>
      </div>
      <div class="iso" data-iso data-geo="${ISO.w},${ISO.d},${ISO.h}">
        <div class="iso__top">
          <p class="iso__total"><b data-iso-total>${esc(first.total)}</b><span data-iso-note>${esc(first.note)}</span></p>
          <div class="iso__seg" role="group" aria-label="What to count">
            ${sets.map((s, i) => `<button type="button" data-set="${i}" data-total="${esc(s.total)}" data-note="${esc(s.note)}" aria-pressed="${i ? 'false' : 'true'}">${esc(s.tab)}</button>`).join('')}
          </div>
        </div>
        <div class="iso__plot">
          <span class="iso__floor" aria-hidden="true"></span>
          ${sets.map((s, i) => `<ol class="iso__bars" data-iso-bars="${i}" aria-label="${esc(s.tab)}"${i ? ' hidden' : ''}>
            ${bars(s)}
          </ol>`).join(NL + '          ')}
        </div>
      </div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ brands and clinics: two rows that travel */
function logosSection(root, site, brands) {
  const brandItem = (b) => {
    const href = b.page ? `${root}brands/${b.slug}.html` : `${root}products.html`;
    return `<li><a class="mq__logo" href="${href}"${b.logo ? ` aria-label="${esc(b.name)}"` : ''}>${b.logo ? img(root, b.logo, '', { sizes: '180px', subject: 'logo' }) : `<span>${esc(b.name)}</span>`}</a></li>`;
  };
  return `  <section class="section logos" id="clients" aria-labelledby="clients-h">
    <div class="wrap">
      <div class="logos__head">
        <h2 id="clients-h">${count(brands.length)} brands, more than 400 clinics and hospitals</h2>
        <p>The brands we supply, and some of the clinics and hospitals that use them.</p>
      </div>
      <div class="sloop mq" data-loop><ul class="sloop__track" aria-label="The brands ${esc(site.name)} supplies">${brands.map(brandItem).join('')}</ul></div>
      <div class="sloop mq mq--names" data-loop="back"><ul class="sloop__track" aria-label="Some of the clinics and hospitals we supply">${site.clients.map((c) => `<li><span class="mq__name">${esc(c)}</span></li>`).join('')}</ul></div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ standards: the makers' certifications
   Each seal is drawn here as plain line art with the standard's name; none is a copy of an official mark. */
export function standardsSection(root, site, brands) {
  const list = site.standards || [];
  if (!list.length) return '';
  const seal = (s, i) => `<svg class="seal" viewBox="0 0 132 132" aria-hidden="true">
              <defs><path id="seal-c${i}" d="M66 66m-51 0a51 51 0 1 1 102 0a51 51 0 1 1-102 0"/></defs>
              <circle class="seal__o" cx="66" cy="66" r="63"/><circle class="seal__i" cx="66" cy="66" r="40"/>
              <text class="seal__ring"><textPath href="#seal-c${i}" textLength="312">${esc(`${s.ring} · ${s.ring} · `.toUpperCase())}</textPath></text>
              <text class="seal__mark" x="66" y="${s.sub ? 66 : 72}" text-anchor="middle"${s.mark.length > 6 ? ' textLength="62" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(s.mark)}</text>${s.sub ? `
              <text class="seal__sub" x="66" y="82" text-anchor="middle"${s.sub.length > 10 ? ' textLength="60" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(s.sub)}</text>` : ''}
            </svg>`;
  return `  <section class="section stds" id="standards" aria-labelledby="standards-h">
    <div class="wrap">
      <div class="stds__head">
        <h2 id="standards-h">Standards behind the products we supply</h2>
        <p>Each mark is held by the maker and covers the products named under it.</p>
      </div>
      <ul class="stds__row">
        ${list.map((s, i) => { const b = brands.find((x) => x.slug === s.brand); return `<li style="--i: ${i}">
          ${b && b.page ? `<a href="${root}brands/${b.slug}.html" aria-label="${esc(s.text)} See ${esc(b.name)}.">${seal(s, i)}</a>` : seal(s, i)}
          <p>${esc(s.text)}</p>
        </li>`; }).join(NL + '        ')}
      </ul>
      <a class="btn btn--secondary" href="${root}brands.html">See the brands${arrow}</a>
    </div>
  </section>`;
}

/**
 * The manifesto (content/site.json, "manifesto"): eight commitments, in the company's own words.
 * From 1024px the list sits on the left and the commitment under the pointer, the focus or a tap opens in the card
 * beside it (the kit's data-peek). Narrower, and without script, it is one plain list with every commitment written out.
 * The card repeats the list for the eye only, so it is hidden from screen readers.
 */
function manifesto(site) {
  const total = site.manifesto.length;
  const body = (m) => `<p>${esc(m.text)}</p>${m.points ? `<ul>${m.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
  // a long title can carry a "short" form for the list; the rest of it stays in the page for screen readers and phones
  const title = (m) => (m.short && m.title.startsWith(m.short) ? `${esc(m.short)}<span class="manifesto__tail">${esc(m.title.slice(m.short.length))}</span>` : esc(m.title));
  return `  <section class="section manifesto" id="manifesto" aria-labelledby="manifesto-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="manifesto-h">The Derma City manifesto. <span class="muted">${count(total)} commitments that guide every decision, innovation and partnership.</span></h2>
      </div>
      <div class="grid manifesto__grid" data-peek>
        <ol class="manifesto__list span-5">
          ${site.manifesto.map((m, i) => `<li data-peek-to="m${i + 1}" tabindex="0"><span class="manifesto__n" aria-hidden="true">${two(i + 1)}</span><h3 class="manifesto__t">${title(m)}</h3><div class="manifesto__body">${body(m)}</div></li>`).join('\n          ')}
        </ol>
        <div class="manifesto__card span-6 start-7" aria-hidden="true">
          <span class="aura"><i></i></span>
          ${site.manifesto.map((m, i) => `<div class="manifesto__panel" data-peek-for="m${i + 1}"${i ? ' hidden' : ''}><span class="manifesto__big">${two(i + 1)}</span><p class="manifesto__label">${two(i + 1)} / ${two(total)}</p><p class="manifesto__pt">${esc(m.title)}</p>${body(m)}</div>`).join('\n          ')}
        </div>
      </div>
    </div>
  </section>`;
}

export function about(ctx) {
  const { site, brands, products } = ctx;
  const fields = site.divisions || [];
  const kinds = [...new Set(brands.map((b) => b.category))];
  // the opening: a label over the headline and up to three pictures, each of a brand (content/site.json, "opening")
  const open = site.opening || {};
  const pics = (open.pictures || []).slice(0, 3).map((x) => ({ ...x, b: brands.find((y) => y.slug === x.brand) })).filter((x) => x.b && x.b.page);
  // Derma City in figures: [figure, what it counts, the back of the card, tint]
  const figures = [
    ['400+', 'clinics and hospitals supplied', `${list(site.clients.slice(0, 4))} are among them.`, '#007eb4'],
    ['50+', 'professionals in our team', 'Our reps have academic medical backgrounds and learn each brand in depth.', '#2b3a9a'],
    [String(brands.length), 'brands from one Riyadh supplier', `${list(brands.map((b) => b.name))}.`, '#009ca8'],
    [String(products.length), 'products, each with its own page', 'Send any product page to a client by link or WhatsApp, or print it as a product sheet. Our reps train your team on every one.', '#f07818'],
  ];
  const body = (root) => {
    const request = `${root}contact.html#visit`;
    return [
      `  <section class="hero hero--about hero--lead" data-enter data-lead aria-labelledby="hero-h">
    <span class="aura aura--side" aria-hidden="true"><i></i></span>
    <div class="wrap">
      <div class="hero-text lead2${pics.length ? '' : ' lead2--plain'}">
        <div class="abt abt--plain lead2__text">
          <p class="t-label who__label">${esc(open.label || `About ${site.name}`)}</p>
          <h1 id="hero-h">${esc(site.identity)} <span class="abt__second">for Saudi clinics, since ${site.founded}</span></h1>
          <p class="abt__lead">${esc(site.name)} supplies clinics and hospitals from Riyadh with ${count(brands.length).toLowerCase()} brands, from ${esc(kinds[0])} to ${esc(kinds[1].replace(/^HA /, 'hyaluronic acid '))} and ${esc(kinds[kinds.length > 3 ? 3 : kinds.length - 1].toLowerCase())}. Our reps train your team on every product.</p>
          <div class="btn-row"><a class="btn btn--primary" href="${request}">Request a rep visit${arrow}</a><a class="btn btn--secondary" href="#fields">Choose your field</a></div>
        </div>
        ${pics.length ? `<div class="lead2__stage" data-enter-media>
          ${pics.map((x, i) => `<a class="lead2__card lead2__card--${i + 1}${x.cut ? ' lead2__card--cut' : ''}" href="${root}brands/${x.b.slug}.html" style="--i: ${i}${x.b.tint ? `; --tint: ${x.b.tint}` : ''}"><span class="lead2__in">${img(root, x.image, x.alt, { eager: true, sizes: i ? '(max-width: 1023px) 34vw, 230px' : '(max-width: 1023px) 92vw, 420px', style: x.pos ? `object-position: ${x.pos}` : '' })}<span class="lead2__cap"><b>${esc(x.b.name)}</b>${esc(x.b.category)}</span></span></a>`).join(NL + '          ')}
          ${badge(site, 'lead2__badge')}
        </div>` : ''}
      </div>
      <div class="lead2__rail">
        <dl class="lead2__figs">${figures.slice(0, 3).map(([fig, what]) => `<div><dt>${esc(what)}</dt><dd data-count>${esc(fig)}</dd></div>`).join('')}</dl>
        <a class="lead2__cue" href="#fields"><span class="lead2__mouse" aria-hidden="true"></span><span class="lead2__cue-t">Scroll<b>The two fields</b></span></a>
      </div>
    </div>
    ${pics.length ? '' : badge(site, 'abt__badge')}
  </section>`,
      `  <section class="section fields fields--two" id="fields" aria-labelledby="fields-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="fields-h">${count(fields.length)} fields. <span class="muted">Each one opens its own pages.</span></h2></div>
        <a class="link" href="${root}products.html">See all products</a>
      </div>
      <div class="fields__bars">
        ${fields.map((d, i) => fieldBar(ctx, root, d, i + 1)).join(NL + '        ')}
      </div>
    </div>
  </section>`,
      whoSection(root, site),
      flipSection('figures', `${site.name} in figures.`, 'Turn a card to read more.', figures),
      visionSection(root, site),
      originSection(root, site, brands),
      logosSection(root, site, brands),
    ].filter(Boolean).join(NL + NL);
  };
  // the page's sections, for its menu in the bar (templates/lib.mjs)
  const sections = [
    ['The two fields', '#fields', fields.map((d) => d.name).join(' and ')],
    ['Who we are', '#who'],
    [`${site.name} in figures`, '#figures'],
    ['Our vision', '#vision'],
    ['Where the brands are made', '#origins'],
    ['Brands and clinics', '#clients'],
  ];
  return {
    file: 'about.html', current: 'about', sections, next: ['story', 'manifesto', 'products'],
    title: `About ${site.name}: ${site.identity.toLowerCase()} for Saudi clinics, in Riyadh since ${site.founded}`,
    description: `${site.name} is an ${site.identity.toLowerCase()} in Riyadh: ${brands.length} brands for more than 400 clinics and hospitals since ${site.founded}. Who we are, our two fields and our vision.`,
    closeH2: 'Meet a Derma City rep at your clinic',
    jsonld: business(site),
    body,
  };
}

/** story.html, "Our story": the history line on a page of its own. */
export function story(ctx) {
  const { site, brands } = ctx;
  const body = (root) => [
    heroStatement({ ground: 'lines',
      trail: trail(root, [['About', 'about.html']], 'Our story'),
      h1: `From the first PRP kits to ${count(brands.length).toLowerCase()} brands`,
      lead: `${site.name} began supplying Saudi clinics from Riyadh in ${site.founded}. Today it supplies more than 400 clinics and hospitals.`,
      buttons: [['See our history', '#history'], ['Read the manifesto', `${root}manifesto.html`]],
      facts: [['Founded', String(site.founded)], ['Based in', 'Riyadh'], ['Brands', String(brands.length)], ['Clinics and hospitals', '400+']],
    }),
    historySection(root, { ...site, brandCount: brands.length }),
  ].join(NL + NL);
  return {
    file: 'story.html', current: 'about', next: ['manifesto', 'products', 'training'],
    title: `Our story: ${site.name} in Riyadh since ${site.founded}`,
    description: `The history of ${site.name}, step by step: from the first PRP kits in ${site.founded} to ${brands.length} brands for more than 400 clinics and hospitals in Saudi Arabia.`,
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

/** manifesto.html, "Mission and manifesto": what the company stands for, in its own words. */
export function manifestoPage(ctx) {
  const { site } = ctx;
  const person = (site.people || [])[0] || { name: site.ceo, title: 'CEO' };
  const body = (root) => [
    `  <section class="section statement statement--open" id="mission" data-moment="word-highlight" data-moment-opts='{"from": 0.9, "to": 0.6}' aria-labelledby="hero-h">
    <div class="wrap">
      <div class="grid mission-grid">
        <div class="span-7">
          ${trail(root, [['About', 'about.html']], 'Mission and manifesto')}
          <h1 class="t-label" id="hero-h">Our mission</h1>
          <p class="mo-wh__text mission-text">“${esc(site.missionQuote).replace('enhancing patients’ quality of life', '<strong>enhancing patients’ quality of life</strong>')}”</p>
        </div>
        <div class="span-4 start-9">
          ${profileCard(root, site, person)}
        </div>
      </div>
    </div>
  </section>`,
    manifesto(site),
  ].join(NL + NL);
  return {
    file: 'manifesto.html', current: 'about', next: ['story', 'products', 'training'],
    title: `Mission and manifesto | ${site.name}`,
    description: `The mission of ${site.name} and the ${site.manifesto.length} commitments of its manifesto, from “${site.manifesto[0].title}” to “${site.manifesto[site.manifesto.length - 1].title}”.`,
    moments: ['word-highlight'],
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}
