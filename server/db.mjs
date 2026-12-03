// Where the forms keep what visitors send.
//
//   On Render: the company's Turso database, reached over HTTPS. Two environment variables point at it:
//     TURSO_DATABASE_URL   libsql://<database>-<organisation>.turso.io
//     TURSO_AUTH_TOKEN     a token made with "turso db tokens create <database>" (or in the Turso dashboard)
//   In local preview, with neither set: a SQLite file in .data/, so the forms can be tried on this computer.
//
// Both speak the same SQL. No packages are needed: Turso is called with fetch (its "SQL over HTTP" interface,
// POST /v2/pipeline), the local file is opened with Node's own SQLite module.
import fs from 'node:fs';
import path from 'node:path';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS submissions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     form TEXT NOT NULL,
     created_at TEXT NOT NULL,
     page TEXT NOT NULL DEFAULT '',
     data TEXT NOT NULL,
     handled_at TEXT
   )`,
  'CREATE INDEX IF NOT EXISTS submissions_form_id ON submissions (form, id)',
];

/** Turso over HTTPS. run([[sql, args], ...]) answers one { rows, changes } per statement. */
function tursoRunner(url, token) {
  let base = url.trim().replace(/^(libsql|turso|wss?):\/\//, 'https://').replace(/\/+$/, '');
  if (!/^https?:\/\//.test(base)) base = `https://${base}`;
  const endpoint = `${base}/v2/pipeline`;
  const arg = (v) => (v === null || v === undefined ? { type: 'null' }
    : Number.isInteger(v) ? { type: 'integer', value: String(v) }
    : typeof v === 'number' ? { type: 'float', value: v }
    : { type: 'text', value: String(v) });
  const cell = (c) => (c.type === 'null' ? null : c.type === 'integer' || c.type === 'float' ? Number(c.value) : c.type === 'blob' ? c.base64 : c.value);
  const run = async (statements) => {
    const requests = statements.map(([sql, args = []]) => ({ type: 'execute', stmt: { sql, args: args.map(arg) } }));
    requests.push({ type: 'close' });
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Turso answered ${res.status}${res.status === 401 ? ' (check TURSO_AUTH_TOKEN)' : res.status === 404 ? ' (check TURSO_DATABASE_URL)' : ''}`);
    const body = await res.json();
    return statements.map((_, i) => {
      const r = body.results && body.results[i];
      if (!r || r.type !== 'ok') throw new Error(`Turso refused a statement: ${(r && r.error && r.error.message) || 'no result'}`);
      const { cols = [], rows = [], affected_row_count: changes = 0 } = r.response.result || {};
      return { rows: rows.map((row) => Object.fromEntries(row.map((c, j) => [cols[j].name, cell(c)]))), changes: Number(changes) };
    });
  };
  return { run, where: new URL(endpoint).host };
}

/** A SQLite file on this computer, for preview only. */
async function localRunner(file) {
  const { DatabaseSync } = await import('node:sqlite');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  const run = async (statements) => statements.map(([sql, args = []]) => {
    const st = db.prepare(sql);
    if (/^\s*select\b/i.test(sql)) return { rows: st.all(...args).map((r) => ({ ...r })), changes: 0 };
    return { rows: [], changes: Number(st.run(...args).changes) };
  });
  return { run, where: path.relative(process.cwd(), file) || file };
}

/**
 * Open the store. kind is "turso", "local" or "none" (nothing configured: the forms answer "not sent").
 * A live site never falls back to a local file: Render's disk is wiped on every deploy.
 */
export async function openStore({ env, dev, root }) {
  let runner = null;
  let kind = 'none';
  if (env.TURSO_DATABASE_URL && env.TURSO_AUTH_TOKEN) {
    runner = tursoRunner(env.TURSO_DATABASE_URL, env.TURSO_AUTH_TOKEN);
    kind = 'turso';
  } else if (dev) {
    try { runner = await localRunner(path.join(root, '.data', 'preview.db')); kind = 'local'; } catch { /* Node older than 22.5: no built-in SQLite */ }
  }

  // the table is made on first use, and tried again later if the database could not be reached
  let ready = null;
  const run = async (statements) => {
    if (!runner) throw new Error('No database is connected.');
    ready ||= runner.run(SCHEMA.map((s) => [s])).catch((e) => { ready = null; throw e; });
    await ready;
    return runner.run(statements);
  };
  const parse = (r) => { let data = {}; try { data = JSON.parse(r.data); } catch { /* keep the row readable even if its JSON is not */ } return { ...r, data }; };

  return {
    kind,
    where: runner ? runner.where : '',
    /** Check the connection (and make the table). Throws with the reason when it fails. */
    async check() { await run([['SELECT 1 AS ok']]); },
    async add(form, page, data) {
      await run([['INSERT INTO submissions (form, created_at, page, data) VALUES (?, ?, ?, ?)', [form, new Date().toISOString(), page, JSON.stringify(data)]]]);
    },
    /** Newest first. form: one form only; open: not yet handled; before: rows older than this id. */
    async list({ form = '', open = false, before = 0, limit = 50 } = {}) {
      const where = ['1 = 1'];
      const args = [];
      if (form) { where.push('form = ?'); args.push(form); }
      if (open) where.push('handled_at IS NULL');
      if (before) { where.push('id < ?'); args.push(before); }
      args.push(limit);
      const [r] = await run([[`SELECT id, form, created_at, page, data, handled_at FROM submissions WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ?`, args]]);
      return r.rows.map(parse);
    },
    /** { visit: { total, open }, ... } */
    async counts() {
      const [r] = await run([['SELECT form, COUNT(*) AS total, SUM(CASE WHEN handled_at IS NULL THEN 1 ELSE 0 END) AS open FROM submissions GROUP BY form']]);
      return Object.fromEntries(r.rows.map((x) => [x.form, { total: Number(x.total), open: Number(x.open) }]));
    },
    async setHandled(id, handled) {
      await run([['UPDATE submissions SET handled_at = ? WHERE id = ?', [handled ? new Date().toISOString() : null, id]]]);
    },
    async remove(id) {
      await run([['DELETE FROM submissions WHERE id = ?', [id]]]);
    },
  };
}
