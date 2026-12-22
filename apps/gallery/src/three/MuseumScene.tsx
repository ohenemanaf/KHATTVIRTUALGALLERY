import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ARTWORKS } from '../data/artworks';
import { HALLS } from '../data/halls';
import type { ArtworkV1, HallId } from '../contracts/artwork';
import { MuseumArchitecture } from './MuseumArchitecture';
import { ArtworkFrame } from './ArtworkFrame';
import { PlayerController, type MobileMoveInput } from './PlayerController';

interface MuseumSceneProps {
  activeHall: HallId;
  teleportTarget: { position: [number, number, number]; yaw: number; seq: number } | null;
  mobileInput: MobileMoveInput;
  onSelectArtwork: (artwork: ArtworkV1) => void;
  onEnterHall: (hallId: HallId) => void;
}

export function MuseumScene({
  activeHall,
  teleportTarget,
  mobileInput,
  onSelectArtwork,
  onEnterHall,
}: MuseumSceneProps) {
  const hall = HALLS[activeHall];

  return (
    <Canvas
      camera={{ fov: 60, near: 0.1, far: 120, position: hall.spawn }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={[hall.isNight ? '#070b14' : '#e8e2d7']} />
      <hemisphereLight args={[hall.ambientColor, '#2a2622', hall.ambientIntensity]} />

      <Suspense fallback={null}>
        <MuseumArchitecture onEnterHall={onEnterHall} />

        {ARTWORKS.map((art) => {
          const artHall = HALLS[art.hallId];
          const [hx, , hz] = artHall.center;
          const [, d] = artHall.size;
          const pos: [number, number, number] = [hx, 2.5, hz - d / 2 + 0.3];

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
