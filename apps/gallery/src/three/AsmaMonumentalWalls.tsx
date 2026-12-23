import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import { NAMES99, VERSES } from '../data/khattStudioData';
import { toArabicDigits } from '../data/quranPaginator';
import { VelvetRopeBarrier } from './VelvetRopeBarrier';

interface AsmaMonumentalWallsProps {
  onOpenAsmaModal?: (tab: 'names' | 'verses') => void;
  onHoverHint?: (hint: string | null) => void;
}

const ALABASTER = '#fcf7ea';
const GOLD = '#c9a148';
const GOLD_DARK = '#8f6b24';
const EMERALD = '#0e4c4b';
const TURQUOISE_FRAME = '#cbe4e7';
const QURAN_FONT = '"KFGQPC Uthmanic", Amiri, serif';

/** Single-atlas 2048×2048 texture of all 99 Names of Allah (11 × 9 RTL grid, 1 GPU draw call). */
function createNames99AtlasTexture(): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm alabaster parchment ground
    ctx.fillStyle = ALABASTER;
    ctx.fillRect(0, 0, size, size);

    // Double turquoise & antique-gold architectural border
    ctx.strokeStyle = '#6ba7ae';
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, size - 48, size - 48);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 8;
    ctx.strokeRect(50, 50, size - 100, size - 100);

    // Grand Emerald-Teal & Gold Header Cartouche
    const hx = 100;
    const hy = 92;
    const hw = size - 200;
    const hh = 210;
    ctx.fillStyle = EMERALD;
    ctx.fillRect(hx, hy, hw, hh);
    ctx.strokeStyle = '#e0bd66';
    ctx.lineWidth = 6;
    ctx.strokeRect(hx + 12, hy + 12, hw - 24, hh - 24);

    ctx.fillStyle = '#f6df9b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `400 84px ${QURAN_FONT}`;
    ctx.fillText('أَسْمَاءُ اللَّهِ الْحُسْنَى', size / 2, hy + 88);

    ctx.fillStyle = '#d9ecea';
    ctx.font = '600 32px Inter, system-ui, sans-serif';
    ctx.fillText('99 NAMES OF ALLAH  ·  CLICK TO EXPLORE & CREATE', size / 2, hy + 162);

    // 11 × 9 RTL Medallion Grid (1 الرحمن top-right -> 99 الصبور bottom-left)
    const cols = 9;
    const rows = 11;
    const gridX = 88;
    const gridY = 340;
    const gridW = size - 176;
    const gridH = size - 446;
    const cellW = gridW / cols;
    const cellH = gridH / rows;

    NAMES99.forEach((entry, idx) => {
      const row = Math.floor(idx / cols);
      const colFromRight = idx % cols;
      const col = cols - 1 - colFromRight;
      const cx = gridX + col * cellW + cellW / 2;
      const cy = gridY + row * cellH + cellH / 2;
      const rw = cellW * 0.44;
      const rh = cellH * 0.41;

      // Subtle gilded rounded medallion with crisp high-contrast rim
      ctx.fillStyle = idx % 2 === 0 ? '#fffdf6' : '#f1f7f6';
      ctx.strokeStyle = '#b88c32';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Index badge at top rim
      ctx.fillStyle = '#7b5816';
      ctx.font = '700 20px Amiri, serif';
      ctx.fillText(toArabicDigits(idx + 1), cx, cy - rh + 18);

      // Sharpened Arabic Name calligraphy for distance legibility
      ctx.fillStyle = '#082423';
      ctx.font = `400 ${entry.ar.length > 12 ? 28 : 36}px ${QURAN_FONT}`;
      ctx.fillText(entry.ar, cx, cy + 9);
    });

    // Bottom subtle gold hairline & caption
    ctx.fillStyle = GOLD_DARK;
    ctx.font = '600 26px Inter, system-ui, sans-serif';
    ctx.fillText('Tap this wall to search all 99 Names, read meanings, or craft wallpapers', size / 2, size - 78);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const FEATURED_SIX_VERSES = [
  VERSES[4], // 94:5 hardship & ease
  VERSES[6], // 13:28 hearts find peace
  VERSES[1], // 24:35 Light of heavens & earth
  VERSES[3], // 20:114 increase me in knowledge
  VERSES[9], // 9:40 do not grieve
  VERSES[16], // 7:156 mercy encompasses all things
];

