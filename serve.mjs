// Builds the site, serves it at http://localhost:8080 and opens it in the browser.
// Run "node serve.mjs", or double-click "Preview site.bat". Nothing is cached, so a reload always shows the latest build.
//
// This is the same server that runs on Render (server/app.mjs), in preview mode: the forms save to a file on this
// computer (.data/preview.db) and the inbox at /inbox opens with the password "preview".
// To try it against the real Turso database instead, put the two TURSO_ values in a file named .env and run:
//   node --env-file=.env serve.mjs
import http from 'node:http';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createApp } from './server/app.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

await import('./build.mjs');

const app = await createApp({ root: ROOT, dev: true, env: process.env });
const server = http.createServer(app);

const open = !process.argv.includes('--no-open');
let port = Number(process.env.PORT) || 8080;
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && port < 8090) { port += 1; server.listen(port, '127.0.0.1'); } else throw e;
});
server.on('listening', () => {
  const url = `http://localhost:${port}/`;
  const forms = app.store.kind === 'turso' ? `saved to Turso (${app.store.where})` : app.store.kind === 'local' ? `saved on this computer (${app.store.where})` : 'off (this needs Node.js 22 or newer)';
  console.log(`\nDerma City preview: ${url}\nForms: ${forms}\nInbox: ${url}inbox  (any name, password "${app.inboxPassword}")\nKeep this window open while you look at the site. Close it to stop.\n`);
  if (open) exec(process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`);
});
server.listen(port, '127.0.0.1');
