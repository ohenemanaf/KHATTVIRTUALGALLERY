import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  COURTYARD_PILLARS,
  FLOOR_HOTSPOTS,
  INTERIOR_PILLARS,
  MOSQUE,
} from '../data/halls';
import type { LightingPreset } from './lightingPresets';
import { resolveMovement, type BarrierSegment } from './collision';
import {
  createAlcoveCalligraphyCrestTexture,
  createCalligraphyMedallionTexture,
  createDiamondStoneBumpTexture,
  createDomeCofferRingTexture,
  createDomeDrumWindowTexture,
  createFootprintDiscTexture,
  createGlulamTimberBumpTexture,
  createGlulamTimberTexture,
  createImamSajjadahTexture,
  createIslamicStainedWindowTexture,
  createMarbleRoughnessTexture,
  createMarbleTexture,
  createMashrabiyaLatticeTexture,
  createMosqueInteriorTileWallTexture,
  createPlasterBumpTexture,
  createQiblaFriezeTexture,
  createQuranBookshelfTexture,
  createRainOfLightTexture,
  createSanctuaryCarpetTexture,
  createSideWallCalligraphyPlaqueTexture,
  createWallPilasterTexture,
  createWallRosetteFriezeTexture,
  createWaterNormalTexture,
} from './materials';
import {
  createGoldFinialCrescentGeometry,
  createHorseshoeArchSpandrelGeometry,
  createMerlonGeometry,
  createOnionDomeGeometry,
} from './sheikhZayedGeometry';
import { createTimberTreeColumnGeometry } from './timberTreeGeometry';
import {
  createArchMouldingShape,
  createPointedArchShape,
} from './shapes';
import { Label } from './Label';
import { AsmaMonumentalWalls } from './AsmaMonumentalWalls';
import { WuduAblutionAlcove } from './WuduAblutionAlcove';
import { MosqueClimateFixtures } from './MosqueClimateFixtures';
import { MosqueEntranceGates } from './MosqueEntranceGates';
import { CourtyardUmbrellas } from './CourtyardUmbrellas';

interface GrandMosqueProps {
  preset: LightingPreset;
  barriers?: readonly BarrierSegment[];
  onFloorClick?: (point: { x: number; z: number }) => void;
  walkIndicator?: { x: number; z: number } | null;
  onClickQuranShelf?: (origin: [number, number, number], alcoveIndex: number) => void;
  onOpenAsmaModal?: (tab: 'names' | 'verses') => void;
  onHoverHint?: (hint: string | null) => void;
  onEnterGatePortal?: (portalCenterX: number) => void;
}

const WHITE_STONE = '#ffffff';
const SOFT_MARBLE = '#f6f6f3';
const TRIM_GREY = '#e3e3de';
const ANTIQUE_GOLD = '#d4af37';
const PALM_GOLD = '#c9a24b';
const NICHE_SHADE = '#ecece7';
const PLASTER_BUMP = 0.012;

/**
 * Monumental, pure-white Islamic Mosque & Courtyard (Sahn) inspired by
 * Sheikh Zayed Grand Mosque, Ottoman dome sanctuaries, and Cambridge Central Mosque.
 */
