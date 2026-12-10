// contact.html: every way to reach Derma City, on one page (layouts after blocks from shadcnblocks.com, written here
// from scratch):
//
//   #visit     the rep visit request, in four steps with a summary beside it      (Book a call 11)
//   #office    the Riyadh office: the ways to reach us, the street map, the hours (Contact 22)
//   #message   a message about anything else                                      (Contact 31)
//   #faq       questions clinics ask, each with a short answer and a full one     (FAQ 38)
//
// The visit form is the "visit" form of the server and the message the "message" form (server/forms.mjs).
// Without its script the visit form is one plain form with every step open.
import { esc, img, arrow, formEndpoint, formFailed, trapField, holdButton, bellToggle, formField, business } from './lib.mjs';
import { fieldOf, count, list, plural } from './home.mjs';

const NL = String.fromCharCode(10);
const lowerFirst = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/* ------------------------------------------------------------------ the rep visit, in steps */
function visitSection(ctx, root) {
  const { site, brands, products } = ctx;
  const fields = site.divisions || [];
  const opts = [
    ...fields.map((d) => { const f = fieldOf(ctx, d); return { value: d.name, slug: d.slug, meta: `${plural(f.mine.length, 'brand')} · ${plural(f.items.length, 'product')}`, text: d.sub, fig: f.items.length, hero: d.hero, tint: d.tint }; }),
    { value: fields.length === 2 ? 'Both fields' : 'Every field', slug: 'all', meta: `${plural(brands.length, 'brand')} · ${plural(products.length, 'product')}`, text: 'The whole range in one visit', fig: products.length, hero: { image: 'innovyal-models-four.webp', alt: 'Four women with clear, glowing skin, smiling, from the Innovyal campaign', mode: 'photo', pos: '50% 30%' } },
  ];
  const steps = [['Field', 'Choose the field your clinic works in.'], ['Brand', 'Choose a brand to see, or ask for all of them.'], ['Clinic', 'Tell us where to come and who to ask for.'], ['Review', 'Check the details, then send your request.']];
  const sum = (label, key, empty = 'Not chosen', yes = '') => `<div><dt>${label}</dt><dd data-sum="${key}" data-empty="${empty}"${yes ? ` data-yes="${yes}"` : ''}>${empty}</dd></div>`;
  return `  <section class="section visit" id="visit" aria-labelledby="hero-h">
    <span class="aura aura--side" aria-hidden="true"><i></i></span>
    <div class="wrap">
      <div class="grid visit__grid">
        <div class="span-7 visit__card">
          <form class="form visit__form" action="mailto:${site.email}" method="post" enctype="text/plain" data-steps data-endpoint="${formEndpoint(site, 'visit')}" data-sent="Your rep visit request is in. We call back ${esc(site.hours)}." data-failed="${esc(formFailed(site))}" novalidate>
            <ol class="visit__tabs" aria-label="The steps of the request">
              ${steps.map(([name], i) => `<li><button type="button" data-go="${i}"${i ? '' : ' aria-current="step"'}><span>${String(i + 1).padStart(2, '0')}</span>${name}</button></li>`).join('')}
            </ol>
            <h1 id="hero-h">Request a rep visit</h1>
            <p class="visit__lead" data-step-lead>Four short steps. A ${esc(site.name)} rep then calls you to book the visit.</p>

            <fieldset class="visit__step" data-step data-lead="${steps[0][1]}">
              <legend>Your field</legend>
              ${opts.map((o, i) => `<label class="opt"><input type="radio" name="field" value="${esc(o.value)}" data-slug="${o.slug}"${i === opts.length - 1 ? ' checked' : ''}><span class="opt__dot" aria-hidden="true"></span><span class="opt__body"><b>${esc(o.value)}</b><span class="opt__meta">${esc(o.meta)}</span><span class="opt__text">${esc(o.text)}</span></span><span class="opt__fig" aria-hidden="true">${o.fig}<small>product${o.fig === 1 ? '' : 's'}</small></span></label>`).join(NL + '              ')}
            </fieldset>

            <fieldset class="visit__step" data-step data-lead="${steps[1][1]}">
              <legend>The brand you want to see</legend>
              <div class="chips">
                <label class="chip"><input type="radio" name="brand" value="All brands" checked><span>All brands</span></label>
                ${brands.map((b) => `<label class="chip" data-fields="${(b.division || []).join(' ')}"><input type="radio" name="brand" value="${esc(b.name)}"><span>${esc(b.name)}<small>${esc(b.category)}</small></span></label>`).join(NL + '                ')}
              </div>
            </fieldset>

            <fieldset class="visit__step" data-step data-lead="${steps[2][1]}">
              <legend>Your clinic</legend>
              <div class="visit__fields">
                ${formField('f-clinic', 'Clinic or hospital', { name: 'clinic', auto: 'organization', required: true, error: 'Write the name of your clinic or hospital.' })}
                ${formField('f-name', 'Your name', { name: 'name', auto: 'name', required: true, error: 'Write the name we should ask for.' })}
                ${formField('f-phone', 'Phone', { name: 'phone', type: 'tel', auto: 'tel', required: true, error: 'Write a phone number the rep can call.' })}
                ${formField('f-email', 'Email', { name: 'email', type: 'email', auto: 'email', required: true, error: 'Write an email address with an @, like name@clinic.sa.' })}
                ${bellToggle('f-updates')}
              </div>
            </fieldset>

            <fieldset class="visit__step" data-step data-lead="${steps[3][1]}">
              <legend>Your request</legend>
              <dl class="visit__review">
                ${sum('Field', 'field')}${sum('Brand', 'brand')}${sum('Clinic or hospital', 'clinic', 'Not written yet')}${sum('Name', 'name', 'Not written yet')}${sum('Phone', 'phone', 'Not written yet')}${sum('Email', 'email', 'Not written yet')}${sum('Product news by email', 'updates', 'No', 'Yes')}
              </dl>
            </fieldset>
            ${trapField('f-note2')}
            <div class="visit__nav">
              <button class="visit__back" type="button" data-back><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M11 6H3M6.5 2.5 3 6l3.5 3.5"/></svg>Back</button>
              <button class="btn btn--primary" type="button" data-next>Continue${arrow}</button>
              ${holdButton('Request a rep visit', 'Hold to request a visit')}
            </div>
            <p class="form__status" role="status" data-form-status></p>
          </form>
        </div>
        <aside class="span-4 start-9 visit__side" aria-label="Your request so far">
          <div class="visit__pic">
            ${opts.map((o, i) => `<span class="visit__shot${o.hero.mode === 'cut' ? ' is-cut' : ''}${i === opts.length - 1 ? ' is-on' : ''}" data-for="${o.slug}"${o.tint ? ` style="--tint: ${o.tint}"` : ''}>${img(root, o.hero.image, i === opts.length - 1 ? o.hero.alt : '', { eager: i === opts.length - 1, sizes: o.hero.mode === 'cut' ? '180px' : '(max-width: 1023px) 90vw, 380px', style: o.hero.pos ? `object-position: ${o.hero.pos}` : '', subject: o.hero.mode === 'cut' ? 'product' : 'brand' })}</span>`).join(NL + '            ')}
          </div>
          <p class="visit__who">A ${esc(site.name)} rep, at your clinic</p>
          <p class="visit__role">We call back ${esc(site.hours)}</p>
          <dl class="visit__sum">
            ${sum('Field', 'field')}${sum('Brand', 'brand')}${sum('Clinic', 'clinic', 'Not written yet')}${sum('Ask for', 'name', 'Not written yet')}${sum('Phone', 'phone', 'Not written yet')}
          </dl>
        </aside>
      </div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ the office */
const ICON = {
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 6 8-6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
};
function officeSection(ctx, root) {
  const { site } = ctx;
  const handle = (url) => '@' + new URL(url).pathname.split('/').filter(Boolean).pop();
  const ways = [
    ['Phone', site.phone, `tel:${site.phoneHref}`],
    ['Email', site.email, `mailto:${site.email}`],
    ...Object.entries(site.social || {}).filter(([, url]) => url).map(([k, url]) => [k === 'x' ? 'X' : k[0].toUpperCase() + k.slice(1), handle(url), url]),
  ];
  const directions = `https://www.openstreetmap.org/search?query=${encodeURIComponent(site.mapQuery)}`;
  return `  <section class="section office" id="office" aria-labelledby="office-h">
    <div class="wrap">
      <div class="office__head">
        <h2 id="office-h">Find us in Riyadh</h2>
        <p>Visit the office, call or write. We are open ${esc(site.hours)}.</p>
      </div>
      <div class="grid office__grid">
        <ul class="span-4 office__list">
          <li class="is-on"><b>Riyadh office</b><span>${esc(site.address)}</span></li>
          ${ways.map(([name, value, href]) => `<li><a href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><b>${esc(name)}</b><span>${esc(value)}</span></a></li>`).join(NL + '          ')}
        </ul>
        <div class="span-8 office__right">
          <div class="cx cx-map" aria-label="Where to find ${esc(site.name)}" data-cx-map="${root}assets/client/map-al-rabie.json">
            <div class="cx-map__ground">
              <svg class="cx-map__svg" role="img" aria-label="Street map of Al Rabie, Riyadh, with ${esc(site.name)} on King Abdulaziz Road"></svg>
              <div class="cx-map__pin" aria-hidden="true">
                <span class="cx-map__halo"></span>
                <span class="cx-map__dot"></span>
                <span class="cx-map__tag">${esc(site.name)}</span>
              </div>
              <div class="cx-map__scale" aria-hidden="true"><span></span>200 m</div>
            </div>
          </div>
          <div class="office__card">
            <div>
              <h3>${esc(site.name)}</h3>
              <p>${esc(site.address)}<br>Saudi Arabia</p>
            </div>
            <ul class="office__facts">
              <li>${ICON.clock}${esc(site.hours)}</li>
              <li>${ICON.phone}<a href="tel:${site.phoneHref}">${site.phone}</a></li>
              <li>${ICON.mail}<a href="mailto:${site.email}">${site.email}</a></li>
              <li>${ICON.pin}<a href="${directions}" target="_blank" rel="noopener">Get directions</a></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ a message */
function messageSection(ctx, root) {
  const { site } = ctx;
  return `  <section class="section msg" id="message" aria-labelledby="message-h">
    <div class="wrap">
      <div class="msg__card">
        <figure class="msg__pic">${img(root, 'innovyal-portrait-duo.webp', 'Two women with clear, even skin, from the Innovyal campaign', { sizes: '(max-width: 1023px) 100vw, 600px', style: 'object-position: 40% 30%', subject: 'brand' })}</figure>
        <div class="msg__body">
          <h2 id="message-h">Send us a message</h2>
          <p>For anything that is not a rep visit. The ${esc(site.name)} team answers by email.</p>
          <form class="form msg__form" action="mailto:${site.email}?subject=Message%20from%20the%20website" method="post" enctype="text/plain" data-endpoint="${formEndpoint(site, 'message')}" data-sent="Your message is in. We answer by email." data-failed="${esc(formFailed(site))}" novalidate>
            ${formField('m-name', 'Your name', { name: 'name', auto: 'name', required: true, error: 'Write the name we should reply to.' })}
            ${formField('m-email', 'Email', { name: 'email', type: 'email', auto: 'email', required: true, error: 'Write an email address with an @, like name@clinic.sa.' })}
            ${formField('m-clinic', 'Clinic or company (optional)', { name: 'clinic', auto: 'organization', full: true })}
            ${formField('m-message', 'Your message', { name: 'message', area: true, full: true, required: true, error: 'Write a line or two.' })}
            ${trapField('m-note2')}
            <div class="btn-row">${holdButton('Send the message', 'Hold to send the message')}</div>
            <p class="form__status" role="status" data-form-status></p>
          </form>
        </div>
      </div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ questions and answers
   Every answer is put together from what the site already says (brands.json, site.json, the product pages), so it
   changes when they do. [question, the short answer, the full answer as HTML, the full answer as plain text]. */
function faqItems(ctx, root) {
  const { site, brands } = ctx;
  const kinds = [...new Set(brands.map((b) => b.category))];
  const byOrigin = {};
  for (const b of brands) if (b.origin) (byOrigin[b.origin] ||= []).push(b.name);
  const countries = Object.keys(byOrigin).map((c) => (c === 'United Kingdom' ? 'the United Kingdom' : c));
  const made = Object.entries(byOrigin).map(([c, names]) => `${list(names)} ${names.length === 1 ? 'is' : 'are'} made in ${c === 'United Kingdom' ? 'the United Kingdom' : c}`);
  const p = (...lines) => lines.map((l) => `<p>${l}</p>`).join('');
  const a = (text, href) => `<a class="link" href="${root}${href}">${text}</a>`;
  return [
    ['Which brands do you supply?', `${count(brands.length)} brands, from ${kinds[0]} to ${lowerFirst(kinds[kinds.length > 3 ? 3 : kinds.length - 1])}.`,
      `<ul>${brands.map((b) => `<li>${esc(b.name)}: ${esc(lowerFirst(b.category))}</li>`).join('')}</ul>${p(a('See all products', 'products.html'))}`,
      `${brands.map((b) => `${b.name} (${lowerFirst(b.category)})`).join(', ')}.`],
    ['How do we book a rep visit?', 'Send the request on this page. A rep calls you back.',
      p(`Choose your field and the brand you want to see, then tell us your clinic, your name, a phone number and an email address. A ${esc(site.name)} rep calls you to book the visit. We call back ${esc(site.hours)}.`, `<a class="link" href="#visit">Go to the request</a>`),
      `Choose your field and the brand you want to see, then tell us your clinic, your name, a phone number and an email address. A ${site.name} rep calls you to book the visit. We call back ${site.hours}.`],
    ['Do you train our team on the products?', 'Yes. Every product comes with training.',
      p('Our reps have academic medical backgrounds and learn each brand in depth. The rep visits your clinic and trains your team on every product, and our consultants work beside your dermatologists during procedures.', a('Read about training', 'training.html')),
      'Yes. Our reps have academic medical backgrounds and learn each brand in depth. The rep visits your clinic and trains your team on every product, and our consultants work beside your dermatologists during procedures.'],
    ['Where are the products made?', `In ${list(countries)}, for the brands whose maker we name.`,
      p(...made.map((m) => `${esc(m)}.`), a('See the globe', 'about.html#origins')),
      `${made.join('. ')}.`],
    ['Can we send your product pages to our clients?', 'Yes. Every product page has three sharing tools.',
      p('Copy the link into an email or a message, share the page on WhatsApp with the product’s name, or print it as a clean product sheet (or save it as a PDF).', a('Open the partner resources', 'partners.html')),
      'Yes. On every product page you can copy the link, share the page on WhatsApp, or print it as a product sheet or save it as a PDF.'],
    ['Can we get photos and logos for our own communications?', 'Yes, on request.',
      p('Tell us what you need. Our team sends product photos, logos and extra content for your own communications.', a('Request visuals', 'partners.html#visuals')),
      'Yes. Tell us what you need on the partners page, and our team sends product photos, logos and extra content for your own communications.'],
    ['Where is the office, and when is it open?', `${site.address}.`,
      p(`${esc(site.address)}. Open ${esc(site.hours)}.`, `Phone <a class="link" href="tel:${site.phoneHref}">${site.phone}</a>, email <a class="link" href="mailto:${site.email}">${site.email}</a>.`, `<a class="link" href="#office">See the map</a>`),
      `${site.address}. Open ${site.hours}. Phone ${site.phone}, email ${site.email}.`],
  ];
}

function faqSection(root, items) {
  return `  <section class="section faq" id="faq" aria-labelledby="faq-h">
    <div class="wrap">
      <div class="grid faq__grid">
        <div class="span-4 faq__side">
          <h2 id="faq-h">Questions clinics ask</h2>
          <p>${count(items.length)} short answers. Open one for the detail.</p>
          <figure class="faq__pic">${img(root, 'innovyal-portrait-cream.webp', 'A woman with a dab of cream on her cheek, from the Innovyal campaign', { sizes: '(max-width: 1023px) 90vw, 380px', style: 'object-position: 50% 30%', subject: 'brand' })}</figure>
        </div>
        <ul class="span-7 start-6 faq__list" data-faq>
          ${items.map(([q, short, full], i) => `<li>
            <div class="faq__q"><h3 id="faq-q${i}">${esc(q)}</h3><p>${esc(short)}</p></div>
            <button class="faq__more" type="button" aria-label="The full answer: ${esc(q)}" aria-haspopup="dialog"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></button>
            <div class="faq__full">${full}</div>
          </li>`).join(NL + '          ')}
        </ul>
      </div>
    </div>
    <dialog class="faq__dialog" data-faq-dialog aria-labelledby="faq-d-h">
      <h3 id="faq-d-h"></h3>
      <div class="faq__answer" data-faq-body></div>
      <button class="btn btn--secondary" type="button" data-faq-close>Close</button>
    </dialog>
  </section>`;
}

export function contact(ctx) {
  const { site } = ctx;
  const body = (root) => {
    const items = faqItems(ctx, root);
    return [visitSection(ctx, root), officeSection(ctx, root), messageSection(ctx, root), faqSection(root, items)].join(NL + NL);
  };
  return {
    file: 'contact.html', current: 'contact', map: true, request: '#visit',
    sections: [['Request a rep visit', '', 'Four short steps'], ['The Riyadh office', '#office'], ['Send a message', '#message'], ['Questions and answers', '#faq']],
    title: `Contact ${site.name}: request a rep visit, the Riyadh office, questions`,
    description: `Request a visit from a ${site.name} rep, find the Riyadh office on the map, send a message, and read answers to the questions clinics ask.`,
    closeH2: 'Meet a Derma City rep at your clinic',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqItems(ctx, '/').map(([q, , , text]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text } })) }, business(site)],
    body,
  };
}
