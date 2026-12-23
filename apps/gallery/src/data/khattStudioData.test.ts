import { describe, expect, it } from 'vitest';
import {
  ARABIC_DICT,
  INK_STYLE_OPTIONS,
  KHATT_PALETTES,
  NAMES99,
  PHRASES,
  VERSES,
  WATERMARK_OPTIONS,
  analyzeNameInput,
  applyKashida,
  getHijriDateLabel,
  lookupVerifiedIdentity,
  parseSurahFromRef,
} from './khattStudioData';
import { buildDeviceWallpaperSvg } from '../utils/wallpaperExport';

describe('khattStudioData', () => {
  it('contains the full curated Khatt Studio datasets', () => {
    expect(NAMES99).toHaveLength(99);
    expect(KHATT_PALETTES).toHaveLength(12);
    expect(Object.keys(ARABIC_DICT).length).toBeGreaterThan(130);
    expect(VERSES.length).toBeGreaterThanOrEqual(17);
    expect(PHRASES.length).toBeGreaterThanOrEqual(12);
    expect(parseSurahFromRef('Quran 2:255')).toBe(2);
    expect(parseSurahFromRef('Quran 94:5')).toBe(94);
    expect(parseSurahFromRef('invalid')).toBe(1);
    expect(parseSurahFromRef('Quran 999:1')).toBe(114);
  });

  it('analyzes verified names, direct Arabic script, and non-Arabic warnings', () => {
    const manaf = analyzeNameInput('Manaf');
    expect(manaf.status).toBe('verified');
    expect(manaf.arabic).toBe('مناف');

    const arabicDirect = analyzeNameInput('نور');
    expect(arabicDirect.status).toBe('verified');
    expect(arabicDirect.meaning).toContain('Light');

    const nonArabic = analyzeNameInput('table');
    expect(nonArabic.status).toBe('warning');
  });

  it('applies Kashida elongation and locks sacred text unmodified', () => {
    const stretched = applyKashida('نور', 60, false);
    expect(stretched).toContain('ـ');
    expect(stretched.startsWith('نـ')).toBe(true);

    const sacredLocked = applyKashida('الرحمن', 80, true);
    expect(sacredLocked).toBe('الرحمن');
    expect(sacredLocked).not.toContain('ـ');
  });

  it('looks up verified identities accurately and returns null for unknown text', () => {
    const noor = lookupVerifiedIdentity('NOOR', 'نور');
    expect(noor).not.toBeNull();
    expect(noor?.kind).toBe('name');
    expect(noor?.meaning).toContain('Light');

    const rahman = lookupVerifiedIdentity('Ar-Rahman', 'الرحمن');
    expect(rahman).not.toBeNull();
    expect(rahman?.kind).toBe('name99');

    const unknown = lookupVerifiedIdentity('XYZTEST123', 'غيرمعروف');
    expect(unknown).toBeNull();
  });

  it('builds device-sized wallpaper SVGs with exact target dimensions', () => {
    const sampleSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="#11141C"/></svg>';
    const phoneSvg = buildDeviceWallpaperSvg(sampleSvg, '#11141C', 'phone');
    expect(phoneSvg).toContain('width="1290" height="2796"');
    expect(phoneSvg).toContain('viewBox="0 0 1290 2796"');

    const desktopSvg = buildDeviceWallpaperSvg(sampleSvg, '#11141C', 'desktop');
    expect(desktopSvg).toContain('width="3840" height="2160"');
  });

  it('exposes metallic ink finishes, watermark options, and Hijri date label', () => {
    expect(INK_STYLE_OPTIONS.map((o) => o.id)).toEqual([
      'flat',
      'gold-leaf',
      'rose-gold',
      'silver-foil',
    ]);
    expect(WATERMARK_OPTIONS.map((o) => o.id)).toEqual([
      'none',
      'arabesque',
      'islamic',
      'starfield',
    ]);
    const label = getHijriDateLabel(new Date('2026-12-23T00:00:00Z'));
    expect(typeof label).toBe('string');
    expect(label.length).toBeGreaterThan(3);
  });
});
