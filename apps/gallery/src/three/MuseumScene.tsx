import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { HALLS } from '../data/halls';
import type { ArtworkV1, HallId } from '../contracts/artwork';
import { MuseumHall } from './MuseumArchitecture';
import { ArtworkFrame } from './ArtworkFrame';
import { PlayerController, type MobileMoveInput } from './PlayerController';

interface MuseumSceneProps {
  artworks: ArtworkV1[];
  activeHall: HallId;
  teleportTarget: { position: [number, number, number]; yaw: number; seq: number } | null;
  mobileInput: MobileMoveInput;
  onSelectArtwork: (artwork: ArtworkV1) => void;
  onEnterHall: (hallId: HallId) => void;
}

export function MuseumScene({
  artworks,
  activeHall,
  teleportTarget,
  mobileInput,
  onSelectArtwork,
  onEnterHall,
}: MuseumSceneProps) {
  const hall = HALLS[activeHall];

  const hallArtworks = useMemo(
    () => artworks.filter((a) => a.hallId === activeHall),
    [artworks, activeHall],
  );

  const reflectiveFloor = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= 768;
  }, []);

  return (
    <Canvas
      style={{ width: '100%', height: '100%', display: 'block' }}
      camera={{ fov: 56, near: 0.1, far: 120, position: hall.spawn }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.96,
      }}
    >
      <color attach="background" args={['#f4f4f1']} />
      <hemisphereLight args={['#ffffff', '#e8e8e4', 0.72]} />
      <directionalLight position={[6, 12, 8]} intensity={0.5} color="#fffdf8" />

      <Suspense fallback={null}>
        <MuseumHall
          hall={hall}
          reflectiveFloor={reflectiveFloor}
          onEnterHall={onEnterHall}
        />

        {hallArtworks.map((art, indexInHall) => {
          const [hx, , hz] = hall.center;
          const [, d] = hall.size;
          const offsetX = (indexInHall - (hallArtworks.length - 1) / 2) * 5.2;
          const pos: [number, number, number] = [hx + offsetX, 2.5, hz - d / 2 + 0.3];

          return (
            <ArtworkFrame
              key={art.id}
              artwork={art}
              position={pos}
              rotationY={0}
              onSelect={(selected) => onSelectArtwork(selected)}
            />
          );
        })}

        <PlayerController
          activeHall={activeHall}
          teleportTarget={teleportTarget}
          mobileInput={mobileInput}
        />
      </Suspense>
    </Canvas>
  );
}
