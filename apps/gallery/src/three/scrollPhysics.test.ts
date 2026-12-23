import { describe, expect, it } from 'vitest';
import { HALL_LIST, MOSQUE } from '../data/halls';
import { ROTUNDA_SOUTH_DOOR_Z } from './rotundaWorldMath';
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
    expect(computeJourneyProgress(80)).toBe(0);
    const span = JOURNEY_START_Z - JOURNEY_END_Z;
    expect(computeJourneyProgress(11)).toBeCloseTo((JOURNEY_START_Z - 11) / span, 4);
    expect(computeJourneyProgress(-26.5)).toBeCloseTo((JOURNEY_START_Z - -26.5) / span, 4);
    expect(computeJourneyProgress(JOURNEY_END_Z)).toBe(1);
    expect(computeJourneyProgress(-60)).toBe(1);
  });

  it('detectHallFromPosition maps every HALL_LIST spawn to its own HallId', () => {
    for (const hall of HALL_LIST) {
      expect(detectHallFromPosition(hall.spawn[0], hall.spawn[2])).toBe(hall.id);
    }
    expect(detectHallFromPosition(0, 26)).toBe('entrance');
    expect(detectHallFromPosition(0, 0)).toBe('typography');
    expect(detectHallFromPosition(18, -30)).toBe('night-exhibition');
    expect(detectHallFromPosition(-26, 4)).toBe('turquoise');
    expect(detectHallFromPosition(26, 4)).toBe('ivory-minimalist');
    expect(detectHallFromPosition(0, -30)).toBe('royal-gold');
  });

  it('findArtworkInLine detects aligned artworks and picks the nearest match', () => {
    const slots = [
      { pos: [-41.45, 3.3, -25] as [number, number, number], rotY: Math.PI / 2 },
      { pos: [-41.45, 3.3, -10] as [number, number, number], rotY: Math.PI / 2 },
    ];

    const direct = findArtworkInLine({ x: -37.2, z: -10 }, slots);
    expect(direct?.pos).toEqual([-41.45, 3.3, -10]);

    // Too far laterally or behind wall -> null
    expect(findArtworkInLine({ x: -37.2, z: 4 }, slots)).toBeNull();
    expect(findArtworkInLine({ x: -43, z: -10 }, slots)).toBeNull();
    expect(findArtworkInLine({ x: 0, z: 0 }, slots)).toBeNull();

    // Closer to first artwork
    const closer = findArtworkInLine({ x: -38, z: -24.1 }, slots);
    expect(closer?.pos).toEqual([-41.45, 3.3, -25]);
  });

  it('computeGateTargetOpen opens within proximity radius and closes when far away', () => {
    expect(computeGateTargetOpen({ x: 0, z: 65.5 }, 0, MOSQUE.facadeZ)).toBe(0);
    expect(computeGateTargetOpen({ x: 0, z: MOSQUE.facadeZ + 4.5 }, 0, MOSQUE.facadeZ)).toBe(1);
    expect(computeGateTargetOpen({ x: 0, z: MOSQUE.facadeZ }, 0, MOSQUE.facadeZ)).toBe(1);
    expect(computeGateTargetOpen({ x: 22, z: MOSQUE.facadeZ + 6 }, 22, MOSQUE.facadeZ)).toBe(1);
    expect(computeGateTargetOpen({ x: 22, z: MOSQUE.facadeZ + 6 }, 0, MOSQUE.facadeZ)).toBe(0);
  });

  it('checkRotundaPortalTrigger detects East and West Mosque-to-Rotunda portals cleanly', () => {
    expect(checkRotundaPortalTrigger({ x: 0, z: ROTUNDA_SOUTH_DOOR_Z })).toBeNull();
    expect(checkRotundaPortalTrigger({ x: MOSQUE.halfW - 1.5, z: ROTUNDA_SOUTH_DOOR_Z })).toBe('east');
    expect(checkRotundaPortalTrigger({ x: -MOSQUE.halfW + 1.5, z: ROTUNDA_SOUTH_DOOR_Z })).toBe('west');
    expect(checkRotundaPortalTrigger({ x: MOSQUE.halfW - 1.5, z: -2.0 })).toBeNull();
  });
});
