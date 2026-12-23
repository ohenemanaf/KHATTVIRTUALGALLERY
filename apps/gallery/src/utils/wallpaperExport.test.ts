import { describe, expect, it } from 'vitest';
import { buildDeviceWallpaperSvg, buildSingleImagePdf } from './wallpaperExport';

describe('wallpaperExport', () => {
  it('wraps square SVG into exact target device dimensions', () => {
    const out = buildDeviceWallpaperSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><circle cx="500" cy="500" r="100"/></svg>',
      '#11141C',
      'desktop',
    );
    expect(out).toContain('width="3840" height="2160"');
    expect(out).toContain('fill="#11141C"');
    expect(out).toContain('<circle cx="500" cy="500" r="100"/>');
  });

  it('builds a valid PDF 1.4 document embedding a 300-DPI JPEG XObject', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
    const pdf = buildSingleImagePdf(fakeJpeg, 2048, 2048);
    const text = new TextDecoder('latin1').decode(pdf);

    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Subtype /Image');
    expect(text).toContain('/Width 2048 /Height 2048');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('xref\n0 6');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });
});
