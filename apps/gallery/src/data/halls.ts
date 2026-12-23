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
 * Continuous world geometry for the Grand White Mosque & Courtyard (in metres).
 * - Courtyard (Sahn): Z from +18 to +44, X from -26 to +26 (open sky)
 * - Grand Facade Wall: Z = +18 with 3 wide open arched portals to walk inside
 * - Main Mosque Interior: Z from -26 to +18, X from -26 to +26, H = 12m
 */
export const MOSQUE = {
  halfW: 26,
  northZ: -26,
  facadeZ: 18,
  southZ: 44,
  height: 12,
  domeRadius: 11,
  domeCenterZ: -4,
  pillarRadius: 0.58,
  /** Serene white marble reflecting pool in the center of the outer courtyard. */
  courtyardPool: { minX: -4.2, maxX: 4.2, minZ: 27.5, maxZ: 33.5 },
  /** Walk-in recessed Imam Mihrab apse extending forward beyond the North Qibla wall. */
  mihrabApse: { minX: -2.7, maxX: 2.7, minZ: -30.4, maxZ: -26.0 },
  /** Sheltered courtyard Riwaq ablution (wudu) alcove recessed in the South-East bay. */
  wuduAlcove: { minX: 8.75, maxX: 15.25, minZ: 41.75, maxZ: 43.7 },
  /** Open archways in the facade wall at Z = +18 that let visitors walk in/out. */
  portals: [
    { minX: -16.5, maxX: -11.5 },
    { minX: -4.5, maxX: 4.5 },
    { minX: 11.5, maxX: 16.5 },
  ],
} as const;

/** Coordinates (x, z) of all interior hypostyle pillars. */
export const INTERIOR_PILLARS: readonly [number, number][] = (() => {
  const xs = [-18, -10, 10, 18];
  const zs = [-18, -10, -2, 6, 14];
  const pts: [number, number][] = [];
  for (const x of xs) {
    for (const z of zs) {
      pts.push([x, z]);
    }
  }
  return pts;
})();

/** Coordinates (x, z) of outer courtyard (Riwaq) colonnade pillars. */
export const COURTYARD_PILLARS: readonly [number, number][] = (() => {
  const pts: [number, number][] = [];
  // West & East courtyard colonnades
  for (const z of [24, 30, 36, 41]) {
    pts.push([-22, z], [22, z]);
  }
  // South colonnade
  for (const x of [-16, -8, 0, 8, 16]) {
    pts.push([x, 41]);
  }
  return pts;
})();

export const ALL_PILLARS: readonly [number, number][] = [
  ...INTERIOR_PILLARS,
  ...COURTYARD_PILLARS,
];

/** Curated standing footprint hotspots for fast Matterport-style walkthrough. */
export const FLOOR_HOTSPOTS: readonly { id: string; x: number; z: number; rotY: number; label: string }[] = [
  { id: 'courtyard-south', x: 0, z: 36, rotY: 0, label: 'Courtyard South' },
  { id: 'pool-west', x: -7, z: 30.5, rotY: 0, label: 'Reflecting Pool West' },
  { id: 'pool-east', x: 7, z: 30.5, rotY: 0, label: 'Reflecting Pool East' },
  { id: 'grand-arch', x: 0, z: 21, rotY: 0, label: 'Grand Entrance Archway' },
  { id: 'sanctuary', x: 0, z: 7, rotY: 0, label: 'Grand Pillar Sanctuary' },
  { id: 'mihrab', x: 0, z: -14, rotY: 0, label: 'Mihrab & Minbar' },
  { id: 'imam-mihrab', x: 0, z: -28.1, rotY: 0, label: 'Imam Mihrab Apse' },
  { id: 'west-gallery', x: -21.2, z: -2, rotY: Math.PI / 2, label: 'West Colonnade Gallery' },
  { id: 'east-gallery', x: 21.2, z: -2, rotY: -Math.PI / 2, label: 'East Colonnade Gallery' },
  { id: 'wudu-alcove', x: 12, z: 38.6, rotY: Math.PI, label: 'Ablution Wing (Wudu)' },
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
    subtitle: 'Sunlit white marble plaza, reflecting pool & grand arches',
    spawn: [0, 1.75, 39.2],
    spawnYaw: 0,
  },
  typography: {
    ...BASE_WHITE,
    id: 'typography',
    name: 'Grand Pillar Sanctuary',
    arabicName: 'قاعة الأعمدة الكبرى',
    subtitle: 'Central dome, marble pillars & prayer mats',
    spawn: [0, 1.75, 11],
    spawnYaw: 0,
  },
  'royal-gold': {
    ...BASE_WHITE,
    id: 'royal-gold',
    name: 'Qibla Sanctuary',
    arabicName: 'جدار القبلة والمكتبة',
    subtitle: 'Tripartite arched Quran alcoves & calligraphy frieze',
    spawn: [0, 1.75, -13.2],
    spawnYaw: 0,
  },
  turquoise: {
    ...BASE_WHITE,
    id: 'turquoise',
    name: 'West Colonnade Gallery',
    arabicName: 'رواق المعرض الغربي',
    subtitle: 'Western wall artworks between marble pillars',
    spawn: [-21.2, 1.75, -2],
    spawnYaw: Math.PI / 2,
  },
  'ivory-minimalist': {
    ...BASE_WHITE,
    id: 'ivory-minimalist',
    name: 'East Colonnade Gallery',
    arabicName: 'رواق المعرض الشرقي',
    subtitle: 'Eastern wall artworks between marble pillars',
    spawn: [21.2, 1.75, -2],
    spawnYaw: -Math.PI / 2,
  },
  'night-exhibition': {
    ...BASE_WHITE,
    id: 'night-exhibition',
    name: 'North Qibla Alcoves',
    arabicName: 'أروقة القبلة الشمالية',
    subtitle: 'Calligraphic works flanking the Mihrab',
    spawn: [-12, 1.75, -16],
    spawnYaw: 0,
  },
};

export const HALL_LIST: HallDefinition[] = Object.values(HALLS);
