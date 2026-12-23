import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import type { HallId } from '../contracts/artwork';
import { spatialAudio } from '../audio/ambientSound';
import { resolveMovement, type BarrierSegment } from './collision';
import type { ArtworkWallSlot } from './artworkSlots';
import {
  BASE_FOV,
  MAX_SCROLL_SPEED,
  MAX_SCROLL_YAW_RATE,
  clampZoomFov,
  computeDynamicFov,
  computeJourneyProgress,
  computeWalkBob,
  dampValue,
  detectHallFromPosition,
  findArtworkInLine,
  normalizeWheelDelta,
} from './scrollPhysics';
import { advanceAlongRotunda, isInRotundaDoorwayZ, rotundaPathPoint, projectToRotundaPath } from './rotundaWorldMath';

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
  initialYaw?: number;
  artworkSlots?: readonly ArtworkWallSlot[];
  barriers?: readonly BarrierSegment[];
  onUserInterruptWalk: () => void;
  onWalkProgress?: (pos: { x: number; z: number } | null) => void;
  onJourneyProgress?: (percent: number) => void;
  onZoneChange?: (hallId: HallId) => void;
  onInRotundaChange?: (inRotunda: boolean) => void;
  suspendKeyboard?: boolean;
}

const EYE_HEIGHT = 1.75;
const MANUAL_SPEED = 6.2;
const AUTO_WALK_SPEED = 9.5;

