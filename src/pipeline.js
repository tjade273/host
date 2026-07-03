import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import rehypeShiki from '@shikijs/rehype';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import rehypeFigures from './plugins/rehype-figures.js';
import rehypeSidenotes, { remarkNoteWarnings } from './plugins/rehype-sidenotes.js';

let processorPromise;

// Order is load-bearing: katex before shiki (shiki must never see math code
// blocks), sidenotes last so note bodies are spliced as fully rendered HTML.
export function getProcessor() {
  processorPromise ??= (async () => {
    const processor = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkNoteWarnings)
      .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: '' })
      .use(rehypeRaw)
      .use(rehypeKatex, { strict: false, throwOnError: false })
      .use(rehypeShiki, {
        themes: { light: 'github-light', dark: 'github-dark' },
        defaultColor: 'light',
        onError: 'warn',
      })
      .use(rehypeFigures)
      .use(rehypeSlug)
      .use(rehypeSidenotes)
      .use(rehypeStringify);
    // Shiki loads its highlighter lazily on first run; prime it once so
    // per-article renders (and dev-server rebuilds) stay fast.
    await processor.process('```js\n1\n```');
    return processor;
  })();
  return processorPromise;
}
