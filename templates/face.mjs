// The face map: a head in 3D whose areas light up, beside the list of a brand's products.
// Point at an area and the products that treat it are marked in the list; point at a product and its areas light up.
//
// A brand has one when it has "face" in content/brands.json:
//   "face": { "heading": "...", "muted": "...", "lead": "...", "alt": "...",
//             "zones": [["cheeks", "Cheeks", ["product-slug", "another-slug"]], ...] }
// The first word of a zone is an area of the head: forehead, temples, undereye, cheeks, nasolabial, perioral, lips,
// corners, chin or jaw. Where each area sits on the 3D head is AREAS in assets/derma/face3d.js; the flat line drawing
// below is what shows until the head has loaded, with scripts off, and where a browser cannot draw 3D.
// Write only the areas the maker's documents give for a product.
import { esc } from './lib.mjs';

const line = (d) => `<path class="z-hit" d="${d}"/><path class="z-line" d="${d}"/>`;
const SHAPES = {
  forehead: line('M150 104 Q200 95 250 104') + line('M156 122 Q200 114 244 122'),
  temples: '<ellipse class="z-fill" cx="88" cy="170" rx="15" ry="26"/><ellipse class="z-fill" cx="312" cy="170" rx="15" ry="26"/>',
  undereye: line('M124 212 Q148 224 172 212') + line('M228 212 Q252 224 276 212'),
  cheeks: '<ellipse class="z-fill" cx="122" cy="248" rx="33" ry="27"/><ellipse class="z-fill" cx="278" cy="248" rx="33" ry="27"/>',
  nasolabial: line('M166 262 Q150 286 153 312') + line('M234 262 Q250 286 247 312'),
  perioral: line('M176 290 Q200 282 224 290'),
  lips: '<path class="z-fill" d="M168 306 Q186 292 200 300 Q214 292 232 306 Q200 336 168 306 Z"/>',
  corners: '<circle class="z-fill" cx="158" cy="308" r="7"/><circle class="z-fill" cx="242" cy="308" r="7"/>',
  chin: '<ellipse class="z-fill" cx="200" cy="364" rx="28" ry="16"/>',
  jaw: line('M90 300 C106 346 132 378 162 392') + line('M310 300 C294 346 268 378 238 392'),
};
const LINES = `<g class="face-lines" aria-hidden="true">
              <path d="M200 38 C292 38 332 112 332 192 C332 262 302 334 252 378 C226 402 174 402 148 378 C98 334 68 262 68 192 C68 112 108 38 200 38 Z"/>
              <path d="M68 196 C52 196 50 236 70 244"/><path d="M332 196 C348 196 350 236 330 244"/>
              <path d="M116 166 Q146 151 176 163"/><path d="M224 163 Q254 151 284 166"/>
              <path d="M122 192 Q148 204 174 192"/><path d="M226 192 Q252 204 278 192"/>
              <path d="M200 188 L200 252"/><path d="M185 264 Q200 274 215 264"/>
              <path d="M168 306 Q186 292 200 300 Q214 292 232 306"/><path d="M168 306 Q200 314 232 306"/><path d="M168 306 Q200 336 232 306"/>
              <path d="M160 394 L156 462"/><path d="M240 394 L244 462"/>
            </g>`;

export function faceMap(root, b, cls = 'span-6 start-7') {
  const zones = b.face.zones.filter(([area]) => { if (!SHAPES[area]) throw new Error(`"face" of "${b.slug}": there is no area "${area}"`); return true; });
  const attrs = ([area, label, slugs]) => `data-zone="${area}" data-area="${area}" data-label="${esc(label)}" data-fillers="${slugs.join(' ')}" aria-label="${esc(label)}"`;
  return `<div class="facemap ${cls}" data-facemap data-brand="${esc(b.name)}" data-face3d="${root}assets/derma/models/head.glb">
          <div class="face3d">
            <canvas class="face3d__canvas" aria-hidden="true"></canvas>
            <div class="face3d__pins">${zones.map((z) => `<button class="zone face3d__pin" type="button" ${attrs(z)}><i aria-hidden="true"></i><span aria-hidden="true">${esc(z[1])}</span></button>`).join('')}</div>
            <svg class="face3d__flat" viewBox="0 0 400 470" role="group" aria-label="${esc(b.face.alt)}">
            ${LINES}
            ${zones.map((z, i) => `<g class="zone" ${attrs(z)} tabindex="0" role="button" style="--i: ${i}">${SHAPES[z[0]]}</g>`).join('\n            ')}
            </svg>
          </div>
          <p class="face3d__hint" aria-hidden="true">Drag the head to turn it.</p>
          <p class="facemap__read" aria-live="polite"><strong>Point at an area of the face</strong> <span>to see which filler treats it.</span></p>
        </div>`;
}

/** The whole section: the brand's products in a list, the head beside it. o.id names the section, o.link adds a link beside the heading. */
export function faceSection(root, b, products, o = {}) {
  const f = b.face, id = o.id || 'face';
  const items = products.filter((p) => p.brand === b.slug);
  for (const [, , slugs] of f.zones) for (const s of slugs) if (!items.some((p) => p.slug === s)) throw new Error(`"face" of "${b.slug}": "${s}" is not one of its products`);
  return `  <section class="section face-section" id="${id}" aria-labelledby="${id}-h">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div><h2 id="${id}-h">${esc(f.heading)} <span class="muted">${esc(f.muted)}</span></h2></div>
        ${o.link ? `<a class="link" href="${o.link[1]}">${esc(o.link[0])}</a>` : ''}
      </div>
      <div class="grid grid--top">
        <div class="span-5 stack-5">
          <p class="t-lead">${esc(f.lead)}</p>
          <ul class="rows">
            ${items.map((p) => `<li data-filler="${p.slug}"><span class="rows__name"><a href="${root}products/${p.slug}.html">${esc(p.short || p.name)}</a></span><p>${esc(p.summary)}</p><span class="rows__value">${esc(p.tag || p.category)}</span></li>`).join('\n            ')}
          </ul>
        </div>
        ${faceMap(root, b)}
      </div>
    </div>
  </section>`;
}
