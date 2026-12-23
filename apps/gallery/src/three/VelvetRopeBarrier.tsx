import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface VelvetRopeBarrierProps {
  width: number;
  distanceFromWall?: number;
  postCount?: number;
}

const BRUSHED_GOLD = '#c9a148';
const VELVET_CRIMSON = '#8d1322';
const FELT_DARK = '#2a2a2e';

/**
 * High-craft brushed-gold museum stanchions with gracefully draped crimson-velvet
 * catenary ropes grounded on the marble floor (`y = 0`) at `z = distanceFromWall`.
 */
export function VelvetRopeBarrier({
  width,
  distanceFromWall = 1.15,
  postCount = 3,
}: VelvetRopeBarrierProps) {
  const safeCount = Math.max(2, postCount);

  const postXs = useMemo(() => {
    const startX = -width / 2;
    const step = width / (safeCount - 1);
    return Array.from({ length: safeCount }, (_, i) => startX + i * step);
  }, [width, safeCount]);

  const ropeGeos = useMemo(() => {
    const geos: THREE.TubeGeometry[] = [];
    for (let i = 0; i < postXs.length - 1; i++) {
      const x0 = postXs[i] + 0.035;
      const x1 = postXs[i + 1] - 0.035;
      const pts: THREE.Vector3[] = [];
      const segments = 15;
      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const x = x0 + (x1 - x0) * t;
        // Smooth parabolic catenary sag of 0.22m at mid-span
        const sag = Math.sin(t * Math.PI) * 0.22;
        pts.push(new THREE.Vector3(x, 0.82 - sag, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      geos.push(new THREE.TubeGeometry(curve, 20, 0.022, 10, false));
    }
    return geos;
  }, [postXs]);

  useEffect(() => () => ropeGeos.forEach((g) => g.dispose()), [ropeGeos]);

  return (
    <group position={[0, 0, distanceFromWall]}>
      {/* Upright Brushed-Gold Museum Stanchion Posts */}
      {postXs.map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          {/* Matte Charcoal Felt Floor Ring */}
          <mesh receiveShadow position={[0, 0.008, 0]}>
            <cylinderGeometry args={[0.165, 0.17, 0.016, 20]} />
            <meshStandardMaterial color={FELT_DARK} roughness={0.92} />
          </mesh>
          {/* Stepped Weighted Brushed-Gold Domed Base */}
          <mesh castShadow receiveShadow position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.135, 0.16, 0.034, 20]} />
            <meshStandardMaterial color={BRUSHED_GOLD} metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.056, 0]}>
            <cylinderGeometry args={[0.042, 0.125, 0.028, 18]} />
            <meshStandardMaterial color={BRUSHED_GOLD} metalness={0.82} roughness={0.24} />
          </mesh>
          {/* Slender Upright Brushed-Gold Shaft */}
          <mesh castShadow receiveShadow position={[0, 0.49, 0]}>
            <cylinderGeometry args={[0.022, 0.024, 0.86, 12]} />
            <meshStandardMaterial color={BRUSHED_GOLD} metalness={0.84} roughness={0.22} />
          </mesh>
          {/* Rope-Hook Collar Ring */}
          <mesh position={[0, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.032, 0.009, 8, 16]} />
            <meshStandardMaterial color={BRUSHED_GOLD} metalness={0.84} roughness={0.22} />
          </mesh>
          {/* Polished Spherical Brass Finial Ball */}
          <mesh castShadow position={[0, 0.94, 0]}>
            <sphereGeometry args={[0.042, 16, 12]} />
            <meshStandardMaterial color={BRUSHED_GOLD} metalness={0.86} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Draped Crimson-Velvet Catenary Ropes with Gold Snap-Hook Ferrules */}
      {ropeGeos.map((geo, idx) => {
        const leftX = postXs[idx] + 0.045;
        const rightX = postXs[idx + 1] - 0.045;
        return (
          <group key={idx}>
            <mesh castShadow geometry={geo}>
              <meshStandardMaterial color={VELVET_CRIMSON} roughness={0.84} metalness={0.04} />
            </mesh>
            {/* Gold Snap-Hook Ferrule Caps */}
            <mesh position={[leftX, 0.815, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.026, 0.024, 0.055, 10]} />
              <meshStandardMaterial color={BRUSHED_GOLD} metalness={0.84} roughness={0.22} />
            </mesh>
            <mesh position={[rightX, 0.815, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.024, 0.026, 0.055, 10]} />
              <meshStandardMaterial color={BRUSHED_GOLD} metalness={0.84} roughness={0.22} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
