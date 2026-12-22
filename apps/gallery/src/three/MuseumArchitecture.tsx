import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import {
  ALL_PILLARS,
  INTERIOR_PILLARS,
  MOSQUE,
} from '../data/halls';
import {
  createMarbleTexture,
  createPrayerMatTexture,
} from './materials';
import {
  createArchMouldingShape,
  createPointedArchPath,
  createPointedArchShape,
} from './shapes';
import { Label } from './Label';

interface GrandMosqueProps {
  reflectiveFloor: boolean;
  onFloorClick?: (point: { x: number; z: number }) => void;
  walkIndicator?: { x: number; z: number } | null;
}

const WHITE_STONE = '#ffffff';
const SOFT_MARBLE = '#f6f6f3';
const TRIM_GREY = '#e3e3de';
const NICHE_SHADE = '#ecece7';

/**
 * Monumental, continuous pure-white Islamic Mosque & Courtyard (Sahn).
 * Visitors start outside in the sunlit white marble courtyard, walk through
 * soaring pointed-arch portals into the hypostyle pillar hall beneath a grand
 * central white dome, walk around the marble pillars, view the Mihrab, Minbar,
 * and prayer mats, and inspect artworks displayed on the gallery walls.
 */
export function GrandMosque({
  reflectiveFloor,
  onFloorClick,
  walkIndicator,
}: GrandMosqueProps) {
  const halfW = MOSQUE.halfW;
  const fullW = halfW * 2;
  const interiorDepth = MOSQUE.facadeZ - MOSQUE.northZ; // 44m
  const interiorCenterZ = (MOSQUE.northZ + MOSQUE.facadeZ) / 2; // -4
  const totalDepth = MOSQUE.southZ - MOSQUE.northZ; // 70m
  const totalCenterZ = (MOSQUE.northZ + MOSQUE.southZ) / 2; // +9
  const h = MOSQUE.height;

  const textures = useMemo(() => {
    const marble = createMarbleTexture(SOFT_MARBLE, '#d0d0ca');
    marble.repeat.set(18, 24);
    const prayerMat = createPrayerMatTexture();
    return { marble, prayerMat };
  }, []);

  useEffect(
    () => () => {
      textures.marble.dispose();
      textures.prayerMat.dispose();
    },
    [textures],
  );

  // Grand facade wall at Z = +18 with 3 monumental open pointed archways
  const facadeShape = useMemo(() => {
    const wall = new THREE.Shape();
    wall.moveTo(-halfW, 0);
    wall.lineTo(halfW, 0);
    wall.lineTo(halfW, h);
    wall.lineTo(-halfW, h);
    wall.closePath();

    // Central grand portal (width 9m, height 9.2m)
    wall.holes.push(createPointedArchPath(new THREE.Path(), 9, 5.6, 3.6, 0));
    // Left & Right side portals (width 5m, height 7.4m)
    const leftArch = new THREE.Path();
    leftArch.moveTo(-16.5, 0);
    leftArch.lineTo(-16.5, 4.8);
    leftArch.quadraticCurveTo(-16.5, 6.9, -14, 7.4);
    leftArch.quadraticCurveTo(-11.5, 6.9, -11.5, 4.8);
    leftArch.lineTo(-11.5, 0);
    leftArch.closePath();
    wall.holes.push(leftArch);

    const rightArch = new THREE.Path();
    rightArch.moveTo(11.5, 0);
    rightArch.lineTo(11.5, 4.8);
    rightArch.quadraticCurveTo(11.5, 6.9, 14, 7.4);
    rightArch.quadraticCurveTo(16.5, 6.9, 16.5, 4.8);
    rightArch.lineTo(16.5, 0);
    rightArch.closePath();
    wall.holes.push(rightArch);

    return wall;
  }, [halfW, h]);

  // Ceiling slab over the interior with a circular opening for the central dome
  const ceilingShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-halfW, -interiorDepth / 2);
    s.lineTo(halfW, -interiorDepth / 2);
    s.lineTo(halfW, interiorDepth / 2);
    s.lineTo(-halfW, interiorDepth / 2);
    s.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, MOSQUE.domeRadius, 0, Math.PI * 2, false);
    s.holes.push(hole);
    return s;
  }, [halfW, interiorDepth]);

  return (
    <group>
      {/* Continuous Polished White Marble Floor (Courtyard + Interior) — click anywhere to walk */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, totalCenterZ]}
        onClick={(e) => {
          if (e.delta > 6) return; // Ignore camera look drags
          e.stopPropagation();
          onFloorClick?.({ x: e.point.x, z: e.point.z });
        }}
      >
        <planeGeometry args={[fullW, totalDepth]} />
        {reflectiveFloor ? (
          <MeshReflectorMaterial
            map={textures.marble}
            color={SOFT_MARBLE}
            resolution={512}
            blur={[260, 80]}
            mixBlur={1}
            mixStrength={0.28}
            mixContrast={1}
            depthScale={0.4}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            mirror={0}
            roughness={0.36}
            metalness={0}
          />
        ) : (
          <meshStandardMaterial map={textures.marble} roughness={0.28} metalness={0} />
        )}
      </mesh>

      {/* Subtle Click-to-Walk Destination Ring on the Marble Floor */}
      {walkIndicator && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[walkIndicator.x, 0.02, walkIndicator.z]}>
          <ringGeometry args={[0.28, 0.4, 32]} />
          <meshBasicMaterial color="#9e9b93" transparent opacity={0.75} />
        </mesh>
      )}

      {/* Grand Facade Wall with 3 Open Walk-Through Pointed Archways (Z = +18) */}
      <mesh position={[0, 0, MOSQUE.facadeZ - 0.45]}>
        <extrudeGeometry args={[facadeShape, { depth: 0.9, bevelEnabled: false, curveSegments: 28 }]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.86} />
      </mesh>
      {/* Facade Crown Parapet Cornice */}
      <mesh position={[0, h + 0.4, MOSQUE.facadeZ]}>
        <boxGeometry args={[fullW + 0.4, 0.8, 1.3]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.82} />
      </mesh>

      {/* Interior Perimeter Walls: North (Qibla), West, East */}
      <mesh position={[0, h / 2, MOSQUE.northZ]}>
        <boxGeometry args={[fullW, h, 0.7]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.9} />
      </mesh>
      <mesh position={[-halfW, h / 2, interiorCenterZ]}>
        <boxGeometry args={[0.7, h, interiorDepth]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.9} />
      </mesh>
      <mesh position={[halfW, h / 2, interiorCenterZ]}>
        <boxGeometry args={[0.7, h, interiorDepth]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.9} />
      </mesh>

      {/* Courtyard (Sahn) Perimeter Riwaq Walls (Height 7m) */}
      <mesh position={[-halfW, 3.5, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[0.6, 7, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.88} />
      </mesh>
      <mesh position={[halfW, 3.5, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[0.6, 7, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.88} />
      </mesh>
      <mesh position={[0, 3.5, MOSQUE.southZ]}>
        <boxGeometry args={[fullW, 7, 0.6]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.88} />
      </mesh>
      {/* Courtyard Colonnade Roof Overhangs (West, East, South Riwaq) */}
      <mesh position={[-halfW + 2.2, 7.1, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[4.6, 0.5, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.86} />
      </mesh>
      <mesh position={[halfW - 2.2, 7.1, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[4.6, 0.5, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.86} />
      </mesh>
      <mesh position={[0, 7.1, MOSQUE.southZ - 1.8]}>
        <boxGeometry args={[fullW, 0.5, 3.8]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.86} />
      </mesh>

      {/* Interior Ceiling & Soaring Central White Dome */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, interiorCenterZ]}>
        <shapeGeometry args={[ceilingShape, 64]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          emissive="#ffffff"
          emissiveIntensity={0.22}
          roughness={0.92}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group position={[0, h, MOSQUE.domeCenterZ]}>
        {/* Outer & Inner White Dome Shell (visible from courtyard AND inside!) */}
        <mesh>
          <sphereGeometry args={[MOSQUE.domeRadius, 64, 32, 0, Math.PI * 2, 0.14, Math.PI / 2 - 0.14]} />
          <meshStandardMaterial
            color={WHITE_STONE}
            emissive="#ffffff"
            emissiveIntensity={0.2}
            roughness={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Dome Drum Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <ringGeometry args={[MOSQUE.domeRadius, MOSQUE.domeRadius + 0.45, 72]} />
          <meshStandardMaterial color={TRIM_GREY} roughness={0.85} />
        </mesh>
        {/* Dome Finial Spire visible from the courtyard */}
        <mesh position={[0, MOSQUE.domeRadius + 1.4, 0]}>
          <cylinderGeometry args={[0.06, 0.18, 2.8, 12]} />
          <meshStandardMaterial color={WHITE_STONE} roughness={0.5} />
        </mesh>
        {/* Soft daylight streaming from dome oculus */}
        <pointLight position={[0, MOSQUE.domeRadius * 0.55, 0]} intensity={36} distance={48} decay={1.15} color="#fffef9" />
      </group>

      {/* Two Slender White Minarets Flanking the Grand Facade */}
      <Minaret position={[-23.5, 0, MOSQUE.facadeZ]} />
      <Minaret position={[23.5, 0, MOSQUE.facadeZ]} />

      {/* Monumental Instanced White Marble Pillars (Interior + Courtyard) */}
      <Pillars />

      {/* Overhead Pointed-Arch Colonnades Connecting Interior Pillar Rows */}
      <ArcadeArches />

      {/* Minimalist Suspended Halo Chandelier beneath the Central White Dome */}
      <DomeChandelier />

      {/* Serene White Marble Reflecting Pool in the Outer Courtyard */}
      <CourtyardReflectingPool />

      {/* Sculpted White Mihrab (Imam Niche) & Stepped Marble Minbar at Qibla Wall */}
      <MihrabAndMinbar />

      {/* Neatly Aligned Minimalist Prayer Mats */}
      <PrayerMats texture={textures.prayerMat} />

      {/* Subtle Courtyard Facade Title */}
      <Label
        position={[0, 10.6, MOSQUE.facadeZ + 0.52]}
        fontSize={0.52}
        letterSpacing={0.24}
        color="#7b7b75"
        anchorX="center"
        anchorY="middle"
      >
        KHATT GRAND GALLERY MOSQUE
      </Label>
      <Label
        arabic
        position={[0, 9.75, MOSQUE.facadeZ + 0.52]}
        fontSize={0.68}
        color="#8a8a84"
        anchorX="center"
        anchorY="middle"
      >
        مسجد ومعرض خط
      </Label>
    </group>
  );
}

/** Slender minimalist white minaret visible from the outer courtyard. */
function Minaret({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Square Base Plinth */}
      <mesh position={[0, 5, 0]}>
        <boxGeometry args={[3.4, 10, 3.4]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.86} />
      </mesh>
      {/* Main Cylindrical White Shaft */}
      <mesh position={[0, 19, 0]}>
        <cylinderGeometry args={[1.05, 1.35, 18, 24]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.84} />
      </mesh>
      {/* First Gallery Balcony */}
      <mesh position={[0, 17, 0]}>
        <cylinderGeometry args={[1.65, 1.4, 0.7, 24]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.8} />
      </mesh>
      {/* Second Gallery Balcony */}
      <mesh position={[0, 25.5, 0]}>
        <cylinderGeometry args={[1.4, 1.15, 0.6, 24]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.8} />
      </mesh>
      {/* Conical White Spire */}
      <mesh position={[0, 31, 0]}>
        <coneGeometry args={[1.05, 6, 24]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Instanced white marble pillars (bases, shafts, capitals) across interior & courtyard. */
function Pillars() {
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    ALL_PILLARS.forEach(([x, z], i) => {
      const isInterior = z < MOSQUE.facadeZ;
      const pillarH = isInterior ? MOSQUE.height : 7.0;

      // Shaft
      m.compose(
        new THREE.Vector3(x, pillarH / 2, z),
        q,
        new THREE.Vector3(1, pillarH, 1),
      );
      shaftRef.current?.setMatrixAt(i, m);

      // Plinth Base
      m.compose(new THREE.Vector3(x, 0.35, z), q, new THREE.Vector3(1, 1, 1));
      baseRef.current?.setMatrixAt(i, m);

      // Capital
      m.compose(new THREE.Vector3(x, pillarH - 0.35, z), q, new THREE.Vector3(1, 1, 1));
      capRef.current?.setMatrixAt(i, m);
    });
    if (shaftRef.current) shaftRef.current.instanceMatrix.needsUpdate = true;
    if (baseRef.current) baseRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) capRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <instancedMesh ref={shaftRef} args={[undefined, undefined, ALL_PILLARS.length]}>
        <cylinderGeometry args={[MOSQUE.pillarRadius * 0.92, MOSQUE.pillarRadius, 1, 20]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.42} metalness={0.04} />
      </instancedMesh>
      <instancedMesh ref={baseRef} args={[undefined, undefined, ALL_PILLARS.length]}>
        <boxGeometry args={[1.45, 0.7, 1.45]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, ALL_PILLARS.length]}>
        <boxGeometry args={[1.55, 0.7, 1.55]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.55} />
      </instancedMesh>
    </group>
  );
}

/**
 * Authentic pointed-arch spandrels spanning every 8 m bay between adjacent
 * interior marble pillars, replacing plain rectangular beams.
 */
function ArcadeArches() {
  const xs = [-18, -10, 10, 18];
  const bayCentersZ = [-14, -6, 2, 10];

  // 8 m wide spandrel block (height 3.6 m, Y from 8.4 m to 12 m) with pointed-arch cutout
  const spandrelShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-4, 0);
    s.lineTo(4, 0);
    s.lineTo(4, 3.6);
    s.lineTo(-4, 3.6);
    s.closePath();

    const archHole = new THREE.Path();
    archHole.moveTo(-3.35, 0);
    archHole.lineTo(-3.35, 0.35);
    archHole.quadraticCurveTo(-3.35, 2.35, 0, 2.85);
    archHole.quadraticCurveTo(3.35, 2.35, 3.35, 0.35);
    archHole.lineTo(3.35, 0);
    archHole.closePath();
    s.holes.push(archHole);
    return s;
  }, []);

  return (
    <group>
      {xs.map((x) =>
        bayCentersZ.map((z) => (
          <mesh
            key={`${x}_${z}`}
            position={[x - 0.38, MOSQUE.height - 3.6, z]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <extrudeGeometry
              args={[spandrelShape, { depth: 0.76, bevelEnabled: false, curveSegments: 22 }]}
            />
            <meshStandardMaterial color={WHITE_STONE} roughness={0.82} />
          </mesh>
        )),
      )}
      {/* Subtle interior aisle lights for realistic architectural depth */}
      {INTERIOR_PILLARS.filter((_, i) => i % 4 === 0).map(([x, z], idx) => (
        <pointLight
          key={idx}
          position={[x > 0 ? x - 4 : x + 4, 8.5, z]}
          intensity={14}
          distance={22}
          decay={1.4}
          color="#ffffff"
        />
      ))}
    </group>
  );
}

/** Minimalist concentric white halo chandelier suspended beneath the central dome. */
function DomeChandelier() {
  return (
    <group position={[0, 7.6, MOSQUE.domeCenterZ]}>
      {/* Upper halo ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.9, 0]}>
        <torusGeometry args={[2.2, 0.055, 12, 64]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fffcf2"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>
      {/* Main lower halo ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.6, 0.075, 14, 72]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fffcf2"
          emissiveIntensity={0.9}
          roughness={0.2}
        />
      </mesh>
      {/* 4 delicate suspension rods up to the dome */}
      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
        <mesh
          key={i}
          position={[Math.cos(ang) * 2.2, 4.6, Math.sin(ang) * 2.2]}
        >
          <cylinderGeometry args={[0.015, 0.015, 7.5, 6]} />
          <meshStandardMaterial color="#d2d2cc" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <pointLight position={[0, -0.4, 0]} intensity={24} distance={28} decay={1.2} color="#fffcf5" />
    </group>
  );
}

/** Serene white marble reflecting pool in the center of the Outer Courtyard (Sahn). */
function CourtyardReflectingPool() {
  const pool = MOSQUE.courtyardPool;
  const w = pool.maxX - pool.minX;
  const d = pool.maxZ - pool.minZ;
  const cx = (pool.minX + pool.maxX) / 2;
  const cz = (pool.minZ + pool.maxZ) / 2;

  return (
    <group position={[cx, 0, cz]}>
      {/* Low minimalist white marble basin curb */}
      <mesh position={[0, 0.16, -d / 2]}>
        <boxGeometry args={[w + 0.4, 0.32, 0.4]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.16, d / 2]}>
        <boxGeometry args={[w + 0.4, 0.32, 0.4]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.35} />
      </mesh>
      <mesh position={[-w / 2, 0.16, 0]}>
        <boxGeometry args={[0.4, 0.32, d]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.35} />
      </mesh>
      <mesh position={[w / 2, 0.16, 0]}>
        <boxGeometry args={[0.4, 0.32, d]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.35} />
      </mesh>
      {/* Calm reflective water surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.24, 0]}>
        <planeGeometry args={[w - 0.1, d - 0.1]} />
        <meshStandardMaterial
          color="#dcebf4"
          roughness={0.06}
          metalness={0.28}
        />
      </mesh>
    </group>
  );
}

/** Sculpted pure-white Mihrab (Imam prayer niche) and stepped white marble Minbar. */
function MihrabAndMinbar() {
  const outerArch = useMemo(() => createArchMouldingShape(5.2, 4.8, 2.5, 0.45), []);
  const innerArch = useMemo(() => createPointedArchShape(4.3, 4.35, 2.05), []);
  const steps = [0, 1, 2, 3, 4, 5, 6];

  return (
    <group position={[0, 0, MOSQUE.northZ + 0.36]}>
      {/* Recessed Mihrab Niche */}
      <mesh position={[0, 0, 0.01]}>
        <shapeGeometry args={[innerArch, 28]} />
        <meshStandardMaterial color={NICHE_SHADE} roughness={0.92} />
      </mesh>
      {/* Layered Sculpted White Arch Moulding */}
      <mesh position={[0, 0, 0.02]}>
        <extrudeGeometry
          args={[
            outerArch,
            { depth: 0.45, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 28 },
          ]}
        />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.75} />
      </mesh>
      {/* Imam's Prayer Mat inside the Mihrab */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 1.3]}>
        <planeGeometry args={[1.35, 2.0]} />
        <meshStandardMaterial color="#ecebe6" roughness={0.9} />
      </mesh>
      {/* Subtle sanctuary light illuminating the Mihrab */}
      <pointLight position={[0, 5.2, 1.8]} intensity={14} distance={14} color="#fffcf5" />

      {/* Minimalist Stepped White Marble Minbar (to the right of the Mihrab) */}
      <group position={[4.6, 0, 1.4]}>
        {steps.map((s) => (
          <mesh key={s} position={[0, (s + 1) * 0.24 - 0.12, (steps.length - s) * 0.36]}>
            <boxGeometry args={[1.35, (s + 1) * 0.24, 0.36]} />
            <meshStandardMaterial color={WHITE_STONE} roughness={0.55} />
          </mesh>
        ))}
        {/* Top Preacher Platform */}
        <mesh position={[0, 1.85, 0.1]}>
          <boxGeometry args={[1.45, 0.24, 1.2]} />
          <meshStandardMaterial color={TRIM_GREY} roughness={0.5} />
        </mesh>
        {/* Minimalist Side Balustrades */}
        {[-0.68, 0.68].map((bx) => (
          <mesh key={bx} position={[bx, 1.15, 1.2]} rotation={[0.56, 0, 0]}>
            <boxGeometry args={[0.08, 0.65, 2.8]} />
            <meshStandardMaterial color={WHITE_STONE} roughness={0.65} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Neatly aligned rows of minimalist white/pearl woven prayer mats across the sanctuary. */
function PrayerMats({ texture }: { texture: THREE.Texture }) {
  const ref = useRef<THREE.InstancedMesh>(null);

  const mats = useMemo(() => {
    const list: [number, number][] = [];
    // 6 clean rows facing the Qibla wall (north), leaving a central walkway
    const rowZs = [-17, -13, -9, -5, -1, 3, 7];
    const colXs = [-7.2, -5.6, -4.0, -2.4, 2.4, 4.0, 5.6, 7.2];
    for (const z of rowZs) {
      for (const x of colXs) {
        list.push([x, z]);
      }
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const s = new THREE.Vector3(1, 1, 1);
    mats.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x, 0.012, z), q, s);
      ref.current?.setMatrixAt(i, m);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [mats]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, mats.length]}>
      <planeGeometry args={[1.25, 1.95]} />
      <meshStandardMaterial map={texture} roughness={0.92} metalness={0} />
    </instancedMesh>
  );
}
