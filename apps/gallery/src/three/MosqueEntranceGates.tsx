import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MOSQUE } from '../data/halls';
import {
  createGateSpandrelLatticeTexture,
  createMosqueGateBumpTexture,
  createMosqueGateDoorTexture,
} from './materials';
import { computeGateTargetOpen, dampValue } from './scrollPhysics';

interface MosqueEntranceGatesProps {
  isNight: boolean;
  onHoverHint?: (hint: string | null) => void;
  onEnterPortal?: (portalCenterX: number) => void;
}

interface PortalGateSpec {
  id: string;
  centerX: number;
  width: number;
  springY: number;
  ctrlY: number;
  archPeak: number;
  spandrelTop: number;
  pilasterW: number;
  knockerY: number;
  knockerOffset: number;
}

const GATE_SPECS: readonly PortalGateSpec[] = [
  {
    id: 'west-gate',
    centerX: -14,
    width: 5.0,
    springY: 4.8,
    ctrlY: 6.9,
    archPeak: 7.4,
    spandrelTop: 7.95,
    pilasterW: 0.36,
    knockerY: 1.95,
    knockerOffset: 0.52,
  },
  {
    id: 'center-gate',
    centerX: 0,
    width: 9.0,
    springY: 5.6,
    ctrlY: 8.55,
    archPeak: 9.2,
    spandrelTop: 9.68,
    pilasterW: 0.44,
    knockerY: 2.25,
    knockerOffset: 0.82,
  },
  {
    id: 'east-gate',
    centerX: 14,
    width: 5.0,
    springY: 4.8,
    ctrlY: 6.9,
    archPeak: 7.4,
    spandrelTop: 7.95,
    pilasterW: 0.36,
    knockerY: 1.95,
    knockerOffset: 0.52,
  },
];

const GOLD_BRASS = '#d2a64a';
const GOLD_BRIGHT = '#efc86d';
const MAHOGANY_DARK = '#46150d';
const MAHOGANY_TRIM = '#4e180f';
const MARBLE_SURROUND = '#efeee9';
const PLINTH_STONE = '#d6d8d6';

/** Evaluate a quadratic Bezier point at parameter t ∈ [0, 1]. */
function quadPoint(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number,
): [number, number] {
  const mt = 1 - t;
  return [
    mt * mt * p0x + 2 * mt * t * cx + t * t * p1x,
    mt * mt * p0y + 2 * mt * t * cy + t * t * p1y,
  ];
}

/**
 * Full-height pointed-arch double-leaf door panel geometry with unified UVs:
 * - Left leaf maps u ∈ [0, 0.5]
 * - Right leaf maps u ∈ [0.5, 1.0]
 * so the monumental 16-point Shamsa sunburst and star grid meet cleanly at the seam.
 */
