---
title: The Art of the Margin
subtitle: On sidenotes, and why the edge of the page is the best seat in the house
date: 2026-07-03
description: A demonstration article for the host generator — sidenotes, math, code, and figures.
---

There is a long tradition, in print, of writing in the margins. Fermat scribbled his most famous claim in one.[^fermat] Medieval scribes filled the edges of manuscripts with corrections, jokes, and complaints about the cold. The margin is where a text talks to itself — close enough to the body to be part of the reading, far enough away that you can ignore it entirely.

[^fermat]: "I have discovered a truly marvelous proof of this, which this margin is too narrow to contain." The margin you are reading right now is, we hope, wide enough for most purposes.

The web mostly lost this. Footnotes became endnotes: a numbered link that teleports you to the bottom of the page, and a `↩` that teleports you back, your place in the paragraph long gone.[^teleport] The better answer — used beautifully by Edward Tufte in print and by gwern.net online — is the *sidenote*: the annotation sits beside the sentence that spawned it, visible in the same glance.[^tufte]

[^teleport]: Usability researchers call this a "pogo-sticking" pattern, and readers mostly just don't click.

[^tufte]: Tufte credits the practice to his own books' typography; see **[Tufte CSS](https://edwardtufte.github.io/tufte-css/)** for a well-known web homage. The float-based technique this page uses descends from it.

On a wide screen, the notes on this page sit in the right margin, aligned with their reference marks. Make the window narrow — or read this on a phone — and they fold away into the small numbered markers themselves: tap one and the note unfolds *inside* the paragraph, the way the Atlantic's famous rendering of David Foster Wallace's "Host" handled his nested asides.[^host] Everything is plain HTML and CSS; no JavaScript is required to read anything.[^nojs]

[^host]: "Host" (April 2005) used color-coded, click-to-expand boxes to render DFW's footnotes-within-footnotes. This system stops one level short: a note inside a note is flattened, with a build warning, because there is a limit to how much recursion a margin should be asked to hold.

[^nojs]: The expand-and-collapse trick is a checkbox: the marker is a `<label>`, the note is the checkbox's sibling, and `.sn-toggle:checked + .sidenote { display: block }` does the rest. A small script adds niceties — one note open at a time, tap-outside-to-close — but it is decoration, not load-bearing.

## Notes can hold almost anything

A note is written as an ordinary Markdown footnote, so it can carry emphasis, links, and inline code — and richer cargo too. It can hold mathematics: the marginal cost of rendering is zero at read time, since every formula on this page was typeset to static HTML during the build.[^mathnote] It can hold code, highlighted at build time by the same machinery as the big blocks below.[^codenote] It can even run to several paragraphs, though restraint is a virtue the margin teaches quickly.[^long]

[^mathnote]: For instance, the note you are reading contains $e^{i\pi} + 1 = 0$, rendered by KaTeX at build time — no scripts, no layout shift, just spans and self-hosted fonts.

[^codenote]: A one-liner, colorized by Shiki:

    ```js
    const notes = [...document.querySelectorAll('.sidenote')].length;
    ```

[^long]: This is the long note. It has more than one paragraph.

    Which is occasionally necessary: some digressions have internal structure, and a second paragraph is more honest than a semicolon doing the work of a section break. The generator demotes each paragraph to a display-styled span so the HTML stays valid inside the surrounding prose.

## Mathematics in the body

Inline math flows with the text, as in the identity $e^{i\pi} + 1 = 0$, and display math gets its own line:

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

The Gaussian integral above is the classic party trick of squaring-and-switching-to-polar-coordinates; the sorting bound $O(n \log n)$ shows up inline just as comfortably.

## Code in the body

Fenced blocks are highlighted during the build — view source and you will find no highlighting script, only spans:

```js
export function marginWidth(viewport) {
  // The gutter opens only when there's room for prose *and* notes.
  const column = 42 * 16;
  const gutter = (16 + 3) * 16;
  return viewport >= 72 * 16 ? gutter : 0;
}
```

And a second language, for good measure:

```python
def fold(notes, width):
    """Collapse margin notes when the page gets narrow."""
    return [n.inline() if width < 72 else n.margin() for n in notes]
```

## Figures

An image whose Markdown carries a title becomes a proper figure, caption and all, with its file copied from right beside the article source:

![A stylized waveform drawn as vertical bars of varying height](waveform.svg "Figure 1: A waveform, hand-drawn in SVG and colocated with this article's Markdown file.")

## Density, and a stress test

Sometimes several notes crowd one passage — a first,[^dense-a] a second,[^dense-b] and a third[^dense-c] within a single sentence — and the margin must queue them politely, each clearing the one before. And a note that earns a second citation, like the Tufte note from the opening section, simply appears again where it is needed.[^tufte]

[^dense-a]: First of three neighbors.

[^dense-b]: Second of three; on a wide screen I stack below my sibling rather than overlap it.

[^dense-c]: Third of three, possibly drifting a bit below my marker — the price of doing this with no JavaScript at all.

The margin, in other words, is not a footnote graveyard. It is the best seat in the house: close to the action, with room to whisper.
