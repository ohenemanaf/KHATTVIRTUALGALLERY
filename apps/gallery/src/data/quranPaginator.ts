export interface QuranVerse {
  id: number;
  text: string;
  translation?: string;
}

export interface QuranSurah {
  id: number;
  name: string;
  transliteration: string;
  translation: string;
  type: string;
  total_verses: number;
  verses: QuranVerse[];
}

export interface MushafPageBlock {
  surahId: number;
  surahName: string;
  surahTransliteration: string;
  surahTranslation: string;
  surahType: string;
  totalVerses: number;
  isSurahStart: boolean;
  showBismillah: boolean;
  verses: QuranVerse[];
}

export interface MushafPage {
  pageNumber: number;
  blocks: MushafPageBlock[];
  primarySurahId: number;
  primarySurahName: string;
  primarySurahTransliteration: string;
}

export interface MushafPagination {
  pages: MushafPage[];
  surahStartPage: Record<number, number>;
  totalSpreads: number;
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(n: number): string {
  return String(Math.max(0, Math.floor(n)))
    .split('')
    .map((ch) => {
      const idx = ch.charCodeAt(0) - 48;
      return idx >= 0 && idx <= 9 ? ARABIC_DIGITS[idx] : ch;
    })
    .join('');
}

/**
 * Paginates all 114 Surahs into authentic RTL Mushaf pages without ever splitting a verse:
 * - Page 1 (right page of Spread 0) is dedicated exclusively to Surah 1 Al-Fatiha.
 * - Surah 2 Al-Baqarah begins cleanly at the top of Page 2 (left page of Spread 0).
 * - Bismillah banner is shown at the start of every Surah except 1 (included as Verse 1) and 9 (At-Tawbah).
 */
export function paginateQuran(surahs: QuranSurah[], maxCharsPerPage = 440): MushafPagination {
  const pages: MushafPage[] = [];
  const surahStartPage: Record<number, number> = {};

  let currentBlocks: MushafPageBlock[] = [];
  let currentChars = 0;

  const flushPage = () => {
    if (currentBlocks.length === 0) return;
    const first = currentBlocks[0];
    pages.push({
      pageNumber: pages.length + 1,
      blocks: currentBlocks,
      primarySurahId: first.surahId,
      primarySurahName: first.surahName,
      primarySurahTransliteration: first.surahTransliteration,
    });
    currentBlocks = [];
    currentChars = 0;
  };

  for (const surah of surahs) {
    // Keep Surah 1 Al-Fatiha on its own iconic illuminated Page 1
    if (surah.id === 1) {
      surahStartPage[1] = 1;
      pages.push({
        pageNumber: 1,
        blocks: [
          {
            surahId: surah.id,
            surahName: surah.name,
            surahTransliteration: surah.transliteration,
            surahTranslation: surah.translation,
            surahType: surah.type,
            totalVerses: surah.total_verses,
            isSurahStart: true,
            showBismillah: false, // Verse 1 of Al-Fatiha IS the Bismillah
            verses: surah.verses,
          },
        ],
        primarySurahId: surah.id,
        primarySurahName: surah.name,
        primarySurahTransliteration: surah.transliteration,
      });
      continue;
    }

    const headerCost = surah.id === 9 ? 110 : 160;
    // Give the iconic final two Surahs (113 Al-Falaq & 114 An-Nas) clean page starts
    if (
      (surah.id === 113 || surah.id === 114) &&
      currentChars > 0
    ) {
      flushPage();
    } else if (
      currentChars > 0 &&
      currentChars + headerCost + (surah.verses[0]?.text.length ?? 40) > maxCharsPerPage
    ) {
      flushPage();
    }

    const blockVerses: QuranVerse[] = [];
    let blockIsStart = true;

    const pushCurrentBlock = () => {
      if (blockVerses.length === 0) return;
      const pageNum = pages.length + 1;
      if (blockIsStart && surahStartPage[surah.id] === undefined) {
        surahStartPage[surah.id] = pageNum;
      }
      currentBlocks.push({
        surahId: surah.id,
        surahName: surah.name,
        surahTransliteration: surah.transliteration,
        surahTranslation: surah.translation,
        surahType: surah.type,
        totalVerses: surah.total_verses,
        isSurahStart: blockIsStart,
        showBismillah: blockIsStart && surah.id !== 1 && surah.id !== 9,
        verses: [...blockVerses],
      });
      blockVerses.length = 0;
      blockIsStart = false;
    };

    currentChars += headerCost;

    for (const verse of surah.verses) {
      const verseCost = verse.text.length + 18;
      if (currentChars + verseCost > maxCharsPerPage && (blockVerses.length > 0 || currentBlocks.length > 0)) {
        if (blockVerses.length > 0) {
          pushCurrentBlock();
        }
        flushPage();
      }
      blockVerses.push(verse);
      currentChars += verseCost;
    }

    pushCurrentBlock();
  }

  flushPage();

  return {
    pages,
    surahStartPage,
    totalSpreads: Math.ceil(pages.length / 2),
  };
}

export function getSpreadIndexForSurah(pagination: MushafPagination, surahId: number): number {
  const pageNum = pagination.surahStartPage[surahId] ?? 1;
  return Math.max(0, Math.min(pagination.totalSpreads - 1, Math.floor((pageNum - 1) / 2)));
}

let cachedQuran: QuranSurah[] | null = null;
let inflightQuran: Promise<QuranSurah[]> | null = null;

/** Minimal instant offline fallback (Al-Fatiha, Al-Ikhlas, Al-Falaq, An-Nas). */
const FALLBACK_SURAHS: QuranSurah[] = [
  {
    id: 1,
    name: 'الفاتحة',
    transliteration: 'Al-Fatihah',
    translation: 'The Opener',
    type: 'meccan',
    total_verses: 7,
    verses: [
      { id: 1, text: 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', translation: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.' },
      { id: 2, text: 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ', translation: '[All] praise is [due] to Allah, Lord of the worlds -' },
      { id: 3, text: 'ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', translation: 'The Entirely Merciful, the Especially Merciful,' },
      { id: 4, text: 'مَٰلِكِ يَوۡمِ ٱلدِّينِ', translation: 'Sovereign of the Day of Recompense.' },
      { id: 5, text: 'إِيَّاكَ نَعۡبُدُ وَإِيَّاكَ نَسۡتَعِينُ', translation: 'It is You we worship and You we ask for help.' },
      { id: 6, text: 'ٱهۡدِنَا ٱلصِّرَٰطَ ٱلۡمُسۡتَقِيمَ', translation: 'Guide us to the straight path -' },
      { id: 7, text: 'صِرَٰطَ ٱلَّذِينَ أَنۡعَمۡتَ عَلَيۡهِمۡ غَيۡرِ ٱلۡمَغۡضُوبِ عَلَيۡهِمۡ وَلَا ٱلضَّآلِّينَ', translation: 'The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.' },
    ],
  },
  {
    id: 112,
    name: 'الإخلاص',
    transliteration: 'Al-Ikhlas',
    translation: 'The Sincerity',
    type: 'meccan',
    total_verses: 4,
    verses: [
      { id: 1, text: 'قُلۡ هُوَ ٱللَّهُ أَحَدٌ', translation: 'Say, "He is Allah, [who is] One,' },
      { id: 2, text: 'ٱللَّهُ ٱلصَّمَدُ', translation: 'Allah, the Eternal Refuge.' },
      { id: 3, text: 'لَمۡ يَلِدۡ وَلَمۡ يُولَدۡ', translation: 'He neither begets nor is born,' },
      { id: 4, text: 'وَلَمۡ يَكُن لَّهُۥ كُفُوًا أَحَدُۢ', translation: 'Nor is there to Him any equivalent."' },
    ],
  },
  {
    id: 113,
    name: 'الفلق',
    transliteration: 'Al-Falaq',
    translation: 'The Daybreak',
    type: 'meccan',
    total_verses: 5,
    verses: [
      { id: 1, text: 'قُلۡ أَعُوذُ بِرَبِّ ٱلۡفَلَقِ', translation: 'Say, "I seek refuge in the Lord of daybreak' },
      { id: 2, text: 'مِن شَرِّ مَا خَلَقَ', translation: 'From the evil of that which He created' },
      { id: 3, text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ', translation: 'And from the evil of darkness when it settles' },
      { id: 4, text: 'وَمِن شَرِّ ٱلنَّفَّـٰثَٰتِ فِي ٱلۡعُقَدِ', translation: 'And from the evil of the blowers in knots' },
      { id: 5, text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ', translation: 'And from the evil of an envier when he envies."' },
    ],
  },
  {
    id: 114,
    name: 'الناس',
    transliteration: 'An-Nas',
    translation: 'Mankind',
    type: 'meccan',
    total_verses: 6,
    verses: [
      { id: 1, text: 'قُلۡ أَعُوذُ بِرَبِّ ٱلنَّاسِ', translation: 'Say, "I seek refuge in the Lord of mankind,' },
      { id: 2, text: 'مَلِكِ ٱلنَّاسِ', translation: 'The Sovereign of mankind.' },
      { id: 3, text: 'إِلَٰهِ ٱلنَّاسِ', translation: 'The God of mankind,' },
      { id: 4, text: 'مِن شَرِّ ٱلۡوَسۡوَاسِ ٱلۡخَنَّاسِ', translation: 'From the evil of the retreating whisperer -' },
      { id: 5, text: 'ٱلَّذِي يُوَسۡوِسُ فِي صُدُورِ ٱلنَّاسِ', translation: 'Who whispers [evil] into the breasts of mankind -' },
      { id: 6, text: 'مِنَ ٱلۡجِنَّةِ وَٱلنَّاسِ', translation: 'From among the jinn and mankind."' },
    ],
  },
];

/**
 * Lazy-loads the complete 114-Surah Quran JSON from `/data/quran.json` and caches it in memory.
 */
export async function loadFullQuran(): Promise<QuranSurah[]> {
  if (cachedQuran) return cachedQuran;
  if (inflightQuran) return inflightQuran;

  inflightQuran = fetch('/data/quran.json')
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as QuranSurah[];
      if (!Array.isArray(data) || data.length < 114) {
        throw new Error('Unexpected Quran dataset format');
      }
      cachedQuran = data;
      return data;
    })
    .catch(() => {
      cachedQuran = FALLBACK_SURAHS;
      return FALLBACK_SURAHS;
    })
    .finally(() => {
      inflightQuran = null;
    });

  return inflightQuran;
}
