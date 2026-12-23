import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ALL_PILLARS,
  FLOOR_HOTSPOTS,
  MOSQUE,
} from '../data/halls';
import type { LightingPreset } from './lightingPresets';
import { resolveMovement } from './collision';
import {
  createFootprintDiscTexture,
  createMarbleRoughnessTexture,
  createMarbleTexture,
  createMashrabiyaLatticeTexture,
  createPlasterBumpTexture,
  createPrayerMatTexture,
  createRainOfLightTexture,
  createWaterNormalTexture,
} from './materials';
import {
  createArchMouldingShape,
  createPointedArchPath,
  createPointedArchShape,
} from './shapes';
import { Label } from './Label';

interface GrandMosqueProps {
  preset: LightingPreset;
  onFloorClick?: (point: { x: number; z: number }) => void;
  walkIndicator?: { x: number; z: number } | null;
}

const WHITE_STONE = '#ffffff';
const SOFT_MARBLE = '#f6f6f3';
const TRIM_GREY = '#e3e3de';
const NICHE_SHADE = '#ecece7';
const PLASTER_BUMP = 0.012;

/**
 * Monumental, continuous pure-white Islamic Mosque & Courtyard (Sahn).
 * Optimized for smooth 60 FPS walkthrough:
 * - Zero multi-pass MeshReflectorMaterial (uses procedural sky IBL + roughness/normal maps)
 * - Instanced interior AND courtyard Riwaq pointed-arch colonnades
 * - Zero-rerender Matterport-style hover footprint disc + curated standing footprint hotspots
 */