export function GrandMosque({
  preset,
  barriers = [],
  onFloorClick,
  walkIndicator,
  onClickQuranShelf,
  onOpenAsmaModal,
  onHoverHint,
  onEnterGatePortal,
}: GrandMosqueProps) {
  const { camera } = useThree();
  const hoverFootprintRef = useRef<THREE.Mesh>(null);
  const [fontsReadyTick, setFontsReadyTick] = useState(0);

  const halfW = MOSQUE.halfW;
  const fullW = halfW * 2;
  const interiorDepth = MOSQUE.facadeZ - MOSQUE.northZ; // 44m
  const interiorCenterZ = (MOSQUE.northZ + MOSQUE.facadeZ) / 2; // -4
  const totalDepth = MOSQUE.southZ - MOSQUE.northZ; // 70m
  const totalCenterZ = (MOSQUE.northZ + MOSQUE.southZ) / 2; // +9
  const h = MOSQUE.height;

  const textures = useMemo(() => {
    const marble = createMarbleTexture(SOFT_MARBLE, '#d0d0ca');
    marble.repeat.set(28, 38);
    const marbleRoughness = createMarbleRoughnessTexture();
    const plasterBump = createPlasterBumpTexture();
    const waterNormal = createWaterNormalTexture();
    const mashrabiya = createMashrabiyaLatticeTexture();
    const rainOfLight = createRainOfLightTexture();
    const carpet = createSanctuaryCarpetTexture();
    carpet.repeat.set(2.2, 1.4);
    const footprint = createFootprintDiscTexture();
    const timberColor = createGlulamTimberTexture();
    const timberBump = createGlulamTimberBumpTexture();
    const diamondBump = createDiamondStoneBumpTexture();
    const domeDrum = createDomeDrumWindowTexture();
    const rosetteFrieze = createWallRosetteFriezeTexture();
    const wallPilaster = createWallPilasterTexture();
    const bookshelf = createQuranBookshelfTexture();
    const interiorTileWall = createMosqueInteriorTileWallTexture();
    const domeCofferRing = createDomeCofferRingTexture();
    const sajjadah = createImamSajjadahTexture();
    const stainedWindow = createIslamicStainedWindowTexture();
    return {
      marble,
      marbleRoughness,
      plasterBump,
      waterNormal,
      mashrabiya,
      rainOfLight,
      carpet,
      footprint,
      timberColor,
      timberBump,
      diamondBump,
      domeDrum,
      rosetteFrieze,
      wallPilaster,
      bookshelf,
      interiorTileWall,
      domeCofferRing,
      sajjadah,
      stainedWindow,
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(textures).forEach((t) => t.dispose());
    },
    [textures],
  );

  // Redraw Arabic calligraphic canvas textures once self-hosted Amiri font is ready
  useEffect(() => {
    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) setFontsReadyTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  // Single closed facade contour with 3 open pointed portals (no degenerate hole edges)
  const facadeShape = useMemo(() => {
    const wall = new THREE.Shape();
    wall.moveTo(-halfW, 0);
    // Left portal (-24.5 to -19.5, peak 7.9)
    wall.lineTo(-24.5, 0);
    wall.lineTo(-24.5, 5.2);
    wall.quadraticCurveTo(-24.5, 7.4, -22, 7.9);
    wall.quadraticCurveTo(-19.5, 7.4, -19.5, 5.2);
    wall.lineTo(-19.5, 0);
    // Central grand portal (-5.0 to +5.0, peak 10.2)
    wall.lineTo(-5.0, 0);
    wall.lineTo(-5.0, 6.2);
    wall.quadraticCurveTo(-5.0, 9.4, 0, 10.2);
    wall.quadraticCurveTo(5.0, 9.4, 5.0, 6.2);
    wall.lineTo(5.0, 0);
    // Right portal (+19.5 to +24.5, peak 7.9)
    wall.lineTo(19.5, 0);
    wall.lineTo(19.5, 5.2);
    wall.quadraticCurveTo(19.5, 7.4, 22, 7.9);
    wall.quadraticCurveTo(24.5, 7.4, 24.5, 5.2);
    wall.lineTo(24.5, 0);
    wall.lineTo(halfW, 0);
    wall.lineTo(halfW, h);
    wall.lineTo(-halfW, h);
    wall.closePath();
    return wall;
  }, [halfW, h]);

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
      {/* Continuous Honed White Marble Floor */}
      <mesh
        receiveShadow
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, totalCenterZ]}
        onPointerMove={(e) => {
          const disc = hoverFootprintRef.current;
          if (!disc) return;
          const { x, z } = e.point;
          const wudu = MOSQUE.wuduAlcove;
          const inPool =
            x > pool.minX - 0.4 &&
            x < pool.maxX + 0.4 &&
            z > pool.minZ - 0.4 &&
            z < pool.maxZ + 0.4;
          const inWudu =
            x > wudu.minX - 0.4 &&
            x < wudu.maxX + 0.4 &&
            z > wudu.minZ - 0.4 &&
            z < wudu.maxZ + 0.4;
          if (inPool || inWudu) {
            disc.visible = false;
            document.body.style.cursor = 'auto';
            return;
          }
          const clamped = resolveMovement({ x, z }, { x, z }, barriers);
          disc.visible = true;
          disc.position.set(clamped.x, 0.024, clamped.z);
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
          const clamped = resolveMovement({ x: e.point.x, z: e.point.z }, { x: e.point.x, z: e.point.z }, barriers);
          onFloorClick?.(clamped);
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

      {/* Sweeping Pale Sky-Turquoise & Honey-Ochre Floral Sanctuary Carpet */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -11]}>
        <planeGeometry args={[48, 55]} />
        <meshStandardMaterial
          map={textures.carpet}
          roughness={0.94}
          metalness={0}
        />
      </mesh>

      {/* Dynamic Hover Footprint Cursor */}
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

      {/* Curated Standing Footprint Hotspots */}
      <FloorFootprintHotspots texture={textures.footprint} onSelect={onFloorClick} />

      {/* "Rain of Light" Floor Projection beneath the Dome */}
      <RainOfLightProjection texture={textures.rainOfLight} preset={preset} />

      {/* Grand Facade Wall with 3 Open Walk-Through Pointed Archways */}
      <mesh castShadow receiveShadow position={[0, 0, MOSQUE.facadeZ - 0.45]}>
        <extrudeGeometry args={[facadeShape, { depth: 0.9, bevelEnabled: false, curveSegments: 24 }]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.86}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[0, h + 0.4, MOSQUE.facadeZ]}>
        <boxGeometry args={[fullW + 0.4, 0.8, 1.3]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={textures.plasterBump}
          bumpScale={PLASTER_BUMP}
          roughness={0.82}
        />
      </mesh>

      {/* Raised White Pointed-Arch Mouldings Framing the 3 Courtyard Portals */}
      <FacadePortalMouldings plasterBump={textures.plasterBump} />

      {/* Monumental Auto-Opening Carved Walnut & Brass Double-Leaf Entrance Gates */}
      <MosqueEntranceGates
        isNight={isNight}
        onHoverHint={onHoverHint}
        onEnterPortal={onEnterGatePortal}
      />

      {/* Secondary White Onion Rooftop Domes Crowning Facade & Riwaq (Sheikh Zayed inspo) */}
      <RooflineDomes plasterBump={textures.plasterBump} domeDrum={textures.domeDrum} />

      {/* Repeating White Stone Trefoil Parapet Merlons Along Roof Edges */}
      <ParapetMerlons plasterBump={textures.plasterBump} />

      {/* Warm Courtyard Facade Uplights at Night */}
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

      {/* Interior Perimeter Walls (Carved White-First base, open central Mihrab portal) */}
      <mesh castShadow receiveShadow position={[-22.35, h / 2, MOSQUE.northZ]}>
        <boxGeometry args={[39.3, h, 0.7]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[22.35, h / 2, MOSQUE.northZ]}>
        <boxGeometry args={[39.3, h, 0.7]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 10.4, MOSQUE.northZ]}>
        <boxGeometry args={[5.4, 7.2, 0.7]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      {/* Continuous West Sanctuary Perimeter Wall */}
      <mesh castShadow receiveShadow position={[-halfW, h / 2, interiorCenterZ]}>
        <boxGeometry args={[0.7, h, interiorDepth]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      {/* East Sanctuary Perimeter Wall Split Around Two Open See-Through Rotunda Doorways (z=-26.5..-22.5 & z=8.5..12.5, y=0..6.4) */}
      <mesh castShadow receiveShadow position={[halfW, h / 2, -33.25]}>
        <boxGeometry args={[0.7, h, 13.5]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW, h / 2, -7.0]}>
        <boxGeometry args={[0.7, h, 31.0]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW, h / 2, 16.25]}>
        <boxGeometry args={[0.7, h, 7.5]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW, 10.2, -24.5]}>
        <boxGeometry args={[0.7, 7.6, 4.0]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW, 10.2, 10.5]}>
        <boxGeometry args={[0.7, 7.6, 4.0]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.9} />
      </mesh>

      {/* Reference-Inspired Interior Mosquegrapher Wall Architecture (ALL interior walls) */}
      <SanctuaryWallArchitecture
        rosetteFrieze={textures.rosetteFrieze}
        wallPilaster={textures.wallPilaster}
        interiorTileWall={textures.interiorTileWall}
        domeCofferRing={textures.domeCofferRing}
        fontsReadyTick={fontsReadyTick}
      />

      {/* Realistic Mosque Climate Control (Tower ACs, Split ACs, Ceiling Fans, Wall Fans) */}
      <MosqueClimateFixtures isNight={isNight} onHoverHint={onHoverHint} />

      {/* Instanced Antique-Brass Cylindrical Wall Sconce Lanterns */}
      <WallSconces isNight={isNight} />

      {/* Luminous Arched Clerestory Window Triplets + 7 Grand Eye-Level Mashrabiya Windows */}
      <ClerestoryWindows windowTex={textures.stainedWindow} isNight={isNight} />
      <MosqueArchedWindows windowTex={textures.stainedWindow} isNight={isNight} />

      {/* Courtyard (Sahn) Perimeter Riwaq Walls & Roof Overhangs */}
      <mesh castShadow receiveShadow position={[-halfW, 3.5, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[0.6, 7, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW, 3.5, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[0.6, 7, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 3.5, MOSQUE.southZ]}>
        <boxGeometry args={[fullW, 7, 0.6]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[-halfW + 2.2, 7.1, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[4.6, 0.5, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[halfW - 2.2, 7.1, (MOSQUE.facadeZ + MOSQUE.southZ) / 2]}>
        <boxGeometry args={[4.6, 0.5, MOSQUE.southZ - MOSQUE.facadeZ]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.86} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 7.1, MOSQUE.southZ - 1.8]}>
        <boxGeometry args={[fullW, 0.5, 3.8]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={textures.plasterBump} bumpScale={PLASTER_BUMP} roughness={0.86} />
      </mesh>

      <CourtyardRiwaqArches diamondBump={textures.diamondBump} />

      {/* Interior Ceiling & Central White Dome */}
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
        <mesh receiveShadow rotation={[Math.PI / 2, 0, 0]} position={[0, -0.09, 0]}>
          <ringGeometry args={[MOSQUE.domeRadius, MOSQUE.domeRadius + 0.45, 56]} />
          <meshStandardMaterial color={TRIM_GREY} roughness={0.85} />
        </mesh>
        <CentralDomeGoldFinial position={[0, MOSQUE.domeRadius - 0.1, 0]} />
      </group>

      {/* 4 Towering Sculpted 5-Tier Haramain White Marble Minarets with Gold Accents */}
      <Minaret position={[-39.5, 0, MOSQUE.facadeZ]} scale={1.15} plasterBump={textures.plasterBump} diamondBump={textures.diamondBump} />
      <Minaret position={[39.5, 0, MOSQUE.facadeZ]} scale={1.15} plasterBump={textures.plasterBump} diamondBump={textures.diamondBump} />
      <Minaret position={[-39.5, 0, MOSQUE.southZ - 1.6]} scale={1.15} plasterBump={textures.plasterBump} diamondBump={textures.diamondBump} />
      <Minaret position={[39.5, 0, MOSQUE.southZ - 1.6]} scale={1.15} plasterBump={textures.plasterBump} diamondBump={textures.diamondBump} />

      {/* 4 Colossal Full-Span Translucent Medina Courtyard Shading Umbrellas */}
      <CourtyardUmbrellas
        plasterBump={textures.plasterBump}
        isNight={isNight}
        onHoverHint={onHoverHint}
      />

      {/* Sculptural Glulam Timber Tree-Columns (Cambridge Central Mosque inspo) */}
      <InteriorTimberTrees
        timberColor={textures.timberColor}
        timberBump={textures.timberBump}
      />

      {/* Pure-White Marble Outdoor Courtyard Colonnade Pillars */}
      <CourtyardWhitePillars plasterBump={textures.plasterBump} />

      {/* Circular Skylight Oculi & Glowing Halo Light Rings in Canopy Bays */}
      <CanopyOculiAndRings skyColor={preset.envSkyColor} isNight={isNight} />

      {/* Balanced Sanctuary Aisle Fill Lights */}
      <SanctuaryAisleLights aisleLightIntensity={preset.aisleLightIntensity} isNight={isNight} />

      {/* Ottoman-Inspired Concentric Ring Chandeliers (1 Grand Central + 2 Flanking Wing Chandeliers) */}
      <DomeChandelier
        position={[0, 8.8, MOSQUE.domeCenterZ]}
        intensity={preset.chandelierIntensity * 1.2}
        emissiveIntensity={preset.chandelierEmissive}
      />
      <DomeChandelier
        position={[-23, 8.4, MOSQUE.domeCenterZ]}
        scale={0.72}
        chainLength={7.6}
        intensity={preset.chandelierIntensity * 0.72}
        emissiveIntensity={preset.chandelierEmissive}
      />
      <DomeChandelier
        position={[23, 8.4, MOSQUE.domeCenterZ]}
        scale={0.72}
        chainLength={7.6}
        intensity={preset.chandelierIntensity * 0.72}
        emissiveIntensity={preset.chandelierEmissive}
      />

      {/* 4 Circular Calligraphic Medallions (Levha) on Interior South Facade Wall */}
      <CalligraphyMedallions key={`med-${fontsReadyTick}`} />

      {/* Monumental 99 Names of Allah & Key Verses Tablets on Interior South Facade Piers */}
      <AsmaMonumentalWalls onOpenAsmaModal={onOpenAsmaModal} onHoverHint={onHoverHint} />

      {/* Fast Rippling Reflecting Pool in the Outer Courtyard */}
      <CourtyardReflectingPool
        waterNormal={textures.waterNormal}
        waterColor={preset.waterColor}
        plasterBump={textures.plasterBump}
      />

      {/* Sheltered Courtyard Riwaq Wudu Ablution Wing (الميضأة) */}
      <WuduAblutionAlcove isNight={isNight} onHoverHint={onHoverHint} />

      {/* Deep Walk-In Recessed Imam Mihrab Apse + Flanking Qibla Quran Bookshelf Trios */}
      <ImamMihrabApse
        key={`mihrab-apse-${fontsReadyTick}`}
        plasterBump={textures.plasterBump}
        interiorTileWall={textures.interiorTileWall}
        sajjadahTex={textures.sajjadah}
        mihrabIntensity={preset.mihrabIntensity}
        isNight={isNight}
      />
      <QiblaTripartiteSanctuary
        key={`qibla-${fontsReadyTick}`}
        plasterBump={textures.plasterBump}
        bookshelfTexture={textures.bookshelf}
        mihrabIntensity={preset.mihrabIntensity}
        isNight={isNight}
        onClickQuranShelf={onClickQuranShelf}
        onHoverHint={onHoverHint}
      />

      {/* Courtyard Facade Title */}
      <Label
        position={[0, 13.05, MOSQUE.facadeZ + 0.52]}
        fontSize={0.58}
        letterSpacing={0.26}
        color={isNight ? '#cfd6e2' : '#6c6c67'}
        anchorX="center"
        anchorY="middle"
      >
        KHATT GRAND GALLERY MOSQUE
      </Label>
      <FacadeArabicInscription key={`facade-ar-${fontsReadyTick}-${isNight}`} isNight={isNight} />
    </group>
  );
}

/** Connected CanvasTexture Arabic calligraphy plaque (avoids disconnected troika RTL glyphs). */
function FacadeArabicInscription({ isNight }: { isNight: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = isNight ? '#d9e0ec' : '#5e5e58';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      ctx.font = '400 112px Amiri, "KFGQPC Uthmanic", serif';
      ctx.fillText('مسجد ومعرض خط', 512, 134);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [isNight]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={[0, 12.15, MOSQUE.facadeZ + 0.53]}>
      <planeGeometry args={[7.2, 1.52]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/** Gilded finial (`alam`) & crescent crowning the main central sanctuary dome. */
function CentralDomeGoldFinial({ position }: { position: [number, number, number] }) {
  const geo = useMemo(() => createGoldFinialCrescentGeometry(1.45), []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh castShadow geometry={geo} position={position}>
      <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.76} roughness={0.24} />
    </mesh>
  );
}

/** Instanced Sheikh Zayed–inspired onion rooftop domes on windowed drums with gold finials. */
function RooflineDomes({
  plasterBump,
  domeDrum,
}: {
  plasterBump: THREE.Texture;
  domeDrum: THREE.Texture;
}) {
  const drumRef = useRef<THREE.InstancedMesh>(null);
  const domeRef = useRef<THREE.InstancedMesh>(null);
  const finialRef = useRef<THREE.InstancedMesh>(null);

  const onionGeo = useMemo(() => createOnionDomeGeometry(2.35, 3.15, 28), []);
  const finialGeo = useMemo(() => createGoldFinialCrescentGeometry(0.85), []);
  useEffect(
    () => () => {
      onionGeo.dispose();
      finialGeo.dispose();
    },
    [onionGeo, finialGeo],
  );

  const positions: [number, number, number][] = useMemo(
    () => [
      // 6 Facade roof domes crowning the expanded 84m front facade
      [-11, MOSQUE.height + 0.78, MOSQUE.facadeZ - 1.55],
      [11, MOSQUE.height + 0.78, MOSQUE.facadeZ - 1.55],
      [-22, MOSQUE.height + 0.78, MOSQUE.facadeZ - 1.55],
      [22, MOSQUE.height + 0.78, MOSQUE.facadeZ - 1.55],
      [-32.5, MOSQUE.height + 0.78, MOSQUE.facadeZ - 1.55],
      [32.5, MOSQUE.height + 0.78, MOSQUE.facadeZ - 1.55],
      // 12 Courtyard West & East Riwaq roof domes
      [-39.6, 7.35, 26],
      [39.6, 7.35, 26],
      [-39.6, 7.35, 35],
      [39.6, 7.35, 35],
      [-39.6, 7.35, 44],
      [39.6, 7.35, 44],
      [-39.6, 7.35, 53],
      [39.6, 7.35, 53],
      [-39.6, 7.35, 62],
      [39.6, 7.35, 62],
      [-39.6, 7.35, 70],
      [39.6, 7.35, 70],
      // 4 South Courtyard Riwaq roof domes
      [-28, 7.35, MOSQUE.southZ - 1.9],
      [-14, 7.35, MOSQUE.southZ - 1.9],
      [14, 7.35, MOSQUE.southZ - 1.9],
      [28, 7.35, MOSQUE.southZ - 1.9],
    ],
    [],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    positions.forEach(([x, y, z], i) => {
      const isFacade = y > 10;
      const sc = isFacade ? 1.0 : 0.82;
      const drumH = 0.72 * sc;
      // Windowed drum collar
      m.compose(new THREE.Vector3(x, y + drumH / 2, z), q, new THREE.Vector3(sc, sc, sc));
      drumRef.current?.setMatrixAt(i, m);
      // Bulbous white onion dome perched cleanly on drum
      m.compose(new THREE.Vector3(x, y + drumH - 0.04, z), q, new THREE.Vector3(sc, sc, sc));
      domeRef.current?.setMatrixAt(i, m);
      // Gilded alam finial & crescent
      m.compose(new THREE.Vector3(x, y + drumH + 3.05 * sc, z), q, new THREE.Vector3(sc, sc, sc));
      finialRef.current?.setMatrixAt(i, m);
    });
    if (drumRef.current) drumRef.current.instanceMatrix.needsUpdate = true;
    if (domeRef.current) domeRef.current.instanceMatrix.needsUpdate = true;
    if (finialRef.current) finialRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group>
      <instancedMesh castShadow receiveShadow ref={drumRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[2.16, 2.22, 0.72, 28, 1, true]} />
        <meshStandardMaterial map={domeDrum} color={WHITE_STONE} roughness={0.8} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh castShadow receiveShadow ref={domeRef} args={[onionGeo, undefined, positions.length]}>
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={plasterBump}
          bumpScale={PLASTER_BUMP * 0.45}
          roughness={0.78}
        />
      </instancedMesh>
      <instancedMesh castShadow ref={finialRef} args={[finialGeo, undefined, positions.length]}>
        <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.74} roughness={0.26} />
      </instancedMesh>
    </group>
  );
}

/** Instanced repeating white stone trefoil merlons crowning facade and courtyard parapets. */
function ParapetMerlons({ plasterBump }: { plasterBump: THREE.Texture }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const merlonGeo = useMemo(() => createMerlonGeometry(), []);
  useEffect(() => () => merlonGeo.dispose(), [merlonGeo]);

  const placements = useMemo(() => {
    const list: { x: number; y: number; z: number; rotY: number }[] = [];
    // Front facade parapet crest
    for (let x = -36.5; x <= 36.5; x += 1.05) {
      list.push({ x, y: MOSQUE.height + 0.78, z: MOSQUE.facadeZ + 0.56, rotY: 0 });
    }
    // Courtyard West & East Riwaq parapet crests
    for (let z = 21.2; z <= 71.8; z += 1.05) {
      list.push({ x: -37.25, y: 7.34, z, rotY: Math.PI / 2 });
      list.push({ x: 37.25, y: 7.34, z, rotY: Math.PI / 2 });
    }
    // Courtyard South Riwaq parapet crest (aligned with inner edge of South overhang)
    for (let x = -36.5; x <= 36.5; x += 1.05) {
      list.push({ x, y: 7.34, z: 69.0, rotY: 0 });
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    placements.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotY);
      m.compose(new THREE.Vector3(p.x, p.y, p.z), q, one);
      meshRef.current?.setMatrixAt(i, m);
    });
    if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <instancedMesh castShadow receiveShadow ref={meshRef} args={[merlonGeo, undefined, placements.length]}>
      <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.4} roughness={0.82} />
    </instancedMesh>
  );
}

