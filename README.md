# host

A static generator for elegant long-form articles, in the tradition of
[gwern.net](https://gwern.net) and the Atlantic's rendering of David Foster
Wallace's ["Host"](https://www.theatlantic.com/magazine/archive/2005/04/host/303812/).

Its signature feature is **hybrid sidenotes**: on wide screens, notes sit in
the right margin beside the sentence that references them; on narrow screens
they collapse into numbered markers that expand *in place* when tapped. The
mechanism is pure CSS (a hidden checkbox), so everything works with
JavaScript disabled.

Everything renders at build time — LaTeX (KaTeX), syntax highlighting
(Shiki, with automatic light/dark themes), figures — so the output is plain
HTML and CSS with zero required client JavaScript.

## Usage

```sh
npm install
npm run build          # content/ → dist/
npm run dev            # build, serve at :3000, rebuild + reload on change
```

Or directly: `node bin/host.js build|serve [--content <dir>] [--out <dir>] [--port <n>]`.

## Writing

Articles are Markdown files under `content/`. Either layout works:

```
content/my-article.md                 → dist/my-article/index.html
content/my-article/index.md           → dist/my-article/index.html
content/my-article/photo.jpg          → copied next to the HTML
```

Files colocated with an `index.md` are copied to the output, so relative
image paths work unchanged.

Each article starts with YAML frontmatter:

```markdown
---
title: The Art of the Margin        # required
subtitle: An optional deck line
date: 2026-07-03
description: Used for the meta description tag.
---
```

### Sidenotes

Sidenotes are ordinary Markdown footnotes — the source stays portable and
renders as regular footnotes anywhere else:

```markdown
The margin is the best seat in the house.[^why]

[^why]: Close to the action, with room to whisper.
```

Definitions may sit directly below the paragraph that references them.
Notes can contain emphasis, links, inline code, math, multiple paragraphs,
even fenced code blocks (indent continuation blocks by four spaces, per
standard footnote syntax). Referencing the same note twice is fine.
Block elements inside notes are automatically rewritten to valid inline
markup; exotic content (tables, headings) triggers a build warning.

### Math, code, figures

- `$...$` and `$$...$$` are typeset by KaTeX **at build time**; the KaTeX CSS
  and fonts are copied into `dist/assets/katex/` (self-hosted, no CDN).
- Fenced code blocks are highlighted by Shiki at build time, with paired
  GitHub light/dark themes that follow `prefers-color-scheme`.
- An image alone in a paragraph becomes a `<figure>`; its Markdown *title*
  becomes the `<figcaption>`:

  ```markdown
  ![alt text](waveform.svg "Figure 1: the caption")
  ```

- GFM extras (tables, strikethrough, autolinks) and raw inline HTML work.

## Theme

`theme/main.css` holds typography, layout, and dark mode (CSS custom
properties + `prefers-color-scheme`). `theme/sidenotes.css` implements the
hybrid sidenote mechanism; the margin opens at the `72rem` breakpoint
(`--sn-width` / `--sn-gap` control the gutter). `theme/enhance.js` is
optional progressive enhancement: one-note-open-at-a-time on small screens,
hover pairing between marker and note on wide ones, and `#fn-<label>` deep
links.

## Layout of the generator

```
bin/host.js                    CLI (build | serve)
src/pipeline.js                unified pipeline: remark-parse → gfm → math →
                               rehype → raw → katex → shiki → figures → slug →
                               sidenotes → stringify
src/plugins/rehype-sidenotes.js  footnotes → margin/expandable notes
src/plugins/rehype-figures.js    lone images → figure/figcaption
src/build.js  src/assets.js    orchestration and asset copying
src/serve.js                   dev server (node:http + SSE live reload)
```
