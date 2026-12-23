export const ROTUNDA_RADIUS = 24.0;
export const ROTUNDA_HALF_WIDTH = 5.5;
export const ROTUNDA_INNER_RADIUS = ROTUNDA_RADIUS - ROTUNDA_HALF_WIDTH; // 18.5m (Left wall)
export const ROTUNDA_OUTER_RADIUS = ROTUNDA_RADIUS + ROTUNDA_HALF_WIDTH; // 29.5m (Right wall)
export const ROTUNDA_WALL_HEIGHT = 8.4;
export const ROTUNDA_BAY_ARC = 6.2;
export const ROTUNDA_ENTRY_PAD = 6.0;
export const ROTUNDA_LOOP_PITCH = 10.5;

export interface CircularLayout {
  artworkCount: number;
  pairCount: number;
  leftCount: number;
  rightCount: number;
  totalArc: number;
  totalRevolutions: number;
  usesHelix: boolean;
}

export interface RotundaSample {
  position: [number, number, number];
  tangent: [number, number];
  rightNormal: [number, number];
  theta: number;
  elevation: number;
  headingYaw: number;
}

export interface CircularArtworkPlacement {
  index: number;
  pairIndex: number;
  side: 'left' | 'right';
  arcS: number;
  pos: [number, number, number];
  rotY: number;
  elevation: number;
  headingYaw: number;
}

/**
 * Computes the continuous parametric circular/helical rotunda layout for any
 * artwork count `N`:
 * - N = 10 -> 5 Left + 5 Right (5 paired bays, serene level curved arc)
 * - N = 1000 -> 500 Left + 500 Right (500 paired bays, gentle non-overlapping helical spiral)
 */
export function computeCircularLayout(artworkCount: number): CircularLayout {
  const safeCount = Math.max(0, Math.floor(artworkCount));
  const leftCount = Math.ceil(safeCount / 2);
  const rightCount = Math.floor(safeCount / 2);
  const pairCount = Math.max(1, leftCount);
  const totalArc = pairCount * ROTUNDA_BAY_ARC + ROTUNDA_ENTRY_PAD * 2;
  const circumference = 2 * Math.PI * ROTUNDA_RADIUS;
  const totalRevolutions = totalArc / circumference;
  const usesHelix = totalArc > circumference * 0.85;

  return {
    artworkCount: safeCount,
    pairCount,
    leftCount,
    rightCount,
    totalArc,
    totalRevolutions,
    usesHelix,
  };
}

/**
 * Samples a point along the rotunda centerline arc `s` (metres):
 * - `lateralOffset < 0` moves LEFT toward `ROTUNDA_INNER_RADIUS` (18.5m).
 * - `lateralOffset > 0` moves RIGHT toward `ROTUNDA_OUTER_RADIUS` (29.5m).
 */
export function sampleRotundaPoint(
  s: number,
  layout: CircularLayout,
  lateralOffset = 0,
  heightOffset = 0,
): RotundaSample {
  const theta = s / ROTUNDA_RADIUS;
  const elevation = layout.usesHelix ? (theta / (2 * Math.PI)) * ROTUNDA_LOOP_PITCH : 0;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const r = ROTUNDA_RADIUS + lateralOffset;

  return {
    position: [r * sinT, elevation + heightOffset, r * cosT],
    tangent: [cosT, -sinT],
    rightNormal: [sinT, cosT],
    theta,
    elevation,
    // Matches Three.js YXZ forward (-sin(yaw), -cos(yaw)) === (cosT, -sinT)
    headingYaw: Math.atan2(-cosT, sinT),
  };
}

/**
 * Places artwork `index` symmetrically on the curved Left (inner) or Right (outer) wall,
 * with chord-sagitta clearance (`+0.34m` from inner / `-0.34m` from outer wall) so flat
 * museum frames never clip the curved masonry walls.
 */
export function getArtworkCircularPlacement(
  index: number,
  layout: CircularLayout,
): CircularArtworkPlacement {
  const pairIndex = Math.floor(index / 2);
  const side: 'left' | 'right' = index % 2 === 0 ? 'left' : 'right';
  const arcS = ROTUNDA_ENTRY_PAD + (pairIndex + 0.5) * ROTUNDA_BAY_ARC;
  const lateral = side === 'left' ? -(ROTUNDA_HALF_WIDTH - 0.34) : ROTUNDA_HALF_WIDTH - 0.34;
  const sample = sampleRotundaPoint(arcS, layout, lateral, 3.15);

  return {
    index,
    pairIndex,
    side,
    arcS,
    pos: sample.position,
    // Left wall (inner) faces outward (+sinT, +cosT) -> theta
    // Right wall (outer) faces inward (-sinT, -cosT) -> theta + PI
    rotY: side === 'left' ? sample.theta : sample.theta + Math.PI,
    elevation: sample.elevation,
    headingYaw: sample.headingYaw,
  };
}

/**
 * O(1) sliding virtualization window around the visitor's current arc position `currentS`
 * so GPU draw calls stay flat even when the exhibition holds 1,000+ artworks.
 */
export function getVisiblePairRange(
  currentS: number,
  pairCount: number,
  behind = 5,
  ahead = 7,
): [number, number] {
  const safePairs = Math.max(1, pairCount);
  const currentPair = Math.max(
    0,
    Math.min(safePairs - 1, Math.floor((currentS - ROTUNDA_ENTRY_PAD) / ROTUNDA_BAY_ARC)),
  );
  const start = Math.max(0, currentPair - behind);
  const end = Math.min(safePairs - 1, currentPair + ahead);
  return [start, end];
}