/** Continuous guided walkthrough path around the Medina umbrellas and reflecting pool. */
const GUIDED_TOUR_PATH: { x: number; z: number }[] = [
  { x: -9.5, z: 47 },
  { x: 0, z: 26 },
  { x: 0, z: 17 },
  { x: 0, z: -10 },
  { x: 0, z: -28 },
  { x: -34, z: -26 },
  { x: -34, z: -10 },
  { x: -34, z: 8 },
  { x: 0, z: 11 },
  { x: 34, z: 8 },
  { x: 34, z: -10 },
  { x: 34, z: -26 },
  { x: 0, z: -24 },
  { x: 0, z: 24 },
  { x: 9.5, z: 47 },
  { x: 0, z: 62 },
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
  initialYaw = 0,
  artworkSlots = [],
  barriers = [],
  onUserInterruptWalk,
  onWalkProgress,
  onJourneyProgress,
  onZoneChange,
  onInRotundaChange,
  suspendKeyboard = false,
}: PlayerControllerProps) {
  const { camera, gl } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const yaw = useRef(initialYaw);
  const pitch = useRef(0);
  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const walkQueue = useRef<{ x: number; z: number; yaw?: number; lookAt?: [number, number, number] }[]>([]);
  const pendingLookAt = useRef<[number, number, number] | null>(null);
  const pendingYaw = useRef<number | null>(null);
  const lastAutoFocusedKey = useRef<string | null>(null);
  const wasMovingManually = useRef(false);
  const tourIndex = useRef(0);
  const scrollForwardVel = useRef(0);
  const scrollYawVel = useRef(0);
  const manualVelX = useRef(0);
  const manualVelZ = useRef(0);
  const targetBaseFov = useRef(BASE_FOV);
  const smoothedSpeed = useRef(0);
  const bobPhase = useRef(0);
  const lastReportedProgress = useRef(-1);
  const lastReportedZone = useRef<HallId | null>(null);
  const lastReportedInRotunda = useRef<boolean | null>(null);

  // Queue smooth footprint-glide waypoints whenever walkGoal changes
  useEffect(() => {
    if (!walkGoal || walkGoal.waypoints.length === 0) return;

    scrollForwardVel.current = 0;
    const finalTarget = walkGoal.waypoints[walkGoal.waypoints.length - 1];
    const fromOutside = camera.position.z >= MOSQUE.facadeZ;
    const toOutside = finalTarget.z >= MOSQUE.facadeZ;

    pendingLookAt.current = finalTarget.lookAt ?? null;
    pendingYaw.current = null;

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
      pendingYaw.current = null;
      tourIndex.current = 0;
    }
  }, [isGuidedTour]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (suspendKeyboard) return;
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (!isTextInput && (e.code === 'Digit0' || e.code === 'Numpad0')) {
        targetBaseFov.current = BASE_FOV;
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (walkQueue.current.length > 0 || isGuidedTour || pendingLookAt.current || pendingYaw.current !== null) {
          walkQueue.current = [];
          pendingLookAt.current = null;
          pendingYaw.current = null;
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
    dom.style.touchAction = 'none';
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      isDragging.current = true;
      pendingLookAt.current = null;
      pendingYaw.current = null;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !isDragging.current) return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      yaw.current -= dx * 0.0035;
      pitch.current = Math.max(-0.85, Math.min(0.85, pitch.current - dy * 0.0035));
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') isDragging.current = false;
    };

    // Native mobile touch gestures:
    // - 1-finger drag (> 8px threshold so taps still click artworks/floor): smooth 360° look
    // - 2-finger vertical swipe: silky momentum scroll walkthrough (matches PC mouse wheel)
    // - 2-finger pinch: smooth FOV zoom
    let touchMode: 'none' | 'look' | 'scroll' = 'none';
    let tStartX = 0;
    let tStartY = 0;
    let tLastX = 0;
    let tLastY = 0;
    let tLastMidY = 0;
    let tLastPinchDist = 0;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchMode = 'none';
        tStartX = e.touches[0].clientX;
        tStartY = e.touches[0].clientY;
        tLastX = tStartX;
        tLastY = tStartY;
      } else if (e.touches.length >= 2) {
        touchMode = 'scroll';
        isDragging.current = false;
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        tLastMidY = (t0.clientY + t1.clientY) / 2;
        tLastPinchDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        if (walkQueue.current.length > 0 || isGuidedTour || pendingLookAt.current || pendingYaw.current !== null) {
          walkQueue.current = [];
          pendingLookAt.current = null;
          pendingYaw.current = null;
          onWalkProgress?.(null);
          onUserInterruptWalk();
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const cx = e.touches[0].clientX;
        const cy = e.touches[0].clientY;
        if (touchMode === 'none' && Math.hypot(cx - tStartX, cy - tStartY) > 8) {
          touchMode = 'look';
          isDragging.current = true;
          pendingLookAt.current = null;
          pendingYaw.current = null;
        }
        if (touchMode === 'look') {
          e.preventDefault();
          const dx = cx - tLastX;
          const dy = cy - tLastY;
          yaw.current -= dx * 0.0046;
          pitch.current = Math.max(-0.85, Math.min(0.85, pitch.current - dy * 0.0046));
        }
        tLastX = cx;
        tLastY = cy;
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const midY = (t0.clientY + t1.clientY) / 2;
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const dMidY = tLastMidY - midY;
        const dDist = dist - tLastPinchDist;
        tLastMidY = midY;
        tLastPinchDist = dist;

        // 2-finger swipe forward/backward with full momentum
        scrollForwardVel.current = Math.max(
          -MAX_SCROLL_SPEED,
          Math.min(MAX_SCROLL_SPEED, scrollForwardVel.current + dMidY * 0.12),
        );
        // Subtle 2-finger pinch zoom
        if (Math.abs(dDist) > 1.2) {
          targetBaseFov.current = clampZoomFov(targetBaseFov.current - dDist * 0.08);
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        touchMode = 'none';
        isDragging.current = false;
      } else if (e.touches.length === 1) {
        touchMode = 'none';
        tStartX = e.touches[0].clientX;
        tStartY = e.touches[0].clientY;
        tLastX = tStartX;
        tLastY = tStartY;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = normalizeWheelDelta(e.deltaY, e.deltaMode);
      const dx = normalizeWheelDelta(e.deltaX, e.deltaMode);

      if (e.ctrlKey || e.metaKey || e.altKey) {
        targetBaseFov.current = clampZoomFov(targetBaseFov.current + dy * 0.045);
        return;
      }

      if (walkQueue.current.length > 0 || isGuidedTour || pendingLookAt.current || pendingYaw.current !== null) {
        walkQueue.current = [];
        pendingLookAt.current = null;
        pendingYaw.current = null;
        onWalkProgress?.(null);
        onUserInterruptWalk();
      }

      scrollForwardVel.current = Math.max(
        -MAX_SCROLL_SPEED,
        Math.min(MAX_SCROLL_SPEED, scrollForwardVel.current + dy * 0.032),
      );
      scrollYawVel.current = Math.max(
        -MAX_SCROLL_YAW_RATE,
        Math.min(MAX_SCROLL_YAW_RATE, scrollYawVel.current - dx * 0.0085),
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });
    dom.addEventListener('touchend', onTouchEnd);
    dom.addEventListener('touchcancel', onTouchEnd);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      dom.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl.domElement, isGuidedTour, onUserInterruptWalk, onWalkProgress, suspendKeyboard]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const prevX = camera.position.x;
    const prevZ = camera.position.z;

    if (mobileInput.lookDeltaX !== 0 || mobileInput.lookDeltaY !== 0) {
      pendingLookAt.current = null;
      pendingYaw.current = null;
      yaw.current -= mobileInput.lookDeltaX * 0.004;
      pitch.current = Math.max(-0.85, Math.min(0.85, pitch.current - mobileInput.lookDeltaY * 0.004));
    }

    if (Math.abs(scrollYawVel.current) > 0.001) {
      yaw.current += scrollYawVel.current * dt;
      scrollYawVel.current = dampValue(scrollYawVel.current, 0, 7.5, dt);
    } else {
      scrollYawVel.current = 0;
    }

    // Optional Q / E keys for smooth 360° human head turning
    if (!suspendKeyboard) {
      if (keys.current['KeyQ']) {
        pendingLookAt.current = null;
        pendingYaw.current = null;
        yaw.current += 1.65 * dt;
      }
      if (keys.current['KeyE']) {
        pendingLookAt.current = null;
        pendingYaw.current = null;
        yaw.current -= 1.65 * dt;
      }
    }

    let forward = 0;
    let strafe = 0;
    if (keys.current['KeyW'] || keys.current['ArrowUp']) forward += 1;
    if (keys.current['KeyS'] || keys.current['ArrowDown']) forward -= 1;
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) strafe -= 1;
    if (keys.current['KeyD'] || keys.current['ArrowRight']) strafe += 1;
    forward += mobileInput.forward;
    strafe += mobileInput.strafe;

    // Rotunda path mode: ONLY steers along the carpet when scrolling forward/backward with no manual drag or strafe,
    // preserving full 360° turning and camera-relative left/right movement anywhere inside the gallery!
    const px = camera.position.x;
    const pz = camera.position.z;
    const insideRotunda = px >= MOSQUE.halfW;
    const nearDoorway = px > MOSQUE.halfW - 2.5 && isInRotundaDoorwayZ(pz, 0);
    let pathSign = 0;
    if ((insideRotunda || nearDoorway) && !isDragging.current && strafe === 0 && forward === 0) {
      const { s } = projectToRotundaPath(px, pz);
      const t = rotundaPathPoint(s, 0).tangentYaw;
      const dot = Math.sin(yaw.current) * Math.sin(t) + Math.cos(yaw.current) * Math.cos(t);
      if (insideRotunda || Math.abs(dot) > 0.5) pathSign = dot >= 0 ? 1 : -1;
    }
    const pathSpeed =
      strafe === 0 && forward === 0 && Math.abs(scrollForwardVel.current) > 0.02
        ? scrollForwardVel.current
        : 0;

    if (pathSign !== 0 && pathSpeed !== 0 && walkQueue.current.length === 0 && !isGuidedTour) {
      wasMovingManually.current = true;
      manualVelX.current = 0;
      manualVelZ.current = 0;
      const step = advanceAlongRotunda(px, pz, pathSign * pathSpeed * dt, dt);
      camera.position.x = step.x;
      camera.position.z = step.z;
      if (!isDragging.current) {
        const faceYaw = pathSign > 0 ? step.tangentYaw : step.tangentYaw + Math.PI;
        yaw.current = lerpAngle(yaw.current, faceYaw, Math.min(1, dt * 4.5));
        pitch.current += (0 - pitch.current) * Math.min(1, dt * 2);
      }
      scrollForwardVel.current = dampValue(scrollForwardVel.current, 0, 5.2, dt);
    } else if (
      forward !== 0 ||
      strafe !== 0 ||
      Math.abs(manualVelX.current) > 0.04 ||
      Math.abs(manualVelZ.current) > 0.04
    ) {
      scrollForwardVel.current = 0;
      if (forward !== 0 || strafe !== 0) {
        wasMovingManually.current = true;
        const dir = new THREE.Vector3(strafe, 0, -forward).normalize();
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current);
        manualVelX.current = dampValue(manualVelX.current, dir.x * MANUAL_SPEED, 10, dt);
        manualVelZ.current = dampValue(manualVelZ.current, dir.z * MANUAL_SPEED, 10, dt);
      } else {
        manualVelX.current = dampValue(manualVelX.current, 0, 10, dt);
        manualVelZ.current = dampValue(manualVelZ.current, 0, 10, dt);
      }
      const resolved = resolveMovement(
        { x: camera.position.x, z: camera.position.z },
        {
          x: camera.position.x + manualVelX.current * dt,
          z: camera.position.z + manualVelZ.current * dt,
        },
        barriers,
      );
      camera.position.x = resolved.x;
      camera.position.z = resolved.z;
    } else if (Math.abs(scrollForwardVel.current) > 0.02) {
      wasMovingManually.current = true;
      manualVelX.current = 0;
      manualVelZ.current = 0;
      const dir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current);
      const resolved = resolveMovement(
        { x: camera.position.x, z: camera.position.z },
        {
          x: camera.position.x + dir.x * scrollForwardVel.current * dt,
          z: camera.position.z + dir.z * scrollForwardVel.current * dt,
        },
        barriers,
      );
      camera.position.x = resolved.x;
      camera.position.z = resolved.z;
      scrollForwardVel.current = dampValue(scrollForwardVel.current, 0, 5.2, dt);
    } else {
      scrollForwardVel.current = 0;
      manualVelX.current = 0;
      manualVelZ.current = 0;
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
                pendingYaw.current = finished.yaw;
              } else if (!finished?.lookAt && artworkSlots.length > 0) {
                const match = findArtworkInLine(
                  { x: camera.position.x, z: camera.position.z },
                  artworkSlots,
                );
                if (match) {
                  pendingLookAt.current = match.pos;
                  lastAutoFocusedKey.current = match.key;
                }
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
            barriers,
          );
          const moved = Math.hypot(resolved.x - camera.position.x, resolved.z - camera.position.z);
          camera.position.x = resolved.x;
          camera.position.z = resolved.z;

          // Stop cleanly right at any wall/rope boundary instead of pushing or jittering
          if (!isGuidedTour && step > 0.02 && moved < step * 0.25) {
            walkQueue.current = [];
            onWalkProgress?.(null);
          } else if (!isDragging.current) {
            const tourMatch =
              isGuidedTour && artworkSlots.length > 0
                ? findArtworkInLine({ x: camera.position.x, z: camera.position.z }, artworkSlots, 5.5)
                : null;
            const lookTarget =
              walkQueue.current.length === 1
                ? pendingLookAt.current
                : tourMatch?.pos ?? null;
            if (lookTarget) {
              const lx = lookTarget[0] - camera.position.x;
              const ly = lookTarget[1] - EYE_HEIGHT;
              const lz = lookTarget[2] - camera.position.z;
              const horiz = Math.hypot(lx, lz) || 0.001;
              const blend = tourMatch ? Math.min(1, dt * 3.2) : Math.min(1, dt * 6);
              yaw.current = lerpAngle(yaw.current, Math.atan2(-lx, -lz), blend);
              pitch.current += (Math.atan2(ly, horiz) - pitch.current) * blend;
            } else {
              yaw.current = lerpAngle(yaw.current, Math.atan2(-nx, -nz), Math.min(1, dt * 4.5));
              pitch.current += (0 - pitch.current) * Math.min(1, dt * 4);
            }
          }
        }
      } else if (pendingLookAt.current && !isDragging.current) {
        // Finish turning smoothly toward the selected or in-line artwork, then hand back full control
        const [tx, ty, tz] = pendingLookAt.current;
        const lx = tx - camera.position.x;
        const ly = ty - EYE_HEIGHT;
        const lz = tz - camera.position.z;
        const horiz = Math.hypot(lx, lz) || 0.001;
        const desiredYaw = Math.atan2(-lx, -lz);
        const desiredPitch = Math.atan2(ly, horiz);
        yaw.current = lerpAngle(yaw.current, desiredYaw, Math.min(1, dt * 6.5));
        pitch.current += (desiredPitch - pitch.current) * Math.min(1, dt * 6.5);
        let yDiff = ((desiredYaw - yaw.current + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (yDiff < -Math.PI) yDiff += Math.PI * 2;
        if (Math.abs(yDiff) < 0.015 && Math.abs(desiredPitch - pitch.current) < 0.015) {
          pendingLookAt.current = null;
        }
      } else if (pendingYaw.current !== null && !isDragging.current) {
        // Finish turning smoothly toward the destination landmark yaw once arrived
        yaw.current = lerpAngle(yaw.current, pendingYaw.current, Math.min(1, dt * 6.5));
        pitch.current += (0 - pitch.current) * Math.min(1, dt * 6.5);
        let diff = ((pendingYaw.current - yaw.current + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.008 && Math.abs(pitch.current) < 0.008) {
          yaw.current = pendingYaw.current;
          pitch.current = 0;
          pendingYaw.current = null;
        }
      }
    }

    // Speed-driven gentle walking bob & dynamic FOV breathing (zero jitter at rest)
    const speedMps = Math.hypot(camera.position.x - prevX, camera.position.z - prevZ) / Math.max(dt, 0.001);
    smoothedSpeed.current = dampValue(smoothedSpeed.current, Math.min(speedMps, 12), 6, dt);

    // Track zone exit & trigger smooth auto-turn when manual/scroll walk settles in line with a frame
    if (artworkSlots.length > 0 && !isGuidedTour && walkQueue.current.length === 0) {
      const inLine = findArtworkInLine({ x: camera.position.x, z: camera.position.z }, artworkSlots);
      if (!inLine) {
        lastAutoFocusedKey.current = null;
      } else if (
        wasMovingManually.current &&
        smoothedSpeed.current <= 0.18 &&
        !isDragging.current &&
        pendingLookAt.current === null &&
        inLine.key !== lastAutoFocusedKey.current
      ) {
        wasMovingManually.current = false;
        pendingLookAt.current = inLine.pos;
        lastAutoFocusedKey.current = inLine.key;
      } else if (wasMovingManually.current && smoothedSpeed.current <= 0.18) {
        wasMovingManually.current = false;
      }
    }
    if (smoothedSpeed.current > 0.15) {
      bobPhase.current += dt * (4.2 + smoothedSpeed.current * 0.55);
    }
    camera.position.y = EYE_HEIGHT + computeWalkBob(bobPhase.current, smoothedSpeed.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const desiredFov = computeDynamicFov(targetBaseFov.current, smoothedSpeed.current);
      const nextFov = dampValue(camera.fov, desiredFov, 7, dt);
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }

    if (onJourneyProgress) {
      const pct = Math.round(computeJourneyProgress(camera.position.z) * 100);
      if (pct !== lastReportedProgress.current) {
        lastReportedProgress.current = pct;
        onJourneyProgress(pct);
      }
    }

    if (onZoneChange) {
      const zone = detectHallFromPosition(camera.position.x, camera.position.z);
      if (lastReportedZone.current === null) {
        lastReportedZone.current = zone;
      } else if (zone !== lastReportedZone.current) {
        lastReportedZone.current = zone;
        onZoneChange(zone);
      }
    }

    const inRotunda = camera.position.x > MOSQUE.halfW - 0.2;
    if (onInRotundaChange && inRotunda !== lastReportedInRotunda.current) {
      lastReportedInRotunda.current = inRotunda;
      onInRotundaChange(inRotunda);
    }

    spatialAudio.updateListenerZ(camera.position.z);

    const euler = new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
  });

  return null;
}
