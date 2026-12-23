export type QuranBookPhase =
  | 'idle'
  | 'flying-to-stand'
  | 'opening'
  | 'open'
  | 'closing'
  | 'returning';

/** Carved walnut Rehal stand centered on the turquoise carpet before the tripartite Qibla shelves. */
export const REHAL_POS: [number, number, number] = [0, 0, -21.5];

/** Resting world position of the Mushaf spine on the Rehal cradle. */
export const REHAL_BOOK_REST_POS: [number, number, number] = [0, 1.12, -21.48];

/** Smooth walk-around collision radius around the Rehal stand base. */
export const REHAL_COLLISION_RADIUS = 0.55;

export const FLY_DURATION = 1.25;
export const OPEN_DURATION = 0.85;
export const RETURN_DURATION = 1.05;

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
 * Evaluates a graceful parabolic arc from a bookshelf alcove (`origin`)
 * to the angled Rehal book cradle (`target`), rotating smoothly from a
 * vertical shelf-spine orientation into the forward-tilted reader cradle.
 */
export function evaluateFlightTransform(
  origin: [number, number, number],
  target: [number, number, number],
  t: number,
): FlightTransform {
  const clamped = Math.max(0, Math.min(1, t));
  const e = easeInOutCubic(clamped);

  // Subtle initial pop outward (+Z) from the recessed shelf before arcing down to the stand
  const popOutZ = Math.sin(clamped * Math.PI) * 0.72;
  const arcLiftY = Math.sin(clamped * Math.PI) * 0.65;

  const px = origin[0] + (target[0] - origin[0]) * e;
  const py = origin[1] + (target[1] - origin[1]) * e + arcLiftY;
  const pz = origin[2] + (target[2] - origin[2]) * e + popOutZ;

  // Shelf spine rotation [0, 0, Math.PI/2] -> Rehal cradle reading angle [0.52, 0, 0]
  const rx = 0.52 * e;
  const ry = Math.sin(clamped * Math.PI) * 0.14;
  const rz = (Math.PI / 2) * (1 - e);

  const scale = 0.62 + (1 - 0.62) * e;

  return {
    position: [px, py, pz],
    rotation: [rx, ry, rz],
    scale,
  };
}

/**
 * Authentic RTL Arabic hardcover opening rotation angle (hinged on the right spine edge).
 * 0 = closed flat over right page block, 1 = opened cleanly onto the Rehal wing.
 */
export function evaluateCoverAngle(openAmount: number): number {
  const e = easeInOutCubic(openAmount);
  return e * Math.PI * 0.88;
}

/**
 * Animated 3D turning leaf pivot angle across the central book spine.
 * For Arabic RTL:
 * - 'next' (forward toward An-Nas) lifts the left leaf (-Math.PI -> 0, or 0 -> Math.PI across spine).
 * - 'prev' (backward toward Al-Fatiha) sweeps from right back to left.
 */
export function evaluatePageTurnAngle(
  turnProgress: number,
  direction: 'next' | 'prev',
): number {
  const e = easeInOutCubic(turnProgress);
  if (direction === 'next') {
    // Starts resting on left side (-0.12) and sweeps over to right side (Math.PI - 0.12)
    return -0.12 + e * (Math.PI - 0.24);
  }
  // Starts on right side and sweeps back to left side
  return Math.PI - 0.12 - e * (Math.PI - 0.24);
}
