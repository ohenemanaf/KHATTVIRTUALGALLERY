import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import { spatialAudio } from '../audio/ambientSound';
import { resolveMovement } from './collision';

export interface MobileMoveInput {
  forward: number;
  strafe: number;
  lookDeltaX: number;
  lookDeltaY: number;
}

export interface WalkGoal {
  waypoints: { x: number; z: number; yaw?: number; lookAt?: [number, number, number] }[];
  seq: number;
}

interface PlayerControllerProps {
  walkGoal: WalkGoal | null;
  isGuidedTour: boolean;
  mobileInput: MobileMoveInput;
  onUserInterruptWalk: () => void;
  onWalkProgress?: (pos: { x: number; z: number } | null) => void;
}

const EYE_HEIGHT = 1.75;
const MANUAL_SPEED = 6.2;
const AUTO_WALK_SPEED = 9.5;

/** Continuous guided walkthrough path avoiding the courtyard reflecting pool. */
const GUIDED_TOUR_PATH: { x: number; z: number }[] = [
  { x: -7, z: 31 },
  { x: 0, z: 22 },
  { x: 0, z: 18 },
  { x: 0, z: 4 },
  { x: 0, z: -15 },
  { x: -14, z: -16 },
  { x: -14, z: -2 },
  { x: -14, z: 8 },
  { x: 0, z: 11 },
  { x: 14, z: 8 },
  { x: 14, z: -2 },
  { x: 14, z: -16 },
  { x: 0, z: -12 },
  { x: 0, z: 22 },
  { x: 7, z: 31 },
  { x: 0, z: 36 },
];

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

