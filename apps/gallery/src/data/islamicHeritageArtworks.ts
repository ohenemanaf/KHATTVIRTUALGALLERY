import type { ArtworkV1, HallId } from '../contracts/artwork';
import rawCollection from './islamicCollection.json';

interface RawIslamicItem {
  index: number;
  id: string;
  slug: string;
  title: string;
  arabicCollection: string;
  culture: string;
  dynasty: string;
  period: string;
  date: string;
  medium: string;
  dimensions: string;
  collection: string;
  imageUrl: string;
  metObjectId: number;
  sourceUrl: string;
  creditLine: string;
  license: string;
}

const HALL_ROTATION: HallId[] = ['turquoise', 'royal-gold', 'ivory-minimalist', 'night-exhibition'];

const PALETTE_BY_COLLECTION: Record<string, ArtworkV1['palette']> = {
  'Iznik & Geometric Tiles': { background: '#F4F7F7', arabicFill: '#115E63', englishFill: '#1D1D1F', accent: '#1B7B80' },
  'Islamic Architecture & Panels': { background: '#F6F3EC', arabicFill: '#8A5E14', englishFill: '#2C2A27', accent: '#B88D3D' },
  'Arabesque & Ornament': { background: '#F2F5F0', arabicFill: '#2D5A47', englishFill: '#1D1D1F', accent: '#C9A148' },
  'Illuminated Manuscripts': { background: '#F5EFE2', arabicFill: '#1B335F', englishFill: '#3B2F1E', accent: '#C9A148' },
  'Classical Calligraphy': { background: '#EFE9DC', arabicFill: '#231F1A', englishFill: '#5C4A2C', accent: '#8A5E14' },
  'Geometric Design': { background: '#F2F1EE', arabicFill: '#0E4C4B', englishFill: '#1D1D1F', accent: '#C9A148' },
  'Textiles & Carpets': { background: '#F4ECE6', arabicFill: '#7E1E29', englishFill: '#2A1E1E', accent: '#C9A148' },
};

function makeFallbackSvg(title: string, bg: string, fg: string): string {
  const safe = title.replace(/[<>&'"]/g, '');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">` +
    `<rect width="1000" height="1000" fill="${bg}"/>` +
    `<text x="500" y="500" text-anchor="middle" font-family="serif" font-size="36" fill="${fg}">${safe}</text>` +
    `</svg>`
  );
}

/**
 * 50 authentic CC0 Public-Domain Islamic art & aesthetic design works sourced
 * from The Metropolitan Museum of Art Open Access Initiative (and/or AIC CC0)
 * and stored locally in `/artworks/islamic-collection/01.jpg..50.jpg`.
 */
export const ISLAMIC_HERITAGE_ARTWORKS: ArtworkV1[] = (rawCollection as RawIslamicItem[]).map(
  (item, idx) => {
    const palette =
      PALETTE_BY_COLLECTION[item.collection] ?? {
        background: '#F5F2EB',
        arabicFill: '#0E4C4B',
        englishFill: '#1D1D1F',
        accent: '#C9A148',
      };
    const originParts = [item.culture, item.dynasty, item.period].filter(Boolean);
    const origin = originParts.length > 0 ? originParts.join(' · ') : 'Islamic World';
    const note = [
      item.medium,
      item.date ? `(${item.date})` : '',
      item.culture ? `from ${item.culture}.` : '',
      `Open Access CC0 — ${item.creditLine}`,
    ]
      .filter(Boolean)
      .join(' ');

    return {
      contractVersion: '1.0',
      id: item.id,
      slug: item.slug,
      hallId: HALL_ROTATION[idx % HALL_ROTATION.length],
      collection: item.collection,
      title: { en: item.title, ar: item.arabicCollection },
      sourceText: { en: item.title, ar: item.arabicCollection },
      designStyle: item.collection,
      styleId: item.collection.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      weavingStyle: item.medium,
      weavingExplanation: `Authentic historical Islamic art piece (${item.date}). Licensed ${item.license}. Source: ${item.sourceUrl}`,
      category: item.collection,
      creator: { name: 'Historic Master Artisan', origin },
      dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
      svg: makeFallbackSvg(item.title, palette.background, palette.englishFill),
      pngPreviewUrl: item.imageUrl,
      palette,
      curatorialNote: note,
      metadata: {
        medium: item.medium,
        script: item.collection,
        year: item.date,
        dimensionsCm: item.dimensions || 'Archival Museum Scale',
        provenance: item.creditLine,
      },
      createdAt: '2026-12-23T00:00:00Z',
    };
  },
);