export function GrandMosque({
  preset,
  onFloorClick,
  walkIndicator,
}: GrandMosqueProps) {
  const { camera } = useThree();
  const hoverFootprintRef = useRef<THREE.Mesh>(null);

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
    const marbleRoughness = createMarbleRoughnessTexture();
    const plasterBump = createPlasterBumpTexture();
    const waterNormal = createWaterNormalTexture();
    const mashrabiya = createMashrabiyaLatticeTexture();
    const rainOfLight = createRainOfLightTexture();
    const prayerMat = createPrayerMatTexture();
    const footprint = createFootprintDiscTexture();
    return {
      marble,
      marbleRoughness,
      plasterBump,
      waterNormal,
      mashrabiya,
      rainOfLight,
      prayerMat,
      footprint,
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(textures).forEach((t) => t.dispose());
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

  const isNight = preset.id === 'night';
  const oculusRadius = MOSQUE.domeRadius * Math.sin(0.14) + 0.35;
  const oculusY = MOSQUE.domeRadius * Math.cos(0.14) - 0.1;
  const pool = MOSQUE.courtyardPool;

  return (
    <group>
      {/* Continuous Honed White Marble Floor (fast IBL PBR, zero extra render passes) */}
      <mesh
        receiveShadow
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, totalCenterZ]}
        onPointerMove={(e) => {
          const disc = hoverFootprintRef.current;
          if (!disc) return;
          const { x, z } = e.point;
          // Hide inside the courtyard reflecting pool
          const inPool =
            x > pool.minX - 0.4 &&
            x < pool.maxX + 0.4 &&
            z > pool.minZ - 0.4 &&
            z < pool.maxZ + 0.4;
          if (inPool) {
            disc.visible = false;
            document.body.style.cursor = 'auto';
            return;
          }
          const clamped = resolveMovement({ x, z }, { x, z });
          disc.visible = true;
          disc.position.set(clamped.x, 0.024, clamped.z);
          // Point footprints forward away from camera along walking direction
          const dx = clamped.x - camera.position.x;
          const dz = clamped.z - camera.position.z;
          disc.rotation.z = Math.atan2(-dx, -dz);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          if (hoverFootprintRef.current) hoverFootprintRef.current.visible = false;
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onFloorClick?.({ x: e.point.x, z: e.point.z });
        }}
      >
        <planeGeometry args={[fullW, totalDepth]} />
        <meshStandardMaterial
          map={textures.marble}
          roughnessMap={textures.marbleRoughness}
          color={SOFT_MARBLE}
          roughness={0.55}
          metalness={0.08}
          envMapIntensity={isNight ? 0.95 : 1.15}
        />
      </mesh>

      {/* Dynamic Hover Footprint Cursor (mutated via ref, 0 React re-renders) */}
      <mesh
        ref={hoverFootprintRef}
        visible={false}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.024, 0]}
      >
        <planeGeometry args={[0.92, 0.92]} />
        <meshBasicMaterial
          map={textures.footprint}
          transparent
          opacity={0.86}
          depthWrite={false}
        />
      </mesh>

      {/* Active Walk Destination Footprint Disc */}
      {walkIndicator && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[walkIndicator.x, 0.026, walkIndicator.z]}>
          <planeGeometry args={[0.98, 0.98]} />
          <meshBasicMaterial
            map={textures.footprint}
            transparent
            opacity={0.95}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Curated Clickable Standing Footprint Hotspots */}
      <FloorFootprintHotspots texture={textures.footprint} onSelect={onFloorClick} />

      {/* "Rain of Light" Projected Geometric Sunlight Pattern beneath the Dome */}
      <RainOfLightProjection texture={textures.rainOfLight} preset={preset} />

      {/* Grand Facade Wall with 3 Open Walk-Through Pointed Archways (Z = +18) */}
      <mesh castShadow receiveShadow position={[0, 0, MOSQUE.facadeZ - 0.45]}>
        <extrudeGeometry args={[facadeShape, { depth: 0.9, bevelEnabled: false, curveSegments: 24 }]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.86}
        />
      </mesh>
      {/* Facade Crown Parapet Cornice */}
      <mesh castShadow receiveShadow position={[0, h + 0.4, MOSQUE.facadeZ]}>
        <boxGeometry args={[fullW + 0.4, 0.8, 1.3]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.82}
        />
      </mesh>

      {/* Subtle Warm Courtyard Facade Uplights at Night */}
      {isNight && (
        <>
          <pointLight
            position={[-5.5, 0.8, MOSQUE.facadeZ + 1.4]}
            intensity={28}
            distance={18}
            decay={1.4}
            color="#ffe5be"
          />
          <pointLight
            position={[5.5, 0.8, MOSQUE.facadeZ + 1.4]}
            intensity={28}
            distance={18}
            decay={1.4}
            color="#ffe5be"
          />
        </>
      )}

      {/* Interior Perimeter Walls: North (Qibla), West, East */}
      <mesh castShadow receiveShadow position={[0, h / 2, MOSQUE.northZ]}>
        <boxGeometry args={[fullW, h, 0.7]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.9}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[-halfW, h / 2, interiorCenterZ]}>
        <boxGeometry args={[0.7, h, interiorDepth]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.9}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW, h / 2, interiorCenterZ]}>
        <boxGeometry args={[0.7, h, interiorDepth]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.9}
        />
      </mesh>

      {/* Courtyard (Sahn) Perimeter Riwaq Walls (Height 7m) */}
      <mesh castShadow receiveShadow position={[-halfW, 3.5, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[0.6, 7, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.88}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW, 3.5, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[0.6, 7, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.88}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 3.5, MOSQUE.southZ]}>
        <boxGeometry args={[fullW, 7, 0.6]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.88}
        />
      </mesh>
      {/* Courtyard Colonnade Roof Overhangs (West, East, South Riwaq) */}
      <mesh castShadow receiveShadow position={[-halfW + 2.2, 7.1, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[4.6, 0.5, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.86}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW - 2.2, 7.1, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[4.6, 0.5, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.86}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 7.1, MOSQUE.southZ - 1.8]}>
        <boxGeometry args={[fullW, 0.5, 3.8]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.86}
        />
      </mesh>

      {/* Instanced Pointed-Arch Riwaq Colonnades Around the Outer Courtyard (Upgrade #2) */}
      <CourtyardRiwaqArches plasterBump={textures.plasterBump} />

      {/* Interior Ceiling & Soaring Central White Dome */}
      <mesh castShadow receiveShadow rotation={[Math.PI / 2, 0, 0]} position={[0, h, interiorCenterZ]}>
        <shapeGeometry args={[ceilingShape, 48]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          emissive="#ffffff"
          emissiveIntensity={preset.ceilingEmissive}
          roughness={0.92}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group position={[0, h, MOSQUE.domeCenterZ]}>
        {/* Outer & Inner White Dome Shell (open at crown oculus) */}
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[MOSQUE.domeRadius, 48, 24, 0, Math.PI * 2, 0.14, Math.PI / 2 - 0.14]} />
          <meshStandardMaterial
            color={WHITE_STONE}
            emissive="#ffffff"
            emissiveIntensity={preset.ceilingEmissive}
            bumpMap={textures.plasterBump}
            bumpScale={PLASTER_BUMP * 0.7}
            roughness={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Perforated White Geometric Mashrabiya Lattice inside Dome Crown */}
        <mesh castShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, oculusY, 0]}>
          <circleGeometry args={[oculusRadius, 40]} />
          <meshStandardMaterial
            color={WHITE_STONE}
            alphaMap={textures.mashrabiya}
            alphaTest={0.5}
            emissive={isNight ? '#000000' : '#fffdf8'}
            emissiveIntensity={isNight ? 0 : 0.25}
            roughness={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Dome Drum Ring */}
        <mesh receiveShadow rotation={[Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <ringGeometry args={[MOSQUE.domeRadius, MOSQUE.domeRadius + 0.45, 56]} />
          <meshStandardMaterial color={TRIM_GREY} roughness={0.85} />
        </mesh>
        {/* Dome Finial Spire visible from the courtyard */}
        <mesh castShadow receiveShadow position={[0, MOSQUE.domeRadius + 1.4, 0]}>
          <cylinderGeometry args={[0.06, 0.18, 2.8, 12]} />
          <meshStandardMaterial color={WHITE_STONE} roughness={0.5} />
        </mesh>
      </group>

      {/* Two Slender White Minarets Flanking the Grand Facade */}
      <Minaret position={[-23.5, 0, MOSQUE.facadeZ]} plasterBump={textures.plasterBump} />
      <Minaret position={[23.5, 0, MOSQUE.facadeZ]} plasterBump={textures.plasterBump} />

      {/* Monumental Instanced White Marble Pillars (Interior + Courtyard) */}
      <Pillars plasterBump={textures.plasterBump} />

      {/* Instanced Overhead Pointed-Arch Colonnades Connecting Interior Pillar Rows */}
      <ArcadeArches plasterBump={textures.plasterBump} aisleLightIntensity={preset.aisleLightIntensity} isNight={isNight} />

      {/* Minimalist Suspended Halo Chandelier beneath the Central White Dome */}
      <DomeChandelier
        intensity={preset.chandelierIntensity}
        emissiveIntensity={preset.chandelierEmissive}
      />

      {/* Fast Rippling Reflecting Pool in the Outer Courtyard */}
      <CourtyardReflectingPool
        waterNormal={textures.waterNormal}
        waterColor={preset.waterColor}
        plasterBump={textures.plasterBump}
      />

      {/* Sculpted White Mihrab (Imam Niche) & Stepped Marble Minbar at Qibla Wall */}
      <MihrabAndMinbar plasterBump={textures.plasterBump} mihrabIntensity={preset.mihrabIntensity} isNight={isNight} />

      {/* Neatly Aligned Minimalist Prayer Mats */}
      <PrayerMats texture={textures.prayerMat} />

      {/* Subtle Courtyard Facade Title */}
      <Label
        position={[0, 10.6, MOSQUE.facadeZ + 0.52]}
        fontSize={0.52}
        letterSpacing={0.24}
        color={isNight ? '#cfd6e2' : '#7b7b75'}
        anchorX="center"
        anchorY="middle"
      >
        KHATT GRAND GALLERY MOSQUE
      </Label>
      <Label
        arabic
        position={[0, 9.75, MOSQUE.facadeZ + 0.52]}
        fontSize={0.68}
        color={isNight ? '#b9c4d6' : '#8a8a84'}
        anchorX="center"
        anchorY="middle"
      >
        مسجد ومعرض خط
      </Label>
    </group>
  );
}

