import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import { createArchMouldingShape, createPointedArchShape } from './shapes';

interface WuduAblutionAlcoveProps {
  isNight: boolean;
  onHoverHint?: (hint: string | null) => void;
}

const WHITE_MARBLE = '#f8f8f5';
const ALABASTER_BACK = '#f7f4ee';
const TURQUOISE_FRAME = '#cde4e7';
const EMERALD = '#0e4c4b';
const ANTIQUE_GOLD = '#c9a148';
const BASIN_DARK = '#1b5058';
const WATER_COLOR = '#6eb8c2';
const GRATE_SLATE = '#4d595e';
const NICHE_XS = [-2.1, -0.7, 0.7, 2.1] as const;

/** Procedural bilingual signage cartouche (`الميضأة · ABLUTION WING · WUDU`). */
function createWuduSignageTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = EMERALD;
    ctx.fillRect(0, 0, w, h);

    // Double antique-gold border frame
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.strokeStyle = 'rgba(245, 222, 160, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Twin corner 8-point diamond accents
    ctx.fillStyle = '#d4af37';
    for (const cx of [78, w - 78]) {
      ctx.save();
      ctx.translate(cx, h / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-16, -16, 32, 32);
      ctx.fillStyle = EMERALD;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.restore();
      ctx.fillStyle = '#d4af37';
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#f8e3a3';
    ctx.font = '400 104px Amiri, "KFGQPC Uthmanic", serif';
    ctx.fillText('الميضأة', w / 2, 102);

    ctx.direction = 'ltr';
    ctx.fillStyle = '#d8ecea';
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.fillText('ABLUTION WING  ·  WUDU', w / 2, 192);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Shared Islamic geometric pale-turquoise mosaic tile backsplash texture. */
function createTurquoiseMosaicTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7f2f3';
    ctx.fillRect(0, 0, size, size);

    const step = 64;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const cx = x + step / 2;
        const cy = y + step / 2;

        // Subtle square grout
        ctx.strokeStyle = 'rgba(74, 134, 142, 0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, step, step);

        // Interlocking 8-point turquoise star
        ctx.fillStyle = (x / step + y / step) % 2 === 0 ? '#a8d5dc' : '#c6e5e9';
        ctx.beginPath();
        ctx.moveTo(cx, y + 8);
        ctx.lineTo(x + step - 8, cy);
        ctx.lineTo(cx, y + step - 8);
        ctx.lineTo(x + 8, cy);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = 'rgba(201, 161, 72, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-14, -14, 28, 28);
        ctx.restore();

        // Tiny gold central dot
        ctx.fillStyle = '#c9a148';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 2.2);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Sheltered Courtyard Riwaq Wudu Alcove (الميضأة · Ablution Wing)
 * recessed into the South-East courtyard bay (x = 8.75..15.25, z = 41.75..43.7),
 * facing North (-Z) into the sunlit Outer Courtyard.
 */
