import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { BENCH, type HallDefinition } from '../data/halls';
import type { HallId } from '../contracts/artwork';
import {
  createEdgeOcclusionTexture,
  createMarbleTexture,
  createSoftLightTexture,
  createSoftShadowTexture,
} from './materials';
import {
  createArchMouldingShape,
  createKhatamStarPath,
  createPointedArchPath,
  createPointedArchShape,
} from './shapes';
import { Label } from './Label';

const WALL_T = 0.35;
const WALL_FACE = WALL_T / 2;
const GREY_LINE = '#e2e2de';
const NICHE_GREY = '#efefeb';
/** Gap between wall-mounted reliefs and the wall face, avoiding z-fighting. */
const INSET = 0.008;
const INSCRIPTION = '#9d9d98';

// Blind-arcade arch dimensions (metres)
const ARCH = { width: 2.0, spring: 3.2, rise: 1.0, band: 0.14 } as const;

interface MuseumHallProps {
  hall: HallDefinition;
  reflectiveFloor: boolean;
  onEnterHall: (hallId: HallId) => void;
}

/**
 * One minimalist white hall. Only the active hall is mounted, which keeps
 * draw calls low and lets it afford a reflective floor.
 */
export function MuseumHall({ hall, reflectiveFloor, onEnterHall }: MuseumHallProps) {
  const [w, d] = hall.size;
  const h = hall.height;
  const [cx, cy, cz] = hall.center;
  const minSide = Math.min(w, d);

  const textures = useMemo(
    () => ({
      marble: createMarbleTexture(hall.floorColor, '#cdcdc8'),
      shadow: createSoftShadowTexture(),
      light: createSoftLightTexture(),
      edge: createEdgeOcclusionTexture(),
    }),
    [hall.floorColor],
  );
  useEffect(
    () => () => Object.values(textures).forEach((t) => t.dispose()),
    [textures],
  );

  return (
    <group position={[cx, cy, cz]}>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        {reflectiveFloor ? (
          <MeshReflectorMaterial
            map={textures.marble}
            color={hall.floorColor}
            resolution={512}
            blur={[300, 90]}
            mixBlur={1}
            mixStrength={0.32}
            mixContrast={1}
            depthScale={0.5}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            mirror={0}
            roughness={0.42}
            metalness={0}
          />
        ) : (
          <meshStandardMaterial map={textures.marble} roughness={0.3} metalness={0} />
        )}
      </mesh>

      <EdgeOcclusion w={w} d={d} texture={textures.edge} />
      <Ceiling hall={hall} />
      <SkylightPatch hall={hall} texture={textures.light} />

      {/* Matte white walls with a fine shadow-line skirting */}
      {(
        [
          { pos: [0, h / 2, -d / 2], size: [w, h, WALL_T] },
          { pos: [0, h / 2, d / 2], size: [w, h, WALL_T] },
          { pos: [-w / 2, h / 2, 0], size: [WALL_T, h, d] },
          { pos: [w / 2, h / 2, 0], size: [WALL_T, h, d] },
        ] as { pos: [number, number, number]; size: [number, number, number] }[]
      ).map((wall, i) => (
        <group key={i}>
          <mesh position={wall.pos}>
            <boxGeometry args={wall.size} />
            <meshStandardMaterial color={hall.wallColor} roughness={0.94} />
          </mesh>
          <mesh position={[wall.pos[0], 0.04, wall.pos[2]]}>
            <boxGeometry
              args={[
                wall.size[0] === WALL_T ? WALL_T + 0.03 : wall.size[0],
                0.08,
                wall.size[2] === WALL_T ? WALL_T + 0.03 : wall.size[2],
              ]}
            />
            <meshStandardMaterial color={GREY_LINE} roughness={0.85} />
          </mesh>
        </group>
      ))}

      <BlindArcade w={w} d={d} hasPortal={hall.id !== 'entrance'} />
      <Bench shadow={textures.shadow} />

      {/* Bilingual inscription, quiet grey */}
      <Label
        position={[0, h - 1.05, -d / 2 + WALL_FACE + 0.02]}
        fontSize={0.24}
        letterSpacing={0.2}
        color={INSCRIPTION}
        anchorX="center"
        anchorY="middle"
      >
        {hall.name.toUpperCase()}
      </Label>
      <Label
        arabic
        position={[0, h - 1.55, -d / 2 + WALL_FACE + 0.02]}
        fontSize={0.34}
        color={INSCRIPTION}
        anchorX="center"
        anchorY="middle"
      >
        {hall.arabicName}
      </Label>

      {/* Soft general light from the ceiling opening */}
      <pointLight position={[0, h - 0.8, 0]} intensity={minSide * 2.2} distance={minSide * 2} decay={1.2} />

      {hall.id !== 'entrance' && <ReturnDoorway d={d} onEnterHall={onEnterHall} />}
    </group>
  );
}

