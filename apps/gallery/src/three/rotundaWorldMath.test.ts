import { describe, expect, it } from 'vitest';
import {
  ROTUNDA_BODY_HALF_W,
  ROTUNDA_BODY_HEIGHT,
  ROTUNDA_CENTER_X,
  ROTUNDA_CENTER_Z,
  ROTUNDA_DOOR_HALF_W,
  ROTUNDA_DOOR_HEIGHT,
  ROTUNDA_NORTH_DOOR_Z,
  ROTUNDA_SOUTH_DOOR_Z,
  ROTUNDA_WORLD_ARC,
  ROTUNDA_WORLD_R,
  getEmbeddedRotundaArtworkPlacements,
  isInRotundaDoorwayZ,
  projectToEmbeddedRotunda,
  sampleEmbeddedRotunda,
} from './rotundaWorldMath';

describe('rotundaWorldMath', () => {
  it('joins the South-East Mosque doorway flush at s = 0 heading pure East', () => {
    const s0 = sampleEmbeddedRotunda(0, 0, 0);
    expect(s0.position[0]).toBeCloseTo(ROTUNDA_CENTER_X, 4);
    expect(s0.position[2]).toBeCloseTo(ROTUNDA_SOUTH_DOOR_Z, 4);
    expect(s0.hw).toBeCloseTo(ROTUNDA_DOOR_HALF_W, 4);
    expect(s0.height).toBeCloseTo(ROTUNDA_DOOR_HEIGHT, 4);
    expect(s0.headingYaw).toBeCloseTo(-Math.PI / 2, 4);
  });

  it('joins the North-East Mosque doorway flush at s = totalArc heading pure West', () => {
    const sEnd = sampleEmbeddedRotunda(ROTUNDA_WORLD_ARC, 0, 0);
    expect(sEnd.position[0]).toBeCloseTo(ROTUNDA_CENTER_X, 4);
    expect(sEnd.position[2]).toBeCloseTo(ROTUNDA_NORTH_DOOR_Z, 4);
    expect(sEnd.hw).toBeCloseTo(ROTUNDA_DOOR_HALF_W, 4);
    expect(sEnd.height).toBeCloseTo(ROTUNDA_DOOR_HEIGHT, 4);
    expect(sEnd.headingYaw).toBeCloseTo(Math.PI / 2, 4);
  });

  it('reaches full width and height at the East apex heading pure North', () => {
    const mid = sampleEmbeddedRotunda(ROTUNDA_WORLD_ARC / 2, 0, 0);
    expect(mid.position[0]).toBeCloseTo(ROTUNDA_CENTER_X + ROTUNDA_WORLD_R, 4);
    expect(mid.position[2]).toBeCloseTo(ROTUNDA_CENTER_Z, 4);
    expect(mid.hw).toBeCloseTo(ROTUNDA_BODY_HALF_W, 4);
    expect(mid.height).toBeCloseTo(ROTUNDA_BODY_HEIGHT, 4);
    expect(mid.headingYaw).toBeCloseTo(0, 4);
  });

  it('places 10 artworks symmetrically (5 Left, 5 Right) with Pair 0 visible from the SE doorway', () => {
    const items = getEmbeddedRotundaArtworkPlacements(10);
    expect(items).toHaveLength(10);
    expect(items.filter((p) => p.side === 'left')).toHaveLength(5);
    expect(items.filter((p) => p.side === 'right')).toHaveLength(5);
    // Pair 0 sits near s = 7.5, directly East and slightly North of the SE doorway (26, 14.8)
    expect(items[0].pos[0]).toBeGreaterThan(ROTUNDA_CENTER_X + 4);
    expect(items[1].pos[0]).toBeGreaterThan(ROTUNDA_CENTER_X + 6);
  });

  it('detects doorway Z ranges and projects world points onto the curved arc', () => {
    expect(isInRotundaDoorwayZ(ROTUNDA_SOUTH_DOOR_Z, 0.65)).toBe(true);
    expect(isInRotundaDoorwayZ(ROTUNDA_NORTH_DOOR_Z, 0.65)).toBe(true);
    expect(isInRotundaDoorwayZ(0, 0.65)).toBe(false);

    const proj = projectToEmbeddedRotunda(ROTUNDA_CENTER_X + ROTUNDA_WORLD_R, ROTUNDA_CENTER_Z);
    expect(proj.theta).toBeCloseTo(Math.PI / 2, 4);
    expect(proj.r).toBeCloseTo(ROTUNDA_WORLD_R, 4);
    expect(proj.tangentYaw).toBeCloseTo(0, 4);
  });
});
