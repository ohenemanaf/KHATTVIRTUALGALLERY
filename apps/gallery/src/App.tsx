import { useCallback, useEffect, useState } from 'react';
import type { ArtworkV1, HallId, StudioInspiration } from './contracts/artwork';
import { HALLS } from './data/halls';
import { artworkRepository } from './repositories/artworkRepository';
import { spatialAudio } from './audio/ambientSound';
import { resolveMovement } from './three/collision';
import { isTimeOfDay, type TimeOfDay } from './three/lightingPresets';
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
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('time');
    return isTimeOfDay(requested) ? requested : 'midday';
  });
  const [walkGoal, setWalkGoal] = useState<WalkGoal | null>(null);
  const [walkIndicator, setWalkIndicator] = useState<{ x: number; z: number } | null>(null);
  const [isGuidedTour, setIsGuidedTour] = useState(false);
  const [artworks, setArtworks] = useState<ArtworkV1[]>([]);
  const [selectedArtwork, setSelectedArtwork] = useState<ArtworkV1 | null>(null);
  const [showDirectory, setShowDirectory] = useState(false);
  const [studioInspiration, setStudioInspiration] = useState<StudioInspiration | null>(null);
  const [editingArtwork, setEditingArtwork] = useState<ArtworkV1 | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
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

  /** Opens the floating side sheet AND glides the camera smoothly up to view the artwork live on the wall. */
  const handleSelectArtwork = useCallback(
    (artwork: ArtworkV1, worldPos?: [number, number, number], rotationY?: number) => {
      setSelectedArtwork(artwork);
      if (worldPos && rotationY !== undefined) {
        const viewDist = 4.2;
        const targetX = worldPos[0] + Math.sin(rotationY) * viewDist;
        const targetZ = worldPos[2] + Math.cos(rotationY) * viewDist;
        const clamped = resolveMovement({ x: targetX, z: targetZ }, { x: targetX, z: targetZ });
        setIsGuidedTour(false);
        setWalkIndicator({ x: clamped.x, z: clamped.z });
        setWalkGoal((prev) => ({
          waypoints: [{ x: clamped.x, z: clamped.z, lookAt: worldPos }],
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    },
    [],
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      void spatialAudio.setEnabled(next);
      return next;
    });
  }, []);

  const handleOpenStudio = useCallback(() => {
    setEditingArtwork(null);
    setStudioInspiration({
      designStyle: 'Geometric Interweaving',
      weavingStyle: 'Clean Wallpaper',
      palette: { background: '#11141C', arabicFill: '#E6B856', englishFill: '#D8DEEA', accent: '#E6B856' },
      sourceArtworkTitle: 'Khatt Studio',
    });
  }, []);

  const handleEditArtwork = useCallback((artwork: ArtworkV1) => {
    setSelectedArtwork(null);
    setEditingArtwork(artwork);
    setStudioInspiration({
      designStyle: artwork.designStyle,
      weavingStyle: artwork.weavingStyle,
      palette: artwork.palette,
      sourceArtworkTitle: artwork.title.en,
    });
  }, []);

  const handleDeleteArtwork = useCallback(async (artwork: ArtworkV1) => {
    await artworkRepository.deleteArtwork(artwork.id);
    const updated = await artworkRepository.listArtworks();
    setArtworks(updated);
    setSelectedArtwork(null);
  }, []);

  const handleExhibitArtwork = useCallback(async (newArtwork: ArtworkV1) => {
    await artworkRepository.saveArtwork(newArtwork);
    const updated = await artworkRepository.listArtworks();
    setArtworks(updated);
    setEditingArtwork(null);
    setStudioInspiration(null);
    // Smoothly walk visitor to the chosen wing where the artwork is hung
    const target = HALLS[newArtwork.hallId];
    setIsGuidedTour(false);
    setActiveHall(newArtwork.hallId);
    setWalkGoal((prev) => ({
      waypoints: [{ x: target.spawn[0], z: target.spawn[2], yaw: target.spawnYaw }],
      seq: (prev?.seq ?? 0) + 1,
    }));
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
            onExhibitArtwork={handleExhibitArtwork}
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
        timeOfDay={timeOfDay}
        walkGoal={walkGoal}
        walkIndicator={walkIndicator}
        isGuidedTour={isGuidedTour}
        mobileInput={mobileInput}
        onFloorClick={handleFloorClick}
        onUserInterruptWalk={() => setIsGuidedTour(false)}
        onWalkProgress={setWalkIndicator}
        onSelectArtwork={handleSelectArtwork}
      />

      <HUD
        activeHall={activeHall}
        timeOfDay={timeOfDay}
        onChangeTimeOfDay={setTimeOfDay}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        isGuidedTour={isGuidedTour}
        onToggleGuidedTour={handleToggleGuidedTour}
        onSelectHall={handleSelectHall}
        onOpenDirectory={() => setShowDirectory(true)}
        onOpenStudio={handleOpenStudio}
        onMobileInputChange={setMobileInput}
      />

      {showDirectory && (
        <HallDirectoryModal
          activeHall={activeHall}
          artworks={artworks}
          onClose={() => setShowDirectory(false)}
          onSelectHall={handleSelectHall}
          onInspectArtwork={(art) => setSelectedArtwork(art)}
        />
      )}

      {selectedArtwork && (
        <ArtworkInspector
          artwork={selectedArtwork}
          onClose={() => setSelectedArtwork(null)}
          onEditArtwork={handleEditArtwork}
          onDeleteArtwork={handleDeleteArtwork}
          onCreateSimilar={(inspiration) => {
            setSelectedArtwork(null);
            setEditingArtwork(null);
            setStudioInspiration(inspiration);
          }}
        />
      )}

      {studioInspiration && (
        <CreationStudioModal
          inspiration={studioInspiration}
          editingArtwork={editingArtwork}
          onClose={() => {
            setEditingArtwork(null);
            setStudioInspiration(null);
          }}
          onExhibitArtwork={handleExhibitArtwork}
        />
      )}
    </main>
  );
}

export default App;
