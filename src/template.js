const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

function formatDate(date) {
  // Frontmatter dates arrive as Date (YAML timestamp) or string.
  const d = date instanceof Date ? date : new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return { iso: String(date), display: String(date) };
  return {
    iso: d.toISOString().slice(0, 10),
    display: d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

export function renderPage({ title, subtitle, date, description, html, hasMath }) {
  const dt = date ? formatDate(date) : null;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<link rel="stylesheet" href="/assets/main.css">
<link rel="stylesheet" href="/assets/sidenotes.css">
${hasMath ? '<link rel="stylesheet" href="/assets/katex/katex.min.css">\n' : ''}<script defer src="/assets/enhance.js"></script>
</head>
<body>
<article>
<header>
<h1>${esc(title)}</h1>
${subtitle ? `<p class="subtitle">${esc(subtitle)}</p>\n` : ''}${dt ? `<time datetime="${esc(dt.iso)}">${esc(dt.display)}</time>\n` : ''}</header>
${html}
</article>
</body>
</html>
`;
}
