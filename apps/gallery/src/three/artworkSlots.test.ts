import { describe, expect, it } from 'vitest';
import { ARTWORKS } from '../data/artworks';
import type { ArtworkV1 } from '../contracts/artwork';
import { assignArtworkSlots } from './artworkSlots';

function makeVisitorArt(id: string, hallId: ArtworkV1['hallId']): ArtworkV1 {
  return {
    ...ARTWORKS[0],
    id,
    slug: id,
    hallId,
    collection: 'Visitor Creations',
  };
}

describe('assignArtworkSlots', () => {
  it('gives all 10 curated artworks unique non-overlapping wall slots', () => {
    const slots = assignArtworkSlots(ARTWORKS);
    expect(slots.size).toBe(ARTWORKS.length);
    const coords = new Set(
      Array.from(slots.values()).map((s) => `${s.pos[0].toFixed(1)},${s.pos[2].toFixed(1)}`),
    );
    expect(coords.size).toBe(ARTWORKS.length);
  });

  it('places visitor artworks in their exact chosen mosque wing', () => {
    const eastArt = makeVisitorArt('vis_east', 'ivory-minimalist');
    const westArt = makeVisitorArt('vis_west', 'turquoise');
    const qiblaArt = makeVisitorArt('vis_qibla', 'night-exhibition');
    const courtArt = makeVisitorArt('vis_court', 'entrance');

    const slots = assignArtworkSlots([...ARTWORKS, eastArt, westArt, qiblaArt, courtArt]);

    const east = slots.get('vis_east')!;
    expect(east.pos[0]).toBeGreaterThan(20);
    expect(east.rotY).toBe(-Math.PI / 2);

    const west = slots.get('vis_west')!;
    expect(west.pos[0]).toBeLessThan(-20);
    expect(west.rotY).toBe(Math.PI / 2);

    const qibla = slots.get('vis_qibla')!;
    expect(qibla.pos[2]).toBeLessThan(-24);
    expect(qibla.rotY).toBe(0);

    const court = slots.get('vis_court')!;
    expect(court.pos[2]).toBeGreaterThan(20);
  });
});