/** Delicate gold balustrade railing ring for Sheikh Zayed minaret galleries. */
function GoldBalconyRailing({ y, radius, sides = 16 }: { y: number; radius: number; sides?: number }) {
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.34, 0]}>
        <torusGeometry args={[radius, 0.032, 6, sides]} />
        <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.76} roughness={0.25} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.16, 0]}>
        <torusGeometry args={[radius, 0.022, 6, sides]} />
        <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.76} roughness={0.25} />
      </mesh>
    </group>
  );
}

/**
 * 5-tier sculpted Sheikh Zayed Grand Mosque white marble minaret:
 * square base w/ mini-balconies -> octagonal shaft w/ muqarnas gallery ->
 * diamond-carved spiral cylindrical shaft -> open colonnetted lantern ->
 * gleaming brushed-gold onion cupola & crescent finial.
 */
function Minaret({
  position,
  scale = 1,
  plasterBump,
  diamondBump,
}: {
  position: [number, number, number];
  scale?: number;
  plasterBump: THREE.Texture;
  diamondBump: THREE.Texture;
}) {
  const goldCupolaGeo = useMemo(() => createOnionDomeGeometry(1.02, 1.55, 24), []);
  const goldFinialGeo = useMemo(() => createGoldFinialCrescentGeometry(1.25), []);
  useEffect(
    () => () => {
      goldCupolaGeo.dispose();
      goldFinialGeo.dispose();
    },
    [goldCupolaGeo, goldFinialGeo],
  );

  const miniBalconyLevels = [8.5, 10.35];
  const lanternAngles = useMemo(() => Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8), []);

  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Tier 1: Square White Marble Base Shaft (0..11.2m) */}
      <mesh castShadow receiveShadow position={[0, 5.6, 0]}>
        <boxGeometry args={[3.0, 11.2, 3.0]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.82} />
      </mesh>
      {/* Square Base Cornice Trim */}
      <mesh castShadow receiveShadow position={[0, 11.15, 0]}>
        <boxGeometry args={[3.35, 0.42, 3.35]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.78} />
      </mesh>

      {/* Two Tiers of Cantilevered Mini-Balconies with Gold Railings on all 4 Faces */}
      {miniBalconyLevels.map((by) => (
        <group key={by} position={[0, by, 0]}>
          {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang) => (
            <group key={ang} rotation={[0, ang, 0]}>
              <mesh castShadow position={[0, 0, 1.72]}>
                <boxGeometry args={[0.92, 0.16, 0.56]} />
                <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.24, 1.98]}>
                <boxGeometry args={[0.94, 0.26, 0.05]} />
                <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.75} roughness={0.28} />
              </mesh>
              {/* Small dark arched doorway shadow behind mini-balcony */}
              <mesh position={[0, 0.42, 1.51]}>
                <boxGeometry args={[0.42, 0.85, 0.03]} />
                <meshStandardMaterial color="#6e747c" roughness={0.9} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Transition Collar: Square -> Octagonal (11.2..12.6m) */}
      <mesh castShadow receiveShadow position={[0, 11.9, 0]}>
        <cylinderGeometry args={[1.55, 1.9, 1.4, 8]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.8} />
      </mesh>

      {/* Tier 2: Octagonal White Marble Shaft (12.6..18.4m) */}
      <mesh castShadow receiveShadow position={[0, 15.5, 0]}>
        <cylinderGeometry args={[1.42, 1.48, 5.8, 8]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.8} />
      </mesh>
      {/* Flared Sculpted Muqarnas Lower Gallery (18.2..19.4m) */}
      <mesh castShadow receiveShadow position={[0, 18.8, 0]}>
        <cylinderGeometry args={[2.18, 1.44, 1.2, 8]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.74} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 19.42, 0]}>
        <cylinderGeometry args={[2.22, 2.22, 0.2, 8]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.76} />
      </mesh>
      <GoldBalconyRailing y={19.48} radius={2.12} sides={8} />

      {/* Tier 3: Diamond-Carved Cylindrical Upper Shaft (19.5..25.6m) */}
      <mesh castShadow receiveShadow position={[0, 22.55, 0]}>
        <cylinderGeometry args={[1.14, 1.22, 6.1, 24]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={diamondBump}
          bumpScale={0.04}
          roughness={0.78}
        />
      </mesh>
      {/* Flared Upper Circular Gallery Balcony (25.4..26.2m) */}
      <mesh castShadow receiveShadow position={[0, 25.8, 0]}>
        <cylinderGeometry args={[1.72, 1.16, 0.85, 20]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.74} />
      </mesh>
      <GoldBalconyRailing y={26.22} radius={1.66} sides={20} />

      {/* Tier 4: Open Colonnetted Octagonal Lantern Pavilion (26.2..29.6m) */}
      <mesh castShadow receiveShadow position={[0, 27.9, 0]}>
        <cylinderGeometry args={[0.58, 0.58, 3.2, 8]} />
        <meshStandardMaterial color={NICHE_SHADE} roughness={0.8} />
      </mesh>
      {lanternAngles.map((ang) => (
        <mesh
          key={ang}
          castShadow
          position={[Math.cos(ang) * 0.96, 27.9, Math.sin(ang) * 0.96]}
        >
          <cylinderGeometry args={[0.085, 0.1, 3.2, 8]} />
          <meshStandardMaterial color={WHITE_STONE} roughness={0.72} />
        </mesh>
      ))}
      <mesh castShadow receiveShadow position={[0, 29.55, 0]}>
        <cylinderGeometry args={[1.28, 1.08, 0.42, 8]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.76} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 29.78, 0]}>
        <torusGeometry args={[1.18, 0.04, 6, 16]} />
        <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.76} roughness={0.25} />
      </mesh>

      {/* Tier 5: Gleaming Brushed-Gold Onion Cupola + Tall Finial & Crescent */}
      <mesh castShadow receiveShadow geometry={goldCupolaGeo} position={[0, 29.8, 0]}>
        <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.78} roughness={0.22} />
      </mesh>
      <mesh castShadow geometry={goldFinialGeo} position={[0, 31.26, 0]}>
        <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

/** 20 instanced curved glulam timber "Tree of Paradise" columns (1 GPU draw call). */
function InteriorTimberTrees({
  timberColor,
  timberBump,
}: {
  timberColor: THREE.Texture;
  timberBump: THREE.Texture;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => createTimberTreeColumnGeometry(MOSQUE.height), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    INTERIOR_PILLARS.forEach(([x, z], i) => {
      // Subtle alternating 22.5° twist lets neighboring canopy ribs weave gracefully
      const rot = (i % 2) * (Math.PI / 8);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      m.compose(new THREE.Vector3(x, 0, z), q, one);
      meshRef.current?.setMatrixAt(i, m);
    });
    if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh
      castShadow
      receiveShadow
      ref={meshRef}
      args={[geometry, undefined, INTERIOR_PILLARS.length]}
    >
      <meshStandardMaterial
        map={timberColor}
        bumpMap={timberBump}
        bumpScale={0.018}
        roughness={0.68}
        metalness={0.02}
      />
    </instancedMesh>
  );
}

/** Instanced pure-white marble pillars for the sunlit outer Courtyard (Riwaq) colonnades. */
function CourtyardWhitePillars({ plasterBump }: { plasterBump: THREE.Texture }) {
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const shaftH = 4.25; // meets horseshoe arch springing line cleanly
    COURTYARD_PILLARS.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x, shaftH / 2, z), q, new THREE.Vector3(1, shaftH, 1));
      shaftRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 0.36, z), q, new THREE.Vector3(1, 1, 1));
      baseRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 3.92, z), q, new THREE.Vector3(1, 1, 1));
      capRef.current?.setMatrixAt(i, m);
    });
    if (shaftRef.current) shaftRef.current.instanceMatrix.needsUpdate = true;
    if (baseRef.current) baseRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) capRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <instancedMesh castShadow receiveShadow ref={shaftRef} args={[undefined, undefined, COURTYARD_PILLARS.length]}>
        <cylinderGeometry args={[MOSQUE.pillarRadius * 0.9, MOSQUE.pillarRadius, 1, 18]} />
        <meshStandardMaterial
          color={WHITE_STONE}
          bumpMap={plasterBump}
          bumpScale={PLASTER_BUMP * 0.6}
          roughness={0.38}
          metalness={0.04}
        />
      </instancedMesh>
      <instancedMesh castShadow receiveShadow ref={baseRef} args={[undefined, undefined, COURTYARD_PILLARS.length]}>
        <cylinderGeometry args={[0.72, 0.9, 0.72, 8]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.55} />
      </instancedMesh>
      <instancedMesh castShadow receiveShadow ref={capRef} args={[undefined, undefined, COURTYARD_PILLARS.length]}>
        <cylinderGeometry args={[0.92, 0.54, 0.86, 12]} />
        <meshStandardMaterial color={PALM_GOLD} metalness={0.62} roughness={0.32} />
      </instancedMesh>
    </group>
  );
}

