import { describe, expect, it } from 'vitest';
import { BODY_RADIUS, resolveMovement } from './collision';
import { HALLS, HALL_LIST, getBenchRect } from '../data/halls';

const entrance = HALLS.entrance; // centre (0,0,0), 18 x 18

describe('resolveMovement (collision)', () => {
  it('allows free movement in open floor space', () => {
    const next = resolveMovement(entrance, { x: 4, z: 5 }, { x: 4.2, z: 4.8 });
    expect(next).toEqual({ x: 4.2, z: 4.8 });
  });

  it('stops the visitor at the north wall', () => {
    const next = resolveMovement(entrance, { x: 4, z: -8 }, { x: 4, z: -20 });
    expect(next.z).toBeCloseTo(-9 + BODY_RADIUS);
  });

  it('stops the visitor at the east wall', () => {
    const next = resolveMovement(entrance, { x: 8, z: 3 }, { x: 30, z: 3 });
    expect(next.x).toBeCloseTo(9 - BODY_RADIUS);
  });

  it('blocks walking through the bench', () => {
    const bench = getBenchRect(entrance);
    const from = { x: 0, z: bench.maxZ + BODY_RADIUS + 0.05 };
    const next = resolveMovement(entrance, from, { x: 0, z: 0 });
    expect(next.z).toBe(from.z);
  });

  it('slides along the bench instead of sticking', () => {
    const bench = getBenchRect(entrance);
    const from = { x: 0, z: bench.maxZ + BODY_RADIUS + 0.05 };
    const next = resolveMovement(entrance, from, { x: 0.3, z: 0 });
    expect(next.x).toBeCloseTo(0.3);
    expect(next.z).toBe(from.z);
  });

  it('spawns every visitor inside the walkable area, clear of the bench, facing north', () => {
    for (const hall of HALL_LIST) {
      const [sx, , sz] = hall.spawn;
      const resolved = resolveMovement(hall, { x: sx, z: sz }, { x: sx, z: sz });
      expect(resolved).toEqual({ x: sx, z: sz });
      expect(hall.spawnYaw).toBe(0);
    }
  });
});
