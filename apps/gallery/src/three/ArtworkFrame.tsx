import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import type { ArtworkV1 } from '../contracts/artwork';
import { createPointedArchShape } from './shapes';

interface ArtworkFrameProps {
  artwork: ArtworkV1;
  position: [number, number, number];
  rotationY?: number;
  onSelect: (artwork: ArtworkV1, worldPos: [number, number, number], rotationY: number) => void;
}

/**
 * Reusable 3D museum frame component.
 * Renders an Artwork v1 SVG onto a crisp CanvasTexture with a brushed-gold/bronze frame
 * and dedicated museum spotlight.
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
    const img = new Image();
    const svgBlob = new Blob([artwork.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      if (!active) {
        URL.revokeObjectURL(url);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1024, 1024);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setTexture(tex);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;

    return () => {
      active = false;
      URL.revokeObjectURL(url);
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
        emissiveIntensity: hovered ? 0.12 : 0,
      }),
    [hovered],
  );

  // Shallow pointed-arch niche recessed behind each artwork (floor to above frame).
  const nicheShape = useMemo(
    () => createPointedArchShape(frameWidth + 1.3, position[1] + frameHeight / 2 + 0.5, 1.2),
    [frameWidth, frameHeight, position],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Arched white niche */}
      <mesh position={[0, -position[1] + 0.001, -0.1]}>
        <shapeGeometry args={[nicheShape, 24]} />
        <meshStandardMaterial color="#f0f0ed" roughness={0.95} />
      </mesh>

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

      {/* Artwork canvas plane */}
      <mesh
        position={[0, 0, 0.045]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(artwork, position, rotationY);
        }}
      >
        <planeGeometry args={[frameWidth, frameHeight]} />
        {texture ? (
          <meshStandardMaterial map={texture} roughness={0.45} metalness={0.05} />
        ) : (
          <meshStandardMaterial color={artwork.palette.background} />
        )}
      </mesh>

      {/* Museum placard below frame */}
      <mesh position={[0, -frameHeight / 2 - 0.42, 0.03]}>
        <boxGeometry args={[1.6, 0.36, 0.03]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>
      <Text
        position={[0, -frameHeight / 2 - 0.4, 0.05]}
        fontSize={0.1}
        letterSpacing={0.06}
        color="#55554f"
        anchorX="center"
        anchorY="middle"
        maxWidth={1.45}
      >
        {artwork.title.en}
      </Text>

      {/* Dedicated museum spotlight */}
      <pointLight
        position={[0, frameHeight / 2 + 1.4, 1.8]}
        intensity={hovered ? 3.6 : 2.4}
        distance={7}
        color="#ffffff"
      />
    </group>
  );
}