function createArchedDoorLeafGeo(
  leafW: number,
  springY: number,
  ctrlY: number,
  archPeak: number,
  side: 'left' | 'right',
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (side === 'left') {
    shape.moveTo(0, 0);
    shape.lineTo(leafW, 0);
    shape.lineTo(leafW, archPeak - 0.04);
    shape.quadraticCurveTo(0, ctrlY, 0, springY);
    shape.closePath();
  } else {
    shape.moveTo(0, 0);
    shape.lineTo(0, springY);
    shape.quadraticCurveTo(0, ctrlY, -leafW, archPeak - 0.04);
    shape.lineTo(-leafW, 0);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -0.08);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u =
      side === 'left'
        ? Math.max(0, Math.min(0.5, (x / leafW) * 0.5))
        : Math.max(0.5, Math.min(1, 0.5 + ((x + leafW) / leafW) * 0.5));
    const v = Math.max(0, Math.min(1, y / archPeak));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Raised carved mahogany perimeter trim hugging the outer jamb & pointed arch curve of a leaf. */
function createLeafTrimGeo(
  leafW: number,
  springY: number,
  ctrlY: number,
  archPeak: number,
  side: 'left' | 'right',
  trimW = 0.18,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const s = side === 'left' ? 1 : -1;
  const innerPeak = archPeak - 0.04 - trimW * 1.15;
  const innerCtrlY = ctrlY - trimW * 0.88;
  const innerSpring = springY - trimW * 0.1;

  if (side === 'left') {
    shape.moveTo(0, 0);
    shape.lineTo(trimW, 0);
    shape.lineTo(trimW, innerSpring);
    shape.quadraticCurveTo(trimW, innerCtrlY, leafW, innerPeak);
    shape.lineTo(leafW, archPeak - 0.04);
    shape.quadraticCurveTo(0, ctrlY, 0, springY);
    shape.closePath();
  } else {
    shape.moveTo(0, 0);
    shape.lineTo(0, springY);
    shape.quadraticCurveTo(0, ctrlY, s * leafW, archPeak - 0.04);
    shape.lineTo(s * leafW, innerPeak);
    shape.quadraticCurveTo(s * trimW, innerCtrlY, s * trimW, innerSpring);
    shape.lineTo(s * trimW, 0);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 24,
  });
  geo.translate(0, 0, -0.016);
  return geo;
}

/** Open-bottom stationary pointed-arch jamb frame lining the full masonry portal reveal. */
function createOpenArchJambGeo(
  hw: number,
  springY: number,
  ctrlY: number,
  archPeak: number,
  band: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const oHW = hw + band;
  const oPeak = archPeak + band * 1.05;
  const oCtrlY = ctrlY + band * 0.88;
  const shape = new THREE.Shape();
  shape.moveTo(-oHW, 0);
  shape.lineTo(-oHW, springY);
  shape.quadraticCurveTo(-oHW, oCtrlY, 0, oPeak);
  shape.quadraticCurveTo(oHW, oCtrlY, oHW, springY);
  shape.lineTo(oHW, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, springY);
  shape.quadraticCurveTo(hw, ctrlY, 0, archPeak);
  shape.quadraticCurveTo(-hw, ctrlY, -hw, springY);
  shape.lineTo(-hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 24,
  });
  return geo;
}

/** Pierced golden-star spandrel filling ONLY the two upper corners above the pointed arch. */
function createSpandrelGeo(
  hw: number,
  springY: number,
  ctrlY: number,
  archPeak: number,
  spandrelTop: number,
): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-hw, springY);
  shape.lineTo(-hw, spandrelTop);
  shape.lineTo(hw, spandrelTop);
  shape.lineTo(hw, springY);
  shape.quadraticCurveTo(hw, ctrlY, 0, archPeak);
  shape.quadraticCurveTo(-hw, ctrlY, -hw, springY);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 28);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + hw) / 2.6, (y - springY) / 1.3);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Compute bead stud positions along outer leaf jamb and upper curved arch border. */
function computeLeafStudPositions(
  leafW: number,
  springY: number,
  ctrlY: number,
  archPeak: number,
  side: 'left' | 'right',
): [number, number][] {
  const s = side === 'left' ? 1 : -1;
  const pts: [number, number][] = [];
  const jambX = s * 0.09;
  const jambCount = Math.max(6, Math.round(springY / 0.48));
  for (let i = 1; i < jambCount; i++) {
    pts.push([jambX, (i / jambCount) * springY]);
  }
  const archCount = 12;
  for (let i = 1; i < archCount; i++) {
    const t = i / archCount;
    const [bx, by] = quadPoint(jambX, springY, jambX, ctrlY - 0.06, s * (leafW - 0.08), archPeak - 0.14, t);
    pts.push([bx, by]);
  }
  return pts;
}

