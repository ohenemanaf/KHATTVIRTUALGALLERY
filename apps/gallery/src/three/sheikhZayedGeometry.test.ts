import { describe, expect, it } from 'vitest';
import {
  createGoldFinialCrescentGeometry,
  createHorseshoeArchSpandrelGeometry,
  createMerlonGeometry,
  createOnionDomeGeometry,
} from './sheikhZayedGeometry';

function assertValidGeometry(geo: import('three').BufferGeometry, minVerts = 20) {
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  expect(pos.count).toBeGreaterThanOrEqual(minVerts);
  expect(norm.count).toBe(pos.count);
  for (let i = 0; i < pos.count; i += 19) {
    expect(Number.isFinite(pos.getX(i))).toBe(true);
    expect(Number.isFinite(pos.getY(i))).toBe(true);
    expect(Number.isFinite(pos.getZ(i))).toBe(true);
    expect(Number.isFinite(norm.getX(i))).toBe(true);
  }
}

describe('sheikhZayedGeometry', () => {
  it('builds a valid bulbous onion dome geometry', () => {
    const geo = createOnionDomeGeometry(2.35, 3.15, 24);
    assertValidGeometry(geo, 100);
    geo.computeBoundingBox();
    expect(geo.boundingBox!.max.y).toBeCloseTo(3.15, 1);
    expect(geo.boundingBox!.max.x).toBeGreaterThanOrEqual(2.3);
    geo.dispose();
  });

  it('builds a valid gilded finial with crescent moon', () => {
    const geo = createGoldFinialCrescentGeometry(1.0);
    assertValidGeometry(geo, 100);
    geo.computeBoundingBox();
    expect(geo.boundingBox!.max.y).toBeGreaterThan(1.8);
    geo.dispose();
  });

  it('builds a valid horseshoe-pointed arch spandrel', () => {
    const geo = createHorseshoeArchSpandrelGeometry(6, 2.75, 0.62);
    assertValidGeometry(geo, 50);
    geo.computeBoundingBox();
    expect(geo.boundingBox!.min.x).toBeCloseTo(-3, 1);
    expect(geo.boundingBox!.max.x).toBeCloseTo(3, 1);
    expect(geo.boundingBox!.max.y).toBeCloseTo(2.75, 1);
    geo.dispose();
  });

  it('builds a valid trefoil roof parapet merlon', () => {
    const geo = createMerlonGeometry();
    assertValidGeometry(geo, 30);
    geo.computeBoundingBox();
    expect(geo.boundingBox!.max.y).toBeCloseTo(0.64, 1);
    geo.dispose();
  });
});
