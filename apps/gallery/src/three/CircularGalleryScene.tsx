import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { ArtworkV1 } from '../contracts/artwork';
import { LIGHTING_PRESETS, type TimeOfDay } from './lightingPresets';
import {
  createIslamicStainedWindowTexture,
  createMarbleTexture,
  createMosqueInteriorTileWallTexture,
  createSanctuaryCarpetTexture,
  createWallRosetteFriezeTexture,
} from './materials';
import { ArtworkFrame } from './ArtworkFrame';
import type { MobileMoveInput } from './PlayerController';
import {
  ROTUNDA_BAY_ARC,
  ROTUNDA_ENTRY_PAD,
  ROTUNDA_HALF_WIDTH,
  ROTUNDA_WALL_HEIGHT,
  computeCircularLayout,
  getArtworkCircularPlacement,
  getVisiblePairRange,
  sampleRotundaPoint,
  type CircularLayout,
} from './circularGalleryMath';
import { dampValue, normalizeWheelDelta } from './scrollPhysics';

export interface RotundaStatus {
  percent: number;
  currentPair: number;
  totalPairs: number;
  leftCount: number;
  rightCount: number;
  currentS: number;
  totalArc: number;
  usesHelix: boolean;
}

interface CircularGallerySceneProps {
  artworks: ArtworkV1[];
  timeOfDay: TimeOfDay;
  mobileInput: MobileMoveInput;
  jumpToS: { s: number; seq: number } | null;
  initialEdge?: 'east' | 'west';
  onReenterMosque?: (exitSide: 'east' | 'west') => void;
  onSelectArtwork: (artwork: ArtworkV1) => void;
  onHoverHint?: (hint: string | null) => void;
  onStatusChange?: (status: RotundaStatus) => void;
  suspendKeyboard?: boolean;
}

const EYE_HEIGHT = 1.75;
const WHITE_MARBLE = '#f8f8f5';
const GOLD_TRIM = '#c9a148';
const SKIRTING_TEAL = '#5aa2a8';
const DADO_ICE = '#dcedef';
const EMERALD = '#0e4c4b';