/** Curated standing footprint markers placed across the courtyard and interior galleries. */
function FloorFootprintHotspots({
  texture,
  onSelect,
}: {
  texture: THREE.Texture;
  onSelect?: (point: { x: number; z: number }) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <group>
      {FLOOR_HOTSPOTS.map((spot) => {
        const isHovered = hoveredId === spot.id;
        return (
          <mesh
            key={spot.id}
            rotation={[-Math.PI / 2, 0, spot.rotY]}
            position={[spot.x, 0.02, spot.z]}
            scale={isHovered ? 1.1 : 1}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(spot.id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHoveredId((cur) => (cur === spot.id ? null : cur));
              document.body.style.cursor = 'auto';
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.({ x: spot.x, z: spot.z });
            }}
          >
            <planeGeometry args={[0.95, 0.95]} />
            <meshBasicMaterial
              map={texture}
              transparent
              opacity={isHovered ? 0.9 : 0.58}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Louvre Abu Dhabi–inspired "Rain of Light" projected onto the sanctuary marble floor
 * beneath the dome oculus, drifting subtly with the sun angle and time.
 */
function RainOfLightProjection({
  texture,
  preset,
}: {
  texture: THREE.Texture;
  preset: LightingPreset;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const sunShiftX = -Math.sign(preset.sunPosition[0]) * Math.min(2.6, Math.abs(preset.sunPosition[0]) * 0.055);
  const sunShiftZ = -Math.min(1.8, Math.abs(preset.sunPosition[2]) * 0.045);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.elapsedTime / 80) * Math.PI * 2;
    ref.current.position.x = sunShiftX + Math.sin(t) * 0.35;
    ref.current.position.z = MOSQUE.domeCenterZ + sunShiftZ + Math.cos(t) * 0.25;
    ref.current.rotation.z = t * 0.04;
  });

  return (
    <mesh
      ref={ref}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[sunShiftX, 0.008, MOSQUE.domeCenterZ + sunShiftZ]}
    >
      <planeGeometry args={[13, 13]} />
      <meshBasicMaterial
        map={texture}
        color={preset.rainOfLightColor}
        transparent
        opacity={preset.rainOfLightOpacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Slender minimalist white minaret visible from the outer courtyard. */
function Minaret({
  position,
  plasterBump,
}: {
  position: [number, number, number];
  plasterBump: THREE.Texture;
}) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 5, 0]}>
        <boxGeometry args={[3.4, 10, 3.4]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 19, 0]}>
        <cylinderGeometry args={[1.05, 1.35, 18, 20]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.84} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 17, 0]}>
        <cylinderGeometry args={[1.65, 1.4, 0.7, 20]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.8} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 25.5, 0]}>
        <cylinderGeometry args={[1.4, 1.15, 0.6, 20]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.8} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 31, 0]}>
        <coneGeometry args={[1.05, 6, 20]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Instanced white marble pillars (bases, shafts, capitals) across interior & courtyard. */
function Pillars({ plasterBump }: { plasterBump: THREE.Texture }) {
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    ALL_PILLARS.forEach(([x, z], i) => {
      const isInterior = z < MOSQUE.facadeZ;
      const pillarH = isInterior ? MOSQUE.height : 7.0;

      m.compose(
        new THREE.Vector3(x, pillarH / 2, z),
        q,
        new THREE.Vector3(1, pillarH, 1),
      );
      shaftRef.current?.setMatrixAt(i, m);

      m.compose(new THREE.Vector3(x, 0.35, z), q, new THREE.Vector3(1, 1, 1));
      baseRef.current?.setMatrixAt(i, m);

      m.compose(new THREE.Vector3(x, pillarH - 0.35, z), q, new THREE.Vector3(1, 1, 1));
      capRef.current?.setMatrixAt(i, m);
    });
    if (shaftRef.current) shaftRef.current.instanceMatrix.needsUpdate = true;
    if (baseRef.current) baseRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) capRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <instancedMesh castShadow receiveShadow ref={shaftRef} args={[undefined, undefined, ALL_PILLARS.length]}>
        <cylinderGeometry args={[MOSQUE.pillarRadius * 0.92, MOSQUE.pillarRadius, 1, 18]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={plasterBump}
          bumpScale={PLASTER_BUMP * 0.6}
          roughness={0.38}
          metalness={0.04}
        />
      </instancedMesh>
      <instancedMesh castShadow receiveShadow ref={baseRef} args={[undefined, undefined, ALL_PILLARS.length]}>
        <boxGeometry args={[1.45, 0.7, 1.45]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.55} />
      </instancedMesh>
      <instancedMesh castShadow receiveShadow ref={capRef} args={[undefined, undefined, ALL_PILLARS.length]}>
        <boxGeometry args={[1.55, 0.7, 1.55]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.55} />
      </instancedMesh>
    </group>
  );
}

