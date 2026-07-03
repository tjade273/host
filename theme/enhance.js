// Progressive enhancement for sidenotes. Everything functional works
// without this file; it only adds niceties.
(() => {
  const toggles = [...document.querySelectorAll('.sn-toggle')];
  if (toggles.length === 0) return;

  const wide = matchMedia('(min-width: 72rem)');

  // Narrow: one note open at a time, and a tap outside an open note closes it.
  document.addEventListener('change', (e) => {
    if (!e.target.classList.contains('sn-toggle') || !e.target.checked) return;
    for (const t of toggles) if (t !== e.target) t.checked = false;
  });
  document.addEventListener('click', (e) => {
    if (wide.matches) return;
    if (e.target.closest('.sidenote, .sn-label, .sn-toggle')) return;
    for (const t of toggles) t.checked = false;
  });

  // Wide: hovering a marker highlights its note, and vice versa.
  for (const toggle of toggles) {
    const label = toggle.previousElementSibling;
    const note = toggle.nextElementSibling;
    if (!label || !note) continue;
    const pair = [label, note];
    for (const el of pair) {
      el.addEventListener('mouseenter', () => {
        if (wide.matches) pair.forEach((p) => p.classList.add('sn-hot'));
      });
      el.addEventListener('mouseleave', () =>
        pair.forEach((p) => p.classList.remove('sn-hot')),
      );
    }
  }

  // Deep links: #fn-x opens the corresponding note on narrow screens.
  const openFromHash = () => {
    if (!location.hash) return;
    const note = document.querySelector(
      `.sidenote[id="${CSS.escape(location.hash.slice(1))}"]`,
    );
    const toggle = note?.previousElementSibling;
    if (toggle?.classList.contains('sn-toggle')) {
      toggle.checked = true;
      note.scrollIntoView({ block: 'center' });
    }
  };
  openFromHash();
  addEventListener('hashchange', openFromHash);
})();
