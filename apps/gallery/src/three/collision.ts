import { ALL_PILLARS, MOSQUE } from '../data/halls';
import { REHAL_COLLISION_RADIUS, REHAL_POS } from './quranBookAnimation';
import {
  ROTUNDA_CENTER_X,
  ROTUNDA_CENTER_Z,
  ROTUNDA_WORLD_R,
  getRotundaMaxLateral,
  isInRotundaDoorwayZ,
  projectToEmbeddedRotunda,
} from './rotundaWorldMath';

/** Distance kept between the visitor's eye and any wall or pillar. */
export const BODY_RADIUS = 0.65;

/** Oriented velvet-rope museum barrier segment positioned in front of an artwork or wall tablet. */
export interface BarrierSegment {
  pos: [number, number, number];
  rotY: number;
  halfWidth: number;
  depthFromWall: number;
}

function inOpenPortal(x: number): boolean {
  return MOSQUE.portals.some((p) => x > p.minX + BODY_RADIUS && x < p.maxX - BODY_RADIUS);
}

/**
 * Resolves one movement step inside the continuous Grand Mosque & Courtyard.
 * - Clamps to the outer perimeter walls (courtyard + mosque).
 * - Blocks crossing the facade wall at Z = +18 except through the 3 open arch portals.
 * - Slides smoothly around every interior and courtyard marble pillar.
 * - Keeps visitors behind brushed-gold velvet-rope museum stanchions when `barriers` are supplied.
 */