/** Single-atlas 1536×1536 texture displaying 6 iconic illuminated Quranic verses. */
function createKeyVersesAtlasTexture(): THREE.CanvasTexture {
  const size = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = ALABASTER;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#6ba7ae';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, size - 40, size - 40);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, size - 84, size - 84);

    // Header Cartouche
    const hx = 80;
    const hy = 72;
    const hw = size - 160;
    const hh = 165;
    ctx.fillStyle = '#7e1722';
    ctx.fillRect(hx, hy, hw, hh);
    ctx.strokeStyle = '#e0bd66';
    ctx.lineWidth = 5;
    ctx.strokeRect(hx + 10, hy + 10, hw - 20, hh - 20);

    ctx.fillStyle = '#f8e3a3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `400 66px ${QURAN_FONT}`;
    ctx.fillText('آيَاتٌ مُخْتَارَةٌ مِنَ الْقُرْآنِ', size / 2, hy + 68);

    ctx.fillStyle = '#f3d8da';
    ctx.font = '600 24px Inter, system-ui, sans-serif';
    ctx.fillText('KEY QURANIC VERSES  ·  CLICK TO READ OR OPEN IN MUSHAF', size / 2, hy + 128);

    // 6 Stacked Illuminated Verse Cartouches
    const startY = 278;
    const cardH = 176;
    const gap = 20;
    const cardW = size - 160;

    FEATURED_SIX_VERSES.forEach((v, i) => {
      if (!v) return;
      const y = startY + i * (cardH + gap);
      ctx.fillStyle = i % 2 === 0 ? '#fffdf6' : '#f4f8f8';
      ctx.strokeStyle = '#c8a355';
      ctx.lineWidth = 3;
      ctx.fillRect(hx, y, cardW, cardH);
      ctx.strokeRect(hx, y, cardW, cardH);

      // Emerald left/right corner accents
      ctx.fillStyle = EMERALD;
      ctx.fillRect(hx, y, 12, cardH);
      ctx.fillRect(hx + cardW - 12, y, 12, cardH);

      // Arabic verse
      ctx.fillStyle = '#151c1b';
      ctx.font = `400 48px ${QURAN_FONT}`;
      ctx.fillText(v.ar, size / 2, y + 66);

      // English translation + reference
      ctx.fillStyle = '#534737';
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      ctx.fillText(`“${v.en}”`, size / 2, y + 122);

      ctx.fillStyle = GOLD_DARK;
      ctx.font = '700 20px Inter, system-ui, sans-serif';
      ctx.fillText(v.ref.toUpperCase(), size / 2, y + 154);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Two symmetrical monumental carved alabaster-and-gold tablets mounted flush on the
 * interior South Facade piers facing North (-Z) into the Grand Sanctuary:
 * - East Pier (+8.0): All 99 Names of Allah (أسماء الله الحسنى)
 * - West Pier (-8.0): 6 Iconic Key Quranic Verses (آيات مختارة)
 */
export function AsmaMonumentalWalls({ onOpenAsmaModal, onHoverHint }: AsmaMonumentalWallsProps) {
  const [hovered, setHovered] = useState<'names' | 'verses' | null>(null);
  const [fontsTick, setFontsTick] = useState(0);

  useEffect(
    () => () => {
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [onHoverHint],
  );

  useEffect(() => {
    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) setFontsTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  const namesTex = useMemo(() => createNames99AtlasTexture(), [fontsTick]);
  const versesTex = useMemo(() => createKeyVersesAtlasTexture(), [fontsTick]);

  useEffect(() => () => namesTex.dispose(), [namesTex]);
  useEffect(() => () => versesTex.dispose(), [versesTex]);

  const tabletW = 5.2;
  const tabletH = 5.0;
  const yCenter = 3.45;
  const wallZ = MOSQUE.facadeZ - 0.5;

  const panels: {
    id: 'names' | 'verses';
    x: number;
    tex: THREE.CanvasTexture;
    aria: string;
  }[] = [
    { id: 'names', x: 12.25, tex: namesTex, aria: 'Open 99 Names of Allah' },
    { id: 'verses', x: -12.25, tex: versesTex, aria: 'Open Key Quranic Verses' },
  ];

  return (
    <group>
      {panels.map((p) => {
        const isHot = hovered === p.id;
        return (
          <group
            key={p.id}
            position={[p.x, yCenter, wallZ]}
            rotation={[0, Math.PI, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(p.id);
              document.body.style.cursor = 'pointer';
              onHoverHint?.(
                p.id === 'names'
                  ? '99 Names of Allah · أسماء الله الحسنى — Click to explore & create'
                  : 'Key Quranic Verses · آيات مختارة — Click to read or open in Mushaf',
              );
            }}
            onPointerOut={() => {
              setHovered((cur) => (cur === p.id ? null : cur));
              document.body.style.cursor = 'auto';
              onHoverHint?.(null);
            }}
            onClick={(e) => {
              if (e.delta > 6) return;
              e.stopPropagation();
              onHoverHint?.(null);
              onOpenAsmaModal?.(p.id);
            }}
          >
            {/* Outer Pale Ice-Turquoise Carved Plaster Surround */}
            <mesh receiveShadow position={[0, 0, 0]}>
              <boxGeometry args={[tabletW + 0.56, tabletH + 0.56, 0.06]} />
              <meshStandardMaterial color={TURQUOISE_FRAME} roughness={0.8} />
            </mesh>
            {/* Brushed Antique-Gold Inner Bezel */}
            <mesh castShadow receiveShadow position={[0, 0, 0.04]}>
              <boxGeometry args={[tabletW + 0.22, tabletH + 0.22, 0.06]} />
              <meshStandardMaterial
                color={GOLD}
                metalness={0.76}
                roughness={0.28}
                emissive={isHot ? '#d4af37' : '#000000'}
                emissiveIntensity={isHot ? 0.35 : 0}
              />
            </mesh>
            {/* Single-Atlas High-Resolution Alabaster Calligraphy Tablet */}
            <mesh position={[0, 0, 0.08]}>
              <planeGeometry args={[tabletW, tabletH]} />
              <meshStandardMaterial
                map={p.tex}
                roughness={0.62}
                metalness={0.04}
                emissive={ALABASTER}
                emissiveMap={p.tex}
                emissiveIntensity={isHot ? 0.28 : 0.14}
              />
            </mesh>
            {/* Brushed-Gold Museum Stanchions with Draped Crimson-Velvet Ropes */}
            <group position={[0, -yCenter, 0]}>
              <VelvetRopeBarrier width={5.4} distanceFromWall={1.15} postCount={4} />
            </group>
          </group>
        );
      })}
    </group>
  );
}