/** Circular sky-lit ceiling oculi & floating luminous white LED halo rings across the timber vault. */
function CanopyOculiAndRings({ skyColor, isNight }: { skyColor: string; isNight: boolean }) {
  const oculusRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.InstancedMesh>(null);

  const centers: [number, number][] = useMemo(
    () => [
      // 10 clean wide side-aisle bay centers (clear of flanking chandeliers at ±23, -10)
      [-23, -26],
      [-23, 6],
      [-35, -26],
      [-35, -10],
      [-35, 6],
      [23, -26],
      [23, 6],
      [35, -26],
      [35, -10],
      [35, 6],
    ],
    [],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const qFlat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    const one = new THREE.Vector3(1, 1, 1);
    centers.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x, MOSQUE.height - 0.12, z), qFlat, one);
      oculusRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, MOSQUE.height - 1.15, z), qFlat, one);
      ringRef.current?.setMatrixAt(i, m);
    });
    if (oculusRef.current) oculusRef.current.instanceMatrix.needsUpdate = true;
    if (ringRef.current) ringRef.current.instanceMatrix.needsUpdate = true;
  }, [centers]);

  return (
    <group>
      <instancedMesh ref={oculusRef} args={[undefined, undefined, centers.length]}>
        <circleGeometry args={[1.65, 28]} />
        <meshStandardMaterial
          color={skyColor}
          emissive={skyColor}
          emissiveIntensity={isNight ? 0.14 : 0.82}
          roughness={0.2}
        />
      </instancedMesh>
      <instancedMesh ref={ringRef} args={[undefined, undefined, centers.length]}>
        <torusGeometry args={[1.45, 0.075, 10, 36]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff9ec"
          emissiveIntensity={isNight ? 1.55 : 0.9}
          roughness={0.25}
        />
      </instancedMesh>
    </group>
  );
}

/** Balanced fill lights illuminating the white walls and artworks between the timber tree-columns. */
function SanctuaryAisleLights({
  aisleLightIntensity,
  isNight,
}: {
  aisleLightIntensity: number;
  isNight: boolean;
}) {
  return (
    <group>
      {[-24, 24].map((lx) => (
        <pointLight
          key={lx}
          position={[lx, 9.5, -10]}
          intensity={isNight ? aisleLightIntensity * 1.55 : aisleLightIntensity * 1.05}
          distance={58}
          decay={1.1}
          color={isNight ? '#ffefd6' : '#ffffff'}
        />
      ))}
    </group>
  );
}

/** Helper normalizing pointed-arch ShapeGeometry UVs into [0, 1] so window tracery aligns cleanly. */
function createNormalizedPointedArchGeo(width: number, springHeight: number, archRise: number): THREE.ShapeGeometry {
  const shape = createPointedArchShape(width, springHeight, archRise);
  const geo = new THREE.ShapeGeometry(shape, 18);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const totalH = springHeight + archRise;
  const hw = width / 2;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) / width, pos.getY(i) / totalH);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Instanced luminous arched Mashrabiya clerestory windows arrayed high along the interior walls. */
function ClerestoryWindows({ windowTex, isNight }: { windowTex: THREE.Texture; isNight: boolean }) {
  const glassRef = useRef<THREE.InstancedMesh>(null);
  const frameRef = useRef<THREE.InstancedMesh>(null);

  const placements = useMemo(() => {
    const list: { x: number; y: number; z: number; rotY: number }[] = [];
    // Qibla wall triplets flanking the Mihrab
    for (const cx of [-18, -32, 18, 32]) {
      for (const dx of [-2.4, 0, 2.4]) {
        list.push({ x: cx + dx, y: 9.8, z: MOSQUE.northZ + 0.39, rotY: 0 });
      }
    }
    // West & East sanctuary upper walls
    for (const cz of [-32, -16, -2, 14]) {
      for (const dz of [-2.2, 0, 2.2]) {
        list.push({ x: -MOSQUE.halfW + 0.39, y: 9.8, z: cz + dz, rotY: Math.PI / 2 });
        list.push({ x: MOSQUE.halfW - 0.39, y: 9.8, z: cz + dz, rotY: -Math.PI / 2 });
      }
    }
    return list;
  }, []);

  const geometry = useMemo(() => createNormalizedPointedArchGeo(1.15, 1.45, 0.75), []);
  const frameGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(1.36, 1.54, 0.84, 0.11), {
        depth: 0.08,
        bevelEnabled: false,
        curveSegments: 14,
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      frameGeo.dispose();
    },
    [geometry, frameGeo],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    placements.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotY);
      m.compose(new THREE.Vector3(p.x, p.y, p.z), q, one);
      glassRef.current?.setMatrixAt(i, m);
      frameRef.current?.setMatrixAt(i, m);
    });
    if (glassRef.current) glassRef.current.instanceMatrix.needsUpdate = true;
    if (frameRef.current) frameRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <group>
      <instancedMesh ref={glassRef} args={[geometry, undefined, placements.length]}>
        <meshStandardMaterial
          map={windowTex}
          emissiveMap={windowTex}
          emissive={isNight ? '#ffdfa0' : '#dcf4fc'}
          emissiveIntensity={isNight ? 0.55 : 0.78}
          roughness={0.28}
        />
      </instancedMesh>
      <instancedMesh ref={frameRef} args={[frameGeo, undefined, placements.length]}>
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </instancedMesh>
    </group>
  );
}

/** 8 Grand Eye-Level Arched Mashrabiya Windows across the Courtyard Facade & Sanctuary Walls. */
function MosqueArchedWindows({ windowTex, isNight }: { windowTex: THREE.Texture; isNight: boolean }) {
  const glassGeo = useMemo(() => createNormalizedPointedArchGeo(2.26, 3.05, 1.25), []);
  const outerGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(2.74, 3.22, 1.42, 0.22), {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 18,
      }),
    [],
  );

  useEffect(
    () => () => {
      glassGeo.dispose();
      outerGeo.dispose();
    },
    [glassGeo, outerGeo],
  );

  const windows: { pos: [number, number, number]; rotY: number }[] = [
    // 4 Grand Courtyard Facade Windows (cleanly centered between the 3 portals)
    { pos: [-31.5, 1.6, MOSQUE.facadeZ + 0.48], rotY: 0 },
    { pos: [-12.25, 1.6, MOSQUE.facadeZ + 0.48], rotY: 0 },
    { pos: [12.25, 1.6, MOSQUE.facadeZ + 0.48], rotY: 0 },
    { pos: [31.5, 1.6, MOSQUE.facadeZ + 0.48], rotY: 0 },
  ];

  return (
    <group>
      {windows.map((w, idx) => (
        <group key={idx} position={w.pos} rotation={[0, w.rotY, 0]}>
          <mesh geometry={glassGeo} position={[0, 0, 0.04]}>
            <meshStandardMaterial
              map={windowTex}
              emissiveMap={windowTex}
              emissive={isNight ? '#ffdfa0' : '#dcf4fc'}
              emissiveIntensity={isNight ? 0.62 : 0.85}
              roughness={0.26}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh castShadow receiveShadow geometry={outerGeo} position={[0, -0.05, 0]}>
            <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
          </mesh>
          {/* Projecting Sculpted Stone Window Sill */}
          <mesh castShadow receiveShadow position={[0, -0.1, 0.14]}>
            <boxGeometry args={[2.95, 0.16, 0.28]} />
            <meshStandardMaterial color="#e8e6e1" roughness={0.62} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 4 Ottoman-inspired circular calligraphic medallions (Levha) on the interior South Facade wall. */
function CalligraphyMedallions() {
  const items = useMemo(
    () => [
      { word: 'نور', pos: [-12.25, 9.6, MOSQUE.facadeZ - 0.52] as [number, number, number], rotY: Math.PI, r: 1.32 },
      { word: 'سلام', pos: [12.25, 9.6, MOSQUE.facadeZ - 0.52] as [number, number, number], rotY: Math.PI, r: 1.32 },
      { word: 'حكمة', pos: [-31.5, 8.4, MOSQUE.facadeZ - 0.52] as [number, number, number], rotY: Math.PI, r: 1.55 },
      { word: 'جمال', pos: [31.5, 8.4, MOSQUE.facadeZ - 0.52] as [number, number, number], rotY: Math.PI, r: 1.55 },
    ],
    [],
  );

  const textures = useMemo(
    () => items.map((item) => createCalligraphyMedallionTexture(item.word)),
    [items],
  );

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  return (
    <group>
      {items.map((item, idx) => (
        <mesh key={item.word} position={item.pos} rotation={[0, item.rotY, 0]}>
          <circleGeometry args={[item.r, 36]} />
          <meshStandardMaterial
            map={textures[idx]}
            transparent
            roughness={0.42}
            metalness={0.1}
          />
        </mesh>
      ))}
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

/** Louvre Abu Dhabi–inspired "Rain of Light" projected onto the sanctuary floor. */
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
      position={[sunShiftX, 0.018, MOSQUE.domeCenterZ + sunShiftZ]}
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

/** Instanced horseshoe-pointed white arches with diamond-carved spandrels along courtyard Riwaq. */
function CourtyardRiwaqArches({ diamondBump }: { diamondBump: THREE.Texture }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const placements = useMemo(() => {
    const list: { x: number; z: number; rotY: number; scaleX: number }[] = [];
    const zBays: [number, number][] = [
      [26, 12],
      [38, 12],
      [50, 12],
      [62.5, 13],
    ];
    for (const [z, span] of zBays) {
      list.push({ x: -37.5 - 0.3, z, rotY: Math.PI / 2, scaleX: span / 6 });
      list.push({ x: 37.5 - 0.3, z, rotY: Math.PI / 2, scaleX: span / 6 });
    }
    const xBays: [number, number][] = [
      [-28.25, 18.5],
      [-9.5, 19],
      [9.5, 19],
      [28.25, 18.5],
    ];
    for (const [x, span] of xBays) {
      list.push({ x, z: 69 - 0.3, rotY: 0, scaleX: span / 6 });
    }
    return list;
  }, []);

  const geometry = useMemo(() => createHorseshoeArchSpandrelGeometry(6, 2.75, 0.62), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    placements.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotY);
      m.compose(new THREE.Vector3(p.x, 4.25, p.z), q, new THREE.Vector3(p.scaleX, 1, 1));
      meshRef.current?.setMatrixAt(i, m);
    });
    if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <instancedMesh castShadow receiveShadow ref={meshRef} args={[geometry, undefined, placements.length]}>
      <meshStandardMaterial color={WHITE_STONE} bumpMap={diamondBump} bumpScale={0.025} roughness={0.82} />
    </instancedMesh>
  );
}

/**
 * Multi-tier conical antique-brass Islamic chandelier (reference photo):
 * 3 stepped concentric pierced-brass drum tiers, sculpted conical bottom finial,
 * 12 instanced hexagonal brass minaret lanterns, and 24 warm glowing frosted bulbs.
 */
function DomeChandelier({
  position,
  scale = 1,
  chainLength = 10.6,
  intensity,
  emissiveIntensity,
}: {
  position: [number, number, number];
  scale?: number;
  chainLength?: number;
  intensity: number;
  emissiveIntensity: number;
}) {
  const lanternsRef = useRef<THREE.InstancedMesh>(null);
  const bulbsRef = useRef<THREE.InstancedMesh>(null);

  const lanternPositions = useMemo(() => {
    const list: [number, number, number][] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      list.push([Math.cos(a) * 2.82, 0.46, Math.sin(a) * 2.82]);
    }
    return list;
  }, []);

  const bulbPositions = useMemo(() => {
    const list: [number, number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      list.push([Math.cos(a) * 2.55, -0.35, Math.sin(a) * 2.55]);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      list.push([Math.cos(a) * 1.72, -1.02, Math.sin(a) * 1.72]);
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    lanternPositions.forEach(([x, y, z], i) => {
      m.compose(new THREE.Vector3(x, y, z), q, one);
      lanternsRef.current?.setMatrixAt(i, m);
    });
    const bulbScale = new THREE.Vector3(1, 1.45, 1);
    bulbPositions.forEach(([x, y, z], i) => {
      m.compose(new THREE.Vector3(x, y, z), q, bulbScale);
      bulbsRef.current?.setMatrixAt(i, m);
    });
    if (lanternsRef.current) lanternsRef.current.instanceMatrix.needsUpdate = true;
    if (bulbsRef.current) bulbsRef.current.instanceMatrix.needsUpdate = true;
  }, [lanternPositions, bulbPositions]);

  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Upper Antique-Brass Pierced Drum Tier */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[2.75, 2.68, 0.62, 24, 1, true]} />
        <meshStandardMaterial color="#7e5826" metalness={0.78} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.61, 0]}>
        <torusGeometry args={[2.75, 0.065, 8, 48]} />
        <meshStandardMaterial color="#9e7134" metalness={0.8} roughness={0.26} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <torusGeometry args={[2.68, 0.065, 8, 48]} />
        <meshStandardMaterial color="#9e7134" metalness={0.8} roughness={0.26} />
      </mesh>

      {/* Middle Stepped Brass Tier */}
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[2.08, 1.88, 0.56, 20]} />
        <meshStandardMaterial color="#6e4b1e" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Lower Stepped Brass Tier */}
      <mesh position={[0, -1.02, 0]}>
        <cylinderGeometry args={[1.38, 0.96, 0.52, 16]} />
        <meshStandardMaterial color="#875f28" metalness={0.8} roughness={0.28} />
      </mesh>
      {/* Sculpted Conical Antique-Brass Bottom Finial */}
      <mesh position={[0, -1.78, 0]}>
        <coneGeometry args={[0.96, 1.05, 16]} />
        <meshStandardMaterial color="#9a6e32" metalness={0.82} roughness={0.24} />
      </mesh>

      {/* 12 Instanced Hexagonal Brass Minaret Lanterns Around Upper Crown */}
      <instancedMesh ref={lanternsRef} args={[undefined, undefined, lanternPositions.length]}>
        <cylinderGeometry args={[0.19, 0.16, 0.95, 6]} />
        <meshStandardMaterial color="#8b6229" metalness={0.8} roughness={0.28} />
      </instancedMesh>

      {/* 24 Instanced Warm Glowing Frosted Tear-Drop Bulbs */}
      <instancedMesh ref={bulbsRef} args={[undefined, undefined, bulbPositions.length]}>
        <sphereGeometry args={[0.105, 10, 8]} />
        <meshStandardMaterial
          color="#fffaf0"
          emissive="#ffdd99"
          emissiveIntensity={Math.max(0.85, emissiveIntensity * 1.15)}
          roughness={0.2}
        />
      </instancedMesh>

      {/* 6 Antique-Brass Suspension Chains Rising Cleanly to the Ceiling / Dome Oculus */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const tilt = Math.atan2(2.6, chainLength);
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.38, 0.55 + chainLength / 2, Math.sin(a) * 1.38]}
            rotation={[Math.sin(a) * tilt, 0, -Math.cos(a) * tilt]}
          >
            <cylinderGeometry args={[0.022, 0.022, chainLength, 6]} />
            <meshStandardMaterial color="#8c632b" metalness={0.76} roughness={0.32} />
          </mesh>
        );
      })}

      <pointLight position={[0, -0.5, 0]} intensity={intensity * 1.25} distance={40} decay={1.15} color="#fff0d0" />
    </group>
  );
}

