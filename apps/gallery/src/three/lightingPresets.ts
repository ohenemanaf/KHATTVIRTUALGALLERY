export type TimeOfDay = 'dawn' | 'midday' | 'golden' | 'night';

export interface LightingPreset {
  id: TimeOfDay;
  label: string;
  arabicLabel: string;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  envSkyColor: string;
  envHorizonColor: string;
  envGroundColor: string;
  envIntensity: number;
  ceilingEmissive: number;
  chandelierIntensity: number;
  chandelierEmissive: number;
  mihrabIntensity: number;
  aisleLightIntensity: number;
  rainOfLightColor: string;
  rainOfLightOpacity: number;
  waterColor: string;
  exposure: number;
}

export const LIGHTING_PRESETS: Record<TimeOfDay, LightingPreset> = {
  dawn: {
    id: 'dawn',
    label: 'Dawn',
    arabicLabel: 'الفجر',
    skyColor: '#d8e2ee',
    fogColor: '#dfe5ee',
    fogNear: 40,
    fogFar: 118,
    sunPosition: [42, 16, 22],
    sunColor: '#ffe6cc',
    sunIntensity: 1.5,
    hemiSky: '#e8eef8',
    hemiGround: '#dcd7d2',
    hemiIntensity: 0.48,
    envSkyColor: '#d8e4f5',
    envHorizonColor: '#f7e5d5',
    envGroundColor: '#d4cfc8',
    envIntensity: 0.65,
    ceilingEmissive: 0.16,
    chandelierIntensity: 26,
    chandelierEmissive: 1.0,
    mihrabIntensity: 18,
    aisleLightIntensity: 14,
    rainOfLightColor: '#fff0dc',
    rainOfLightOpacity: 0.28,
    waterColor: '#c8dceb',
    exposure: 0.95,
  },
  midday: {
    id: 'midday',
    label: 'Midday',
    arabicLabel: 'الظهر',
    skyColor: '#dce9f5',
    fogColor: '#e6eef5',
    fogNear: 44,
    fogFar: 122,
    sunPosition: [24, 42, 34],
    sunColor: '#fffdf7',
    sunIntensity: 2.15,
    hemiSky: '#f4f9ff',
    hemiGround: '#e4e3de',
    hemiIntensity: 0.52,
    envSkyColor: '#eaf3ff',
    envHorizonColor: '#f5f8fc',
    envGroundColor: '#e2e0da',
    envIntensity: 0.72,
    ceilingEmissive: 0.18,
    chandelierIntensity: 20,
    chandelierEmissive: 0.85,
    mihrabIntensity: 14,
    aisleLightIntensity: 12,
    rainOfLightColor: '#fffef8',
    rainOfLightOpacity: 0.32,
    waterColor: '#cde1ee',
    exposure: 0.95,
  },
  golden: {
    id: 'golden',
    label: 'Golden',
    arabicLabel: 'المغرب',
    skyColor: '#f2dfca',
    fogColor: '#f0dfcc',
    fogNear: 38,
    fogFar: 112,
    sunPosition: [-44, 15, 26],
    sunColor: '#ffd096',
    sunIntensity: 2.25,
    hemiSky: '#ffedd6',
    hemiGround: '#dad1c5',
    hemiIntensity: 0.44,
    envSkyColor: '#f7e4cf',
    envHorizonColor: '#ffdcb3',
    envGroundColor: '#cfc5b8',
    envIntensity: 0.7,
    ceilingEmissive: 0.14,
    chandelierIntensity: 30,
    chandelierEmissive: 1.15,
    mihrabIntensity: 20,
    aisleLightIntensity: 15,
    rainOfLightColor: '#ffe2b8',
    rainOfLightOpacity: 0.42,
    waterColor: '#d8d5cf',
    exposure: 0.96,
  },
  night: {
    id: 'night',
    label: 'Night',
    arabicLabel: 'العشاء',
    skyColor: '#0f192b',
    fogColor: '#131f34',
    fogNear: 36,
    fogFar: 110,
    sunPosition: [22, 36, 30],
    sunColor: '#9bbce6',
    sunIntensity: 0.55,
    hemiSky: '#3b527a',
    hemiGround: '#2e3a52',
    hemiIntensity: 0.48,
    envSkyColor: '#1b2c48',
    envHorizonColor: '#253959',
    envGroundColor: '#171d29',
    envIntensity: 0.35,
    ceilingEmissive: 0.04,
    chandelierIntensity: 44,
    chandelierEmissive: 1.55,
    mihrabIntensity: 28,
    aisleLightIntensity: 18,
    rainOfLightColor: '#c6dcff',
    rainOfLightOpacity: 0.14,
    waterColor: '#1a2b44',
    exposure: 0.94,
  },
};

export const TIME_OF_DAY_LIST: LightingPreset[] = [
  LIGHTING_PRESETS.dawn,
  LIGHTING_PRESETS.midday,
  LIGHTING_PRESETS.golden,
  LIGHTING_PRESETS.night,
];

export function isTimeOfDay(value: string | null): value is TimeOfDay {
  return value === 'dawn' || value === 'midday' || value === 'golden' || value === 'night';
}
