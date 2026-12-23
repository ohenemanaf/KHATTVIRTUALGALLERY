/**
 * Device-sized wallpaper exporter for KhattVirtualGallery.
 * Supports Phone (1290×2796), iPad (2048×2732), Desktop 4K (3840×2160), and
 * Square (2048×2048) exports in PNG, JPG, WebP, and lossless SVG.
 */

import type { ArtworkV1 } from '../contracts/artwork';
import { DEVICE_PRESETS, type DeviceId, type ExportFormat } from '../data/khattStudioData';

function extractSvgInner(svgMarkup: string): string {
  const match = svgMarkup.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return match ? match[1] : svgMarkup;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Wraps the square 1000×1000 SVG artwork onto an exact target device canvas
 * with full-bleed background fill and balanced golden-ratio framing.
 */
export function buildDeviceWallpaperSvg(
  svgMarkup: string,
  background: string,
  deviceId: DeviceId,
): string {
  const { width: W, height: H } = DEVICE_PRESETS[deviceId];
  const minDim = Math.min(W, H);
  // Fit comfortably inside portrait/landscape wall or lockscreen margins
  const scale = (deviceId === 'phone' ? minDim * 0.94 : minDim * 0.88) / 1000;
  const artSize = 1000 * scale;
  const tx = (W - artSize) / 2;
  // Slight upward shift on phone so typography sits cleanly above bottom controls
  const ty = deviceId === 'phone' ? (H - artSize) * 0.48 : (H - artSize) / 2;
  const inner = extractSvgInner(svgMarkup);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<rect width="${W}" height="${H}" fill="${background}"/>` +
    `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(6)})">${inner}</g>` +
    `</svg>`;
}

export async function exportWallpaper(
  artwork: Pick<ArtworkV1, 'slug' | 'svg' | 'palette'>,
  deviceId: DeviceId,
  format: ExportFormat,
): Promise<void> {
  const { width: W, height: H } = DEVICE_PRESETS[deviceId];
  const filename = `${artwork.slug}-${deviceId}.${format}`;
  const deviceSvg = buildDeviceWallpaperSvg(artwork.svg, artwork.palette.background, deviceId);

  if (format === 'svg') {
    const blob = new Blob([deviceSvg], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(blob, filename);
    return;
  }

  const mime =
    format === 'jpg'
      ? 'image/jpeg'
      : format === 'webp'
        ? 'image/webp'
        : 'image/png';
  const quality = format === 'jpg' ? 0.95 : format === 'webp' ? 0.94 : undefined;

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }
      ctx.fillStyle = artwork.palette.background;
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(img, 0, 0, W, H);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Failed to encode wallpaper image'));
            return;
          }
          triggerDownload(blob, filename);
          resolve();
        },
        mime,
        quality,
      );
    };
    img.onerror = () => reject(new Error('Failed to rasterize SVG wallpaper'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(deviceSvg)}`;
  });
}
