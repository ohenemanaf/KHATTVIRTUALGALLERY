import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import { createIslamicStainedWindowTexture, createMosqueGateDoorTexture } from './materials';
import { computeGateTargetOpen, dampValue } from './scrollPhysics';

interface MosqueEntranceGatesProps {
  isNight: boolean;
  onHoverHint?: (hint: string | null) => void;
  onEnterPortal?: (portalCenterX: number) => void;
}

interface PortalGateSpec {
  id: string;
  centerX: number;
  width: number;
  doorHeight: number;
  archPeak: number;
}

const GATE_SPECS: readonly PortalGateSpec[] = [
  { id: 'west-gate', centerX: -14, width: 5.0, doorHeight: 4.8, archPeak: 7.4 },
  { id: 'center-gate', centerX: 0, width: 9.0, doorHeight: 5.6, archPeak: 9.2 },
  { id: 'east-gate', centerX: 14, width: 5.0, doorHeight: 4.8, archPeak: 7.4 },
];

const GOLD_BRASS = '#c9a148';

function createFanlightGeo(width: number, height: number): THREE.ShapeGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.quadraticCurveTo(-hw, height * 0.78, 0, height);
  shape.quadraticCurveTo(hw, height * 0.78, hw, 0);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 20);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) / width, pos.getY(i) / height);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Monumental carved walnut & antique-brass double-leaf mosque entrance gates
 * installed inside all 3 Courtyard portals. Each gate swings smoothly inward
 * into the sanctuary automatically when the visitor scrolls/walks near it,
 * and closes gracefully once the visitor steps away.
 */
