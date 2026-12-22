import { API_BASE_URL } from '../config/siteConfig.ts';

/**
 * Builds a backend API endpoint URL.
 * Uses same-origin relative paths when VITE_API_BASE_URL is unset,
 * or points at a separate hosted backend origin when configured.
 */
export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${cleanPath}` : cleanPath;
}
