import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { HALLS } from '../data/halls';
import type { HallId } from '../contracts/artwork';
import { resolveMovement } from './collision';

export interface MobileMoveInput {
  forward: number; // -1 to 1
  strafe: number; // -1 to 1
  lookDeltaX: number;
  lookDeltaY: number;
}

interface PlayerControllerProps {
  activeHall: HallId;
  teleportTarget: { position: [number, number, number]; yaw: number; seq: number } | null;
  mobileInput: MobileMoveInput;
}

const EYE_HEIGHT = 1.7;
const MOVE_SPEED = 5.5;

export function PlayerController({
  activeHall,
  teleportTarget,
  mobileInput,
}: PlayerControllerProps) {
  const { camera, gl } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const yaw = useRef(0);
  const pitch = useRef(0);
  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  // Handle teleportation when switching halls or returning to lobby
  useEffect(() => {
    if (!teleportTarget) return;
    camera.position.set(...teleportTarget.position);
    yaw.current = teleportTarget.yaw;
    pitch.current = 0;
  }, [teleportTarget, camera]);

  // Keyboard & mouse look listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging.current = true;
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
  }, [gl.domElement]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Apply mobile look delta if present
    if (mobileInput.lookDeltaX !== 0 || mobileInput.lookDeltaY !== 0) {
      yaw.current -= mobileInput.lookDeltaX * 0.004;
      pitch.current = Math.max(
        -0.85,
        Math.min(0.85, pitch.current - mobileInput.lookDeltaY * 0.004),
      );
    }

    // Apply camera orientation
    const euler = new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    // Compute movement vector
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

      const nextX = camera.position.x + dir.x * MOVE_SPEED * dt;
      const nextZ = camera.position.z + dir.z * MOVE_SPEED * dt;

      // Wall + furniture collision (pure, unit-tested in collision.test.ts)
      const resolved = resolveMovement(
        HALLS[activeHall],
        { x: camera.position.x, z: camera.position.z },
        { x: nextX, z: nextZ },
      );
      camera.position.x = resolved.x;
      camera.position.z = resolved.z;
      camera.position.y = EYE_HEIGHT;
    }
  });

  return null;
}
