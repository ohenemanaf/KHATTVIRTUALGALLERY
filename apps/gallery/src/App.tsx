import { useCallback, useEffect, useState } from 'react';
import type { ArtworkV1, HallId, StudioInspiration } from './contracts/artwork';
import { HALLS } from './data/halls';
import { artworkRepository } from './repositories/artworkRepository';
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
  const [artworks, setArtworks] = useState<ArtworkV1[]>([]);
  const [selectedArtwork, setSelectedArtwork] = useState<ArtworkV1 | null>(null);
  const [showDirectory, setShowDirectory] = useState(false);
  const [studioInspiration, setStudioInspiration] = useState<StudioInspiration | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [mobileInput, setMobileInput] = useState<MobileMoveInput>({
    forward: 0,
    strafe: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  const handleSelectHall = useCallback((hallId: HallId) => {
    const target = HALLS[hallId];
    setIsTransitioning(true);
    window.setTimeout(() => {
      setActiveHall(hallId);
      setTeleportTarget((prev) => ({
        position: target.spawn,
        yaw: target.spawnYaw,
        seq: (prev?.seq ?? 0) + 1,
      }));
      window.setTimeout(() => setIsTransitioning(false), 180);
    }, 160);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('hall') as HallId | null;
    const initial: HallId = requested && requested in HALLS ? requested : 'entrance';
    handleSelectHall(initial);
    artworkRepository.listArtworks().then(setArtworks);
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
        artworks={artworks}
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

      {/* Subtle museum hall transition veil */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 35,
          backgroundColor: '#0c0e12',
          opacity: isTransitioning ? 0.85 : 0,
          pointerEvents: 'none',
          transition: 'opacity 0.18s ease',
        }}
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
