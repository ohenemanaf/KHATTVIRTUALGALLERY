import { describe, expect, it } from 'vitest';
import {
  getSpreadIndexForSurah,
  paginateQuran,
  toArabicDigits,
  type QuranSurah,
} from './quranPaginator';

async function readQuranDataset(): Promise<QuranSurah[]> {
  // Load via Node fs dynamically in Vitest without pulling @types/node into browser tsconfig
  const fsMod = 'node:fs/promises';
  const fs = (await import(/* @vite-ignore */ fsMod)) as {
    readFile: (url: URL, enc: string) => Promise<string>;
  };
  const raw = await fs.readFile(new URL('../../public/data/quran.json', import.meta.url), 'utf8');
  return JSON.parse(raw) as QuranSurah[];
}

describe('quranPaginator (complete authentic Quran Al-Fatiha -> An-Nas)', () => {
  it('loads all 114 Surahs and 6,236 verses from public/data/quran.json', async () => {
    const surahs = await readQuranDataset();
    expect(surahs).toHaveLength(114);
    const totalVerses = surahs.reduce((sum, s) => sum + s.verses.length, 0);
    expect(totalVerses).toBe(6236);
    expect(surahs[0].name).toBe('الفاتحة');
    expect(surahs[0].verses).toHaveLength(7);
    expect(surahs[113].name).toBe('الناس');
    expect(surahs[113].verses).toHaveLength(6);
  });

  it('converts numbers to Arabic-Indic digits', () => {
    expect(toArabicDigits(1)).toBe('١');
    expect(toArabicDigits(114)).toBe('١١٤');
    expect(toArabicDigits(6236)).toBe('٦٢٣٦');
  });

  it('places Al-Fatiha on Page 1, Al-Baqarah on Page 2, omits Bismillah on At-Tawbah, and reaches An-Nas', async () => {
    const surahs = await readQuranDataset();
    const pagination = paginateQuran(surahs);
    expect(pagination.pages.length).toBeGreaterThan(200);
    expect(pagination.totalSpreads).toBe(Math.ceil(pagination.pages.length / 2));

    // Page 1 = Surah 1 Al-Fatiha (Spread 0 right page)
    expect(pagination.surahStartPage[1]).toBe(1);
    expect(getSpreadIndexForSurah(pagination, 1)).toBe(0);
    expect(pagination.pages[0].blocks).toHaveLength(1);
    expect(pagination.pages[0].blocks[0].surahId).toBe(1);
    expect(pagination.pages[0].blocks[0].showBismillah).toBe(false);

    // Page 2 = Surah 2 Al-Baqarah (Spread 0 left page)
    expect(pagination.surahStartPage[2]).toBe(2);
    expect(getSpreadIndexForSurah(pagination, 2)).toBe(0);
    expect(pagination.pages[1].blocks[0].surahId).toBe(2);
    expect(pagination.pages[1].blocks[0].showBismillah).toBe(true);

    // Surah 9 At-Tawbah has NO Bismillah
    const tawbahPage = pagination.pages[pagination.surahStartPage[9] - 1];
    const tawbahBlock = tawbahPage.blocks.find((b) => b.surahId === 9 && b.isSurahStart);
    expect(tawbahBlock?.showBismillah).toBe(false);

    // All 114 Surahs monotonically mapped through Surah 114 An-Nas
    let prevPage = 1;
    for (let id = 1; id <= 114; id += 1) {
      const startPage = pagination.surahStartPage[id];
      expect(startPage).toBeDefined();
      expect(startPage).toBeGreaterThanOrEqual(prevPage);
      prevPage = startPage;
    }

    const nasSpread = getSpreadIndexForSurah(pagination, 114);
    expect(nasSpread).toBeGreaterThanOrEqual(pagination.totalSpreads - 2);
    const lastPage = pagination.pages[pagination.pages.length - 1];
    expect(lastPage.blocks[lastPage.blocks.length - 1].surahId).toBe(114);
  });
});