/** Fast, rippling courtyard reflecting pool. */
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
        <boxGeometry args={[0.4, 0.32, d - 0.4]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.35} />
      </mesh>
      <mesh castShadow receiveShadow position={[w / 2, 0.16, 0]}>
        <boxGeometry args={[0.4, 0.32, d - 0.4]} />
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.35} />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.24, 0]}>
        <planeGeometry args={[w - 0.4, d - 0.4]} />
        <meshStandardMaterial
          color={waterColor}
          roughness={0.06}
          metalness={0.32}
          envMapIntensity={1.55}
          normalMap={waterNormal}
          normalScale={normalScale}
        />
      </mesh>
      {/* Sculpted 2-Tier White Marble & Antique-Gold Central Courtyard Fountain */}
      <group position={[0, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
          <cylinderGeometry args={[1.65, 1.85, 0.72, 8]} />
          <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.34} />
        </mesh>
        <mesh receiveShadow position={[0, 0.92, 0]}>
          <cylinderGeometry args={[1.48, 1.48, 0.08, 8]} />
          <meshStandardMaterial color={waterColor} roughness={0.08} metalness={0.3} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 1.38, 0]}>
          <cylinderGeometry args={[0.38, 0.52, 1.15, 12]} />
          <meshStandardMaterial color={WHITE_STONE} roughness={0.35} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 2.02, 0]}>
          <cylinderGeometry args={[1.02, 0.42, 0.38, 12]} />
          <meshStandardMaterial color={WHITE_STONE} roughness={0.32} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 2.2, 0]}>
          <torusGeometry args={[1.0, 0.045, 8, 24]} />
          <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.78} roughness={0.24} />
        </mesh>
        <mesh position={[0, 2.68, 0]}>
          <cylinderGeometry args={[0.06, 0.14, 0.95, 10]} />
          <meshStandardMaterial color="#e0f4fa" transparent opacity={0.78} roughness={0.08} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Reference-inspired interior sanctuary wall dressing across ALL interior walls:
 * - Subtle white-first `mosquegrapher` carved rosette stucco texture across West, East,
 *   North Qibla, and interior South Facade piers (exterior stays pure white marble)
 * - Sculpted white crown cornice + pale-turquoise coffered ceiling cornice around central dome
 * - Horizontal terracotta-ochre & ice-turquoise circular rosette frieze band (above clerestory windows)
 * - Expanded vertical rosette & ice-turquoise carved bay pilasters (clear of artwork niches)
 * - Continuous carved pale-turquoise & white dado wainscot moulding (y = 0.24..1.18m)
 * - 4 horizontal dark-teal & gold Arabic calligraphic side plaques
 * - Refined muted-turquoise baseboard skirting anchoring walls to the marble floor
 */
