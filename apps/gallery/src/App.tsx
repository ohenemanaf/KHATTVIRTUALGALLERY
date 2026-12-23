import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArtworkV1, HallId, StudioInspiration } from './contracts/artwork';
import { HALLS, MOSQUE } from './data/halls';
import { ISLAMIC_HERITAGE_ARTWORKS } from './data/islamicHeritageArtworks';
import {
  getSpreadIndexForSurah,
  loadFullQuran,
  paginateQuran,
  type MushafPagination,
  type QuranSurah,
} from './data/quranPaginator';
import { artworkRepository } from './repositories/artworkRepository';
import { spatialAudio } from './audio/ambientSound';
import { assignArtworkSlots } from './three/artworkSlots';
import { resolveMovement } from './three/collision';
import { isTimeOfDay, type TimeOfDay } from './three/lightingPresets';
import { REHAL_BOOK_REST_POS, REHAL_POS, type QuranBookPhase } from './three/quranBookAnimation';
import { computeJourneyProgress } from './three/scrollPhysics';
import { MuseumScene } from './three/MuseumScene';
import { HUD } from './components/HUD';
import type { MobileMoveInput, WalkGoal } from './three/PlayerController';
import type { RotundaStatus } from './three/CircularGalleryScene';

const CircularGalleryScene = lazy(() =>
  import('./three/CircularGalleryScene').then((m) => ({ default: m.CircularGalleryScene })),
);

