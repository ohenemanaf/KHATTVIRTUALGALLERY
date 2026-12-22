import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import type { ArtworkV1 } from '../contracts/artwork';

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

  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: hovered ? '#e0be66' : '#b89446',
        metalness: 0.78,
        roughness: 0.24,
      }),
    [hovered],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Outer metallic museum frame */}
      <mesh
        material={goldMat}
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
        <boxGeometry args={[frameWidth + 0.32, frameHeight + 0.32, 0.12]} />
      </mesh>

      {/* Recessed museum mat / passe-partout */}
      <mesh position={[0, 0, 0.055]}>
        <planeGeometry args={[frameWidth + 0.16, frameHeight + 0.16]} />
        <meshStandardMaterial color="#f5f1e8" roughness={0.85} />
      </mesh>

      {/* Artwork canvas plane */}
      <mesh
        position={[0, 0, 0.07]}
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
        <boxGeometry args={[1.6, 0.36, 0.04]} />
        <meshStandardMaterial color="#181a1f" roughness={0.6} />
      </mesh>
      <Text
        position={[0, -frameHeight / 2 - 0.4, 0.06]}
        fontSize={0.11}
        color="#f8f5ef"
        anchorX="center"
        anchorY="middle"
        maxWidth={1.45}
      >
        {artwork.title.en}
      </Text>

      {/* Dedicated museum spotlight */}
      <pointLight
        position={[0, frameHeight / 2 + 1.4, 1.8]}
        intensity={hovered ? 4.5 : 2.8}
        distance={7}
        color="#fff6e0"
      />
    </group>
  );
}
