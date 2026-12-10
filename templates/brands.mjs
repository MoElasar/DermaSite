// brands.html: every brand Derma City supplies, on one page. It is the one home of the brands as a whole:
//
//   the opening      how many brands, of what kinds, and which have a page of their own
//   what we do       the sentence that lights up while product pictures pass (content/site.json, "whatWeDo")
//   every brand      one tile for each brand in content/brands.json; a brand without a page leads to the request
//   the range        bars counted from the product and brand files (templates/about.mjs, rangeSection)   (Stats 24)
//
// A brand's own page is brands/<slug>.html (templates/catalog.mjs); the fields show their own brands (templates/home.mjs).
import { heroStatement, trail } from './lib.mjs';
import { brandTile, vistaSection, visitHref, count, list, plural } from './home.mjs';
import { rangeSection } from './about.mjs';

const NL = String.fromCharCode(10);
const lowerFirst = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

export function brandsIndex(ctx) {
  const { site, brands, products } = ctx;
  const withPage = brands.filter((b) => b.page), without = brands.filter((b) => !b.page);
  const kinds = [...new Set(brands.map((b) => b.category))];
  const countries = [...new Set(brands.map((b) => b.origin).filter(Boolean))].map((c) => (c === 'United Kingdom' ? 'the United Kingdom' : c));
  const body = (root) => {
    const request = visitHref(root);
    return [
      heroStatement({ ground: 'dots',
        trail: trail(root, [['Products', 'products.html']], 'Brands'),
        h1: `${count(brands.length)} brands for Saudi clinics, from one Riyadh supplier`,
        lead: `${list(kinds.map((k, i) => (i ? lowerFirst(k) : k)))}. ${list(withPage.map((b) => b.name))} have their own pages${without.length ? `, and ${list(without.map((b) => b.name))} are supplied on request` : ''}.`,
        buttons: [['Request a rep visit', request], ['See the brands', '#all']],
        facts: [['Brands', String(brands.length)], ['With their own pages', String(withPage.length)], ['Products', `${products.length}, each with a page`], ['Made in', list(countries)]],
      }),
      vistaSection(root, { id: 'house', label: 'What we do', text: site.whatWeDo, link: ['See the brands', '#all'] }),
      `  <section class="section section--flow brandsall" id="all" aria-labelledby="all-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="all-h">${count(brands.length)} brands. <span class="muted">${count(withPage.length)} with their own pages.</span></h2></div>
        <a class="link" href="${root}products.html">See all products</a>
      </div>
      <div class="grid brandsall__grid">
        ${brands.map((b) => brandTile(root, b, 3)).join(NL + '        ')}
      </div>
    </div>
  </section>`,
      rangeSection(root, ctx, request),
    ].join(NL + NL);
  };
  return {
    file: 'brands.html', current: 'products', next: ['products', 'science', 'training'],
    sections: [['All brands', '', plural(brands.length, 'brand')], ['What we do', '#house'], ['Every brand', '#all'], ['The range in numbers', '#range']],
    title: `${site.name} brands: ${list(withPage.map((b) => b.name))} for Saudi clinics`,
    description: `The ${brands.length} brands ${site.name} supplies to clinics in Saudi Arabia: ${list(kinds.map((k, i) => (i ? lowerFirst(k) : k)))}. ${list(withPage.map((b) => b.name))} have their own pages.`,
    closeH2: 'See the brands at your clinic',
    body,
  };
}
