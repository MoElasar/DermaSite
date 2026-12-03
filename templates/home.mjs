// The home page: product showcase, brands, vision, the PRP tube, the Kysense face map, Innovyal, news, request form.
import { esc, img, arrow, facts, fmtDate, formEndpoint, formFailed, trapField } from './lib.mjs';

const TILE_SIZES = { photo: '(max-width: 639px) 230px, (max-width: 1023px) 220px, 320px', cut: '(max-width: 639px) 115px, (max-width: 1023px) 150px, 220px', logo: '(max-width: 639px) 100px, 200px' };

// the products that stand in the hero showcase, with the share of the stage's height each one takes
const SHOW = [['cellular-matrix', 90], ['kysense-volume', 150], ['innovyal-lightening-action', 56], ['innovyal-txa-cream', 88], ['curacen-essence', 60], ['ghc-mask-and-essence', 58]];

/** One brand tile; brands with a page link to it, the others to the request form. */
export function brandTile(root, b, request, span = 4) {
  const t = b.tile;
  const cls = t.mode === 'cut' ? ' brand-media--cut' : t.mode === 'logo' ? ' brand-media--logo' : t.mode === 'word' ? ' brand-media--word' : '';
  const style = [t.pos ? `object-position: ${t.pos}` : '', t.logoW ? `--logo-w: ${t.logoW}px` : ''].filter(Boolean).join('; ');
  const href = b.page ? `${root}brands/${b.slug}.html` : `${request}`;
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

export function requestForm(ctx) {
  const options = ['All brands', ...ctx.brands.map((b) => b.name)].map((n) => `<option>${esc(n)}</option>`).join('');
  return `<form class="form" action="mailto:${ctx.site.email}" method="post" enctype="text/plain" data-endpoint="${formEndpoint(ctx.site, 'visit')}" data-sent="Your rep visit request is in. We call back ${esc(ctx.site.hours)}." data-failed="${esc(formFailed(ctx.site))}" novalidate>
              <div class="field"><label for="f-clinic">Clinic or hospital</label>
                <input id="f-clinic" name="clinic" type="text" autocomplete="organization" required aria-describedby="f-clinic-err">
                <p class="field__error" id="f-clinic-err" hidden>Write the name of your clinic or hospital.</p></div>
              <div class="field"><label for="f-name">Your name</label>
                <input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="f-name-err">
                <p class="field__error" id="f-name-err" hidden>Write the name we should ask for.</p></div>
              <div class="field"><label for="f-phone">Phone</label>
                <input id="f-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required aria-describedby="f-phone-err">
                <p class="field__error" id="f-phone-err" hidden>Write a phone number the rep can call.</p></div>
              <div class="field"><label for="f-email">Email</label>
                <input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="f-email-err">
                <p class="field__error" id="f-email-err" hidden>Write an email address with an @, like name@clinic.sa.</p></div>
              <div class="field field--full"><label for="f-brand">Brand you want to see</label>
                <select id="f-brand" name="brand" data-prefill="brand">${options}</select></div>
              ${trapField('f-note2')}
              <div class="btn-row"><button class="btn btn--primary" type="submit">Request a rep visit</button></div>
              <p class="form__status" role="status" data-form-status></p>
            </form>`;
}

// the face of the Kysense map: plain line art, with one zone for each area the fillers treat
const ZONES = [
  ['fine', 'Fine lines', 'precise', '<path class="z-hit" d="M150 104 Q200 95 250 104"/><path class="z-line" d="M150 104 Q200 95 250 104"/><path class="z-hit" d="M156 122 Q200 114 244 122"/><path class="z-line" d="M156 122 Q200 114 244 122"/>'],
  ['temples', 'Temples', 'volume extreme', '<ellipse class="z-fill" cx="88" cy="170" rx="15" ry="26"/><ellipse class="z-fill" cx="312" cy="170" rx="15" ry="26"/>'],
  ['cheeks', 'Cheeks', 'volume extreme', '<ellipse class="z-fill" cx="122" cy="248" rx="33" ry="27"/><ellipse class="z-fill" cx="278" cy="248" rx="33" ry="27"/>'],
  ['deep', 'Deeper lines', 'define', '<path class="z-hit" d="M166 262 Q150 286 153 312"/><path class="z-line" d="M166 262 Q150 286 153 312"/><path class="z-hit" d="M234 262 Q250 286 247 312"/><path class="z-line" d="M234 262 Q250 286 247 312"/>'],
  ['lips', 'Lips', 'define precise', '<path class="z-fill" d="M168 306 Q186 292 200 300 Q214 292 232 306 Q200 336 168 306 Z"/>'],
  ['corners', 'Corners of the mouth', 'precise', '<circle class="z-fill" cx="158" cy="308" r="7"/><circle class="z-fill" cx="242" cy="308" r="7"/>'],
  ['chin', 'Chin', 'volume extreme', '<ellipse class="z-fill" cx="200" cy="364" rx="28" ry="16"/>'],
  ['jaw', 'Jawline', 'volume extreme', '<path class="z-hit" d="M90 300 C106 346 132 378 162 392"/><path class="z-line" d="M90 300 C106 346 132 378 162 392"/><path class="z-hit" d="M310 300 C294 346 268 378 238 392"/><path class="z-line" d="M310 300 C294 346 268 378 238 392"/>'],
];
const faceMap = (names) => `<div class="facemap span-6 start-7" data-facemap>
          <svg viewBox="0 0 400 470" role="group" aria-label="A face with the areas each Kysense filler treats">
            <g class="face-lines" aria-hidden="true">
              <path d="M200 38 C292 38 332 112 332 192 C332 262 302 334 252 378 C226 402 174 402 148 378 C98 334 68 262 68 192 C68 112 108 38 200 38 Z"/>
              <path d="M68 196 C52 196 50 236 70 244"/><path d="M332 196 C348 196 350 236 330 244"/>
              <path d="M116 166 Q146 151 176 163"/><path d="M224 163 Q254 151 284 166"/>
              <path d="M122 192 Q148 204 174 192"/><path d="M226 192 Q252 204 278 192"/>
              <path d="M200 188 L200 252"/><path d="M185 264 Q200 274 215 264"/>
              <path d="M168 306 Q186 292 200 300 Q214 292 232 306"/><path d="M168 306 Q200 314 232 306"/><path d="M168 306 Q200 336 232 306"/>
              <path d="M160 394 L156 462"/><path d="M240 394 L244 462"/>
            </g>
            ${ZONES.map(([id, label, fillers, shapes], i) => `<g class="zone" data-zone="${id}" data-label="${label}" data-fillers="${fillers}" tabindex="0" role="button" aria-label="${label}: Kysense ${fillers.split(' ').map((f) => names[f]).join(' or ')}" style="--i: ${i}">${shapes}</g>`).join('\n            ')}
          </svg>
          <p class="facemap__read" aria-live="polite"><strong>Point at an area of the face</strong> <span>to see which filler treats it.</span></p>
        </div>`;

export default function home(ctx) {
  const { site, brands, products, news } = ctx;
  const kys = products.filter((p) => p.brand === 'kysense');
  const names = Object.fromEntries(kys.map((p) => [p.short.toLowerCase(), p.short]));
  const show = SHOW.map(([slug, h]) => { const p = products.find((x) => x.slug === slug); return { p, h, brand: brands.find((b) => b.slug === p.brand).name }; });
  const n = brands.length, half = Math.ceil(n / 2), span = half === 4 ? 3 : 4;
  const count = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || String(n);
  const body = (root) => `  <section class="hero hero--product" data-enter aria-labelledby="hero-h">
    <div class="wrap"><div class="hero-text hero__in">
      <div class="hero__head">
        <div>
          <h1 id="hero-h">PRP kits and fillers for Saudi clinics</h1>
          <p class="hero__lead">RegenLab, Kysense, Innovyal and JBP from one Riyadh supplier, now in more than 400 clinics and hospitals. Our reps train your team on every product.</p>
        </div>
        <div class="btn-row"><a class="btn btn--primary" href="#request">Request a rep visit${arrow}</a><a class="btn btn--secondary" href="products.html">See all products</a></div>
      </div>
      <div class="hero__stage" data-enter-media>
        <span class="aura" aria-hidden="true"><i></i></span>
        <div class="showcase" data-showcase tabindex="0" role="group" aria-roledescription="carousel" aria-label="Product showcase">
          <div class="showcase__rail">
            ${show.map(({ p, h, brand }) => `<a class="showcase__item${p.hero.mode === 'cut' ? '' : ' showcase__item--photo'}" href="products/${p.slug}.html" data-brand="${esc(brand)}" data-name="${esc(p.h1)}" data-line="${esc(p.summary)}" style="--h: ${h}%">${img(root, p.hero.image, p.hero.alt, { eager: true, sizes: '(max-width: 639px) 220px, 340px' })}</a>`).join('\n            ')}
          </div>
          <div class="showcase__info" aria-live="polite">
            <p class="t-label showcase__brand">${esc(show[0].brand)}</p>
            <p class="t-card showcase__name">${esc(show[0].p.h1)}</p>
            <p class="showcase__line">${esc(show[0].p.summary)}</p>
          </div>
          <div class="showcase__nav">
            <button class="showcase__btn" type="button" data-dir="-1" aria-label="Previous product"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            <div class="showcase__dots" role="tablist" aria-label="Choose a product">
              ${show.map(({ p }, i) => `<button class="showcase__dot${i ? '' : ' is-on'}" type="button" role="tab" aria-selected="${i ? 'false' : 'true'}" aria-label="${esc(p.name)}"></button>`).join('')}
            </div>
            <button class="showcase__btn" type="button" data-dir="1" aria-label="Next product"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          </div>
        </div>
      </div>
    </div></div>
  </section>

  <section class="section g2" id="brands" aria-labelledby="brands-h">
    <div class="wrap">
      <div class="group">
        <div class="section-head">
          <h2 id="brands-h">${count} brands of injectables, PRP kits and skin care</h2>
          <p>Our clinics include Dr. Sulaiman Al Habib, Mouwasat Hospital, International Medical Center and Specialized Medical Center.</p>
        </div>
        <div class="grid">
          ${brands.slice(0, half).map((b) => brandTile(root, b, '#request', span)).join('\n          ')}
        </div>
      </div>
      <div class="grid">
        ${brands.slice(half).map((b) => brandTile(root, b, '#request', span)).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section statement" id="vision" data-moment="word-highlight" data-moment-opts='{"from": 0.9, "to": 0.64}' aria-label="Our vision">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-6 stack-5">
          <p class="t-label">Our vision</p>
          <p class="mo-wh__text">${esc(site.vision).replace('medical community', '<strong>medical community</strong>')}</p>
          <dl class="points points--stack">
            <div><dt>Our mission</dt><dd>${esc(site.mission)}</dd></div>
            <div><dt>In Saudi Arabia</dt><dd>Since ${site.founded} we have supplied more than 400 medical providers, and we keep adding brands that advance medical aesthetics in the Kingdom.</dd></div>
          </dl>
          <a class="link" href="about.html">Read about Derma City</a>
        </div>
        <div class="frame frame--photo span-6 start-7">
          ${img(root, 'innovyal-portrait-cream.webp', 'A woman with a dab of cream on her cheek, looking up', { cls: 'frame__img', sizes: '(max-width: 1023px) 100vw, 628px', style: 'object-position: 50% 30%', source: 'supplier', subject: 'brand' })}
        </div>
      </div>
    </div>
  </section>

  <section class="section ground-inverse" id="prp" aria-labelledby="prp-h" data-moment="line-carries-colour" data-moment-opts='{"from": "base"}'>
    <div class="wrap">
      <div class="section-head">
        <h2 id="prp-h">RegenLab PRP kits. <span class="muted">One closed tube from blood draw to injection.</span></h2>
        <p>A separating gel holds red and white cells below the platelets, so every RegenKit gives the same PRP, whoever prepares it. <a class="link" href="brands/regenlab.html">See the RegenLab kits</a></p>
      </div>
      <div class="frame prp-lab" data-visual data-prplab>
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
  </section>

  <section class="section" id="fillers" aria-labelledby="fillers-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="fillers-h">Kysense HA fillers. <span class="muted">Four strengths, fine lines to cheek volume.</span></h2></div>
        <a class="link" href="brands/kysense.html">See the Kysense range</a>
      </div>
      <div class="grid grid--top">
        <div class="span-5 stack-5">
          <p class="t-lead">CE-marked by BSI. The HA-Protect process keeps the hyaluronic acid chains long, for results that last up to 12 months.</p>
          <ul class="rows">
            ${kys.map((p) => `<li data-peek-to="${p.short.toLowerCase()}" data-filler="${p.short.toLowerCase()}"><span class="rows__name"><a href="products/${p.slug}.html">${esc(p.short)}</a></span><p>${esc(p.summary)}</p><span class="rows__value">${esc(p.tag)}</span></li>`).join('\n            ')}
          </ul>
        </div>
        ${faceMap(names)}
      </div>
    </div>
  </section>

  <section class="section" id="boosters" aria-labelledby="boosters-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div>
          <h2 id="boosters-h">Innovyal dermboosters. <span class="muted">Three sterile 3 ml vials a box.</span></h2>
          <p>Lightening Action pairs hyaluronic acid with tranexamic acid and niacinamide. Regenerative Action pairs it with polynucleotides. Both use the patented Boost and Shield technology.</p>
        </div>
        <a class="link" href="brands/innovyal.html">See the Innovyal range</a>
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
  </section>

  <section class="section" id="news" aria-labelledby="news-h" style="--h: 1; --hm: 2">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="news-h">News from Derma City</h2></div>
        <a class="link" href="news.html">See all the news</a>
      </div>
      <div class="grid">
        ${news.slice(0, 3).map((a) => newsCard(root, a)).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="request" aria-labelledby="request-h" style="--h: 1; --hm: 2">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5">
          <h2 id="request-h">Request a rep visit</h2>
          <p class="t-lead request-lead">Tell us about your clinic and the brands you want to see. A Derma City rep will call you to book the visit.</p>
          <div class="form-panel">
            ${requestForm(ctx)}
          </div>
        </div>
        <div class="span-6 start-7">
          <div class="cx cx-map" aria-label="Where to find Derma City" data-cx-map="assets/client/map-al-rabie.json">
            <div class="cx-map__ground">
              <svg class="cx-map__svg" role="img" aria-label="Street map of Al Rabie, Riyadh, with Derma City on King Abdulaziz Road"></svg>
              <div class="cx-map__pin" aria-hidden="true">
                <span class="cx-map__halo"></span>
                <span class="cx-map__dot"></span>
                <span class="cx-map__tag">Derma City</span>
              </div>
              <div class="cx-map__scale" aria-hidden="true"><span></span>200 m</div>
            </div>
            <div class="cx-map__card">
              <dl class="contact-list">
                <div><dt>Office</dt><dd>${esc(site.address)}</dd></div>
                <div><dt>Hours</dt><dd>${esc(site.hours)}</dd></div>
                <div><dt>Phone</dt><dd><a class="link" href="tel:${site.phoneHref}">${site.phone}</a></dd></div>
                <div><dt>Email</dt><dd><a class="link" href="mailto:${site.email}">${site.email}</a></dd></div>
              </dl>
              <div class="cx-map__actions">
                <a class="btn btn--secondary" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(site.mapQuery)}">Get directions</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>`;
  return {
    file: 'index.html', current: 'home', map: true,
    title: 'Derma City: PRP kits, fillers and dermboosters for Saudi clinics',
    description: 'Riyadh supplier of RegenLab PRP kits, Kysense fillers, Innovyal dermboosters, JBP Curacen placenta extract, Cimel peels and Meditopic skin care for 400+ clinics.',
    moments: ['word-highlight', 'line-carries-colour'],
    jsonld: { '@context': 'https://schema.org', '@type': 'Organization', name: site.name, url: site.url, email: site.email, telephone: site.phone, foundingDate: String(site.founded), address: { '@type': 'PostalAddress', streetAddress: 'King Abdulaziz Road, Al Rabie', addressLocality: 'Riyadh', addressCountry: 'SA' }, sameAs: Object.values(site.social) },
    body,
  };
}
