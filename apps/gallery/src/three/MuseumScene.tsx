import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { HALLS, MOSQUE } from '../data/halls';
import type { ArtworkV1, HallId } from '../contracts/artwork';
import type { MushafPage } from '../data/quranPaginator';
import { assignArtworkSlots } from './artworkSlots';
import type { BarrierSegment } from './collision';
import { LIGHTING_PRESETS, type TimeOfDay } from './lightingPresets';
import { GrandMosque } from './MuseumArchitecture';
import { ArtworkFrame } from './ArtworkFrame';
import { EmbeddedCircularRotunda } from './EmbeddedCircularRotunda';
import { PlayerController, type MobileMoveInput, type WalkGoal } from './PlayerController';
import { QuranRehalExperience } from './QuranRehalExperience';
import type { QuranBookPhase } from './quranBookAnimation';

interface MuseumSceneProps {
  artworks: ArtworkV1[];
  heritageArtworks?: ArtworkV1[];
  activeHall: HallId;
  timeOfDay: TimeOfDay;
  walkGoal: WalkGoal | null;
  walkIndicator: { x: number; z: number } | null;
  isGuidedTour: boolean;
  mobileInput: MobileMoveInput;
  onFloorClick: (point: { x: number; z: number }) => void;
  onUserInterruptWalk: () => void;
  onWalkProgress: (pos: { x: number; z: number } | null) => void;
  onJourneyProgress?: (percent: number) => void;
  onZoneChange?: (hallId: HallId) => void;
  onHoverHint?: (hint: string | null) => void;
  onSelectArtwork: (artwork: ArtworkV1, worldPos: [number, number, number], rotationY: number) => void;
  quranPhase: QuranBookPhase;
  quranShelfOrigin: [number, number, number];
  quranRightPage: MushafPage | null;
  quranLeftPage: MushafPage | null;
  quranTurnToken: number;
  quranTurnDir: 'next' | 'prev';
  onClickQuranShelf: (origin: [number, number, number], alcoveIndex: number) => void;
  onQuranArrivedOpen: () => void;
  onQuranReturnedToShelf: () => void;
  onQuranReopenReader: () => void;
  onQuranFlipFrom3D: (direction: 'next' | 'prev') => void;
  onOpenAsmaModal?: (tab: 'names' | 'verses') => void;
  onEnterGatePortal?: (portalCenterX: number) => void;
  onInRotundaChange?: (inRotunda: boolean) => void;
  initialSpawnOverride?: { position: [number, number, number]; yaw: number } | null;
  suspendKeyboard?: boolean;
}

/** Keeps exposure synced and freezes static shadows after mount / Time-of-Day changes (0 ms/frame). */
function ScenePerformanceSync({ exposure, timeOfDay }: { exposure: number; timeOfDay: TimeOfDay }) {
  const { gl } = useThree();
  const pendingFrames = useRef(2);

  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    pendingFrames.current = 2;
  }, [gl, timeOfDay]);

  useFrame(() => {
    if (pendingFrames.current > 0) {
      gl.shadowMap.needsUpdate = true;
      pendingFrames.current -= 1;
    }
  });

  return null;
}

