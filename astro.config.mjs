import { defineConfig } from 'astro/config';

function rehypeLegacyImages() {
  return function transform(tree) {
    function walk(node) {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'element' && node.tagName === 'img') {
        node.properties = node.properties || {};
        node.properties.referrerPolicy = 'no-referrer';
        node.properties.loading = 'lazy';
        node.properties.decoding = 'async';
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) walk(child);
      }
    }
    walk(tree);
  };
}

export default defineConfig({
  site: 'https://michaelooo.github.io',
  output: 'static',
  trailingSlash: 'ignore',
  markdown: {
    shikiConfig: {
      theme: 'github-light',
      wrap: true,
    },
    rehypePlugins: [rehypeLegacyImages],
  },
});
