import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { ArtworkV1 } from '../contracts/artwork';
import { createArchMouldingShape, createPointedArchShape } from './shapes';
import { Label } from './Label';
import { VelvetRopeBarrier } from './VelvetRopeBarrier';

interface ArtworkFrameProps {
  artwork: ArtworkV1;
  position: [number, number, number];
  rotationY?: number;
  onSelect: (artwork: ArtworkV1, worldPos: [number, number, number], rotationY: number) => void;
  onHoverHint?: (hint: string | null) => void;
}

/**
 * Lightweight, reusable 3D museum frame component.
 * Uses subtle emissiveMap illumination instead of per-frame point lights so
 * dozens of artworks stay bright and gallery-lit at near-zero GPU cost.
 */
export function ArtworkFrame({
  artwork,
  position,
  rotationY = 0,
  onSelect,
  onHoverHint,
}: ArtworkFrameProps) {
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(
    () => () => {
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [onHoverHint],
  );

  useEffect(() => {
    let active = true;
    let createdTex: THREE.CanvasTexture | null = null;
    const img = new Image();

    img.onload = () => {
      if (!active) return;
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 768;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 768, 768);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        createdTex = tex;
        setTexture(tex);
      }
    };
    const sizedSvg = artwork.svg.includes('width=')
      ? artwork.svg
      : artwork.svg.replace('<svg ', '<svg width="768" height="768" ');
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sizedSvg)}`;

    return () => {
      active = false;
      createdTex?.dispose();
    };
  }, [artwork.svg]);

  const frameWidth = 3.2;
  const frameHeight = 3.2 / artwork.dimensions.aspectRatio;

  const frameMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.7,
        metalness: 0,
        emissive: '#ffffff',
        emissiveIntensity: hovered ? 0.14 : 0,
      }),
    [hovered],
  );

  useEffect(() => () => frameMat.dispose(), [frameMat]);

  const nicheW = frameWidth + 1.3;
  const nicheBaseY = 0.24; // rests flush above the 0.24m turquoise baseboard skirting
  const nicheSpring = position[1] - nicheBaseY + frameHeight / 2 + 0.45;
  const nicheRise = 1.15;
  const nicheShape = useMemo(
    () => createPointedArchShape(nicheW, nicheSpring, nicheRise),
    [nicheW, nicheSpring, nicheRise],
  );
  const nicheMoulding = useMemo(
    () => createArchMouldingShape(nicheW + 0.28, nicheSpring + 0.14, nicheRise + 0.14, 0.14),
    [nicheW, nicheSpring, nicheRise],
  );
  const outerTurquoiseArch = useMemo(
    () => createArchMouldingShape(nicheW + 0.72, nicheSpring + 0.34, nicheRise + 0.34, 0.22),
    [nicheW, nicheSpring, nicheRise],
  );
  const nicheBackGeo = useMemo(() => new THREE.ShapeGeometry(nicheShape, 20), [nicheShape]);
  const nicheMouldingGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(nicheMoulding, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
        curveSegments: 20,
      }),
    [nicheMoulding],
  );
  const outerTurquoiseGeo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(outerTurquoiseArch, {
        depth: 0.036,
        bevelEnabled: false,
        curveSegments: 20,
      }),
    [outerTurquoiseArch],
  );

  useEffect(
    () => () => {
      nicheBackGeo.dispose();
      nicheMouldingGeo.dispose();
      outerTurquoiseGeo.dispose();
    },
    [nicheBackGeo, nicheMouldingGeo, outerTurquoiseGeo],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Arched warm-ivory niche flush above skirting + clean Z-separated borders */}
      <group position={[0, -position[1] + nicheBaseY, -0.095]}>
        <mesh geometry={nicheBackGeo} position={[0, 0, 0.004]}>
          <meshStandardMaterial color="#f5f1ea" roughness={0.94} />
        </mesh>
        <mesh geometry={outerTurquoiseGeo} position={[0, 0, 0.014]}>
          <meshStandardMaterial color="#cde4e7" roughness={0.82} />
        </mesh>
        <mesh geometry={nicheMouldingGeo} position={[0, 0, 0.028]}>
          <meshStandardMaterial color="#ffffff" roughness={0.86} />
        </mesh>
        {/* Decorative Antique-Gold & Ivory Arch-Crown Crest Medallion */}
        <group position={[0, nicheSpring + 0.28, 0.068]}>
          <mesh>
            <circleGeometry args={[0.31, 24]} />
            <meshStandardMaterial color="#c9964c" metalness={0.58} roughness={0.34} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[0.24, 24]} />
            <meshStandardMaterial color="#f6f1e6" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <ringGeometry args={[0.1, 0.145, 8]} />
            <meshStandardMaterial color="#c9964c" metalness={0.58} roughness={0.34} />
          </mesh>
        </group>
      </group>

      {/* Slim matte white frame */}
      <mesh
        material={frameMat}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
          onHoverHint?.(`${artwork.title.en} · ${artwork.title.ar} — Click to inspect & download`);
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
          onHoverHint?.(null);
        }}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onHoverHint?.(null);
          onSelect(artwork, position, rotationY);
        }}
      >
        <boxGeometry args={[frameWidth + 0.14, frameHeight + 0.14, 0.08]} />
      </mesh>

      {/* Self-lit artwork canvas plane (zero per-frame dynamic point lights) */}
      <mesh
        position={[0, 0, 0.045]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
          onHoverHint?.(`${artwork.title.en} · ${artwork.title.ar} — Click to inspect & download`);
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
          onHoverHint?.(null);
        }}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onHoverHint?.(null);
          onSelect(artwork, position, rotationY);
        }}
      >
        <planeGeometry args={[frameWidth, frameHeight]} />
        {texture ? (
          <meshStandardMaterial
            key="art-tex"
            map={texture}
            emissive="#ffffff"
            emissiveMap={texture}
            emissiveIntensity={hovered ? 0.34 : 0.22}
            roughness={0.45}
            metalness={0.04}
          />
        ) : (
          <meshStandardMaterial key="art-fallback" color={artwork.palette.background} />
        )}
      </mesh>

      {/* Museum placard below frame */}
      <mesh position={[0, -frameHeight / 2 - 0.42, 0.03]}>
        <boxGeometry args={[1.6, 0.36, 0.03]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>
      <Label
        position={[0, -frameHeight / 2 - 0.4, 0.05]}
        fontSize={0.1}
        letterSpacing={0.06}
        color="#55554f"
        anchorX="center"
        anchorY="middle"
        maxWidth={1.45}
      >
        {artwork.title.en}
      </Label>

      {/* Brushed-Gold Museum Stanchions with Draped Crimson-Velvet Ropes */}
      <group position={[0, -position[1], 0]}>
        <VelvetRopeBarrier width={3.8} distanceFromWall={1.15} postCount={3} />
      </group>
    </group>
  );
}
