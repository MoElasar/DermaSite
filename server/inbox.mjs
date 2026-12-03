// The team's inbox at /inbox: what the three forms collected, newest first. One page, no scripts.
// Every value a visitor typed is escaped before it is shown.
import { FORMS, ALL_FIELDS } from './forms.mjs';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const when = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmt = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? String(iso || '') : when.format(d); };

const CSS = `
:root { --ink: #1f2b4d; --muted: #5f6984; --line: #dfe5ec; --surface: #f2f5f8; --accent: #007eb4; }
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink); background: #fff; }
a { color: var(--accent); }
.wrap { max-width: 980px; margin: 0 auto; padding: 0 24px; }
header { border-bottom: 1px solid var(--line); padding: 28px 0 0; }
h1 { font: 400 34px/1.15 Georgia, "Times New Roman", serif; letter-spacing: -0.01em; margin: 0 0 6px; }
.sub { color: var(--muted); margin: 0 0 22px; }
.tabs { display: flex; flex-wrap: wrap; gap: 4px 22px; margin: 0; padding: 0; list-style: none; }
.tabs a { display: block; padding: 10px 0 12px; text-decoration: none; color: var(--muted); border-bottom: 2px solid transparent; }
.tabs a[aria-current] { color: var(--ink); border-color: var(--accent); font-weight: 600; }
.tabs b { font-weight: 600; color: var(--accent); }
.bar { display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; justify-content: space-between; padding: 18px 0; color: var(--muted); font-size: 15px; }
.bar a { font-weight: 500; }
.item { border: 1px solid var(--line); border-radius: 14px; padding: 20px 22px; margin: 0 0 14px; }
.item--done { background: var(--surface); }
.item__head { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; justify-content: space-between; margin: 0 0 12px; }
.item h2 { font-size: 17px; margin: 0; }
.item__meta { color: var(--muted); font-size: 14px; }
dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 18px; margin: 0 0 16px; }
dt { color: var(--muted); }
dd { margin: 0; overflow-wrap: anywhere; }
dd.long { white-space: pre-wrap; }
.acts { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; }
form { margin: 0; }
button { font: inherit; font-weight: 500; cursor: pointer; border-radius: 999px; padding: 8px 18px; border: 1px solid var(--accent); background: var(--accent); color: #fff; }
button.quiet { background: #fff; color: var(--ink); border-color: var(--line); }
button.danger { background: #fff; color: #b42318; border-color: #f0c7c2; }
details summary { cursor: pointer; color: var(--muted); font-size: 14px; }
details[open] summary { margin-bottom: 8px; }
.tag { font-size: 13px; color: var(--muted); border: 1px solid var(--line); border-radius: 999px; padding: 2px 10px; }
.empty { padding: 56px 0; color: var(--muted); text-align: center; }
.note { background: var(--surface); border-radius: 12px; padding: 14px 18px; margin: 18px 0; }
.more { padding: 8px 0 48px; }
@media (max-width: 560px) { dl { grid-template-columns: minmax(0, 1fr); gap: 0; } dd { margin-bottom: 8px; } }
`;

const shell = (title, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<style>${CSS}</style>
</head>
<body>
${body}
</body>
</html>
`;

const query = (o) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/inbox?${s}` : '/inbox';
};

function value(key, f, v) {
  if (f.kind === 'email') return `<a href="mailto:${encodeURIComponent(v).replace(/%40/g, '@')}">${esc(v)}</a>`;
  if (f.kind === 'phone') return `<a href="tel:${esc(v.replace(/[^\d+]/g, ''))}">${esc(v)}</a>`;
  return esc(v);
}

