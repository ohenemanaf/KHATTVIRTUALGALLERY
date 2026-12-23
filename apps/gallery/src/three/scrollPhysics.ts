import type { HallId } from '../contracts/artwork';
import { MOSQUE } from '../data/halls';
import { ROTUNDA_SOUTH_DOOR_Z } from './rotundaWorldMath';

export const BASE_FOV = 64;
export const MIN_FOV = 42;
export const MAX_FOV = 72;
export const MAX_MOTION_FOV_BOOST = 3.5;
export const MAX_SCROLL_SPEED = 14;
export const MAX_SCROLL_YAW_RATE = 2.6;
export const JOURNEY_START_Z = 70;
export const JOURNEY_END_Z = -38;

/**
 * Normalizes mouse wheel / trackpad deltas across pixel, line, and page modes,
 * clamping extreme spikes so single scroll events stay smooth and controllable.
 */
export function normalizeWheelDelta(delta: number, deltaMode: number): number {
  const scale = deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1;
  const scaled = delta * scale;
  return Math.max(-240, Math.min(240, scaled));
}

/**
 * Frame-rate-independent exponential damping toward a target value.
 */
export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Clamps user-controlled zoom base FOV into a comfortable architectural range.
 */
export function clampZoomFov(fov: number): number {
  return Math.max(MIN_FOV, Math.min(MAX_FOV, fov));
}

/**
 * Adds a subtle, speed-driven FOV breathing boost during forward/backward motion.
 */
export function computeDynamicFov(baseFov: number, speedMps: number): number {
  const clampedSpeed = Math.max(0, Math.min(12, speedMps));
  const boost = (clampedSpeed / 12) * MAX_MOTION_FOV_BOOST;
  return Math.min(MAX_FOV + MAX_MOTION_FOV_BOOST, baseFov + boost);
}

/**
 * Subtle architectural walking bob that settles cleanly to exact 0 at rest.
 */
export function computeWalkBob(phase: number, speedMps: number): number {
  if (speedMps <= 0.15) return 0;
  return Math.sin(phase) * 0.022 * Math.min(1, speedMps / 6);
}

/**
 * Maps camera Z coordinate along the mosque axis (South Courtyard -> North Qibla)
 * into a normalized [0, 1] journey progress value.
 */
export function computeJourneyProgress(z: number): number {
  const raw = (JOURNEY_START_Z - z) / (JOURNEY_START_Z - JOURNEY_END_Z);
  return Math.max(0, Math.min(1, raw));
}

/**
 * Pure spatial classifier mapping a camera (x, z) position inside the Grand Mosque
 * complex to its logical exhibition zone. Every HALL_LIST spawn maps to itself.
 */
export function detectHallFromPosition(x: number, z: number): HallId {
  if (z >= MOSQUE.facadeZ) return 'entrance';
  if (z <= -22 && Math.abs(x) <= 13) return 'royal-gold';
  if (z <= -22 && Math.abs(x) > 13) return 'night-exhibition';
  if (x <= -18) return 'turquoise';
  if (x >= 18) return 'ivory-minimalist';
  return 'typography';
}

export interface ArtworkLineMatch {
  pos: [number, number, number];
  key: string;
  forwardDist: number;
}

/**
 * Pure spatial helper that detects whether a visitor standing at `pos` is aligned
 * in front of an artwork frame (`1.2m..6.2m` out from wall, `<= 2.35m` laterally),
 * returning the closest matching frame so the camera can smoothly turn to face it.
 */
export function findArtworkInLine(
  pos: { x: number; z: number },
  slots: readonly { pos: [number, number, number]; rotY: number }[],
  maxForwardDist = 6.2,
): ArtworkLineMatch | null {
  let best: ArtworkLineMatch | null = null;
  let bestScore = Infinity;

  for (const s of slots) {
    const nx = Math.sin(s.rotY);
    const nz = Math.cos(s.rotY);
    const dx = pos.x - s.pos[0];
    const dz = pos.z - s.pos[2];
    const forwardDist = dx * nx + dz * nz;
    const lateralDist = Math.abs(dx * nz - dz * nx);

    if (forwardDist >= 1.2 && forwardDist <= maxForwardDist && lateralDist <= 2.35) {
      const score = lateralDist * 1.4 + forwardDist * 0.4;
      if (score < bestScore) {
        bestScore = score;
        best = {
          pos: s.pos,
          key: `${s.pos[0].toFixed(2)},${s.pos[2].toFixed(2)}`,
          forwardDist,
        };
      }
    }
  }

  return best;
}

/**
 * Smooth proximity trigger for the monumental double-leaf Mosque entrance gates:
 * returns `1` (open) when the visitor approaches within `openRadius` metres of a portal,
 * else `0` (closed).
 */
export function computeGateTargetOpen(
  cameraPos: { x: number; z: number },
  portalCenterX: number,
  facadeZ: number,
  openRadius = 9.5,
): number {
  const dist = Math.hypot(cameraPos.x - portalCenterX, cameraPos.z - facadeZ);
  return dist <= openRadius ? 1 : 0;
}

/**
 * Detects when a visitor scrolls or walks into either physical Mosque <-> Circular
 * Rotunda connection portal (`z = 14.2`, East wall `x >= 24.1` or West wall `x <= -24.1`).
 */
export function checkRotundaPortalTrigger(pos: { x: number; z: number }): 'east' | 'west' | null {
  if (Math.abs(pos.z - ROTUNDA_SOUTH_DOOR_Z) > 1.8) return null;
  if (pos.x >= MOSQUE.halfW - 1.9) return 'east';
  if (pos.x <= -MOSQUE.halfW + 1.9) return 'west';
  return null;
}
