import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

interface VelvetRopeBarrierProps {
  width: number;
  distanceFromWall?: number;
  postCount?: number;
}

const BRUSHED_GOLD = '#c9a148';
const VELVET_CRIMSON = '#8d1322';
const FELT_DARK = '#2a2a2e';

const GOLD_MAT = new THREE.MeshStandardMaterial({
  color: BRUSHED_GOLD,
  metalness: 0.84,
  roughness: 0.22,
});
const CRIMSON_MAT = new THREE.MeshStandardMaterial({
  color: VELVET_CRIMSON,
  roughness: 0.84,
  metalness: 0.04,
});
const FELT_MAT = new THREE.MeshStandardMaterial({
  color: FELT_DARK,
  roughness: 0.92,
});

const FELT_GEO = new THREE.CylinderGeometry(0.165, 0.17, 0.016, 16);
const FERRULE_GEO = new THREE.CylinderGeometry(0.026, 0.024, 0.055, 8);
FERRULE_GEO.rotateZ(Math.PI / 2);

function buildNormalized(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (g.getAttribute('uv')) g.deleteAttribute('uv');
  geo.dispose();
  return g;
}

/** Single merged brass stanchion post geometry (shared across all barriers in the museum). */
const MERGED_POST_GEO = (() => {
  const base1 = new THREE.CylinderGeometry(0.135, 0.16, 0.034, 16);
  base1.translate(0, 0.03, 0);
  const base2 = new THREE.CylinderGeometry(0.042, 0.125, 0.028, 16);
  base2.translate(0, 0.056, 0);
  const shaft = new THREE.CylinderGeometry(0.022, 0.024, 0.86, 10);
  shaft.translate(0, 0.49, 0);
  const collar = new THREE.TorusGeometry(0.032, 0.009, 8, 14);
  collar.rotateX(Math.PI / 2);
  collar.translate(0, 0.82, 0);
  const finial = new THREE.SphereGeometry(0.042, 12, 10);
  finial.translate(0, 0.94, 0);

  const parts = [base1, base2, shaft, collar, finial].map(buildNormalized);
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.CylinderGeometry(0.03, 0.12, 0.94, 12);
})();

/**
 * High-craft brushed-gold museum stanchions with gracefully draped crimson-velvet
 * catenary ropes grounded on the marble floor (`y = 0`) at `z = distanceFromWall`.
 * Uses shared module-level geometries/materials + instancing (~4 draw calls per barrier).
 */
export function VelvetRopeBarrier({
  width,
  distanceFromWall = 1.15,
  postCount = 3,
}: VelvetRopeBarrierProps) {
  const safeCount = Math.max(2, postCount);
  const postMeshRef = useRef<THREE.InstancedMesh>(null);
  const feltMeshRef = useRef<THREE.InstancedMesh>(null);
  const ferruleMeshRef = useRef<THREE.InstancedMesh>(null);

  const postXs = useMemo(() => {
    const startX = -width / 2;
    const step = width / (safeCount - 1);
    return Array.from({ length: safeCount }, (_, i) => startX + i * step);
  }, [width, safeCount]);

  const ferruleCount = (postXs.length - 1) * 2;

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    postXs.forEach((px, i) => {
      m.makeTranslation(px, 0, 0);
      postMeshRef.current?.setMatrixAt(i, m);
      m.makeTranslation(px, 0.008, 0);
      feltMeshRef.current?.setMatrixAt(i, m);
    });
    if (postMeshRef.current) postMeshRef.current.instanceMatrix.needsUpdate = true;
    if (feltMeshRef.current) feltMeshRef.current.instanceMatrix.needsUpdate = true;

    let fi = 0;
    for (let i = 0; i < postXs.length - 1; i++) {
      m.makeTranslation(postXs[i] + 0.045, 0.815, 0);
      ferruleMeshRef.current?.setMatrixAt(fi++, m);
      m.makeTranslation(postXs[i + 1] - 0.045, 0.815, 0);
      ferruleMeshRef.current?.setMatrixAt(fi++, m);
    }
    if (ferruleMeshRef.current) ferruleMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [postXs]);

  const mergedRopeGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < postXs.length - 1; i++) {
      const x0 = postXs[i] + 0.035;
      const x1 = postXs[i + 1] - 0.035;
      const pts: THREE.Vector3[] = [];
      const segments = 12;
      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const x = x0 + (x1 - x0) * t;
        const sag = Math.sin(t * Math.PI) * 0.22;
        pts.push(new THREE.Vector3(x, 0.82 - sag, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 16, 0.022, 8, false);
      parts.push(buildNormalized(tube));
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
  }, [postXs]);

  useEffect(() => () => mergedRopeGeo?.dispose(), [mergedRopeGeo]);

  return (
    <group position={[0, 0, distanceFromWall]}>
      <instancedMesh
        ref={feltMeshRef}
        args={[FELT_GEO, FELT_MAT, postXs.length]}
        receiveShadow
      />
      <instancedMesh
        ref={postMeshRef}
        args={[MERGED_POST_GEO, GOLD_MAT, postXs.length]}
      />
      <instancedMesh
        ref={ferruleMeshRef}
        args={[FERRULE_GEO, GOLD_MAT, ferruleCount]}
      />
      {mergedRopeGeo && <mesh geometry={mergedRopeGeo} material={CRIMSON_MAT} />}
    </group>
  );
}