export function PlayerController({
  walkGoal,
  isGuidedTour,
  mobileInput,
  onUserInterruptWalk,
  onWalkProgress,
}: PlayerControllerProps) {
  const { camera, gl } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const yaw = useRef(0);
  const pitch = useRef(0);
  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const walkQueue = useRef<{ x: number; z: number; yaw?: number; lookAt?: [number, number, number] }[]>([]);
  const pendingLookAt = useRef<[number, number, number] | null>(null);
  const tourIndex = useRef(0);

  // Queue smooth footprint-glide waypoints whenever walkGoal changes
  useEffect(() => {
    if (!walkGoal || walkGoal.waypoints.length === 0) return;

    const finalTarget = walkGoal.waypoints[walkGoal.waypoints.length - 1];
    const fromOutside = camera.position.z >= MOSQUE.facadeZ;
    const toOutside = finalTarget.z >= MOSQUE.facadeZ;

    pendingLookAt.current = finalTarget.lookAt ?? null;

    const path: { x: number; z: number; yaw?: number; lookAt?: [number, number, number] }[] = [];
    if (fromOutside !== toOutside) {
      path.push({ x: 0, z: fromOutside ? MOSQUE.facadeZ + 2 : MOSQUE.facadeZ - 2 });
      path.push({ x: 0, z: toOutside ? MOSQUE.facadeZ + 2 : MOSQUE.facadeZ - 2 });
    }
    path.push(...walkGoal.waypoints);
    walkQueue.current = path;
  }, [walkGoal, camera]);

  useEffect(() => {
    if (isGuidedTour) {
      walkQueue.current = [];
      pendingLookAt.current = null;
      tourIndex.current = 0;
    }
  }, [isGuidedTour]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (walkQueue.current.length > 0 || isGuidedTour || pendingLookAt.current) {
          walkQueue.current = [];
          pendingLookAt.current = null;
          onWalkProgress?.(null);
          onUserInterruptWalk();
        }
      }
      keys.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging.current = true;
      pendingLookAt.current = null;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging.current) return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      yaw.current -= dx * 0.0035;
      pitch.current = Math.max(-0.85, Math.min(0.85, pitch.current - dy * 0.0035));
    };
    const onPointerUp = () => {
      isDragging.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl.domElement, isGuidedTour, onUserInterruptWalk, onWalkProgress]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (mobileInput.lookDeltaX !== 0 || mobileInput.lookDeltaY !== 0) {
      pendingLookAt.current = null;
      yaw.current -= mobileInput.lookDeltaX * 0.004;
      pitch.current = Math.max(-0.85, Math.min(0.85, pitch.current - mobileInput.lookDeltaY * 0.004));
    }

    let forward = 0;
    let strafe = 0;
    if (keys.current['KeyW'] || keys.current['ArrowUp']) forward += 1;
    if (keys.current['KeyS'] || keys.current['ArrowDown']) forward -= 1;
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) strafe -= 1;
    if (keys.current['KeyD'] || keys.current['ArrowRight']) strafe += 1;
    forward += mobileInput.forward;
    strafe += mobileInput.strafe;

    if (forward !== 0 || strafe !== 0) {
      const dir = new THREE.Vector3(strafe, 0, -forward).normalize();
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current);
      const resolved = resolveMovement(
        { x: camera.position.x, z: camera.position.z },
        {
          x: camera.position.x + dir.x * MANUAL_SPEED * dt,
          z: camera.position.z + dir.z * MANUAL_SPEED * dt,
        },
      );
      camera.position.x = resolved.x;
      camera.position.z = resolved.z;
    } else {
      // Silky Matterport-style camera glide with smooth ease-out deceleration
      const activeTarget = isGuidedTour
        ? GUIDED_TOUR_PATH[tourIndex.current]
        : walkQueue.current[0];

      if (activeTarget) {
        const dx = activeTarget.x - camera.position.x;
        const dz = activeTarget.z - camera.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.25) {
          if (isGuidedTour) {
            tourIndex.current = (tourIndex.current + 1) % GUIDED_TOUR_PATH.length;
          } else {
            const finished = walkQueue.current.shift();
            if (walkQueue.current.length === 0) {
              if (finished?.yaw !== undefined && !finished.lookAt) {
                yaw.current = lerpAngle(yaw.current, finished.yaw, 0.35);
              }
              onWalkProgress?.(null);
            }
          }
        } else {
          // Smooth ease-out speed inside 2.5m of destination for refined arrival
          const easeFactor = dist < 2.5 ? Math.max(0.28, dist / 2.5) : 1;
          const speed = AUTO_WALK_SPEED * easeFactor;
          const step = Math.min(dist, speed * dt);
          const nx = dx / dist;
          const nz = dz / dist;
          const resolved = resolveMovement(
            { x: camera.position.x, z: camera.position.z },
            { x: camera.position.x + nx * step, z: camera.position.z + nz * step },
          );
          camera.position.x = resolved.x;
          camera.position.z = resolved.z;

          if (!isDragging.current) {
            const lookTarget = walkQueue.current.length === 1 ? pendingLookAt.current : null;
            if (lookTarget) {
              const lx = lookTarget[0] - camera.position.x;
              const ly = lookTarget[1] - EYE_HEIGHT;
              const lz = lookTarget[2] - camera.position.z;
              const horiz = Math.hypot(lx, lz) || 0.001;
              yaw.current = lerpAngle(yaw.current, Math.atan2(-lx, -lz), Math.min(1, dt * 6));
              pitch.current += (Math.atan2(ly, horiz) - pitch.current) * Math.min(1, dt * 6);
            } else {
              yaw.current = lerpAngle(yaw.current, Math.atan2(-nx, -nz), Math.min(1, dt * 4.5));
              pitch.current += (0 - pitch.current) * Math.min(1, dt * 4);
            }
          }
        }
      } else if (pendingLookAt.current && !isDragging.current) {
        // Finish turning smoothly toward the selected artwork once arrived
        const [tx, ty, tz] = pendingLookAt.current;
        const lx = tx - camera.position.x;
        const ly = ty - EYE_HEIGHT;
        const lz = tz - camera.position.z;
        const horiz = Math.hypot(lx, lz) || 0.001;
        const desiredYaw = Math.atan2(-lx, -lz);
        const desiredPitch = Math.atan2(ly, horiz);
        yaw.current = lerpAngle(yaw.current, desiredYaw, Math.min(1, dt * 6.5));
        pitch.current += (desiredPitch - pitch.current) * Math.min(1, dt * 6.5);
      }
    }

    // Rock-steady architectural eye height + spatial courtyard/sanctuary audio cross-fade
    camera.position.y = EYE_HEIGHT;
    spatialAudio.updateListenerZ(camera.position.z);

    const euler = new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
  });

  return null;
}
