import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function normalizeBasePath(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === './') return './';
  if (trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function injectSiteUrlMeta(): Plugin {
  return {
    name: 'inject-site-url-meta',
    transformIndexHtml(html) {
      const candidates = [process.env.VITE_SITE_URL, process.env.SITE_URL];
      for (const entry of candidates) {
        const raw = (entry || '').trim();
        if (!raw) continue;
        try {
          const parsed = new URL(raw);
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
          const origin = parsed.toString().replace(/\/+$/, '');
          const tags = [
            `<link rel="canonical" href="${origin}/" />`,
            `<meta property="og:url" content="${origin}/" />`,
          ].join('\n    ');
          return html.replace('</head>', `    ${tags}\n  </head>`);
        } catch {
          // Skip invalid placeholder env values
        }
      }
      return html;
    },
  };
}

export default defineConfig(() => {
  return {
    base: normalizeBasePath(process.env.BASE_PATH),
    plugins: [react(), tailwindcss(), injectSiteUrlMeta()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      emptyOutDir: true,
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
