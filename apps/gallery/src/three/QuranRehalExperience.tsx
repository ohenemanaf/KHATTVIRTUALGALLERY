import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import { playBookSettleSound, playPageFlipSound } from '../audio/quranAudio';
import { toArabicDigits, type MushafPage } from '../data/quranPaginator';
import {
  CLOSE_DURATION,
  FLY_DURATION,
  OPEN_DURATION,
  REHAL_BOOK_REST_POS,
  REHAL_CRADLE_LOCAL_Y,
  REHAL_CRADLE_TILT_X,
  REHAL_POS,
  REHAL_WING_DIHEDRAL,
  RETURN_DURATION,
  SETTLE_DELAY,
  evaluateBookWingAngles,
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
  onHoverHint?: (hint: string | null) => void;
}

const WALNUT_DARK = '#422612';
const WALNUT_MID = '#5e381c';
const WALNUT_LIGHT = '#754825';
const BRASS_GOLD = '#c9a148';
const CRIMSON_LEATHER = '#8b1520';
const QURAN_FONT_STACK = '"KFGQPC Uthmanic", Amiri, serif';

/** Deep crimson-maroon & gold-embossed Mushaf cover texture matching the user's reference binding. */
function createQuranCoverTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 700);
    grad.addColorStop(0, '#9d1b28');
    grad.addColorStop(0.5, CRIMSON_LEATHER);
    grad.addColorStop(1, '#610d15');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 700);

    // Subtle leather grain
    for (let i = 0; i < 800; i += 1) {
      const gx = (i * 89) % 512;
      const gy = (i * 193) % 700;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,200,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Geometric brown-gold lattice outer frame
    ctx.strokeStyle = '#c9a148';
    ctx.lineWidth = 7;
    ctx.strokeRect(24, 24, 464, 652);
    ctx.strokeStyle = '#996f32';
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, 436, 624);

    // Central gold Ottoman Shamsa medallion
    ctx.save();
    ctx.translate(256, 350);
    ctx.fillStyle = '#5a0c14';
    ctx.strokeStyle = '#dfbe64';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 128, 170, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(223,190,100,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 114, 154, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#d8b255';
    for (const fy of [-184, 184]) {
      ctx.beginPath();
      ctx.arc(0, fy, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f5dea0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `400 54px ${QURAN_FONT_STACK}`;
    ctx.fillText('القرآن', 0, -28);
    ctx.font = `400 56px ${QURAN_FONT_STACK}`;
    ctx.fillText('الكريم', 0, 38);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Reference-exact Madinah cream-parchment page texture with lattice border, emerald Surah header & mint ayah rosettes. */
function createSpreadPageTexture(page: MushafPage | null, fallbackLabel: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Pale ivory-cream parchment ground matching reference photo
    ctx.fillStyle = '#fffee9';
    ctx.fillRect(0, 0, 512, 700);

    // Outer crimson binding lip
    ctx.strokeStyle = CRIMSON_LEATHER;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 692);

    // Repeating geometric brown-gold lattice border band
    ctx.strokeStyle = '#6c4922';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 476, 664);
    ctx.fillStyle = '#b98f52';
    const step = 20;
    for (let x = 18; x < 494; x += step) {
      for (const y of [18, 662]) {
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y);
        ctx.lineTo(x + step, y + step / 2);
        ctx.lineTo(x + step / 2, y + step);
        ctx.lineTo(x, y + step / 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#4a2e14';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    for (let y = 38; y < 662; y += step) {
      for (const x of [18, 474]) {
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y);
        ctx.lineTo(x + step, y + step / 2);
        ctx.lineTo(x + step / 2, y + step);
        ctx.lineTo(x, y + step / 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#4a2e14';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    // Inner cream cutout clearing inner text box cleanly
    ctx.fillStyle = '#fffee9';
    ctx.fillRect(40, 40, 432, 620);
    ctx.strokeStyle = '#6c4922';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(40, 40, 432, 620);

    if (page && page.blocks.length > 0) {
      let y = 78;
      for (const block of page.blocks.slice(0, 2)) {
        if (block.isSurahStart && y < 560) {
          // Iconic emerald-green Surah header banner with twin green circular ornaments
          ctx.fillStyle = '#1b8a2f';
          ctx.fillRect(58, y - 16, 396, 46);
          ctx.strokeStyle = '#314424';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(58, y - 16, 396, 46);

          // Center ivory calligraphy panel
          ctx.fillStyle = '#fffee9';
          ctx.fillRect(148, y - 14, 216, 42);

          // Flanking green circular medallions
          for (const cx of [136, 376]) {
            ctx.fillStyle = '#0f6f24';
            ctx.beginPath();
            ctx.arc(cx, y + 7, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#c9a148';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          ctx.fillStyle = '#181814';
          ctx.font = `400 28px ${QURAN_FONT_STACK}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`سورة ${block.surahName}`, 256, y + 7);
          y += 58;

          if (block.showBismillah && y < 580) {
            ctx.fillStyle = '#181814';
            ctx.font = `400 24px ${QURAN_FONT_STACK}`;
            ctx.fillText('بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', 256, y + 4);
            y += 42;
          }
        }

        // Authentic Uthmani verse text on the 3D leaf
        ctx.fillStyle = '#161410';
        ctx.font = `400 24px ${QURAN_FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = 'rtl';
        const combined = block.verses
          .map((v) => `${v.text} ﴿${toArabicDigits(v.id)}﴾`)
          .join(' ');
        const words = combined.split(' ');
        let line = '';
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (test.length > 34 && line) {
            ctx.fillText(line, 256, y);
            y += 42;
            line = w;
            if (y > 605) break;
          } else {
            line = test;
          }
        }
        if (line && y <= 605) {
          ctx.fillText(line, 256, y);
          y += 44;
        }
      }

      ctx.fillStyle = '#6c4922';
      ctx.font = `400 18px ${QURAN_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(toArabicDigits(page.pageNumber), 256, 636);
    } else {
      ctx.fillStyle = '#1b5e20';
      ctx.font = `400 38px ${QURAN_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fallbackLabel, 256, 350);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Pointed Islamic arch apron shape for the carved walnut Mosque Kursi base frame. */
function createKursiArchApronGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(-hw + 0.08, 0);
  s.lineTo(-hw + 0.08, height * 0.36);
  s.quadraticCurveTo(-hw + 0.08, height * 0.72, 0, height * 0.8);
  s.quadraticCurveTo(hw - 0.08, height * 0.72, hw - 0.08, height * 0.36);
  s.lineTo(hw - 0.08, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, height);
  s.lineTo(-hw, height);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Museum-grade carved walnut 4-legged Islamic Mosque Kursi (Rehal stand) +
 * physically accurate spine-hinged two-wing crimson-gold 3D Mushaf.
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
  onHoverHint,
}: QuranRehalExperienceProps) {
  const [hoveredStand, setHoveredStand] = useState(false);
  const [fontsTick, setFontsTick] = useState(0);

  useEffect(
    () => () => {
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [onHoverHint],
  );

  const bookGroupRef = useRef<THREE.Group>(null);
  const leftWingPivotRef = useRef<THREE.Group>(null);
  const rightWingPivotRef = useRef<THREE.Group>(null);
  const turningLeafPivotRef = useRef<THREE.Group>(null);

  const phaseTimerRef = useRef(0);
  const prevPhaseRef = useRef<QuranBookPhase>(phase);
  const turnTimerRef = useRef(1);
  const lastTurnTokenRef = useRef(turnToken);
  const dragStartXRef = useRef<number | null>(null);

  // Redraw 3D Mushaf canvas textures once KFGQPC Uthmanic font finishes loading
  useEffect(() => {
    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) setFontsTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (prevPhaseRef.current !== phase) {
      prevPhaseRef.current = phase;
      phaseTimerRef.current = 0;
    }
  }, [phase]);

  useEffect(() => {
    if (turnToken !== lastTurnTokenRef.current) {
      lastTurnTokenRef.current = turnToken;
      turnTimerRef.current = 0;
    }
  }, [turnToken]);

  const frontApronGeo = useMemo(() => createKursiArchApronGeometry(0.66, 0.56, 0.036), []);
  const sideApronGeo = useMemo(() => createKursiArchApronGeometry(0.4, 0.56, 0.036), []);
  useEffect(
    () => () => {
      frontApronGeo.dispose();
      sideApronGeo.dispose();
    },
    [frontApronGeo, sideApronGeo],
  );

  const coverTexture = useMemo(() => createQuranCoverTexture(), [fontsTick]);
  useEffect(() => () => coverTexture.dispose(), [coverTexture]);

  const rightTex = useMemo(
    () => createSpreadPageTexture(rightPage, 'سورة الفاتحة'),
    [rightPage, fontsTick],
  );
  const leftTex = useMemo(
    () => createSpreadPageTexture(leftPage, 'سورة الناس'),
    [leftPage, fontsTick],
  );
  useEffect(() => () => rightTex.dispose(), [rightTex]);
  useEffect(() => () => leftTex.dispose(), [leftTex]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const book = bookGroupRef.current;
    const leftWing = leftWingPivotRef.current;
    const rightWing = rightWingPivotRef.current;
    const leafPivot = turningLeafPivotRef.current;
    if (!book || phase === 'idle') return;

    const applyWings = (openAmount: number) => {
      const { leftWingY, rightWingY } = evaluateBookWingAngles(openAmount);
      if (leftWing) leftWing.rotation.y = leftWingY;
      if (rightWing) rightWing.rotation.y = rightWingY;
    };

    if (phase === 'flying-to-stand') {
      phaseTimerRef.current += dt;
      const t = Math.min(1, phaseTimerRef.current / FLY_DURATION);
      const tf = evaluateFlightTransform(shelfOrigin, REHAL_BOOK_REST_POS, t);
      book.position.set(tf.position[0], tf.position[1], tf.position[2]);
      book.rotation.set(tf.rotation[0], tf.rotation[1], tf.rotation[2]);
      book.scale.setScalar(tf.scale);
      applyWings(0);
      if (leafPivot) leafPivot.visible = false;
      if (t >= 1) {
        playBookSettleSound(true);
        onArrivedOpen();
      }
      return;
    }

    if (phase === 'opening') {
      phaseTimerRef.current += dt;
      const openT = Math.min(1, phaseTimerRef.current / OPEN_DURATION);
      book.position.set(REHAL_BOOK_REST_POS[0], REHAL_BOOK_REST_POS[1], REHAL_BOOK_REST_POS[2]);
      book.rotation.set(REHAL_CRADLE_TILT_X, 0, 0);
      book.scale.setScalar(1);
      applyWings(openT);
      if (leafPivot) leafPivot.visible = false;
      if (phaseTimerRef.current >= OPEN_DURATION + SETTLE_DELAY) {
        onArrivedOpen();
      }
      return;
    }

    if (phase === 'open') {
      book.position.set(REHAL_BOOK_REST_POS[0], REHAL_BOOK_REST_POS[1], REHAL_BOOK_REST_POS[2]);
      book.rotation.set(REHAL_CRADLE_TILT_X, 0, 0);
      book.scale.setScalar(1);
      applyWings(1);
      if (leafPivot) {
        if (turnTimerRef.current < 1) {
          turnTimerRef.current = Math.min(1, turnTimerRef.current + dt / 0.45);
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
      const t = Math.min(1, phaseTimerRef.current / CLOSE_DURATION);
      book.position.set(REHAL_BOOK_REST_POS[0], REHAL_BOOK_REST_POS[1], REHAL_BOOK_REST_POS[2]);
      book.rotation.set(REHAL_CRADLE_TILT_X, 0, 0);
      book.scale.setScalar(1);
      applyWings(1 - t);
      if (leafPivot) leafPivot.visible = false;
      if (t >= 1) onReturnedToShelf();
      return;
    }

    if (phase === 'returning') {
      phaseTimerRef.current += dt;
      const t = Math.min(1, phaseTimerRef.current / RETURN_DURATION);
      const tf = evaluateFlightTransform(shelfOrigin, REHAL_BOOK_REST_POS, 1 - t);
      book.position.set(tf.position[0], tf.position[1], tf.position[2]);
      book.rotation.set(tf.rotation[0], tf.rotation[1], tf.rotation[2]);
      book.scale.setScalar(tf.scale);
      applyWings(0);
      if (leafPivot) leafPivot.visible = false;
      if (t >= 1) onReturnedToShelf();
    }
  });

  // Balanced stately Mosque Mushaf dimensions (metres)
  const pageW = 0.36;
  const pageH = 0.50;
  const blockT = 0.024;
  const legCorners: [number, number][] = [
    [-0.33, -0.2],
    [0.33, -0.2],
    [-0.33, 0.2],
    [0.33, 0.2],
  ];

  return (
    <group>
      {/* 4-Legged Carved Walnut Islamic Mosque Kursi Stand */}
      <group
        position={REHAL_POS}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredStand(true);
          document.body.style.cursor = 'pointer';
          onHoverHint?.(
            phase === 'open'
              ? 'Carved Kursi Stand — Click to reopen the Mushaf reader'
              : 'Carved Kursi Stand — Click to summon the Noble Quran',
          );
        }}
        onPointerOut={() => {
          setHoveredStand(false);
          document.body.style.cursor = 'auto';
          onHoverHint?.(null);
        }}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onHoverHint?.(null);
          if (phase === 'idle') {
            onSummonFromShelf([-7.25, 2.55, MOSQUE.northZ + 0.65], 1);
          } else if (phase === 'open') {
            onReopenReader();
          }
        }}
      >
        {/* Grounded Mitered Walnut Base Plinth */}
        <mesh castShadow receiveShadow position={[0, 0.03, 0]}>
          <boxGeometry args={[0.84, 0.06, 0.56]} />
          <meshStandardMaterial color={WALNUT_DARK} roughness={0.58} />
        </mesh>
        {/* Antique-Brass Base Plinth Fillet */}
        <mesh position={[0, 0.062, 0]}>
          <boxGeometry args={[0.8, 0.012, 0.52]} />
          <meshStandardMaterial
            color={BRASS_GOLD}
            metalness={0.78}
            roughness={0.26}
            emissive={hoveredStand ? '#c9a148' : '#000000'}
            emissiveIntensity={hoveredStand ? 0.32 : 0}
          />
        </mesh>

        {/* 4 Tapered Corner Walnut Legs with Brass Base & Top Collars */}
        {legCorners.map(([lx, lz], i) => (
          <group key={i} position={[lx, 0, lz]}>
            <mesh castShadow receiveShadow position={[0, 0.46, 0]}>
              <cylinderGeometry args={[0.036, 0.044, 0.8, 8]} />
              <meshStandardMaterial color={WALNUT_MID} roughness={0.52} />
            </mesh>
            <mesh position={[0, 0.095, 0]}>
              <cylinderGeometry args={[0.048, 0.052, 0.05, 8]} />
              <meshStandardMaterial color={BRASS_GOLD} metalness={0.78} roughness={0.26} />
            </mesh>
            <mesh position={[0, 0.835, 0]}>
              <cylinderGeometry args={[0.046, 0.042, 0.045, 8]} />
              <meshStandardMaterial color={BRASS_GOLD} metalness={0.78} roughness={0.26} />
            </mesh>
          </group>
        ))}

        {/* Lower Carved Walnut Shelf */}
        <mesh castShadow receiveShadow position={[0, 0.3, 0]}>
          <boxGeometry args={[0.68, 0.032, 0.42]} />
          <meshStandardMaterial color={WALNUT_MID} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.318, 0]}>
          <boxGeometry args={[0.64, 0.008, 0.38]} />
          <meshStandardMaterial color={BRASS_GOLD} metalness={0.76} roughness={0.28} />
        </mesh>

        {/* 4 Sculpted Pointed-Arch Side Aprons */}
        <mesh castShadow receiveShadow geometry={frontApronGeo} position={[0, 0.31, 0.2]}>
          <meshStandardMaterial color={WALNUT_MID} roughness={0.54} />
        </mesh>
        <mesh castShadow receiveShadow geometry={frontApronGeo} position={[0, 0.31, -0.2]}>
          <meshStandardMaterial color={WALNUT_MID} roughness={0.54} />
        </mesh>
        <mesh
          castShadow
          receiveShadow
          geometry={sideApronGeo}
          position={[-0.33, 0.31, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <meshStandardMaterial color={WALNUT_MID} roughness={0.54} />
        </mesh>
        <mesh
          castShadow
          receiveShadow
          geometry={sideApronGeo}
          position={[0.33, 0.31, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <meshStandardMaterial color={WALNUT_MID} roughness={0.54} />
        </mesh>

        {/* Upper Kursi Support Deck */}
        <mesh castShadow receiveShadow position={[0, 0.87, 0]}>
          <boxGeometry args={[0.76, 0.045, 0.5]} />
          <meshStandardMaterial color={WALNUT_DARK} roughness={0.54} />
        </mesh>

        {/* Angled V-Cradle Reading Top (exact match to REHAL_CRADLE_TILT_X & ±REHAL_WING_DIHEDRAL) */}
        <group position={[0, REHAL_CRADLE_LOCAL_Y, 0]} rotation={[REHAL_CRADLE_TILT_X, 0, 0]}>
          {/* Central Spine Support Beam */}
          <mesh castShadow receiveShadow position={[0, 0, -0.04]}>
            <boxGeometry args={[0.09, 0.52, 0.045]} />
            <meshStandardMaterial color={WALNUT_DARK} roughness={0.54} />
          </mesh>

          {/* Left Beveled Walnut Cradle Wing */}
          <group position={[-0.02, 0, -0.025]} rotation={[0, REHAL_WING_DIHEDRAL, 0]}>
            <mesh castShadow receiveShadow position={[-0.22, 0, 0]}>
              <boxGeometry args={[0.44, 0.56, 0.028]} />
              <meshStandardMaterial
                color={WALNUT_LIGHT}
                roughness={0.5}
                emissive={hoveredStand ? '#c9a148' : '#000000'}
                emissiveIntensity={hoveredStand ? 0.16 : 0}
              />
            </mesh>
            <mesh position={[-0.22, 0, 0.015]}>
              <boxGeometry args={[0.38, 0.012, 0.006]} />
              <meshStandardMaterial color={BRASS_GOLD} metalness={0.78} roughness={0.25} />
            </mesh>
          </group>

          {/* Right Beveled Walnut Cradle Wing */}
          <group position={[0.02, 0, -0.025]} rotation={[0, -REHAL_WING_DIHEDRAL, 0]}>
            <mesh castShadow receiveShadow position={[0.22, 0, 0]}>
              <boxGeometry args={[0.44, 0.56, 0.028]} />
              <meshStandardMaterial
                color={WALNUT_LIGHT}
                roughness={0.5}
                emissive={hoveredStand ? '#c9a148' : '#000000'}
                emissiveIntensity={hoveredStand ? 0.16 : 0}
              />
            </mesh>
            <mesh position={[0.22, 0, 0.015]}>
              <boxGeometry args={[0.38, 0.012, 0.006]} />
              <meshStandardMaterial color={BRASS_GOLD} metalness={0.78} roughness={0.25} />
            </mesh>
          </group>

          {/* Lower Brass & Walnut Page-Stop Rail */}
          <mesh castShadow position={[0, -0.275, 0.032]}>
            <boxGeometry args={[0.84, 0.032, 0.038]} />
            <meshStandardMaterial color={WALNUT_DARK} roughness={0.52} />
          </mesh>
          <mesh position={[0, -0.275, 0.053]}>
            <boxGeometry args={[0.78, 0.014, 0.008]} />
            <meshStandardMaterial color={BRASS_GOLD} metalness={0.8} roughness={0.24} />
          </mesh>
        </group>

        {/* Warm Reading Spotlight Over the Kursi Stand */}
        {phase !== 'idle' && (
          <pointLight position={[0, 2.0, 0.9]} intensity={7.5} distance={5.5} color="#fff2d2" />
        )}
      </group>

      {/* Physically Accurate Spine-Hinged Two-Wing 3D Crimson-Gold Mushaf */}
      {phase !== 'idle' && (
        <group
          ref={bookGroupRef}
          position={shelfOrigin}
          scale={0.68}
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
              playPageFlipSound(true);
              onFlipFrom3D(e.clientX > startX ? 'next' : 'prev');
              return;
            }
            playPageFlipSound(true);
            if (e.point.x < REHAL_POS[0]) {
              onFlipFrom3D('next');
            } else {
              onFlipFrom3D('prev');
            }
          }}
        >
          {/* Rounded Crimson Spine Core */}
          <mesh castShadow position={[0, 0, -0.012]}>
            <boxGeometry args={[0.044, pageH + 0.025, 0.028]} />
            <meshStandardMaterial color={CRIMSON_LEATHER} roughness={0.44} metalness={0.12} />
          </mesh>

          {/* Left Hinged Wing (Cover + Cream Page Block + Illuminated Left Page) */}
          <group ref={leftWingPivotRef} position={[-0.02, 0, 0]}>
            <mesh castShadow receiveShadow position={[-(pageW / 2 + 0.008), 0, -0.014]}>
              <boxGeometry args={[pageW + 0.02, pageH + 0.024, 0.012]} />
              <meshStandardMaterial map={coverTexture} roughness={0.44} metalness={0.15} />
            </mesh>
            <mesh receiveShadow position={[-(pageW / 2), 0, 0.004]}>
              <boxGeometry args={[pageW, pageH, blockT]} />
              <meshStandardMaterial color="#f5eed6" roughness={0.86} />
            </mesh>
            <mesh position={[-(pageW / 2), 0, 0.018]}>
              <planeGeometry args={[pageW - 0.008, pageH - 0.008]} />
              <meshStandardMaterial map={leftTex} roughness={0.84} />
            </mesh>
          </group>

          {/* Right Hinged Wing (Cover + Cream Page Block + Illuminated Right Page) */}
          <group ref={rightWingPivotRef} position={[0.02, 0, 0]}>
            <mesh castShadow receiveShadow position={[pageW / 2 + 0.008, 0, -0.014]}>
              <boxGeometry args={[pageW + 0.02, pageH + 0.024, 0.012]} />
              <meshStandardMaterial map={coverTexture} roughness={0.44} metalness={0.15} />
            </mesh>
            <mesh receiveShadow position={[pageW / 2, 0, 0.004]}>
              <boxGeometry args={[pageW, pageH, blockT]} />
              <meshStandardMaterial color="#f5eed6" roughness={0.86} />
            </mesh>
            <mesh position={[pageW / 2, 0, 0.018]}>
              <planeGeometry args={[pageW - 0.008, pageH - 0.008]} />
              <meshStandardMaterial map={rightTex} roughness={0.84} />
            </mesh>
          </group>

          {/* Animated 3D Turning Page Leaf */}
          <group ref={turningLeafPivotRef} position={[0, 0, 0.024]} visible={false}>
            <mesh position={[-(pageW / 2), 0, 0]}>
              <planeGeometry args={[pageW - 0.01, pageH - 0.01]} />
              <meshStandardMaterial color="#fffee9" side={THREE.DoubleSide} roughness={0.82} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}
