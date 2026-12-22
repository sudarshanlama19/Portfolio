import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function injectSiteUrlMeta(): Plugin {
  return {
    name: 'inject-site-url-meta',
    transformIndexHtml(html) {
      const raw = (process.env.VITE_SITE_URL || process.env.SITE_URL || '').trim();
      if (!raw) return html;
      try {
        const parsed = new URL(raw);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return html;
        const origin = parsed.toString().replace(/\/+$/, '');
        const tags = [
          `<link rel="canonical" href="${origin}/" />`,
          `<meta property="og:url" content="${origin}/" />`,
        ].join('\n    ');
        return html.replace('</head>', `    ${tags}\n  </head>`);
      } catch {
        return html;
      }
    },
  };
}

export default defineConfig(() => {
  return {
    base: process.env.BASE_PATH || './',
    plugins: [react(), tailwindcss(), injectSiteUrlMeta()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
