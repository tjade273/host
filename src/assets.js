import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Theme CSS/JS and self-hosted KaTeX go to dist/assets/. The KaTeX CSS
// references fonts via relative url(fonts/...), so the fonts directory must
// stay adjacent to katex.min.css.
export async function copySiteAssets({ outDir, themeDir }) {
  const assetsDir = path.join(outDir, 'assets');
  await fs.mkdir(assetsDir, { recursive: true });

  for (const entry of await fs.readdir(themeDir)) {
    await fs.copyFile(path.join(themeDir, entry), path.join(assetsDir, entry));
  }

  const katexDist = path.dirname(require.resolve('katex/dist/katex.min.css'));
  const katexOut = path.join(assetsDir, 'katex');
  await fs.mkdir(katexOut, { recursive: true });
  await fs.copyFile(path.join(katexDist, 'katex.min.css'), path.join(katexOut, 'katex.min.css'));
  await fs.cp(path.join(katexDist, 'fonts'), path.join(katexOut, 'fonts'), { recursive: true });
}

// Every non-markdown file colocated with an article is copied verbatim next
// to its index.html, so relative image paths in markdown work unchanged.
export async function copyArticleAssets(articleSrcDir, articleOutDir) {
  const entries = await fs.readdir(articleSrcDir, { withFileTypes: true });
  for (const entry of entries) {
    const src = path.join(articleSrcDir, entry.name);
    const dest = path.join(articleOutDir, entry.name);
    if (entry.isDirectory()) {
      await fs.cp(src, dest, { recursive: true });
    } else if (!entry.name.endsWith('.md')) {
      await fs.mkdir(articleOutDir, { recursive: true });
      await fs.copyFile(src, dest);
    }
  }
}
