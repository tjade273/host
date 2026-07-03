import http from 'node:http';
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

export async function serve(opts) {
  const { outDir, contentDir, themeDir, port } = opts;
  await build(opts);

  const clients = new Set();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname === '/__reload') {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-store',
        connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }

    let filePath = path.join(outDir, decodeURIComponent(url.pathname));
    if (!filePath.startsWith(outDir)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    try {
      const stat = await fs.stat(filePath).catch(() => null);
      if (stat?.isDirectory()) filePath = path.join(filePath, 'index.html');
      let body = await fs.readFile(filePath);
      const ext = path.extname(filePath);
      // The live-reload script is injected at serve time only — built files
      // in dist/ stay clean.
      if (ext === '.html') {
        body = Buffer.from(
          body.toString('utf8').replace('</body>', `${RELOAD_SNIPPET}\n</body>`),
        );
      }
      res.writeHead(200, {
        'content-type': TYPES[ext] ?? 'application/octet-stream',
        'cache-control': 'no-store',
      });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><meta charset="utf-8"><title>404</title><p>Not found: ${url.pathname}${RELOAD_SNIPPET}`);
    }
  });

  const heartbeat = setInterval(() => {
    for (const res of clients) res.write(': ping\n\n');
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
      for (const res of clients) res.write('data: reload\n\n');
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

  server.listen(port, () => {
    console.log(`\nServing ${path.relative(process.cwd(), outDir) || '.'}/ at http://localhost:${port}/ (live reload on)\n`);
  });
  return server;
}
