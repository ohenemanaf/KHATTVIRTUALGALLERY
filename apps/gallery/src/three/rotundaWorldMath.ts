import { MOSQUE } from '../data/halls';

/**
 * Physical world-space geometry of the live Circular Exhibition Rotunda attached
 * directly to the Mosque's East wall via two completely open, uncarved doorways:
 * - South-East doorway (entry): x = +26, z ∈ [12.8, 16.8] (center z = +14.8)
 * - North-East doorway (return): x = +26, z ∈ [-22.2, -18.2] (center z = -20.2)
 *
 * Semi-circular arc sweeps East from (26, +14.8) out to (43.5, -2.7) and curves
 * back to (26, -20.2) inside the SAME Three.js scene as the Grand Mosque.
 */
export const ROTUNDA_CENTER_X = MOSQUE.halfW; // 26.0
export const ROTUNDA_CENTER_Z = -2.7;
export const ROTUNDA_WORLD_R = 17.5;
export const ROTUNDA_WORLD_ARC = Math.PI * ROTUNDA_WORLD_R; // ~54.978m

export const ROTUNDA_SOUTH_DOOR_Z = 14.8;
export const ROTUNDA_NORTH_DOOR_Z = -20.2;
export const ROTUNDA_DOOR_HALF_W = 2.0; // 4.0m wide opening
export const ROTUNDA_DOOR_HEIGHT = 6.4;

export const ROTUNDA_BODY_HALF_W = 4.6;
export const ROTUNDA_BODY_HEIGHT = 8.4;

export function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** Smoothly flares half-width from 2.0m at both Mosque doorways up to 4.6m over 5.0m of arc. */
export function getEmbeddedRotundaHalfWidth(s: number): number {
  const distFromEnd = Math.min(s, ROTUNDA_WORLD_ARC - s);
  const t = smoothstep01(distFromEnd / 5.0);
  return ROTUNDA_DOOR_HALF_W + (ROTUNDA_BODY_HALF_W - ROTUNDA_DOOR_HALF_W) * t;
}

/** Smoothly raises ceiling height from 6.4m doorway lintel up to 8.4m over 4.5m of arc. */
export function getEmbeddedRotundaHeight(s: number): number {
  const distFromEnd = Math.min(s, ROTUNDA_WORLD_ARC - s);
  const t = smoothstep01(distFromEnd / 4.5);
  return ROTUNDA_DOOR_HEIGHT + (ROTUNDA_BODY_HEIGHT - ROTUNDA_DOOR_HEIGHT) * t;
}

export interface EmbeddedRotundaSample {
  position: [number, number, number];
  theta: number;
  hw: number;
  height: number;
  tangent: [number, number];
  headingYaw: number;
}

/**
 * Samples a point along the embedded semi-circular Rotunda:
 * - `s ∈ [0, ROTUNDA_WORLD_ARC]`
 * - `lateralNorm ∈ [-1, +1]` (-1 = inner/left wall, +1 = outer/right wall)
 */
export function sampleEmbeddedRotunda(
  s: number,
  lateralNorm = 0,
  y = 0,
): EmbeddedRotundaSample {
  const clampedS = Math.max(0, Math.min(ROTUNDA_WORLD_ARC, s));
  const theta = clampedS / ROTUNDA_WORLD_R;
  const hw = getEmbeddedRotundaHalfWidth(clampedS);
  const height = getEmbeddedRotundaHeight(clampedS);
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const r = ROTUNDA_WORLD_R + lateralNorm * hw;

  return {
    position: [ROTUNDA_CENTER_X + r * sinT, y, ROTUNDA_CENTER_Z + r * cosT],
    theta,
    hw,
    height,
    tangent: [cosT, -sinT],
    // Matches Three.js YXZ forward (-sin(yaw), -cos(yaw)) === (cosT, -sinT)
    headingYaw: theta - Math.PI / 2,
  };
}

/** Returns true when `z` lies cleanly inside either the South-East or North-East Rotunda doorway. */
export function isInRotundaDoorwayZ(z: number, margin = 0): boolean {
  const southOk =
    z >= ROTUNDA_SOUTH_DOOR_Z - ROTUNDA_DOOR_HALF_W + margin &&
    z <= ROTUNDA_SOUTH_DOOR_Z + ROTUNDA_DOOR_HALF_W - margin;
  const northOk =
    z >= ROTUNDA_NORTH_DOOR_Z - ROTUNDA_DOOR_HALF_W + margin &&
    z <= ROTUNDA_NORTH_DOOR_Z + ROTUNDA_DOOR_HALF_W - margin;
  return southOk || northOk;
}

export interface EmbeddedRotundaProjection {
  theta: number;
  s: number;
  r: number;
  hw: number;
  tangentYaw: number;
}

/** Projects any world `(x, z)` east of `MOSQUE.halfW` onto the embedded Rotunda arc. */
export function projectToEmbeddedRotunda(x: number, z: number): EmbeddedRotundaProjection {
  const dx = x - ROTUNDA_CENTER_X;
  const dz = z - ROTUNDA_CENTER_Z;
  const rawTheta = Math.atan2(dx, dz);
  const theta = Math.max(0, Math.min(Math.PI, rawTheta));
  const s = theta * ROTUNDA_WORLD_R;
  const r = Math.hypot(dx, dz);
  const hw = getEmbeddedRotundaHalfWidth(s);
  return {
    theta,
    s,
    r,
    hw,
    tangentYaw: theta - Math.PI / 2,
  };
}

