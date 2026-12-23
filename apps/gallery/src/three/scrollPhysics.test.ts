import { describe, expect, it } from 'vitest';
import { HALL_LIST } from '../data/halls';
import {
  BASE_FOV,
  JOURNEY_END_Z,
  JOURNEY_START_Z,
  MAX_FOV,
  MAX_MOTION_FOV_BOOST,
  MIN_FOV,
  clampZoomFov,
  checkRotundaPortalTrigger,
  computeDynamicFov,
  computeGateTargetOpen,
  computeJourneyProgress,
  computeWalkBob,
  dampValue,
  detectHallFromPosition,
  findArtworkInLine,
  normalizeWheelDelta,
} from './scrollPhysics';

describe('scrollPhysics', () => {
  it('normalizes wheel deltas across pixel, line, and page modes and clamps spikes', () => {
    expect(normalizeWheelDelta(45, 0)).toBe(45);
    expect(normalizeWheelDelta(3, 1)).toBe(48);
    expect(normalizeWheelDelta(0.5, 2)).toBe(200);
    expect(normalizeWheelDelta(999, 0)).toBe(240);
    expect(normalizeWheelDelta(-10, 2)).toBe(-240);
  });

  it('damps monotonically and converges toward the target', () => {
    let val = 0;
    const target = 10;
    for (let i = 0; i < 20; i += 1) {
      const next = dampValue(val, target, 6, 1 / 60);
      expect(next).toBeGreaterThanOrEqual(val);
      expect(next).toBeLessThanOrEqual(target);
      val = next;
    }
    expect(val).toBeGreaterThan(8);
    expect(dampValue(target, target, 6, 1 / 60)).toBe(target);
  });

  it('clamps zoom FOV to [42, 72]', () => {
    expect(MIN_FOV).toBe(42);
    expect(MAX_FOV).toBe(72);
    expect(clampZoomFov(20)).toBe(42);
    expect(clampZoomFov(64)).toBe(64);
    expect(clampZoomFov(110)).toBe(72);
  });

  it('computes dynamic FOV boost with zero boost at rest and bounded boost at speed', () => {
    expect(computeDynamicFov(BASE_FOV, 0)).toBe(BASE_FOV);
    expect(computeDynamicFov(BASE_FOV, -5)).toBe(BASE_FOV);
    expect(computeDynamicFov(BASE_FOV, 6)).toBeCloseTo(BASE_FOV + MAX_MOTION_FOV_BOOST / 2, 5);
    expect(computeDynamicFov(BASE_FOV, 12)).toBeCloseTo(BASE_FOV + MAX_MOTION_FOV_BOOST, 5);
    expect(computeDynamicFov(MAX_FOV, 50)).toBe(MAX_FOV + MAX_MOTION_FOV_BOOST);
  });

  it('returns exact 0 walk bob at rest and bounds amplitude within ±0.022 during motion', () => {
    expect(computeWalkBob(Math.PI / 2, 0)).toBe(0);
    expect(computeWalkBob(Math.PI / 2, 0.15)).toBe(0);
    expect(computeWalkBob(Math.PI / 2, 6)).toBeCloseTo(0.022, 6);
    expect(computeWalkBob((3 * Math.PI) / 2, 12)).toBeCloseTo(-0.022, 6);
    expect(Math.abs(computeWalkBob(Math.PI / 2, 3))).toBeCloseTo(0.011, 6);
  });

  it('maps mosque Z depth cleanly from South Courtyard (0) to North Qibla Wall (1)', () => {
    expect(computeJourneyProgress(JOURNEY_START_Z)).toBe(0);
    expect(computeJourneyProgress(50)).toBe(0);
    expect(computeJourneyProgress(11)).toBeCloseTo(30 / 65, 4); // ~0.4615 Grand Sanctuary
    expect(computeJourneyProgress(-13.2)).toBeCloseTo(54.2 / 65, 4); // ~0.8338 Qibla
    expect(computeJourneyProgress(JOURNEY_END_Z)).toBe(1);
    expect(computeJourneyProgress(-40)).toBe(1);
  });

  it('detectHallFromPosition maps every HALL_LIST spawn to its own HallId', () => {
    for (const hall of HALL_LIST) {
      expect(detectHallFromPosition(hall.spawn[0], hall.spawn[2])).toBe(hall.id);
    }
    expect(detectHallFromPosition(0, 20)).toBe('entrance');
    expect(detectHallFromPosition(0, 0)).toBe('typography');
    expect(detectHallFromPosition(12, -16)).toBe('night-exhibition');
    expect(detectHallFromPosition(-14, 4)).toBe('turquoise');
    expect(detectHallFromPosition(14, 4)).toBe('ivory-minimalist');
    expect(detectHallFromPosition(0, -18)).toBe('royal-gold');
  });

  it('findArtworkInLine detects aligned artworks and picks the nearest match', () => {
    const slots = [
      { pos: [-25.45, 3.2, -14] as [number, number, number], rotY: Math.PI / 2 },
      { pos: [-25.45, 3.2, -2] as [number, number, number], rotY: Math.PI / 2 },
    ];

    const direct = findArtworkInLine({ x: -21.2, z: -2 }, slots);
    expect(direct?.pos).toEqual([-25.45, 3.2, -2]);

    // Too far laterally or behind wall -> null
    expect(findArtworkInLine({ x: -21.2, z: 4 }, slots)).toBeNull();
    expect(findArtworkInLine({ x: -27, z: -2 }, slots)).toBeNull();
    expect(findArtworkInLine({ x: 0, z: 0 }, slots)).toBeNull();

    // Closer to first artwork
    const closer = findArtworkInLine({ x: -22, z: -13.1 }, slots);
    expect(closer?.pos).toEqual([-25.45, 3.2, -14]);
  });

  it('computeGateTargetOpen opens within proximity radius and closes when far away', () => {
    expect(computeGateTargetOpen({ x: 0, z: 39.2 }, 0, 18)).toBe(0);
    expect(computeGateTargetOpen({ x: 0, z: 22.5 }, 0, 18)).toBe(1);
    expect(computeGateTargetOpen({ x: 0, z: 18 }, 0, 18)).toBe(1);
    expect(computeGateTargetOpen({ x: 14, z: 24 }, 14, 18)).toBe(1);
    expect(computeGateTargetOpen({ x: 14, z: 24 }, 0, 18)).toBe(0);
  });

  it('checkRotundaPortalTrigger detects East and West Mosque-to-Rotunda portals cleanly', () => {
    expect(checkRotundaPortalTrigger({ x: 0, z: 14.2 })).toBeNull();
    expect(checkRotundaPortalTrigger({ x: 24.5, z: 14.2 })).toBe('east');
    expect(checkRotundaPortalTrigger({ x: -24.5, z: 14.2 })).toBe('west');
    expect(checkRotundaPortalTrigger({ x: 24.5, z: 2.0 })).toBeNull();
  });
});