const FloorplanPopover = lazy(() =>
  import('./components/FloorplanPopover').then((m) => ({ default: m.FloorplanPopover })),
);
const ArtworkInspector = lazy(() =>
  import('./components/ArtworkInspector').then((m) => ({ default: m.ArtworkInspector })),
);
const HallDirectoryModal = lazy(() =>
  import('./components/HallDirectoryModal').then((m) => ({ default: m.HallDirectoryModal })),
);
const CreationStudioModal = lazy(() =>
  import('./components/CreationStudioModal').then((m) => ({ default: m.CreationStudioModal })),
);
const QuranReaderModal = lazy(() =>
  import('./components/QuranReaderModal').then((m) => ({ default: m.QuranReaderModal })),
);
const AsmaAndVersesModal = lazy(() =>
  import('./components/AsmaAndVersesModal').then((m) => ({ default: m.AsmaAndVersesModal })),
);
const WebGLFallback = lazy(() =>
  import('./components/WebGLFallback').then((m) => ({ default: m.WebGLFallback })),
);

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
  const [showFloorplan, setShowFloorplan] = useState(false);
  const [journeyProgress, setJourneyProgress] = useState(() =>
    Math.round(computeJourneyProgress(HALLS[activeHall].spawn[2]) * 100),
  );
  const [studioInspiration, setStudioInspiration] = useState<StudioInspiration | null>(null);
  const [asmaModalTab, setAsmaModalTab] = useState<'names' | 'verses' | null>(() => {
    const param = new URLSearchParams(window.location.search).get('asma');
    return param === 'names' || param === 'verses' ? param : null;
  });
  const [editingArtwork, setEditingArtwork] = useState<ArtworkV1 | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const [buildingMode, setBuildingMode] = useState<'mosque' | 'rotunda'>(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    const raw = params.get('demoCount');
    const hasDemo = raw !== null && Number.isFinite(Number(raw)) && Number(raw) > 0;
    return view === 'full-rotunda' || (hasDemo && view === 'rotunda') ? 'rotunda' : 'mosque';
  });
  const [rotundaDemoCount] = useState<number | null>(() => {
    const raw = new URLSearchParams(window.location.search).get('demoCount');
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? Math.min(2000, Math.floor(parsed)) : null;
  });
  const [rotundaStatus, setRotundaStatus] = useState<RotundaStatus | null>(null);
  const [rotundaJumpS, setRotundaJumpS] = useState<{ s: number; seq: number } | null>(null);
  const [rotundaInitialEdge] = useState<'east' | 'west'>('east');
  const [mosqueReturnSpawn, setMosqueReturnSpawn] = useState<{ position: [number, number, number]; yaw: number } | null>(null);

  // Interactive 3D Quran Shelf -> Rehal Stand -> RTL Page-Flipping Mushaf state
  const [quranPhase, setQuranPhase] = useState<QuranBookPhase>('idle');
  const [quranShelfOrigin, setQuranShelfOrigin] = useState<[number, number, number]>([-7.25, 2.55, MOSQUE.northZ + 0.65]);
  const [quranSurahs, setQuranSurahs] = useState<QuranSurah[]>([]);
  const [quranPagination, setQuranPagination] = useState<MushafPagination | null>(null);
  const [quranSpreadIndex, setQuranSpreadIndex] = useState(0);
  const [quranReaderVisible, setQuranReaderVisible] = useState(false);
  const [quranTurnToken, setQuranTurnToken] = useState(0);
  const [quranTurnDir, setQuranTurnDir] = useState<'next' | 'prev'>('next');

  const [mobileInput, setMobileInput] = useState<MobileMoveInput>({
    forward: 0,
    strafe: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  const allExhibitionArtworks = useMemo(
    () => [...artworks, ...ISLAMIC_HERITAGE_ARTWORKS],
    [artworks],
  );
  const slotMap = useMemo(() => assignArtworkSlots(allExhibitionArtworks), [allExhibitionArtworks]);
  const rotundaArtworks = useMemo(() => {
    if (!rotundaDemoCount || allExhibitionArtworks.length === 0) return allExhibitionArtworks;
    return Array.from({ length: rotundaDemoCount }, (_, i) => {
      const base = allExhibitionArtworks[i % allExhibitionArtworks.length];
      return {
        ...base,
        id: `${base.id}_demo_${i + 1}`,
        slug: `${base.slug}-demo-${i + 1}`,
        title: {
          ...base.title,
          en: `${base.title.en} · #${i + 1}`,
        },
      };
    });
  }, [allExhibitionArtworks, rotundaDemoCount]);
  const deepLinkHandled = useRef(false);

  // Smoothly walk to a selected landmark waypoint (no abrupt black-screen teleport)
  const handleSelectHall = useCallback((hallId: HallId) => {
    const target = HALLS[hallId];
    setBuildingMode('mosque');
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

  const handleVisitWudu = useCallback(() => {
    setBuildingMode('mosque');
    setIsGuidedTour(false);
    setHoverHint(null);
    setSelectedArtwork(null);
    setShowDirectory(false);
    setStudioInspiration(null);
    setAsmaModalTab(null);
    setActiveHall('entrance');
    setWalkIndicator({ x: 20, z: 67.5 });
    setWalkGoal((prev) => ({
      waypoints: [{ x: 20, z: 67.5, lookAt: [20, 1.75, MOSQUE.southZ - 0.5] }],
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  /** Opens the floating side sheet AND glides the camera smoothly up to view the artwork live on the wall. */
  const handleSelectArtwork = useCallback(
    (artwork: ArtworkV1, worldPos?: [number, number, number], rotationY?: number) => {
      setHoverHint(null);
      setSelectedArtwork(artwork);
      const slot = slotMap.get(artwork.id);
      const resolvedPos = worldPos ?? slot?.pos;
      const resolvedRot = rotationY ?? slot?.rotY;
      if (resolvedPos && resolvedRot !== undefined) {
        const viewDist = 4.2;
        const targetX = resolvedPos[0] + Math.sin(resolvedRot) * viewDist;
        const targetZ = resolvedPos[2] + Math.cos(resolvedRot) * viewDist;
        const clamped = resolveMovement({ x: targetX, z: targetZ }, { x: targetX, z: targetZ });
        setIsGuidedTour(false);
        setWalkIndicator({ x: clamped.x, z: clamped.z });
        setWalkGoal((prev) => ({
          waypoints: [{ x: clamped.x, z: clamped.z, lookAt: resolvedPos }],
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    },
    [slotMap],
  );

  const selectedIndex = useMemo(
    () => (selectedArtwork ? allExhibitionArtworks.findIndex((a) => a.id === selectedArtwork.id) : -1),
    [selectedArtwork, allExhibitionArtworks],
  );

  const handleNavigateArtwork = useCallback(
    (delta: -1 | 1) => {
      if (allExhibitionArtworks.length === 0 || selectedIndex < 0) return;
      const nextIdx = (selectedIndex + delta + allExhibitionArtworks.length) % allExhibitionArtworks.length;
      handleSelectArtwork(allExhibitionArtworks[nextIdx]);
    },
    [allExhibitionArtworks, selectedIndex, handleSelectArtwork],
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      void spatialAudio.setEnabled(next);
      return next;
    });
  }, []);

  const handleOpenStudio = useCallback(() => {
    setHoverHint(null);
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
    if (buildingMode === 'rotunda') {
      const idx = updated.findIndex((a) => a.id === newArtwork.id);
      if (idx >= 0) {
        const targetArc = 6.0 + (Math.floor(idx / 2) + 0.5) * 6.2;
        setRotundaJumpS((prev) => ({ s: targetArc, seq: (prev?.seq ?? 0) + 1 }));
      }
      return;
    }
    setActiveHall(newArtwork.hallId);
    setIsGuidedTour(false);

    // Glide smoothly directly in front of the newly hung artwork in its chosen wing
    const updatedSlots = assignArtworkSlots(updated);
    const newSlot = updatedSlots.get(newArtwork.id);
    if (newSlot) {
      const viewDist = 4.2;
      const targetX = newSlot.pos[0] + Math.sin(newSlot.rotY) * viewDist;
      const targetZ = newSlot.pos[2] + Math.cos(newSlot.rotY) * viewDist;
      const clamped = resolveMovement({ x: targetX, z: targetZ }, { x: targetX, z: targetZ });
      setWalkIndicator({ x: clamped.x, z: clamped.z });
      setWalkGoal((prev) => ({
        waypoints: [{ x: clamped.x, z: clamped.z, lookAt: newSlot.pos }],
        seq: (prev?.seq ?? 0) + 1,
      }));
    } else {
      const target = HALLS[newArtwork.hallId];
      setWalkGoal((prev) => ({
        waypoints: [{ x: target.spawn[0], z: target.spawn[2], yaw: target.spawnYaw }],
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
  }, []);

  const ensureQuranLoaded = useCallback(async () => {
    if (quranPagination) return quranPagination;
    const loaded = await loadFullQuran();
    const paginated = paginateQuran(loaded);
    setQuranSurahs(loaded);
    setQuranPagination(paginated);
    return paginated;
  }, [quranPagination]);

  const handleClickQuranShelf = useCallback(
    (origin: [number, number, number]) => {
      void ensureQuranLoaded();
      setHoverHint(null);
      setSelectedArtwork(null);
      setShowDirectory(false);
      setStudioInspiration(null);
      setEditingArtwork(null);
      setIsGuidedTour(false);
      setActiveHall('royal-gold');
      setQuranShelfOrigin(origin);
      setQuranReaderVisible(false);
      setQuranPhase('flying-to-stand');
      setWalkIndicator({ x: REHAL_POS[0], z: REHAL_POS[2] + 2.05 });
      setWalkGoal((prev) => ({
        waypoints: [{ x: REHAL_POS[0], z: REHAL_POS[2] + 2.05, lookAt: REHAL_BOOK_REST_POS }],
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    [ensureQuranLoaded],
  );

  const handleQuranArrivedOpen = useCallback(() => {
    setQuranPhase((cur) => {
      if (cur === 'flying-to-stand') return 'opening';
      if (cur === 'opening') {
        setQuranReaderVisible(true);
        return 'open';
      }
      return cur;
    });
  }, []);

  const handleQuranReturnToShelf = useCallback(() => {
    setQuranReaderVisible(false);
    setQuranPhase('closing');
  }, []);

  const handleQuranReturnedStep = useCallback(() => {
    setQuranPhase((cur) => {
      if (cur === 'closing') return 'returning';
      if (cur === 'returning') return 'idle';
      return cur;
    });
  }, []);

  const handleChangeQuranSpread = useCallback((nextSpread: number, direction: 'next' | 'prev') => {
    setQuranTurnDir(direction);
    setQuranTurnToken((t) => t + 1);
    setQuranSpreadIndex(nextSpread);
  }, []);

  const handleFlipQuranFrom3D = useCallback(
    (direction: 'next' | 'prev') => {
      if (!quranPagination) return;
      const maxSpread = Math.max(0, quranPagination.totalSpreads - 1);
      setQuranTurnDir(direction);
      setQuranTurnToken((t) => t + 1);
      setQuranSpreadIndex((cur) =>
        direction === 'next' ? Math.min(maxSpread, cur + 1) : Math.max(0, cur - 1),
      );
    },
    [quranPagination],
  );

  const handleOpenQuranAtSurah = useCallback(
    (surahId: number) => {
      setAsmaModalTab(null);
      setSelectedArtwork(null);
      setShowDirectory(false);
      void ensureQuranLoaded().then((paginated) => {
        setQuranSpreadIndex(getSpreadIndexForSurah(paginated, surahId));
        setActiveHall('royal-gold');
        setQuranPhase('open');
        setQuranReaderVisible(true);
      });
    },
    [ensureQuranLoaded],
  );

  const handleCreateSacredWallpaper = useCallback(
    (en: string, ar: string, title: string) => {
      setAsmaModalTab(null);
      setEditingArtwork(null);
      setStudioInspiration({
        designStyle: 'Sacred Calligraphy',
        weavingStyle: 'Clean Wallpaper',
        palette: {
          background: '#0e3c3b',
          arabicFill: '#e6c268',
          englishFill: '#f4efe2',
          accent: '#d4af37',
        },
        sourceArtworkTitle: title,
        initialEnglish: en,
        initialArabic: ar,
        isSacred: true,
      });
    },
    [],
  );

  const [initialSpawnOverride] = useState<{ position: [number, number, number]; yaw: number } | null>(() => {
    const viewParam = new URLSearchParams(window.location.search).get('view');
    if (viewParam === 'wudu') {
      return { position: [12, 1.75, 37.8], yaw: Math.PI };
    }
    if (viewParam === 'mihrab') {
      return { position: [0, 1.75, -18.5], yaw: 0 };
    }
    if (viewParam === 'mihrab-inside') {
      return { position: [0, 1.75, -27.2], yaw: 0 };
    }
    if (viewParam === 'gate-open') {
      return { position: [0, 1.75, 22.5], yaw: 0 };
    }
    if (viewParam === 'rotunda-portal') {
      return { position: [18.5, 1.75, 14.8], yaw: -Math.PI / 2 };
    }
    if (viewParam === 'rotunda') {
      return { position: [29.8, 1.75, 14.1], yaw: -Math.PI / 2 + 0.32 };
    }
    if (viewParam === 'rotunda-return') {
      return { position: [31.5, 1.75, -18.8], yaw: Math.PI / 2 - 0.18 };
    }
    return null;
  });

  const handleEnterRotunda = useCallback((side: 'east' | 'west') => {
    setHoverHint(null);
    setIsGuidedTour(false);
    setShowFloorplan(false);
    setBuildingMode('mosque');
    if (side === 'west') {
      setWalkIndicator({ x: 29.8, z: -19.2 });
      setWalkGoal((prev) => ({
        waypoints: [
          { x: 24.5, z: -20.2 },
          { x: 29.8, z: -19.2, yaw: -Math.PI / 2 - 0.25 },
        ],
        seq: (prev?.seq ?? 0) + 1,
      }));
    } else {
      setWalkIndicator({ x: 30.2, z: 14.1 });
      setWalkGoal((prev) => ({
        waypoints: [
          { x: 24.5, z: 14.8 },
          { x: 30.2, z: 14.1, yaw: -Math.PI / 2 + 0.32 },
        ],
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
  }, []);

  const handleReenterMosque = useCallback((exitSide: 'east' | 'west') => {
    setHoverHint(null);
    setIsGuidedTour(false);
    setActiveHall('typography');
    if (exitSide === 'west') {
      setMosqueReturnSpawn({ position: [-22.0, 1.75, 14.2], yaw: -Math.PI / 2 });
    } else {
      setMosqueReturnSpawn({ position: [22.0, 1.75, 14.2], yaw: Math.PI / 2 });
    }
    setBuildingMode('mosque');
  }, []);

  const handleEnterGatePortal = useCallback((portalCenterX: number) => {
    setIsGuidedTour(false);
    setActiveHall('typography');
    setWalkIndicator({ x: portalCenterX, z: 11 });
    setWalkGoal((prev) => ({
      waypoints: [
        { x: portalCenterX, z: MOSQUE.facadeZ + 2.4 },
        { x: portalCenterX, z: 11, yaw: 0 },
      ],
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  // Support deep-linking straight to the interior South Facade 99 Names wall
  useEffect(() => {
    const viewParam = new URLSearchParams(window.location.search).get('view');
    if (viewParam === 'asma-wall') {
      setActiveHall('typography');
      setWalkGoal((prev) => ({
        waypoints: [{ x: 0, z: 7.5, lookAt: [0, 3.6, MOSQUE.facadeZ - 0.5] }],
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
  }, []);

  // Support deep-linking straight to any Surah (e.g. ?quran=1, ?quran=114, or ?quran=1&view=stand)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedQuran = params.get('quran');
    if (!requestedQuran) return;
    const standOnly = requestedQuran === 'stand' || params.get('view') === 'stand';
    const surahId = requestedQuran === 'stand' ? 1 : Number(requestedQuran);
    if (!Number.isFinite(surahId) || surahId < 1 || surahId > 114) return;
    void loadFullQuran().then((loaded) => {
      const paginated = paginateQuran(loaded);
      setQuranSurahs(loaded);
      setQuranPagination(paginated);
      setQuranSpreadIndex(getSpreadIndexForSurah(paginated, surahId));
      setActiveHall('royal-gold');
      setQuranPhase('open');
      setQuranReaderVisible(!standOnly);
      if (standOnly) {
        setWalkGoal((prev) => ({
          waypoints: [{ x: REHAL_POS[0], z: REHAL_POS[2] + 1.4, lookAt: REHAL_BOOK_REST_POS }],
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    });
  }, []);

  const quranRightPage = quranPagination ? quranPagination.pages[quranSpreadIndex * 2] ?? null : null;
  const quranLeftPage = quranPagination ? quranPagination.pages[quranSpreadIndex * 2 + 1] ?? null : null;

  useEffect(() => {
    if (selectedArtwork) {
      document.title = `${selectedArtwork.title.en} (${selectedArtwork.sourceText.ar}) — KhattVirtualGallery`;
    } else {
      document.title = 'KhattVirtualGallery — 3D Islamic Art & Typography Museum';
    }
  }, [selectedArtwork]);

  useEffect(() => {
    artworkRepository.listArtworks().then((loaded) => {
      setArtworks(loaded);
      if (deepLinkHandled.current) return;
      deepLinkHandled.current = true;
      const requested = new URLSearchParams(window.location.search).get('artwork');
      if (!requested) return;
      const match = [...loaded, ...ISLAMIC_HERITAGE_ARTWORKS].find(
        (a) => a.slug === requested || a.id === requested,
      );
      if (!match) return;
      setSelectedArtwork(match);
      const slot = assignArtworkSlots(loaded).get(match.id);
      if (slot) {
        const viewDist = 4.2;
        const targetX = slot.pos[0] + Math.sin(slot.rotY) * viewDist;
        const targetZ = slot.pos[2] + Math.cos(slot.rotY) * viewDist;
        const clamped = resolveMovement({ x: targetX, z: targetZ }, { x: targetX, z: targetZ });
        setWalkIndicator({ x: clamped.x, z: clamped.z });
        setWalkGoal((prev) => ({
          waypoints: [{ x: clamped.x, z: clamped.z, lookAt: slot.pos }],
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    });
  }, []);

  if (!webglSupported) {
    return (
      <Suspense
        fallback={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#6e6e73', fontSize: '0.9rem' }}>
            Loading KhattVirtualGallery…
          </div>
        }
      >
        <WebGLFallback
          artworks={artworks}
          onSelectArtwork={setSelectedArtwork}
          onOpenStudio={handleOpenStudio}
        />
        {selectedArtwork && (
          <ArtworkInspector
            artwork={selectedArtwork}
            currentIndex={selectedIndex}
            totalCount={artworks.length}
            onNavigate={handleNavigateArtwork}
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
      </Suspense>
    );
  }

  return (
    <main style={{ width: '100%', height: '100%', position: 'relative' }}>
      {buildingMode === 'rotunda' ? (
        <Suspense
          fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#6e6e73', fontSize: '0.9rem' }}>
              Opening Circular Exhibition Rotunda…
            </div>
          }
        >
          <CircularGalleryScene
            artworks={rotundaArtworks}
            timeOfDay={timeOfDay}
            mobileInput={mobileInput}
            jumpToS={rotundaJumpS}
            initialEdge={rotundaInitialEdge}
            onReenterMosque={handleReenterMosque}
            onSelectArtwork={(art) => handleSelectArtwork(art)}
            onHoverHint={setHoverHint}
            onStatusChange={setRotundaStatus}
            suspendKeyboard={Boolean(studioInspiration) || Boolean(asmaModalTab)}
          />
        </Suspense>
      ) : (
        <MuseumScene
          artworks={artworks}
          heritageArtworks={ISLAMIC_HERITAGE_ARTWORKS}
          activeHall={activeHall}
          timeOfDay={timeOfDay}
          walkGoal={walkGoal}
          walkIndicator={walkIndicator}
          isGuidedTour={isGuidedTour}
          mobileInput={mobileInput}
          onFloorClick={handleFloorClick}
          onUserInterruptWalk={() => setIsGuidedTour(false)}
          onWalkProgress={setWalkIndicator}
          onJourneyProgress={setJourneyProgress}
          onZoneChange={setActiveHall}
          onHoverHint={setHoverHint}
          onSelectArtwork={handleSelectArtwork}
          quranPhase={quranPhase}
          quranShelfOrigin={quranShelfOrigin}
          quranRightPage={quranRightPage}
          quranLeftPage={quranLeftPage}
          quranTurnToken={quranTurnToken}
          quranTurnDir={quranTurnDir}
          onClickQuranShelf={handleClickQuranShelf}
          onQuranArrivedOpen={handleQuranArrivedOpen}
          onQuranReturnedToShelf={handleQuranReturnedStep}
          onQuranReopenReader={() => setQuranReaderVisible(true)}
          onQuranFlipFrom3D={handleFlipQuranFrom3D}
          onOpenAsmaModal={(tab) => {
            setHoverHint(null);
            setAsmaModalTab(tab);
          }}
          onEnterGatePortal={handleEnterGatePortal}
          initialSpawnOverride={mosqueReturnSpawn ?? initialSpawnOverride}
          suspendKeyboard={quranReaderVisible || Boolean(studioInspiration) || Boolean(asmaModalTab)}
        />
      )}

      <HUD
        activeHall={activeHall}
        timeOfDay={timeOfDay}
        onChangeTimeOfDay={setTimeOfDay}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        isGuidedTour={isGuidedTour}
        onToggleGuidedTour={handleToggleGuidedTour}
        onSelectHall={handleSelectHall}
        onOpenDirectory={() => {
          setHoverHint(null);
          setShowDirectory(true);
        }}
        onOpenStudio={handleOpenStudio}
        showFloorplan={showFloorplan}
        onToggleFloorplan={() => setShowFloorplan((v) => !v)}
        journeyProgress={journeyProgress}
        onOpenQuran={() => {
          setBuildingMode('mosque');
          handleClickQuranShelf([-7.25, 2.55, MOSQUE.northZ + 0.65]);
        }}
        isQuranOpen={quranPhase !== 'idle'}
        onOpenAsmaModal={(tab) => {
          setHoverHint(null);
          setAsmaModalTab(tab);
        }}
        isAsmaOpen={asmaModalTab !== null}
        onVisitWudu={handleVisitWudu}
        buildingMode={buildingMode}
        onChangeBuildingMode={(mode) => {
          setHoverHint(null);
          setIsGuidedTour(false);
          if (mode === 'rotunda' && !rotundaDemoCount) {
            handleEnterRotunda('east');
          } else {
            setBuildingMode(mode);
          }
        }}
        rotundaStatus={rotundaStatus}
        onScrubRotunda={(s) => setRotundaJumpS((prev) => ({ s, seq: (prev?.seq ?? 0) + 1 }))}
        hoverHint={hoverHint}
        hideDock={Boolean(selectedArtwork || showDirectory || studioInspiration || asmaModalTab || quranReaderVisible)}
        onMobileInputChange={setMobileInput}
      />

      <Suspense fallback={null}>
        {showFloorplan && (
          <FloorplanPopover
            artworks={allExhibitionArtworks}
            slotMap={slotMap}
            selectedArtworkId={selectedArtwork?.id ?? null}
            onFloorSelect={handleFloorClick}
            onSelectArtwork={(art) => handleSelectArtwork(art)}
            onVisitWudu={handleVisitWudu}
            onOpenRotunda={() => handleEnterRotunda('east')}
            onClose={() => setShowFloorplan(false)}
          />
        )}

        {showDirectory && (
          <HallDirectoryModal
            activeHall={activeHall}
            artworks={allExhibitionArtworks}
            onClose={() => setShowDirectory(false)}
            onSelectHall={handleSelectHall}
            onInspectArtwork={(art) => handleSelectArtwork(art)}
            onOpenFullRotunda={() => {
              setHoverHint(null);
              setIsGuidedTour(false);
              setShowFloorplan(false);
              setBuildingMode('rotunda');
            }}
          />
        )}

        {selectedArtwork && (
          <ArtworkInspector
            artwork={selectedArtwork}
            timeOfDay={timeOfDay}
            currentIndex={selectedIndex}
            totalCount={allExhibitionArtworks.length}
            onNavigate={handleNavigateArtwork}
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
      </Suspense>

      {quranPhase === 'open' && !quranReaderVisible && (
        <div
          style={{
            position: 'fixed',
            right: '1.25rem',
            bottom: '5rem',
            zIndex: 35,
            display: 'flex',
            gap: '0.45rem',
          }}
        >
          <button
            type="button"
            onClick={() => setQuranReaderVisible(true)}
            style={{
              backgroundColor: '#8b1520',
              color: '#ffffff',
              border: 'none',
              borderRadius: '9999px',
              padding: '0.52rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            }}
          >
            Open Mushaf Reader
          </button>
          <button
            type="button"
            onClick={handleQuranReturnToShelf}
            style={{
              backgroundColor: 'rgba(255,255,255,0.9)',
              color: '#1d1d1f',
              border: '1px solid rgba(0,0,0,0.1)',
              borderRadius: '9999px',
              padding: '0.52rem 0.9rem',
              fontSize: '0.8rem',
              fontWeight: 500,
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            }}
          >
            Return to Shelf
          </button>
        </div>
      )}

      {asmaModalTab && (
        <Suspense fallback={null}>
          <AsmaAndVersesModal
            initialTab={asmaModalTab}
            onClose={() => setAsmaModalTab(null)}
            onOpenQuranAtSurah={handleOpenQuranAtSurah}
            onCreateSacredWallpaper={handleCreateSacredWallpaper}
          />
        </Suspense>
      )}

      {quranReaderVisible && quranPagination && (
        <Suspense fallback={null}>
          <QuranReaderModal
            surahs={quranSurahs}
            pagination={quranPagination}
            spreadIndex={quranSpreadIndex}
            onChangeSpread={handleChangeQuranSpread}
            onMinimizeToStand={() => setQuranReaderVisible(false)}
            onReturnToShelf={handleQuranReturnToShelf}
          />
        </Suspense>
      )}
    </main>
  );
}

export default App;
