import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import { HALL_LIST, type HallDefinition } from '../data/halls';
import { createMarbleTexture } from './materials';
import { createPointedArchShape } from './shapes';
import type { HallId } from '../contracts/artwork';

interface MuseumArchitectureProps {
  onEnterHall: (hallId: HallId) => void;
}

const WALL_THICKNESS = 0.35;
const SKIRTING_COLOR = '#e4e4e0';
const INSCRIPTION_COLOR = '#a3a39e';

/**
 * Minimalist white hall: matte white walls, soft white marble floor,
 * a single glowing skylight and a thin shadow-line skirting. No ornament —
 * the artwork and its arched niche are the only focal points.
 */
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

  const marbleTex = useMemo(() => createMarbleTexture(hall.floorColor, '#cfcfca'), [hall.floorColor]);
  const portalArch = useMemo(() => createPointedArchShape(2.4, 2.4, 1.1), []);

  const walls: { pos: [number, number, number]; size: [number, number, number] }[] = [
    { pos: [0, h / 2, -d / 2], size: [w, h, WALL_THICKNESS] },
    { pos: [0, h / 2, d / 2], size: [w, h, WALL_THICKNESS] },
    { pos: [-w / 2, h / 2, 0], size: [WALL_THICKNESS, h, d] },
    { pos: [w / 2, h / 2, 0], size: [WALL_THICKNESS, h, d] },
  ];

  return (
    <group position={[cx, cy, cz]}>
      {/* Soft white marble floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={marbleTex} roughness={0.22} metalness={0.05} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={hall.wallColor} roughness={0.9} />
      </mesh>

      {/* Recessed circular skylight */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h - 0.01, 0]}>
        <circleGeometry args={[Math.min(w, d) * 0.16, 48]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h - 0.02, 0]}>
        <ringGeometry args={[Math.min(w, d) * 0.16, Math.min(w, d) * 0.16 + 0.12, 48]} />
        <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.8} />
      </mesh>

      {/* Matte white walls with a fine shadow-line skirting */}
      {walls.map((wall, i) => (
        <group key={i}>
          <mesh position={wall.pos}>
            <boxGeometry args={wall.size} />
            <meshStandardMaterial color={hall.wallColor} roughness={0.92} />
          </mesh>
          <mesh position={[wall.pos[0], 0.04, wall.pos[2]]}>
            <boxGeometry
              args={[
                wall.size[0] === WALL_THICKNESS ? WALL_THICKNESS + 0.03 : wall.size[0],
                0.08,
                wall.size[2] === WALL_THICKNESS ? WALL_THICKNESS + 0.03 : wall.size[2],
              ]}
            />
            <meshStandardMaterial color={SKIRTING_COLOR} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Quiet hall inscription */}
      <Text
        position={[0, h - 1.2, -d / 2 + WALL_THICKNESS / 2 + 0.02]}
        fontSize={0.26}
        letterSpacing={0.18}
        color={INSCRIPTION_COLOR}
        anchorX="center"
        anchorY="middle"
      >
        {hall.name.toUpperCase()}
      </Text>

      {/* Neutral white hall light */}
      <pointLight
        position={[0, h - 1.2, 0]}
        intensity={hall.ambientIntensity * 18}
        distance={Math.max(w, d) * 1.4}
        color={hall.ambientColor}
      />

      {/* Arched return-to-lobby doorway (non-entrance halls) */}
      {hall.id !== 'entrance' && (
        <group
          position={[0, 0, d / 2 - WALL_THICKNESS / 2 - 0.02]}
          rotation={[0, Math.PI, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onEnterHall('entrance');
          }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = 'auto')}
        >
          <mesh>
            <shapeGeometry args={[portalArch, 24]} />
            <meshStandardMaterial color="#ecece8" roughness={0.9} />
          </mesh>
          <Text
            position={[0, 1.6, 0.01]}
            fontSize={0.15}
            letterSpacing={0.12}
            color="#7c7c77"
            anchorX="center"
            anchorY="middle"
          >
            RETURN TO GRAND HALL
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
