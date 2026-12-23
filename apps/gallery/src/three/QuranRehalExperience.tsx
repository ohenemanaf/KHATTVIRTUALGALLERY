import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import { toArabicDigits, type MushafPage } from '../data/quranPaginator';
import {
  FLY_DURATION,
  OPEN_DURATION,
  REHAL_BOOK_REST_POS,
  REHAL_POS,
  RETURN_DURATION,
  evaluateCoverAngle,
  evaluateFlightTransform,
  evaluatePageTurnAngle,
  type QuranBookPhase,
} from './quranBookAnimation';

interface QuranRehalExperienceProps {
  phase: QuranBookPhase;
  shelfOrigin: [number, number, number];
  rightPage: MushafPage | null;
  leftPage: MushafPage | null;
  turnToken: number;
  turnDir: 'next' | 'prev';
  onSummonFromShelf: (origin: [number, number, number], alcoveIndex: number) => void;
  onArrivedOpen: () => void;
  onReturnedToShelf: () => void;
  onReopenReader: () => void;
  onFlipFrom3D: (direction: 'next' | 'prev') => void;
}

const WALNUT_DARK = '#4d2e16';
const WALNUT_MID = '#6b4222';
const BRASS_GOLD = '#c9a148';
const EMERALD_COVER = '#0e4c4b';

function createQuranCoverTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich deep emerald-teal leather ground
    const grad = ctx.createLinearGradient(0, 0, 512, 700);
    grad.addColorStop(0, '#125a58');
    grad.addColorStop(0.5, EMERALD_COVER);
    grad.addColorStop(1, '#093736');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 700);

    // Subtle leather grain speckles
    for (let i = 0; i < 900; i += 1) {
      const gx = (i * 73) % 512;
      const gy = (i * 197) % 700;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Double embossed antique-gold border frame
    ctx.strokeStyle = '#d4af52';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 456, 644);
    ctx.strokeStyle = 'rgba(212, 175, 82, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, 428, 616);

    // Four ornamental corner diamond accents
    const corners: [number, number][] = [
      [56, 56],
      [456, 56],
      [56, 644],
      [456, 644],
    ];
    ctx.fillStyle = '#d4af52';
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 16);
      ctx.lineTo(cx - 16, cy);
      ctx.closePath();
      ctx.fill();
    }

    // Central gold Ottoman medallion (Shamsa)
    ctx.save();
    ctx.translate(256, 350);
    ctx.fillStyle = '#0a3a39';
    ctx.strokeStyle = '#dfbe64';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 128, 168, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(223, 190, 100, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 114, 152, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Top & bottom lotus finials on medallion
    ctx.fillStyle = '#d4af52';
    for (const fy of [-184, 184]) {
      ctx.beginPath();
      ctx.arc(0, fy, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inscribed golden title
    ctx.fillStyle = '#f2d98a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 54px Amiri, serif';
    ctx.fillText('القرآن', 0, -28);
    ctx.font = '700 58px Amiri, serif';
    ctx.fillText('الكريم', 0, 38);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSpreadPageTexture(page: MushafPage | null, fallbackLabel: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm cream parchment base
    ctx.fillStyle = '#fcf5e4';
    ctx.fillRect(0, 0, 512, 700);

    // Subtle paper warmth vignette
    const vg = ctx.createRadialGradient(256, 350, 90, 256, 350, 420);
    vg.addColorStop(0, 'rgba(255,255,255,0.2)');
    vg.addColorStop(1, 'rgba(182,148,92,0.16)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 512, 700);

    // Turquoise & gold illuminated inner border
    ctx.strokeStyle = '#3b8c91';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 464, 652);
    ctx.strokeStyle = '#c9a148';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, 448, 636);

    if (page && page.blocks.length > 0) {
      let y = 68;
      for (const block of page.blocks.slice(0, 2)) {
        if (block.isSurahStart && y < 560) {
          // Ornamental Surah header cartouche
          ctx.fillStyle = '#e4f0ef';
          ctx.strokeStyle = '#b9933c';
          ctx.lineWidth = 2;
          ctx.fillRect(48, y - 16, 416, 48);
          ctx.strokeRect(48, y - 16, 416, 48);

          ctx.fillStyle = '#0e4c4b';
          ctx.font = '700 28px Amiri, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`سورة ${block.surahName}`, 256, y + 8);
          y += 52;

          if (block.showBismillah && y < 580) {
            ctx.fillStyle = '#2c251c';
            ctx.font = '600 22px Amiri, serif';
            ctx.fillText('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', 256, y + 6);
            y += 38;
          }
        }

        // Render compact readable lines of Arabic verses onto the 3D leaf
        ctx.fillStyle = '#1f1b16';
        ctx.font = '600 22px Amiri, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const combined = block.verses
          .map((v) => `${v.text} ﴿${toArabicDigits(v.id)}﴾`)
          .join(' ');
        const words = combined.split(' ');
        let line = '';
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (test.length > 36 && line) {
            ctx.fillText(line, 256, y);
            y += 34;
            line = w;
            if (y > 610) break;
          } else {
            line = test;
          }
        }
        if (line && y <= 610) {
          ctx.fillText(line, 256, y);
          y += 40;
        }
      }

      // Page number footer
      ctx.fillStyle = '#8b6f38';
      ctx.font = '600 18px Amiri, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`— ${toArabicDigits(page.pageNumber)} —`, 256, 646);
    } else {
      ctx.fillStyle = '#0e4c4b';
      ctx.font = '700 40px Amiri, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fallbackLabel, 256, 340);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Sculpted walnut & antique-brass Rehal (Quran stand) + articulated 3D illuminated Mushaf
 * with parabolic shelf-to-stand flight, RTL cover opening, and interactive 3D page flipping.
 */
export function QuranRehalExperience({
  phase,
  shelfOrigin,
  rightPage,
  leftPage,
  turnToken,
  turnDir,
  onSummonFromShelf,
  onArrivedOpen,
  onReturnedToShelf,
  onReopenReader,
  onFlipFrom3D,
}: QuranRehalExperienceProps) {
  const [hoveredStand, setHoveredStand] = useState(false);
  const bookGroupRef = useRef<THREE.Group>(null);
  const frontCoverPivotRef = useRef<THREE.Group>(null);
  const turningLeafPivotRef = useRef<THREE.Group>(null);

  const phaseTimerRef = useRef(0);
  const prevPhaseRef = useRef<QuranBookPhase>(phase);
  const turnTimerRef = useRef(1); // >=1 means no active turn
  const lastTurnTokenRef = useRef(turnToken);
  const dragStartXRef = useRef<number | null>(null);

  // Sync timers cleanly when external phase changes
  useEffect(() => {
    if (prevPhaseRef.current !== phase) {
      prevPhaseRef.current = phase;
      phaseTimerRef.current = 0;
    }
  }, [phase]);

  // Kick off 3D leaf flip pulse whenever spread changes
  useEffect(() => {
    if (turnToken !== lastTurnTokenRef.current) {
      lastTurnTokenRef.current = turnToken;
      turnTimerRef.current = 0;
    }
  }, [turnToken]);

  const coverTexture = useMemo(() => createQuranCoverTexture(), []);
  useEffect(() => () => coverTexture.dispose(), [coverTexture]);

  const rightTex = useMemo(
    () => createSpreadPageTexture(rightPage, 'سورة الفاتحة'),
    [rightPage],
  );
  const leftTex = useMemo(
    () => createSpreadPageTexture(leftPage, 'سورة الناس'),
    [leftPage],
  );

  useEffect(() => () => rightTex.dispose(), [rightTex]);
  useEffect(() => () => leftTex.dispose(), [leftTex]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const book = bookGroupRef.current;
    const coverPivot = frontCoverPivotRef.current;
    const leafPivot = turningLeafPivotRef.current;
    if (!book || phase === 'idle') return;

    if (phase === 'flying-to-stand') {
      phaseTimerRef.current += dt;
      const t = Math.min(1, phaseTimerRef.current / FLY_DURATION);
      const tf = evaluateFlightTransform(shelfOrigin, REHAL_BOOK_REST_POS, t);
      book.position.set(tf.position[0], tf.position[1], tf.position[2]);
      book.rotation.set(tf.rotation[0], tf.rotation[1], tf.rotation[2]);
      book.scale.setScalar(tf.scale);
      if (coverPivot) coverPivot.rotation.y = 0;
      if (leafPivot) leafPivot.visible = false;
      if (t >= 1) {
        onArrivedOpen();
      }
      return;
    }

    if (phase === 'opening') {
      phaseTimerRef.current += dt;
      const t = Math.min(1, phaseTimerRef.current / OPEN_DURATION);
      book.position.set(REHAL_BOOK_REST_POS[0], REHAL_BOOK_REST_POS[1], REHAL_BOOK_REST_POS[2]);
      book.rotation.set(0.52, 0, 0);
      book.scale.setScalar(1);
      if (coverPivot) coverPivot.rotation.y = evaluateCoverAngle(t);
      if (leafPivot) leafPivot.visible = false;
      if (t >= 1) {
        onArrivedOpen();
      }
      return;
    }

    if (phase === 'open') {
      book.position.set(REHAL_BOOK_REST_POS[0], REHAL_BOOK_REST_POS[1], REHAL_BOOK_REST_POS[2]);
      book.rotation.set(0.52, 0, 0);
      book.scale.setScalar(1);
      if (coverPivot) coverPivot.rotation.y = evaluateCoverAngle(1);
      if (leafPivot) {
        if (turnTimerRef.current < 1) {
          turnTimerRef.current = Math.min(1, turnTimerRef.current + dt / 0.48);
          leafPivot.visible = true;
          leafPivot.rotation.y = evaluatePageTurnAngle(turnTimerRef.current, turnDir);
        } else {
          leafPivot.visible = false;
        }
      }
      return;
    }

    if (phase === 'closing') {
      phaseTimerRef.current += dt;
      const t = Math.min(1, phaseTimerRef.current / 0.55);
      book.position.set(REHAL_BOOK_REST_POS[0], REHAL_BOOK_REST_POS[1], REHAL_BOOK_REST_POS[2]);
      book.rotation.set(0.52, 0, 0);
      book.scale.setScalar(1);
      if (coverPivot) coverPivot.rotation.y = evaluateCoverAngle(1 - t);
      if (leafPivot) leafPivot.visible = false;
      if (t >= 1) {
        onReturnedToShelf();
      }
      return;
    }

    if (phase === 'returning') {
      phaseTimerRef.current += dt;
      const t = Math.min(1, phaseTimerRef.current / RETURN_DURATION);
      const tf = evaluateFlightTransform(shelfOrigin, REHAL_BOOK_REST_POS, 1 - t);
      book.position.set(tf.position[0], tf.position[1], tf.position[2]);
      book.rotation.set(tf.rotation[0], tf.rotation[1], tf.rotation[2]);
      book.scale.setScalar(tf.scale);
      if (coverPivot) coverPivot.rotation.y = 0;
      if (leafPivot) leafPivot.visible = false;
      if (t >= 1) {
        onReturnedToShelf();
      }
    }
  });

  // Page & cover dimensions (in metres — stately mosque Mushaf scale)
  const pageW = 0.36;
  const pageH = 0.49;
  const blockT = 0.036;

  return (
    <group>
      {/* Carved Walnut & Antique-Brass Rehal Stand */}
      <group
        position={REHAL_POS}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredStand(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoveredStand(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          if (phase === 'idle') {
            onSummonFromShelf([0, 2.55, MOSQUE.northZ + 0.65], 1);
          } else if (phase === 'open') {
            onReopenReader();
          }
        }}
      >
        {/* Octagonal Dark Walnut Base Plinth */}
        <mesh castShadow receiveShadow position={[0, 0.055, 0]}>
          <cylinderGeometry args={[0.38, 0.44, 0.11, 8]} />
          <meshStandardMaterial color={WALNUT_DARK} roughness={0.56} />
        </mesh>
        {/* Antique-Gold Brass Base Ring */}
        <mesh position={[0, 0.115, 0]}>
          <cylinderGeometry args={[0.34, 0.36, 0.025, 8]} />
          <meshStandardMaterial
            color={BRASS_GOLD}
            metalness={0.78}
            roughness={0.26}
            emissive={hoveredStand ? '#c9a148' : '#000000'}
            emissiveIntensity={hoveredStand ? 0.35 : 0}
          />
        </mesh>

        {/* Turned Pedestal Shaft */}
        <mesh castShadow receiveShadow position={[0, 0.49, 0]}>
          <cylinderGeometry args={[0.072, 0.115, 0.76, 12]} />
          <meshStandardMaterial color={WALNUT_MID} roughness={0.54} />
        </mesh>
        {/* Mid Brass Collar Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.46, 0]}>
          <torusGeometry args={[0.105, 0.018, 8, 20]} />
          <meshStandardMaterial color={BRASS_GOLD} metalness={0.8} roughness={0.24} />
        </mesh>
        {/* Upper Brass Collar Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.85, 0]}>
          <torusGeometry args={[0.095, 0.018, 8, 20]} />
          <meshStandardMaterial color={BRASS_GOLD} metalness={0.8} roughness={0.24} />
        </mesh>

        {/* Interlocking Carved X-Frame Rehal Cradle Wings (tilted toward visitors +Z) */}
        <group position={[0, 1.0, 0]} rotation={[0.52, 0, 0]}>
          {/* Support Cross Block */}
          <mesh castShadow receiveShadow position={[0, -0.06, -0.02]}>
            <boxGeometry args={[0.24, 0.14, 0.22]} />
            <meshStandardMaterial color={WALNUT_DARK} roughness={0.55} />
          </mesh>
          {/* Left Cradle Wing */}
          <mesh castShadow receiveShadow position={[-0.22, 0.06, 0]} rotation={[0, 0, -0.34]}>
            <boxGeometry args={[0.48, 0.032, 0.54]} />
            <meshStandardMaterial
              color={WALNUT_MID}
              roughness={0.52}
              emissive={hoveredStand ? '#c9a148' : '#000000'}
              emissiveIntensity={hoveredStand ? 0.18 : 0}
            />
          </mesh>
          {/* Right Cradle Wing */}
          <mesh castShadow receiveShadow position={[0.22, 0.06, 0]} rotation={[0, 0, 0.34]}>
            <boxGeometry args={[0.48, 0.032, 0.54]} />
            <meshStandardMaterial
              color={WALNUT_MID}
              roughness={0.52}
              emissive={hoveredStand ? '#c9a148' : '#000000'}
              emissiveIntensity={hoveredStand ? 0.18 : 0}
            />
          </mesh>
          {/* Lower Brass Page-Stop Lip */}
          <mesh castShadow position={[0, -0.02, 0.27]}>
            <boxGeometry args={[0.78, 0.045, 0.028]} />
            <meshStandardMaterial color={BRASS_GOLD} metalness={0.76} roughness={0.28} />
          </mesh>
        </group>

        {/* Soft Pool of Light Gently Highlighting the Rehal Stand */}
        {phase !== 'idle' && (
          <pointLight
            position={[0, 2.2, 0.9]}
            intensity={8}
            distance={6}
            color="#fff2d2"
          />
        )}
      </group>

      {/* Articulated 3D Illuminated Quran Mushaf (visible during flight, opening, reading & return) */}
      {phase !== 'idle' && (
        <group
          ref={bookGroupRef}
          position={shelfOrigin}
          scale={0.62}
          onPointerDown={(e) => {
            if (phase !== 'open') return;
            e.stopPropagation();
            dragStartXRef.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (phase !== 'open') return;
            e.stopPropagation();
            const startX = dragStartXRef.current;
            dragStartXRef.current = null;
            if (startX !== null && Math.abs(e.clientX - startX) > 22) {
              // Drag left->right flips RTL forward (toward An-Nas); right->left flips backward
              onFlipFrom3D(e.clientX > startX ? 'next' : 'prev');
              return;
            }
            // Click left half -> next page (RTL); right half -> prev page
            if (e.point.x < REHAL_POS[0]) {
              onFlipFrom3D('next');
            } else {
              onFlipFrom3D('prev');
            }
          }}
        >
          {/* Spine Core */}
          <mesh castShadow>
            <boxGeometry args={[0.048, pageH + 0.02, blockT * 2 + 0.015]} />
            <meshStandardMaterial color={EMERALD_COVER} roughness={0.45} />
          </mesh>

          {/* Left Hardcover Back Board (stays resting on left cradle wing) */}
          <mesh castShadow receiveShadow position={[-(pageW / 2 + 0.01), 0, -blockT - 0.008]} rotation={[0, 0.04, 0]}>
            <boxGeometry args={[pageW + 0.025, pageH + 0.025, 0.016]} />
            <meshStandardMaterial map={coverTexture} roughness={0.42} metalness={0.18} />
          </mesh>

          {/* Left Page Block (Page 2 / Al-Baqarah side in RTL spread) */}
          <mesh receiveShadow position={[-(pageW / 2), 0, -blockT / 2]}>
            <boxGeometry args={[pageW, pageH, blockT]} />
            <meshStandardMaterial color="#f5ebd4" roughness={0.86} />
          </mesh>
          <mesh position={[-(pageW / 2), 0, 0.002]}>
            <planeGeometry args={[pageW - 0.01, pageH - 0.01]} />
            <meshStandardMaterial map={leftTex} roughness={0.82} />
          </mesh>

          {/* Right Page Block (Page 1 / Al-Fatiha side in RTL spread) */}
          <mesh receiveShadow position={[pageW / 2, 0, -blockT / 2]}>
            <boxGeometry args={[pageW, pageH, blockT]} />
            <meshStandardMaterial color="#f5ebd4" roughness={0.86} />
          </mesh>
          <mesh position={[pageW / 2, 0, 0.002]}>
            <planeGeometry args={[pageW - 0.01, pageH - 0.01]} />
            <meshStandardMaterial map={rightTex} roughness={0.82} />
          </mesh>

          {/* Articulated Front Hardcover (hinged on right spine edge for authentic Arabic RTL opening) */}
          <group ref={frontCoverPivotRef} position={[0, 0, 0.012]}>
            <mesh castShadow receiveShadow position={[pageW / 2, 0, 0.01]}>
              <boxGeometry args={[pageW + 0.025, pageH + 0.025, 0.016]} />
              <meshStandardMaterial map={coverTexture} roughness={0.42} metalness={0.18} />
            </mesh>
          </group>

          {/* Animated 3D Turning Page Leaf */}
          <group ref={turningLeafPivotRef} position={[0, 0, 0.018]} visible={false}>
            <mesh position={[-(pageW / 2), 0, 0]}>
              <planeGeometry args={[pageW - 0.012, pageH - 0.012]} />
              <meshStandardMaterial color="#fcf5e4" side={THREE.DoubleSide} roughness={0.82} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}
