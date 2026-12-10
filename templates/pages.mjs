// The one-off pages: science, training, news (index and articles), partners, feedback, privacy.
// (About: about.mjs; brands: brands.mjs; contact: contact.mjs.)
import { esc, img, arrow, heroSplit, heroStatement, sectionFrame, stepsDiagram, shareRow, fmtDate, formEndpoint, formFailed, trapField, holdButton, bellToggle, formField as field } from './lib.mjs';
import { standardsSection } from './about.mjs';
import { FORMS } from '../server/forms.mjs';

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

/* ------------------------------------------------------------------ science.html
   The one home of the evidence: how each technology works, the makers' clinical figures, and the makers' standards
   (the seals, content/site.json "standards"). The scenes to try by hand stand on the field pages; the menu in the
   bar links to them from here (templates/lib.mjs). */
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
  const body = (root) => `${heroStatement({ ground: 'lines',
    h1: 'The science behind PRP, fillers and dermboosters',
    lead: 'Each technology Derma City supplies comes with a published mechanism and figures from its maker. This page sums up how they work, with the numbers.',
    buttons: [['Request a rep visit', `${root}contact.html#visit`], ['See the clinical figures', '#figures']],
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
  </section>

${standardsSection(root, ctx.site, ctx.brands)}`;
  return {
    file: 'science.html', current: 'science', next: ['training', 'products', 'news'],
    sections: [['Overview', '', 'PRP, fillers and dermboosters'], ['How they work', '#how'], ['Clinical figures', '#figures'], ['Standards', '#standards']],
    title: 'Derma City science: clinical background of PRP, fillers and dermboosters',
    description: 'How RegenLab PRP, Kysense HA fillers, Innovyal dermboosters and JBP placenta extract work, with the makers’ published clinical figures and the standards behind each product.',
    moments: ['pinned-chapters'],
    closeH2: 'Ask a rep for the studies behind each product',
    body,
  };
}

/* ------------------------------------------------------------------ training.html
   The one home of training (it used to be told in four places: about, both fields and the products index):
     the opening   the founder's line, "Education, education, education."
     #how          what comes with every product, as a drawn row of steps and three points
     #dates        how training is kept current: at the clinic, at congresses, and the coming events (news.html#events) */
export function training(ctx) {
  const { site, brands, news } = ctx;
  const withPage = brands.filter((b) => b.page);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = news.filter((a) => a.eventDate && a.eventDate >= today);
  const body = (root) => `  <section class="section edu edu--open" id="education" aria-labelledby="hero-h" data-moment="letters-assemble" data-moment-opts='{"spread": 1}'>
    <div class="wrap">
      <p class="t-label who__label">Training</p>
      <h1 class="mo-la__type" id="hero-h">Education, education, education.</h1>
      <p class="mo-la__sub t-lead measure">Our founder, ${esc(site.founder)}, built Derma City on product training. It is how our reps work with your doctors.</p>
      <div class="btn-row"><a class="btn btn--primary" href="${root}contact.html#visit">Request a rep visit${arrow}</a><a class="btn btn--secondary" href="#how">See how it works</a></div>
    </div>
  </section>

  <section class="section ground-inverse band" id="how" aria-labelledby="how-h" data-moment="line-carries-colour" data-moment-opts='{"from": "base"}'>
    <div class="wrap">
      <div class="section-head">
        <h2 id="how-h">Every product comes with training. <span class="muted">A rep who knows the brand visits your clinic.</span></h2>
        <p>Our reps have academic medical backgrounds and learn each brand in depth before they present it.</p>
      </div>
      <div class="frame frame--steps" data-visual>
        ${stepsDiagram('What comes with every product: a rep trained on the brand, product training at your clinic, and support beside your doctors during procedures.', [['A trained rep', 'Medical background', 'ui:graduation-cap'], ['At your clinic', 'Product training', 'ui:map-pin'], ['During procedures', 'Beside your doctors', 'ui:stethoscope']])}
      </div>
      <dl class="points points--band">
        <div><dt>In the clinic</dt><dd>Our consultants work beside your dermatologists during procedures.</dd></div>
        <div><dt>Medical backgrounds</dt><dd>Sales reps come from academic medical training and learn every brand in depth.</dd></div>
        <div><dt>Brand by brand</dt><dd>${withPage.map((b) => esc(b.name)).join(', ')} each have reps trained on them.</dd></div>
      </dl>
    </div>
  </section>

  <section class="section edu-dates" id="dates" aria-labelledby="dates-h" style="--h: .56; --hm: 1">
    <div class="wrap">
      <div class="section-head">
        <h2 id="dates-h">Kept current. <span class="muted">Courses, symposia and international congresses run through the year.</span></h2>
      </div>
      <dl class="points points--top">
        <div><dt>Trainings at your clinic</dt><dd>Our reps run product training on site. Ask for a visit to set a date. <a class="link" href="${root}contact.html#visit">Request a rep visit</a></dd></div>
        <div><dt>Congresses</dt><dd>The team attends international congresses through the year.</dd></div>
        <div><dt>Upcoming events</dt><dd>${upcoming.length ? `The next ${upcoming.length === 1 ? 'event is' : `${upcoming.length} events are`} listed here.` : 'No upcoming events are listed right now. New dates appear here first.'} <a class="link" href="${root}news.html#events">See the events</a></dd></div>
      </dl>
    </div>
  </section>`;
  return {
    file: 'training.html', current: 'training', diagram: true, next: ['events', 'products', 'visit'],
    sections: [['Overview', '', 'Education, education, education.'], ['How training works', '#how'], ['Courses and events', '#dates']],
    title: `${site.name} training: every product comes with training at your clinic`,
    description: `How ${site.name} trains clinic teams in Saudi Arabia: a rep trained on the brand visits your clinic, trains your team on every product and supports your doctors during procedures.`,
    moments: ['letters-assemble', 'line-carries-colour'],
    closeH2: 'Book product training at your clinic',
    body,
  };
}

/* ------------------------------------------------------------------ news.html
   A grid of articles with a filter by category (layout after shadcnblocks.com, Blog 1), the coming events, and the
   sign-up for product news beside a look at the latest article (Newsletter 8). The sign-up is the "newsletter" form
   of the server: it only puts the address in the inbox, nothing is sent by this site. */
export function postCard(root, a) {
  const cut = a.imageMode === 'cut';
  return `<article class="post" data-cat="${esc(a.category)}">
          <a class="post__pic${cut ? ' is-cut' : ''}" href="${root}news/${a.slug}.html" tabindex="-1" aria-hidden="true">${img(root, a.image, '', { sizes: cut ? '200px' : '(max-width: 639px) 90vw, (max-width: 1023px) 46vw, 370px', style: a.imagePos ? `object-position: ${a.imagePos}` : '', subject: 'news' })}</a>
          <h3><a href="${root}news/${a.slug}.html">${esc(a.title)}</a></h3>
          <p>${esc(a.summary)}</p>
          <p class="post__meta"><span class="post__cat">${esc(a.category)}</span><time datetime="${a.date.length === 7 ? `${a.date}-01` : a.date}">${fmtDate(a.date)}</time></p>
        </article>`;
}

export function newsIndex(ctx) {
  const { news, site } = ctx;
  const cats = [...new Set(news.map((a) => a.category))].sort();
  const count = (c) => news.filter((a) => a.category === c).length;
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = news.filter((a) => a.eventDate && a.eventDate >= today).sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const latest = news[0];
  // the opening paragraphs of the latest article, as plain text
  const opening = latest.body.trim().split(/\n\s*\n/).filter((b) => !/^(## |- )/.test(b)).slice(0, 3).map((b) => b.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/\n/g, ' '));
  const body = (root) => `  <section class="section section--flow blog" id="latest" aria-labelledby="hero-h">
    <div class="wrap">
      <div class="blog__head">
        <div>
          <h1 id="hero-h">News from ${esc(site.name)}</h1>
          <p class="t-lead">Company highlights, new products in the range and the events around our brands. ${news.length} articles so far, the latest from ${fmtDate(latest.date)}.</p>
        </div>
        <div class="blog__filter">
          <label for="blog-cat">Categories</label>
          <select id="blog-cat" data-blog-filter>
            <option value="">All categories (${news.length})</option>
            ${cats.map((c) => `<option value="${esc(c)}">${esc(c)} (${count(c)})</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="blog__grid" data-blog>
        ${news.map((a) => postCard(root, a)).join('\n        ')}
      </div>
      <p class="blog__none" data-blog-none hidden>No articles in this category yet.</p>
    </div>
  </section>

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
            <div><dt>Trainings at your clinic</dt><dd>Our reps run product training on site. <a class="link" href="${root}training.html">Read about training</a></dd></div>
            <div><dt>Follow the news</dt><dd>New dates are also posted on <a class="link" href="${site.social.instagram}">Instagram</a>.</dd></div>
          </dl>
        </div>
        ${sectionFrame(root, { image: 'innovyal-portrait.webp', alt: 'A woman with clear, even skin touching her face, from the Innovyal campaign', mode: 'cover', pos: '50% 25%' })}
      </div>
    </div>
  </section>

  <section class="section nl" id="subscribe" aria-labelledby="subscribe-h">
    <div class="wrap">
      <div class="grid nl__grid">
        <div class="span-5 nl__copy">
          <h2 id="subscribe-h">Product news by email</h2>
          <p class="t-lead">New products in the range and the events around our brands, from the ${esc(site.name)} team.</p>
          <form class="form nl__form" action="mailto:${site.email}?subject=Product%20news%20by%20email" method="post" enctype="text/plain" data-endpoint="${formEndpoint(site, 'newsletter')}" data-sent="You are on the list. Thank you." data-failed="${esc(formFailed(site))}" novalidate>
            <div class="field nl__row">
              <label class="sr-only" for="nl-email">Email</label>
              <input id="nl-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="name@clinic.sa" required aria-describedby="nl-email-err">
              <button class="btn btn--primary" type="submit">Subscribe</button>
              <p class="field__error" id="nl-email-err" hidden>Write an email address with an @, like name@clinic.sa.</p>
            </div>
            <input type="hidden" name="updates" value="Yes">
            ${trapField('nl-note2')}
            <p class="form__status" role="status" data-form-status></p>
          </form>
          <p class="nl__note">Only about products and events. Tell us to stop at any time. <a class="link" href="${root}privacy.html">How we use your address</a></p>
        </div>
        <article class="span-6 start-7 nl__issue" aria-label="The latest article">
          <p class="nl__mast"><b>${esc(site.name)} news</b><span>${esc(latest.category)}</span></p>
          <time datetime="${latest.date.length === 7 ? `${latest.date}-01` : latest.date}">${fmtDate(latest.date)}</time>
          <h3><a href="${root}news/${latest.slug}.html">${esc(latest.title)}</a></h3>
          <span class="nl__pic${latest.imageMode === 'cut' ? ' is-cut' : ''}">${img(root, latest.image, latest.imageAlt, { sizes: '(max-width: 1023px) 90vw, 520px', style: latest.imagePos ? `object-position: ${latest.imagePos}` : '', subject: 'news' })}</span>
          <div class="nl__text">${opening.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
        </article>
      </div>
    </div>
  </section>`;
  return {
    file: 'news.html', current: 'news', next: ['training', 'products', 'about'],
    sections: [['Latest news', '', `${news.length} articles`], ['Upcoming events', '#events'], ['Product news by email', '#subscribe']],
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
    file: `news/${a.slug}.html`, current: 'news', article: true, next: ['news', 'products', 'training'],
    title: `${a.title} | Derma City news`,
    description: a.summary,
    closeH2: 'Hear the news from a Derma City rep',
    jsonld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, description: a.summary, datePublished: a.date.length === 7 ? `${a.date}-01` : a.date, publisher: { '@type': 'Organization', name: 'Derma City' }, url },
    body,
  };
}

