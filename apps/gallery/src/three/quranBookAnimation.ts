import { MOSQUE } from '../data/halls';

export type QuranBookPhase =
  | 'idle'
  | 'flying-to-stand'
  | 'opening'
  | 'open'
  | 'closing'
  | 'returning';

/** Carved walnut Islamic Mosque Kursi (stand) centered before the West Qibla Quran shelves (keeping central Imam Mihrab aisle open). */
export const REHAL_POS: [number, number, number] = [-6.8, 0, MOSQUE.northZ + 4.2];

/** Local height of the V-cradle reading surface hinge on the Mosque Kursi. */
export const REHAL_CRADLE_LOCAL_Y = 0.96;

/**
 * Negative X rotation tilts local +Z (open page normal) UP (+Y) and SOUTH (+Z)
 * toward a standing visitor at z > REHAL_POS[2]!
 * n = (0, -sin(-1.05), cos(-1.05)) ≈ (0, +0.867, +0.498).
 */
export const REHAL_CRADLE_TILT_X = -1.05;

/** Open V-dihedral angle (~16°) matching both the Kursi wooden wings and the open Mushaf wings. */
export const REHAL_WING_DIHEDRAL = 0.28;

/** Resting world position of the Mushaf spine directly inside the Kursi V-trough. */
export const REHAL_BOOK_REST_POS: [number, number, number] = [-6.8, 0.99, MOSQUE.northZ + 4.22];

/** Smooth walk-around collision radius around the carved Mosque Kursi base. */
export const REHAL_COLLISION_RADIUS = 0.62;

export const FLY_DURATION = 1.35;
export const OPEN_DURATION = 0.9;
export const SETTLE_DELAY = 0.4;
export const CLOSE_DURATION = 0.65;
export const RETURN_DURATION = 1.1;

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export interface FlightTransform {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

/**
 * Smooth 3-stage trajectory of the closed Mushaf leaving a Qibla shelf (`origin`)
 * and settling cleanly into the tilted Mosque Kursi V-cradle (`target`):
 * 1) Gentle forward slide out of the recessed walnut alcove (+Z clearance).
 * 2) Cubic-eased parabolic lift arc (+0.55 m) down into the cradle.
 * 3) Clean pitch-only tilt from vertical [0, 0, 0] to [REHAL_CRADLE_TILT_X, 0, 0] with zero Z-twist glitches.
 */
export function evaluateFlightTransform(
  origin: [number, number, number],
  target: [number, number, number],
  t: number,
): FlightTransform {
  const clamped = Math.max(0, Math.min(1, t));
  const e = easeInOutCubic(clamped);

  // Pull smoothly forward (+Z) out of the shelf niche first before arcing down
  const popOutZ = Math.sin(clamped * Math.PI) * 0.68;
  const arcLiftY = Math.sin(clamped * Math.PI) * 0.55;

  const px = origin[0] + (target[0] - origin[0]) * e;
  const py = origin[1] + (target[1] - origin[1]) * e + arcLiftY;
  const pz = origin[2] + (target[2] - origin[2]) * e + popOutZ;

  // Vertical shelf book [0,0,0] -> tilted cradle posture [REHAL_CRADLE_TILT_X, 0, 0]
  const rx = REHAL_CRADLE_TILT_X * e || 0;
  const ry = Math.sin(clamped * Math.PI) * 0.08 * Math.sign(origin[0] || 0) || 0;
  const rz = 0;

  const scale = 0.68 + (1 - 0.68) * e;

  return {
    position: [px, py, pz],
    rotation: [rx, ry, rz],
    scale,
  };
}

export interface BookWingAngles {
  leftWingY: number;
  rightWingY: number;
}

/**
 * Physically accurate two-wing spine hinge angles (radians around local Y axis):
 * - openAmount = 0 (closed Mushaf): both wings fold symmetrically inward to ±(π/2 - 0.02)
 *   so the leather covers enclose the pages cleanly with zero self-intersection.
 * - openAmount = 1 (open on Kursi): both wings unfold to ±REHAL_WING_DIHEDRAL (±16°),
 *   sitting flush and coplanar on the Kursi's angled walnut V-cradle wings.
 */
export function evaluateBookWingAngles(openAmount: number): BookWingAngles {
  const e = easeInOutCubic(openAmount);
  const closedAngle = Math.PI / 2 - 0.02;
  const angle = closedAngle + (REHAL_WING_DIHEDRAL - closedAngle) * e;
  return {
    leftWingY: angle,
    rightWingY: -angle,
  };
}

/**
 * Smooth 3D turning leaf pivot angle across the central spine (Arabic RTL):
 * - 'next' (forward toward An-Nas): sweeps left leaf over spine to right wing.
 * - 'prev' (backward toward Al-Fatiha): sweeps right leaf back to left wing.
 */
export function evaluatePageTurnAngle(
  turnProgress: number,
  direction: 'next' | 'prev',
): number {
  const e = easeInOutCubic(turnProgress);
  const start = REHAL_WING_DIHEDRAL;
  const end = Math.PI - REHAL_WING_DIHEDRAL;
  if (direction === 'next') {
    return start + e * (end - start);
  }
  return end - e * (end - start);
}