export function MosqueEntranceGates({
  isNight,
  onHoverHint,
  onEnterPortal,
}: MosqueEntranceGatesProps) {
  const { camera } = useThree();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [forcedOpen, setForcedOpen] = useState<Record<string, boolean>>({});

  const leftLeafRefs = useRef<(THREE.Group | null)[]>([]);
  const rightLeafRefs = useRef<(THREE.Group | null)[]>([]);
  const openAmounts = useRef<number[]>([0, 0, 0]);

  const doorTex = useMemo(() => createMosqueGateDoorTexture(), []);
  const windowTex = useMemo(() => createIslamicStainedWindowTexture(), []);

  const fanlightGeos = useMemo(
    () => GATE_SPECS.map((g) => createFanlightGeo(g.width, g.archPeak - g.doorHeight)),
    [],
  );

  useEffect(
    () => () => {
      doorTex.dispose();
      windowTex.dispose();
      fanlightGeos.forEach((g) => g.dispose());
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [doorTex, windowTex, fanlightGeos, onHoverHint],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    GATE_SPECS.forEach((spec, idx) => {
      const proximity = computeGateTargetOpen(camera.position, spec.centerX, MOSQUE.facadeZ, 9.5);
      const target = forcedOpen[spec.id] ? 1 : proximity;
      openAmounts.current[idx] = dampValue(openAmounts.current[idx], target, 4.2, dt);

      const angle = openAmounts.current[idx] * 1.42; // ~81° inward into sanctuary (-Z)
      const left = leftLeafRefs.current[idx];
      const right = rightLeafRefs.current[idx];
      if (left) left.rotation.y = angle;
      if (right) right.rotation.y = -angle;
    });
  });

  return (
    <group>
      {GATE_SPECS.map((spec, idx) => {
        const leafW = spec.width / 2 - 0.04;
        const hingeZ = MOSQUE.facadeZ - 0.34;
        const isHot = hoveredId === spec.id;

        return (
          <group key={spec.id}>
            {/* Fixed Luminous Mashrabiya Arched Fanlight Transom Above Gate */}
            <mesh geometry={fanlightGeos[idx]} position={[spec.centerX, spec.doorHeight, MOSQUE.facadeZ + 0.08]}>
              <meshStandardMaterial
                map={windowTex}
                emissiveMap={windowTex}
                emissive={isNight ? '#ffdfa0' : '#dcf4fc'}
                emissiveIntensity={isNight ? 0.65 : 0.72}
                roughness={0.28}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Sculpted Antique-Gold Transom Lintels */}
            <mesh position={[spec.centerX, spec.doorHeight, MOSQUE.facadeZ + 0.1]}>
              <boxGeometry args={[spec.width + 0.08, 0.14, 0.24]} />
              <meshStandardMaterial color={GOLD_BRASS} metalness={0.78} roughness={0.25} />
            </mesh>

            {/* Left Hinged Carved Walnut & Brass Gate Leaf */}
            <group
              ref={(el) => {
                leftLeafRefs.current[idx] = el;
              }}
              position={[spec.centerX - spec.width / 2, 0, hingeZ]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(spec.id);
                document.body.style.cursor = 'pointer';
                onHoverHint?.('Grand Mosque Gate — Scroll closer to auto-open or click to enter');
              }}
              onPointerOut={() => {
                setHoveredId((c) => (c === spec.id ? null : c));
                document.body.style.cursor = 'auto';
                onHoverHint?.(null);
              }}
              onClick={(e) => {
                if (e.delta > 6) return;
                e.stopPropagation();
                setForcedOpen((prev) => ({ ...prev, [spec.id]: true }));
                onHoverHint?.(null);
                onEnterPortal?.(spec.centerX);
              }}
            >
              <mesh castShadow receiveShadow position={[leafW / 2, spec.doorHeight / 2, 0]}>
                <boxGeometry args={[leafW, spec.doorHeight, 0.16]} />
                <meshStandardMaterial
                  map={doorTex}
                  roughness={0.48}
                  metalness={0.14}
                  emissive={isHot ? '#c9a148' : '#000000'}
                  emissiveIntensity={isHot ? 0.14 : 0}
                />
              </mesh>
              {/* Brass Meeting Edge Strip */}
              <mesh position={[leafW, spec.doorHeight / 2, 0]}>
                <boxGeometry args={[0.04, spec.doorHeight, 0.18]} />
                <meshStandardMaterial color={GOLD_BRASS} metalness={0.82} roughness={0.22} />
              </mesh>
              {/* Antique-Gold Circular Pull Rings (Front & Back) */}
              {[-0.1, 0.1].map((rz) => (
                <group key={rz} position={[leafW - 0.34, 1.85, rz]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.13, 0.13, 0.03, 16]} />
                    <meshStandardMaterial color={GOLD_BRASS} metalness={0.84} roughness={0.2} />
                  </mesh>
                  <mesh position={[0, -0.1, rz > 0 ? 0.025 : -0.025]}>
                    <torusGeometry args={[0.11, 0.022, 8, 18]} />
                    <meshStandardMaterial color="#e8c670" metalness={0.86} roughness={0.18} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Right Hinged Carved Walnut & Brass Gate Leaf */}
            <group
              ref={(el) => {
                rightLeafRefs.current[idx] = el;
              }}
              position={[spec.centerX + spec.width / 2, 0, hingeZ]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(spec.id);
                document.body.style.cursor = 'pointer';
                onHoverHint?.('Grand Mosque Gate — Scroll closer to auto-open or click to enter');
              }}
              onPointerOut={() => {
                setHoveredId((c) => (c === spec.id ? null : c));
                document.body.style.cursor = 'auto';
                onHoverHint?.(null);
              }}
              onClick={(e) => {
                if (e.delta > 6) return;
                e.stopPropagation();
                setForcedOpen((prev) => ({ ...prev, [spec.id]: true }));
                onHoverHint?.(null);
                onEnterPortal?.(spec.centerX);
              }}
            >
              <mesh castShadow receiveShadow position={[-leafW / 2, spec.doorHeight / 2, 0]}>
                <boxGeometry args={[leafW, spec.doorHeight, 0.16]} />
                <meshStandardMaterial
                  map={doorTex}
                  roughness={0.48}
                  metalness={0.14}
                  emissive={isHot ? '#c9a148' : '#000000'}
                  emissiveIntensity={isHot ? 0.14 : 0}
                />
              </mesh>
              <mesh position={[-leafW, spec.doorHeight / 2, 0]}>
                <boxGeometry args={[0.04, spec.doorHeight, 0.18]} />
                <meshStandardMaterial color={GOLD_BRASS} metalness={0.82} roughness={0.22} />
              </mesh>
              {[-0.1, 0.1].map((rz) => (
                <group key={rz} position={[-(leafW - 0.34), 1.85, rz]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.13, 0.13, 0.03, 16]} />
                    <meshStandardMaterial color={GOLD_BRASS} metalness={0.84} roughness={0.2} />
                  </mesh>
                  <mesh position={[0, -0.1, rz > 0 ? 0.025 : -0.025]}>
                    <torusGeometry args={[0.11, 0.022, 8, 18]} />
                    <meshStandardMaterial color="#e8c670" metalness={0.86} roughness={0.18} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        );
      })}
    </group>
  );
}
