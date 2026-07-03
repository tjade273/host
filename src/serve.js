import fs from 'node:fs/promises';
import path from 'node:path';
import chokidar from 'chokidar';
import { build } from './build.js';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

const RELOAD_SNIPPET =
  `<script>new EventSource('/__reload').onmessage=()=>location.reload()</script>`;

const encoder = new TextEncoder();

// Push an SSE frame to one client, dropping it if the connection is gone.
function send(clients, controller, text) {
  try {
    controller.enqueue(encoder.encode(text));
  } catch {
    clients.delete(controller);
  }
}

export async function serve(opts) {
  const { outDir, contentDir, themeDir, port } = opts;
  await build(opts);

  const clients = new Set();

  const server = Bun.serve({
    port,
    // The live-reload SSE stream is held open indefinitely; Bun's default
    // 10s idle timeout would otherwise close it (and every keep-alive conn).
    idleTimeout: 0,
    async fetch(req) {
      const url = new URL(req.url);

      if (url.pathname === '/__reload') {
        let controller;
        const stream = new ReadableStream({
          start(c) {
            controller = c;
            c.enqueue(encoder.encode(': connected\n\n'));
            clients.add(c);
          },
          cancel() {
            clients.delete(controller);
          },
        });
        return new Response(stream, {
          headers: {
            'content-type': 'text/event-stream',
            'cache-control': 'no-store',
            connection: 'keep-alive',
          },
        });
      }

      let filePath = path.join(outDir, decodeURIComponent(url.pathname));
      if (!filePath.startsWith(outDir)) {
        return new Response('Forbidden', { status: 403 });
      }

      const stat = await fs.stat(filePath).catch(() => null);
      if (stat?.isDirectory()) filePath = path.join(filePath, 'index.html');
      const file = Bun.file(filePath);
      if (!(await file.exists())) {
        return new Response(
          `<!doctype html><meta charset="utf-8"><title>404</title><p>Not found: ${url.pathname}${RELOAD_SNIPPET}`,
          { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } },
        );
      }

      const ext = path.extname(filePath);
      // The live-reload script is injected at serve time only — built files
      // in dist/ stay clean.
      if (ext === '.html') {
        const body = (await file.text()).replace('</body>', `${RELOAD_SNIPPET}\n</body>`);
        return new Response(body, {
          headers: { 'content-type': TYPES[ext], 'cache-control': 'no-store' },
        });
      }
      return new Response(file, {
        headers: {
          'content-type': TYPES[ext] ?? 'application/octet-stream',
          'cache-control': 'no-store',
        },
      });
    },
  });

  const heartbeat = setInterval(() => {
    for (const c of clients) send(clients, c, ': ping\n\n');
  }, 30_000);
  heartbeat.unref();

  // Rebuild on change, then tell every connected page to reload. A full
  // rebuild is cheap (shared Shiki highlighter) and always correct, so we
  // don't bother diffing which article changed.
  let timer = null;
  let building = false;
  let dirty = false;
  const rebuild = async () => {
    if (building) {
      dirty = true;
      return;
    }
    building = true;
    try {
      await build(opts);
      for (const c of clients) send(clients, c, 'data: reload\n\n');
    } catch (err) {
      console.error(err);
    } finally {
      building = false;
      if (dirty) {
        dirty = false;
        rebuild();
      }
    }
  };

  chokidar
    .watch([contentDir, themeDir], { ignoreInitial: true })
    .on('all', (event, file) => {
      console.log(`  ${event}: ${path.relative(process.cwd(), file)}`);
      clearTimeout(timer);
      timer = setTimeout(rebuild, 100);
    });

  console.log(`\nServing ${path.relative(process.cwd(), outDir) || '.'}/ at http://localhost:${server.port}/ (live reload on)\n`);
  return server;
}
