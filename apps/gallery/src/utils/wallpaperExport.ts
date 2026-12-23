/**
 * Device-sized wallpaper & print-ready PDF exporter for KhattVirtualGallery.
 * Supports Phone (1290×2796), iPad (2048×2732), Desktop 4K (3840×2160), and
 * Square (2048×2048) exports in PNG, JPG, WebP, lossless SVG, and 300-DPI PDF.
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
 * Pure, dependency-free PDF 1.4 builder that wraps a JPEG image into a single
 * print-ready page sized accurately at 300 DPI (`72 / 300` points per pixel).
 */
export function buildSingleImagePdf(
  jpegBytes: Uint8Array,
  widthPx: number,
  heightPx: number,
): Uint8Array {
  const enc = new TextEncoder();
  const pageW = ((widthPx * 72) / 300).toFixed(2);
  const pageH = ((heightPx * 72) / 300).toFixed(2);
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = enc.encode(contentStream);

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };
  const beginObj = (id: number) => {
    offsets[id] = cursor;
    pushStr(`${id} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  beginObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  beginObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  beginObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
  );

  beginObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${Math.round(widthPx)} /Height ${Math.round(heightPx)} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  beginObj(5);
  pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  const xrefOffset = cursor;
  pushStr('xref\n0 6\n');
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const out = new Uint8Array(cursor);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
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

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<rect width="${W}" height="${H}" fill="${background}"/>` +
    `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(6)})">${inner}</g>` +
    `</svg>`
  );
}

export async function exportWallpaper(
  artwork: Pick<ArtworkV1, 'slug' | 'svg' | 'palette' | 'pngPreviewUrl'>,
  deviceId: DeviceId,
  format: ExportFormat,
): Promise<void> {
  const { width: W, height: H } = DEVICE_PRESETS[deviceId];
  const filename = `${artwork.slug}-${deviceId}.${format}`;
  const isPhoto = Boolean(artwork.pngPreviewUrl);

  if (format === 'svg' && !isPhoto) {
    const deviceSvg = buildDeviceWallpaperSvg(artwork.svg, artwork.palette.background, deviceId);
    const blob = new Blob([deviceSvg], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(blob, filename);
    return;
  }

  const outFormat: ExportFormat = format === 'svg' && isPhoto ? 'png' : format;
  const outFilename = `${artwork.slug}-${deviceId}.${outFormat}`;
  const mime =
    outFormat === 'jpg' || outFormat === 'pdf'
      ? 'image/jpeg'
      : outFormat === 'webp'
        ? 'image/webp'
        : 'image/png';
  const quality =
    outFormat === 'jpg' || outFormat === 'pdf' ? 0.95 : outFormat === 'webp' ? 0.94 : undefined;

  const imgSrc = isPhoto
    ? artwork.pngPreviewUrl!
    : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        buildDeviceWallpaperSvg(artwork.svg, artwork.palette.background, deviceId),
      )}`;

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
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
      if (isPhoto) {
        // Fit photo cleanly inside generous museum mat margins preserving aspect ratio
        const pad = Math.min(W, H) * 0.08;
        const maxW = W - pad * 2;
        const maxH = H - pad * 2;
        const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {
        ctx.drawImage(img, 0, 0, W, H);
      }
      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            reject(new Error('Failed to encode wallpaper image'));
            return;
          }
          if (outFormat === 'pdf') {
            const jpegBytes = new Uint8Array(await blob.arrayBuffer());
            const pdfBytes = buildSingleImagePdf(jpegBytes, W, H);
            triggerDownload(new Blob([pdfBytes], { type: 'application/pdf' }), outFilename);
          } else {
            triggerDownload(blob, outFilename);
          }
          resolve();
        },
        mime,
        quality,
      );
    };
    img.onerror = () => reject(new Error('Failed to rasterize artwork wallpaper'));
    img.src = imgSrc;
  });
}
