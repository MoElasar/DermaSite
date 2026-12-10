// Derma City: the site's own small behaviours. The design kit (system.js, motion.js) does the rest.

// words a script writes into the page: the Arabic pages carry their own (window.DC_T, set in templates/lib.mjs)
const T = (s) => (window.DC_T && window.DC_T[s]) || s;
// the street map on the home page (the kit's fx-map component, loaded only where a map is)
const maps = document.querySelectorAll('[data-cx-map]');
if (maps.length) {
  import(new URL('../components/fx-map/component.js', import.meta.url).href)
    .then((m) => maps.forEach((el) => m.default(el)))
    .catch((e) => console.warn('site.js: map', e));
}

// the sharing tools on product and news pages: copy the link, print the page as a product sheet
document.addEventListener('click', (e) => {
  const copy = e.target.closest('[data-copy-link]');
  if (copy) {
    const row = copy.closest('[data-share-url]');
    const url = (row && row.dataset.shareUrl) || location.href;
    const done = () => {
      const label = copy.textContent;
      copy.textContent = T('Link copied');
      setTimeout(() => { copy.textContent = label; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => prompt(T('Copy this link'), url));
    else prompt(T('Copy this link'), url);
    return;
  }
  if (e.target.closest('[data-print]')) window.print();
});

// a link with ?brand=Kysense arrives with that brand already chosen in a form's brand list (the visit request on
// contact.html reads ?field= and ?brand= itself: assets/derma/blocks.js)
const params = new URLSearchParams(location.search);
document.querySelectorAll('select[data-prefill]').forEach((sel) => {
  const want = params.get(sel.dataset.prefill);
  if (!want) return;
  const opt = [...sel.options].find((o) => o.textContent.trim().toLowerCase() === want.trim().toLowerCase());
  if (opt) sel.value = opt.value;
});

