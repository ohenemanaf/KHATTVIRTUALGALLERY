import type { HallId } from '../contracts/artwork';

export const BASE_FOV = 64;
export const MIN_FOV = 42;
export const MAX_FOV = 72;
export const MAX_MOTION_FOV_BOOST = 3.5;
export const MAX_SCROLL_SPEED = 14;
export const MAX_SCROLL_YAW_RATE = 2.6;
export const JOURNEY_START_Z = 41;
export const JOURNEY_END_Z = -24;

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
  if (z >= 18) return 'entrance';
  if (z <= -11 && Math.abs(x) <= 9) return 'royal-gold';
  if (z <= -11 && Math.abs(x) > 9) return 'night-exhibition';
  if (x <= -9.5) return 'turquoise';
  if (x >= 9.5) return 'ivory-minimalist';
  return 'typography';
}