/** Ornate sculpted 3D gold medallion door knocker mounted on both faces of each gate leaf. */
function GateDoorKnocker({ x, y, isFront }: { x: number; y: number; isFront: boolean }) {
  const dir = isFront ? 1 : -1;
  return (
    <group position={[x, y, dir * 0.095]}>
      {/* Scalloped outer filigree rosette backplate */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.21, 0.22, 0.024, 16]} />
        <meshStandardMaterial color={GOLD_BRASS} metalness={0.86} roughness={0.2} />
      </mesh>
      {/* Inner octagonal embossed star boss */}
      <mesh position={[0, 0, dir * 0.016]} rotation={[Math.PI / 2, Math.PI / 8, 0]}>
        <cylinderGeometry args={[0.135, 0.155, 0.024, 8]} />
        <meshStandardMaterial color={GOLD_BRIGHT} metalness={0.88} roughness={0.18} />
      </mesh>
      {/* Dark mahogany jewel core */}
      <mesh position={[0, 0, dir * 0.032]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.06, 0.018, 12]} />
        <meshStandardMaterial color={MAHOGANY_DARK} roughness={0.42} metalness={0.2} />
      </mesh>
      {/* Top hinge mount pin */}
      <mesh position={[0, -0.04, dir * 0.036]}>
        <boxGeometry args={[0.06, 0.08, 0.04]} />
        <meshStandardMaterial color={GOLD_BRASS} metalness={0.88} roughness={0.18} />
      </mesh>
      {/* Sculpted hanging teardrop ring */}
      <mesh position={[0, -0.17, dir * 0.048]} rotation={[0, 0, Math.PI / 4]}>
        <torusGeometry args={[0.13, 0.028, 10, 20]} />
        <meshStandardMaterial color={GOLD_BRIGHT} metalness={0.9} roughness={0.16} />
      </mesh>
      {/* Lower striker stud */}
      <mesh position={[0, -0.34, dir * 0.015]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.042, 0.05, 0.032, 10]} />
        <meshStandardMaterial color={GOLD_BRASS} metalness={0.86} roughness={0.2} />
      </mesh>
    </group>
  );
}

/**
 * Royal Moroccan/Mamluk carved golden-cedar & deep-mahogany pointed-arch
 * double-leaf entrance gates installed across all 3 Courtyard portals.
 * Gates smoothly swing inward into the sanctuary as the visitor approaches
 * (or on click) and close gracefully once the visitor steps away.
 */