function item(r, back) {
  const form = FORMS[r.form];
  const fields = form ? form.fields : {};
  const known = Object.keys(fields).filter((k) => r.data[k]);
  const other = Object.keys(r.data).filter((k) => !fields[k]);
  const rows = [
    ...known.map((k) => `<dt>${esc(fields[k].label)}</dt><dd${fields[k].multiline ? ' class="long"' : ''}>${value(k, fields[k], String(r.data[k]))}</dd>`),
    ...other.map((k) => `<dt>${esc(k)}</dt><dd>${esc(r.data[k])}</dd>`),
  ].join('\n      ');
  const hidden = `<input type="hidden" name="id" value="${Number(r.id)}"><input type="hidden" name="back" value="${esc(back)}">`;
  const done = Boolean(r.handled_at);
  return `  <article class="item${done ? ' item--done' : ''}">
    <div class="item__head">
      <h2>${esc(form ? form.label : r.form)}</h2>
      <span class="item__meta">${esc(fmt(r.created_at))}${r.page ? ` · sent from ${esc(r.page)}` : ''}${done ? ` · <span class="tag">Handled ${esc(fmt(r.handled_at))}</span>` : ''}</span>
    </div>
    <dl>
      ${rows}
    </dl>
    <div class="acts">
      <form method="post" action="/inbox/handled">${hidden}<input type="hidden" name="handled" value="${done ? '0' : '1'}"><button${done ? ' class="quiet"' : ''} type="submit">${done ? 'Reopen' : 'Mark as handled'}</button></form>
      <details><summary>Delete</summary><form method="post" action="/inbox/delete">${hidden}<button class="danger" type="submit">Delete for good</button></form></details>
    </div>
  </article>`;
}

/**
 * The inbox page. o: { rows, counts, form, show, limit, where }
 * form: '' or a form key; show: 'open' (not yet handled) or 'all'.
 */
export function inboxPage(o) {
  const { rows, counts, form, show } = o;
  const openAll = Object.values(counts).reduce((n, c) => n + c.open, 0);
  const tab = (key, label, n) => `<li><a href="${esc(query({ form: key, show: show === 'all' ? 'all' : '' }))}"${form === key ? ' aria-current="page"' : ''}>${esc(label)}${n ? ` <b>${n}</b>` : ''}</a></li>`;
  const tabs = [tab('', 'Everything', openAll), ...Object.entries(FORMS).map(([k, f]) => tab(k, f.plural, counts[k] ? counts[k].open : 0))].join('\n      ');
  const back = query({ form, show: show === 'all' ? 'all' : '' });
  const last = rows.length ? rows[rows.length - 1].id : 0;
  const more = rows.length === o.limit ? `<p class="more"><a href="${esc(query({ form, show: show === 'all' ? 'all' : '', before: String(last) }))}">Older messages</a></p>` : '';
  const list = rows.length
    ? rows.map((r) => item(r, back)).join('\n')
    : `<p class="empty">${show === 'all' ? 'Nothing has been sent yet.' : 'Nothing is waiting. Every message has been handled.'}</p>`;
  return shell('Derma City inbox', `<header>
  <div class="wrap">
    <h1>Derma City inbox</h1>
    <p class="sub">What visitors sent through the website’s forms. Times are Riyadh time.</p>
    <ul class="tabs">
      ${tabs}
    </ul>
  </div>
</header>
<main class="wrap">
  <div class="bar">
    <span>${show === 'all' ? `Showing handled and waiting messages. <a href="${esc(query({ form }))}">Show only waiting</a>` : `Showing messages that are waiting. <a href="${esc(query({ form, show: 'all' }))}">Show handled too</a>`}</span>
    <a href="/inbox/export.csv">Download everything as a spreadsheet (CSV)</a>
  </div>
${list}
  ${more}
</main>`);
}

/** A plain page for the inbox's own messages (no database, a failed action). */
export function inboxNote(title, text) {
  return shell(title, `<main class="wrap"><h1 style="margin-top:48px">${esc(title)}</h1><p class="note">${esc(text)}</p><p><a href="/inbox">Back to the inbox</a></p></main>`);
}

/** Everything as CSV, for Excel. A cell that starts like a formula gets a leading apostrophe, so Excel shows it as text. */
export function toCsv(rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = ['id', 'received (UTC)', 'form', 'status', 'handled (UTC)', 'sent from', ...ALL_FIELDS];
  const lines = rows.map((r) => [r.id, r.created_at, FORMS[r.form] ? FORMS[r.form].label : r.form, r.handled_at ? 'handled' : 'waiting', r.handled_at || '', r.page, ...ALL_FIELDS.map((k) => r.data[k] ?? '')].map(cell).join(','));
  return `﻿${[head.map(cell).join(','), ...lines].join('\r\n')}\r\n`;
}
