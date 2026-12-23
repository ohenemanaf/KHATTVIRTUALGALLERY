import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ArtworkV1 } from '../contracts/artwork';
import { MOSQUE } from '../data/halls';
import { ArtworkFrame } from './ArtworkFrame';
import {
  createIslamicStainedWindowTexture,
  createMarbleTexture,
  createMosqueInteriorTileWallTexture,
  createSanctuaryCarpetTexture,
  createWallRosetteFriezeTexture,
} from './materials';
import {
  ROTUNDA_DOOR_HALF_W,
  ROTUNDA_DOOR_HEIGHT,
  ROTUNDA_NORTH_DOOR_Z,
  ROTUNDA_SOUTH_DOOR_Z,
  ROTUNDA_WORLD_ARC,
  getEmbeddedRotundaArtworkPlacements,
  sampleEmbeddedRotunda,
} from './rotundaWorldMath';

interface EmbeddedCircularRotundaProps {
  artworks: ArtworkV1[];
  heritageArtworks?: ArtworkV1[];
  isNight: boolean;
  skyColor: string;
  onSelectArtwork: (artwork: ArtworkV1, worldPos: [number, number, number], rotationY: number) => void;
  onHoverHint?: (hint: string | null) => void;
}

const WHITE_MARBLE = '#f8f8f5';
const GOLD_TRIM = '#c9a148';
const SKIRTING_TEAL = '#5aa2a8';
const DADO_ICE = '#dcedef';
const SEGMENTS = 64;
const CARPET_HALF_W = 1.62;
const GOLD_STRIP_W = 0.08;

