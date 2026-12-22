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
import type { MobileMoveInput, WalkGoal } from './three/PlayerController';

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
  const [activeHall, setActiveHall] = useState<HallId>(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('hall') as HallId | null;
    return requested && requested in HALLS ? requested : 'entrance';
  });
  const [walkGoal, setWalkGoal] = useState<WalkGoal | null>(null);
  const [walkIndicator, setWalkIndicator] = useState<{ x: number; z: number } | null>(null);
  const [isGuidedTour, setIsGuidedTour] = useState(false);
  const [artworks, setArtworks] = useState<ArtworkV1[]>([]);
  const [selectedArtwork, setSelectedArtwork] = useState<ArtworkV1 | null>(null);
  const [showDirectory, setShowDirectory] = useState(false);
  const [studioInspiration, setStudioInspiration] = useState<StudioInspiration | null>(null);
  const [mobileInput, setMobileInput] = useState<MobileMoveInput>({
    forward: 0,
    strafe: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  // Smoothly walk to a selected landmark waypoint (no abrupt black-screen teleport)
  const handleSelectHall = useCallback((hallId: HallId) => {
    const target = HALLS[hallId];
    setIsGuidedTour(false);
    setActiveHall(hallId);
    setWalkIndicator({ x: target.spawn[0], z: target.spawn[2] });
    setWalkGoal((prev) => ({
      waypoints: [{ x: target.spawn[0], z: target.spawn[2], yaw: target.spawnYaw }],
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleFloorClick = useCallback((point: { x: number; z: number }) => {
    setIsGuidedTour(false);
    setWalkIndicator(point);
    setWalkGoal((prev) => ({
      waypoints: [{ x: point.x, z: point.z }],
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleToggleGuidedTour = useCallback(() => {
    setWalkIndicator(null);
    setIsGuidedTour((v) => !v);
  }, []);

  useEffect(() => {
    artworkRepository.listArtworks().then(setArtworks);
  }, []);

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
        walkGoal={walkGoal}
        walkIndicator={walkIndicator}
        isGuidedTour={isGuidedTour}
        mobileInput={mobileInput}
        onFloorClick={handleFloorClick}
        onUserInterruptWalk={() => setIsGuidedTour(false)}
        onWalkProgress={setWalkIndicator}
        onSelectArtwork={setSelectedArtwork}
      />

      <HUD
        activeHall={activeHall}
        isGuidedTour={isGuidedTour}
        onToggleGuidedTour={handleToggleGuidedTour}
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
