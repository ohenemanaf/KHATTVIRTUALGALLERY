import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';

interface MosqueClimateFixturesProps {
  isNight: boolean;
  onHoverHint?: (hint: string | null) => void;
}

const CABINET_WHITE = '#f6f6f3';
const TRIM_SILVER = '#d6dae0';
const LOUVER_DARK = '#252c34';
const GOLD_ACCENT = '#c9a148';

/** Crisp glowing cyan-white `22°C` digital AC display readout texture. */
function createAcDisplayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f1c24';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#335262';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 122, 58);
    ctx.fillStyle = '#7ff3ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 32px Inter, system-ui, sans-serif';
    ctx.fillText('22°C', 64, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface Placement {
  pos: [number, number, number];
  rotY: number;
}

const FLOOR_TOWER_ACS: readonly Placement[] = [
  // Cleanly tucked on corner/pilaster piers strictly clear of all 64 artwork frames
  { pos: [-MOSQUE.halfW + 0.56, 0, -37.8], rotY: Math.PI / 2 },
  { pos: [-MOSQUE.halfW + 0.56, 0, 17.8], rotY: Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.56, 0, -37.8], rotY: -Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.56, 0, 18.2], rotY: -Math.PI / 2 },
  { pos: [-12.0, 0, MOSQUE.northZ + 0.56], rotY: 0 },
  { pos: [12.0, 0, MOSQUE.northZ + 0.56], rotY: 0 },
];

const HIGH_SPLIT_ACS: readonly Placement[] = [
  { pos: [-MOSQUE.halfW + 0.52, 6.8, -33.0], rotY: Math.PI / 2 },
  { pos: [-MOSQUE.halfW + 0.52, 6.8, 14.5], rotY: Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.52, 8.2, -33.0], rotY: -Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.52, 8.2, 16.5], rotY: -Math.PI / 2 },
  { pos: [-31.5, 6.8, MOSQUE.facadeZ - 0.58], rotY: Math.PI },
  { pos: [31.5, 6.8, MOSQUE.facadeZ - 0.58], rotY: Math.PI },
];

const CEILING_FANS: readonly [number, number][] = [
  [-23, -26],
  [-23, -10],
  [-23, 6],
  [-35, -26],
  [-35, -10],
  [-35, 6],
  [23, -26],
  [23, -10],
  [23, 6],
  [35, -26],
  [35, -10],
  [35, 6],
];

const WALL_FANS: readonly Placement[] = [
  // Mounted at y = 6.2m safely above all artwork niches
  { pos: [-MOSQUE.halfW + 0.62, 6.2, -18.0], rotY: Math.PI / 2 },
  { pos: [-MOSQUE.halfW + 0.62, 6.2, 0.0], rotY: Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.62, 6.2, -18.0], rotY: -Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.62, 6.2, 0.0], rotY: -Math.PI / 2 },
  { pos: [-12.0, 6.2, MOSQUE.northZ + 0.62], rotY: 0 },
  { pos: [12.0, 6.2, MOSQUE.northZ + 0.62], rotY: 0 },
  { pos: [-31.5, 6.2, MOSQUE.facadeZ - 0.62], rotY: Math.PI },
  { pos: [31.5, 6.2, MOSQUE.facadeZ - 0.62], rotY: Math.PI },
];

/**
 * Realistic Mosque Climate Control Fixtures:
 * - 6 Matte-White Floor-Standing Tower AC Units with `22°C` LED readouts
 * - 6 High Wall-Mounted Split AC Units
 * - 8 Slowly Spinning 5-Blade Contemporary Ceiling Fans beneath bay oculi
 * - 8 Oscillating Wall-Mounted Fans above pilasters
 */