function buildRibbon(
  lateralA: number,
  yModeA: 'fixed' | 'heightOffset',
  yValA: number,
  lateralB: number,
  yModeB: 'fixed' | 'heightOffset',
  yValB: number,
  uRepeat: number,
  vRepeat: number,
  latMode: 'norm' | 'meters' = 'norm',
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const s = t * ROTUNDA_WORLD_ARC;
    const base = sampleEmbeddedRotunda(s, 0, 0);
    const nA = latMode === 'norm' ? lateralA : lateralA / base.hw;
    const nB = latMode === 'norm' ? lateralB : lateralB / base.hw;
    const pA = sampleEmbeddedRotunda(s, nA, 0);
    const pB = sampleEmbeddedRotunda(s, nB, 0);
    const yA = yModeA === 'fixed' ? yValA : pA.height + yValA;
    const yB = yModeB === 'fixed' ? yValB : pB.height + yValB;

    positions.push(pA.position[0], yA, pA.position[2], pB.position[0], yB, pB.position[2]);
    uvs.push(t * uRepeat, 0, t * uRepeat, vRepeat);

    if (i < SEGMENTS) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Live curving Circular Exhibition Rotunda physically embedded in the SAME
 * Three.js world as the Grand Mosque, joined flush to the Mosque's East wall
 * at both the South-East entry doorway (z = +14.8) and North-East return
 * doorway (z = -20.2). Visitors standing in the Mosque see straight through
 * into the live curving artworks, carpet, windows, oculi, and spinning fans.
 */
export function EmbeddedCircularRotunda({
  artworks,
  heritageArtworks = [],
  isNight,
  skyColor,
  onSelectArtwork,
  onHoverHint,
}: EmbeddedCircularRotundaProps) {
  const fanRefs = useRef<(THREE.Group | null)[]>([]);

  const textures = useMemo(() => {
    const marble = createMarbleTexture(WHITE_MARBLE, '#d0d0ca');
    marble.wrapS = THREE.RepeatWrapping;
    marble.wrapT = THREE.RepeatWrapping;
    const carpet = createSanctuaryCarpetTexture();
    carpet.wrapS = THREE.RepeatWrapping;
    carpet.wrapT = THREE.RepeatWrapping;
    const tileWall = createMosqueInteriorTileWallTexture();
    tileWall.wrapS = THREE.RepeatWrapping;
    tileWall.wrapT = THREE.RepeatWrapping;
    const frieze = createWallRosetteFriezeTexture();
    frieze.wrapS = THREE.RepeatWrapping;
    frieze.wrapT = THREE.ClampToEdgeWrapping;
    const stainedWindow = createIslamicStainedWindowTexture();
    return { marble, carpet, tileWall, frieze, stainedWindow };
  }, []);

  const geos = useMemo(() => {
    return {
      floor: buildRibbon(-1.0, 'fixed', 0.004, 1.0, 'fixed', 0.004, ROTUNDA_WORLD_ARC / 4.8, 2.2),
      carpet: buildRibbon(-CARPET_HALF_W, 'fixed', 0.016, CARPET_HALF_W, 'fixed', 0.016, ROTUNDA_WORLD_ARC / 4.2, 1, 'meters'),
      goldL: buildRibbon(-(CARPET_HALF_W + GOLD_STRIP_W), 'fixed', 0.019, -CARPET_HALF_W, 'fixed', 0.019, 1, 1, 'meters'),
      goldR: buildRibbon(CARPET_HALF_W, 'fixed', 0.019, CARPET_HALF_W + GOLD_STRIP_W, 'fixed', 0.019, 1, 1, 'meters'),
      wallL: buildRibbon(-1.0, 'fixed', 0, -1.0, 'heightOffset', 0, ROTUNDA_WORLD_ARC / 3.8, 2.2),
      wallR: buildRibbon(1.0, 'fixed', 0, 1.0, 'heightOffset', 0, ROTUNDA_WORLD_ARC / 3.8, 2.2),
      skirtL: buildRibbon(-0.992, 'fixed', 0, -0.992, 'fixed', 0.24, 1, 1),
      skirtR: buildRibbon(0.992, 'fixed', 0, 0.992, 'fixed', 0.24, 1, 1),
      dadoL: buildRibbon(-0.995, 'fixed', 0.24, -0.995, 'fixed', 1.18, 1, 1),
      dadoR: buildRibbon(0.995, 'fixed', 0.24, 0.995, 'fixed', 1.18, 1, 1),
      friezeL: buildRibbon(-0.993, 'heightOffset', -1.15, -0.993, 'heightOffset', -0.2, ROTUNDA_WORLD_ARC / 4.2, 1),
      friezeR: buildRibbon(0.993, 'heightOffset', -1.15, 0.993, 'heightOffset', -0.2, ROTUNDA_WORLD_ARC / 4.2, 1),
      ceiling: buildRibbon(-1.0, 'heightOffset', 0, 1.0, 'heightOffset', 0, 1, 1),
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(textures).forEach((t) => t.dispose());
      Object.values(geos).forEach((g) => g.dispose());
    },
    [textures, geos],
  );

  // 5 sky-lit circular oculi with glowing LED halo rings & spinning fans
  const baySamples = useMemo(() => {
    const sStart = 8.0;
    const sEnd = ROTUNDA_WORLD_ARC - 8.0;
    return [0, 1, 2, 3, 4].map((i) => {
      const s = sStart + (i / 4) * (sEnd - sStart);
      return sampleEmbeddedRotunda(s, 0, 0);
    });
  }, []);

  // Pair 7 woven Arabic–English works on the Left wall with 7 highlight CC0 Islamic Art masterpieces on the Right wall
  const rotundaDisplay = useMemo(() => {
    const woven = artworks.slice(0, 7);
    if (heritageArtworks.length === 0) return artworks;
    const highlightIndices = [0, 4, 5, 12, 13, 23, 44];
    const heritage = highlightIndices
      .map((i) => heritageArtworks[i])
      .filter((x): x is ArtworkV1 => Boolean(x));
    const fallback = heritage.length > 0 ? heritage : heritageArtworks.slice(0, 7);
    const mixed: ArtworkV1[] = [];
    const maxLen = Math.max(woven.length, fallback.length);
    for (let i = 0; i < maxLen; i++) {
      if (woven[i]) mixed.push(woven[i]);
      if (fallback[i]) mixed.push(fallback[i]);
    }
    return mixed;
  }, [artworks, heritageArtworks]);

  // Outer curved-wall Mashrabiya lancet windows dynamically centered between actual artwork pairs
  const windowSamples = useMemo(() => {
    const sStart = 8.0;
    const sEnd = ROTUNDA_WORLD_ARC - 8.0;
    const pairCount = Math.max(1, Math.ceil(rotundaDisplay.length / 2));
    if (pairCount < 2) return [];
    const step = (sEnd - sStart) / (pairCount - 1);
    const outerChord = step * (22.1 / 17.5);
    // Only place windows when the outer wall pier clears the 5.22m artwork arch width + window frame
    if (outerChord < 6.8) return [];
    return Array.from({ length: pairCount - 1 }, (_, i) => {
      const s = sStart + (i + 0.5) * step;
      return sampleEmbeddedRotunda(s, 0.96, 4.35);
    });
  }, [rotundaDisplay.length]);

  const placements = useMemo(() => getEmbeddedRotundaArtworkPlacements(rotundaDisplay.length), [rotundaDisplay.length]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    fanRefs.current.forEach((fan, idx) => {
      if (fan) fan.rotation.y += dt * (0.85 + (idx % 2) * 0.1);
    });
  });

  // Doorway junction bridges ensuring zero hairline gap across Mosque East wall thickness (x = 25.65..26.35)
  const doorwayZs = [ROTUNDA_SOUTH_DOOR_Z, ROTUNDA_NORTH_DOOR_Z];
  const bridgeX = MOSQUE.halfW - 0.15;

  return (
    <group>
      {/* Continuous Curved Floor, Carpet & Gold Runners */}
      <mesh receiveShadow geometry={geos.floor}>
        <meshStandardMaterial map={textures.marble} color={WHITE_MARBLE} roughness={0.48} metalness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh receiveShadow geometry={geos.carpet}>
        <meshStandardMaterial map={textures.carpet} roughness={0.94} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.goldL}>
        <meshStandardMaterial color={GOLD_TRIM} metalness={0.78} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.goldR}>
        <meshStandardMaterial color={GOLD_TRIM} metalness={0.78} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>

      {/* Curved White-First Mosquegrapher Stucco Walls, Skirting, Dado & Frieze */}
      <mesh receiveShadow geometry={geos.wallL}>
        <meshStandardMaterial map={textures.tileWall} roughness={0.86} side={THREE.DoubleSide} />
      </mesh>
      <mesh receiveShadow geometry={geos.wallR}>
        <meshStandardMaterial map={textures.tileWall} roughness={0.86} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.skirtL}>
        <meshStandardMaterial color={SKIRTING_TEAL} roughness={0.62} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.skirtR}>
        <meshStandardMaterial color={SKIRTING_TEAL} roughness={0.62} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.dadoL}>
        <meshStandardMaterial color={DADO_ICE} roughness={0.82} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.dadoR}>
        <meshStandardMaterial color={DADO_ICE} roughness={0.82} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.friezeL}>
        <meshStandardMaterial map={textures.frieze} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.friezeR}>
        <meshStandardMaterial map={textures.frieze} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* Continuous Curved Ceiling */}
      <mesh geometry={geos.ceiling}>
        <meshStandardMaterial
          color="#fbfaf7"
          emissive="#ffffff"
          emissiveIntensity={isNight ? 0.04 : 0.14}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Seamless Doorway Junction Bridges Through Mosque East Wall Thickness */}
      {doorwayZs.map((dz) => (
        <group key={dz}>
          <mesh receiveShadow position={[bridgeX, 0.004, dz]}>
            <boxGeometry args={[0.9, 0.01, ROTUNDA_DOOR_HALF_W * 2]} />
            <meshStandardMaterial map={textures.marble} color={WHITE_MARBLE} roughness={0.48} metalness={0.08} />
          </mesh>
          <mesh receiveShadow position={[bridgeX, 0.016, dz]}>
            <boxGeometry args={[0.9, 0.006, CARPET_HALF_W * 2]} />
            <meshStandardMaterial map={textures.carpet} roughness={0.94} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[bridgeX, 0.019, dz + side * (CARPET_HALF_W + GOLD_STRIP_W / 2)]}>
              <boxGeometry args={[0.9, 0.004, GOLD_STRIP_W]} />
              <meshStandardMaterial color={GOLD_TRIM} metalness={0.78} roughness={0.28} />
            </mesh>
          ))}
          <mesh position={[bridgeX, ROTUNDA_DOOR_HEIGHT + 0.02, dz]}>
            <boxGeometry args={[0.9, 0.08, ROTUNDA_DOOR_HALF_W * 2 + 0.12]} />
            <meshStandardMaterial color="#faf8f5" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* 5 Sky-Lit Circular Oculi, Glowing White LED Halo Rings & Spinning Fans */}
      {baySamples.map((sample, idx) => (
        <group key={idx} position={[sample.position[0], sample.height - 0.06, sample.position[2]]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.55, 24]} />
            <meshStandardMaterial
              color={skyColor}
              emissive={skyColor}
              emissiveIntensity={isNight ? 0.14 : 0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, -0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.4, 0.06, 8, 28]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#fff8e8"
              emissiveIntensity={isNight ? 1.7 : 0.9}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, -0.92, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 1.8, 8]} />
            <meshStandardMaterial color="#d4d8de" metalness={0.45} roughness={0.35} />
          </mesh>
          <group
            ref={(el) => {
              fanRefs.current[idx] = el;
            }}
            position={[0, -1.8, 0]}
          >
            <mesh>
              <cylinderGeometry args={[0.2, 0.18, 0.12, 14]} />
              <meshStandardMaterial color={WHITE_MARBLE} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.065, 0]}>
              <cylinderGeometry args={[0.205, 0.205, 0.02, 14]} />
              <meshStandardMaterial color={GOLD_TRIM} metalness={0.78} roughness={0.25} />
            </mesh>
            {[0, 1, 2, 3].map((b) => (
              <group key={b} rotation={[0, (b * Math.PI) / 2, 0]}>
                <mesh position={[0.64, 0, 0]} rotation={[0.1, 0, 0]}>
                  <boxGeometry args={[1.0, 0.016, 0.14]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.42} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Night-only warm illumination visible straight through Mosque doorways (day uses IBL + sun) */}
          {isNight && (idx === 1 || idx === 3) && (
            <pointLight
              position={[0, -2.5, 0]}
              intensity={22}
              distance={26}
              decay={1.4}
              color="#ffe3b5"
            />
          )}
        </group>
      ))}

      {/* 4 Framed Luminous Mashrabiya Stained-Glass Lancet Windows in Clean Outer-Wall Inter-Bay Piers */}
      {windowSamples.map((ws, idx) => (
        <group key={idx} position={ws.position} rotation={[0, ws.theta + Math.PI, 0]}>
          <mesh position={[0, 0, -0.05]}>
            <boxGeometry args={[1.02, 2.75, 0.14]} />
            <meshStandardMaterial color={WHITE_MARBLE} roughness={0.78} />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[0.8, 2.46]} />
            <meshStandardMaterial
              map={textures.stainedWindow}
              emissiveMap={textures.stainedWindow}
              emissive={isNight ? '#ffdfa0' : '#dcf4fc'}
              emissiveIntensity={isNight ? 0.72 : 0.88}
              roughness={0.26}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -1.4, 0.02]}>
            <boxGeometry args={[1.14, 0.07, 0.18]} />
            <meshStandardMaterial color={GOLD_TRIM} metalness={0.74} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Live Paired Artworks (Woven Calligraphy Left + CC0 Islamic Heritage Right) */}
      {rotundaDisplay.map((artwork, i) => {
        const placement = placements[i];
        if (!placement) return null;
        return (
          <ArtworkFrame
            key={`rotunda-${artwork.id}`}
            artwork={artwork}
            position={placement.pos}
            rotationY={placement.rotY}
            onSelect={onSelectArtwork}
            onHoverHint={onHoverHint}
          />
        );
      })}
    </group>
  );
}
