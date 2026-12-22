import type { HallId } from '../contracts/artwork';

export interface HallDefinition {
  id: HallId;
  name: string;
  arabicName: string;
  subtitle: string;
  center: [number, number, number];
  spawn: [number, number, number];
  spawnYaw: number;
  size: [number, number]; // width (x), depth (z)
  height: number;
  /** Signature ceiling form; gives each white hall its own identity. */
  ceiling: 'dome' | 'star-skylight' | 'linear-skylight';
  wallColor: string;
  floorColor: string;
  ambientColor: string;
  ambientIntensity: number;
}

const WHITE = {
  wallColor: '#ffffff',
  floorColor: '#f6f6f4',
  ambientColor: '#ffffff',
  ambientIntensity: 0.55,
} as const;

/** Visitors arrive near the south doorway, facing the north artwork wall. */
function spawnFor(center: [number, number, number], depth: number): [number, number, number] {
  return [center[0], 1.7, center[2] + depth / 2 - 2.6];
}

function hall(
  def: Omit<HallDefinition, 'spawn' | 'spawnYaw' | keyof typeof WHITE>,
): HallDefinition {
  return { ...def, ...WHITE, spawn: spawnFor(def.center, def.size[1]), spawnYaw: 0 };
}

/**
 * Six white halls. Each hall is a closed room; visitors move between them via
 * the hall bar, directory or the arched return doorway.
 */
export const HALLS: Record<HallId, HallDefinition> = {
  entrance: hall({
    id: 'entrance',
    name: 'Grand Entrance Hall',
    arabicName: 'بهو الاستقبال الكبير',
    subtitle: 'White domed atrium',
    center: [0, 0, 0],
    size: [18, 18],
    height: 9,
    ceiling: 'dome',
  }),
  turquoise: hall({
    id: 'turquoise',
    name: 'Turquoise Collection',
    arabicName: 'مجموعة الفيروز',
    subtitle: 'Arcaded gallery with star skylight',
    center: [-22, 0, 0],
    size: [16, 14],
    height: 8,
    ceiling: 'star-skylight',
  }),
  'royal-gold': hall({
    id: 'royal-gold',
    name: 'Royal Gold Collection',
    arabicName: 'المجموعة الذهبية الملكية',
    subtitle: 'Arcaded gallery with star skylight',
    center: [22, 0, 0],
    size: [16, 14],
    height: 8,
    ceiling: 'star-skylight',
  }),
  typography: hall({
    id: 'typography',
    name: 'Contemporary Arabic Typography Hall',
    arabicName: 'قاعة الخط العربي المعاصر',
    subtitle: 'Long gallery under a linear light slot',
    center: [0, 0, -22],
    size: [16, 16],
    height: 8.5,
    ceiling: 'linear-skylight',
  }),
  'ivory-minimalist': hall({
    id: 'ivory-minimalist',
    name: 'Ivory Minimalist Collection',
    arabicName: 'مجموعة العاج البسيطة',
    subtitle: 'Quiet room under a linear light slot',
    center: [-22, 0, -22],
    size: [14, 14],
    height: 7.5,
    ceiling: 'linear-skylight',
  }),
  'night-exhibition': hall({
    id: 'night-exhibition',
    name: 'Night Exhibition Hall',
    arabicName: 'قاعة المعرض الليلي',
    subtitle: 'Secondary domed hall',
    center: [22, 0, -22],
    size: [14, 14],
    height: 8,
    ceiling: 'dome',
  }),
};

export const HALL_LIST: HallDefinition[] = Object.values(HALLS);

/** Axis-aligned rectangle on the floor plane (world coordinates). */
export interface FloorRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const BENCH = { length: 3.0, depth: 0.62, height: 0.44 } as const;

/** Bench footprint for a hall: one bench at the hall centre, facing the artwork wall. */
export function getBenchRect(h: HallDefinition): FloorRect {
  const [cx, , cz] = h.center;
  return {
    minX: cx - BENCH.length / 2,
    maxX: cx + BENCH.length / 2,
    minZ: cz - BENCH.depth / 2,
    maxZ: cz + BENCH.depth / 2,
  };
}
