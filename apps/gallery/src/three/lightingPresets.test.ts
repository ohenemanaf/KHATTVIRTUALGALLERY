import { describe, expect, it } from 'vitest';
import {
  LIGHTING_PRESETS,
  TIME_OF_DAY_LIST,
  isTimeOfDay,
  type TimeOfDay,
} from './lightingPresets';

describe('lightingPresets', () => {
  it('defines all four time-of-day presets in order', () => {
    expect(TIME_OF_DAY_LIST).toHaveLength(4);
    const expected: TimeOfDay[] = ['dawn', 'midday', 'golden', 'night'];
    expect(TIME_OF_DAY_LIST.map((p) => p.id)).toEqual(expected);
  });

  it('provides valid sun positions, positive intensities, and bounded exposure', () => {
    for (const preset of TIME_OF_DAY_LIST) {
      expect(LIGHTING_PRESETS[preset.id]).toBe(preset);
      expect(preset.sunPosition).toHaveLength(3);
      expect(preset.sunPosition[1]).toBeGreaterThan(0);
      expect(preset.sunIntensity).toBeGreaterThan(0);
      expect(preset.hemiIntensity).toBeGreaterThan(0);
      expect(preset.chandelierIntensity).toBeGreaterThan(0);
      expect(preset.mihrabIntensity).toBeGreaterThan(0);
      expect(preset.exposure).toBeGreaterThan(0.5);
      expect(preset.exposure).toBeLessThan(1.5);
      expect(preset.rainOfLightOpacity).toBeGreaterThanOrEqual(0);
      expect(preset.rainOfLightOpacity).toBeLessThanOrEqual(1);
    }
  });

  it('validates time-of-day query strings', () => {
    expect(isTimeOfDay('dawn')).toBe(true);
    expect(isTimeOfDay('midday')).toBe(true);
    expect(isTimeOfDay('golden')).toBe(true);
    expect(isTimeOfDay('night')).toBe(true);
    expect(isTimeOfDay('noon')).toBe(false);
    expect(isTimeOfDay(null)).toBe(false);
  });
});
