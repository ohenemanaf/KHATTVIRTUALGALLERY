import { describe, expect, it } from 'vitest';
import {
  ROTUNDA_BAY_ARC,
  ROTUNDA_ENTRY_PAD,
  ROTUNDA_LOOP_PITCH,
  ROTUNDA_RADIUS,
  computeCircularLayout,
  getArtworkCircularPlacement,
  getVisiblePairRange,
  sampleRotundaPoint,
} from './circularGalleryMath';

describe('circularGalleryMath', () => {
  it('lays out 10 artworks symmetrically (5 Left + 5 Right) on a level curved arc', () => {
    const layout = computeCircularLayout(10);
    expect(layout.leftCount).toBe(5);
    expect(layout.rightCount).toBe(5);
    expect(layout.pairCount).toBe(5);
    expect(layout.usesHelix).toBe(false);
    expect(layout.totalArc).toBeCloseTo(5 * ROTUNDA_BAY_ARC + ROTUNDA_ENTRY_PAD * 2, 5);
  });

  it('scales 1000 artworks to 500 Left + 500 Right as a non-overlapping helical spiral', () => {
    const layout = computeCircularLayout(1000);
    expect(layout.leftCount).toBe(500);
    expect(layout.rightCount).toBe(500);
    expect(layout.pairCount).toBe(500);
    expect(layout.usesHelix).toBe(true);
    expect(layout.totalRevolutions).toBeGreaterThan(15);

    const s0 = sampleRotundaPoint(0, layout);
    const sOneLoop = sampleRotundaPoint(2 * Math.PI * ROTUNDA_RADIUS, layout);
    expect(sOneLoop.elevation - s0.elevation).toBeCloseTo(ROTUNDA_LOOP_PITCH, 5);
    expect(ROTUNDA_LOOP_PITCH).toBeGreaterThan(8.4);

    // Virtualization window stays strictly O(1) (<= 13 pairs) anywhere along the 1000-work spiral
    const [start, end] = getVisiblePairRange(layout.totalArc / 2, layout.pairCount);
    expect(end - start + 1).toBeLessThanOrEqual(13);
    expect(start).toBeGreaterThan(0);
    expect(end).toBeLessThan(layout.pairCount - 1);
  });

  it('aligns headingYaw with the circular tangent vector and faces every artwork toward centerline', () => {
    const layout = computeCircularLayout(20);
    for (const s of [0, 8, 22, 48, 70]) {
      const sample = sampleRotundaPoint(s, layout);
      const fwdX = -Math.sin(sample.headingYaw);
      const fwdZ = -Math.cos(sample.headingYaw);
      expect(fwdX).toBeCloseTo(sample.tangent[0], 5);
      expect(fwdZ).toBeCloseTo(sample.tangent[1], 5);
    }

    for (let i = 0; i < 20; i += 1) {
      const placement = getArtworkCircularPlacement(i, layout);
      const center = sampleRotundaPoint(placement.arcS, layout);
      const toCenterX = center.position[0] - placement.pos[0];
      const toCenterZ = center.position[2] - placement.pos[2];
      const len = Math.hypot(toCenterX, toCenterZ);
      const nx = Math.sin(placement.rotY);
      const nz = Math.cos(placement.rotY);
      const dot = (toCenterX / len) * nx + (toCenterZ / len) * nz;
      expect(dot).toBeCloseTo(1, 4);
    }
  });
});