export function MosqueEntranceGates({
  isNight,
  onHoverHint,
  onEnterPortal,
}: MosqueEntranceGatesProps) {
  const { camera } = useThree();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [forcedOpen, setForcedOpen] = useState<Record<string, boolean>>({});

  const leftLeafRefs = useRef<(THREE.Group | null)[]>([]);
  const rightLeafRefs = useRef<(THREE.Group | null)[]>([]);
  const openAmounts = useRef<number[]>([0, 0, 0]);

  const doorTex = useMemo(() => createMosqueGateDoorTexture(), []);
  const doorBump = useMemo(() => createMosqueGateBumpTexture(), []);
  const spandrelTex = useMemo(() => createGateSpandrelLatticeTexture(), []);

  const edgeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: MAHOGANY_DARK,
        roughness: 0.44,
        metalness: 0.16,
      }),
    [],
  );

  const faceMats = useMemo(
    () =>
      GATE_SPECS.map(
        () =>
          new THREE.MeshStandardMaterial({
            map: doorTex,
            bumpMap: doorBump,
            bumpScale: 0.032,
            roughness: 0.4,
            metalness: 0.26,
            emissive: '#000000',
            emissiveIntensity: 0,
          }),
      ),
    [doorTex, doorBump],
  );

  useEffect(() => {
    GATE_SPECS.forEach((spec, idx) => {
      const mat = faceMats[idx];
      if (!mat) return;
      const isHot = hoveredId === spec.id;
      mat.emissive.set(isHot ? '#d8a84a' : '#000000');
      mat.emissiveIntensity = isHot ? 0.12 : 0;
    });
  }, [hoveredId, faceMats]);

  const gateAssets = useMemo(() => {
    return GATE_SPECS.map((spec) => {
      const hw = spec.width / 2;
      const leafW = hw - 0.025;
      return {
        leftGeo: createArchedDoorLeafGeo(leafW, spec.springY, spec.ctrlY, spec.archPeak, 'left'),
        rightGeo: createArchedDoorLeafGeo(leafW, spec.springY, spec.ctrlY, spec.archPeak, 'right'),
        leftTrimGeo: createLeafTrimGeo(leafW, spec.springY, spec.ctrlY, spec.archPeak, 'left', 0.18),
        rightTrimGeo: createLeafTrimGeo(leafW, spec.springY, spec.ctrlY, spec.archPeak, 'right', 0.18),
        jambGeo: createOpenArchJambGeo(hw, spec.springY, spec.ctrlY, spec.archPeak, 0.22, 0.86),
        goldBeadGeo: createOpenArchJambGeo(hw - 0.01, spec.springY, spec.ctrlY, spec.archPeak, 0.045, 0.89),
        spandrelGeo: createSpandrelGeo(hw, spec.springY, spec.ctrlY, spec.archPeak, spec.spandrelTop),
        leftStuds: computeLeafStudPositions(leafW, spec.springY, spec.ctrlY, spec.archPeak, 'left'),
        rightStuds: computeLeafStudPositions(leafW, spec.springY, spec.ctrlY, spec.archPeak, 'right'),
        leafW,
      };
    });
  }, []);

  useEffect(
    () => () => {
      doorTex.dispose();
      doorBump.dispose();
      spandrelTex.dispose();
      edgeMat.dispose();
      faceMats.forEach((m) => m.dispose());
      gateAssets.forEach((a) => {
        a.leftGeo.dispose();
        a.rightGeo.dispose();
        a.leftTrimGeo.dispose();
        a.rightTrimGeo.dispose();
        a.jambGeo.dispose();
        a.goldBeadGeo.dispose();
        a.spandrelGeo.dispose();
      });
      onHoverHint?.(null);
      document.body.style.cursor = 'auto';
    },
    [doorTex, doorBump, spandrelTex, edgeMat, faceMats, gateAssets, onHoverHint],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    GATE_SPECS.forEach((spec, idx) => {
      const proximity = computeGateTargetOpen(camera.position, spec.centerX, MOSQUE.facadeZ, 9.5);
      const target = forcedOpen[spec.id] ? 1 : proximity;
      openAmounts.current[idx] = dampValue(openAmounts.current[idx], target, 4.2, dt);

      const angle = openAmounts.current[idx] * 1.42; // ~81° inward into sanctuary (-Z)
      const left = leftLeafRefs.current[idx];
      const right = rightLeafRefs.current[idx];
      if (left) left.rotation.y = angle;
      if (right) right.rotation.y = -angle;
    });
  });

  const makePointerHandlers = (spec: PortalGateSpec) => ({
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHoveredId(spec.id);
      document.body.style.cursor = 'pointer';
      onHoverHint?.('Royal Mosque Gate — Scroll closer to auto-open or click to enter');
    },
    onPointerOut: () => {
      setHoveredId((c) => (c === spec.id ? null : c));
      document.body.style.cursor = 'auto';
      onHoverHint?.(null);
    },
    onClick: (e: { delta: number; stopPropagation: () => void }) => {
      if (e.delta > 6) return;
      e.stopPropagation();
      setForcedOpen((prev) => ({ ...prev, [spec.id]: true }));
      onHoverHint?.(null);
      onEnterPortal?.(spec.centerX);
    },
  });

  return (
    <group>
      {GATE_SPECS.map((spec, idx) => {
        const hw = spec.width / 2;
        const asset = gateAssets[idx];
        const hingeZ = MOSQUE.facadeZ - 0.38;
        const hingeYs = [0.15, 0.37, 0.6, 0.82].map((f) => spec.springY * f);
        const leafMaterials: [THREE.Material, THREE.Material] = [faceMats[idx], edgeMat];
        const pilasterH = spec.spandrelTop + spec.pilasterW;
        const pointerHandlers = makePointerHandlers(spec);

        return (
          <group key={spec.id}>
            {/* Pierced Golden-Star Mashrabiya Spandrel Corners Above Arch */}
            <mesh
              geometry={asset.spandrelGeo}
              position={[spec.centerX, 0, MOSQUE.facadeZ + 0.455]}
            >
              <meshStandardMaterial
                map={spandrelTex}
                roughness={0.44}
                metalness={0.32}
                emissive={isNight ? '#6e4d1c' : '#2a1a07'}
                emissiveIntensity={isNight ? 0.34 : 0.08}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Pale-Marble Rectangular Ashlar Portal Surround (Pilasters, Lintel & Granite Plinths) */}
            {[-1, 1].map((side) => (
              <group key={side} position={[spec.centerX + side * (hw + spec.pilasterW / 2), 0, MOSQUE.facadeZ + 0.48]}>
                {/* Light grey granite plinth base block */}
                <mesh castShadow receiveShadow position={[0, 0.21, 0]}>
                  <boxGeometry args={[spec.pilasterW + 0.04, 0.42, 0.28]} />
                  <meshStandardMaterial color={PLINTH_STONE} roughness={0.62} />
                </mesh>
                {/* Pale honed marble pilaster shaft */}
                <mesh castShadow receiveShadow position={[0, pilasterH / 2, 0]}>
                  <boxGeometry args={[spec.pilasterW, pilasterH, 0.24]} />
                  <meshStandardMaterial color={MARBLE_SURROUND} roughness={0.58} />
                </mesh>
              </group>
            ))}
            {/* Matching top stone lintel beam */}
            <mesh
              castShadow
              receiveShadow
              position={[spec.centerX, spec.spandrelTop + spec.pilasterW / 2, MOSQUE.facadeZ + 0.48]}
            >
              <boxGeometry args={[spec.width + spec.pilasterW * 2 + 0.06, spec.pilasterW, 0.26]} />
              <meshStandardMaterial color={MARBLE_SURROUND} roughness={0.58} />
            </mesh>

            {/* Deep-Mahogany Sculpted Pointed-Arch Jamb Frame Lining Full Portal Reveal */}
            <mesh
              castShadow
              receiveShadow
              geometry={asset.jambGeo}
              position={[spec.centerX, 0, MOSQUE.facadeZ - 0.38]}
            >
              <meshStandardMaterial color={MAHOGANY_DARK} roughness={0.42} metalness={0.16} />
            </mesh>
            {/* Inner Antique-Gold Bead Moulding */}
            <mesh geometry={asset.goldBeadGeo} position={[spec.centerX, 0, MOSQUE.facadeZ - 0.395]}>
              <meshStandardMaterial color={GOLD_BRASS} metalness={0.82} roughness={0.24} />
            </mesh>

            {/* 4 Gleaming Brass Barrel Hinges per Jamb */}
            {[-1, 1].map((side) =>
              hingeYs.map((hy, hi) => (
                <mesh
                  key={`${side}-${hi}`}
                  position={[spec.centerX + side * (hw - 0.01), hy, hingeZ + 0.06]}
                >
                  <cylinderGeometry args={[0.042, 0.042, 0.34, 10]} />
                  <meshStandardMaterial color={GOLD_BRIGHT} metalness={0.88} roughness={0.18} />
                </mesh>
              )),
            )}

            {/* Left Hinged Full-Height Arched Golden-Cedar & Mahogany Gate Leaf */}
            <group
              ref={(el) => {
                leftLeafRefs.current[idx] = el;
              }}
              position={[spec.centerX - hw, 0, hingeZ]}
              {...pointerHandlers}
            >
              <mesh castShadow receiveShadow geometry={asset.leftGeo} material={leafMaterials} />
              {/* Raised 3D mahogany arched trim on both faces */}
              <mesh geometry={asset.leftTrimGeo} position={[0, 0, 0.095]}>
                <meshStandardMaterial color={MAHOGANY_TRIM} roughness={0.44} metalness={0.16} />
              </mesh>
              <mesh geometry={asset.leftTrimGeo} position={[0, 0, -0.095]}>
                <meshStandardMaterial color={MAHOGANY_TRIM} roughness={0.44} metalness={0.16} />
              </mesh>
              {/* Gold nail beads along outer jamb & arch curve */}
              {asset.leftStuds.map(([sx, sy], si) => (
                <group key={si} position={[sx, sy, 0]}>
                  <mesh position={[0, 0, 0.112]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.022, 0.022, 0.014, 8]} />
                    <meshStandardMaterial color={GOLD_BRIGHT} metalness={0.86} roughness={0.2} />
                  </mesh>
                  <mesh position={[0, 0, -0.112]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.022, 0.022, 0.014, 8]} />
                    <meshStandardMaterial color={GOLD_BRIGHT} metalness={0.86} roughness={0.2} />
                  </mesh>
                </group>
              ))}
              {/* Polished brass meeting astragal strip */}
              <mesh position={[asset.leafW, (spec.archPeak - 0.04) / 2, 0]}>
                <boxGeometry args={[0.04, spec.archPeak - 0.04, 0.19]} />
                <meshStandardMaterial color={GOLD_BRASS} metalness={0.84} roughness={0.2} />
              </mesh>
              {/* Ornate 3D Gold Medallion Knockers (Front & Back) */}
              <GateDoorKnocker x={asset.leafW - spec.knockerOffset} y={spec.knockerY} isFront />
              <GateDoorKnocker x={asset.leafW - spec.knockerOffset} y={spec.knockerY} isFront={false} />
            </group>

            {/* Right Hinged Full-Height Arched Golden-Cedar & Mahogany Gate Leaf */}
            <group
              ref={(el) => {
                rightLeafRefs.current[idx] = el;
              }}
              position={[spec.centerX + hw, 0, hingeZ]}
              {...pointerHandlers}
            >
              <mesh castShadow receiveShadow geometry={asset.rightGeo} material={leafMaterials} />
              <mesh geometry={asset.rightTrimGeo} position={[0, 0, 0.095]}>
                <meshStandardMaterial color={MAHOGANY_TRIM} roughness={0.44} metalness={0.16} />
              </mesh>
              <mesh geometry={asset.rightTrimGeo} position={[0, 0, -0.095]}>
                <meshStandardMaterial color={MAHOGANY_TRIM} roughness={0.44} metalness={0.16} />
              </mesh>
              {asset.rightStuds.map(([sx, sy], si) => (
                <group key={si} position={[sx, sy, 0]}>
                  <mesh position={[0, 0, 0.112]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.022, 0.022, 0.014, 8]} />
                    <meshStandardMaterial color={GOLD_BRIGHT} metalness={0.86} roughness={0.2} />
                  </mesh>
                  <mesh position={[0, 0, -0.112]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.022, 0.022, 0.014, 8]} />
                    <meshStandardMaterial color={GOLD_BRIGHT} metalness={0.86} roughness={0.2} />
                  </mesh>
                </group>
              ))}
              <mesh position={[-asset.leafW, (spec.archPeak - 0.04) / 2, 0]}>
                <boxGeometry args={[0.04, spec.archPeak - 0.04, 0.19]} />
                <meshStandardMaterial color={GOLD_BRASS} metalness={0.84} roughness={0.2} />
              </mesh>
              <GateDoorKnocker x={-(asset.leafW - spec.knockerOffset)} y={spec.knockerY} isFront />
              <GateDoorKnocker x={-(asset.leafW - spec.knockerOffset)} y={spec.knockerY} isFront={false} />
            </group>
          </group>
        );
      })}
    </group>
  );
}