/**
 * Instanced pointed-arch spandrels spanning every 8 m interior bay (1 draw call).
 */
function ArcadeArches({
  plasterBump,
  aisleLightIntensity,
  isNight,
}: {
  plasterBump: THREE.Texture;
  aisleLightIntensity: number;
  isNight: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const placements = useMemo(() => {
    const xs = [-18, -10, 10, 18];
    const bayCentersZ = [-14, -6, 2, 10];
    const list: [number, number][] = [];
    for (const x of xs) {
      for (const z of bayCentersZ) {
        list.push([x, z]);
      }
    }
    return list;
  }, []);

  const geometry = useMemo(() => {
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
    return new THREE.ExtrudeGeometry(s, { depth: 0.76, bevelEnabled: false, curveSegments: 18 });
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const one = new THREE.Vector3(1, 1, 1);
    placements.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x - 0.38, MOSQUE.height - 3.6, z), q, one);
      meshRef.current?.setMatrixAt(i, m);
    });
    if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <group>
      <instancedMesh castShadow receiveShadow ref={meshRef} args={[geometry, undefined, placements.length]}>
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.82}
        />
      </instancedMesh>
      {/* Only 2 symmetrical aisle fill lights (keeps total scene lights ≤ 6 for maximum speed) */}
      {[-14, 14].map((lx) => (
        <pointLight
          key={lx}
          position={[lx, 7.8, -2]}
          intensity={isNight ? aisleLightIntensity * 1.45 : aisleLightIntensity * 0.9}
          distance={38}
          decay={1.15}
          color={isNight ? '#ffefd6' : '#ffffff'}
        />
      ))}
    </group>
  );
}

