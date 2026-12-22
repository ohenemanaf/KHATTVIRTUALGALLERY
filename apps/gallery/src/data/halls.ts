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
  wallColor: string;
  accentColor: string;
  floorColor: string;
  ambientColor: string;
  ambientIntensity: number;
  isNight?: boolean;
}

/**
 * Spatial layout of the 6 connected museum halls.
 * Grand Entrance Hall is at (0, 0, 0).
 * Wings branch out cleanly along cardinal and diagonal axes.
 */
export const HALLS: Record<HallId, HallDefinition> = {
  entrance: {
    id: 'entrance',
    name: 'Grand Entrance Hall',
    arabicName: 'بهو الاستقبال الكبير',
    subtitle: 'Octagonal Domed Atrium & Central Medallion',
    center: [0, 0, 0],
    spawn: [0, 1.7, 6.5],
    spawnYaw: 0,
    size: [18, 18],
    height: 11,
    wallColor: '#f3ede2',
    accentColor: '#c9a24d',
    floorColor: '#e8e0d2',
    ambientColor: '#fff6e8',
    ambientIntensity: 0.75,
  },
  turquoise: {
    id: 'turquoise',
    name: 'Turquoise Collection',
    arabicName: 'مجموعة الفيروز',
    subtitle: 'Samarkand-Inspired Glazed Geometry',
    center: [-22, 0, 0],
    spawn: [-16, 1.7, 0],
    spawnYaw: Math.PI / 2,
    size: [16, 14],
    height: 8.5,
    wallColor: '#edf3f2',
    accentColor: '#167c80',
    floorColor: '#dfeae8',
    ambientColor: '#e6f7f7',
    ambientIntensity: 0.72,
  },
  'royal-gold': {
    id: 'royal-gold',
    name: 'Royal Gold Collection',
    arabicName: 'المجموعة الذهبية الملكية',
    subtitle: 'Illuminated Manuscript & Gilded Forms',
    center: [22, 0, 0],
    spawn: [16, 1.7, 0],
    spawnYaw: -Math.PI / 2,
    size: [16, 14],
    height: 8.5,
    wallColor: '#1d1c1a',
    accentColor: '#d4af37',
    floorColor: '#25221e',
    ambientColor: '#ffe7b3',
    ambientIntensity: 0.45,
  },
  typography: {
    id: 'typography',
    name: 'Contemporary Arabic Typography Hall',
    arabicName: 'قاعة الخط العربي المعاصر',
    subtitle: 'Interwoven Bilingual Calligraphic Systems',
    center: [0, 0, -22],
    spawn: [0, 1.7, -16],
    spawnYaw: 0,
    size: [16, 16],
    height: 9.0,
    wallColor: '#f1f3ef',
    accentColor: '#0f5c4d',
    floorColor: '#e4e7e0',
    ambientColor: '#f2faf5',
    ambientIntensity: 0.75,
  },
  'ivory-minimalist': {
    id: 'ivory-minimalist',
    name: 'Ivory Minimalist Collection',
    arabicName: 'مجموعة العاج البسيطة',
    subtitle: 'Pure Proportion, Light & Negative Space',
    center: [-22, 0, -22],
    spawn: [-16, 1.7, -22],
    spawnYaw: Math.PI / 2,
    size: [14, 14],
    height: 8.0,
    wallColor: '#faf8f3',
    accentColor: '#b89f72',
    floorColor: '#f0ece1',
    ambientColor: '#ffffff',
    ambientIntensity: 0.85,
  },
  'night-exhibition': {
    id: 'night-exhibition',
    name: 'Night Exhibition Hall',
    arabicName: 'قاعة المعرض الليلي',
    subtitle: 'Nocturnal Contemplation & Starlit Oculus',
    center: [22, 0, -22],
    spawn: [16, 1.7, -22],
    spawnYaw: -Math.PI / 2,
    size: [14, 14],
    height: 9.5,
    wallColor: '#0d1424',
    accentColor: '#6ec1c4',
    floorColor: '#11192c',
    ambientColor: '#7ea6e0',
    ambientIntensity: 0.32,
    isNight: true,
  },
};

export const HALL_LIST: HallDefinition[] = Object.values(HALLS);