function SanctuaryWallArchitecture({
  rosetteFrieze,
  wallPilaster,
  interiorTileWall,
  domeCofferRing,
  fontsReadyTick,
}: {
  rosetteFrieze: THREE.Texture;
  wallPilaster: THREE.Texture;
  interiorTileWall: THREE.Texture;
  domeCofferRing: THREE.Texture;
  fontsReadyTick: number;
}) {
  const halfW = MOSQUE.halfW;
  const fullW = halfW * 2;
  const interiorDepth = MOSQUE.facadeZ - MOSQUE.northZ;
  const interiorCenterZ = (MOSQUE.northZ + MOSQUE.facadeZ) / 2;

  const friezeLong = useMemo(() => {
    const t = rosetteFrieze.clone();
    t.needsUpdate = true;
    t.repeat.set(fullW / 4.2, 1);
    return t;
  }, [rosetteFrieze, fullW]);

  const friezeSide = useMemo(() => {
    const t = rosetteFrieze.clone();
    t.needsUpdate = true;
    t.repeat.set(interiorDepth / 4.2, 1);
    return t;
  }, [rosetteFrieze, interiorDepth]);

  const pilasterTex = useMemo(() => {
    const t = wallPilaster.clone();
    t.needsUpdate = true;
    t.repeat.set(1, 2.35);
    return t;
  }, [wallPilaster]);

  const tileWestFull = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(interiorDepth / 3.8, MOSQUE.height / 3.8);
    return t;
  }, [interiorTileWall, interiorDepth]);

  const tileEastNorth = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(13.5 / 3.8, MOSQUE.height / 3.8);
    return t;
  }, [interiorTileWall]);

  const tileEastMid = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(31.0 / 3.8, MOSQUE.height / 3.8);
    return t;
  }, [interiorTileWall]);

  const tileEastSouth = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(7.5 / 3.8, MOSQUE.height / 3.8);
    return t;
  }, [interiorTileWall]);

  const tileEastLintel = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(4.0 / 3.8, 7.6 / 3.8);
    return t;
  }, [interiorTileWall]);

  const tileNorthSide = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(39.3 / 3.8, MOSQUE.height / 3.8);
    return t;
  }, [interiorTileWall]);

  const tileNorthLintel = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(5.4 / 3.8, 7.2 / 3.8);
    return t;
  }, [interiorTileWall]);

  const tileSouthWide = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(17.5 / 3.8, MOSQUE.height / 3.8);
    return t;
  }, [interiorTileWall]);

  const tileSouthInner = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(14.5 / 3.8, MOSQUE.height / 3.8);
    return t;
  }, [interiorTileWall]);

  const cofferTex = useMemo(() => {
    const t = domeCofferRing.clone();
    t.needsUpdate = true;
    t.repeat.set(30 / 3.4, 1);
    return t;
  }, [domeCofferRing]);

  const sidePlaques = useMemo(
    () => [
      { pos: [-halfW + 0.42, 7.4, -18.0] as [number, number, number], rotY: Math.PI / 2, tex: createSideWallCalligraphyPlaqueTexture('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ') },
      { pos: [-halfW + 0.42, 7.4, 2.0] as [number, number, number], rotY: Math.PI / 2, tex: createSideWallCalligraphyPlaqueTexture('الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ') },
      { pos: [halfW - 0.42, 7.4, -18.0] as [number, number, number], rotY: -Math.PI / 2, tex: createSideWallCalligraphyPlaqueTexture('اللَّهُ نُورُ السَّمَاوَاتِ') },
      { pos: [halfW - 0.42, 7.4, 2.0] as [number, number, number], rotY: -Math.PI / 2, tex: createSideWallCalligraphyPlaqueTexture('وَبِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ') },
    ],
    [halfW, fontsReadyTick],
  );

  useEffect(
    () => () => {
      friezeLong.dispose();
      friezeSide.dispose();
      pilasterTex.dispose();
      tileWestFull.dispose();
      tileEastNorth.dispose();
      tileEastMid.dispose();
      tileEastSouth.dispose();
      tileEastLintel.dispose();
      tileNorthSide.dispose();
      tileNorthLintel.dispose();
      tileSouthWide.dispose();
      tileSouthInner.dispose();
      cofferTex.dispose();
      sidePlaques.forEach((p) => p.tex.dispose());
    },
    [
      friezeLong,
      friezeSide,
      pilasterTex,
      tileWestFull,
      tileEastNorth,
      tileEastMid,
      tileEastSouth,
      tileEastLintel,
      tileNorthSide,
      tileNorthLintel,
      tileSouthWide,
      tileSouthInner,
      cofferTex,
      sidePlaques,
    ],
  );

  // Expanded bay pilasters kept strictly clear of curated artwork niches & Rotunda doorways
  const pilasters: { pos: [number, number, number]; rotY: number }[] = useMemo(
    () => [
      // North Qibla wall corners + bay dividers
      { pos: [-40.6, 6.4, MOSQUE.northZ + 0.41], rotY: 0 },
      { pos: [-28.8, 6.4, MOSQUE.northZ + 0.41], rotY: 0 },
      { pos: [-11.5, 6.4, MOSQUE.northZ + 0.41], rotY: 0 },
      { pos: [11.5, 6.4, MOSQUE.northZ + 0.41], rotY: 0 },
      { pos: [28.8, 6.4, MOSQUE.northZ + 0.41], rotY: 0 },
      { pos: [40.6, 6.4, MOSQUE.northZ + 0.41], rotY: 0 },
      // West Colonnade corners + bay dividers
      { pos: [-halfW + 0.41, 6.4, -38.6], rotY: Math.PI / 2 },
      { pos: [-halfW + 0.41, 6.4, -17.5], rotY: Math.PI / 2 },
      { pos: [-halfW + 0.41, 6.4, 2.5], rotY: Math.PI / 2 },
      { pos: [-halfW + 0.41, 6.4, 18.4], rotY: Math.PI / 2 },
      // East Colonnade corners + bay dividers (SE/NE doorway edges left clear)
      { pos: [halfW - 0.41, 6.4, -38.6], rotY: -Math.PI / 2 },
      { pos: [halfW - 0.41, 6.4, -16.5], rotY: -Math.PI / 2 },
      { pos: [halfW - 0.41, 6.4, 3.5], rotY: -Math.PI / 2 },
      { pos: [halfW - 0.41, 6.4, 18.4], rotY: -Math.PI / 2 },
    ],
    [halfW],
  );

  return (
    <group>
      {/* Subtle White-First Mosquegrapher Carved Stucco Panels on ALL Interior Walls (East open around both live Rotunda doorways) */}
      <mesh receiveShadow position={[-halfW + 0.358, MOSQUE.height / 2, interiorCenterZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[interiorDepth, MOSQUE.height]} />
        <meshStandardMaterial map={tileWestFull} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[halfW - 0.358, MOSQUE.height / 2, -33.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[13.5, MOSQUE.height]} />
        <meshStandardMaterial map={tileEastNorth} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[halfW - 0.358, MOSQUE.height / 2, -7.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[31.0, MOSQUE.height]} />
        <meshStandardMaterial map={tileEastMid} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[halfW - 0.358, MOSQUE.height / 2, 16.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[7.5, MOSQUE.height]} />
        <meshStandardMaterial map={tileEastSouth} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[halfW - 0.358, 10.2, -24.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[4.0, 7.6]} />
        <meshStandardMaterial map={tileEastLintel} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[halfW - 0.358, 10.2, 10.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[4.0, 7.6]} />
        <meshStandardMaterial map={tileEastLintel} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[-22.35, MOSQUE.height / 2, MOSQUE.northZ + 0.358]}>
        <planeGeometry args={[39.3, MOSQUE.height]} />
        <meshStandardMaterial map={tileNorthSide} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[22.35, MOSQUE.height / 2, MOSQUE.northZ + 0.358]}>
        <planeGeometry args={[39.3, MOSQUE.height]} />
        <meshStandardMaterial map={tileNorthSide} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[0, 10.4, MOSQUE.northZ + 0.358]}>
        <planeGeometry args={[5.4, 7.2]} />
        <meshStandardMaterial map={tileNorthLintel} roughness={0.88} />
      </mesh>
      {/* Interior South Facade Solid Pier Panels (exterior facade remains pure white marble!) */}
      <mesh receiveShadow position={[-33.25, MOSQUE.height / 2, MOSQUE.facadeZ - 0.458]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[17.5, MOSQUE.height]} />
        <meshStandardMaterial map={tileSouthWide} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[-12.25, MOSQUE.height / 2, MOSQUE.facadeZ - 0.458]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[14.5, MOSQUE.height]} />
        <meshStandardMaterial map={tileSouthInner} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[12.25, MOSQUE.height / 2, MOSQUE.facadeZ - 0.458]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[14.5, MOSQUE.height]} />
        <meshStandardMaterial map={tileSouthInner} roughness={0.88} />
      </mesh>
      <mesh receiveShadow position={[33.25, MOSQUE.height / 2, MOSQUE.facadeZ - 0.458]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[17.5, MOSQUE.height]} />
        <meshStandardMaterial map={tileSouthWide} roughness={0.88} />
      </mesh>

      {/* White Sculpted Crown Cornices (y = 13.83) */}
      <mesh position={[0, MOSQUE.height - 0.17, MOSQUE.northZ + 0.44]}>
        <boxGeometry args={[fullW, 0.34, 0.2]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[-halfW + 0.44, MOSQUE.height - 0.17, interiorCenterZ]}>
        <boxGeometry args={[0.2, 0.34, interiorDepth]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[halfW - 0.44, MOSQUE.height - 0.17, interiorCenterZ]}>
        <boxGeometry args={[0.2, 0.34, interiorDepth]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[0, MOSQUE.height - 0.17, MOSQUE.facadeZ - 0.54]}>
        <boxGeometry args={[fullW, 0.34, 0.2]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>

      {/* Sculpted White & Pale-Turquoise Coffered Ceiling Cornice Frame Around Central 28m Dome */}
      <group position={[0, MOSQUE.height - 0.18, MOSQUE.domeCenterZ]}>
        <mesh position={[0, 0, -15.8]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[31.6, 1.5]} />
          <meshStandardMaterial map={cofferTex} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 15.8]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[31.6, 1.5]} />
          <meshStandardMaterial map={cofferTex} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-15.8, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
          <planeGeometry args={[31.6, 1.5]} />
          <meshStandardMaterial map={cofferTex} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[15.8, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
          <planeGeometry args={[31.6, 1.5]} />
          <meshStandardMaterial map={cofferTex} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Top Terracotta & Ice-Turquoise Rosette Frieze Band (y = 12.6..13.65, above clerestory windows) */}
      <mesh position={[0, 13.12, MOSQUE.northZ + 0.42]}>
        <planeGeometry args={[fullW - 0.7, 1.05]} />
        <meshStandardMaterial map={friezeLong} roughness={0.82} />
      </mesh>
      <mesh position={[-halfW + 0.42, 13.12, interiorCenterZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[interiorDepth, 1.05]} />
        <meshStandardMaterial map={friezeSide} roughness={0.82} />
      </mesh>
      <mesh position={[halfW - 0.42, 13.12, interiorCenterZ]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[interiorDepth, 1.05]} />
        <meshStandardMaterial map={friezeSide} roughness={0.82} />
      </mesh>
      <mesh position={[0, 13.12, MOSQUE.facadeZ - 0.51]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[fullW - 0.7, 1.05]} />
        <meshStandardMaterial map={friezeLong} roughness={0.82} />
      </mesh>

      {/* Vertical Carved Rosette & Ice-Turquoise Framing Pilaster Bands */}
      {pilasters.map((p, idx) => (
        <mesh key={idx} position={p.pos} rotation={[0, p.rotY, 0]}>
          <planeGeometry args={[1.18, 12.2]} />
          <meshStandardMaterial map={pilasterTex} roughness={0.82} />
        </mesh>
      ))}

      {/* 4 Horizontal Deep-Teal & Gold Arabic Calligraphic Plaques on Side Bay Dividers */}
      {sidePlaques.map((p, idx) => (
        <mesh key={`plaque-${idx}`} position={p.pos} rotation={[0, p.rotY, 0]}>
          <planeGeometry args={[3.4, 0.85]} />
          <meshStandardMaterial map={p.tex} roughness={0.48} metalness={0.08} />
        </mesh>
      ))}

      {/* Continuous Carved Pale-Turquoise & White Dado Wainscot Moulding (y = 0.24..1.18m) */}
      <mesh position={[-22.35, 0.71, MOSQUE.northZ + 0.39]}>
        <planeGeometry args={[39.3, 0.94]} />
        <meshStandardMaterial color="#e0eff1" roughness={0.84} />
      </mesh>
      <mesh position={[22.35, 0.71, MOSQUE.northZ + 0.39]}>
        <planeGeometry args={[39.3, 0.94]} />
        <meshStandardMaterial color="#e0eff1" roughness={0.84} />
      </mesh>
      <mesh position={[-22.35, 1.2, MOSQUE.northZ + 0.405]}>
        <boxGeometry args={[39.3, 0.06, 0.06]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[22.35, 1.2, MOSQUE.northZ + 0.405]}>
        <boxGeometry args={[39.3, 0.06, 0.06]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[-halfW + 0.39, 0.71, interiorCenterZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[interiorDepth, 0.94]} />
        <meshStandardMaterial color="#e0eff1" roughness={0.84} />
      </mesh>
      <mesh position={[halfW - 0.39, 0.71, -33.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[13.5, 0.94]} />
        <meshStandardMaterial color="#e0eff1" roughness={0.84} />
      </mesh>
      <mesh position={[halfW - 0.39, 0.71, -7.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[31.0, 0.94]} />
        <meshStandardMaterial color="#e0eff1" roughness={0.84} />
      </mesh>
      <mesh position={[halfW - 0.39, 0.71, 16.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[7.5, 0.94]} />
        <meshStandardMaterial color="#e0eff1" roughness={0.84} />
      </mesh>
      <mesh position={[-halfW + 0.405, 1.2, interiorCenterZ]}>
        <boxGeometry args={[0.06, 0.06, interiorDepth]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[halfW - 0.405, 1.2, -33.25]}>
        <boxGeometry args={[0.06, 0.06, 13.5]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[halfW - 0.405, 1.2, -7.0]}>
        <boxGeometry args={[0.06, 0.06, 31.0]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>
      <mesh position={[halfW - 0.405, 1.2, 16.25]}>
        <boxGeometry args={[0.06, 0.06, 7.5]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>

      {/* Subtle Muted-Turquoise Architectural Baseboard Skirting (y = 0..0.24, split around Mihrab & both East Rotunda openings) */}
      <mesh position={[-22.35, 0.12, MOSQUE.northZ + 0.38]}>
        <boxGeometry args={[39.3, 0.24, 0.08]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.62} />
      </mesh>
      <mesh position={[22.35, 0.12, MOSQUE.northZ + 0.38]}>
        <boxGeometry args={[39.3, 0.24, 0.08]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.62} />
      </mesh>
      <mesh position={[-halfW + 0.38, 0.12, interiorCenterZ]}>
        <boxGeometry args={[0.08, 0.24, interiorDepth]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.62} />
      </mesh>
      <mesh position={[halfW - 0.38, 0.12, -33.25]}>
        <boxGeometry args={[0.08, 0.24, 13.5]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.62} />
      </mesh>
      <mesh position={[halfW - 0.38, 0.12, -7.0]}>
        <boxGeometry args={[0.08, 0.24, 31.0]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.62} />
      </mesh>
      <mesh position={[halfW - 0.38, 0.12, 16.25]}>
        <boxGeometry args={[0.08, 0.24, 7.5]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.62} />
      </mesh>
    </group>
  );
}

/** Instanced glowing antique-brass wall sconce lanterns with visible warm glass cores. */
function WallSconces({ isNight }: { isNight: boolean }) {
  const capTopRef = useRef<THREE.InstancedMesh>(null);
  const capBotRef = useRef<THREE.InstancedMesh>(null);
  const glassRef = useRef<THREE.InstancedMesh>(null);

  const placements: [number, number, number][] = useMemo(
    () => [
      // Flanking the outer Qibla Quran trios (clear of recessed central Mihrab portal)
      [-10.95, 5.25, MOSQUE.northZ + 0.6],
      [10.95, 5.25, MOSQUE.northZ + 0.6],
      [-39.8, 5.6, MOSQUE.northZ + 0.56],
      [39.8, 5.6, MOSQUE.northZ + 0.56],
      // Flanking West & East sanctuary north corners
      [-MOSQUE.halfW + 0.56, 5.6, -38.2],
      [MOSQUE.halfW - 0.56, 5.6, -38.2],
    ],
    [],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    placements.forEach(([x, y, z], i) => {
      m.compose(new THREE.Vector3(x, y + 0.36, z), q, one);
      capTopRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, y - 0.36, z), q, one);
      capBotRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, y, z), q, one);
      glassRef.current?.setMatrixAt(i, m);
    });
    if (capTopRef.current) capTopRef.current.instanceMatrix.needsUpdate = true;
    if (capBotRef.current) capBotRef.current.instanceMatrix.needsUpdate = true;
    if (glassRef.current) glassRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <group>
      <instancedMesh ref={capTopRef} args={[undefined, undefined, placements.length]}>
        <cylinderGeometry args={[0.13, 0.18, 0.16, 10]} />
        <meshStandardMaterial color="#8c672f" metalness={0.78} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={capBotRef} args={[undefined, undefined, placements.length]}>
        <cylinderGeometry args={[0.18, 0.12, 0.16, 10]} />
        <meshStandardMaterial color="#8c672f" metalness={0.78} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={glassRef} args={[undefined, undefined, placements.length]}>
        <cylinderGeometry args={[0.138, 0.138, 0.58, 10]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffcf78"
          emissiveIntensity={isNight ? 2.0 : 0.95}
          roughness={0.22}
        />
      </instancedMesh>
    </group>
  );
}

/** Open-bottom arch moulding outline so no sill bar crosses the walk-through floor. */
function createOpenPortalArchShape(width: number, springHeight: number, rise: number, band: number): THREE.Shape {
  const hw = width / 2;
  const oHW = hw + band;
  const oRise = rise + band;
  const s = new THREE.Shape();
  s.moveTo(-oHW, 0);
  s.lineTo(-oHW, springHeight);
  s.quadraticCurveTo(-oHW, springHeight + oRise * 0.82, 0, springHeight + oRise);
  s.quadraticCurveTo(oHW, springHeight + oRise * 0.82, oHW, springHeight);
  s.lineTo(oHW, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, springHeight);
  s.quadraticCurveTo(hw, springHeight + rise * 0.82, 0, springHeight + rise);
  s.quadraticCurveTo(-hw, springHeight + rise * 0.82, -hw, springHeight);
  s.lineTo(-hw, 0);
  s.closePath();
  return s;
}

/** Raised white pointed-arch portal mouldings framing the 3 walk-through courtyard entrances. */
function FacadePortalMouldings({ plasterBump }: { plasterBump: THREE.Texture }) {
  const sideGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createOpenPortalArchShape(5.0, 5.2, 2.7, 0.28), {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 20,
      }),
    [],
  );
  const centerGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createOpenPortalArchShape(10.0, 6.2, 4.0, 0.38), {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
        curveSegments: 24,
      }),
    [],
  );

  useEffect(
    () => () => {
      sideGeo.dispose();
      centerGeo.dispose();
    },
    [sideGeo, centerGeo],
  );

  return (
    <group position={[0, 0, MOSQUE.facadeZ - 0.56]}>
      <mesh castShadow receiveShadow geometry={sideGeo} position={[-22, 0, 0]}>
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.6} roughness={0.78} />
      </mesh>
      <mesh castShadow receiveShadow geometry={centerGeo} position={[0, 0, 0]}>
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.6} roughness={0.78} />
      </mesh>
      <mesh castShadow receiveShadow geometry={sideGeo} position={[22, 0, 0]}>
        <meshStandardMaterial color={WHITE_STONE} bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.6} roughness={0.78} />
      </mesh>
    </group>
  );
}

