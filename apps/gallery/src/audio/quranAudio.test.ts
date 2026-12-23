import { describe, expect, it } from 'vitest';
import {
  RECITERS,
  formatSurahAudioSlug,
  getSurahAudioUrls,
  playBookSettleSound,
  playPageFlipSound,
} from './quranAudio';

describe('quranAudio', () => {
  it('formats and clamps Surah audio slugs to 001..114', () => {
    expect(formatSurahAudioSlug(1)).toBe('001');
    expect(formatSurahAudioSlug(36)).toBe('036');
    expect(formatSurahAudioSlug(114)).toBe('114');
    expect(formatSurahAudioSlug(0)).toBe('001');
    expect(formatSurahAudioSlug(-5)).toBe('001');
    expect(formatSurahAudioSlug(999)).toBe('114');
    expect(formatSurahAudioSlug(Number.NaN)).toBe('001');
  });

  it('returns verified HTTPS primary and fallback MP3 URLs for every reciter', () => {
    expect(RECITERS).toHaveLength(3);
    for (const r of RECITERS) {
      const [primary, fallback] = getSurahAudioUrls(r.id, 1);
      expect(primary).toMatch(/^https:\/\/.+\/001\.mp3$/);
      expect(fallback).toMatch(/^https:\/\/.+\/001\.mp3$/);
      expect(primary).not.toBe(fallback);

      const [lastPrimary, lastFallback] = getSurahAudioUrls(r.id, 114);
      expect(lastPrimary).toMatch(/\/114\.mp3$/);
      expect(lastFallback).toMatch(/\/114\.mp3$/);
    }
  });

  it('no-ops safely when AudioContext is unavailable or disabled', () => {
    expect(() => playPageFlipSound(false)).not.toThrow();
    expect(() => playPageFlipSound(true)).not.toThrow();
    expect(() => playBookSettleSound(false)).not.toThrow();
    expect(() => playBookSettleSound(true)).not.toThrow();
  });
});