export function resolveMovement(
  from: { x: number; z: number },
  to: { x: number; z: number },
  barriers?: readonly BarrierSegment[],
): { x: number; z: number } {
  const minX = -MOSQUE.halfW + BODY_RADIUS;
  const maxMosqueX = MOSQUE.halfW - BODY_RADIUS;
  const northWallZ = MOSQUE.northZ + BODY_RADIUS;
  const maxZ = MOSQUE.southZ - BODY_RADIUS;
  const mihrab = MOSQUE.mihrabApse;
  const mihrabMinX = mihrab.minX + BODY_RADIUS;
  const mihrabMaxX = mihrab.maxX - BODY_RADIUS;
  const mihrabMinZ = mihrab.minZ + BODY_RADIUS;

  // Seamless passage between the Mosque interior and the live embedded Circular Rotunda on the East wall
  const wasInRotunda = from.x > MOSQUE.halfW - 0.1;
  const enteringRotunda = to.x > maxMosqueX && isInRotundaDoorwayZ(to.z, BODY_RADIUS);
  const stayingInRotunda = wasInRotunda && (to.x > maxMosqueX || !isInRotundaDoorwayZ(to.z, BODY_RADIUS));

  if (enteringRotunda || stayingInRotunda) {
    let rx = to.x;
    let rz = to.z;
    if (rx >= MOSQUE.halfW) {
      const proj = projectToEmbeddedRotunda(rx, rz);
      // Stay between the velvet-rope stanchions on both curved walls (never into ropes or walls)
      const maxLat = getRotundaMaxLateral(proj.s, BODY_RADIUS);
      const minR = ROTUNDA_WORLD_R - maxLat;
      const maxR = ROTUNDA_WORLD_R + maxLat;
      const clampedR = Math.max(minR, Math.min(maxR, proj.r));
      rx = ROTUNDA_CENTER_X + clampedR * Math.sin(proj.theta);
      rz = ROTUNDA_CENTER_Z + clampedR * Math.cos(proj.theta);
    } else if (wasInRotunda && !isInRotundaDoorwayZ(rz, BODY_RADIUS)) {
      rx = MOSQUE.halfW;
    }
    return { x: rx, z: rz };
  }

  let x = Math.max(minX, Math.min(maxMosqueX, to.x));
  let z = Math.min(maxZ, to.z);

  const inMihrabPortal = x > mihrabMinX && x < mihrabMaxX;
  const wasInsideMihrab = from.z < northWallZ;

  if (inMihrabPortal || wasInsideMihrab) {
    // Allow walking forward into the recessed Imam Mihrab apse while clamping to its side & back walls
    z = Math.max(mihrabMinZ, z);
    if (z < northWallZ) {
      x = Math.max(mihrabMinX, Math.min(mihrabMaxX, x));
    }
  } else {
    z = Math.max(northWallZ, z);
  }

  // Facade wall at Z = MOSQUE.facadeZ (thickness band ±0.9m)
  const wallHalfThick = 0.45 + BODY_RADIUS;
  const crossingFacade =
    Math.abs(z - MOSQUE.facadeZ) < wallHalfThick ||
    (from.z < MOSQUE.facadeZ && z >= MOSQUE.facadeZ) ||
    (from.z > MOSQUE.facadeZ && z <= MOSQUE.facadeZ);

  if (crossingFacade && !inOpenPortal(x)) {
    // Keep visitor on whichever side of the facade wall they came from
    if (from.z >= MOSQUE.facadeZ) {
      z = Math.max(MOSQUE.facadeZ + wallHalfThick, z);
    } else {
      z = Math.min(MOSQUE.facadeZ - wallHalfThick, z);
    }
  }

  // Circle-vs-circle push-out around every marble pillar for smooth sliding
  const minDist = MOSQUE.pillarRadius + BODY_RADIUS;
  const minDistSq = minDist * minDist;
  for (const [px, pz] of ALL_PILLARS) {
    const dx = x - px;
    const dz = z - pz;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDistSq) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const nx = dx / dist;
      const nz = dz / dist;
      x = px + nx * minDist;
      z = pz + nz * minDist;
    }
  }

  // Keep visitors smoothly outside the courtyard marble reflecting pool
  const pool = MOSQUE.courtyardPool;
  if (
    x > pool.minX - BODY_RADIUS &&
    x < pool.maxX + BODY_RADIUS &&
    z > pool.minZ - BODY_RADIUS &&
    z < pool.maxZ + BODY_RADIUS
  ) {
    const dLeft = Math.abs(x - (pool.minX - BODY_RADIUS));
    const dRight = Math.abs(pool.maxX + BODY_RADIUS - x);
    const dTop = Math.abs(z - (pool.minZ - BODY_RADIUS));
    const dBottom = Math.abs(pool.maxZ + BODY_RADIUS - z);
    const m = Math.min(dLeft, dRight, dTop, dBottom);
    if (m === dLeft) x = pool.minX - BODY_RADIUS;
    else if (m === dRight) x = pool.maxX + BODY_RADIUS;
    else if (m === dTop) z = pool.minZ - BODY_RADIUS;
    else z = pool.maxZ + BODY_RADIUS;
  }

  // Keep visitors smoothly outside the recessed South-East Wudu ablution alcove
  const wudu = MOSQUE.wuduAlcove;
  if (
    x > wudu.minX - BODY_RADIUS &&
    x < wudu.maxX + BODY_RADIUS &&
    z > wudu.minZ - BODY_RADIUS &&
    z < wudu.maxZ + BODY_RADIUS
  ) {
    const dLeft = Math.abs(x - (wudu.minX - BODY_RADIUS));
    const dRight = Math.abs(wudu.maxX + BODY_RADIUS - x);
    const dFront = Math.abs(z - (wudu.minZ - BODY_RADIUS));
    const m = Math.min(dLeft, dRight, dFront);
    if (m === dFront) z = wudu.minZ - BODY_RADIUS;
    else if (m === dLeft) x = wudu.minX - BODY_RADIUS;
    else x = wudu.maxX + BODY_RADIUS;
  }

  // Smooth circle push-out around the carved walnut Rehal Quran stand
  const rehalMinDist = REHAL_COLLISION_RADIUS + BODY_RADIUS;
  const rdx = x - REHAL_POS[0];
  const rdz = z - REHAL_POS[2];
  const rDistSq = rdx * rdx + rdz * rdz;
  if (rDistSq < rehalMinDist * rehalMinDist) {
    const rDist = Math.sqrt(rDistSq) || 0.0001;
    x = REHAL_POS[0] + (rdx / rDist) * rehalMinDist;
    z = REHAL_POS[2] + (rdz / rDist) * rehalMinDist;
  }

  // Enforce brushed-gold crimson-velvet rope museum barriers
  if (barriers && barriers.length > 0) {
    const minForward = BODY_RADIUS;
    for (const b of barriers) {
      const nx = Math.sin(b.rotY);
      const nz = Math.cos(b.rotY);
      const dx = x - b.pos[0];
      const dz = z - b.pos[2];
      const forward = dx * nx + dz * nz;
      const lateral = dx * nz - dz * nx;
      const limit = b.depthFromWall + minForward;
      if (Math.abs(lateral) < b.halfWidth + BODY_RADIUS * 0.6 && forward > 0 && forward < limit) {
        const push = limit - forward;
        x += nx * push;
        z += nz * push;
      }
    }
  }

  return { x, z };
}
