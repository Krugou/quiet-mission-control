import { defineConfig, type Plugin } from 'vite';

/**
 * Lively's CefSharp player can load wallpapers from file://, where module
 * scripts are blocked by CORS. Emit one classic deferred script instead.
 */
function classicScript(): Plugin {
  return {
    name: 'classic-script',
    enforce: 'post',
    apply: 'build',
    transformIndexHtml: (html) =>
      html
        .replace(/<script type="module" crossorigin/g, '<script defer')
        .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"'),
  };
}

export default defineConfig({
  // Relative, so the same build works on GitHub Pages and inside the Lively package.
  base: './',
  build: {
    target: 'chrome100',
    modulePreload: false,
    // With an IIFE bundle Vite would otherwise inject the CSS from JS, causing an unstyled flash.
    cssCodeSplit: false,
    rollupOptions: { output: { format: 'iife' } },
  },
  plugins: [classicScript()],
});
