import { useCallback, useEffect, useState } from 'react';
import type { ArtworkV1, HallId, StudioInspiration } from './contracts/artwork';
import { HALLS } from './data/halls';
import { MuseumScene } from './three/MuseumScene';
import { HUD } from './components/HUD';
import { ArtworkInspector } from './components/ArtworkInspector';
import { HallDirectoryModal } from './components/HallDirectoryModal';
import { CreationStudioModal } from './components/CreationStudioModal';
import { WebGLFallback } from './components/WebGLFallback';
import type { MobileMoveInput } from './three/PlayerController';

function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

export function App() {
  const [webglSupported] = useState(() => checkWebGLSupport());
  const [activeHall, setActiveHall] = useState<HallId>('entrance');
  const [teleportTarget, setTeleportTarget] = useState<{
    position: [number, number, number];
    yaw: number;
    seq: number;
  } | null>(null);
  const [selectedArtwork, setSelectedArtwork] = useState<ArtworkV1 | null>(null);
  const [showDirectory, setShowDirectory] = useState(false);
  const [studioInspiration, setStudioInspiration] = useState<StudioInspiration | null>(null);
  const [mobileInput, setMobileInput] = useState<MobileMoveInput>({
    forward: 0,
    strafe: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  const handleSelectHall = useCallback((hallId: HallId) => {
    const target = HALLS[hallId];
    setActiveHall(hallId);
    setTeleportTarget((prev) => ({
      position: target.spawn,
      yaw: target.spawnYaw,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  useEffect(() => {
    // Initialize camera at Grand Entrance Hall spawn
    handleSelectHall('entrance');
  }, [handleSelectHall]);

  if (!webglSupported) {
    return (
      <>
        <WebGLFallback onSelectArtwork={setSelectedArtwork} />
        {selectedArtwork && (
          <ArtworkInspector
            artwork={selectedArtwork}
            onClose={() => setSelectedArtwork(null)}
            onCreateSimilar={(inspiration) => {
              setSelectedArtwork(null);
              setStudioInspiration(inspiration);
            }}
          />
        )}
        {studioInspiration && (
          <CreationStudioModal
            inspiration={studioInspiration}
            onClose={() => setStudioInspiration(null)}
          />
        )}
      </>
    );
  }

  return (
    <main style={{ width: '100%', height: '100%', position: 'relative' }}>
      <MuseumScene
        activeHall={activeHall}
        teleportTarget={teleportTarget}
        mobileInput={mobileInput}
        onSelectArtwork={setSelectedArtwork}
        onEnterHall={handleSelectHall}
      />

      <HUD
        activeHall={activeHall}
        onSelectHall={handleSelectHall}
        onOpenDirectory={() => setShowDirectory(true)}
        onMobileInputChange={setMobileInput}
      />

      {showDirectory && (
        <HallDirectoryModal
          activeHall={activeHall}
          onClose={() => setShowDirectory(false)}
          onSelectHall={handleSelectHall}
          onInspectArtwork={(art) => setSelectedArtwork(art)}
        />
      )}

      {selectedArtwork && (
        <ArtworkInspector
          artwork={selectedArtwork}
          onClose={() => setSelectedArtwork(null)}
          onCreateSimilar={(inspiration) => {
            setSelectedArtwork(null);
            setStudioInspiration(inspiration);
          }}
        />
      )}

      {studioInspiration && (
        <CreationStudioModal
          inspiration={studioInspiration}
          onClose={() => setStudioInspiration(null)}
        />
      )}
    </main>
  );
}

export default App;