export function MuseumScene({
  artworks,
  heritageArtworks = [],
  activeHall,
  timeOfDay,
  walkGoal,
  walkIndicator,
  isGuidedTour,
  mobileInput,
  onFloorClick,
  onUserInterruptWalk,
  onWalkProgress,
  onJourneyProgress,
  onZoneChange,
  onHoverHint,
  onSelectArtwork,
  quranPhase,
  quranShelfOrigin,
  quranRightPage,
  quranLeftPage,
  quranTurnToken,
  quranTurnDir,
  onClickQuranShelf,
  onQuranArrivedOpen,
  onQuranReturnedToShelf,
  onQuranReopenReader,
  onQuranFlipFrom3D,
  onOpenAsmaModal,
  onEnterGatePortal,
  onInRotundaChange,
  initialSpawnOverride = null,
  suspendKeyboard = false,
}: MuseumSceneProps) {
  const initialWaypoint = HALLS[activeHall];
  const preset = LIGHTING_PRESETS[timeOfDay];
  const wallArtworks = useMemo(
    () => [...artworks, ...heritageArtworks],
    [artworks, heritageArtworks],
  );
  const slotMap = useMemo(() => assignArtworkSlots(wallArtworks), [wallArtworks]);
  const artworkSlotList = useMemo(() => Array.from(slotMap.values()), [slotMap]);
  const barriers = useMemo<BarrierSegment[]>(() => {
    const wallZ = MOSQUE.facadeZ - 0.5;
    return [
      ...artworkSlotList.map((s) => ({
        pos: s.pos,
        rotY: s.rotY,
        halfWidth: 1.9,
        depthFromWall: 1.15,
      })),
      { pos: [12.25, 3.45, wallZ], rotY: Math.PI, halfWidth: 2.7, depthFromWall: 1.15 },
      { pos: [-12.25, 3.45, wallZ], rotY: Math.PI, halfWidth: 2.7, depthFromWall: 1.15 },
    ];
  }, [artworkSlotList]);
  const spawnPosition = initialSpawnOverride?.position ?? initialWaypoint.spawn;
  const spawnYaw = initialSpawnOverride?.yaw ?? initialWaypoint.spawnYaw;

  return (
    <div style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', overflow: 'hidden' }}>
      <Canvas
        shadows
        style={{ width: '100%', height: '100%', display: 'block' }}
        camera={{ fov: 64, near: 0.25, far: 360, position: spawnPosition }}
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: preset.exposure,
      }}
    >
      <ScenePerformanceSync exposure={preset.exposure} timeOfDay={timeOfDay} />

      <color attach="background" args={[preset.skyColor]} />
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />

      {/* Primary Sun / Moon directional light casting crisp cached architectural shadows */}
      <directionalLight
        castShadow
        position={preset.sunPosition}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={2.5}
        shadow-camera-left={-54}
        shadow-camera-right={74}
        shadow-camera-top={86}
        shadow-camera-bottom={-54}
        shadow-camera-near={1}
        shadow-camera-far={190}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />

      {/* 100% Procedural IBL Environment (offline-safe, zero external HDR fetches) */}
      <Environment key={timeOfDay} resolution={256} frames={1} environmentIntensity={preset.envIntensity}>
        <Lightformer
          form="ring"
          intensity={1.6}
          color={preset.envSkyColor}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={24}
        />
        <Lightformer
          form="circle"
          intensity={timeOfDay === 'night' ? 1.4 : 3.2}
          color={preset.sunColor}
          position={[
            preset.sunPosition[0] * 0.4,
            preset.sunPosition[1] * 0.4,
            preset.sunPosition[2] * 0.4,
          ]}
          scale={6}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color={preset.envHorizonColor}
          position={[0, 2, -20]}
          scale={[60, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color={preset.envHorizonColor}
          position={[0, 2, 20]}
          rotation={[0, Math.PI, 0]}
          scale={[60, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={timeOfDay === 'night' ? 0.45 : 0.75}
          color={timeOfDay === 'night' ? '#f5cf93' : '#fff0d4'}
          position={[28, 6, 16]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[32, 10, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.55}
          color={preset.envGroundColor}
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[50, 50, 1]}
        />
      </Environment>

      <Suspense fallback={null}>
        <GrandMosque
          preset={preset}
          barriers={barriers}
          onFloorClick={onFloorClick}
          walkIndicator={walkIndicator}
          onClickQuranShelf={onClickQuranShelf}
          onOpenAsmaModal={onOpenAsmaModal}
          onHoverHint={onHoverHint}
          onEnterGatePortal={onEnterGatePortal}
        />

        <EmbeddedCircularRotunda
          artworks={artworks}
          heritageArtworks={heritageArtworks}
          isNight={timeOfDay === 'night'}
          skyColor={preset.envSkyColor}
          onSelectArtwork={onSelectArtwork}
          onHoverHint={onHoverHint}
        />

        <QuranRehalExperience
          phase={quranPhase}
          shelfOrigin={quranShelfOrigin}
          rightPage={quranRightPage}
          leftPage={quranLeftPage}
          turnToken={quranTurnToken}
          turnDir={quranTurnDir}
          onSummonFromShelf={onClickQuranShelf}
          onArrivedOpen={onQuranArrivedOpen}
          onReturnedToShelf={onQuranReturnedToShelf}
          onReopenReader={onQuranReopenReader}
          onFlipFrom3D={onQuranFlipFrom3D}
          onHoverHint={onHoverHint}
        />

        {wallArtworks.map((art) => {
          const slot = slotMap.get(art.id);
          if (!slot) return null;
          return (
            <ArtworkFrame
              key={art.id}
              artwork={art}
              position={slot.pos}
              rotationY={slot.rotY}
              onSelect={onSelectArtwork}
              onHoverHint={onHoverHint}
            />
          );
        })}

        <PlayerController
          walkGoal={walkGoal}
          isGuidedTour={isGuidedTour}
          mobileInput={mobileInput}
          initialYaw={spawnYaw}
          artworkSlots={artworkSlotList}
          barriers={barriers}
          onUserInterruptWalk={onUserInterruptWalk}
          onWalkProgress={onWalkProgress}
          onJourneyProgress={onJourneyProgress}
          onZoneChange={onZoneChange}
          onInRotundaChange={onInRotundaChange}
          suspendKeyboard={suspendKeyboard}
        />
      </Suspense>
      </Canvas>
    </div>
  );
}
