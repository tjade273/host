#!/usr/bin/env node
import { parseArgs } from 'node:util';
import path from 'node:path';
import process from 'node:process';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    content: { type: 'string', default: 'content' },
    out: { type: 'string', default: 'dist' },
    port: { type: 'string', default: '3000' },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

const command = positionals[0];

if (values.help || !command || !['build', 'serve'].includes(command)) {
  console.log(`host — static long-form article generator

Usage:
  host build [--content <dir>] [--out <dir>]
  host serve [--content <dir>] [--out <dir>] [--port <n>]

Options:
  --content   content directory (default: content)
  --out       output directory (default: dist)
  --port      dev server port (default: 3000)
`);
  process.exit(values.help ? 0 : 1);
}

const opts = {
  contentDir: path.resolve(values.content),
  outDir: path.resolve(values.out),
  themeDir: path.resolve(import.meta.dirname, '../theme'),
  port: Number(values.port),
};

if (command === 'build') {
  const { build } = await import('../src/build.js');
  const ok = await build(opts);
  process.exit(ok ? 0 : 1);
} else {
  const { serve } = await import('../src/serve.js');
  await serve(opts);
}