/**
 * Instanced pointed-arch spandrels along the West, East, and South courtyard Riwaq
 * colonnades (1 draw call — Upgrade #2 architectural sculpting).
 */
function CourtyardRiwaqArches({ plasterBump }: { plasterBump: THREE.Texture }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const placements = useMemo(() => {
    const list: { x: number; z: number; rotY: number; scaleX: number }[] = [];
    // West & East colonnades (x = ±22, Z bays between facade=18 and pillars 24,30,36,41)
    const zBays: [number, number][] = [
      [21, 6],
      [27, 6],
      [33, 6],
      [38.5, 5],
    ];
    for (const [z, span] of zBays) {
      list.push({ x: -22 - 0.3, z, rotY: Math.PI / 2, scaleX: span / 6 });
      list.push({ x: 22 - 0.3, z, rotY: Math.PI / 2, scaleX: span / 6 });
    }
    // South colonnade (z = 41, X bays between -22,-16,-8,0,8,16,22)
    const xBays: [number, number][] = [
      [-19, 6],
      [-12, 8],
      [-4, 8],
      [4, 8],
      [12, 8],
      [19, 6],
    ];
    for (const [x, span] of xBays) {
      list.push({ x, z: 41 - 0.3, rotY: 0, scaleX: span / 6 });
    }
    return list;
  }, []);

  // Base 6m wide spandrel, Y from 4.4m to 7.0m (height 2.6m)
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-3, 0);
    s.lineTo(3, 0);
    s.lineTo(3, 2.6);
    s.lineTo(-3, 2.6);
    s.closePath();

    const archHole = new THREE.Path();
    archHole.moveTo(-2.45, 0);
    archHole.lineTo(-2.45, 0.25);
    archHole.quadraticCurveTo(-2.45, 1.75, 0, 2.15);
    archHole.quadraticCurveTo(2.45, 1.75, 2.45, 0.25);
    archHole.lineTo(2.45, 0);
    archHole.closePath();
    s.holes.push(archHole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 16 });
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    placements.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotY);
      m.compose(
        new THREE.Vector3(p.x, 4.4, p.z),
        q,
        new THREE.Vector3(p.scaleX, 1, 1),
      );
      meshRef.current?.setMatrixAt(i, m);
    });
    if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <instancedMesh castShadow receiveShadow ref={meshRef} args={[geometry, undefined, placements.length]}>
      <meshStandardMaterial
        color={WHITE_STONE}
        bumpMap={plasterBump}
        bumpScale={PLASTER_BUMP}
        roughness={0.84}
      />
    </instancedMesh>
  );
}

