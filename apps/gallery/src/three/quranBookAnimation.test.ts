import { describe, expect, it } from 'vitest';
import {
  REHAL_BOOK_REST_POS,
  easeInOutCubic,
  evaluateCoverAngle,
  evaluateFlightTransform,
  evaluatePageTurnAngle,
} from './quranBookAnimation';

describe('quranBookAnimation', () => {
  it('eases smoothly from 0 to 1 with clamping', () => {
    expect(easeInOutCubic(-0.5)).toBe(0);
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(1.5)).toBe(1);
  });

  it('interpolates flight transform cleanly with a mid-flight parabolic lift', () => {
    const origin: [number, number, number] = [-3.15, 2.55, -25.35];
    const target = REHAL_BOOK_REST_POS;

    const start = evaluateFlightTransform(origin, target, 0);
    expect(start.position).toEqual(origin);
    expect(start.scale).toBeCloseTo(0.62, 5);
    expect(start.rotation[2]).toBeCloseTo(Math.PI / 2, 5);

    const mid = evaluateFlightTransform(origin, target, 0.5);
    const linearMidY = (origin[1] + target[1]) / 2;
    expect(mid.position[1]).toBeCloseTo(linearMidY + 0.65, 5);
    expect(mid.position[2]).toBeGreaterThan((origin[2] + target[2]) / 2);

    const end = evaluateFlightTransform(origin, target, 1);
    expect(end.position[0]).toBeCloseTo(target[0], 5);
    expect(end.position[1]).toBeCloseTo(target[1], 5);
    expect(end.position[2]).toBeCloseTo(target[2], 5);
    expect(end.rotation[0]).toBeCloseTo(0.52, 5);
    expect(end.rotation[2]).toBeCloseTo(0, 5);
    expect(end.scale).toBeCloseTo(1, 5);
  });

  it('opens the RTL cover monotonically from 0 to 0.88π', () => {
    expect(evaluateCoverAngle(0)).toBe(0);
    expect(evaluateCoverAngle(0.5)).toBeGreaterThan(0);
    expect(evaluateCoverAngle(0.5)).toBeLessThan(Math.PI * 0.88);
    expect(evaluateCoverAngle(1)).toBeCloseTo(Math.PI * 0.88, 5);
  });

  it('sweeps turning leaf cleanly in opposite directions for next vs prev', () => {
    const nextStart = evaluatePageTurnAngle(0, 'next');
    const nextEnd = evaluatePageTurnAngle(1, 'next');
    expect(nextEnd).toBeGreaterThan(nextStart);

    const prevStart = evaluatePageTurnAngle(0, 'prev');
    const prevEnd = evaluatePageTurnAngle(1, 'prev');
    expect(prevEnd).toBeLessThan(prevStart);
  });
});