/** Max sideways offset from the carpet centreline, staying clear of walls AND velvet-rope stanchions. */
export const ROTUNDA_ROPE_SAFE_LATERAL = 2.3;

export function getRotundaMaxLateral(s: number, bodyRadius = 0.65): number {
  const hw = getEmbeddedRotundaHalfWidth(Math.max(0, Math.min(ROTUNDA_WORLD_ARC, s)));
  return Math.max(0, Math.min(hw - bodyRadius, ROTUNDA_ROPE_SAFE_LATERAL));
}

/**
 * Continuous walking path: s < 0 extends straight West out of the SE doorway into
 * the Mosque, s > ARC extends straight West out of the NE doorway. `lateral` is
 * metres to the right of the direction of increasing s.
 */
export function rotundaPathPoint(s: number, lateral = 0): { x: number; z: number; tangentYaw: number } {
  if (s < 0) {
    return { x: ROTUNDA_CENTER_X + s, z: ROTUNDA_SOUTH_DOOR_Z + lateral, tangentYaw: -Math.PI / 2 };
  }
  if (s > ROTUNDA_WORLD_ARC) {
    return {
      x: ROTUNDA_CENTER_X - (s - ROTUNDA_WORLD_ARC),
      z: ROTUNDA_NORTH_DOOR_Z - lateral,
      tangentYaw: Math.PI / 2,
    };
  }
  const theta = s / ROTUNDA_WORLD_R;
  const r = ROTUNDA_WORLD_R + lateral;
  return {
    x: ROTUNDA_CENTER_X + r * Math.sin(theta),
    z: ROTUNDA_CENTER_Z + r * Math.cos(theta),
    tangentYaw: theta - Math.PI / 2,
  };
}

/** Inverse of `rotundaPathPoint` for any point inside the Rotunda or its two doorway approaches. */
export function projectToRotundaPath(x: number, z: number): { s: number; lateral: number } {
  if (x < ROTUNDA_CENTER_X) {
    if (z > ROTUNDA_CENTER_Z) return { s: x - ROTUNDA_CENTER_X, lateral: z - ROTUNDA_SOUTH_DOOR_Z };
    return { s: ROTUNDA_WORLD_ARC + (ROTUNDA_CENTER_X - x), lateral: ROTUNDA_NORTH_DOOR_Z - z };
  }
  const proj = projectToEmbeddedRotunda(x, z);
  return { s: proj.s, lateral: proj.r - ROTUNDA_WORLD_R };
}

/**
 * Advances a visitor along the curving carpet by signed distance `ds`, gently
 * pulling them back toward the centreline so scrolling never drifts into walls
 * or rope barriers.
 */
export function advanceAlongRotunda(
  x: number,
  z: number,
  ds: number,
  dt: number,
  centerPull = 2.6,
): { x: number; z: number; s: number; tangentYaw: number } {
  const { s, lateral } = projectToRotundaPath(x, z);
  const nextS = s + ds;
  const pulled = lateral * Math.exp(-centerPull * dt);
  const maxLat = nextS < 0 || nextS > ROTUNDA_WORLD_ARC ? ROTUNDA_DOOR_HALF_W - 0.65 : getRotundaMaxLateral(nextS);
  const lat = Math.max(-maxLat, Math.min(maxLat, pulled));
  const p = rotundaPathPoint(nextS, lat);
  return { x: p.x, z: p.z, s: nextS, tangentYaw: p.tangentYaw };
}

export interface EmbeddedArtworkPlacement {
  index: number;
  pairIndex: number;
  side: 'left' | 'right';
  s: number;
  pos: [number, number, number];
  rotY: number;
}

/**
 * Evenly distributes artworks across the Left (inner) and Right (outer) curved walls
 * of the live embedded Rotunda (`s ∈ [7.5, ROTUNDA_WORLD_ARC - 7.5]`).
 */
export function getEmbeddedRotundaArtworkPlacements(count: number): EmbeddedArtworkPlacement[] {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0) return [];
  const pairCount = Math.ceil(safeCount / 2);
  const sStart = 8.0;
  const sEnd = ROTUNDA_WORLD_ARC - 8.0;
  const span = sEnd - sStart;
  const placements: EmbeddedArtworkPlacement[] = [];

  for (let i = 0; i < safeCount; i++) {
    const pairIndex = Math.floor(i / 2);
    const side: 'left' | 'right' = i % 2 === 0 ? 'left' : 'right';
    const frac = pairCount === 1 ? 0.5 : pairIndex / (pairCount - 1);
    const s = sStart + frac * span;
    const hw = getEmbeddedRotundaHalfWidth(s);
    // Convex inner (left) wall falls away from the frame -> hug flush (+0.14m).
    // Concave outer (right) wall curves inward at frame edges -> clear sagitta (-0.28m).
    const lateralNorm = side === 'left' ? -(hw - 0.14) / hw : (hw - 0.28) / hw;
    const sample = sampleEmbeddedRotunda(s, lateralNorm, 3.15);

    placements.push({
      index: i,
      pairIndex,
      side,
      s,
      pos: sample.position,
      rotY: side === 'left' ? sample.theta : sample.theta + Math.PI,
    });
  }

  return placements;
}
