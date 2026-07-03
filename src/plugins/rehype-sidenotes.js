import { visit, SKIP } from 'unist-util-visit';
import { h } from 'hastscript';

// Transforms remark-gfm footnotes into hybrid sidenotes:
//
//   <label for="sn-fnref-x" class="sn-label"><sup class="sn-ref" id="fnref-x">3</sup></label>
//   <input type="checkbox" id="sn-fnref-x" class="sn-toggle" aria-label="Show note 3">
//   <span class="sidenote" id="fn-x" role="note"><sup class="sn-number">3</sup> ...body...</span>
//
// The three nodes are spliced as adjacent siblings in place of the footnote
// reference; the CSS relies on `input + .sidenote` adjacency. The trailing
// footnotes <section> is removed. Runs last in the pipeline so note bodies
// already contain final KaTeX/Shiki markup.

const isElement = (node, tagName) =>
  node?.type === 'element' && (tagName === undefined || node.tagName === tagName);

const isBlank = (node) => node.type === 'text' && node.value.trim() === '';

// A <span> may only contain phrasing content. Block elements inside note
// bodies are demoted to display-styled spans; a raw <p> inside the note span
// would make the HTML parser close the *enclosing* article paragraph.
const DEMOTIONS = {
  p: 'sn-p',
  pre: 'sn-pre',
  ul: 'sn-list',
  ol: 'sn-list sn-list-ordered',
  li: 'sn-li',
  blockquote: 'sn-quote',
};

function demoteBlocks(nodes, file, noteLabel, quiet = false) {
  for (const node of nodes) {
    if (!isElement(node)) {
      // e.g. the nested `root` node Shiki splices in place of a code block
      if (node.children) demoteBlocks(node.children, file, noteLabel, quiet);
      continue;
    }
    let className = DEMOTIONS[node.tagName];
    let exotic = false;
    if (className === undefined && /^(div|h[1-6]|table|thead|tbody|tr|th|td|hr|figure|figcaption|section)$/.test(node.tagName)) {
      className = 'sn-block';
      exotic = true;
      if (!quiet) {
        file.message(
          `Note [^${noteLabel}] contains a <${node.tagName}>, demoted to an inline-block span; consider simpler note content`,
        );
      }
    }
    if (className !== undefined) {
      // Shiki emits `class` (a string) instead of hast's `className` array.
      const existing = node.properties.className ?? node.properties.class;
      const classes = Array.isArray(existing)
        ? existing
        : typeof existing === 'string'
          ? existing.split(/\s+/)
          : [];
      delete node.properties.class;
      node.tagName = 'span';
      node.properties.className = [...classes, ...className.split(' ')];
    }
    // Children of an already-reported exotic block demote without re-warning.
    if (node.children) demoteBlocks(node.children, file, noteLabel, quiet || exotic);
  }
  return nodes;
}

function cloneNode(node) {
  return structuredClone(node);
}

// Strip ids inside cloned note bodies (heading slugs, KaTeX ids, ...) so
// duplicate references never produce duplicate-id documents.
function stripIds(nodes) {
  for (const node of nodes) {
    if (isElement(node) && node.properties) delete node.properties.id;
    if (node.children) stripIds(node.children);
  }
}

// Footnote refs nested inside another note's body can't work once the
// footnote section is gone; flatten them to a plain superscript number.
function flattenNestedRefs(nodes, file, noteLabel) {
  for (const node of nodes) {
    if (isElement(node, 'sup') && node.children?.length === 1) {
      const a = node.children[0];
      if (isElement(a, 'a') && a.properties.dataFootnoteRef !== undefined) {
        node.children = a.children;
        node.properties = {};
        file.message(`Nested footnote reference inside note [^${noteLabel}] is not supported; rendered as plain text`);
        continue;
      }
    }
    if (node.children) flattenNestedRefs(node.children, file, noteLabel);
  }
}

