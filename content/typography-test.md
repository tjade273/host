---
title: Typography Test
subtitle: The kitchen sink, for regression-checking the theme
date: 2026-07-03
description: Headings, lists, tables, blockquotes, and links — light and dark.
---

This page exists to eyeball the theme. Read it in both light and dark mode; nothing here should look cramped, clipped, or unstyled.

## Second-level heading

Body text with **bold**, *italic*, ***bold italic***, `inline code`, a [link to nowhere in particular](https://example.com), and some ~~struck-through~~ text. A long paragraph follows to check measure and rhythm: the quick brown fox jumps over the lazy dog, then does it again, and again, until the line wraps at a comfortable sixty-five characters or so and the reader's eye can find the start of the next line without effort.

### Third-level heading

An unordered list:

- The first item, short
- The second item, which runs a little longer so that it wraps onto a second line and we can check the hanging indent
- A third item with `code` in it

And an ordered one:

1. Collect footnotes
2. Transform them into sidenotes
3. There is no step three

#### Fourth-level heading

> A blockquote should read as an aside — quieter than body text, set off by a rule, comfortable across multiple lines if the quotation demands it.

A table:

| Feature    | Mechanism           | Client JS |
| ---------- | ------------------- | --------- |
| Sidenotes  | Checkbox + float    | Optional  |
| Math       | Build-time KaTeX    | None      |
| Code       | Build-time Shiki    | None      |
| Figures    | Rehype transform    | None      |

A horizontal rule:

---

And a closing paragraph dense with links: [one](https://example.com/1), [two](https://example.com/2), [three](https://example.com/3), [four](https://example.com/4) — checking that underlines, hover states, and accent colors hold up when links crowd together.