export function WuduAblutionAlcove({ isNight, onHoverHint }: WuduAblutionAlcoveProps) {
  const [waterFlowing, setWaterFlowing] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [fontsTick, setFontsTick] = useState(0);

  const streamRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rippleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const basinWaterRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) setFontsTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () => () => {
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [onHoverHint],
  );

  const signageTex = useMemo(() => createWuduSignageTexture(), [fontsTick]);
  const mosaicTex = useMemo(() => createTurquoiseMosaicTexture(), []);

  const nicheBackGeo = useMemo(
    () => new THREE.ShapeGeometry(createPointedArchShape(1.14, 1.52, 0.56), 20),
    [],
  );
  const nicheMouldingGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(createArchMouldingShape(1.3, 1.6, 0.62, 0.08), {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
        curveSegments: 20,
      }),
    [],
  );

  useEffect(
    () => () => {
      signageTex.dispose();
      mosaicTex.dispose();
      nicheBackGeo.dispose();
      nicheMouldingGeo.dispose();
    },
    [signageTex, mosaicTex, nicheBackGeo, nicheMouldingGeo],
  );

  // Animate vertical water streams & concentric water ripples when taps are flowing
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (basinWaterRef.current) {
      const mat = basinWaterRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = waterFlowing ? 0.78 + Math.sin(t * 2.2) * 0.05 : 0.62;
    }

    NICHE_XS.forEach((_, idx) => {
      const stream = streamRefs.current[idx];
      if (stream) {
        stream.visible = waterFlowing;
        if (waterFlowing) {
          const pulse = 0.88 + Math.sin(t * 14 + idx * 1.7) * 0.14;
          stream.scale.set(pulse, 1, pulse);
        }
      }
      const ripple = rippleRefs.current[idx];
      if (ripple) {
        ripple.visible = waterFlowing;
        if (waterFlowing) {
          const cycle = (t * 0.85 + idx * 0.27) % 1;
          const s = 0.45 + cycle * 1.45;
          ripple.scale.set(s, s, 1);
          const mat = ripple.material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - cycle) * 0.48;
        }
      }
    });
  });

  const hintText = waterFlowing
    ? 'Ablution Wing · الميضأة — Water flowing (click to pause)'
    : 'Ablution Wing · الميضأة — Click to turn on wudu water';

  useEffect(() => {
    if (hovered) {
      onHoverHint?.(hintText);
    }
  }, [hovered, hintText, onHoverHint]);

  return (
    <group
      position={[20.0, 0, MOSQUE.southZ - 0.32]}
      rotation={[0, Math.PI, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        onHoverHint?.(hintText);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
        onHoverHint?.(null);
      }}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        setWaterFlowing((v) => !v);
      }}
    >
      {/* Outer Pale Ice-Turquoise Carved Plaster Surround (flush above marble floor) */}
      <mesh receiveShadow position={[0, 2.325, 0.03]}>
        <boxGeometry args={[6.5, 4.65, 0.06]} />
        <meshStandardMaterial color={TURQUOISE_FRAME} roughness={0.82} />
      </mesh>
      {/* Crisp White Inner Perimeter Trim */}
      <mesh receiveShadow position={[0, 2.18, 0.07]}>
        <boxGeometry args={[6.14, 4.35, 0.04]} />
        <meshStandardMaterial color={WHITE_MARBLE} roughness={0.8} />
      </mesh>
      {/* Warm Alabaster-Ivory Recessed Focal Back Panel */}
      <mesh receiveShadow position={[0, 2.08, 0.1]}>
        <boxGeometry args={[5.9, 4.12, 0.04]} />
        <meshStandardMaterial color={ALABASTER_BACK} roughness={0.88} />
      </mesh>

      {/* Bilingual Emerald & Gold Signage Cartouche (الميضأة · ABLUTION WING · WUDU) */}
      <mesh position={[0, 3.62, 0.14]}>
        <planeGeometry args={[4.4, 1.08]} />
        <meshStandardMaterial
          map={signageTex}
          roughness={0.45}
          metalness={0.08}
          emissive={hovered ? '#1a5f5d' : '#000000'}
          emissiveIntensity={hovered ? 0.25 : 0}
        />
      </mesh>

      {/* Two Flanking Antique-Brass Cylindrical Wall Lanterns */}
      {[-2.74, 2.74].map((lx) => (
        <group key={lx} position={[lx, 3.25, 0.2]}>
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

      {/* Gentle Warm Accent Wash inside the Sheltered Riwaq Alcove */}
      <pointLight
        position={[0, 3.6, 1.5]}
        intensity={isNight ? 24 : 7.5}
        distance={14}
        decay={1.45}
        color={isNight ? '#ffdfa8' : '#fff8ea'}
      />

      {/* 4 Symmetrical Arched Marble Faucet Niches */}
      {NICHE_XS.map((nx, idx) => (
        <group key={nx} position={[nx, 0.72, 0.125]}>
          {/* Pale-Turquoise Geometric Mosaic Backsplash */}
          <mesh geometry={nicheBackGeo} position={[0, 0, 0.01]}>
            <meshStandardMaterial map={mosaicTex} roughness={0.42} metalness={0.05} />
          </mesh>
          {/* Sculpted White Pointed-Arch Moulding */}
          <mesh geometry={nicheMouldingGeo} position={[0, 0, 0.018]}>
            <meshStandardMaterial color={WHITE_MARBLE} roughness={0.78} />
          </mesh>

          {/* Upper Antique-Brass Swan-Neck Tap & Cross Handle */}
          <group position={[0, 0.48, 0.08]}>
            {/* Wall Escutcheon Plate */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.068, 0.068, 0.025, 14]} />
              <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.8} roughness={0.24} />
            </mesh>
            {/* Horizontal Feed Pipe */}
            <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.2, 10]} />
              <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.82} roughness={0.22} />
            </mesh>
            {/* Vertical Spout Tip */}
            <mesh position={[0, -0.055, 0.185]}>
              <cylinderGeometry args={[0.021, 0.018, 0.11, 10]} />
              <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.82} roughness={0.22} />
            </mesh>
            {/* Sculpted Cross-Handle */}
            <mesh position={[0, 0.06, 0.09]}>
              <cylinderGeometry args={[0.014, 0.014, 0.09, 8]} />
              <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.82} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.1, 0.09]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.011, 0.011, 0.11, 8]} />
              <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.82} roughness={0.22} />
            </mesh>
          </group>

          {/* Animated Translucent Water Stream */}
          <mesh
            ref={(el) => {
              streamRefs.current[idx] = el;
            }}
            position={[0, 0.21, 0.265]}
          >
            <cylinderGeometry args={[0.015, 0.02, 0.42, 10]} />
            <meshBasicMaterial color="#4fb9cb" transparent opacity={0.78} depthWrite={false} />
          </mesh>

          {/* Concentric Water Ripple Ring Inside Trough */}
          <mesh
            ref={(el) => {
              rippleRefs.current[idx] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.008, 0.265]}
          >
            <ringGeometry args={[0.05, 0.078, 22]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.62} depthWrite={false} />
          </mesh>

          {/* Lower Brass Foot-Wash Spigot */}
          <group position={[0, -0.28, 0.49]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.14, 10]} />
              <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.8} roughness={0.24} />
            </mesh>
            <mesh position={[0, -0.04, 0.065]}>
              <cylinderGeometry args={[0.018, 0.015, 0.08, 8]} />
              <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.8} roughness={0.24} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Continuous Honed White-Marble Wash Trough / Basin */}
      <group position={[0, 0, 0.34]}>
        {/* Solid Lower Marble Apron Pedestal */}
        <mesh castShadow receiveShadow position={[0, 0.31, 0]}>
          <boxGeometry args={[5.76, 0.62, 0.5]} />
          <meshStandardMaterial color={WHITE_MARBLE} roughness={0.62} metalness={0.04} />
        </mesh>
        {/* Front Marble Rim Lip */}
        <mesh castShadow receiveShadow position={[0, 0.69, 0.23]}>
          <boxGeometry args={[5.86, 0.16, 0.1]} />
          <meshStandardMaterial color={WHITE_MARBLE} roughness={0.45} metalness={0.05} />
        </mesh>
        {/* Back Marble Rim Lip */}
        <mesh castShadow receiveShadow position={[0, 0.69, -0.22]}>
          <boxGeometry args={[5.86, 0.16, 0.1]} />
          <meshStandardMaterial color={WHITE_MARBLE} roughness={0.45} metalness={0.05} />
        </mesh>
        {/* Left & Right Marble End Caps */}
        <mesh castShadow receiveShadow position={[-2.88, 0.69, 0]}>
          <boxGeometry args={[0.1, 0.16, 0.56]} />
          <meshStandardMaterial color={WHITE_MARBLE} roughness={0.45} metalness={0.05} />
        </mesh>
        <mesh castShadow receiveShadow position={[2.88, 0.69, 0]}>
          <boxGeometry args={[0.1, 0.16, 0.56]} />
          <meshStandardMaterial color={WHITE_MARBLE} roughness={0.45} metalness={0.05} />
        </mesh>
        {/* Subtle Antique-Gold Front Inlay Strip */}
        <mesh position={[0, 0.58, 0.26]}>
          <boxGeometry args={[5.78, 0.032, 0.015]} />
          <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.78} roughness={0.26} />
        </mesh>
        {/* Dark-Teal Wet Basin Interior Floor */}
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.625, 0]}>
          <planeGeometry args={[5.66, 0.36]} />
          <meshStandardMaterial color={BASIN_DARK} roughness={0.25} metalness={0.12} />
        </mesh>
        {/* Shimmering Basin Water Surface */}
        <mesh
          ref={basinWaterRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.71, 0]}
        >
          <planeGeometry args={[5.66, 0.36]} />
          <meshStandardMaterial
            color={WATER_COLOR}
            transparent
            opacity={0.78}
            roughness={0.14}
            metalness={0.25}
          />
        </mesh>
      </group>

      {/* Floor Drainage Channel Grate with Slate & Brass Ribs */}
      <group position={[0, 0.015, 0.82]}>
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 0.36]} />
          <meshStandardMaterial color="#2b3438" roughness={0.78} />
        </mesh>
        {Array.from({ length: 19 }, (_, i) => {
          const rx = -2.7 + i * 0.3;
          return (
            <mesh key={i} position={[rx, 0.008, 0]}>
              <boxGeometry args={[0.04, 0.012, 0.32]} />
              <meshStandardMaterial
                color={i % 3 === 0 ? ANTIQUE_GOLD : GRATE_SLATE}
                metalness={0.55}
                roughness={0.42}
              />
            </mesh>
          );
        })}
      </group>

      {/* 4 Carved White-Marble Seating Stools */}
      {NICHE_XS.map((sx) => (
        <group key={sx} position={[sx, 0, 1.42]}>
          {/* Dark Stone Base Plinth */}
          <mesh castShadow receiveShadow position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.24, 0.26, 0.06, 16]} />
            <meshStandardMaterial color="#586366" roughness={0.72} />
          </mesh>
          {/* Cylindrical White-Marble Pedestal Column */}
          <mesh castShadow receiveShadow position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.16, 0.2, 0.36, 16]} />
            <meshStandardMaterial color={WHITE_MARBLE} roughness={0.55} />
          </mesh>
          {/* Subtle Antique-Gold Collar Inlay */}
          <mesh position={[0, 0.39, 0]}>
            <cylinderGeometry args={[0.175, 0.175, 0.025, 16]} />
            <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.78} roughness={0.25} />
          </mesh>
          {/* Honed White-Marble Rounded Top Seat */}
          <mesh castShadow receiveShadow position={[0, 0.44, 0]}>
            <cylinderGeometry args={[0.26, 0.24, 0.08, 20]} />
            <meshStandardMaterial color={WHITE_MARBLE} roughness={0.36} metalness={0.04} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
