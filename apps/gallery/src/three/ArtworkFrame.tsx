import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { ArtworkV1 } from '../contracts/artwork';
import { createArchMouldingShape, createPointedArchShape } from './shapes';
import { Label } from './Label';

interface ArtworkFrameProps {
  artwork: ArtworkV1;
  position: [number, number, number];
  rotationY?: number;
  onSelect: (artwork: ArtworkV1, worldPos: [number, number, number], rotationY: number) => void;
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
}: ArtworkFrameProps) {
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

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
  const nicheSpring = position[1] + frameHeight / 2 + 0.45;
  const nicheRise = 1.15;
  const nicheShape = useMemo(
    () => createPointedArchShape(nicheW, nicheSpring, nicheRise),
    [nicheW, nicheSpring, nicheRise],
  );
  const nicheMoulding = useMemo(
    () => createArchMouldingShape(nicheW + 0.28, nicheSpring + 0.14, nicheRise + 0.14, 0.14),
    [nicheW, nicheSpring, nicheRise],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Arched white niche + raised moulding */}
      <group position={[0, -position[1] + 0.001, -0.11]}>
        <mesh>
          <shapeGeometry args={[nicheShape, 20]} />
          <meshStandardMaterial color="#f0f0ec" roughness={0.95} />
        </mesh>
        <mesh>
          <extrudeGeometry
            args={[
              nicheMoulding,
              { depth: 0.055, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 20 },
            ]}
          />
          <meshStandardMaterial color="#ffffff" roughness={0.86} />
        </mesh>
      </group>

      {/* Slim matte white frame */}
      <mesh
        material={frameMat}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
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
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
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
    </group>
  );
}
