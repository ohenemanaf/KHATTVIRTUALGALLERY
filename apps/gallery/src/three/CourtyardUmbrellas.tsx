import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { UMBRELLA_POSITIONS } from '../data/halls';
import { createGoldFinialCrescentGeometry } from './sheikhZayedGeometry';
import { dampValue } from './scrollPhysics';

interface CourtyardUmbrellasProps {
  plasterBump: THREE.Texture;
  isNight: boolean;
  onHoverHint?: (hint: string | null) => void;
}

const WHITE_MARBLE = '#f8f7f3';
const TRIM_GREY = '#e1dfd9';
const ANTIQUE_GOLD = '#c9a148';
const TURQUOISE_INLAY = '#5fa3aa';

/**
 * Procedural 512×512 PTFE canopy texture inspired by Al-Masjid an-Nabawi (Medina)
 * shading umbrellas: luminous ivory-white architectural fabric with subtle pleated
 * radial fold shading, delicate turquoise & antique-gold 8-point star rib patterns,
 * and a gilded geometric central rosette.
 */
function createMedinaUmbrellaTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    // Luminous ivory PTFE membrane gradient
    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.72);
    bg.addColorStop(0, '#fffdf8');
    bg.addColorStop(0.55, '#f6f2e8');
    bg.addColorStop(1, '#ebe4d6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle pleated radial fold shading across the square membrane
    const pleats = 32;
    for (let i = 0; i < pleats; i++) {
      const a0 = (i / pleats) * Math.PI * 2;
      const a1 = ((i + 1) / pleats) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * size * 0.78, cy + Math.sin(a0) * size * 0.78);
      ctx.lineTo(cx + Math.cos(a1) * size * 0.78, cy + Math.sin(a1) * size * 0.78);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(201, 161, 72, 0.045)' : 'rgba(68, 92, 102, 0.035)';
      ctx.fill();
    }

    // Perimeter turquoise & antique-gold woven border bands
    ctx.strokeStyle = 'rgba(95, 163, 170, 0.55)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, size - 36, size - 36);
    ctx.strokeStyle = 'rgba(201, 161, 72, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, size - 64, size - 64);
    ctx.strokeStyle = 'rgba(14, 76, 75, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 46, size - 92, size - 92);

    // 8 slender radial gold & turquoise structural seam lines
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * size * 0.7, cy + Math.sin(ang) * size * 0.7);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(182, 138, 48, 0.42)' : 'rgba(95, 163, 170, 0.34)';
      ctx.lineWidth = i % 2 === 0 ? 3.5 : 2;
      ctx.stroke();
    }

    // Central 8-point geometric Medina star rosette
    ctx.save();
    ctx.translate(cx, cy);
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.rotate(k * (Math.PI / 4));
      ctx.fillStyle = k === 0 ? 'rgba(201, 161, 72, 0.22)' : 'rgba(95, 163, 170, 0.18)';
      ctx.strokeStyle = 'rgba(180, 136, 46, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-66, -66, 132, 132);
      ctx.strokeRect(-66, -66, 132, 132);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#0e4c4b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d4af37';
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared square inverted-pyramid lotus canopy geometry (10.8m × 10.8m open span).
 * Origin (0,0,0) sits right at the capital hinge so scaling X/Z folds it gracefully
 * upward into a slender sculptural white-and-gold Medina tower at night.
 */
