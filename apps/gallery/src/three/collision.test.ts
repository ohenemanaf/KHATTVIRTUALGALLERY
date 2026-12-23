import { describe, expect, it } from 'vitest';
import { BODY_RADIUS, resolveMovement } from './collision';
import { HALL_LIST, INTERIOR_PILLARS, MOSQUE, UMBRELLA_POSITIONS } from '../data/halls';
import {
  ROTUNDA_CENTER_X,
  ROTUNDA_CENTER_Z,
  ROTUNDA_NORTH_DOOR_Z,
  ROTUNDA_SOUTH_DOOR_Z,
  ROTUNDA_WORLD_R,
} from './rotundaWorldMath';

describe('resolveMovement (Grand Mosque & Courtyard collision)', () => {
  it('allows free walking through the central open archway between courtyard and interior', () => {
    const next = resolveMovement({ x: 0, z: MOSQUE.facadeZ + 2 }, { x: 0, z: MOSQUE.facadeZ - 2 });
    expect(next.z).toBe(MOSQUE.facadeZ - 2);
  });

  it('blocks walking through the solid part of the facade wall', () => {
    const from = { x: 12, z: MOSQUE.facadeZ + 2 };
    const next = resolveMovement(from, { x: 12, z: MOSQUE.facadeZ - 2 });
    expect(next.z).toBeGreaterThanOrEqual(MOSQUE.facadeZ + 0.45 + BODY_RADIUS - 0.01);
  });

  it('pushes visitor smoothly around an interior marble pillar', () => {
    const [px, pz] = INTERIOR_PILLARS[0];
    const next = resolveMovement({ x: px + 2, z: pz }, { x: px + 0.1, z: pz });
    const dist = Math.hypot(next.x - px, next.z - pz);
    expect(dist).toBeCloseTo(MOSQUE.pillarRadius + BODY_RADIUS, 3);
  });

  it('pushes visitor smoothly around every giant Medina courtyard umbrella shaft', () => {
    for (const [ux, uz] of UMBRELLA_POSITIONS) {
      const next = resolveMovement({ x: ux + 2, z: uz }, { x: ux + 0.1, z: uz });
      const dist = Math.hypot(next.x - ux, next.z - uz);
      expect(dist).toBeCloseTo(MOSQUE.pillarRadius + BODY_RADIUS, 3);
    }
  });

  it('clamps movement to the outer perimeter walls outside the Mihrab portal', () => {
    const next = resolveMovement({ x: 15, z: -30 }, { x: 15, z: -55 });
    expect(next.z).toBeCloseTo(MOSQUE.northZ + BODY_RADIUS);
  });

  it('allows walking inside the recessed Imam Mihrab apse and clamps to its walls', () => {
    const inside = resolveMovement({ x: 0, z: -38 }, { x: 0, z: -42.1 });
    expect(inside.x).toBeCloseTo(0, 2);
    expect(inside.z).toBeCloseTo(-42.1, 2);

    const pastBack = resolveMovement({ x: 0, z: -42.1 }, { x: 0, z: -50 });
    expect(pastBack.z).toBeCloseTo(MOSQUE.mihrabApse.minZ + BODY_RADIUS, 3);

    const sideClamp = resolveMovement({ x: 0, z: -42.1 }, { x: 5, z: -42.1 });
    expect(sideClamp.x).toBeCloseTo(MOSQUE.mihrabApse.maxX - BODY_RADIUS, 3);
  });

  it('keeps visitors out of the courtyard reflecting pool', () => {
    const next = resolveMovement({ x: 0, z: 58 }, { x: 0, z: 48 });
    expect(next.z).toBeGreaterThanOrEqual(MOSQUE.courtyardPool.maxZ + BODY_RADIUS - 0.01);
  });

  it('keeps visitors cleanly in front of the Wudu ablution alcove and pushes out inside it', () => {
    const inFront = resolveMovement({ x: 20, z: 67.5 }, { x: 20, z: 67.5 });
    expect(inFront.x).toBeCloseTo(20, 2);
    expect(inFront.z).toBeCloseTo(67.5, 2);

    const pushed = resolveMovement({ x: 20, z: 67.5 }, { x: 20, z: 72.5 });
    expect(pushed.z).toBeLessThanOrEqual(MOSQUE.wuduAlcove.minZ - BODY_RADIUS + 0.01);
  });

  it('keeps visitors behind crimson-velvet rope stanchions protecting artworks', () => {
    const wallX = -MOSQUE.halfW + 0.55;
    const barriers = [
      { pos: [wallX, 3.3, -10] as [number, number, number], rotY: Math.PI / 2, halfWidth: 1.9, depthFromWall: 1.15 },
    ];
    const inAisle = resolveMovement({ x: -36.5, z: -10 }, { x: -36.5, z: -10 }, barriers);
    expect(inAisle.x).toBeCloseTo(-36.5, 2);

    const crossedRope = resolveMovement({ x: -36.5, z: -10 }, { x: wallX + 0.4, z: -10 }, barriers);
    expect(crossedRope.x).toBeGreaterThanOrEqual(wallX + 1.15 + BODY_RADIUS - 0.01);
  });

  it('allows walking seamlessly from the Mosque into the live East Rotunda and back', () => {
    const intoSE = resolveMovement(
      { x: MOSQUE.halfW - 1, z: ROTUNDA_SOUTH_DOOR_Z },
      { x: MOSQUE.halfW + 2, z: ROTUNDA_SOUTH_DOOR_Z },
    );
    expect(intoSE.x).toBeGreaterThan(MOSQUE.halfW + 1.5);

    const pastOuter = resolveMovement(
      { x: ROTUNDA_CENTER_X + ROTUNDA_WORLD_R, z: ROTUNDA_CENTER_Z },
      { x: ROTUNDA_CENTER_X + ROTUNDA_WORLD_R + 12, z: ROTUNDA_CENTER_Z },
    );
    expect(pastOuter.x).toBeLessThanOrEqual(ROTUNDA_CENTER_X + ROTUNDA_WORLD_R + 4.6);

    const returnNE = resolveMovement(
      { x: MOSQUE.halfW + 2, z: ROTUNDA_NORTH_DOOR_Z },
      { x: MOSQUE.halfW - 2, z: ROTUNDA_NORTH_DOOR_Z },
    );
    expect(returnNE.x).toBeCloseTo(MOSQUE.halfW - 2, 2);
  });

  it('spawns every landmark waypoint in valid walkable space', () => {
    for (const wp of HALL_LIST) {
      const [sx, , sz] = wp.spawn;
      const resolved = resolveMovement({ x: sx, z: sz }, { x: sx, z: sz });
      expect(resolved.x).toBeCloseTo(sx, 2);
      expect(resolved.z).toBeCloseTo(sz, 2);
    }
  });
});