/**
 * Deep Walk-In Recessed Imam Mihrab Apse extending forward beyond the North
 * Qibla wall (`x = -2.7..+2.7, z = -26.0..-30.4`), featuring carved white-and-rosette
 * stucco walls, pointed-arch portal moulding, half-dome hood, glowing sconces,
 * woven emerald-gold Imam Sajjadah rug, brass gooseneck microphone stand, and
 * grand Qibla calligraphic frieze above.
 */
function ImamMihrabApse({
  plasterBump,
  interiorTileWall,
  sajjadahTex,
  mihrabIntensity,
  isNight,
}: {
  plasterBump: THREE.Texture;
  interiorTileWall: THREE.Texture;
  sajjadahTex: THREE.Texture;
  mihrabIntensity: number;
  isNight: boolean;
}) {
  const apse = MOSQUE.mihrabApse;
  const apseW = apse.maxX - apse.minX; // 5.4m
  const apseD = apse.maxZ - apse.minZ; // 4.4m
  const apseCenterZ = (apse.minZ + apse.maxZ) / 2; // -28.2

  const friezeTex = useMemo(() => createQiblaFriezeTexture(), []);
  const crestTex = useMemo(() => createAlcoveCalligraphyCrestTexture('اللَّه'), []);
  const apseTileBack = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(apseW / 3.6, 6.8 / 3.6);
    return t;
  }, [interiorTileWall, apseW]);
  const apseTileSide = useMemo(() => {
    const t = interiorTileWall.clone();
    t.needsUpdate = true;
    t.repeat.set(apseD / 3.6, 6.8 / 3.6);
    return t;
  }, [interiorTileWall, apseD]);

  // Sculpted outer ice-turquoise & inner white pointed-arch portal frame (opening 5.4m wide)
  const portalOuterGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(6.24, 4.95, 2.1, 0.34), {
        depth: 0.14,
        bevelEnabled: false,
        curveSegments: 24,
      }),
    [],
  );
  const portalInnerGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(5.58, 4.82, 1.88, 0.24), {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 24,
      }),
    [],
  );
  const innerCrestArchGeo = useMemo(
    () => new THREE.ShapeGeometry(createPointedArchShape(2.2, 3.05, 1.15), 22),
    [],
  );
  const innerCrestTrimGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(2.58, 3.16, 1.28, 0.18), {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 2,
        curveSegments: 22,
      }),
    [],
  );

  useEffect(
    () => () => {
      friezeTex.dispose();
      crestTex.dispose();
      apseTileBack.dispose();
      apseTileSide.dispose();
      portalOuterGeo.dispose();
      portalInnerGeo.dispose();
      innerCrestArchGeo.dispose();
      innerCrestTrimGeo.dispose();
    },
    [
      friezeTex,
      crestTex,
      apseTileBack,
      apseTileSide,
      portalOuterGeo,
      portalInnerGeo,
      innerCrestArchGeo,
      innerCrestTrimGeo,
    ],
  );

  return (
    <group>
      {/* Extended Honed White Marble Floor & Sanctuary Carpet inside the recessed cavity */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, apseCenterZ]}>
        <planeGeometry args={[apseW, apseD]} />
        <meshStandardMaterial color={SOFT_MARBLE} roughness={0.55} />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, apseCenterZ]}>
        <planeGeometry args={[apseW - 0.1, apseD - 0.1]} />
        <meshStandardMaterial color="#87bcc3" roughness={0.94} />
      </mesh>

      {/* Solid Exterior Shell Walls (back + left + right + exterior roof cap so zero sky leaks in) */}
      <mesh castShadow receiveShadow position={[0, 3.55, apse.minZ - 0.22]}>
        <boxGeometry args={[apseW + 0.9, 7.1, 0.45]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[apse.minX - 0.22, 3.55, apseCenterZ]}>
        <boxGeometry args={[0.45, 7.1, apseD + 0.4]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[apse.maxX + 0.22, 3.55, apseCenterZ]}>
        <boxGeometry args={[0.45, 7.1, apseD + 0.4]} />
        <meshStandardMaterial color="#faf8f5" bumpMap={plasterBump} bumpScale={PLASTER_BUMP} roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 7.1, apseCenterZ - 0.1]}>
        <boxGeometry args={[apseW + 1.0, 0.35, apseD + 0.8]} />
        <meshStandardMaterial color={WHITE_STONE} roughness={0.82} />
      </mesh>

      {/* Inner Carved White-First Mosquegrapher Stucco Wall Linings */}
      <mesh receiveShadow position={[0, 3.4, apse.minZ + 0.015]}>
        <planeGeometry args={[apseW, 6.8]} />
        <meshStandardMaterial map={apseTileBack} roughness={0.86} />
      </mesh>
      <mesh receiveShadow position={[apse.minX + 0.015, 3.4, apseCenterZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[apseD, 6.8]} />
        <meshStandardMaterial map={apseTileSide} roughness={0.86} />
      </mesh>
      <mesh receiveShadow position={[apse.maxX - 0.015, 3.4, apseCenterZ]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[apseD, 6.8]} />
        <meshStandardMaterial map={apseTileSide} roughness={0.86} />
      </mesh>

      {/* Angled Chamfered Corner Piers inside the back corners */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          castShadow
          receiveShadow
          position={[side * 2.28, 3.4, apse.minZ + 0.42]}
          rotation={[0, side * (-Math.PI / 4), 0]}
        >
          <boxGeometry args={[1.1, 6.8, 0.25]} />
          <meshStandardMaterial color={WHITE_STONE} roughness={0.82} />
        </mesh>
      ))}

      {/* Muted-Turquoise Skirting Inside the Apse */}
      <mesh position={[0, 0.12, apse.minZ + 0.05]}>
        <boxGeometry args={[apseW, 0.24, 0.08]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.6} />
      </mesh>
      <mesh position={[apse.minX + 0.05, 0.12, apseCenterZ]}>
        <boxGeometry args={[0.08, 0.24, apseD]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.6} />
      </mesh>
      <mesh position={[apse.maxX - 0.05, 0.12, apseCenterZ]}>
        <boxGeometry args={[0.08, 0.24, apseD]} />
        <meshStandardMaterial color="#5aa2a8" roughness={0.6} />
      </mesh>

      {/* Sculpted Carved White & Antique-Gold Half-Dome Hood */}
      <mesh position={[0, 5.25, apse.minZ + 1.9]} rotation={[0, 0, 0]}>
        <sphereGeometry args={[2.72, 32, 18, Math.PI, Math.PI, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#f6efe5"
          emissive={isNight ? '#ffdfa8' : '#fff7eb'}
          emissiveIntensity={isNight ? 0.28 : 0.16}
          roughness={0.84}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 5.25, apse.minZ + 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.68, 0.08, 8, 32, Math.PI]} />
        <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.76} roughness={0.28} />
      </mesh>

      {/* Sculpted Pointed-Arch Walk-In Portal Moulding Framing the Opening */}
      <mesh receiveShadow geometry={portalOuterGeo} position={[0, 0, MOSQUE.northZ + 0.36]}>
        <meshStandardMaterial color="#cbe4e7" roughness={0.8} />
      </mesh>
      <mesh receiveShadow geometry={portalInnerGeo} position={[0, 0, MOSQUE.northZ + 0.42]}>
        <meshStandardMaterial color={WHITE_STONE} roughness={0.78} />
      </mesh>

      {/* Grand Deep-Teal & Gold Qibla Calligraphic Frieze Crowning the Mihrab Portal */}
      <mesh position={[0, 7.82, MOSQUE.northZ + 0.42]}>
        <planeGeometry args={[9.6, 1.38]} />
        <meshStandardMaterial map={friezeTex} roughness={0.45} metalness={0.08} />
      </mesh>

      {/* Illuminated Pointed-Arch Qibla Focal Crest on the Recessed Back Wall */}
      <group position={[0, 0.24, apse.minZ + 0.05]}>
        <mesh geometry={innerCrestArchGeo} position={[0, 0, 0.02]}>
          <meshStandardMaterial color="#0e4c4b" roughness={0.62} />
        </mesh>
        <mesh geometry={innerCrestTrimGeo} position={[0, 0, 0.03]}>
          <meshStandardMaterial color="#cbe4e7" roughness={0.78} />
        </mesh>
        {/* Antique-Gold Arch Crest Medallion (اللَّه) */}
        <mesh position={[0, 2.75, 0.08]}>
          <circleGeometry args={[0.72, 32]} />
          <meshStandardMaterial map={crestTex} transparent roughness={0.42} metalness={0.16} />
        </mesh>
      </group>

      {/* Two Glowing Antique-Brass Wall Sconce Lanterns Inside the Imam's Chamber */}
      {[-1.78, 1.78].map((sx) => (
        <group key={sx} position={[sx, 3.05, apse.minZ + 0.16]}>
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 0.12, 10]} />
            <meshStandardMaterial color="#8c672f" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.28, 0]}>
            <cylinderGeometry args={[0.12, 0.09, 0.12, 10]} />
            <meshStandardMaterial color="#8c672f" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.098, 0.098, 0.44, 10]} />
            <meshStandardMaterial
              color="#fff4d6"
              emissive="#ffcf78"
              emissiveIntensity={isNight ? 2.2 : 1.05}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Imam's Woven Emerald & Antique-Gold Sajjadah Prayer Rug */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, apse.minZ + 1.9]}>
        <planeGeometry args={[1.15, 2.1]} />
        <meshStandardMaterial map={sajjadahTex} roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Imam's Brushed-Brass & Dark-Walnut Gooseneck Microphone Stand */}
      <group position={[0.88, 0, apse.minZ + 1.1]}>
        <mesh castShadow receiveShadow position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.18, 0.21, 0.06, 18]} />
          <meshStandardMaterial color="#3c2618" roughness={0.48} />
        </mesh>
        <mesh castShadow position={[0, 0.62, 0]}>
          <cylinderGeometry args={[0.018, 0.022, 1.18, 10]} />
          <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.82} roughness={0.24} />
        </mesh>
        <mesh position={[0, 1.24, 0.11]} rotation={[0.92, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.012, 0.34, 8]} />
          <meshStandardMaterial color="#2a2d31" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.35, 0.26]}>
          <sphereGeometry args={[0.032, 12, 10]} />
          <meshStandardMaterial color="#1f2326" roughness={0.65} metalness={0.25} />
        </mesh>
      </group>

      {/* Warm Indirect Sanctuary Lighting Inside the Recessed Mihrab Territory */}
      <pointLight
        position={[0, 5.1, apseCenterZ]}
        intensity={isNight ? 28 : Math.max(10, mihrabIntensity * 1.15)}
        distance={14}
        decay={1.35}
        color={isNight ? '#ffdfa6' : '#fff5e4'}
      />
    </group>
  );
}

