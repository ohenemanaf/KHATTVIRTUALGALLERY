import { describe, expect, it } from 'vitest';
import { createTimberTreeColumnGeometry } from './timberTreeGeometry';

describe('createTimberTreeColumnGeometry', () => {
  it('generates valid merged geometry with positions, normals, and UVs', () => {
    const geo = createTimberTreeColumnGeometry(12);
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');

    expect(pos.count).toBeGreaterThan(1000);
    expect(norm.count).toBe(pos.count);
    expect(uv.count).toBe(pos.count);

    for (let i = 0; i < pos.count; i += 37) {
      expect(Number.isFinite(pos.getX(i))).toBe(true);
      expect(Number.isFinite(pos.getY(i))).toBe(true);
      expect(Number.isFinite(pos.getZ(i))).toBe(true);
      expect(Number.isFinite(norm.getX(i))).toBe(true);
    }

    geo.dispose();
  });

  it('matches sanctuary height and preserves ground-level walkway clearance', () => {
    const geo = createTimberTreeColumnGeometry(12);
    geo.computeBoundingBox();
    const box = geo.boundingBox!;

    expect(box.min.y).toBeGreaterThanOrEqual(-0.2);
    expect(box.max.y).toBeGreaterThanOrEqual(11.8);
    expect(box.max.y).toBeLessThanOrEqual(12.2);

    // Wide fanning canopy stays clear of facade walls & central dome
    const maxCanopyR = Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z));
    expect(maxCanopyR).toBeGreaterThanOrEqual(3.3);
    expect(maxCanopyR).toBeLessThanOrEqual(3.7);

    // Lower trunk vertices stay tight inside pillar collision footprint
    const pos = geo.getAttribute('position');
    let maxTrunkR = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < 2.0) {
        const r = Math.hypot(pos.getX(i), pos.getZ(i));
        if (r > maxTrunkR) maxTrunkR = r;
      }
    }
    expect(maxTrunkR).toBeLessThanOrEqual(0.65);

    geo.dispose();
  });
});