export function partners(ctx) {
  const { site, products, brands } = ctx;
  const body = (root) => `${heroStatement({ ground: 'pixels',
    h1: 'Partner resources for clinics',
    lead: `Product pages to send to your clients, printable product sheets, and photos, logos and extra content from the Derma City team on request. ${products.length} products are ready to share.`,
    buttons: [['Request a rep visit', `${root}contact.html#visit`], ['Request visuals', '#visuals']],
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
              ${bellToggle('v-updates')}
              ${trapField('v-note2')}
              <div class="btn-row">${holdButton('Request visuals', 'Hold to request visuals')}</div>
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
      <dl class="points">
        <div><dt>Your feedback</dt><dd>It decides what we add to this site next. <a class="link" href="${root}feedback.html">Share your feedback</a></dd></div>
        <div><dt>Your rep</dt><dd>The first person to ask for anything on this page.</dd></div>
        <div><dt>Your clients</dt><dd>Every product page is written so you can send it on.</dd></div>
      </dl>
    </div>
  </section>`;
  return {
    file: 'partners.html', current: 'partners', next: ['feedback', 'training', 'news'],
    sections: [['Overview', '', 'Resources for clinics'], ['Product pages to share', '#share'], ['Request visuals', '#visuals'], ['Thank you', '#thanks']],
    title: 'Derma City partners: resources for clinics to share with clients',
    description: 'Resources for Derma City partner clinics: product pages to share with clients, printable product sheets, and visuals and extra content on request.',
    moments: ['word-highlight'],
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

export function feedback(ctx) {
  const { site } = ctx;
  const body = (root) => `${heroStatement({ ground: 'dots',
    h1: 'Feedback on Derma City, our site and our products',
    lead: 'Explore the site and tell us what works and what is missing. Every note goes to the Derma City team, and a name is optional. The form has 6 fields.',
    buttons: [['Write your feedback', '#form'], ['Rate the site in one tap', '#form', 'rate']],
    facts: [['Read by', 'The Derma City team'], ['Your name', 'Optional'], ['Topics', 'Site, products, service'], ['Fields', '6']],
  })}

  <section class="section" id="form" aria-labelledby="form-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5">
          <h2 id="form-h">Share your feedback</h2>
          <div class="form-panel form-panel--top">
            <form class="form" action="mailto:${site.email}?subject=Website%20feedback" method="post" enctype="text/plain" data-endpoint="${formEndpoint(site, 'feedback')}" data-sent="Your feedback is in. Thank you for being part of Derma City’s journey." data-failed="${esc(formFailed(site))}" novalidate>
              <fieldset class="rating" data-rating>
                <legend>How do you rate working with Derma City? (optional)</legend>
                <div class="rating__row">
                  ${['Poor', 'Fair', 'Good', 'Great', 'Superb'].map((tip, i) => `<label class="rating__star"><input type="radio" name="rating" value="${i + 1}" aria-label="${i + 1} of 5: ${tip}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c.6 0 1.1.3 1.4.9l2.1 4.3 4.7.7c1.3.2 1.8 1.7.9 2.6l-3.4 3.3.8 4.7c.2 1.3-1.1 2.2-2.2 1.6L12 18.5l-4.3 2.2c-1.1.6-2.4-.3-2.2-1.6l.8-4.7-3.4-3.3c-.9-.9-.4-2.4.9-2.6l4.7-.7 2.1-4.3c.3-.6.8-.9 1.4-.9z"/></svg><span class="rating__tip" aria-hidden="true">${tip}</span></label>`).join('')}
                </div>
              </fieldset>
              ${field('fb-role', 'You are', { name: 'role', select: ['A clinic or hospital', 'A partner or distributor', 'A visitor'] })}
              ${field('fb-topic', 'About', { name: 'topic', select: ['The website', 'A product', 'Our reps and service', 'Something else'] })}
              ${field('fb-message', 'Your feedback', { name: 'message', area: true, full: true, required: true, error: 'Write a line or two of feedback.' })}
              ${field('fb-name', 'Your name (optional)', { name: 'name', auto: 'name' })}
              ${field('fb-email', 'Email (optional)', { name: 'email', type: 'email', auto: 'email' })}
              ${trapField('fb-note2')}
              <div class="btn-row">${holdButton('Send feedback', 'Hold to send feedback')}</div>
              <p class="form__status" role="status" data-form-status></p>
            </form>
          </div>
        </div>
        ${sectionFrame(root, { image: 'innovyal-portrait-duo.webp', alt: 'Two women with clear, even skin, from the Innovyal campaign', mode: 'cover', pos: '40% 30%' })}
      </div>
    </div>
  </section>`;
  return {
    file: 'feedback.html', current: 'partners', next: ['partners', 'news', 'about'],
    title: 'Derma City feedback: tell us about the site, products and service',
    description: 'Share your feedback on the Derma City website, products and service. Every note goes to the team.',
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

/* ------------------------------------------------------------------ privacy.html
   Two documents behind two tabs, Privacy and Cookies; each has a title, the date it was last changed, three short
   columns and a table (layout after shadcnblocks.com, Legal 3). The table of forms is read from server/forms.mjs,
   so a form or a field added there shows here. Without the script both documents are simply one under the other.
   Change LEGAL_UPDATED whenever the wording of this page changes. */
const LEGAL_UPDATED = '2026-12-08';
const FORM_WHY = {
  visit: 'To call you back and book the visit.',
  visuals: 'To send you what you asked for.',
  feedback: 'To improve the site, the products we carry and our service.',
  message: 'To answer you by email.',
  newsletter: 'To email you about new products and events, until you tell us to stop.',
  quick: 'To see how the site is doing. No name or address is asked.',
};
export function privacy(ctx) {
  const { site } = ctx;
  const saved = Boolean(formEndpoint(site, 'visit'));
  const forms = Object.entries(FORMS);
  const table = (caption, head, rows) => `<div class="legal__table" tabindex="0" role="region" aria-label="${esc(caption)}"><table>
            <caption>${esc(caption)}</caption>
            <thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>
              ${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('\n              ')}
            </tbody>
          </table></div>`;
  const body = (root) => `  <section class="section section--flow legal" aria-labelledby="hero-h" data-legal>
    <div class="wrap">
      <p class="legal__tabs"><a href="#privacy" data-legal-tab>Privacy</a><a href="#cookies" data-legal-tab>Cookies</a></p>

      <article class="legal__doc" id="privacy">
        <h1 id="hero-h">Privacy</h1>
        <p class="legal__date">Last updated <time datetime="${LEGAL_UPDATED}">${fmtDate(LEGAL_UPDATED)}</time></p>
        <p class="legal__lead">This page says what the ${esc(site.name)} website collects and what happens to it. The site has ${forms.length} forms, and it only knows what you write in them.</p>
        <div class="legal__cols">
          <div><h2>How we use it</h2><p>${saved ? `What you send through a form is saved in ${esc(site.name)}’s own database and read by our team. With it we save the time and the page you sent it from, and nothing else.` : `Each form is sent to ${esc(site.name)} by email.`} We use it to answer that request, and for nothing else. We do not sell it or pass it to other companies.</p></div>
          <div><h2>Product news</h2><p>The rep visit and visuals forms have a switch, “Email me product news”, which is off unless you turn it on, and the news page has a sign-up. If you choose either, we may email you about new products and events. Tell us to stop at any time.</p></div>
          <div><h2>${saved ? 'Where it is kept' : 'Your data'}</h2><p>${saved ? `The website runs on Render and the database on Turso. Both are cloud services that ${esc(site.name)} pays for and controls, and their servers can be outside Saudi Arabia. ` : ''}To see, correct or delete what you have sent us, write to <a class="link" href="mailto:${site.email}">${site.email}</a>.</p></div>
        </div>
        <h2 class="legal__th">What each form asks for</h2>
        ${table('What each form on this site asks for, and why', ['Form', 'What it asks for', 'Why'], forms.map(([key, f]) => [f.label, Object.values(f.fields).map((x) => x.label + (x.required ? '' : ' (optional)')).join(', '), FORM_WHY[key] || 'To answer your request.']))}
      </article>

      <article class="legal__doc" id="cookies">
        <h2 class="legal__h">Cookies</h2>
        <p class="legal__date">Last updated <time datetime="${LEGAL_UPDATED}">${fmtDate(LEGAL_UPDATED)}</time></p>
        <p class="legal__lead">The short version: this site sets no cookies and follows nobody around.</p>
        <div class="legal__cols">
          <div><h2>Cookies</h2><p>The site sets no cookies and keeps nothing in your browser’s storage.</p></div>
          <div><h2>Analytics and advertising</h2><p>The site runs no analytics and no advertising trackers.</p></div>
          <div><h2>Fonts</h2><p>The typefaces load from Google Fonts, so your browser contacts Google’s servers to fetch them.</p></div>
        </div>
        <h2 class="legal__th">What your browser contacts</h2>
        ${table('What your browser contacts when you use this site', ['Service', 'When', 'Why'], [
          [new URL(site.url).hostname, 'On every page', 'To load the page itself, its pictures and its street map.'],
          ['Google Fonts (fonts.googleapis.com, fonts.gstatic.com)', 'On every page', 'To load the typefaces.'],
          ['OpenStreetMap', 'Only if you press “Get directions”', 'To show the way to the office, on its own site.'],
          ['WhatsApp, Instagram, X', 'Only if you follow one of those links', 'To share a page or open our account, on their own sites.'],
        ])}
      </article>
    </div>
  </section>`;
  return {
    file: 'privacy.html', current: '',
    title: 'Privacy and cookies | Derma City',
    description: 'What the Derma City website collects through its forms, how it is used, and what your browser contacts.',
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}

/** Shown by the server for an address that is not a page (server/app.mjs). Its links start at "/", so it works at any address. */
export function notFound() {
  const body = (root) => heroStatement({ ground: 'pixels',
    h1: 'This page is not here',
    lead: 'The address may be old or mistyped. Every product, the news and the rep visit form are one step away.',
    buttons: [['See all products', `${root}products.html`], ['Go to the main page', `${root}about.html`]],
  });
  return {
    file: '404.html', root: '/', current: '',
    title: 'Page not found | Derma City',
    description: 'This address is not a page of the Derma City website.',
    closeH2: 'Meet a Derma City rep at your clinic',
    body,
  };
}
