import { describe, expect, it } from 'vitest';
import { ARTWORKS } from '../data/artworks';
import { HALLS } from '../data/halls';

describe('Artwork v1 Contract & Museum Data', () => {
  it('ensures every artwork conforms to Artwork v1 required fields', () => {
    expect(ARTWORKS.length).toBeGreaterThanOrEqual(6);
    for (const art of ARTWORKS) {
      expect(art.contractVersion).toBe('1.0');
      expect(art.id).toBeTruthy();
      expect(art.title.en).toBeTruthy();
      expect(art.title.ar).toBeTruthy();
      expect(art.svg).toContain('<svg');
      expect(HALLS[art.hallId]).toBeDefined();
    }
  });
});