/** Minimalist concentric white halo chandelier suspended beneath the central dome. */
function DomeChandelier({
  intensity,
  emissiveIntensity,
}: {
  intensity: number;
  emissiveIntensity: number;
}) {
  return (
    <group position={[0, 7.6, MOSQUE.domeCenterZ]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.9, 0]}>
        <torusGeometry args={[2.2, 0.055, 10, 48]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff6e0"
          emissiveIntensity={emissiveIntensity * 0.95}
          roughness={0.2}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.6, 0.075, 12, 56]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff6e0"
          emissiveIntensity={emissiveIntensity}
          roughness={0.2}
        />
      </mesh>
      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
        <mesh key={i} position={[Math.cos(ang) * 2.2, 4.6, Math.sin(ang) * 2.2]}>
          <cylinderGeometry args={[0.015, 0.015, 7.5, 6]} />
          <meshStandardMaterial color="#d2d2cc" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <pointLight position={[0, -0.4, 0]} intensity={intensity * 1.15} distance={38} decay={1.15} color="#fff4dc" />
    </group>
  );
}

/**
 * Fast, rippling courtyard reflecting pool driven by animated tangent-space normals
 * and procedural sky IBL (zero extra render passes!).
 */
function CourtyardReflectingPool({
  waterNormal,
  waterColor,
  plasterBump,
}: {
  waterNormal: THREE.CanvasTexture;
  waterColor: string;
  plasterBump: THREE.Texture;
}) {
  const pool = MOSQUE.courtyardPool;
  const w = pool.maxX - pool.minX;
  const d = pool.maxZ - pool.minZ;
  const cx = (pool.minX + pool.maxX) / 2;
  const cz = (pool.minZ + pool.maxZ) / 2;
  const normalScale = useMemo(() => new THREE.Vector2(0.11, 0.11), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    waterNormal.offset.x = (waterNormal.offset.x + dt * 0.018) % 1;
    waterNormal.offset.y = (waterNormal.offset.y + dt * 0.012) % 1;
  });

  return (
    <group position={[cx, 0, cz]}>
      <mesh castShadow receiveShadow position={[0, 0.16, -d / 2]}>
        <boxGeometry args={[w + 0.4, 0.32, 0.4]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.35} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.16, d / 2]}>
        <boxGeometry args={[w + 0.4, 0.32, 0.4]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.35} />
      </mesh>
      <mesh castShadow receiveShadow position={[-w / 2, 0.16, 0]}>
        <boxGeometry args={[0.4, 0.32, d]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.35} />
      </mesh>
      <mesh castShadow receiveShadow position={[w / 2, 0.16, 0]}>
        <boxGeometry args={[0.4, 0.32, d]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.35} />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.24, 0]}>
        <planeGeometry args={[w - 0.1, d - 0.1]} />
        <meshStandardMaterial
          color={waterColor}
          roughness={0.06}
          metalness={0.32}
          envMapIntensity={1.55}
          normalMap={waterNormal}
          normalScale={normalScale}
        />
      </mesh>
    </group>
  );
}

