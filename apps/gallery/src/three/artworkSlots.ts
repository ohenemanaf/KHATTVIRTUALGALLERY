import type { ArtworkV1, HallId } from '../contracts/artwork';
import { MOSQUE } from '../data/halls';

export interface ArtworkWallSlot {
  pos: [number, number, number];
  rotY: number;
  wing: HallId;
}

const WEST_X = -MOSQUE.halfW + 0.55; // -41.45
const EAST_X = MOSQUE.halfW - 0.55;  // +41.45
const NORTH_Z = MOSQUE.northZ + 0.55; // -39.45
const FACADE_IN_Z = MOSQUE.facadeZ - 0.55; // +19.45
const SOUTH_Z = MOSQUE.southZ - 0.55; // +73.45

/**
 * Curated balanced wall positions for the permanent woven calligraphy artworks.
 * Preserves architectural symmetry across the Qibla wall, West/East Sanctuary
 * galleries, and the grand Courtyard Riwaq.
 */
const CURATED_SLOT_BY_ID: Record<string, ArtworkWallSlot> = {
  // Qibla / North sanctuary wall flanking Mihrab & Quran shelves
  art_entrance_01: { pos: [-15, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
  art_turquoise_01: { pos: [15, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
  // West Interior Sanctuary Gallery
  art_gold_01: { pos: [WEST_X, 3.3, -25], rotY: Math.PI / 2, wing: 'turquoise' },
  art_typography_01: { pos: [WEST_X, 3.3, -10], rotY: Math.PI / 2, wing: 'turquoise' },
  art_ivory_01: { pos: [WEST_X, 3.3, 5], rotY: Math.PI / 2, wing: 'turquoise' },
  // East Interior Sanctuary Gallery (clear of Rotunda doorways z=-24.5±2 & z=10.5±2)
  art_night_01: { pos: [EAST_X, 3.3, -30], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  art_west_02: { pos: [EAST_X, 3.3, -9], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  art_east_02: { pos: [EAST_X, 3.3, 6], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  // Grand Courtyard Riwaq Colonnades
  art_courtyard_01: { pos: [WEST_X, 3.0, 44], rotY: Math.PI / 2, wing: 'entrance' },
  art_courtyard_02: { pos: [EAST_X, 3.0, 44], rotY: -Math.PI / 2, wing: 'entrance' },
};

/**
 * 66 dedicated, non-overlapping wall slots across the expanded 84m × 114m
 * Grand Haramain Mosque & Courtyard (>= 4.5m spacing, strictly clear of every
 * window, Rotunda doorway, Mihrab apse, Quran shelf, Asma tablet, and Wudu alcove).
 */
const WING_EXPANSION_SLOTS: Record<HallId, ArtworkWallSlot[]> = {
  // North Qibla outer wings (10 slots total, clear of [-11.5..+11.5])
  'night-exhibition': [
    { pos: [-20.5, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [20.5, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [-26, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [26, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [-31.5, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [31.5, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [-37, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [37, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [-15, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
    { pos: [15, 3.3, NORTH_Z], rotY: 0, wing: 'night-exhibition' },
  ],
  'royal-gold': [
    { pos: [-20.5, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
    { pos: [20.5, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
    { pos: [-26, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
    { pos: [26, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
    { pos: [-31.5, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
    { pos: [31.5, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
    { pos: [-37, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
    { pos: [37, 3.3, NORTH_Z], rotY: 0, wing: 'royal-gold' },
  ],
  // West Interior Sanctuary Gallery (11 slots along 60m wall)
  turquoise: [
    { pos: [WEST_X, 3.3, -35], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, -30], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, -20], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, -15], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, -5], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, 0], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, 10], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, 15], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, -25], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, -10], rotY: Math.PI / 2, wing: 'turquoise' },
    { pos: [WEST_X, 3.3, 5], rotY: Math.PI / 2, wing: 'turquoise' },
  ],
  // Interior South Facade outer piers (4 slots, clear of gates & Asma tablets)
  typography: [
    { pos: [-36.5, 3.3, FACADE_IN_Z], rotY: Math.PI, wing: 'typography' },
    { pos: [-29.5, 3.3, FACADE_IN_Z], rotY: Math.PI, wing: 'typography' },
    { pos: [29.5, 3.3, FACADE_IN_Z], rotY: Math.PI, wing: 'typography' },
    { pos: [36.5, 3.3, FACADE_IN_Z], rotY: Math.PI, wing: 'typography' },
  ],
  // East Interior Sanctuary Gallery (9 slots, clear of Rotunda doorways z=-24.5±2 & z=10.5±2)
  'ivory-minimalist': [
    { pos: [EAST_X, 3.3, -35], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, -19], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, -14], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, -4], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, 1], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, 16], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, -30], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, -9], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
    { pos: [EAST_X, 3.3, 6], rotY: -Math.PI / 2, wing: 'ivory-minimalist' },
  ],
  // Courtyard West, East & South Riwaq Colonnades (32 slots, clear of Wudu x∈[16.75..23.25])
  entrance: [
    // West Courtyard Riwaq
    { pos: [WEST_X, 3.0, 24], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 29], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 34], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 39], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 49], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 54], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 59], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 64], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [WEST_X, 3.0, 69], rotY: Math.PI / 2, wing: 'entrance' },
    // East Courtyard Riwaq
    { pos: [EAST_X, 3.0, 24], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 29], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 34], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 39], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 49], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 54], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 59], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 64], rotY: -Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 69], rotY: -Math.PI / 2, wing: 'entrance' },
    // South Courtyard Riwaq
    { pos: [-36, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [-30.5, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [-25, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [-19.5, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [-14, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [-8.5, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [-3, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [2.5, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [8, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [13, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [27.5, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    { pos: [33, 3.0, SOUTH_Z], rotY: Math.PI, wing: 'entrance' },
    // Reserved courtyard hero slots (for dynamic overflow)
    { pos: [WEST_X, 3.0, 44], rotY: Math.PI / 2, wing: 'entrance' },
    { pos: [EAST_X, 3.0, 44], rotY: -Math.PI / 2, wing: 'entrance' },
  ],
};

function slotKey(slot: ArtworkWallSlot): string {
  return `${slot.pos[0].toFixed(1)},${slot.pos[2].toFixed(1)}`;
}

/**
 * Deterministically assigns every artwork a unique, non-overlapping 3D wall slot.
 * Permanent curated works stay in balanced architectural positions while all
 * 50 CC0 Islamic art masterpieces + visitor creations fill the expanded wings
 * cleanly in the exact mosque wing specified by `artwork.hallId`.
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

  // Pass 2: Place remaining (CC0 heritage, visitor-created, or dynamic) works in their chosen wing
  const allFallbackSlots: ArtworkWallSlot[] = [
    ...WING_EXPANSION_SLOTS.turquoise,
    ...WING_EXPANSION_SLOTS['ivory-minimalist'],
    ...WING_EXPANSION_SLOTS['night-exhibition'],
    ...WING_EXPANSION_SLOTS.typography,
    ...WING_EXPANSION_SLOTS.entrance,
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
      // Safe deterministic courtyard expansion beyond the 66 dedicated slots
      const side = overflowIdx % 2 === 0 ? -1 : 1;
      const z = Math.min(MOSQUE.southZ - 3, 22 + Math.floor(overflowIdx / 2) * 5.2);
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