function extractDefinitions(tree, file) {
  const definitions = new Map();
  visit(tree, 'element', (node, index, parent) => {
    if (node.tagName !== 'section' || node.properties.dataFootnotes === undefined) return;
    visit(node, 'element', (li) => {
      if (li.tagName !== 'li' || !li.properties.id) return;
      // Drop the "back to reference" arrows; they make no sense in a sidenote.
      visit(li, 'element', (el, i, p) => {
        if (el.tagName === 'a' && el.properties.dataFootnoteBackref !== undefined) {
          const prev = p.children[i - 1];
          if (prev && isBlank(prev)) p.children.splice(i - 1, 2);
          else p.children.splice(i, 1);
          return [SKIP, i - 1 < 0 ? 0 : i - 1];
        }
      });
      definitions.set(li.properties.id, li.children);
    });
    parent.children.splice(index, 1);
    return [SKIP, index];
  });
  return definitions;
}

export default function rehypeSidenotes() {
  return (tree, file) => {
    const definitions = extractDefinitions(tree, file);
    if (definitions.size === 0) return;

    const referenced = new Set();
    const refs = [];
    visit(tree, 'element', (node, index, parent) => {
      if (
        node.tagName === 'sup' &&
        node.children.length === 1 &&
        isElement(node.children[0], 'a') &&
        node.children[0].properties.dataFootnoteRef !== undefined
      ) {
        refs.push({ sup: node, parent });
      }
    });

    for (const { sup, parent } of refs) {
      const anchor = sup.children[0];
      const defId = String(anchor.properties.href ?? '').replace(/^#/, '');
      const refId = anchor.properties.id ?? `fnref-${defId}`;
      const number = anchor.children
        .filter((c) => c.type === 'text')
        .map((c) => c.value)
        .join('') || '?';
      const label = defId.replace(/^fn-/, '');
      const definition = definitions.get(defId);
      if (!definition) {
        file.message(`Footnote reference [^${label}] has no definition; leaving as-is`);
        continue;
      }
      const firstUse = !referenced.has(defId);
      referenced.add(defId);

      let body = definition.map(cloneNode);
      stripIds(body);
      flattenNestedRefs(body, file, label);
      // The first paragraph runs inline after the note number (so the number
      // never sits alone on its own line); any remaining blocks are demoted.
      const solid = body.filter((n) => !isBlank(n));
      if (solid.length === 1 && isElement(solid[0], 'p')) {
        body = solid[0].children;
      } else {
        if (isElement(solid[0], 'p')) {
          const first = solid[0];
          body.splice(body.indexOf(first), 1, ...first.children);
        }
        demoteBlocks(body, file, label);
      }

      const replacement = [
        h('label', { htmlFor: `sn-${refId}`, className: ['sn-label'] }, [
          h('sup', { className: ['sn-ref'], id: refId }, number),
        ]),
        h('input', {
          type: 'checkbox',
          id: `sn-${refId}`,
          className: ['sn-toggle'],
          ariaLabel: `Show note ${number}`,
        }),
        h(
          'span',
          { className: ['sidenote'], ...(firstUse ? { id: defId } : {}), role: 'note' },
          [h('sup', { className: ['sn-number'] }, number), ' ', ...body],
        ),
      ];
      const index = parent.children.indexOf(sup);
      parent.children.splice(index, 1, ...replacement);
    }
  };
}

// Unreferenced definitions and undefined references never survive remark-gfm
// (they're dropped / left as literal text before the HTML stage), so they
// have to be caught on the markdown syntax tree.
export function remarkNoteWarnings() {
  return (tree, file) => {
    const defined = new Set();
    const used = new Set();
    visit(tree, ['footnoteDefinition', 'footnoteReference'], (node) => {
      (node.type === 'footnoteDefinition' ? defined : used).add(node.identifier);
    });
    for (const id of defined) {
      if (!used.has(id)) file.message(`Footnote definition [^${id}] is never referenced`);
    }
    for (const id of used) {
      if (!defined.has(id)) file.message(`Footnote reference [^${id}] has no definition; it will render as literal text`);
    }
  };
}
