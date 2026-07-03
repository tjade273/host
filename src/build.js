import fs from 'node:fs/promises';
import path from 'node:path';
import { VFile } from 'vfile';
import { matter } from 'vfile-matter';
import { getProcessor } from './pipeline.js';
import { renderPage } from './template.js';
import { copySiteAssets, copyArticleAssets } from './assets.js';

// content/foo.md and content/foo/index.md both map to dist/foo/index.html.
export async function findArticles(contentDir) {
  const articles = [];
  async function walk(dir, slugParts) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full, [...slugParts, entry.name]);
      } else if (entry.name.endsWith('.md')) {
        const slug =
          entry.name === 'index.md'
            ? slugParts.join('/')
            : [...slugParts, entry.name.slice(0, -3)].join('/');
        articles.push({ file: full, slug, dir: entry.name === 'index.md' ? dir : null });
      }
    }
  }
  await walk(contentDir, []);
  return articles;
}

export async function buildArticle({ file, slug, dir }, { outDir }) {
  const processor = await getProcessor();
  const vfile = new VFile({ path: file, value: await fs.readFile(file, 'utf8') });
  matter(vfile, { strip: true });
  const meta = vfile.data.matter ?? {};
  if (!meta.title) {
    throw new Error(`${file}: frontmatter must include a title`);
  }

  const result = await processor.process(vfile);
  const html = String(result);
  const page = renderPage({
    title: meta.title,
    subtitle: meta.subtitle,
    date: meta.date,
    description: meta.description,
    html,
    hasMath: html.includes('class="katex'),
  });

  const articleOutDir = path.join(outDir, slug);
  await fs.mkdir(articleOutDir, { recursive: true });
  await fs.writeFile(path.join(articleOutDir, 'index.html'), page);
  if (dir) await copyArticleAssets(dir, articleOutDir);

  for (const message of result.messages) {
    console.warn(`  warning: ${message.reason}`);
  }
  return { slug, warnings: result.messages.length };
}

export async function build(opts) {
  const { contentDir, outDir } = opts;
  const started = performance.now();
  let ok = true;

  await copySiteAssets(opts);
  const articles = await findArticles(contentDir);
  if (articles.length === 0) {
    console.warn(`No .md files found under ${contentDir}`);
  }
  for (const article of articles) {
    try {
      const { slug } = await buildArticle(article, opts);
      console.log(`  built /${slug}/`);
    } catch (err) {
      ok = false;
      console.error(`  error: ${article.file}: ${err.message}`);
    }
  }
  console.log(
    `${articles.length} article(s) in ${Math.round(performance.now() - started)}ms → ${path.relative(process.cwd(), outDir) || '.'}/`,
  );
  return ok;
}
