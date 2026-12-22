import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { HALLS, MOSQUE } from '../data/halls';
import type { ArtworkV1, HallId } from '../contracts/artwork';
import { GrandMosque } from './MuseumArchitecture';
import { ArtworkFrame } from './ArtworkFrame';
import { PlayerController, type MobileMoveInput, type WalkGoal } from './PlayerController';

interface MuseumSceneProps {
  artworks: ArtworkV1[];
  activeHall: HallId;
  walkGoal: WalkGoal | null;
  walkIndicator: { x: number; z: number } | null;
  isGuidedTour: boolean;
  mobileInput: MobileMoveInput;
  onFloorClick: (point: { x: number; z: number }) => void;
  onUserInterruptWalk: () => void;
  onWalkProgress: (pos: { x: number; z: number } | null) => void;
  onSelectArtwork: (artwork: ArtworkV1) => void;
}

/** Curated wall positions around the continuous Grand Mosque interior & courtyard Riwaq walls. */
export const WALL_SLOTS: { pos: [number, number, number]; rotY: number }[] = [
  // North Qibla wall flanking the Mihrab
  { pos: [-14, 3.2, MOSQUE.northZ + 0.55], rotY: 0 },
  { pos: [14, 3.2, MOSQUE.northZ + 0.55], rotY: 0 },
  // West colonnade gallery wall (facing East)
  { pos: [-MOSQUE.halfW + 0.55, 3.2, -14], rotY: Math.PI / 2 },
  { pos: [-MOSQUE.halfW + 0.55, 3.2, -2], rotY: Math.PI / 2 },
  { pos: [-MOSQUE.halfW + 0.55, 3.2, 10], rotY: Math.PI / 2 },
  // East colonnade gallery wall (facing West)
  { pos: [MOSQUE.halfW - 0.55, 3.2, -14], rotY: -Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.55, 3.2, -2], rotY: -Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.55, 3.2, 10], rotY: -Math.PI / 2 },
  // Shaded Outer Courtyard Riwaq walls (West & East)
  { pos: [-MOSQUE.halfW + 0.55, 3.0, 29], rotY: Math.PI / 2 },
  { pos: [MOSQUE.halfW - 0.55, 3.0, 29], rotY: -Math.PI / 2 },
];

export function MuseumScene({
  artworks,
  activeHall,
  walkGoal,
  walkIndicator,
  isGuidedTour,
  mobileInput,
  onFloorClick,
  onUserInterruptWalk,
  onWalkProgress,
  onSelectArtwork,
}: MuseumSceneProps) {
  const initialWaypoint = HALLS[activeHall];

  const reflectiveFloor = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= 768;
  }, []);

  return (
    <Canvas
      style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', display: 'block' }}
      camera={{ fov: 58, near: 0.1, far: 180, position: initialWaypoint.spawn }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.96,
      }}
    >
      {/* Bright serene sky + subtle sunlit atmospheric depth */}
      <color attach="background" args={['#e8f0f7']} />
      <fog attach="fog" args={['#edf2f7', 42, 115]} />
      <hemisphereLight args={['#ffffff', '#e4e3de', 0.72]} />
      <directionalLight position={[18, 34, 28]} intensity={0.85} color="#fffcf4" />
      <directionalLight position={[-14, 20, -16]} intensity={0.35} color="#f5f8fc" />

      <Suspense fallback={null}>
        <GrandMosque
          reflectiveFloor={reflectiveFloor}
          onFloorClick={onFloorClick}
          walkIndicator={walkIndicator}
        />

        {artworks.map((art, idx) => {
          const slot =
            WALL_SLOTS[idx] ?? {
              pos: [
                idx % 2 === 0 ? -MOSQUE.halfW + 0.55 : MOSQUE.halfW - 0.55,
                3.2,
                26 + Math.floor((idx - WALL_SLOTS.length) / 2) * 6,
              ] as [number, number, number],
              rotY: idx % 2 === 0 ? Math.PI / 2 : -Math.PI / 2,
            };

          return (
            <ArtworkFrame
              key={art.id}
              artwork={art}
              position={slot.pos}
              rotationY={slot.rotY}
              onSelect={(selected) => onSelectArtwork(selected)}
            />
          );
        })}

        <PlayerController
          walkGoal={walkGoal}
          isGuidedTour={isGuidedTour}
          mobileInput={mobileInput}
          onUserInterruptWalk={onUserInterruptWalk}
          onWalkProgress={onWalkProgress}
        />
      </Suspense>
    </Canvas>
  );
}