export function MosqueClimateFixtures({ isNight, onHoverHint }: MosqueClimateFixturesProps) {
  const [fansRunning, setFansRunning] = useState(true);
  const [hovered, setHovered] = useState(false);

  const ceilingBladeRefs = useRef<(THREE.Group | null)[]>([]);
  const wallHeadRefs = useRef<(THREE.Group | null)[]>([]);
  const wallBladeRefs = useRef<(THREE.Group | null)[]>([]);

  const acDisplayTex = useMemo(() => createAcDisplayTexture(), []);
  useEffect(() => () => acDisplayTex.dispose(), [acDisplayTex]);

  useEffect(
    () => () => {
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [onHoverHint],
  );

  const hintText = fansRunning
    ? 'Mosque Climate Control · 22°C (Click to pause fans)'
    : 'Mosque Climate Control · 22°C (Click to turn on fans)';

  useEffect(() => {
    if (hovered) onHoverHint?.(hintText);
  }, [hovered, hintText, onHoverHint]);

  useFrame(({ clock }, delta) => {
    if (!fansRunning) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;

    ceilingBladeRefs.current.forEach((grp, idx) => {
      if (grp) grp.rotation.y += dt * (0.95 + (idx % 2) * 0.08);
    });
    wallBladeRefs.current.forEach((grp) => {
      if (grp) grp.rotation.z += dt * 6.5;
    });
    wallHeadRefs.current.forEach((grp, idx) => {
      if (grp) grp.rotation.y = Math.sin(t * 0.55 + idx * 0.9) * 0.42;
    });
  });

  const bindHover = {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHovered(true);
      document.body.style.cursor = 'pointer';
      onHoverHint?.(hintText);
    },
    onPointerOut: () => {
      setHovered(false);
      document.body.style.cursor = 'auto';
      onHoverHint?.(null);
    },
    onClick: (e: { delta: number; stopPropagation: () => void }) => {
      if (e.delta > 6) return;
      e.stopPropagation();
      setFansRunning((v) => !v);
    },
  };

  return (
    <group>
      {/* 6 Matte-White Floor-Standing Mosque Tower AC Units */}
      {FLOOR_TOWER_ACS.map((item, idx) => (
        <group key={`tower-${idx}`} position={item.pos} rotation={[0, item.rotY, 0]} {...bindHover}>
          {/* Base Plinth */}
          <mesh castShadow receiveShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[0.6, 0.08, 0.36]} />
            <meshStandardMaterial color={TRIM_SILVER} roughness={0.5} metalness={0.18} />
          </mesh>
          {/* Main Matte-White Cabinet */}
          <mesh castShadow receiveShadow position={[0, 1.0, 0]}>
            <boxGeometry args={[0.56, 1.88, 0.34]} />
            <meshStandardMaterial color={CABINET_WHITE} roughness={0.38} metalness={0.05} />
          </mesh>
          {/* Vertical Brushed-Silver Accent Trim */}
          <mesh position={[0, 1.0, 0.175]}>
            <boxGeometry args={[0.52, 0.02, 0.015]} />
            <meshStandardMaterial color={TRIM_SILVER} roughness={0.32} metalness={0.45} />
          </mesh>
          {/* Upper Dark Recessed Discharge Louver Grille */}
          <mesh position={[0, 1.56, 0.174]}>
            <boxGeometry args={[0.42, 0.56, 0.02]} />
            <meshStandardMaterial color={LOUVER_DARK} roughness={0.55} />
          </mesh>
          {[1.38, 1.5, 1.62, 1.74].map((ly) => (
            <mesh key={ly} position={[0, ly, 0.186]}>
              <boxGeometry args={[0.4, 0.018, 0.018]} />
              <meshStandardMaterial color="#cfd5dc" roughness={0.45} />
            </mesh>
          ))}
          {/* Glowing Cyan-White Digital `22°C` LED Readout */}
          <mesh position={[0, 1.12, 0.178]}>
            <planeGeometry args={[0.18, 0.09]} />
            <meshStandardMaterial
              map={acDisplayTex}
              emissive="#7ff3ff"
              emissiveMap={acDisplayTex}
              emissiveIntensity={isNight ? 1.5 : 0.9}
              roughness={0.2}
            />
          </mesh>
          {/* Lower Return-Air Intake Slats */}
          <mesh position={[0, 0.42, 0.174]}>
            <boxGeometry args={[0.42, 0.46, 0.016]} />
            <meshStandardMaterial color="#363e47" roughness={0.65} />
          </mesh>
          {[0.28, 0.36, 0.44, 0.52, 0.6].map((ly) => (
            <mesh key={ly} position={[0, ly, 0.185]}>
              <boxGeometry args={[0.4, 0.014, 0.014]} />
              <meshStandardMaterial color={TRIM_SILVER} roughness={0.45} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 6 High Wall-Mounted Split AC Units */}
      {HIGH_SPLIT_ACS.map((item, idx) => (
        <group key={`split-${idx}`} position={item.pos} rotation={[0, item.rotY, 0]} {...bindHover}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.32, 0.24]} />
            <meshStandardMaterial color={CABINET_WHITE} roughness={0.36} metalness={0.05} />
          </mesh>
          {/* Dark Angled Bottom Air Discharge Vane */}
          <mesh position={[0, -0.13, 0.1]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[1.1, 0.04, 0.08]} />
            <meshStandardMaterial color={LOUVER_DARK} roughness={0.5} />
          </mesh>
          {/* Tiny Glowing Green Power Indicator LED */}
          <mesh position={[0.48, -0.05, 0.123]}>
            <circleGeometry args={[0.014, 10]} />
            <meshBasicMaterial color="#4ade80" />
          </mesh>
        </group>
      ))}

      {/* 12 Slowly Spinning Contemporary 5-Blade Ceiling Fans */}
      {CEILING_FANS.map(([cx, cz], idx) => (
        <group key={`cfan-${idx}`} position={[cx, 11.2, cz]} {...bindHover}>
          {/* Ceiling Mounting Canopy */}
          <mesh position={[0, 2.75, 0]}>
            <cylinderGeometry args={[0.14, 0.09, 0.1, 14]} />
            <meshStandardMaterial color={CABINET_WHITE} roughness={0.4} />
          </mesh>
          {/* Slim Matte-White Downrod (11.2..13.95m, cleanly clear of LED rings) */}
          <mesh position={[0, 1.38, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.72, 10]} />
            <meshStandardMaterial color={TRIM_SILVER} metalness={0.45} roughness={0.35} />
          </mesh>
          {/* Spinning Hub & 5 Sleek Blades */}
          <group
            ref={(el) => {
              ceilingBladeRefs.current[idx] = el;
            }}
          >
            <mesh castShadow>
              <cylinderGeometry args={[0.24, 0.22, 0.14, 18]} />
              <meshStandardMaterial color={CABINET_WHITE} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.072, 0]}>
              <cylinderGeometry args={[0.245, 0.245, 0.02, 18]} />
              <meshStandardMaterial color={GOLD_ACCENT} metalness={0.78} roughness={0.25} />
            </mesh>
            {[0, 1, 2, 3, 4].map((b) => (
              <group key={b} rotation={[0, (b * Math.PI * 2) / 5, 0]}>
                <mesh castShadow position={[0.74, 0, 0]} rotation={[0.12, 0, 0]}>
                  <boxGeometry args={[1.16, 0.018, 0.15]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.42} metalness={0.08} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ))}

      {/* 8 Oscillating Wall-Mounted Mosque Fans */}
      {WALL_FANS.map((item, idx) => (
        <group key={`wfan-${idx}`} position={item.pos} rotation={[0, item.rotY, 0]} {...bindHover}>
          {/* Wall Mount Plate & Bracket Arm */}
          <mesh position={[0, -0.08, 0.02]}>
            <boxGeometry args={[0.12, 0.22, 0.04]} />
            <meshStandardMaterial color={TRIM_SILVER} roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh position={[0, -0.04, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.24, 8]} />
            <meshStandardMaterial color={CABINET_WHITE} roughness={0.4} />
          </mesh>
          {/* Oscillating Fan Head */}
          <group
            ref={(el) => {
              wallHeadRefs.current[idx] = el;
            }}
            position={[0, 0.02, 0.26]}
          >
            {/* Motor Housing */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.09, 0.11, 0.18, 12]} />
              <meshStandardMaterial color={CABINET_WHITE} roughness={0.35} />
            </mesh>
            {/* Outer Wire Safety Cage Ring */}
            <mesh position={[0, 0, 0.12]}>
              <torusGeometry args={[0.31, 0.014, 8, 24]} />
              <meshStandardMaterial color={TRIM_SILVER} metalness={0.55} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.14]}>
              <torusGeometry args={[0.18, 0.008, 6, 18]} />
              <meshStandardMaterial color={TRIM_SILVER} metalness={0.55} roughness={0.35} />
            </mesh>
            {/* Spinning 3-Blade Rotor */}
            <group
              ref={(el) => {
                wallBladeRefs.current[idx] = el;
              }}
              position={[0, 0, 0.12]}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.055, 0.055, 0.03, 12]} />
                <meshStandardMaterial color={GOLD_ACCENT} metalness={0.76} roughness={0.28} />
              </mesh>
              {[0, 1, 2].map((b) => (
                <group key={b} rotation={[0, 0, (b * Math.PI * 2) / 3]}>
                  <mesh position={[0, 0.145, 0]} rotation={[0, 0.25, 0]}>
                    <boxGeometry args={[0.085, 0.24, 0.01]} />
                    <meshStandardMaterial color="#d8dde4" roughness={0.42} metalness={0.12} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