function createUmbrellaCanopyGeometry(size = 10.8, centerLift = 0.05, rimLift = 1.95, cornerDrop = 0.25): THREE.BufferGeometry {
  const half = size / 2;
  const seg = 16;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / half; // -1..1
    const nz = z / half; // -1..1
    const cheb = Math.max(Math.abs(nx), Math.abs(nz));
    const rad = Math.min(1.42, Math.hypot(nx, nz));
    // Sculpted inverted lotus dish rising outward, with graceful gentle corner droop
    const arch = Math.pow(cheb, 0.85) * rimLift;
    const scallop = Math.pow(Math.max(0, rad - 0.85), 1.6) * cornerDrop;
    const ripple = Math.sin(Math.atan2(nz, nx) * 8) * 0.05 * cheb;
    const y = centerLift + arch - scallop + ripple;
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 12 Monumental Al-Masjid an-Nabawi (Medina)–inspired retractable shading umbrellas
 * arranged across the grand white-marble Sahn Courtyard:
 * - Instanced carved octagonal plinths, fluted white-marble columns, gold/turquoise
 *   geometric capitals, and warm glowing night lantern bands (4 draw calls total).
 * - Sculpted 10.8m × 10.8m lotus-ribbed PTFE canopies that gracefully shade the
 *   courtyard during Dawn/Midday/Golden and fold into lotus towers at Night
 *   (click any umbrella to toggle open/fold anytime).
 */
export function CourtyardUmbrellas({
  plasterBump,
  isNight,
  onHoverHint,
}: CourtyardUmbrellasProps) {
  const [overrideOpen, setOverrideOpen] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);

  const plinthRef = useRef<THREE.InstancedMesh>(null);
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const collarRef = useRef<THREE.InstancedMesh>(null);
  const glowBandRef = useRef<THREE.InstancedMesh>(null);
  const canopyRefs = useRef<(THREE.Group | null)[]>([]);
  const openRef = useRef(isNight ? 0.16 : 1.0);

  // Reset manual toggle when visitor switches time of day
  useEffect(() => {
    setOverrideOpen(null);
  }, [isNight]);

  const targetOpen = overrideOpen !== null ? (overrideOpen ? 1.0 : 0.16) : isNight ? 0.16 : 1.0;

  const canopyTex = useMemo(() => createMedinaUmbrellaTexture(), []);
  const canopyGeo = useMemo(() => createUmbrellaCanopyGeometry(10.8, 0.05, 1.95, 0.28), []);
  const finialGeo = useMemo(() => createGoldFinialCrescentGeometry(0.92), []);

  const ribSpecs = useMemo(() => {
    const specs: { ang: number; len: number; yEnd: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const isCorner = i % 2 === 1;
      const reach = isCorner ? Math.hypot(5.32, 5.32) : 5.32;
      const yEnd = isCorner ? 1.72 : 1.96;
      specs.push({ ang, len: Math.hypot(reach, yEnd), yEnd });
    }
    return specs;
  }, []);

  useEffect(
    () => () => {
      canopyTex.dispose();
      canopyGeo.dispose();
      finialGeo.dispose();
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [canopyTex, canopyGeo, finialGeo, onHoverHint],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);

    UMBRELLA_POSITIONS.forEach(([x, z], i) => {
      // Octagonal carved white-marble plinth base
      m.compose(new THREE.Vector3(x, 0.48, z), q, one);
      plinthRef.current?.setMatrixAt(i, m);
      // Tall white-marble structural column shaft
      m.compose(new THREE.Vector3(x, 5.15, z), q, one);
      shaftRef.current?.setMatrixAt(i, m);
      // Turquoise & antique-gold capital collar ring
      m.compose(new THREE.Vector3(x, 9.18, z), q, one);
      collarRef.current?.setMatrixAt(i, m);
      // Warm night architectural uplight band
      m.compose(new THREE.Vector3(x, 8.75, z), q, one);
      glowBandRef.current?.setMatrixAt(i, m);
    });

    if (plinthRef.current) plinthRef.current.instanceMatrix.needsUpdate = true;
    if (shaftRef.current) shaftRef.current.instanceMatrix.needsUpdate = true;
    if (collarRef.current) collarRef.current.instanceMatrix.needsUpdate = true;
    if (glowBandRef.current) glowBandRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const cur = openRef.current;
    if (Math.abs(cur - targetOpen) > 0.0005) {
      openRef.current = dampValue(cur, targetOpen, 3.2, dt);
    } else if (cur !== targetOpen) {
      openRef.current = targetOpen;
    }

    const open = openRef.current;
    const sxz = 0.13 + 0.87 * open;
    const sy = 1.62 - 0.62 * open;
    for (let i = 0; i < UMBRELLA_POSITIONS.length; i++) {
      const grp = canopyRefs.current[i];
      if (grp) {
        grp.scale.set(sxz, sy, sxz);
      }
    }
  });

  const hintText = targetOpen > 0.5
    ? 'Medina Shading Umbrella (Open) — Click to fold'
    : 'Medina Shading Umbrella (Folded) — Click to open';

  useEffect(() => {
    if (hovered) onHoverHint?.(hintText);
  }, [hovered, hintText, onHoverHint]);

  const bindInteract = {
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
      setOverrideOpen((prev) => {
        const currentIsOpen = prev !== null ? prev : !isNight;
        return !currentIsOpen;
      });
    },
  };

  return (
    <group>
      {/* Instanced Carved White-Marble Plinth Bases */}
      <instancedMesh castShadow receiveShadow ref={plinthRef} args={[undefined, undefined, UMBRELLA_POSITIONS.length]} {...bindInteract}>
        <cylinderGeometry args={[0.82, 1.02, 0.96, 8]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.58} />
      </instancedMesh>

      {/* Instanced Tall Fluted White-Marble Columns */}
      <instancedMesh castShadow receiveShadow ref={shaftRef} args={[undefined, undefined, UMBRELLA_POSITIONS.length]} {...bindInteract}>
        <cylinderGeometry args={[0.52, 0.58, 8.4, 16]} />
        <meshStandardMaterial
          color={WHITE_MARBLE}
          bumpMap={plasterBump}
          bumpScale={0.008}
          roughness={0.42}
          metalness={0.04}
        />
      </instancedMesh>

      {/* Instanced Turquoise & Gold Geometric Capital Collars */}
      <instancedMesh castShadow receiveShadow ref={collarRef} args={[undefined, undefined, UMBRELLA_POSITIONS.length]}>
        <cylinderGeometry args={[0.96, 0.58, 0.72, 8]} />
        <meshStandardMaterial color={TURQUOISE_INLAY} roughness={0.48} metalness={0.18} />
      </instancedMesh>

      {/* Instanced Warm Architectural Lantern Glow Bands beneath Each Canopy */}
      <instancedMesh ref={glowBandRef} args={[undefined, undefined, UMBRELLA_POSITIONS.length]}>
        <cylinderGeometry args={[0.62, 0.62, 0.28, 16]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffd27d"
          emissiveIntensity={isNight ? 2.1 : 0.22}
          roughness={0.22}
        />
      </instancedMesh>

      {/* 12 Animated Retractable Square Lotus PTFE Canopies */}
      {UMBRELLA_POSITIONS.map(([x, z], idx) => (
        <group
          key={`umb-${idx}`}
          ref={(el) => {
            canopyRefs.current[idx] = el;
          }}
          position={[x, 9.48, z]}
          {...bindInteract}
        >
          {/* Main Sculpted Square PTFE Canopy */}
          <mesh castShadow receiveShadow geometry={canopyGeo}>
            <meshStandardMaterial
              map={canopyTex}
              color="#fffdf8"
              emissive={isNight ? '#ffdfa8' : '#fffdf8'}
              emissiveIntensity={isNight ? 0.22 : 0.08}
              roughness={0.72}
              metalness={0.04}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Subtle Underside Gold Structural Ribs Fanning to Corners & Mid-Edges */}
          {ribSpecs.map((rib, ri) => {
            const reach = Math.sqrt(Math.max(0.01, rib.len * rib.len - rib.yEnd * rib.yEnd));
            const pitch = Math.atan2(rib.yEnd, reach);
            return (
              <group key={ri} rotation={[0, rib.ang, 0]}>
                <mesh position={[reach / 2, rib.yEnd / 2 - 0.04, 0]} rotation={[0, 0, pitch]}>
                  <boxGeometry args={[rib.len, 0.065, 0.09]} />
                  <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.76} roughness={0.26} />
                </mesh>
              </group>
            );
          })}

          {/* Central Gilded Spire & Crescent Finial */}
          <mesh castShadow geometry={finialGeo} position={[0, 0.35, 0]}>
            <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.8} roughness={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
