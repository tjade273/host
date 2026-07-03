import { visit } from 'unist-util-visit';
import { h } from 'hastscript';

const isElement = (node, tagName) => node?.type === 'element' && node.tagName === tagName;

// Paragraphs whose sole child is an <img> (optionally wrapped in an <a>)
// become <figure><img></figure>; the markdown title, if present, becomes the
// <figcaption> while alt stays on the image for accessibility:
//   ![alt text](waveform.svg "The caption")
export default function rehypeFigures() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (!parent || !isElement(node, 'p')) return;
      const children = node.children.filter(
        (c) => !(c.type === 'text' && c.value.trim() === ''),
      );
      if (children.length !== 1) return;
      const [child] = children;
      const img = isElement(child, 'img')
        ? child
        : isElement(child, 'a') &&
            child.children.filter((c) => !(c.type === 'text' && c.value.trim() === ''))
              .length === 1 &&
            isElement(child.children.find((c) => c.type === 'element'), 'img')
          ? child.children.find((c) => c.type === 'element')
          : null;
      if (!img) return;

      const caption = img.properties.title;
      delete img.properties.title;
      const figure = h('figure', [
        child,
        ...(caption ? [h('figcaption', caption)] : []),
      ]);
      parent.children[index] = figure;
    });
  };
}
