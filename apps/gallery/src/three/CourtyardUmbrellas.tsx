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

/** Full-span quadrant dimensions so all 4 umbrellas meet seamlessly edge-to-edge across the 75m × 49m plaza. */
const CANOPY_W = 37.8;
const CANOPY_D = 24.8;

/**
 * Procedural 1024×1024 weatherproof translucent PTFE & skylight-oculi texture:
 * - Warm sunlit ivory membrane blocks rain completely
 * - Delicate translucent geometric Mashrabiya star-lattice skylight panels ("micro-oculi")
 *   let golden sunlight gently filter across the white marble courtyard floor
 * - Refined turquoise & antique-gold architectural border seams & central star rosette
 */
function createMedinaUmbrellaTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    // Warm translucent ivory architectural membrane gradient
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.72);
    bg.addColorStop(0, 'rgba(255, 253, 246, 0.96)');
    bg.addColorStop(0.55, 'rgba(248, 244, 234, 0.86)');
    bg.addColorStop(1, 'rgba(235, 229, 214, 0.94)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle pleated radial fold shading
    const pleats = 36;
    for (let i = 0; i < pleats; i++) {
      const a0 = (i / pleats) * Math.PI * 2;
      const a1 = ((i + 1) / pleats) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * size * 0.8, cy + Math.sin(a0) * size * 0.8);
      ctx.lineTo(cx + Math.cos(a1) * size * 0.8, cy + Math.sin(a1) * size * 0.8);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(201, 161, 72, 0.045)' : 'rgba(72, 98, 108, 0.032)';
      ctx.fill();
    }

    // Translucent skylight perforations (rain-proof glazed geometric micro-oculi letting sunlight filter through)
    const drawSkylightStar = (sx: number, sy: number, r: number) => {
      ctx.save();
      ctx.translate(sx, sy);
      // Warm sun-filtering sky glass core
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
      glow.addColorStop(0, 'rgba(232, 248, 255, 0.95)');
      glow.addColorStop(0.65, 'rgba(255, 248, 224, 0.9)');
      glow.addColorStop(1, 'rgba(201, 161, 72, 0.5)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        const rad = k % 2 === 0 ? r : r * 0.62;
        if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 138, 48, 0.62)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    };

    // Inner & outer rings of translucent geometric skylight micro-oculi
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + Math.PI / 8;
      drawSkylightStar(cx + Math.cos(ang) * 205, cy + Math.sin(ang) * 205, 32);
    }
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8;
      drawSkylightStar(cx + Math.cos(ang) * 355, cy + Math.sin(ang) * 355, 22);
    }

    // Perimeter turquoise & antique-gold drainage border channels
    ctx.strokeStyle = 'rgba(95, 163, 170, 0.58)';
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, size - 48, size - 48);
    ctx.strokeStyle = 'rgba(201, 161, 72, 0.78)';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, size - 96, size - 96);
    ctx.strokeStyle = 'rgba(14, 76, 75, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(72, 72, size - 144, size - 144);

    // 8 slender radial gold & turquoise structural seam lines
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * size * 0.72, cy + Math.sin(ang) * size * 0.72);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(182, 138, 48, 0.45)' : 'rgba(95, 163, 170, 0.36)';
      ctx.lineWidth = i % 2 === 0 ? 5 : 3;
      ctx.stroke();
    }

    // Central 8-point geometric Medina star rosette
    ctx.save();
    ctx.translate(cx, cy);
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.rotate(k * (Math.PI / 4));
      ctx.fillStyle = k === 0 ? 'rgba(201, 161, 72, 0.24)' : 'rgba(95, 163, 170, 0.18)';
      ctx.strokeStyle = 'rgba(180, 136, 46, 0.7)';
      ctx.lineWidth = 4;
      ctx.fillRect(-108, -108, 216, 216);
      ctx.strokeRect(-108, -108, 216, 216);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#0e4c4b';
    ctx.fill();
    ctx.lineWidth = 5;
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
 * Matching alpha map so the geometric star micro-oculi softly transmit daylight
 * while the surrounding membrane remains weatherproof and luminous.
 */
function createMedinaUmbrellaAlphaTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Solid weatherproof membrane ~0.88 opacity so it looks rich & protective while glowing softly
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const punchLight = (sx: number, sy: number, r: number) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = '#929292'; // glazed translucent glass aperture (~57% opacity — sunlit glow!)
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        const rad = k % 2 === 0 ? r : r * 0.62;
        if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + Math.PI / 8;
      punchLight(cx + Math.cos(ang) * 102.5, cy + Math.sin(ang) * 102.5, 16);
    }
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8;
      punchLight(cx + Math.cos(ang) * 177.5, cy + Math.sin(ang) * 177.5, 11);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared rectangular vaulted lotus canopy geometry (37.8m × 24.8m open span).
 * Sloped eaves direct rainwater smoothly off the outer perimeter while the 4 canopies
 * kiss seamlessly edge-to-edge across the entire 75m × 49m courtyard plaza.
 */
function createUmbrellaCanopyGeometry(
  width = CANOPY_W,
  depth = CANOPY_D,
  centerLift = 0.08,
  rimLift = 2.4,
  eaveDrop = 0.35,
): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const segX = 20;
  const segZ = 16;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / hw; // -1..1
    const nz = z / hd; // -1..1
    const cheb = Math.max(Math.abs(nx), Math.abs(nz));
    const rad = Math.min(1.42, Math.hypot(nx, nz));
    // Gentle vaulted dish rising to the perimeter with sloped drip eaves directing rain outward
    const arch = Math.pow(cheb, 0.82) * rimLift;
    const scallop = Math.pow(Math.max(0, rad - 0.82), 1.65) * eaveDrop;
    const ripple = Math.sin(Math.atan2(nz, nx) * 8) * 0.06 * cheb;
    pos.setY(i, centerLift + arch - scallop + ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 4 Colossal Full-Coverage Translucent Medina Shading Umbrellas:
 * - Together cover 100% of the 75m × 49m courtyard plaza edge-to-edge so rain drains outside
 * - Delicate translucent glazed star micro-oculi filter golden sunlight through overhead
 * - Instanced marble columns, octagonal plinths, turquoise/gold capitals & night uplights
 * - Fold gracefully into slender sculpted lotus towers at Night (click any umbrella to toggle)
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
  const openRef = useRef(isNight ? 0.14 : 1.0);

  // Reset manual toggle when visitor switches time of day
  useEffect(() => {
    setOverrideOpen(null);
  }, [isNight]);

  const targetOpen = overrideOpen !== null ? (overrideOpen ? 1.0 : 0.14) : isNight ? 0.14 : 1.0;

  const canopyTex = useMemo(() => createMedinaUmbrellaTexture(), []);
  const canopyAlpha = useMemo(() => createMedinaUmbrellaAlphaTexture(), []);
  const canopyGeo = useMemo(() => createUmbrellaCanopyGeometry(CANOPY_W, CANOPY_D, 0.08, 2.4, 0.35), []);
  const finialGeo = useMemo(() => createGoldFinialCrescentGeometry(1.05), []);

  const ribSpecs = useMemo(() => {
    const hw = CANOPY_W / 2 - 0.15;
    const hd = CANOPY_D / 2 - 0.15;
    const targets: [number, number, number][] = [
      [hw, 2.4, 0],
      [hw, 2.08, hd],
      [0, 2.4, hd],
      [-hw, 2.08, hd],
      [-hw, 2.4, 0],
      [-hw, 2.08, -hd],
      [0, 2.4, -hd],
      [hw, 2.08, -hd],
    ];
    return targets.map(([tx, ty, tz]) => {
      const horiz = Math.hypot(tx, tz);
      const len = Math.hypot(horiz, ty);
      const yaw = Math.atan2(-tz, tx);
      const pitch = Math.atan2(ty, horiz);
      return { horiz, len, yaw, pitch, ty };
    });
  }, []);

  useEffect(
    () => () => {
      canopyTex.dispose();
      canopyAlpha.dispose();
      canopyGeo.dispose();
      finialGeo.dispose();
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [canopyTex, canopyAlpha, canopyGeo, finialGeo, onHoverHint],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);

    UMBRELLA_POSITIONS.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x, 0.48, z), q, one);
      plinthRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 5.05, z), q, one);
      shaftRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 9.0, z), q, one);
      collarRef.current?.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 8.58, z), q, one);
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
      openRef.current = dampValue(cur, targetOpen, 3.0, dt);
    } else if (cur !== targetOpen) {
      openRef.current = targetOpen;
    }

    const open = openRef.current;
    const sxz = 0.08 + 0.92 * open;
    const sy = 1.65 - 0.65 * open;
    for (let i = 0; i < UMBRELLA_POSITIONS.length; i++) {
      const grp = canopyRefs.current[i];
      if (grp) {
        grp.scale.set(sxz, sy, sxz);
      }
    }
  });

  const hintText = targetOpen > 0.5
    ? 'Full-Span Translucent Medina Canopy (Open) — Click to fold'
    : 'Full-Span Translucent Medina Canopy (Folded) — Click to open';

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
        <cylinderGeometry args={[0.88, 1.08, 0.96, 8]} />
        <meshStandardMaterial color={TRIM_GREY} roughness={0.58} />
      </instancedMesh>

      {/* Instanced Tall Fluted White-Marble Columns */}
      <instancedMesh castShadow receiveShadow ref={shaftRef} args={[undefined, undefined, UMBRELLA_POSITIONS.length]} {...bindInteract}>
        <cylinderGeometry args={[0.56, 0.62, 8.2, 16]} />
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
        <cylinderGeometry args={[1.05, 0.62, 0.72, 8]} />
        <meshStandardMaterial color={TURQUOISE_INLAY} roughness={0.48} metalness={0.18} />
      </instancedMesh>

      {/* Instanced Warm Architectural Lantern Glow Bands beneath Each Canopy */}
      <instancedMesh ref={glowBandRef} args={[undefined, undefined, UMBRELLA_POSITIONS.length]}>
        <cylinderGeometry args={[0.66, 0.66, 0.28, 16]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffd27d"
          emissiveIntensity={isNight ? 2.15 : 0.24}
          roughness={0.22}
        />
      </instancedMesh>

      {/* 4 Colossal Translucent Rain-Proof Sun-Filtering Canopies */}
      {UMBRELLA_POSITIONS.map(([x, z], idx) => (
        <group
          key={`umb-${idx}`}
          ref={(el) => {
            canopyRefs.current[idx] = el;
          }}
          position={[x, 9.3, z]}
          {...bindInteract}
        >
          {/* Main Translucent Rectangular PTFE Canopy with Glazed Star Micro-Oculi */}
          <mesh castShadow receiveShadow geometry={canopyGeo}>
            <meshStandardMaterial
              map={canopyTex}
              alphaMap={canopyAlpha}
              transparent
              opacity={isNight ? 0.94 : 0.88}
              depthWrite
              color="#fffdf8"
              emissive={isNight ? '#ffdfa8' : '#fff6e2'}
              emissiveIntensity={isNight ? 0.2 : 0.26}
              roughness={0.68}
              metalness={0.04}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* 8 Underside Brushed-Gold Structural Ribs Spanning Full Quadrant Canopy */}
          {ribSpecs.map((rib, ri) => (
            <group key={ri} rotation={[0, rib.yaw, 0]}>
              <mesh position={[rib.horiz / 2, rib.ty / 2 - 0.06, 0]} rotation={[0, 0, rib.pitch]}>
                <boxGeometry args={[rib.len, 0.09, 0.14]} />
                <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.76} roughness={0.26} />
              </mesh>
            </group>
          ))}

          {/* Central Gilded Spire & Crescent Finial */}
          <mesh castShadow geometry={finialGeo} position={[0, 0.38, 0]}>
            <meshStandardMaterial color={ANTIQUE_GOLD} metalness={0.8} roughness={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
