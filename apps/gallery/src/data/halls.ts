import type { HallId } from '../contracts/artwork';

export interface HallDefinition {
  id: HallId;
  name: string;
  arabicName: string;
  subtitle: string;
  center: [number, number, number];
  spawn: [number, number, number];
  spawnYaw: number;
  size: [number, number];
  height: number;
  wallColor: string;
  floorColor: string;
  ambientColor: string;
  ambientIntensity: number;
}

/**
 * Continuous world geometry for the Grand Haramain-Scale White Mosque & Courtyard (in metres).
 * - Courtyard (Sahn): Z from +20 to +74, X from -42 to +42 (open sky, 12 Medina shading umbrellas)
 * - Grand Facade Wall: Z = +20 with 3 wide open arched portals to walk inside
 * - Main Mosque Interior: Z from -40 to +20, X from -42 to +42, H = 14m (84m × 114m complex)
 */
export const MOSQUE = {
  halfW: 42,
  northZ: -40,
  facadeZ: 20,
  southZ: 74,
  height: 14,
  domeRadius: 14,
  domeCenterZ: -10,
  pillarRadius: 0.62,
  /** Serene white marble reflecting pool & central fountain in the grand courtyard. */
  courtyardPool: { minX: -6.5, maxX: 6.5, minZ: 42.5, maxZ: 51.5 },
  /** Walk-in recessed Imam Mihrab apse extending forward beyond the North Qibla wall. */
  mihrabApse: { minX: -2.7, maxX: 2.7, minZ: -44.4, maxZ: -40.0 },
  /** Sheltered courtyard Riwaq ablution (wudu) alcove recessed in the South-East bay. */
  wuduAlcove: { minX: 16.75, maxX: 23.25, minZ: 71.75, maxZ: 73.7 },
  /** Open archways in the facade wall at Z = +20 that let visitors walk in/out. */
  portals: [
    { minX: -24.5, maxX: -19.5 },
    { minX: -5.0, maxX: 5.0 },
    { minX: 19.5, maxX: 24.5 },
  ],
} as const;

/** Coordinates (x, z) of the 12 wide-spaced interior sculptural tree-columns framing the central dome. */
export const INTERIOR_PILLARS: readonly [number, number][] = [
  // Inner nave framing the 28m central dome
  [-15.5, -26],
  [15.5, -26],
  [-15.5, -10],
  [15.5, -10],
  [-15.5, 6],
  [15.5, 6],
  // Outer side galleries
  [-30.5, -26],
  [30.5, -26],
  [-30.5, -10],
  [30.5, -10],
  [-30.5, 6],
  [30.5, 6],
];

/** Coordinates (x, z) of the 12 giant Al-Masjid an-Nabawi–style courtyard shading umbrellas. */
export const UMBRELLA_POSITIONS: readonly [number, number][] = (() => {
  const pts: [number, number][] = [];
  for (const z of [32, 47, 62]) {
    pts.push([-26, z], [-14, z], [14, z], [26, z]);
  }
  return pts;
})();

/** Coordinates (x, z) of outer courtyard (Riwaq) colonnade pillars. */
export const COURTYARD_PILLARS: readonly [number, number][] = (() => {
  const pts: [number, number][] = [];
  // West & East courtyard colonnades
  for (const z of [26, 33, 40, 47, 54, 61, 69]) {
    pts.push([-37.5, z], [37.5, z]);
  }
  // South colonnade
  for (const x of [-30, -22.5, -15, -7.5, 0, 7.5, 15, 22.5, 30]) {
    pts.push([x, 69]);
  }
  return pts;
})();

export const ALL_PILLARS: readonly [number, number][] = [
  ...INTERIOR_PILLARS,
  ...COURTYARD_PILLARS,
  ...UMBRELLA_POSITIONS,
];