/** Ceiling with an opening that defines each hall: dome, star skylight or light slot. */
function Ceiling({ hall }: { hall: HallDefinition }) {
  const [w, d] = hall.size;
  const h = hall.height;
  const minSide = Math.min(w, d);
  const domeRadius = minSide * 0.36;
  const starRadius = minSide * 0.17;
  const slot = { width: 0.9, length: d * 0.62 };

  const ceilingShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -d / 2);
    s.lineTo(w / 2, -d / 2);
    s.lineTo(w / 2, d / 2);
    s.lineTo(-w / 2, d / 2);
    s.closePath();
    const hole = new THREE.Path();
    if (hall.ceiling === 'dome') hole.absarc(0, 0, domeRadius, 0, Math.PI * 2, false);
    else if (hall.ceiling === 'star-skylight') createKhatamStarPath(hole, starRadius);
    else {
      hole.moveTo(-slot.width / 2, -slot.length / 2);
      hole.lineTo(slot.width / 2, -slot.length / 2);
      hole.lineTo(slot.width / 2, slot.length / 2);
      hole.lineTo(-slot.width / 2, slot.length / 2);
      hole.closePath();
    }
    s.holes.push(hole);
    return s;
  }, [w, d, hall.ceiling, domeRadius, starRadius, slot.width, slot.length]);

  const revealShape = useMemo(() => {
    if (hall.ceiling !== 'star-skylight') return null;
    const outer = createKhatamStarPath(new THREE.Shape(), starRadius + 0.16);
    outer.holes.push(createKhatamStarPath(new THREE.Path(), starRadius));
    return outer;
  }, [hall.ceiling, starRadius]);

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]}>
        <shapeGeometry args={[ceilingShape, 48]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={0.22}
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>

      {hall.ceiling === 'dome' && (
        <group position={[0, h, 0]}>
          {/* Inner surface of the dome, open at the crown (oculus) */}
          <mesh>
            <sphereGeometry args={[domeRadius, 64, 24, 0, Math.PI * 2, 0.15, Math.PI / 2 - 0.15]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={0.28}
              roughness={0.95}
              side={THREE.BackSide}
            />
          </mesh>
          {/* Fine drum ring where the dome meets the ceiling */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
            <ringGeometry args={[domeRadius, domeRadius + 0.22, 96]} />
            <meshStandardMaterial color={GREY_LINE} roughness={0.9} />
          </mesh>
          <pointLight position={[0, domeRadius * 0.7, 0]} intensity={domeRadius * 2.5} distance={domeRadius * 3} decay={1.2} />
        </group>
      )}

      {revealShape && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h - 0.01, 0]}>
          <shapeGeometry args={[revealShape]} />
          <meshStandardMaterial color={GREY_LINE} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Daylight falling through the ceiling opening onto the floor. It drifts
 * very slowly (≈90 s cycle) like the sun moving across a courtyard.
 */
function SkylightPatch({ hall, texture }: { hall: HallDefinition; texture: THREE.Texture }) {
  const ref = useRef<THREE.Mesh>(null);
  const [w, d] = hall.size;
  const minSide = Math.min(w, d);
  const size = hall.ceiling === 'linear-skylight' ? [2.6, d * 0.65] : [minSide * 0.36, minSide * 0.36];

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.elapsedTime / 90) * Math.PI * 2;
    ref.current.position.x = Math.sin(t) * Math.min(1.0, w * 0.05) + 0.8;
    ref.current.position.z = Math.cos(t) * 0.35 + 0.5;
  });

  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0.8, 0.004, 0.5]}>
      <planeGeometry args={[size[0], size[1]]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={0.45}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Soft darkening of the floor along every wall base. */
function EdgeOcclusion({ w, d, texture }: { w: number; d: number; texture: THREE.Texture }) {
  const strip = 0.9;
  const edges: { pos: [number, number, number]; rotY: number; len: number }[] = [
    { pos: [0, 0, -d / 2 + WALL_FACE + strip / 2], rotY: 0, len: w },
    { pos: [0, 0, d / 2 - WALL_FACE - strip / 2], rotY: Math.PI, len: w },
    { pos: [w / 2 - WALL_FACE - strip / 2, 0, 0], rotY: -Math.PI / 2, len: d },
    { pos: [-w / 2 + WALL_FACE + strip / 2, 0, 0], rotY: Math.PI / 2, len: d },
  ];
  return (
    <>
      {edges.map((e, i) => (
        <group key={i} position={[e.pos[0], 0.003, e.pos[2]]} rotation={[0, e.rotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[e.len, strip]} />
            <meshBasicMaterial map={texture} transparent depthWrite={false} color="#000000" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/**
 * Rhythm of shallow pointed blind arches on the side walls (and flanking the
 * doorway). Two instanced draw calls regardless of arch count.
 */
function BlindArcade({ w, d, hasPortal }: { w: number; d: number; hasPortal: boolean }) {
  const mouldingRef = useRef<THREE.InstancedMesh>(null);
  const panelRef = useRef<THREE.InstancedMesh>(null);

  const moulding = useMemo(() => createArchMouldingShape(ARCH.width, ARCH.spring, ARCH.rise, ARCH.band), []);
  const panel = useMemo(
    () =>
      createPointedArchPath(
        new THREE.Shape(),
        ARCH.width - ARCH.band * 2,
        ARCH.spring - ARCH.band,
        ARCH.rise - ARCH.band,
        ARCH.band,
      ),
    [],
  );

  const placements = useMemo(() => {
    const list: { x: number; z: number; rotY: number }[] = [];
    const n = Math.max(1, Math.floor((d - 4.5) / 3) + 1);
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * 3;
      list.push({ x: -w / 2 + WALL_FACE + INSET, z, rotY: Math.PI / 2 });
      list.push({ x: w / 2 - WALL_FACE - INSET, z, rotY: -Math.PI / 2 });
    }
    const southOffsets = hasPortal ? [-4.5, 4.5] : [-4.5, 0, 4.5];
    for (const x of southOffsets) {
      if (Math.abs(x) + ARCH.width / 2 < w / 2 - 0.8) list.push({ x, z: d / 2 - WALL_FACE - INSET, rotY: Math.PI });
    }
    return list;
  }, [w, d, hasPortal]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    placements.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotY);
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, one);
      mouldingRef.current?.setMatrixAt(i, m);
      panelRef.current?.setMatrixAt(i, m);
    });
    if (mouldingRef.current) mouldingRef.current.instanceMatrix.needsUpdate = true;
    if (panelRef.current) panelRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <>
      <instancedMesh ref={mouldingRef} args={[undefined, undefined, placements.length]}>
        <extrudeGeometry
          args={[
            moulding,
            { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 20 },
          ]}
        />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={panelRef} args={[undefined, undefined, placements.length]}>
        <shapeGeometry args={[panel, 20]} />
        <meshStandardMaterial color={NICHE_GREY} roughness={0.95} />
      </instancedMesh>
    </>
  );
}

/** Minimal white stone bench at the hall centre, with a soft contact shadow. */
function Bench({ shadow }: { shadow: THREE.Texture }) {
  const legInset = BENCH.length / 2 - 0.35;
  return (
    <group>
      <mesh position={[0, BENCH.height - 0.05, 0]}>
        <boxGeometry args={[BENCH.length, 0.1, BENCH.depth]} />
        <meshStandardMaterial color="#fbfbf9" roughness={0.6} />
      </mesh>
      {[-legInset, legInset].map((x) => (
        <mesh key={x} position={[x, (BENCH.height - 0.1) / 2, 0]}>
          <boxGeometry args={[0.14, BENCH.height - 0.1, BENCH.depth - 0.08]} />
          <meshStandardMaterial color="#f3f3f0" roughness={0.7} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <planeGeometry args={[BENCH.length + 1.1, BENCH.depth + 1.1]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} color="#000000" />
      </mesh>
    </group>
  );
}

/** Arched doorway on the south wall that returns the visitor to the lobby. */
function ReturnDoorway({ d, onEnterHall }: { d: number; onEnterHall: (id: HallId) => void }) {
  const opening = useMemo(() => createPointedArchShape(2.2, 2.5, 1.1), []);
  const frame = useMemo(() => createArchMouldingShape(2.6, 2.6, 1.25, 0.2), []);
  return (
    <group
      position={[0, 0, d / 2 - WALL_FACE - 0.005]}
      rotation={[0, Math.PI, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onEnterHall('entrance');
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    >
      <mesh>
        <shapeGeometry args={[opening, 24]} />
        <meshStandardMaterial color="#e6e6e2" roughness={0.95} />
      </mesh>
      <mesh>
        <extrudeGeometry args={[frame, { depth: 0.06, bevelEnabled: false, curveSegments: 24 }]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </mesh>
      <Label position={[0, 1.7, 0.02]} fontSize={0.12} letterSpacing={0.16} color="#77776f" anchorX="center" anchorY="middle">
        RETURN TO GRAND HALL
      </Label>
    </group>
  );
}
