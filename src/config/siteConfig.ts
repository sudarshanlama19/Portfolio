/**
 * Centralized site & environment configuration.
 * All public values are read from Vite env vars (VITE_*).
 * Never place secrets or private API keys in this file.
 */

function stripTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function normalizeHttpUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return stripTrailingSlash(parsed.toString());
    }
  } catch {
    // Ignore invalid URL strings so UI never renders broken links
  }
  return '';
}

const envSiteUrl = normalizeHttpUrl(import.meta.env.VITE_SITE_URL as string | undefined);
export const SITE_URL: string =
  envSiteUrl || (typeof window !== 'undefined' ? stripTrailingSlash(window.location.origin) : '');

export const API_BASE_URL: string = normalizeHttpUrl(
  import.meta.env.VITE_API_BASE_URL as string | undefined
);

/**
 * Live URL for GameHub Arcade.
 * Configure via VITE_GAMEHUB_URL in your hosting environment.
 */
export const GAMEHUB_URL: string = normalizeHttpUrl(
  import.meta.env.VITE_GAMEHUB_URL as string | undefined
);

/**
 * Resolve a static asset path relative to Vite's configured BASE_URL
 * so images work both at domain root (/) and on subpaths (/repo/).
 */
export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}
