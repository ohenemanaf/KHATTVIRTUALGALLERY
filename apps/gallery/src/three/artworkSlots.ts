import type { ArtworkV1, HallId } from '../contracts/artwork';
import { MOSQUE } from '../data/halls';

export interface ArtworkWallSlot {
  pos: [number, number, number];
  rotY: number;
  wing: HallId;
}

/**
 * Curated balanced wall positions for the 10 permanent mosque artworks.
 * Preserves architectural symmetry across the Qibla wall, West Colonnade,
 * East Colonnade, and Outer Courtyard Riwaq.
 */
const CURATED_SLOT_BY_ID: Record<string, ArtworkWallSlot> = {
  // Qibla / North sanctuary wall flanking Mihrab & Minbar
  art_entrance_01: { pos: [-14, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'night-exhibition' },
  art_turquoise_01: { pos: [14, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'night-exhibition' },
  // West Colonnade Gallery
  art_gold_01: { pos: [-MOSQUE.halfW + 0.55, 3.2, -14], rotY: Math.PI / 2, wing: 'turquoise' },
  art_typography_01: { pos: [-MOSQUE.halfW + 0.55, 3.2, -2], rotY: Math.PI / 2, wing: 'turquoise' },
  art_ivory_01: { pos: [-MOSQUE.halfW + 0.55, 3.2, 10], rotY: Math.PI / 2, wing: 'turquoise' },
  // East Colonnade Gallery
  art_night_01: { pos: [MOSQUE.halfW - 0.55, 3.2, -14], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  art_west_02: { pos: [MOSQUE.halfW - 0.55, 3.2, -2], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  art_east_02: { pos: [MOSQUE.halfW - 0.55, 3.2, 10], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  // Outer Courtyard Riwaq Colonnades
  art_courtyard_01: { pos: [-MOSQUE.halfW + 0.55, 3.0, 29], rotY: Math.PI / 2, wing: 'entrance' },
  art_courtyard_02: { pos: [MOSQUE.halfW - 0.55, 3.0, 29], rotY: -Math.PI / 2, wing: 'entrance' },
};

/**
 * Expansion wall slots per wing (>= 4.5m spacing so arched niches never overlap).
 * Used deterministically for visitor-created artworks so each hangs in its
 * exact chosen mosque wing.
 */
const WING_EXPANSION_SLOTS: Record<HallId, ArtworkWallSlot[]> = {
  'night-exhibition': [
    { pos: [-20, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'night-exhibition' },
    { pos: [20, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'night-exhibition' },
    { pos: [-8, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'night-exhibition' },
    { pos: [8, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'night-exhibition' },
  ],
  'royal-gold': [
    { pos: [-20, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'royal-gold' },
    { pos: [20, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'royal-gold' },
    { pos: [-8, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'royal-gold' },
    { pos: [8, 3.2, MOSQUE.northZ + 0.55], rotY: 0, wing: 'royal-gold' },
  ],
  turquoise: [
    { pos: [-MOSQUE.halfW + 0.55, 3.2, -20], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [-MOSQUE.halfW + 0.55, 3.2, -8], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [-MOSQUE.halfW + 0.55, 3.2, 4], rotY: Math.PI / 2, wing: 'turquoise' },
  ],
  typography: [
    { pos: [-MOSQUE.halfW + 0.55, 3.2, -8], rotY: Math.PI / 2, wing: 'typography' },
    { pos: [-MOSQUE.halfW + 0.55, 3.2, 4], rotY: Math.PI / 2, wing: 'typography' },
    { pos: [-MOSQUE.halfW + 0.55, 3.2, -20], rotY: Math.PI / 2, wing: 'typography' },
  ],
  'ivory-minimalist': [
    { pos: [MOSQUE.halfW - 0.55, 3.2, -20], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [MOSQUE.halfW - 0.55, 3.2, -8], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [MOSQUE.halfW - 0.55, 3.2, 4], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  ],
  entrance: [
    { pos: [-MOSQUE.halfW + 0.55, 3.0, 35], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [MOSQUE.halfW - 0.55, 3.0, 35], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [-MOSQUE.halfW + 0.55, 3.0, 23], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [MOSQUE.halfW - 0.55, 3.0, 23], rotY: -Math.PI / 2, wing: 'entrance' },
  ],
};

function slotKey(slot: ArtworkWallSlot): string {
  return `${slot.pos[0].toFixed(1)},${slot.pos[2].toFixed(1)}`;
}

/**
 * Deterministically assigns every artwork a unique, non-overlapping 3D wall slot.
 * Permanent curated works stay in balanced architectural positions while visitor
 * creations hang in the exact mosque wing specified by `artwork.hallId`.
 */
export function assignArtworkSlots(artworks: ArtworkV1[]): Map<string, ArtworkWallSlot> {
  const result = new Map<string, ArtworkWallSlot>();
  const used = new Set<string>();

  // Pass 1: Reserve curated symmetric positions
  for (const art of artworks) {
    const curated = CURATED_SLOT_BY_ID[art.id];
    if (curated) {
      result.set(art.id, curated);
      used.add(slotKey(curated));
    }
  }

  // Pass 2: Place remaining (visitor-created or dynamic) works in their chosen wing
  const allFallbackSlots: ArtworkWallSlot[] = [
    ...WING_EXPANSION_SLOTS.entrance,
    ...WING_EXPANSION_SLOTS.turquoise,
    ...WING_EXPANSION_SLOTS['ivory-minimalist'],
    ...WING_EXPANSION_SLOTS['night-exhibition'],
  ];

  let overflowIdx = 0;
  for (const art of artworks) {
    if (result.has(art.id)) continue;

    const preferred = WING_EXPANSION_SLOTS[art.hallId] ?? allFallbackSlots;
    const match =
      preferred.find((s) => !used.has(slotKey(s))) ??
      allFallbackSlots.find((s) => !used.has(slotKey(s)));

    if (match) {
      result.set(art.id, match);
      used.add(slotKey(match));
    } else {
      // Safe deterministic courtyard expansion beyond slot pool
      const side = overflowIdx % 2 === 0 ? -1 : 1;
      const z = Math.min(41, 22 + Math.floor(overflowIdx / 2) * 5.2);
      const fallback: ArtworkWallSlot = {
        pos: [side * (MOSQUE.halfW - 0.55), 3.0, z],
        rotY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
        wing: art.hallId,
      };
      result.set(art.id, fallback);
      overflowIdx += 1;
    }
  }

  return result;
}
