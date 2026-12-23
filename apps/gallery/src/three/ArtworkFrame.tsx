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

const ARTWORK_TEX_CACHE = new Map<string, THREE.CanvasTexture>();
const IMAGE_TEX_CACHE = new Map<string, THREE.Texture>();
const IMAGE_LOADER = new THREE.TextureLoader();
const ARTWORK_TEX_SIZE = 1024;

interface NicheGeoBundle {
  nicheBackGeo: THREE.ShapeGeometry;
  nicheMouldingGeo: THREE.ExtrudeGeometry;
  outerTurquoiseGeo: THREE.ExtrudeGeometry;
}
const NICHE_GEO_CACHE = new Map<string, NicheGeoBundle>();

function getOrCreateNicheGeos(
  nicheW: number,
  nicheSpring: number,
  nicheRise: number,
): NicheGeoBundle {
  const key = `${nicheW.toFixed(2)}:${nicheSpring.toFixed(2)}:${nicheRise.toFixed(2)}`;
  const cached = NICHE_GEO_CACHE.get(key);
  if (cached) return cached;

  const nicheShape = createPointedArchShape(nicheW, nicheSpring, nicheRise);
  const nicheMoulding = createArchMouldingShape(nicheW + 0.28, nicheSpring + 0.14, nicheRise + 0.14, 0.14);
  const outerTurquoiseArch = createArchMouldingShape(nicheW + 0.72, nicheSpring + 0.34, nicheRise + 0.34, 0.22);

  const bundle: NicheGeoBundle = {
    nicheBackGeo: new THREE.ShapeGeometry(nicheShape, 20),
    nicheMouldingGeo: new THREE.ExtrudeGeometry(nicheMoulding, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 20,
    }),
    outerTurquoiseGeo: new THREE.ExtrudeGeometry(outerTurquoiseArch, {
      depth: 0.03,
      bevelEnabled: false,
      curveSegments: 20,
    }),
  };
  NICHE_GEO_CACHE.set(key, bundle);
  return bundle;
}

// Shared static museum frame & niche materials (zero duplicate material allocations)
const NICHE_BACK_MAT = new THREE.MeshStandardMaterial({
  color: '#f5f1ea',
  roughness: 0.94,
  side: THREE.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});
const OUTER_TURQUOISE_MAT = new THREE.MeshStandardMaterial({ color: '#cde4e7', roughness: 0.82 });
const NICHE_MOULDING_MAT = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86 });
const GOLD_CREST_MAT = new THREE.MeshStandardMaterial({
  color: '#c9964c',
  metalness: 0.58,
  roughness: 0.34,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});
const IVORY_CREST_MAT = new THREE.MeshStandardMaterial({
  color: '#f6f1e6',
  roughness: 0.78,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});
const PLAQUE_MAT = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });

const CREST_OUTER_GEO = new THREE.CircleGeometry(0.31, 20);
const CREST_INNER_GEO = new THREE.CircleGeometry(0.24, 20);
const CREST_RING_GEO = new THREE.RingGeometry(0.1, 0.145, 8);
const PLAQUE_GEO = new THREE.BoxGeometry(1.6, 0.36, 0.03);

/**
 * Lightweight, reusable 3D museum frame component.
 * Uses cached 1024px SVG textures, shared niche geometries/materials, and
 * subtle emissiveMap illumination so Mosque + Embedded Rotunda share assets
 * at maximum sharpness and near-zero duplicate GPU cost.
 */
