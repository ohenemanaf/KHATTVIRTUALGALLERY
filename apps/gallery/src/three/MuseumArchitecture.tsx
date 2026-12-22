import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { HALL_LIST, type HallDefinition } from '../data/halls';
import { createGeometricMedallionTexture, createMarbleTexture } from './materials';
import type { HallId } from '../contracts/artwork';

interface MuseumArchitectureProps {
  onEnterHall: (hallId: HallId) => void;
}

function HallRoom({
  hall,
  onEnterHall,
}: {
  hall: HallDefinition;
  onEnterHall: (hallId: HallId) => void;
}) {
  const [w, d] = hall.size;
  const h = hall.height;
  const [cx, cy, cz] = hall.center;

  const marbleTex = useMemo(
    () => createMarbleTexture(hall.floorColor, hall.accentColor),
    [hall.floorColor, hall.accentColor],
  );

  const medallionTex = useMemo(
    () => createGeometricMedallionTexture(hall.floorColor, hall.accentColor),
    [hall.floorColor, hall.accentColor],
  );

  const oculusRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (oculusRef.current) {
      oculusRef.current.rotation.z += delta * 0.04;
    }
  });

  const columnPositions: [number, number, number][] = useMemo(
    () => [
      [-w / 2 + 1.4, h / 2, -d / 2 + 1.4],
      [w / 2 - 1.4, h / 2, -d / 2 + 1.4],
      [-w / 2 + 1.4, h / 2, d / 2 - 1.4],
      [w / 2 - 1.4, h / 2, d / 2 - 1.4],
    ],
    [w, d, h],
  );

  return (
    <group position={[cx, cy, cz]}>
      {/* Polished Marble Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={marbleTex} roughness={0.18} metalness={0.12} />
      </mesh>

      {/* Central Geometric Medallion */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[Math.min(w, d) * 0.24, 32]} />
        <meshStandardMaterial map={medallionTex} roughness={0.25} metalness={0.12} />
      </mesh>

      {/* Ceiling with central oculus ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={hall.wallColor} roughness={0.8} />
      </mesh>

      {/* Domed Oculus Accent with subtle environmental rotation */}
      <mesh ref={oculusRef} position={[0, h - 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.6, 0.12, 12, 32]} />
        <meshStandardMaterial
          color={hall.accentColor}
          metalness={0.68}
          roughness={0.22}
          emissive={hall.isNight ? hall.accentColor : '#000000'}
          emissiveIntensity={hall.isNight ? 0.5 : 0}
        />
      </mesh>

      {/* 4 Perimeter Walls (with subtle baseboard trim) */}
      {/* North Wall */}
      <mesh position={[0, h / 2, -d / 2]}>
        <boxGeometry args={[w, h, 0.35]} />
        <meshStandardMaterial color={hall.wallColor} roughness={0.75} />
      </mesh>
      {/* South Wall */}
      <mesh position={[0, h / 2, d / 2]}>
        <boxGeometry args={[w, h, 0.35]} />
        <meshStandardMaterial color={hall.wallColor} roughness={0.75} />
      </mesh>
      {/* West Wall */}
      <mesh position={[-w / 2, h / 2, 0]}>
        <boxGeometry args={[0.35, h, d]} />
        <meshStandardMaterial color={hall.wallColor} roughness={0.75} />
      </mesh>
      {/* East Wall */}
      <mesh position={[w / 2, h / 2, 0]}>
        <boxGeometry args={[0.35, h, d]} />
        <meshStandardMaterial color={hall.wallColor} roughness={0.75} />
      </mesh>

      {/* Refined Corner Columns */}
      {columnPositions.map((pos, idx) => (
        <group key={idx} position={pos}>
          <mesh>
            <cylinderGeometry args={[0.32, 0.38, h, 16]} />
            <meshStandardMaterial color={hall.wallColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, -h / 2 + 0.25, 0]}>
            <cylinderGeometry args={[0.45, 0.48, 0.5, 16]} />
            <meshStandardMaterial color={hall.accentColor} metalness={0.5} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Hall Title Inscription */}
      <Text
        position={[0, h - 1.4, -d / 2 + 0.25]}
        fontSize={0.42}
        color={hall.accentColor}
        anchorX="center"
        anchorY="middle"
      >
        {hall.name.toUpperCase()}
      </Text>

      {/* Hall Ambient Light */}
      <pointLight
        position={[0, h - 1.2, 0]}
        intensity={hall.ambientIntensity * 22}
        distance={Math.max(w, d) * 1.4}
        color={hall.ambientColor}
      />

      {/* Interactive Return-to-Lobby Portal in non-entrance halls */}
      {hall.id !== 'entrance' && (
        <group
          position={[0, 1.8, d / 2 - 0.35]}
          onClick={(e) => {
            e.stopPropagation();
            onEnterHall('entrance');
          }}
        >
          <mesh>
            <boxGeometry args={[2.2, 3.2, 0.15]} />
            <meshStandardMaterial color={hall.accentColor} metalness={0.6} roughness={0.3} />
          </mesh>
          <Text position={[0, 0.2, 0.12]} fontSize={0.2} color="#ffffff" anchorX="center">
            Return to Grand Hall
          </Text>
        </group>
      )}
    </group>
  );
}

export function MuseumArchitecture({ onEnterHall }: MuseumArchitectureProps) {
  return (
    <group>
      {HALL_LIST.map((hall) => (
        <HallRoom key={hall.id} hall={hall} onEnterHall={onEnterHall} />
      ))}
    </group>
  );
}
