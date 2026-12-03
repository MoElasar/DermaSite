// The one-off pages: about, science, news (index and articles), partners, feedback, privacy.
import { esc, img, facts, stepsDiagram, heroSplit, heroStatement, sectionFrame, shareRow, fmtDate, formEndpoint, formFailed, trapField } from './lib.mjs';
import { newsCard } from './home.mjs';

const POINTS = `<div><dt>In the clinic</dt><dd>Our consultants work beside your dermatologists during procedures.</dd></div>
        <div><dt>Medical backgrounds</dt><dd>Sales reps come from academic medical training and learn every brand in depth.</dd></div>
        <div><dt>Kept current</dt><dd>Courses, symposia and international congresses run through the year.</dd></div>`;

/** Tiny Markdown: paragraphs, "## " headings, "- " lists and [text](link); a link starting with / is from the site root. */
export function md(src, root) {
  const inline = (s) => esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a class="link" href="${u.startsWith('/') ? root + u.slice(1) : u}">${t}</a>`);
  return src.trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n');
    if (lines[0].startsWith('## ')) return `<h3>${inline(lines[0].slice(3))}</h3>`;
    if (lines.every((l) => l.startsWith('- '))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('\n          ');
}

/**
 * The manifesto (content/site.json, "manifesto"): eight commitments, in the company's own words.
 * From 1024px the list sits on the left and the commitment under the pointer, the focus or a tap opens in the card
 * beside it (the kit's data-peek). Narrower, and without script, it is one plain list with every commitment written out.
 * The card repeats the list for the eye only, so it is hidden from screen readers.
 */
function manifesto(site) {
  const total = site.manifesto.length;
  const n = (i) => String(i + 1).padStart(2, '0');
  const body = (m) => `<p>${esc(m.text)}</p>${m.points ? `<ul>${m.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
  // a long title can carry a "short" form for the list; the rest of it stays in the page for screen readers and phones
  const title = (m) => (m.short && m.title.startsWith(m.short) ? `${esc(m.short)}<span class="manifesto__tail">${esc(m.title.slice(m.short.length))}</span>` : esc(m.title));
  return `  <section class="section manifesto" id="manifesto" aria-labelledby="manifesto-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="manifesto-h">The Derma City manifesto. <span class="muted">${total === 8 ? 'Eight' : total} commitments that guide every decision, innovation and partnership.</span></h2>
      </div>
      <div class="grid manifesto__grid" data-peek>
        <ol class="manifesto__list span-5">
          ${site.manifesto.map((m, i) => `<li data-peek-to="m${i + 1}" tabindex="0"><span class="manifesto__n" aria-hidden="true">${n(i)}</span><h3 class="manifesto__t">${title(m)}</h3><div class="manifesto__body">${body(m)}</div></li>`).join('\n          ')}
        </ol>
        <div class="manifesto__card span-6 start-7" aria-hidden="true">
          <span class="aura"><i></i></span>
          ${site.manifesto.map((m, i) => `<div class="manifesto__panel" data-peek-for="m${i + 1}"${i ? ' hidden' : ''}><span class="manifesto__big">${n(i)}</span><p class="manifesto__label">${n(i)} / ${n(total - 1)}</p><p class="manifesto__pt">${esc(m.title)}</p>${body(m)}</div>`).join('\n          ')}
        </div>
      </div>
    </div>
  </section>`;
}

export function about(ctx) {
  const { site, brands } = ctx;
  const body = (root) => `${heroStatement({
    h1: 'Derma City, aesthetic medical supplier in Riyadh',
    lead: site.whoWeAre,
    buttons: [['Read our manifesto', '#manifesto'], ['Request a rep visit', `${root}index.html#request`]],
    facts: [['Founded', String(site.founded)], ['Team', '50+ professionals'], ['Clients', '400+ medical providers'], ['Brands', String(brands.length)]],
  })}

  <section class="section" id="vision" aria-labelledby="vision-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="vision-h">Derma City vision and milestones</h2>
      </div>
      <dl class="points points--top">
        <div><dt>Our vision</dt><dd>${esc(site.vision)}</dd></div>
        <div><dt>Our ambition</dt><dd>${esc(site.ambition)}</dd></div>
        <div><dt>What we do</dt><dd>${esc(site.whatWeDo)}</dd></div>
      </dl>
      <div class="frame frame--steps frame--after" data-visual>
        ${stepsDiagram('Derma City milestones in order: the RegenLab PRP kits, JBP Curacen and GHC, Kysense fillers, Innovyal dermboosters, more than 400 clients, and Innovyal Regenerative Action.', site.milestones, [1200, 240], 'h', true)}
      </div>
    </div>
  </section>

${manifesto(site)}

  <section class="section statement" id="mission" data-moment="word-highlight" data-moment-opts='{"from": 0.9, "to": 0.6}' aria-label="Our mission">
    <div class="wrap">
      <p class="t-label">Our mission</p>
      <p class="mo-wh__text mission-text">“${esc(site.missionQuote).replace('enhancing patients’ quality of life', '<strong>enhancing patients’ quality of life</strong>')}”</p>
      <p class="mission-by"><span>${esc(site.ceo)}</span> CEO, ${esc(site.name)}</p>
    </div>
  </section>

  <section class="section edu" id="training" aria-labelledby="training-h" data-moment="letters-assemble" data-moment-opts='{"spread": 1}'>
    <div class="wrap">
      <h2 class="mo-la__type" id="training-h">Education, education, education.</h2>
      <p class="mo-la__sub t-lead measure">Our founder, ${esc(site.founder)}, built Derma City on product training. It is how our reps work with your doctors.</p>
      <dl class="points">
        ${POINTS}
      </dl>
    </div>
  </section>`;
  return {
    file: 'about.html', current: 'about', diagram: true,
    title: 'Derma City: aesthetic medical supplier in Riyadh, vision and team',
    description: `Derma City’s vision, mission, manifesto and milestones: an aesthetic medical supplier in Riyadh serving more than 400 medical providers since ${site.founded}.`,
    moments: ['word-highlight', 'letters-assemble'],
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

export function science(ctx) {
  const P = (slug) => ctx.products.find((p) => p.slug === slug);
  const rows = [
    ['regenkit-acp', 'Over 80% platelet recovery'],
    ['regenkit-acp', 'Over 99.7% of red cells removed'],
    ['cellular-matrix', '2 ml of HA at 20 mg/ml'],
    ['brands/kysense', '90% still improved at 12 months', 'Kysense fillers'],
    ['innovyal-lightening-action', '30 mg tranexamic acid a vial'],
    ['innovyal-regenerative-action', '37.5 mg biopolymer complex'],
    ['curacen-essence', 'Peptides of 5,000 daltons'],
  ];
  const step = (root, h, p, file, alt, style) => `<li class="mo-pc__step">
            <h3>${h}</h3>
            <p>${p}</p>
            <figure class="mo-pc__visual sci-visual"${style ? ` style="${style}"` : ''}>${img(root, file, alt, { sizes: '(max-width: 1023px) 60vw, 600px' })}</figure>
          </li>`;
  const body = (root) => `${heroStatement({
    h1: 'The science behind PRP, fillers and dermboosters',
    lead: 'Each technology Derma City supplies comes with a published mechanism and figures from its maker. This page sums up how they work, with the numbers.',
    buttons: [['Request a rep visit', `${root}index.html#request`], ['See the clinical figures', '#figures']],
    facts: [['RegenLab PRP', '200+ published studies'], ['PRP patients', '2 million+ treated'], ['Kysense at 12 months', '90% still improved'], ['Curacen peptides', '5,000 daltons']],
  })}

  <section class="section" id="how" style="--h: 2" data-moment="pinned-chapters" aria-labelledby="how-h">
    <div class="wrap mo-pc__grid">
      <div class="mo-pc__text">
        <h2 id="how-h">How PRP, fillers and dermboosters work</h2>
        <ol class="mo-pc__steps">
          ${step(root, 'A gel separates the platelets in PRP', 'RegenLab tubes hold a separating gel. After a 5-minute spin it sits between the plasma with its platelets and the red and white cells, so the PRP has a standardised composition.', 'regenkit-layers.webp', 'A RegenKit tube after centrifugation: plasma on top, platelets on the gel surface, the separator gel, then white and red blood cells', 'background: #fff')}
          ${step(root, 'Hyaluronic acid gives PRP a matrix', 'Cellular Matrix adds 2 ml of non-crosslinked hyaluronic acid. Its chains form a cell-friendly matrix and improve the activity of molecules in the PRP.', 'regenlab-bct-ha-layers.webp', 'A Cellular Matrix tube after centrifugation, with hyaluronic acid above the plasma', 'background: #fff')}
          ${step(root, 'Kysense fillers keep HA chains long', 'The HA-Protect process crosslinks hyaluronic acid under an inert atmosphere and removes destructive oxygen species. The long chains survive, for precise injection and high projection.', 'kysense-molecule.webp', 'The Kysense molecule drawing in pale blue on deep blue', 'background: #000f9f')}
          ${step(root, 'Dermboosters shield their actives', 'Innovyal’s Boost and Shield technology preserves hyaluronic acid and guards tranexamic acid, niacinamide or polynucleotides from free radicals.', 'innovyal-lightening-vials.webp', 'Three vials of Innovyal Lightening Action dermbooster')}
        </ol>
      </div>
      <div class="mo-pc__visuals frame"></div>
    </div>
  </section>

  <section class="section" id="figures" aria-labelledby="figures-h" style="--h: 1; --hm: 2">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5">
          <h2 id="figures-h">Clinical figures by product</h2>
          <ul class="rows rows--spec spec-rows">
            ${rows.map(([slug, value, label]) => `<li><span class="rows__name"><a href="${root}${slug.includes('/') ? slug : 'products/' + slug}.html">${esc(label || P(slug).name)}</a></span><span class="rows__value">${esc(value)}</span></li>`).join('\n            ')}
          </ul>
          <p class="data-note">These are the makers’ own published figures. Our reps bring the studies and the instructions for use to your clinic.</p>
        </div>
        ${sectionFrame(root, { image: 'jbp-ampoules.webp', alt: 'A burgundy case of amber JBP placenta extract vials', mode: 'contain', bg: '#ffffff' })}
      </div>
    </div>
  </section>`;
  return {
    file: 'science.html', current: 'science',
    title: 'Derma City science: clinical background of PRP, fillers and dermboosters',
    description: 'How RegenLab PRP, Kysense HA fillers, Innovyal dermboosters and JBP placenta extract work, with the makers’ published clinical figures for each product.',
    moments: ['pinned-chapters'],
    closeH2: 'Ask a rep for the studies behind each product',
    body,
  };
}

export function newsIndex(ctx) {
  const { news } = ctx;
  const count = (c) => news.filter((a) => a.category === c).length;
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = news.filter((a) => a.eventDate && a.eventDate >= today).sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const older = news.slice(3);
  const body = (root) => `${heroStatement({
    h1: 'Derma City news, product updates and events',
    lead: `Company highlights, new products in the range and the events around our brands. ${news.length} articles so far, the latest from ${fmtDate(news[0].date)}.`,
    buttons: [['Request a rep visit', `${root}index.html#request`], ['Read the latest news', '#latest']],
    facts: [['Latest', fmtDate(news[0].date)], ['Company', `${count('Company')} article${count('Company') === 1 ? '' : 's'}`], ['Products', `${count('Products')} article${count('Products') === 1 ? '' : 's'}`], ['Events', `${count('Events')} article${count('Events') === 1 ? '' : 's'}`]],
  })}

  <section class="section" id="latest" aria-labelledby="latest-h" style="--h: 1; --hm: 2">
    <div class="wrap">
      <div class="section-head">
        <h2 id="latest-h">Latest news and product updates</h2>
      </div>
      <div class="grid">
        ${news.slice(0, 3).map((a) => newsCard(root, a)).join('\n        ')}
      </div>
    </div>
  </section>
${older.length ? `
  <section class="section section--flow" id="earlier" aria-labelledby="earlier-h">
    <div class="wrap">
      <div class="section-head"><h2 id="earlier-h">Earlier news</h2></div>
      <ul class="rows">
        ${older.map((a) => `<li><span class="rows__name"><a href="${root}news/${a.slug}.html">${esc(a.title)}</a></span><p>${esc(a.summary)}</p><span class="rows__value">${fmtDate(a.date)}</span></li>`).join('\n        ')}
      </ul>
    </div>
  </section>
` : ''}
  <section class="section ground-inverse band" id="events" aria-labelledby="events-h" data-moment="line-carries-colour" data-moment-opts='{"from": "base"}'>
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5 stack-5">
          <h2 id="events-h">Upcoming events. <span class="muted">Trainings, symposia and congresses.</span></h2>
          <p class="t-lead">${upcoming.length ? `The next ${upcoming.length === 1 ? 'event is' : `${upcoming.length} events are`} listed here.` : 'No upcoming events are listed right now. New dates appear here first.'}</p>
          ${upcoming.length ? `<ul class="rows rows--events">
            ${upcoming.map((a) => `<li><span class="rows__name"><a href="${root}news/${a.slug}.html">${esc(a.title)}</a></span><p>${esc(a.place || a.summary)}</p><span class="rows__value">${fmtDate(a.eventDate)}</span></li>`).join('')}
          </ul>` : ''}
          <dl class="points points--stack">
            <div><dt>Trainings at your clinic</dt><dd>Our reps run product training on site. Ask for a visit to set a date.</dd></div>
            <div><dt>Congresses</dt><dd>The team attends international congresses through the year.</dd></div>
            <div><dt>Follow the news</dt><dd>New dates are also posted on <a class="link" href="${ctx.site.social.instagram}">Instagram</a>.</dd></div>
          </dl>
        </div>
        ${sectionFrame(root, { image: 'innovyal-portrait.webp', alt: 'A woman with clear, even skin touching her face, from the Innovyal campaign', mode: 'cover', pos: '50% 25%' })}
      </div>
    </div>
  </section>`;
  return {
    file: 'news.html', current: 'news',
    title: 'Derma City news: company highlights, product updates and events',
    description: 'News from Derma City: company highlights, product updates and upcoming events for clinics in Saudi Arabia.',
    moments: ['line-carries-colour'],
    closeH2: 'Hear the news from a Derma City rep',
    body,
  };
}

export function article(ctx, a) {
  const url = `${ctx.site.url}/news/${a.slug}.html`;
  const others = ctx.news.filter((x) => x.slug !== a.slug).slice(0, 3);
  const visual = { image: a.image, alt: a.imageAlt, mode: a.imageMode === 'cut' ? 'cut' : 'photo', pos: a.imagePos };
  const body = (root) => `${heroSplit(root, { cls: 'hero--article', crumb: `${fmtDate(a.date)} · ${esc(a.category)}`, h1: a.title, lead: a.summary, visual, key: a.slug, buttons: [['Read the article', '#article', 'secondary'], ['See all the news', `${root}news.html`, 'secondary']] })}

  <section class="section section--flow" id="article" aria-label="Article">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="prose span-7">
          ${md(a.body, root)}
          ${a.source ? `<p><a class="link" href="${esc(a.source)}" rel="noopener">${esc(a.sourceLabel || 'Read the source')}</a></p>` : ''}
          ${shareRow(url, `${a.title}:`)}
        </div>
        <aside class="span-4 start-9 more-news no-print" aria-label="More news">
          <h3>More news</h3>
          <ul class="rows">
            ${others.map((o) => `<li><span class="rows__name"><a href="${root}news/${o.slug}.html">${esc(o.title)}</a></span><p>${fmtDate(o.date)} · ${esc(o.category)}</p></li>`).join('\n            ')}
          </ul>
        </aside>
      </div>
    </div>
  </section>`;
  return {
    file: `news/${a.slug}.html`, current: 'news', article: true,
    title: `${a.title} | Derma City news`,
    description: a.summary,
    closeH2: 'Hear the news from a Derma City rep',
    jsonld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, description: a.summary, datePublished: a.date.length === 7 ? `${a.date}-01` : a.date, publisher: { '@type': 'Organization', name: 'Derma City' }, url },
    body,
  };
}

const field = (id, label, o = {}) => `<div class="field${o.full ? ' field--full' : ''}"><label for="${id}">${label}</label>
              ${o.select ? `<select id="${id}" name="${o.name || id}"${o.prefill ? ` data-prefill="${o.prefill}"` : ''}>${o.select.map((x) => `<option>${esc(x)}</option>`).join('')}</select>` : o.area ? `<textarea id="${id}" name="${o.name || id}" rows="4"${o.required ? ` required aria-describedby="${id}-err"` : ''}></textarea>` : `<input id="${id}" name="${o.name || id}" type="${o.type || 'text'}"${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.required ? ` required aria-describedby="${id}-err"` : ''}>`}
              ${o.required ? `<p class="field__error" id="${id}-err" hidden>${o.error}</p>` : ''}</div>`;

export function partners(ctx) {
  const { site, products, brands } = ctx;
  const body = (root) => `${heroStatement({
    h1: 'Partner resources for clinics',
    lead: `Product pages to send to your clients, printable product sheets, and photos, logos and extra content from the Derma City team on request. ${products.length} products are ready to share.`,
    buttons: [['Request a rep visit', `${root}index.html#request`], ['Request visuals', '#visuals']],
    facts: [['Product pages', `${products.length} to share`], ['Product sheets', 'Print from any page'], ['Visuals', 'On request'], ['Brands', String(brands.length)]],
  })}

  <section class="section" id="share" aria-labelledby="share-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5 stack-5">
          <h2 id="share-h">Product pages your clinic can share</h2>
          <p class="t-lead">Every product page carries 3 tools for your own communications with clients.</p>
          <ul class="rows">
            <li><span class="rows__name">Copy the link</span><p>Paste it into an email or a message to a client.</p></li>
            <li><span class="rows__name">Share on WhatsApp</span><p>Opens WhatsApp with the product’s name and its link.</p></li>
            <li><span class="rows__name">Print this page</span><p>Prints a clean product sheet, or saves it as a PDF.</p></li>
          </ul>
          <a class="link" href="${root}products.html#list">Open the product list</a>
        </div>
        <div class="frame frame--photo frame--shot span-6 start-7">
          ${img(root, 'shot-product.webp', 'The Kysense Precise product page on this site, with its three sharing tools', { cls: 'frame__img', sizes: '(max-width: 1023px) 100vw, 628px', subject: 'screen' })}
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="visuals" aria-labelledby="visuals-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5">
          <h2 id="visuals-h">Request visuals for your clinic</h2>
          <p class="t-lead request-lead">Tell us what you need. Our team sends product photos, logos and extra content for your own communications.</p>
          <div class="form-panel">
            <form class="form" action="mailto:${site.email}?subject=Visuals%20request" method="post" enctype="text/plain" data-endpoint="${formEndpoint(site, 'visuals')}" data-sent="Your visuals request is in. Our team replies by email." data-failed="${esc(formFailed(site))}" novalidate>
              ${field('v-clinic', 'Clinic or hospital', { name: 'clinic', auto: 'organization', required: true, error: 'Write the name of your clinic or hospital.' })}
              ${field('v-name', 'Your name', { name: 'name', auto: 'name', required: true, error: 'Write the name we should reply to.' })}
              ${field('v-email', 'Email', { name: 'email', type: 'email', auto: 'email', required: true, error: 'Write an email address with an @, like name@clinic.sa.' })}
              ${field('v-brand', 'Brand', { name: 'brand', select: ['All brands', ...brands.map((b) => b.name)] })}
              ${field('v-need', 'What you need', { name: 'need', full: true, select: ['Product photos', 'Brand logos', 'Brochures and leaflets', 'Social media visuals', 'Something else'] })}
              ${trapField('v-note2')}
              <div class="btn-row"><button class="btn btn--primary" type="submit">Request visuals</button></div>
              <p class="form__status" role="status" data-form-status></p>
            </form>
          </div>
        </div>
        ${sectionFrame(root, { image: 'innovyal-txa-range.webp', alt: 'The Innovyal T.X.A Intense Corrector serum and cream beside a woman with a dab of cream on her cheek', mode: 'cover', pos: '30% 50%' })}
      </div>
    </div>
  </section>

  <section class="section statement" id="thanks" data-moment="word-highlight" data-moment-opts='{"from": 0.9, "to": 0.62}' aria-label="Thank you to our partners">
    <div class="wrap">
      <p class="t-label">Thank you</p>
      <p class="mo-wh__text thanks-text">Thank you to the more than 400 clinics and hospitals that have been part of <strong>Derma City’s journey</strong> since ${site.founded}.</p>
      <ul class="client-names" aria-label="Some of the clinics and hospitals we supply">${site.clients.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <dl class="points">
        <div><dt>Your feedback</dt><dd>It decides what we add to this site next. <a class="link" href="${root}feedback.html">Share your feedback</a></dd></div>
        <div><dt>Your rep</dt><dd>The first person to ask for anything on this page.</dd></div>
        <div><dt>Your clients</dt><dd>Every product page is written so you can send it on.</dd></div>
      </dl>
    </div>
  </section>`;
  return {
    file: 'partners.html', current: 'partners',
    title: 'Derma City partners: resources for clinics to share with clients',
    description: 'Resources for Derma City partner clinics: product pages to share with clients, printable product sheets, and visuals and extra content on request.',
    moments: ['word-highlight'],
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

export function feedback(ctx) {
  const { site } = ctx;
  const body = (root) => `${heroStatement({
    h1: 'Feedback on Derma City, our site and our products',
    lead: 'Explore the site and tell us what works and what is missing. Every note goes to the Derma City team, and a name is optional. The form has 5 fields.',
    buttons: [['Write your feedback', '#form']],
    facts: [['Read by', 'The Derma City team'], ['Your name', 'Optional'], ['Topics', 'Site, products, service'], ['Fields', '5']],
  })}

  <section class="section" id="form" aria-labelledby="form-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5">
          <h2 id="form-h">Share your feedback</h2>
          <div class="form-panel form-panel--top">
            <form class="form" action="mailto:${site.email}?subject=Website%20feedback" method="post" enctype="text/plain" data-endpoint="${formEndpoint(site, 'feedback')}" data-sent="Your feedback is in. Thank you for being part of Derma City’s journey." data-failed="${esc(formFailed(site))}" novalidate>
              ${field('fb-role', 'You are', { name: 'role', select: ['A clinic or hospital', 'A partner or distributor', 'A visitor'] })}
              ${field('fb-topic', 'About', { name: 'topic', select: ['The website', 'A product', 'Our reps and service', 'Something else'] })}
              ${field('fb-message', 'Your feedback', { name: 'message', area: true, full: true, required: true, error: 'Write a line or two of feedback.' })}
              ${field('fb-name', 'Your name (optional)', { name: 'name', auto: 'name' })}
              ${field('fb-email', 'Email (optional)', { name: 'email', type: 'email', auto: 'email' })}
              ${trapField('fb-note2')}
              <div class="btn-row"><button class="btn btn--primary" type="submit">Send feedback</button></div>
              <p class="form__status" role="status" data-form-status></p>
            </form>
          </div>
        </div>
        ${sectionFrame(root, { image: 'innovyal-portrait-duo.webp', alt: 'Two women with clear, even skin, from the Innovyal campaign', mode: 'cover', pos: '40% 30%' })}
      </div>
    </div>
  </section>`;
  return {
    file: 'feedback.html', current: 'partners',
    title: 'Derma City feedback: tell us about the site, products and service',
    description: 'Share your feedback on the Derma City website, products and service. Every note goes to the team.',
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

export function privacy(ctx) {
  const { site } = ctx;
  const body = () => `  <section class="section section--flow section--legal" aria-labelledby="hero-h">
    <div class="wrap">
      <div class="prose">
        <h1 id="hero-h">Privacy</h1>
        <p>This page says what the Derma City website collects and what happens to it.</p>
        <h2>What the forms collect</h2>
        <p>The site has 3 forms. A rep visit request asks for your clinic, your name, a phone number, an email address and the brand you want to see. A visuals request asks for your clinic, your name, an email address and what you need. Feedback asks for your message, and a name and email only if you choose to give them.</p>
        <h2>How we use it</h2>
        <p>${formEndpoint(site, 'visit') ? `What you send through a form is saved in ${esc(site.name)}’s own database and read by our team. With your message we save the time and the page you sent it from, and nothing else.` : `Each form is sent to ${esc(site.name)} by email.`} We use what you send to answer that request, and for nothing else. We do not sell it or pass it to other companies.</p>${formEndpoint(site, 'visit') ? `
        <h2>Where it is kept</h2>
        <p>The website runs on Render and the database on Turso. Both are cloud services that ${esc(site.name)} pays for and controls, and their servers can be outside Saudi Arabia.</p>` : ''}
        <h2>Cookies and tracking</h2>
        <p>The site sets no cookies and runs no analytics or advertising trackers. Its fonts load from Google Fonts, so your browser contacts Google’s servers to fetch them.</p>
        <h2>Your data</h2>
        <p>To see, correct or delete what you have sent us, write to <a class="link" href="mailto:${site.email}">${site.email}</a>.</p>
      </div>
    </div>
  </section>`;
  return {
    file: 'privacy.html', current: '',
    title: 'Privacy | Derma City',
    description: 'What the Derma City website collects through its forms and how it is used.',
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

/** Shown by the server for an address that is not a page (server/app.mjs). Its links start at "/", so it works at any address. */
export function notFound() {
  const body = (root) => heroStatement({
    h1: 'This page is not here',
    lead: 'The address may be old or mistyped. Every product, the news and the rep visit form are one step away.',
    buttons: [['See all products', `${root}products.html`], ['Go to the home page', `${root}index.html`]],
  });
  return {
    file: '404.html', root: '/', current: '',
    title: 'Page not found | Derma City',
    description: 'This address is not a page of the Derma City website.',
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}
