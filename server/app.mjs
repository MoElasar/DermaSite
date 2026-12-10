// The whole web server: the site's pages and files, the three forms, and the team's inbox. No packages.
//
//   pages and files   only what the site needs is public: the built pages, assets/, and a few named files.
//                     content/, templates/, docs/ and every other folder cannot be fetched.
//   POST /api/forms/<visit|visuals|feedback>   saves a form to the database (see db.mjs)
//   /inbox            what the forms collected, behind a password (INBOX_PASSWORD)
//   /healthz          answers "ok" (Render's health check)
//
// server.mjs runs this on Render; serve.mjs runs the same thing on your computer for preview.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream';
import { openStore } from './db.mjs';
import { FORMS, TRAP, readFields } from './forms.mjs';
import { inboxPage, inboxNote, toCsv } from './inbox.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.glb': 'model/gltf-binary',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

// What may be fetched. Anything that matches none of these does not exist as far as a visitor can tell.
const PAGE = /^\/(?:ar\/)?(?:(?:brands|products|news)\/)?[a-z0-9][a-z0-9-]*\.html$/;      // the Arabic pages live under /ar/
const ASSET = /^\/assets\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:css|js|json|svg|png|jpe?g|webp|avif|gif|ico|woff2?|glb)$/;
const ROOT_FILES = new Set(['/sitemap.xml', '/robots.txt', '/favicon.png', '/apple-touch-icon.png', '/share.jpg']);

const PAGE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self' mailto:";
const INBOX_CSP = "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

const BODY_LIMIT = 24 * 1024;          // a form is a few hundred bytes; 24 KB is generous
const INBOX_PAGE = 50;

