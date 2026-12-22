/**
 * Image optimization & server-authenticated upload utility.
 * Preserves PNG alpha transparency and requires a valid owner Bearer session
 * for persistent upload and reset operations.
 */
import { apiUrl } from './api.ts';

/**
 * Compress and resize an image in the browser while preserving transparency
 * for PNG/WebP images.
 */
export function compressImage(file: File, maxDimension = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = (e) => {
      const sourceDataUrl = e.target?.result;
      if (typeof sourceDataUrl !== 'string') {
        reject(new Error('Invalid image content.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Invalid or corrupted image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve(sourceDataUrl);
          return;
        }

        // Preserve transparent alpha channel for PNG/WebP portraits
        ctx.clearRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const targetMime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        const dataUrl =
          targetMime === 'image/jpeg'
            ? canvas.toDataURL('image/jpeg', 0.88)
            : canvas.toDataURL('image/png');
        resolve(dataUrl);
      };
      img.src = sourceDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Upload the profile photo to the authenticated backend storage endpoint.
 */
export async function saveProfilePhoto(
  dataUrl: string,
  sessionToken: string
): Promise<{ success: boolean; storage: string; updatedAt?: string }> {
  if (!sessionToken) {
    throw new Error('Owner sign-in is required to update the profile photo.');
  }

  const res = await fetch(apiUrl('/api/upload-profile'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({ imageBase64: dataUrl }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Upload failed (HTTP ${res.status}).`);
  }

  return {
    success: true,
    storage: typeof data.storage === 'string' ? data.storage : 'server',
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
  };
}

/**
 * Reset the server-stored profile photo back to the bundled portfolio asset.
 */
export async function resetProfilePhoto(sessionToken: string): Promise<void> {
  if (!sessionToken) {
    throw new Error('Owner sign-in is required to reset the profile photo.');
  }

  const res = await fetch(apiUrl('/api/upload-profile/reset'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sessionToken}`,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Reset failed (HTTP ${res.status}).`);
  }
}

/**
 * Fetch the authoritative profile photo from the backend API.
 * Returns null cleanly when static-only hosting or offline.
 */
export async function fetchServerProfilePhoto(): Promise<string | null> {
  try {
    const res = await fetch(apiUrl('/api/upload-profile'));
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.image === 'string' && data.image.startsWith('data:image/')
      ? data.image
      : null;
  } catch {
    return null;
  }
}
