import { Suspense, useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { HALLS, MOSQUE } from '../data/halls';
import type { ArtworkV1, HallId } from '../contracts/artwork';
import { LIGHTING_PRESETS, type TimeOfDay } from './lightingPresets';
import { GrandMosque } from './MuseumArchitecture';
import { ArtworkFrame } from './ArtworkFrame';
import { PlayerController, type MobileMoveInput, type WalkGoal } from './PlayerController';

interface MuseumSceneProps {
  artworks: ArtworkV1[];
  activeHall: HallId;
  timeOfDay: TimeOfDay;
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

/** Keeps WebGL toneMappingExposure synced smoothly when Time-of-Day changes. */
function ExposureSync({ exposure }: { exposure: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);
  return null;
}

export function MuseumScene({
  artworks,
  activeHall,
  timeOfDay,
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
  const preset = LIGHTING_PRESETS[timeOfDay];

  const reflectiveFloor = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= 768;
  }, []);

  return (
    <Canvas
      shadows
      style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', display: 'block' }}
      camera={{ fov: 58, near: 0.1, far: 180, position: initialWaypoint.spawn }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: preset.exposure,
      }}
    >
      <ExposureSync exposure={preset.exposure} />

      {/* Dynamic Time-of-Day sky, fog, and natural daylight */}
      <color attach="background" args={[preset.skyColor]} />
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />

      {/* Primary Sun / Moon directional light casting crisp architectural shadows */}
      <directionalLight
        castShadow
        position={preset.sunPosition}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={48}
        shadow-camera-bottom={-32}
        shadow-camera-near={1}
        shadow-camera-far={130}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />

      {/* Soft opposite sky-bounce fill light */}
      <directionalLight
        position={[-preset.sunPosition[0] * 0.5, 18, -preset.sunPosition[2] * 0.5]}
        intensity={preset.sunIntensity * 0.18}
        color={preset.hemiSky}
      />

      {/* 100% Procedural IBL Environment (offline-safe, zero external HDR fetches) */}
      <Environment key={timeOfDay} resolution={256} frames={1} environmentIntensity={preset.envIntensity}>
        {/* Overhead sky ring */}
        <Lightformer
          form="ring"
          intensity={1.6}
          color={preset.envSkyColor}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={24}
        />
        {/* Sun / Moon disc */}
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
        {/* Horizon bounce band */}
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
        {/* Subtle white marble ground bounce */}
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