/** Allow `max` events per key in each window. hit() records one and says whether it was allowed. */
function limiter(max, windowMs) {
  const hits = new Map();
  const fresh = (key, now) => (hits.get(key) || []).filter((t) => t > now - windowMs);
  setInterval(() => { const now = Date.now(); for (const key of hits.keys()) if (!fresh(key, now).length) hits.delete(key); }, windowMs).unref();
  return {
    blocked: (key) => fresh(key, Date.now()).length >= max,
    hit(key) {
      const now = Date.now();
      const list = fresh(key, now);
      if (hits.size > 20_000) hits.clear();
      if (list.length >= max) { hits.set(key, list); return false; }
      list.push(now); hits.set(key, list);
      return true;
    },
  };
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('too large'), { status: 413 })); req.resume(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const sameSecret = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

/**
 * Build the request handler.
 *   root  the project folder
 *   dev   true for the preview on your own computer: nothing is cached, a local database file is used
 *   env   the environment variables (TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, INBOX_PASSWORD)
 */
export async function createApp({ root, dev = false, env = process.env }) {
  const store = await openStore({ env, dev, root });
  const site = JSON.parse(fs.readFileSync(path.join(root, 'content/site.json'), 'utf8'));
  const liveHost = new URL(site.url).host;

  // old addresses of the previous website -> their new pages (content/redirects.json)
  const redirects = {};
  try {
    const map = JSON.parse(fs.readFileSync(path.join(root, 'content/redirects.json'), 'utf8'));
    for (const [from, to] of Object.entries(map)) redirects[from.toLowerCase().replace(/\/+$/, '')] = to;
  } catch { /* no redirects file: nothing to redirect */ }

  const password = env.INBOX_PASSWORD || (dev ? 'preview' : '');
  const inboxOn = Boolean(password) && (dev || password.length >= 12);

  const perVisitor = limiter(6, 10 * 60_000);       // forms from one address: 6 in 10 minutes
  const everyone = limiter(240, 60 * 60_000);       // forms from the whole internet: 240 an hour
  const wrongPassword = limiter(10, 15 * 60_000);   // wrong inbox passwords from one address: 10 in 15 minutes

  // Render and its edge pass the visitor's address in these headers; in preview it is the socket's own address
  const visitor = (req) => String(req.headers['cf-connecting-ip'] || req.headers['true-client-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress || '').trim();
  // a form post must come from a page of this same site
  const fromThisSite = (req, strict) => {
    const source = req.headers.origin || (strict ? req.headers.referer : '');
    if (!source) return !strict;
    try { return new URL(source).host === req.headers.host; } catch { return false; }
  };

  const text = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(body); };
  const json = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(body)); };
  const html = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(body); };

  async function publicFile(rel) {
    if (!(PAGE.test(rel) || ASSET.test(rel) || ROOT_FILES.has(rel))) return null;
    const file = path.join(root, rel);
    if (!file.startsWith(root + path.sep)) return null;
    const stat = await fs.promises.stat(file).catch(() => null);
    return stat && stat.isFile() ? { file, stat } : null;
  }

  function sendFile(req, res, { file, stat }, status = 200) {
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const isPage = type.startsWith('text/html');
    const versioned = /[?&]v=[0-9a-f]{6,}/.test(req.url);
    const headers = {
      'Content-Type': type,
      // pages are always checked for a newer copy; files with ?v= in their address never change; the rest is kept an hour
      'Cache-Control': dev || status !== 200 ? 'no-store' : isPage ? 'no-cache' : versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
    };
    if (isPage) headers['Content-Security-Policy'] = PAGE_CSP;
    if (!dev && status === 200) {
      headers.ETag = `W/"${stat.size.toString(36)}-${Math.round(stat.mtimeMs).toString(36)}"`;
      if (req.headers['if-none-match'] === headers.ETag) { res.writeHead(304, headers); res.end(); return; }
    }
    headers['Content-Length'] = stat.size;
    res.writeHead(status, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    pipeline(fs.createReadStream(file), res, () => {});
  }

  async function notFound(req, res, p) {
    const page = /\.[a-z0-9]{2,5}$/i.test(p) && !p.endsWith('.html') ? null : await publicFile('/404.html');
    if (page) sendFile(req, res, page, 404);
    else text(res, 404, 'Not found');
  }

  /* ---------------------------------------------------------------- the forms */
  async function formRoute(req, res, key) {
    const form = Object.hasOwn(FORMS, key) ? FORMS[key] : null;
    if (!form) return json(res, 404, { ok: false, error: 'No such form.' });
    if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Send this form with POST.' }, { Allow: 'POST' });
    if (!fromThisSite(req, false)) return json(res, 403, { ok: false, error: 'This form can only be sent from the website.' });
    const type = String(req.headers['content-type'] || '');
    if (!/^(multipart\/form-data|application\/x-www-form-urlencoded)\b/i.test(type)) return json(res, 415, { ok: false, error: 'Send this as a form.' });
    if (Number(req.headers['content-length'] || 0) > BODY_LIMIT) return json(res, 413, { ok: false, error: 'That is too long.' }, { Connection: 'close' });
    if (store.kind === 'none') return json(res, 503, { ok: false, error: 'The form is not connected to a database yet.' });
    if (!perVisitor.hit(visitor(req)) || !everyone.hit('all')) return json(res, 429, { ok: false, error: 'Too many messages. Try again in a few minutes.' }, { 'Retry-After': '600' });

    let fields;
    try {
      const body = await readBody(req, BODY_LIMIT);
      fields = await new Response(body, { headers: { 'Content-Type': type } }).formData();
    } catch (e) {
      return json(res, e.status === 413 ? 413 : 400, { ok: false, error: e.status === 413 ? 'That is too long.' : 'The form could not be read.' }, { Connection: 'close' });
    }
    // the hidden field no person fills in: answer as if all went well, keep nothing
    if (String(fields.get(TRAP) || '').trim()) return json(res, 200, { ok: true });

    const read = readFields(form, (name) => fields.get(name));
    if (read.errors) return json(res, 422, { ok: false, error: 'Some fields need fixing.', fields: read.errors });

    let page = '';
    try { const from = new URL(req.headers.referer); if (from.host === req.headers.host) page = from.pathname.slice(0, 200); } catch { /* no page to note */ }
    try {
      await store.add(key, page, read.data);
    } catch (e) {
      console.error(`form "${key}" was not saved:`, e.message);
      return json(res, 503, { ok: false, error: 'The message could not be saved. Try again in a minute.' });
    }
    return json(res, 201, { ok: true });
  }

  /* ---------------------------------------------------------------- the inbox */
  async function inboxRoute(req, res, url, p) {
    const headers = { 'Content-Security-Policy': INBOX_CSP, 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY' };
    if (!inboxOn) return text(res, 404, 'Not found');
    const who = visitor(req);
    if (wrongPassword.blocked(who)) return text(res, 429, 'Too many wrong passwords. Wait 15 minutes.', { 'Retry-After': '900' });
    const sent = /^Basic\s+(.+)$/i.exec(String(req.headers.authorization || ''));
    const given = sent ? Buffer.from(sent[1], 'base64').toString('utf8') : '';
    if (!sent || !sameSecret(given.slice(given.indexOf(':') + 1), password)) {
      if (sent) wrongPassword.hit(who);
      return text(res, 401, 'Sign in to read the inbox.', { ...headers, 'WWW-Authenticate': 'Basic realm="Derma City inbox", charset="UTF-8"' });
    }
    if (store.kind === 'none') return html(res, 503, inboxNote('No database is connected', 'Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the Render dashboard, then redeploy.'), headers);

    try {
      if (p === '/inbox' && (req.method === 'GET' || req.method === 'HEAD')) {
        const form = Object.hasOwn(FORMS, url.searchParams.get('form') || '') ? url.searchParams.get('form') : '';
        const show = url.searchParams.get('show') === 'all' ? 'all' : 'open';
        const before = Math.max(0, parseInt(url.searchParams.get('before'), 10) || 0);
        const [rows, counts] = await Promise.all([store.list({ form, open: show === 'open', before, limit: INBOX_PAGE }), store.counts()]);
        return html(res, 200, inboxPage({ rows, counts, form, show, limit: INBOX_PAGE }), headers);
      }
      if (p === '/inbox/export.csv' && req.method === 'GET') {
        const rows = [];
        for (let before = 0; rows.length < 50_000;) {            // read in pages of 500, newest first
          const chunk = await store.list({ before, limit: 500 });
          rows.push(...chunk);
          if (chunk.length < 500) break;
          before = chunk[chunk.length - 1].id;
        }
        const day = new Date().toISOString().slice(0, 10);
        res.writeHead(200, { ...headers, 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="dermacity-inbox-${day}.csv"` });
        return res.end(toCsv(rows));
      }
      if ((p === '/inbox/handled' || p === '/inbox/delete') && req.method === 'POST') {
        // a signed-in browser would send the password to any page that posts here, so the post must come from the inbox itself
        if (!fromThisSite(req, true)) return text(res, 403, 'This action can only be sent from the inbox.', headers);
        const body = new URLSearchParams((await readBody(req, 4096)).toString('utf8'));
        const id = parseInt(body.get('id'), 10);
        if (!Number.isInteger(id) || id < 1) return html(res, 400, inboxNote('That did not work', 'The message to change was not named.'), headers);
        if (p === '/inbox/delete') await store.remove(id); else await store.setHandled(id, body.get('handled') === '1');
        const back = String(body.get('back') || '');
        res.writeHead(303, { ...headers, 'Cache-Control': 'no-store', Location: /^\/inbox(\?[A-Za-z0-9=&_-]*)?$/.test(back) ? back : '/inbox' });
        return res.end();
      }
    } catch (e) {
      console.error('inbox:', e.message);
      return html(res, e.status === 413 ? 413 : 503, inboxNote('The database did not answer', 'Try again in a minute. If it keeps failing, check the Turso database and its token in the Render dashboard.'), headers);
    }
    return text(res, 404, 'Not found', headers);
  }

  /* ---------------------------------------------------------------- every request */
  async function handle(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    if (!dev) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000');
      // the test address (…onrender.com) must not appear in Google beside the real one
      if (req.headers.host !== liveHost && req.headers.host !== `www.${liveHost}`) res.setHeader('X-Robots-Tag', 'noindex');
    }

    let url;
    let p;
    // a leading "//" would be read as a host name, so it is folded into one "/"
    try { url = new URL(String(req.url).replace(/^\/{2,}/, '/'), 'http://local'); p = decodeURIComponent(url.pathname); } catch { return text(res, 400, 'Bad request'); }
    if (/[\0\\]/.test(p)) return text(res, 400, 'Bad request');

    if (p === '/healthz') return text(res, 200, 'ok');
    if (p.startsWith('/api/forms/')) return formRoute(req, res, p.slice('/api/forms/'.length));
    if (p === '/inbox' || p.startsWith('/inbox/')) return inboxRoute(req, res, url, p);
    if (req.method !== 'GET' && req.method !== 'HEAD') return text(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });

    if (p === '/ar') { res.writeHead(301, { Location: '/ar/', 'Cache-Control': dev ? 'no-store' : 'public, max-age=3600' }); return res.end(); }
    const rel = p === '/' ? '/index.html' : p === '/ar/' ? '/ar/index.html' : p === '/favicon.ico' ? '/favicon.png' : p;
    const found = await publicFile(rel);
    if (found) return sendFile(req, res, found);

    // an old address of the previous site, or a page typed without ".html"
    const bare = p.toLowerCase().replace(/\/+$/, '');
    const to = redirects[bare] || (bare && (await publicFile(`${bare}.html`)) ? `${bare}.html` : '');
    if (to) { res.writeHead(301, { Location: to, 'Cache-Control': dev ? 'no-store' : 'public, max-age=3600' }); return res.end(); }
    return notFound(req, res, p);
  }

  const app = (req, res) => {
    handle(req, res).catch((e) => {
      console.error(e);
      if (res.headersSent) res.destroy(); else text(res, 500, 'Something went wrong on our side.');
    });
  };
  app.store = store;
  app.inboxOn = inboxOn;
  app.inboxPassword = dev ? password : '';
  return app;
}
