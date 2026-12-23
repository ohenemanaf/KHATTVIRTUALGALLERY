import { describe, expect, it } from 'vitest';
import {
  REHAL_BOOK_REST_POS,
  REHAL_CRADLE_TILT_X,
  REHAL_WING_DIHEDRAL,
  easeInOutCubic,
  evaluateBookWingAngles,
  evaluateFlightTransform,
  evaluatePageTurnAngle,
} from './quranBookAnimation';

describe('quranBookAnimation (two-wing Kursi rig)', () => {
  it('eases smoothly from 0 to 1 with clamping', () => {
    expect(easeInOutCubic(-0.5)).toBe(0);
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(1.5)).toBe(1);
  });

  it('interpolates flight from vertical shelf posture to negative-X cradle tilt facing UP & SOUTH', () => {
    const origin: [number, number, number] = [-3.15, 2.55, -25.35];
    const target = REHAL_BOOK_REST_POS;

    const start = evaluateFlightTransform(origin, target, 0);
    expect(start.position).toEqual(origin);
    expect(start.scale).toBeCloseTo(0.68, 5);
    expect(start.rotation).toEqual([0, 0, 0]);

    const mid = evaluateFlightTransform(origin, target, 0.5);
    const linearMidY = (origin[1] + target[1]) / 2;
    expect(mid.position[1]).toBeCloseTo(linearMidY + 0.55, 5);
    expect(mid.position[2]).toBeGreaterThan((origin[2] + target[2]) / 2);

    const end = evaluateFlightTransform(origin, target, 1);
    expect(end.position[0]).toBeCloseTo(target[0], 5);
    expect(end.position[1]).toBeCloseTo(target[1], 5);
    expect(end.position[2]).toBeCloseTo(target[2], 5);
    expect(end.rotation[0]).toBeCloseTo(REHAL_CRADLE_TILT_X, 5);
    expect(end.rotation[0]).toBeLessThan(0); // negative X faces +Y / +Z toward visitor
    expect(end.rotation[2]).toBe(0);
    expect(end.scale).toBeCloseTo(1, 5);
  });

  it('folds both wings symmetrically closed (0) and flush with the V-cradle open (1)', () => {
    const closed = evaluateBookWingAngles(0);
    expect(closed.leftWingY).toBeCloseTo(Math.PI / 2 - 0.02, 5);
    expect(closed.rightWingY).toBeCloseTo(-(Math.PI / 2 - 0.02), 5);

    const open = evaluateBookWingAngles(1);
    expect(open.leftWingY).toBeCloseTo(REHAL_WING_DIHEDRAL, 5);
    expect(open.rightWingY).toBeCloseTo(-REHAL_WING_DIHEDRAL, 5);

    const half = evaluateBookWingAngles(0.5);
    expect(half.leftWingY).toBeGreaterThan(open.leftWingY);
    expect(half.leftWingY).toBeLessThan(closed.leftWingY);
    expect(half.rightWingY).toBeCloseTo(-half.leftWingY, 5);
  });

  it('sweeps turning leaf symmetrically between the two cradle wing angles', () => {
    expect(evaluatePageTurnAngle(0, 'next')).toBeCloseTo(REHAL_WING_DIHEDRAL, 5);
    expect(evaluatePageTurnAngle(1, 'next')).toBeCloseTo(Math.PI - REHAL_WING_DIHEDRAL, 5);
    expect(evaluatePageTurnAngle(0, 'prev')).toBeCloseTo(Math.PI - REHAL_WING_DIHEDRAL, 5);
    expect(evaluatePageTurnAngle(1, 'prev')).toBeCloseTo(REHAL_WING_DIHEDRAL, 5);
  });
});
