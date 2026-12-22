import { getBenchRect, type FloorRect, type HallDefinition } from '../data/halls';

/** Distance kept between the visitor's eye and any wall or object. */
export const BODY_RADIUS = 0.6;

function inside(x: number, z: number, r: FloorRect, pad: number): boolean {
  return x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad;
}

/**
 * Resolves one movement step inside a hall. Clamps to the walls and slides
 * along obstacles by testing each axis separately, so the visitor glides past
 * a bench instead of sticking to it.
 */
export function resolveMovement(
  hall: HallDefinition,
  from: { x: number; z: number },
  to: { x: number; z: number },
): { x: number; z: number } {
  const [cx, , cz] = hall.center;
  const [w, d] = hall.size;
  const clampX = (v: number) => Math.max(cx - w / 2 + BODY_RADIUS, Math.min(cx + w / 2 - BODY_RADIUS, v));
  const clampZ = (v: number) => Math.max(cz - d / 2 + BODY_RADIUS, Math.min(cz + d / 2 - BODY_RADIUS, v));
  const obstacles = [getBenchRect(hall)];

  let x = clampX(to.x);
  if (obstacles.some((o) => inside(x, from.z, o, BODY_RADIUS))) x = from.x;

  let z = clampZ(to.z);
  if (obstacles.some((o) => inside(x, z, o, BODY_RADIUS))) z = from.z;

  return { x, z };
}
