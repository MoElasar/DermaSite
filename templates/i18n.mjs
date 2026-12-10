// The Arabic pages. build.mjs renders every page a second time and passes the finished English HTML through
// localise(), which swaps each piece of text for its Arabic in content/ar.json and writes the result under /ar/.
//
// content/ar.json is one list: "the English text": "its Arabic". A piece of text is what stands between two tags
// (a heading, a paragraph, a label, a button), or the words of an alt, aria-label, placeholder or status message.
//
//   - Text with no Latin letters (figures, phone numbers) is left as it is.
//   - "__keep" lists what stays in English on purpose: brand and product names, addresses of accounts.
//   - A text that changes with the content can be written once in a general form: every figure is {n} and every
//     date is {d}, in the order they appear. "8 brands · 11 products" is found as "{n} brands · {n} products",
//     and "Last updated 8 December 2026" as "Last updated {d}". The exact text is tried first.
//   - Anything not found stays in English on the page, and the build lists it in content/ar.todo.json.
//
// Dates are turned into Arabic here; number words ("Eight brands") are written as figures on the Arabic pages
// (templates/home.mjs, count()), so that the general forms can catch them.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const DATE = new RegExp(`(?:(\\d{1,2}) )?(${MONTHS.join('|')}) (\\d{4})`, 'g');
const NUM = /\d[\d.,:]*\d|\d/g;
const LRI = '\u2066', PDI = '\u2069';           // "what is between us reads left to right": keeps +966 ... and @name in order inside Arabic

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', rarr: '→', larr: '←', middot: '·', hellip: '…', ndash: '–', mdash: '—', times: '×', reg: '®', trade: '™', deg: '°', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (Object.hasOwn(ENT, e) ? ENT[e] : m)));
const encText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const encAttr = (s) => encText(s).replace(/"/g, '&quot;');
// A phone number or an account name inside right-to-left text. And a list of Latin names ("RegenLab، Kysense، JBP"):
// without a right-to-left mark after each Arabic comma the browser lays the whole list out left to right.
const RLM = '‏';
const isolate = (s) => s.replace(/\+\d[\d ]{5,}\d/g, (m) => LRI + m + PDI).replace(/(^|[\s(])(@[A-Za-z0-9_.]+)/g, (m, a, b) => a + LRI + b + PDI).replace(/،(?= )/g, '،' + RLM);

/** The words the site's scripts write into a page (assets/derma/*.js read them from window.DC_T). */
export const SCRIPT_WORDS = ['Link copied', 'Copy this link', 'Hold to send', 'Keep holding', 'Check the form', 'Sending', 'No.', 'Playing', 'Play again', 'Play the steps', 'or'];

/**
 * dict: content/ar.json. Returns { find, text, attr, missing, unused }.
 * find(english, where) gives the Arabic or null; text() and attr() take and return HTML-escaped strings.
 */
export function translator(dict) {
  const keep = new Set(dict.__keep || []);
  const missing = new Map();
  const used = new Set();
  const has = (k) => typeof dict[k] === 'string' && dict[k] !== '';
  const find = (s, where) => {
    if (s === ',') return '،';                    // a comma standing alone between two links
    if (!/[A-Za-z]/.test(s)) return /^\+\d|^@/.test(s) ? isolate(s) : null;
    if (keep.has(s)) return /^@/.test(s) ? isolate(s) : null;
    if (has(s)) { used.add(s); return isolate(dict[s]); }
    const dates = [], nums = [];
    const g = s.replace(DATE, (m, d, mon, y) => { dates.push(`${d ? `${d} ` : ''}${AR_MONTHS[MONTHS.indexOf(mon)]} ${y}`); return '{d}'; }).replace(NUM, (m) => { nums.push(m); return '{n}'; });
    if (g !== s) {
      let i = 0, j = 0;
      const fill = (v) => v.replace(/\{([dn])\}/g, (m, c) => (c === 'd' ? dates[i++] : nums[j++]) ?? '');
      if (!/[A-Za-z]/.test(g.replace(/\{[dn]\}/g, ''))) return fill(g);            // only a date and figures
      if (has(g)) { used.add(g); return isolate(fill(dict[g])); }
    }
    if (!missing.has(s)) missing.set(s, new Set());
    missing.get(s).add(where);
    return null;
  };
  const via = (enc) => (raw, where) => {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
    if (!m[2]) return raw;
    const out = find(decode(m[2]).replace(/\s+/g, ' '), where);
    return out === null ? raw : m[1] + enc(out) + m[3];
  };
  return { find, text: via(encText), attr: via(encAttr), missing, unused: () => Object.keys(dict).filter((k) => k !== '__keep' && !used.has(k)) };
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const WORDS_IN = /\s(alt|aria-label|title|placeholder|aria-roledescription|data-(?:sent|failed|lead|empty|yes|words|total|note|hold|label|share-title|line|fix|sending))="([^"]*)"/g;
const TOKEN = /<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>/g;
// the pages under /ar/ sit one folder deeper than the files they share with the English pages
const ASSETS = /(="|, )((?:\.\.\/)*)(assets\/|favicon\.png|apple-touch-icon\.png)/g;

/** html: a finished English page whose shell is already Arabic (lang, dir, the switch). Returns the Arabic page. */
export function localise(html, t, where) {
  // a sentence set word by word (one <span class="w"> a word) is one text: it is translated whole and split again
  html = html.replace(/(<(h[1-6]|p)\b[^>]*>)(\s*<span class="w(?: [^"]*)?">[\s\S]*?)(<\/\2>)/g, (m, open, tag, inner, close) => {
    const words = [...inner.matchAll(/<span class="w[^"]*">([\s\S]*?)<\/span>/g)].map((x) => x[1]);
    if (!words.length) return m;
    const ar = t.find(decode(words.join(' ')).replace(/\s+/g, ' '), where);
    if (ar === null) return m;
    const w = ar.split(' ');
    return open + w.map((x, i) => `<span class="w${i >= w.length - 2 ? ' w--hl' : ''}">${encText(x)}</span>`).join(' ') + close;
  });

  // a choice in a list sends its words when it has no value of its own: the English words stay the value,
  // so the inbox reads the same whichever page a request came from
  html = html.replace(/<option((?:\s[^>]*)?)>([^<]*)/g, (m, attrs = '', text) => (/\svalue=/.test(attrs) || !text.trim() ? m : `<option${attrs} value="${text.trim().replace(/"/g, '&quot;')}">${text}`));

  // Arabic letters join, so a heading is never taken apart letter by letter: that section stands as written
  html = html.replace(/ data-moment="letters-assemble"(?: data-moment-opts='[^']*')?/g, '');

  let out = '', last = 0, kept = 0;
  const stack = [];
  for (const m of html.matchAll(TOKEN)) {
    const between = html.slice(last, m.index);
    out += kept ? between : t.text(between, where);
    last = m.index + m[0].length;
    let tag = m[0];
    if (tag.startsWith('<!') || tag.startsWith('<style')) { out += tag; continue; }
    if (tag.startsWith('<script')) {
      // the questions and answers are marked up for search engines in English only: the Arabic page leaves them out
      if (/^<script type="application\/ld\+json">/.test(tag)) { if (!/"@type":"FAQPage"/.test(tag)) out += tag; continue; }
      const end = tag.indexOf('>') + 1;
      out += tag.slice(0, end).replace(ASSETS, '$1../$2$3') + tag.slice(end);
      continue;
    }
    if (tag[1] === '/') {
      const name = tag.slice(2, -1).trim().toLowerCase();
      const at = stack.map((e) => e.name).lastIndexOf(name);
      if (at >= 0) for (const e of stack.splice(at)) if (e.keep) kept--;
      out += tag;
      continue;
    }
    const name = /^<([a-zA-Z0-9-]+)/.exec(tag)[1].toLowerCase();
    if (!kept) {
      tag = tag.replace(WORDS_IN, (all, k, v) => (v ? ` ${k}="${t.attr(v, where)}"` : all));
      if (name === 'meta' && /\s(?:name="description"|property="og:(?:title|description)")/.test(tag)) tag = tag.replace(/\scontent="([^"]*)"/, (all, v) => ` content="${t.attr(v, where)}"`);
      // the place names the globe writes beside its points
      tag = tag.replace(/\sdata-points='([^']*)'/, (all, v) => {
        try { return ` data-points='${encText(JSON.stringify(JSON.parse(decode(v)).map((p) => ({ ...p, name: t.find(p.name, where) ?? p.name })))).replace(/'/g, '&#39;')}'`; } catch { return all; }
      });
      // the status lines the form checker writes (assets/system.js reads them from the form)
      if (name === 'form' && /\sclass="form\b/.test(tag)) {
        const fix = t.find('{n} fields to fix.', where), sending = t.find('Sending', where);
        tag = tag.replace(/>$/, `${fix ? ` data-fix="${encAttr(fix)}"` : ''}${sending ? ` data-sending="${encAttr(sending)}"` : ''}>`);
      }
    }
    tag = tag.replace(ASSETS, '$1../$2$3');
    if (!tag.endsWith('/>') && !VOID.has(name)) {
      const keep = name === 'svg' || /\stranslate="no"/.test(tag);      // drawn lettering (the badge, the seals) and marked names stay
      stack.push({ name, keep });
      if (keep) kept++;
    }
    out += tag;
  }
  out += html.slice(last);

  const words = {};
  for (const w of SCRIPT_WORDS) { const ar = t.find(w, where); if (ar) words[w] = ar; }
  return out.replace('</head>', `<script>window.DC_T=${JSON.stringify(words).replace(/</g, '\\u003c')}</script>\n</head>`);
}