function buildRibbonGeometry(
  layout: CircularLayout,
  s0: number,
  s1: number,
  latA: number,
  yA: number,
  latB: number,
  yB: number,
  segments = 6,
  uRepeat = 1,
  vRepeat = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const s = s0 + (s1 - s0) * t;
    const pA = sampleRotundaPoint(s, layout, latA, yA).position;
    const pB = sampleRotundaPoint(s, layout, latB, yB).position;
    positions.push(pA[0], pA[1], pA[2], pB[0], pB[1], pB[2]);
    uvs.push(t * uRepeat, 0, t * uRepeat, vRepeat);
    if (i < segments) {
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

function createRotundaSignTexture(arabicTitle: string, englishTitle: string): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = EMERALD;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(245, 222, 160, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#f8e3a3';
  ctx.font = '400 84px Amiri, "KFGQPC Uthmanic", serif';
  ctx.fillText(arabicTitle, w / 2, 102);

  ctx.direction = 'ltr';
  ctx.fillStyle = '#d8ecea';
  ctx.font = '600 26px Inter, system-ui, sans-serif';
  ctx.fillText(englishTitle, w / 2, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface RotundaSharedTextures {
  marble: THREE.CanvasTexture;
  carpet: THREE.CanvasTexture;
  tileWall: THREE.CanvasTexture;
  frieze: THREE.CanvasTexture;
  stainedWindow: THREE.CanvasTexture;
  entrySign: THREE.CanvasTexture;
  endSign: THREE.CanvasTexture;
}

/** Single curved structural bay spanning `[s0, s1]` along the circular/helical rotunda. */
function RotundaBaySegment({
  layout,
  s0,
  s1,
  textures,
  skyColor,
  isNight,
  showArchRib,
}: {
  layout: CircularLayout;
  s0: number;
  s1: number;
  textures: RotundaSharedTextures;
  skyColor: string;
  isNight: boolean;
  showArchRib: boolean;
}) {
  const hw = ROTUNDA_HALF_WIDTH;
  const wh = ROTUNDA_WALL_HEIGHT;
  const bayLen = s1 - s0;
  const fanRef = useRef<THREE.Group>(null);

  const geos = useMemo(() => {
    const floor = buildRibbonGeometry(layout, s0, s1, -hw, 0, hw, 0, 5, bayLen / 5, 2.2);
    const carpet = buildRibbonGeometry(layout, s0, s1, -2.6, 0.015, 2.6, 0.015, 5, bayLen / 4.2, 1);
    const goldL = buildRibbonGeometry(layout, s0, s1, -2.72, 0.018, -2.62, 0.018, 5, 1, 1);
    const goldR = buildRibbonGeometry(layout, s0, s1, 2.62, 0.018, 2.72, 0.018, 5, 1, 1);

    const wallL = buildRibbonGeometry(layout, s0, s1, -hw, 0, -hw, wh, 5, bayLen / 3.8, wh / 3.8);
    const wallR = buildRibbonGeometry(layout, s0, s1, hw, 0, hw, wh, 5, bayLen / 3.8, wh / 3.8);

    const skirtL = buildRibbonGeometry(layout, s0, s1, -hw + 0.04, 0, -hw + 0.04, 0.24, 5, 1, 1);
    const skirtR = buildRibbonGeometry(layout, s0, s1, hw - 0.04, 0, hw - 0.04, 0.24, 5, 1, 1);

    const dadoL = buildRibbonGeometry(layout, s0, s1, -hw + 0.02, 0.24, -hw + 0.02, 1.18, 5, 1, 1);
    const dadoR = buildRibbonGeometry(layout, s0, s1, hw - 0.02, 0.24, hw - 0.02, 1.18, 5, 1, 1);

    const friezeL = buildRibbonGeometry(layout, s0, s1, -hw + 0.03, 7.15, -hw + 0.03, 8.12, 5, bayLen / 4.2, 1);
    const friezeR = buildRibbonGeometry(layout, s0, s1, hw - 0.03, 7.15, hw - 0.03, 8.12, 5, bayLen / 4.2, 1);

    const ceiling = buildRibbonGeometry(layout, s0, s1, -hw, wh, hw, wh, 5, 1, 1);

    return {
      floor,
      carpet,
      goldL,
      goldR,
      wallL,
      wallR,
      skirtL,
      skirtR,
      dadoL,
      dadoR,
      friezeL,
      friezeR,
      ceiling,
    };
  }, [layout, s0, s1, hw, wh, bayLen]);

  useEffect(
    () => () => {
      Object.values(geos).forEach((g) => g.dispose());
    },
    [geos],
  );

  const midSample = useMemo(() => sampleRotundaPoint((s0 + s1) / 2, layout, 0, 0), [layout, s0, s1]);
  const ribSample = useMemo(() => sampleRotundaPoint(s0, layout, 0, 0), [layout, s0]);

  useFrame((_, delta) => {
    if (fanRef.current) {
      fanRef.current.rotation.y += Math.min(delta, 0.05) * 0.9;
    }
  });

  return (
    <group>
      <mesh receiveShadow geometry={geos.floor}>
        <meshStandardMaterial map={textures.marble} color={WHITE_MARBLE} roughness={0.5} metalness={0.08} side={THREE.DoubleSide} />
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

      {/* Curved White-First Mosquegrapher Stucco Walls */}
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
      <mesh geometry={geos.ceiling}>
        <meshStandardMaterial color="#fbfaf7" emissive="#ffffff" emissiveIntensity={isNight ? 0.04 : 0.14} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>

      {/* Central Sky-Lit Oculus, Glowing White LED Halo Ring & Sleek Spinning Ceiling Fan */}
      <group position={[midSample.position[0], midSample.elevation + wh - 0.06, midSample.position[2]]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.65, 24]} />
          <meshStandardMaterial
            color={skyColor}
            emissive={skyColor}
            emissiveIntensity={isNight ? 0.14 : 0.85}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.48, 0.065, 8, 32]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#fff8e8"
            emissiveIntensity={isNight ? 1.65 : 0.9}
            roughness={0.22}
          />
        </mesh>
        {/* Subtle Downrod & Spinning 4-Blade Fan */}
        <mesh position={[0, -0.95, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 1.85, 8]} />
          <meshStandardMaterial color="#d4d8de" metalness={0.45} roughness={0.35} />
        </mesh>
        <group ref={fanRef} position={[0, -1.85, 0]}>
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
      </group>

      {/* Transverse Structural White & Antique-Gold Arch Rib + Flanking Wall Sconces */}
      {showArchRib && (
        <group position={ribSample.position} rotation={[0, ribSample.headingYaw, 0]}>
          <mesh position={[-hw + 0.18, wh / 2, 0]}>
            <boxGeometry args={[0.36, wh, 0.38]} />
            <meshStandardMaterial color={WHITE_MARBLE} roughness={0.78} />
          </mesh>
          <mesh position={[hw - 0.18, wh / 2, 0]}>
            <boxGeometry args={[0.36, wh, 0.38]} />
            <meshStandardMaterial color={WHITE_MARBLE} roughness={0.78} />
          </mesh>
          <mesh position={[0, wh - 0.24, 0]}>
            <boxGeometry args={[hw * 2, 0.44, 0.4]} />
            <meshStandardMaterial color={WHITE_MARBLE} roughness={0.78} />
          </mesh>
          {/* Thin Antique-Gold Inner Rib Fillet */}
          <mesh position={[0, wh - 0.48, 0]}>
            <boxGeometry args={[hw * 2 - 0.72, 0.05, 0.42]} />
            <meshStandardMaterial color={GOLD_TRIM} metalness={0.78} roughness={0.26} />
          </mesh>
          {/* Two Glowing Antique-Brass Wall Sconces on the Rib Piers */}
          {[-hw + 0.42, hw - 0.42].map((sx) => (
            <group key={sx} position={[sx, 4.35, 0]}>
              <mesh position={[0, 0.24, 0]}>
                <cylinderGeometry args={[0.08, 0.11, 0.1, 10]} />
                <meshStandardMaterial color="#8c672f" metalness={0.78} roughness={0.28} />
              </mesh>
              <mesh position={[0, -0.24, 0]}>
                <cylinderGeometry args={[0.11, 0.08, 0.1, 10]} />
                <meshStandardMaterial color="#8c672f" metalness={0.78} roughness={0.28} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.088, 0.088, 0.38, 10]} />
                <meshStandardMaterial
                  color="#fff4d6"
                  emissive="#ffcf78"
                  emissiveIntensity={isNight ? 2.2 : 0.9}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Framed Islamic Mashrabiya Stained-Glass Lancet Windows in Clean Inter-Bay Piers */}
      {showArchRib && (
        <group
          position={[midSample.position[0], midSample.elevation + 4.45, midSample.position[2]]}
          rotation={[0, midSample.theta + Math.PI, 0]}
        >
          {[-3.12, 3.12].map((wx) => (
            <group key={wx} position={[wx, 0, -hw + 0.28]}>
              {/* White Carved Stone Window Surround */}
              <mesh position={[0, 0, -0.04]}>
                <boxGeometry args={[0.82, 2.52, 0.14]} />
                <meshStandardMaterial color={WHITE_MARBLE} roughness={0.78} />
              </mesh>
              {/* Luminous Stained-Glass Mashrabiya Pane */}
              <mesh position={[0, 0, 0.036]}>
                <planeGeometry args={[0.64, 2.28]} />
                <meshStandardMaterial
                  map={textures.stainedWindow}
                  emissiveMap={textures.stainedWindow}
                  emissive={isNight ? '#ffdfa0' : '#dcf4fc'}
                  emissiveIntensity={isNight ? 0.68 : 0.85}
                  roughness={0.26}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {/* Subtle Gold Sill */}
              <mesh position={[0, -1.28, 0.02]}>
                <boxGeometry args={[0.92, 0.06, 0.18]} />
                <meshStandardMaterial color={GOLD_TRIM} metalness={0.72} roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

/** Curved entry & end-cap walls connecting back to the East/West Mosque portals. */
function RotundaEndWall({
  layout,
  s,
  faceForward,
  texture,
  isNight,
  onClickPortal,
}: {
  layout: CircularLayout;
  s: number;
  faceForward: boolean;
  texture: THREE.CanvasTexture;
  isNight: boolean;
  onClickPortal?: () => void;
}) {
  const sample = useMemo(() => sampleRotundaPoint(s, layout, 0, 0), [layout, s]);
  const yaw = faceForward ? sample.headingYaw + Math.PI : sample.headingYaw;
  const hw = ROTUNDA_HALF_WIDTH;
  const wh = ROTUNDA_WALL_HEIGHT;

  return (
    <group
      position={sample.position}
      rotation={[0, yaw, 0]}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        onClickPortal?.();
      }}
    >
      <mesh receiveShadow position={[0, wh / 2, 0]}>
        <boxGeometry args={[hw * 2 + 0.4, wh + 0.2, 0.4]} />
        <meshStandardMaterial color={WHITE_MARBLE} roughness={0.84} />
      </mesh>
      <mesh position={[0, wh * 0.56, 0.24]}>
        <planeGeometry args={[6.8, 1.7]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.45}
          metalness={0.08}
          emissive={isNight ? '#0e4c4b' : '#000000'}
          emissiveIntensity={isNight ? 0.35 : 0}
        />
      </mesh>
      <mesh position={[0, 0.12, 0.22]}>
        <boxGeometry args={[hw * 2, 0.24, 0.08]} />
        <meshStandardMaterial color={SKIRTING_TEAL} roughness={0.62} />
      </mesh>
    </group>
  );
}

function CircularCameraController({
  layout,
  mobileInput,
  jumpToS,
  focusTarget,
  initialEdge = 'east',
  isNight,
  onClearFocus,
  onPairWindowChange,
  onReportStatus,
  onReenterMosque,
  suspendKeyboard,
}: {
  layout: CircularLayout;
  mobileInput: MobileMoveInput;
  jumpToS: { s: number; seq: number } | null;
  focusTarget: { arcS: number; yawOffset: number; seq: number } | null;
  initialEdge?: 'east' | 'west';
  isNight: boolean;
  onClearFocus: () => void;
  onPairWindowChange: (range: [number, number]) => void;
  onReportStatus: (s: number) => void;
  onReenterMosque?: (exitSide: 'east' | 'west') => void;
  suspendKeyboard: boolean;
}) {
  const { camera, gl } = useThree();
  const minS = 1.2;
  const maxS = Math.max(minS + 2, layout.totalArc - 2.2);

  const arcS = useRef(initialEdge === 'west' ? maxS - 1.4 : 2.8);
  const scrollVel = useRef(0);
  const targetS = useRef<number | null>(null);
  const yawOffset = useRef(initialEdge === 'west' ? Math.PI : 0);
  const targetYawOffset = useRef<number | null>(null);
  const pitch = useRef(0);
  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const keys = useRef<Record<string, boolean>>({});
  const lastRange = useRef<string>('');
  const lastReportedS = useRef(-1);
  const cooldownRef = useRef(1.4);
  const exitFiredRef = useRef(false);
  const nightLightRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    if (!jumpToS) return;
    targetS.current = Math.max(minS, Math.min(maxS, jumpToS.s));
    targetYawOffset.current = 0;
    scrollVel.current = 0;
  }, [jumpToS, minS, maxS]);

  useEffect(() => {
    if (!focusTarget) return;
    targetS.current = Math.max(minS, Math.min(maxS, focusTarget.arcS));
    targetYawOffset.current = focusTarget.yawOffset;
    scrollVel.current = 0;
  }, [focusTarget, minS, maxS]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (suspendKeyboard) return;
      if (['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        targetS.current = null;
        targetYawOffset.current = null;
        onClearFocus();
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
      targetYawOffset.current = null;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging.current) return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      yawOffset.current -= dx * 0.0036;
      pitch.current = Math.max(-0.75, Math.min(0.75, pitch.current - dy * 0.0032));
    };
    const onPointerUp = () => {
      isDragging.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetS.current = null;
      targetYawOffset.current = null;
      onClearFocus();
      const dy = normalizeWheelDelta(e.deltaY, e.deltaMode);
      scrollVel.current = Math.max(-18, Math.min(18, scrollVel.current + dy * 0.048));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl.domElement, onClearFocus, suspendKeyboard]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (mobileInput.lookDeltaX !== 0 || mobileInput.lookDeltaY !== 0) {
      yawOffset.current -= mobileInput.lookDeltaX * 0.004;
      pitch.current = Math.max(-0.75, Math.min(0.75, pitch.current - mobileInput.lookDeltaY * 0.004));
    }

    let fwd = 0;
    if (keys.current['KeyW'] || keys.current['ArrowUp']) fwd += 1;
    if (keys.current['KeyS'] || keys.current['ArrowDown']) fwd -= 1;
    fwd += mobileInput.forward;

    if (fwd !== 0) {
      arcS.current += fwd * 7.8 * dt;
      scrollVel.current = 0;
      if (!isDragging.current) yawOffset.current = dampValue(yawOffset.current, 0, 2.5, dt);
    } else if (targetS.current !== null) {
      arcS.current = dampValue(arcS.current, targetS.current, 4.8, dt);
      if (Math.abs(targetS.current - arcS.current) < 0.05) {
        arcS.current = targetS.current;
        targetS.current = null;
      }
    } else if (Math.abs(scrollVel.current) > 0.02) {
      arcS.current += scrollVel.current * dt;
      scrollVel.current = dampValue(scrollVel.current, 0, 4.6, dt);
      // Gently align camera back toward the curving circular tangent while scrolling
      if (!isDragging.current) yawOffset.current = dampValue(yawOffset.current, 0, 3.0, dt);
    }

    if (keys.current['KeyA'] || keys.current['ArrowLeft'] || mobileInput.strafe < 0) {
      yawOffset.current += 1.6 * dt;
    }
    if (keys.current['KeyD'] || keys.current['ArrowRight'] || mobileInput.strafe > 0) {
      yawOffset.current -= 1.6 * dt;
    }

    if (targetYawOffset.current !== null && !isDragging.current) {
      yawOffset.current = dampValue(yawOffset.current, targetYawOffset.current, 6.0, dt);
      if (Math.abs(targetYawOffset.current - yawOffset.current) < 0.015) {
        yawOffset.current = targetYawOffset.current;
        targetYawOffset.current = null;
      }
    }

    arcS.current = Math.max(minS, Math.min(maxS, arcS.current));

    const sample = sampleRotundaPoint(arcS.current, layout, 0, EYE_HEIGHT);
    camera.position.set(sample.position[0], sample.position[1], sample.position[2]);
    const euler = new THREE.Euler(pitch.current, sample.headingYaw + yawOffset.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    const range = getVisiblePairRange(arcS.current, layout.pairCount);
    const rangeKey = `${range[0]}:${range[1]}`;
    if (rangeKey !== lastRange.current) {
      lastRange.current = rangeKey;
      onPairWindowChange(range);
    }

    if (Math.abs(arcS.current - lastReportedS.current) > 0.25) {
      lastReportedS.current = arcS.current;
      onReportStatus(arcS.current);
    }

    if (nightLightRef.current) {
      nightLightRef.current.position.set(sample.position[0], sample.position[1] + 2.4, sample.position[2]);
    }

    if (cooldownRef.current > 0) {
      cooldownRef.current = Math.max(0, cooldownRef.current - dt);
    } else if (onReenterMosque && !exitFiredRef.current) {
      if (arcS.current >= maxS - 0.15 && scrollVel.current >= 0) {
        exitFiredRef.current = true;
        onReenterMosque('west');
      } else if (arcS.current <= minS + 0.15 && scrollVel.current <= 0) {
        exitFiredRef.current = true;
        onReenterMosque('east');
      }
    }
  });

  return isNight ? (
    <pointLight ref={nightLightRef} intensity={16} distance={22} decay={1.4} color="#ffe4b8" />
  ) : null;
}

export function CircularGalleryScene({
  artworks,
  timeOfDay,
  mobileInput,
  jumpToS,
  initialEdge = 'east',
  onReenterMosque,
  onSelectArtwork,
  onHoverHint,
  onStatusChange,
  suspendKeyboard = false,
}: CircularGallerySceneProps) {
  const preset = LIGHTING_PRESETS[timeOfDay];
  const isNight = timeOfDay === 'night';
  const layout = useMemo(() => computeCircularLayout(artworks.length), [artworks.length]);

  const [visibleRange, setVisibleRange] = useState<[number, number]>(() =>
    getVisiblePairRange(2.4, layout.pairCount),
  );
  const [focusTarget, setFocusTarget] = useState<{ arcS: number; yawOffset: number; seq: number } | null>(null);

  const textures = useMemo<RotundaSharedTextures>(() => {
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
    const entrySign = createRotundaSignTexture(
      'العودة إلى المسجد',
      `MOSQUE EAST PORTAL  ·  ${layout.leftCount} LEFT · ${layout.rightCount} RIGHT`,
    );
    const endSign = createRotundaSignTexture(
      'العودة إلى المسجد',
      'RE-ENTER GRAND MOSQUE (WEST PORTAL)  ·  CLICK OR SCROLL',
    );
    return { marble, carpet, tileWall, frieze, stainedWindow, entrySign, endSign };
  }, [layout.leftCount, layout.rightCount]);

  useEffect(
    () => () => {
      Object.values(textures).forEach((t) => t.dispose());
    },
    [textures],
  );

  const handleReportStatus = useCallback(
    (s: number) => {
      if (!onStatusChange) return;
      const pct = Math.max(0, Math.min(100, Math.round((s / Math.max(1, layout.totalArc - 2.4)) * 100)));
      const currentPair = Math.max(
        1,
        Math.min(layout.pairCount, Math.floor((s - ROTUNDA_ENTRY_PAD) / ROTUNDA_BAY_ARC) + 1),
      );
      onStatusChange({
        percent: pct,
        currentPair,
        totalPairs: layout.pairCount,
        leftCount: layout.leftCount,
        rightCount: layout.rightCount,
        currentS: s,
        totalArc: layout.totalArc,
        usesHelix: layout.usesHelix,
      });
    },
    [layout, onStatusChange],
  );

  useEffect(() => {
    handleReportStatus(2.4);
  }, [handleReportStatus]);

  const bayIndices = useMemo(() => {
    const start = Math.max(0, visibleRange[0] - 1);
    const end = Math.min(layout.pairCount - 1, visibleRange[1] + 1);
    const list: number[] = [];
    for (let i = start; i <= end; i++) list.push(i);
    return list;
  }, [visibleRange, layout.pairCount]);

  const visibleArtworks = useMemo(() => {
    const list: { artwork: ArtworkV1; placement: ReturnType<typeof getArtworkCircularPlacement> }[] = [];
    for (let p = visibleRange[0]; p <= visibleRange[1]; p++) {
      for (const offset of [0, 1]) {
        const idx = p * 2 + offset;
        const art = artworks[idx];
        if (!art) continue;
        list.push({ artwork: art, placement: getArtworkCircularPlacement(idx, layout) });
      }
    }
    return list;
  }, [artworks, visibleRange, layout]);

  const initialSample = sampleRotundaPoint(2.4, layout, 0, EYE_HEIGHT);

  return (
    <div style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', overflow: 'hidden' }}>
      <Canvas
        shadows
        style={{ width: '100%', height: '100%', display: 'block' }}
        camera={{ fov: 64, near: 0.1, far: 160, position: initialSample.position }}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: preset.exposure,
        }}
      >
        <color attach="background" args={[preset.skyColor]} />
        <fog attach="fog" args={[preset.fogColor, 26, 68]} />
        <hemisphereLight args={[preset.hemiSky, preset.hemiGround, isNight ? 0.52 : 1.05]} />
        <directionalLight
          position={preset.sunPosition}
          intensity={isNight ? 0.45 : preset.sunIntensity * 0.65}
          color={preset.sunColor}
        />

        <Environment key={timeOfDay} resolution={128} frames={1} environmentIntensity={preset.envIntensity}>
          <Lightformer form="ring" intensity={1.5} color={preset.envSkyColor} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={22} />
          <Lightformer form="rect" intensity={0.85} color={preset.envHorizonColor} position={[0, 2, -20]} scale={[50, 8, 1]} />
          <Lightformer form="rect" intensity={0.85} color={preset.envHorizonColor} position={[0, 2, 20]} rotation={[0, Math.PI, 0]} scale={[50, 8, 1]} />
        </Environment>

        <Suspense fallback={null}>
          {/* Entry Buffer Segment */}
          {visibleRange[0] === 0 && (
            <>
              <RotundaBaySegment
                layout={layout}
                s0={0}
                s1={ROTUNDA_ENTRY_PAD}
                textures={textures}
                skyColor={preset.envSkyColor}
                isNight={isNight}
                showArchRib={false}
              />
              <RotundaEndWall
                layout={layout}
                s={0}
                faceForward
                texture={textures.entrySign}
                isNight={isNight}
                onClickPortal={() => onReenterMosque?.('east')}
              />
            </>
          )}

          {/* Virtualized Curved Exhibition Bays (O(1) active segments even at 1,000 artworks) */}
          {bayIndices.map((pairIdx) => {
            const s0 = ROTUNDA_ENTRY_PAD + pairIdx * ROTUNDA_BAY_ARC;
            const s1 = s0 + ROTUNDA_BAY_ARC;
            return (
              <RotundaBaySegment
                key={pairIdx}
                layout={layout}
                s0={s0}
                s1={s1}
                textures={textures}
                skyColor={preset.envSkyColor}
                isNight={isNight}
                showArchRib
              />
            );
          })}

          {/* End Buffer Segment & End-Cap Apse */}
          {visibleRange[1] >= layout.pairCount - 1 && (
            <>
              <RotundaBaySegment
                layout={layout}
                s0={ROTUNDA_ENTRY_PAD + layout.pairCount * ROTUNDA_BAY_ARC}
                s1={layout.totalArc}
                textures={textures}
                skyColor={preset.envSkyColor}
                isNight={isNight}
                showArchRib
              />
              <RotundaEndWall
                layout={layout}
                s={layout.totalArc}
                faceForward={false}
                texture={textures.endSign}
                isNight={isNight}
                onClickPortal={() => onReenterMosque?.('west')}
              />
            </>
          )}

          {/* Paired Left & Right Artworks with Niches & Crimson-Velvet Rope Stanchions */}
          {visibleArtworks.map(({ artwork, placement }) => (
            <group key={`${artwork.id}-${placement.index}`} position={[0, placement.elevation, 0]}>
              <ArtworkFrame
                artwork={artwork}
                position={[placement.pos[0], 3.15, placement.pos[2]]}
                rotationY={placement.rotY}
                onHoverHint={onHoverHint}
                onSelect={(art) => {
                  setFocusTarget((prev) => ({
                    arcS: placement.arcS,
                    yawOffset: placement.side === 'left' ? Math.PI / 2 : -Math.PI / 2,
                    seq: (prev?.seq ?? 0) + 1,
                  }));
                  onSelectArtwork(art);
                }}
              />
            </group>
          ))}

          <CircularCameraController
            layout={layout}
            mobileInput={mobileInput}
            jumpToS={jumpToS}
            focusTarget={focusTarget}
            initialEdge={initialEdge}
            isNight={isNight}
            onClearFocus={() => setFocusTarget(null)}
            onPairWindowChange={setVisibleRange}
            onReportStatus={handleReportStatus}
            onReenterMosque={onReenterMosque}
            suspendKeyboard={suspendKeyboard}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