/** Curated standing footprint hotspots for fast Matterport-style walkthrough. */
export const FLOOR_HOTSPOTS: readonly { id: string; x: number; z: number; rotY: number; label: string }[] = [
  { id: 'courtyard-south', x: 0, z: 65, rotY: 0, label: 'Courtyard South' },
  { id: 'pool-west', x: -9.5, z: 47, rotY: 0, label: 'Fountain Pool West' },
  { id: 'pool-east', x: 9.5, z: 47, rotY: 0, label: 'Fountain Pool East' },
  { id: 'umbrella-west', x: -20, z: 40, rotY: 0, label: 'West Umbrella Plaza' },
  { id: 'umbrella-east', x: 20, z: 40, rotY: 0, label: 'East Umbrella Plaza' },
  { id: 'grand-arch', x: 0, z: 23.5, rotY: 0, label: 'Grand Entrance Archway' },
  { id: 'sanctuary', x: 0, z: 8, rotY: 0, label: 'Grand Pillar Sanctuary' },
  { id: 'mihrab', x: 0, z: -26, rotY: 0, label: 'Mihrab & Minbar' },
  { id: 'imam-mihrab', x: 0, z: -42.1, rotY: 0, label: 'Imam Mihrab Apse' },
  { id: 'west-gallery', x: -36.5, z: -10, rotY: Math.PI / 2, label: 'West Colonnade Gallery' },
  { id: 'east-gallery', x: 36.5, z: -10, rotY: -Math.PI / 2, label: 'East Colonnade Gallery' },
  { id: 'wudu-alcove', x: 20, z: 67.5, rotY: Math.PI, label: 'Ablution Wing (Wudu)' },
];

const BASE_WHITE = {
  center: [0, 0, 0] as [number, number, number],
  size: [MOSQUE.halfW * 2, MOSQUE.southZ - MOSQUE.northZ] as [number, number],
  height: MOSQUE.height,
  wallColor: '#ffffff',
  floorColor: '#f7f7f5',
  ambientColor: '#ffffff',
  ambientIntensity: 0.65,
};

/**
 * Six landmark waypoints across the single continuous Grand Mosque complex.
 * Keeps existing HallId keys so ArtworkV1 contracts and tests remain 100% compatible.
 */
export const HALLS: Record<HallId, HallDefinition> = {
  entrance: {
    ...BASE_WHITE,
    id: 'entrance',
    name: 'Outer Courtyard (Sahn)',
    arabicName: 'الصحن الخارجي',
    subtitle: 'Grand marble plaza, 12 Medina shading umbrellas & central fountain',
    spawn: [0, 1.75, 65.5],
    spawnYaw: 0,
  },
  typography: {
    ...BASE_WHITE,
    id: 'typography',
    name: 'Grand Pillar Sanctuary',
    arabicName: 'قاعة الأعمدة الكبرى',
    subtitle: '28m central dome, 12 tree-columns & hanging chandeliers',
    spawn: [0, 1.75, 11],
    spawnYaw: 0,
  },
  'royal-gold': {
    ...BASE_WHITE,
    id: 'royal-gold',
    name: 'Qibla Sanctuary',
    arabicName: 'جدار القبلة والمكتبة',
    subtitle: 'Recessed Imam Mihrab, Quran alcoves & calligraphy frieze',
    spawn: [0, 1.75, -26.5],
    spawnYaw: 0,
  },
  turquoise: {
    ...BASE_WHITE,
    id: 'turquoise',
    name: 'West Colonnade Gallery',
    arabicName: 'رواق المعرض الغربي',
    subtitle: 'Western sanctuary gallery exhibiting Islamic art & calligraphy',
    spawn: [-36.5, 1.75, -10],
    spawnYaw: Math.PI / 2,
  },
  'ivory-minimalist': {
    ...BASE_WHITE,
    id: 'ivory-minimalist',
    name: 'East Colonnade Gallery',
    arabicName: 'رواق المعرض الشرقي',
    subtitle: 'Eastern sanctuary gallery linking to the live circular Rotunda',
    spawn: [36.5, 1.75, -10],
    spawnYaw: -Math.PI / 2,
  },
  'night-exhibition': {
    ...BASE_WHITE,
    id: 'night-exhibition',
    name: 'North Qibla Alcoves',
    arabicName: 'أروقة القبلة الشمالية',
    subtitle: 'Grand Qibla wall wings flanking the Mihrab & Quran shelves',
    spawn: [-16, 1.75, -30],
    spawnYaw: 0,
  },
};

export const HALL_LIST: HallDefinition[] = Object.values(HALLS);
