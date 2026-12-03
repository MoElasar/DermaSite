// The live server. Render runs this after "node build.mjs" (see render.yaml).
// It serves the built site, saves the forms to Turso and shows the team's inbox at /inbox.
//
//   TURSO_DATABASE_URL   libsql://<database>-<organisation>.turso.io
//   TURSO_AUTH_TOKEN     a database token from Turso
//   INBOX_PASSWORD       the password for /inbox (12 characters or more)
//   PORT                 set by Render
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './server/app.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
if (!fs.existsSync(path.join(ROOT, 'index.html'))) await import('./build.mjs');   // the pages are built if the build step was skipped

const app = await createApp({ root: ROOT, dev: false, env: process.env });
const server = http.createServer(app);
server.requestTimeout = 30_000;
server.headersTimeout = 15_000;

const port = Number(process.env.PORT) || 10000;
server.listen(port, '0.0.0.0', async () => {
  console.log(`Derma City site is listening on port ${port}`);
  if (app.store.kind === 'turso') {
    try { await app.store.check(); console.log(`Forms: saved to Turso (${app.store.where})`); } catch (e) { console.error(`Forms: Turso did not answer (${app.store.where}): ${e.message}`); }
  } else {
    console.error('Forms: OFF. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN, then redeploy.');
  }
  console.log(app.inboxOn ? 'Inbox: on at /inbox' : 'Inbox: OFF. Set INBOX_PASSWORD (12 characters or more), then redeploy.');
});

// Render sends SIGTERM before it replaces the server with a new deploy: finish what is in flight, then stop
process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 10_000).unref(); });
process.on('unhandledRejection', (e) => console.error('unhandled:', e));