export function ArtworkFrame({
  artwork,
  position,
  rotationY = 0,
  onSelect,
  onHoverHint,
}: ArtworkFrameProps) {
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.Texture | null>(() => {
    if (artwork.pngPreviewUrl) return IMAGE_TEX_CACHE.get(artwork.pngPreviewUrl) ?? null;
    return ARTWORK_TEX_CACHE.get(artwork.svg) ?? null;
  });

  useEffect(
    () => () => {
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [onHoverHint],
  );

  useEffect(() => {
    // Fast native path for local CC0 museum photography / raster artworks
    if (artwork.pngPreviewUrl) {
      const url = artwork.pngPreviewUrl;
      const cachedImg = IMAGE_TEX_CACHE.get(url);
      if (cachedImg) {
        setTexture(cachedImg);
        return;
      }
      let active = true;
      IMAGE_LOADER.load(url, (loaded) => {
        if (!active) return;
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = 8;
        loaded.needsUpdate = true;
        IMAGE_TEX_CACHE.set(url, loaded);
        setTexture(loaded);
      });
      return () => {
        active = false;
      };
    }

    const cached = ARTWORK_TEX_CACHE.get(artwork.svg);
    if (cached) {
      setTexture(cached);
      return;
    }

    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      const existing = ARTWORK_TEX_CACHE.get(artwork.svg);
      if (existing) {
        setTexture(existing);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = ARTWORK_TEX_SIZE;
      canvas.height = ARTWORK_TEX_SIZE;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, ARTWORK_TEX_SIZE, ARTWORK_TEX_SIZE);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        ARTWORK_TEX_CACHE.set(artwork.svg, tex);
        setTexture(tex);
      }
    };
    const sizedSvg = artwork.svg.includes('width=')
      ? artwork.svg
      : artwork.svg.replace('<svg ', `<svg width="${ARTWORK_TEX_SIZE}" height="${ARTWORK_TEX_SIZE}" `);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sizedSvg)}`;

    return () => {
      active = false;
    };
  }, [artwork.svg, artwork.pngPreviewUrl]);

  const frameWidth = 3.2;
  const frameHeight = 3.2 / artwork.dimensions.aspectRatio;

  const frameMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.7,
        metalness: 0,
        emissive: '#ffffff',
        emissiveIntensity: 0,
      }),
    [],
  );

  const artMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: artwork.palette.background,
        emissive: '#ffffff',
        emissiveIntensity: 0.22,
        roughness: 0.45,
        metalness: 0.04,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    frameMat.emissiveIntensity = hovered ? 0.14 : 0;
    artMat.emissiveIntensity = texture ? (hovered ? 0.34 : 0.22) : 0;
  }, [hovered, texture, frameMat, artMat]);

  useEffect(() => {
    if (!texture) return;
    artMat.color.set('#ffffff');
    artMat.map = texture;
    artMat.emissiveMap = texture;
    artMat.needsUpdate = true;
  }, [texture, artMat]);

  useEffect(
    () => () => {
      frameMat.dispose();
      artMat.dispose();
    },
    [frameMat, artMat],
  );

  const nicheW = frameWidth + 1.3;
  const nicheBaseY = 0.24; // rests flush above the 0.24m turquoise baseboard skirting
  const nicheSpring = position[1] - nicheBaseY + frameHeight / 2 + 0.45;
  const nicheRise = 1.15;
  const { nicheBackGeo, nicheMouldingGeo, outerTurquoiseGeo } = useMemo(
    () => getOrCreateNicheGeos(nicheW, nicheSpring, nicheRise),
    [nicheW, nicheSpring, nicheRise],
  );

  const pointerProps = {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHovered(true);
      document.body.style.cursor = 'pointer';
      onHoverHint?.(`${artwork.title.en} · ${artwork.title.ar} — Click to inspect & download`);
    },
    onPointerOut: () => {
      setHovered(false);
      document.body.style.cursor = 'auto';
      onHoverHint?.(null);
    },
    onClick: (e: { delta: number; stopPropagation: () => void }) => {
      if (e.delta > 6) return;
      e.stopPropagation();
      onHoverHint?.(null);
      onSelect(artwork, position, rotationY);
    },
  };

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Arched warm-ivory niche flush above skirting + clean Z-separated borders */}
      <group position={[0, -position[1] + nicheBaseY, -0.105]}>
        <mesh geometry={nicheBackGeo} material={NICHE_BACK_MAT} position={[0, 0, 0]} />
        <mesh geometry={outerTurquoiseGeo} material={OUTER_TURQUOISE_MAT} position={[0, 0, 0.012]} />
        <mesh geometry={nicheMouldingGeo} material={NICHE_MOULDING_MAT} position={[0, 0, 0.046]} />
        {/* Decorative Antique-Gold & Ivory Arch-Crown Crest Medallion */}
        <group position={[0, nicheSpring + 0.28, 0.098]}>
          <mesh geometry={CREST_OUTER_GEO} material={GOLD_CREST_MAT} />
          <mesh geometry={CREST_INNER_GEO} material={IVORY_CREST_MAT} position={[0, 0, 0.02]} />
          <mesh geometry={CREST_RING_GEO} material={GOLD_CREST_MAT} position={[0, 0, 0.04]} />
        </group>
      </group>

      {/* Slim matte white frame */}
      <mesh material={frameMat} {...pointerProps}>
        <boxGeometry args={[frameWidth + 0.14, frameHeight + 0.14, 0.08]} />
      </mesh>

      {/* Self-lit artwork canvas plane (zero per-frame dynamic point lights) */}
      <mesh position={[0, 0, 0.056]} material={artMat} {...pointerProps}>
        <planeGeometry args={[frameWidth, frameHeight]} />
      </mesh>

      {/* Museum placard below frame */}
      <mesh geometry={PLAQUE_GEO} material={PLAQUE_MAT} position={[0, -frameHeight / 2 - 0.42, 0.036]} />
      <Label
        position={[0, -frameHeight / 2 - 0.4, 0.068]}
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