/** Sculpted pure-white Mihrab (Imam prayer niche) and stepped white marble Minbar. */
function MihrabAndMinbar({
  plasterBump,
  mihrabIntensity,
  isNight,
}: {
  plasterBump: THREE.Texture;
  mihrabIntensity: number;
  isNight: boolean;
}) {
  const outerArch = useMemo(() => createArchMouldingShape(5.2, 4.8, 2.5, 0.45), []);
  const innerArch = useMemo(() => createPointedArchShape(4.3, 4.35, 2.05), []);
  const steps = [0, 1, 2, 3, 4, 5, 6];

  return (
    <group position={[0, 0, MOSQUE.northZ + 0.36]}>
      <mesh receiveShadow position={[0, 0, 0.01]}>
        <shapeGeometry args={[innerArch, 24]} />
        <meshStandardMaterial color={NICHE_SHADE} roughness={0.92} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0, 0.02]}>
        <extrudeGeometry
          args={[
            outerArch,
            { depth: 0.45, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 24 },
          ]}
        />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.75}
        />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 1.3]}>
        <planeGeometry args={[1.35, 2.0]} />
        <meshStandardMaterial color="#ecebe6" roughness={0.9} />
      </mesh>
      <pointLight
        position={[0, 5.2, 1.8]}
        intensity={mihrabIntensity}
        distance={16}
        color={isNight ? '#ffebc8' : '#fffcf5'}
      />

      <group position={[4.6, 0, 1.4]}>
        {steps.map((s) => (
          <mesh
            castShadow
            receiveShadow
            key={s}
            position={[0, (s + 1) * 0.24 - 0.12, (steps.length - s) * 0.36]}
          >
            <boxGeometry args={[1.35, (s + 1) * 0.24, 0.36]} />
            <meshStandardMaterial color={WHITE_STONE} roughness={0.55} />
          </mesh>
        ))}
        <mesh castShadow receiveShadow position={[0, 1.85, 0.1]}>
          <boxGeometry args={[1.45, 0.24, 1.2]} />
          <meshStandardMaterial color={TRIM_GREY} roughness={0.5} />
        </mesh>
        {[-0.68, 0.68].map((bx) => (
          <mesh
            castShadow
            receiveShadow
            key={bx}
            position={[bx, 1.15, 1.2]}
            rotation={[0.56, 0, 0]}
          >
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
    <instancedMesh receiveShadow ref={ref} args={[undefined, undefined, mats.length]}>
      <planeGeometry args={[1.25, 1.95]} />
      <meshStandardMaterial map={texture} roughness={0.92} metalness={0} />
    </instancedMesh>
  );
}
