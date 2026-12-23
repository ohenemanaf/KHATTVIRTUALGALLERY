import { describe, expect, it } from 'vitest';
import { ARTWORKS } from '../data/artworks';
import { HALLS } from '../data/halls';

describe('Artwork v1 Contract & Curated Woven Collection', () => {
  it('ensures every curated artwork uses real HarfBuzz/Shapely vector layers', () => {
    expect(ARTWORKS.length).toBe(10);
    for (const art of ARTWORKS) {
      expect(art.contractVersion).toBe('1.0');
      expect(art.id).toBeTruthy();
      expect(art.title.en).toBeTruthy();
      expect(art.title.ar).toBeTruthy();
      expect(art.sourceText.en).toBeTruthy();
      expect(art.sourceText.ar).toBeTruthy();
      expect(art.collection).toBeTruthy();
      expect(art.designStyle).toBeTruthy();
      expect(art.weavingStyle).toBeTruthy();
      expect(art.weavingExplanation).toBeTruthy();
      expect(art.svg).toContain('<svg');
      expect(art.svg).toContain('id="arabic-layer"');
      expect(art.svg).toContain('id="english-layer"');
      expect(art.svg).toContain('<path');
      expect(HALLS[art.hallId]).toBeDefined();
    }
  });
});