/**
 * Symmetrical Flanking Qibla Quran Bookshelf Trios framing the central walk-in
 * Imam Mihrab Apse:
 * - West Trio (center -7.25): المؤمن · السلام · القدوس
 * - East Trio (center +7.25): الرحمن · الرحيم · الملك
 * Every walnut bookshelf remains hoverable & clickable to summon the Noble Quran.
 */
function QiblaTripartiteSanctuary({
  plasterBump,
  bookshelfTexture,
  mihrabIntensity,
  isNight,
  onClickQuranShelf,
  onHoverHint,
}: {
  plasterBump: THREE.Texture;
  bookshelfTexture: THREE.Texture;
  mihrabIntensity: number;
  isNight: boolean;
  onClickQuranShelf?: (origin: [number, number, number], alcoveIndex: number) => void;
  onHoverHint?: (hint: string | null) => void;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  useEffect(
    () => () => {
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [onHoverHint],
  );

  const westCrests = useMemo(() => ['المؤمن', 'السلام', 'القدوس'], []);
  const eastCrests = useMemo(() => ['الرحمن', 'الرحيم', 'الملك'], []);
  const allCrestTextures = useMemo(
    () => [...westCrests, ...eastCrests].map((w) => createAlcoveCalligraphyCrestTexture(w)),
    [westCrests, eastCrests],
  );

  const alcoveOuterGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(2.08, 4.65, 1.14, 0.18), {
        depth: 0.06,
        bevelEnabled: false,
        curveSegments: 18,
      }),
    [],
  );
  const alcoveInnerGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(1.82, 4.5, 1.0, 0.12), {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
        curveSegments: 18,
      }),
    [],
  );
  const alcoveBackGeo = useMemo(
    () => new THREE.ShapeGeometry(createPointedArchShape(1.66, 4.4, 0.92), 18),
    [],
  );

  useEffect(
    () => () => {
      allCrestTextures.forEach((t) => t.dispose());
      alcoveOuterGeo.dispose();
      alcoveInnerGeo.dispose();
      alcoveBackGeo.dispose();
    },
    [allCrestTextures, alcoveOuterGeo, alcoveInnerGeo, alcoveBackGeo],
  );

  const trios: {
    id: string;
    centerX: number;
    offsets: number[];
    crestOffset: number;
  }[] = [
    { id: 'west', centerX: -7.25, offsets: [-2.12, 0, 2.12], crestOffset: 0 },
    { id: 'east', centerX: 7.25, offsets: [-2.12, 0, 2.12], crestOffset: 3 },
  ];

  return (
    <group position={[0, 0, MOSQUE.northZ + 0.36]}>
      {trios.map((trio) => (
        <group key={trio.id} position={[trio.centerX, 0, 0]}>
          {/* Outer Pale Ice-Turquoise Carved Plaster Surround */}
          <mesh receiveShadow position={[0, 3.62, 0.015]}>
            <boxGeometry args={[6.9, 6.76, 0.05]} />
            <meshStandardMaterial color="#d0e8eb" bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.6} roughness={0.82} />
          </mesh>
          {/* Crisp White Inner Perimeter Trim */}
          <mesh receiveShadow position={[0, 3.5, 0.048]}>
            <boxGeometry args={[6.52, 6.46, 0.036]} />
            <meshStandardMaterial color={WHITE_STONE} roughness={0.82} />
          </mesh>
          {/* Warm Blush-Ivory Focal Panel */}
          <mesh receiveShadow position={[0, 3.46, 0.072]}>
            <boxGeometry args={[6.28, 6.26, 0.032]} />
            <meshStandardMaterial color="#f4e3d4" bumpMap={plasterBump} bumpScale={PLASTER_BUMP * 0.5} roughness={0.88} />
          </mesh>

          {trio.offsets.map((ox, idx) => {
            const globalIdx = trio.crestOffset + idx;
            const key = `${trio.id}-${idx}`;
            const isHot = hoveredKey === key;
            const worldX = trio.centerX + ox;
            return (
              <group key={key} position={[ox, 0, 0.095]}>
                <mesh geometry={alcoveBackGeo} position={[0, 0.26, 0.008]}>
                  <meshStandardMaterial color="#f7ecdf" roughness={0.92} />
                </mesh>
                <mesh geometry={alcoveOuterGeo} position={[0, 0.26, 0.014]}>
                  <meshStandardMaterial color="#cbe4e7" roughness={0.8} />
                </mesh>
                <mesh geometry={alcoveInnerGeo} position={[0, 0.26, 0.03]}>
                  <meshStandardMaterial color={WHITE_STONE} roughness={0.82} />
                </mesh>

                {/* Gilded Calligraphy Arch-Crown Crest */}
                <mesh position={[0, 4.92, 0.07]}>
                  <circleGeometry args={[0.56, 28]} />
                  <meshStandardMaterial map={allCrestTextures[globalIdx]} transparent roughness={0.45} metalness={0.14} />
                </mesh>

                {/* 3D Recessed Walnut-Wood Quran Bookshelf (clickable!) */}
                <group
                  position={[0, 2.32, 0.055]}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredKey(key);
                    document.body.style.cursor = 'pointer';
                    onHoverHint?.('Click to open the Noble Quran on the stand');
                  }}
                  onPointerOut={() => {
                    setHoveredKey((cur) => (cur === key ? null : cur));
                    document.body.style.cursor = 'auto';
                    onHoverHint?.(null);
                  }}
                  onClick={(e) => {
                    if (e.delta > 6) return;
                    e.stopPropagation();
                    onHoverHint?.(null);
                    onClickQuranShelf?.([worldX, 2.55, MOSQUE.northZ + 0.65], idx);
                  }}
                >
                  <mesh receiveShadow position={[0, 0, 0]}>
                    <planeGeometry args={[1.42, 3.16]} />
                    <meshStandardMaterial
                      map={bookshelfTexture}
                      roughness={0.78}
                      emissive={isHot ? '#2a6f6b' : '#000000'}
                      emissiveIntensity={isHot ? 0.24 : 0}
                    />
                  </mesh>
                  <mesh position={[0.06, 0.02, isHot ? 0.13 : 0.06]}>
                    <boxGeometry args={[0.09, 0.42, 0.2]} />
                    <meshStandardMaterial
                      color="#0e4c4b"
                      emissive="#c99e44"
                      emissiveIntensity={isHot ? 0.45 : 0.05}
                      roughness={0.45}
                      metalness={0.22}
                    />
                  </mesh>
                  {/* Walnut Frame */}
                  <mesh castShadow receiveShadow position={[0, 1.62, 0.09]}>
                    <boxGeometry args={[1.56, 0.09, 0.2]} />
                    <meshStandardMaterial color="#6e4624" roughness={0.62} emissive="#c99e44" emissiveIntensity={isHot ? 0.32 : 0} />
                  </mesh>
                  <mesh castShadow receiveShadow position={[0, -1.62, 0.09]}>
                    <boxGeometry args={[1.56, 0.09, 0.2]} />
                    <meshStandardMaterial color="#6e4624" roughness={0.62} emissive="#c99e44" emissiveIntensity={isHot ? 0.32 : 0} />
                  </mesh>
                  <mesh castShadow receiveShadow position={[-0.74, 0, 0.09]}>
                    <boxGeometry args={[0.09, 3.33, 0.2]} />
                    <meshStandardMaterial color="#6e4624" roughness={0.62} emissive="#c99e44" emissiveIntensity={isHot ? 0.32 : 0} />
                  </mesh>
                  <mesh castShadow receiveShadow position={[0.74, 0, 0.09]}>
                    <boxGeometry args={[0.09, 3.33, 0.2]} />
                    <meshStandardMaterial color="#6e4624" roughness={0.62} emissive="#c99e44" emissiveIntensity={isHot ? 0.32 : 0} />
                  </mesh>
                  {/* Interior Shelves */}
                  <mesh castShadow receiveShadow position={[0, 0.54, 0.08]}>
                    <boxGeometry args={[1.4, 0.065, 0.18]} />
                    <meshStandardMaterial color="#7d502a" roughness={0.6} />
                  </mesh>
                  <mesh castShadow receiveShadow position={[0, -0.54, 0.08]}>
                    <boxGeometry args={[1.4, 0.065, 0.18]} />
                    <meshStandardMaterial color="#7d502a" roughness={0.6} />
                  </mesh>
                </group>
              </group>
            );
          })}
        </group>
      ))}

      {/* Soft Warm Accent Wash Across Both Flanking Quran Trios */}
      <pointLight
        position={[0, 6.2, 3.2]}
        intensity={mihrabIntensity * 0.9}
        distance={26}
        color={isNight ? '#ffebc8' : '#fffaf2'}
      />
    </group>
  );
}
