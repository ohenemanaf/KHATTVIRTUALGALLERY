import * as THREE from 'three';

/**
 * Pure Three.js non-indexed buffer merger (position, normal, uv) so an entire
 * sculptural glulam timber tree-column merges into a single BufferGeometry for
 * 1-draw-call GPU instancing across all 20 interior sanctuary pillars.
 */
function mergeBufferGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  let totalVertices = 0;
  for (const g of nonIndexed) {
    totalVertices += g.getAttribute('position').count;
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);

  let vOffset = 0;
  for (const g of nonIndexed) {
    const pos = g.getAttribute('position');
    let norm = g.getAttribute('normal');
    if (!norm) {
      g.computeVertexNormals();
      norm = g.getAttribute('normal');
    }
    const uv = g.getAttribute('uv');
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const idx3 = (vOffset + i) * 3;
      const idx2 = (vOffset + i) * 2;
      positions[idx3] = pos.getX(i);
      positions[idx3 + 1] = pos.getY(i);
      positions[idx3 + 2] = pos.getZ(i);

      normals[idx3] = norm.getX(i);
      normals[idx3 + 1] = norm.getY(i);
      normals[idx3 + 2] = norm.getZ(i);

      if (uv) {
        uvs[idx2] = uv.getX(i);
        uvs[idx2 + 1] = uv.getY(i);
      }
    }
    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Sweeps a crisp flat-faceted rectangular glulam beam cross-section along a 3D
 * curve using a stable radial-outward frame so ribs never pinch or twist.
 */
function sweepRectangularBeam(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  widthAt: (t: number) => number,
  depthAt: (t: number) => number,
  uvLengthScale = 0.38,
): THREE.BufferGeometry {
  const pts = curve.getPoints(segments);
  const length = curve.getLength();
  const centers: THREE.Vector3[] = [];
  const rights: THREE.Vector3[] = [];
  const outs: THREE.Vector3[] = [];

  const worldUp = new THREE.Vector3(0, 1, 0);
  const fallbackRef = new THREE.Vector3(1, 0, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = pts[i];
    const tangent = curve.getTangent(t).normalize();

    // Prefer radial outward vector from the column axis so rectangular laminations align cleanly
    const radial = new THREE.Vector3(p.x, 0, p.z);
    if (radial.lengthSq() < 1e-4) {
      radial.copy(Math.abs(tangent.dot(worldUp)) > 0.9 ? fallbackRef : worldUp);
    } else {
      radial.normalize();
    }

    const right = new THREE.Vector3().crossVectors(tangent, radial);
    if (right.lengthSq() < 1e-5) {
      right.crossVectors(tangent, fallbackRef);
    }
    right.normalize();

    const out = new THREE.Vector3().crossVectors(right, tangent).normalize();
    centers.push(p);
    rights.push(right);
    outs.push(out);
  }

  const posArr: number[] = [];
  const normArr: number[] = [];
  const uvArr: number[] = [];

  const pushQuad = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    d: THREE.Vector3,
    v0: number,
    v1: number,
    uWidth: number,
  ) => {
    const ab = new THREE.Vector3().subVectors(b, a);
    const ac = new THREE.Vector3().subVectors(c, a);
    const n = new THREE.Vector3().crossVectors(ab, ac).normalize();

    const verts = [a, b, c, a, c, d];
    const uvs = [
      [0, v0],
      [uWidth, v0],
      [uWidth, v1],
      [0, v0],
      [uWidth, v1],
      [0, v1],
    ];
    for (let k = 0; k < 6; k++) {
      posArr.push(verts[k].x, verts[k].y, verts[k].z);
      normArr.push(n.x, n.y, n.z);
      uvArr.push(uvs[k][0], uvs[k][1]);
    }
  };

  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const v0 = t0 * length * uvLengthScale;
    const v1 = t1 * length * uvLengthScale;

    const hw0 = widthAt(t0) * 0.5;
    const hd0 = depthAt(t0) * 0.5;
    const hw1 = widthAt(t1) * 0.5;
    const hd1 = depthAt(t1) * 0.5;

    const ring = (idx: number, hw: number, hd: number) => {
      const c = centers[idx];
      const r = rights[idx];
      const o = outs[idx];
      return [
        c.clone().addScaledVector(r, -hw).addScaledVector(o, -hd), // 0: inner-left
        c.clone().addScaledVector(r, hw).addScaledVector(o, -hd),  // 1: inner-right
        c.clone().addScaledVector(r, hw).addScaledVector(o, hd),   // 2: outer-right
        c.clone().addScaledVector(r, -hw).addScaledVector(o, hd),  // 3: outer-left
      ];
    };

    const r0 = ring(i, hw0, hd0);
    const r1 = ring(i + 1, hw1, hd1);

    // 4 crisp beam faces with outward normals
    pushQuad(r0[0], r0[1], r1[1], r1[0], v0, v1, 0.4); // inner face
    pushQuad(r0[1], r0[2], r1[2], r1[1], v0, v1, 0.65); // right face
    pushQuad(r0[2], r0[3], r1[3], r1[2], v0, v1, 0.4); // outer face
    pushQuad(r0[3], r0[0], r1[0], r1[3], v0, v1, 0.65); // left face
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  return geo;
}

/**
 * Helper to create a straight horizontal/diagonal timber strut connecting pA -> pB.
 */
function createStraightBeam(
  pA: THREE.Vector3,
  pB: THREE.Vector3,
  width: number,
  depth: number,
): THREE.BufferGeometry {
  const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
  const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
  return sweepRectangularBeam(curve, 1, () => width, () => depth, 0.35);
}

/**
 * Builds a sculptural Cambridge Central Mosque–inspired curved glulam timber
 * "Tree of Paradise" column merged into a single instancing-ready BufferGeometry.
 *
 * - Solid octagonal bundled timber trunk core from y = 0..4.0m (collision-safe radius <= 0.57m)
 * - 16 sweeping spirally interwoven curved glulam ribs fanning from floor to ceiling vault
 * - Upper octagonal perimeter lattice beams & inner star-collar diagonal struts
 */
export function createTimberTreeColumnGeometry(height = 12): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // 1. Solid octagonal bundled timber core at eye level (fluted, gap-free trunk)
  const coreH = Math.min(4.2, height * 0.35);
  const core = new THREE.CylinderGeometry(0.45, 0.43, coreH, 8, 1, false);
  core.translate(0, coreH / 2, 0);
  // Stretch UVs vertically so grain runs along the trunk height
  const coreUv = core.getAttribute('uv');
  for (let i = 0; i < coreUv.count; i++) {
    coreUv.setXY(i, coreUv.getX(i) * 1.5, coreUv.getY(i) * coreH * 0.35);
  }
  parts.push(core);

  // 2. 16 sweeping spiral glulam ribs (8 octants × clockwise + counter-clockwise)
  const octants = 8;
  const controlProfile = [
    { t: 0.0, r: 0.44, dTheta: 0.04 },
    { t: 0.24, r: 0.47, dTheta: 0.06 },
    { t: 0.46, r: 0.84, dTheta: 0.14 },
    { t: 0.68, r: 1.72, dTheta: 0.28 },
    { t: 0.86, r: 2.74, dTheta: 0.42 },
    { t: 1.0, r: 3.52, dTheta: 0.54 }, // stays strictly inside facade wall & clear of central dome
  ];

  for (let k = 0; k < octants; k++) {
    const baseAngle = (k * Math.PI * 2) / octants;
    for (const dir of [-1, 1] as const) {
      const points = controlProfile.map(({ t, r, dTheta }) => {
        const theta = baseAngle + dir * dTheta;
        const y = t === 1.0 ? height - 0.06 : t * height;
        return new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
      });
      const curve = new THREE.CatmullRomCurve3(points);
      const beam = sweepRectangularBeam(
        curve,
        16,
        (t) => 0.14 - 0.03 * t, // width tapers subtly upward
        (t) => 0.26 - 0.04 * t, // depth stays tall & structural
      );
      parts.push(beam);
    }
  }

  // 3. Upper octagonal perimeter canopy lattice beams connecting adjacent tips
  const rimR = 3.32;
  const rimY = height - 0.18;
  for (let k = 0; k < octants; k++) {
    const a0 = (k * Math.PI * 2) / octants + Math.PI / 8;
    const a1 = ((k + 1) * Math.PI * 2) / octants + Math.PI / 8;
    parts.push(
      createStraightBeam(
        new THREE.Vector3(Math.cos(a0) * rimR, rimY, Math.sin(a0) * rimR),
        new THREE.Vector3(Math.cos(a1) * rimR, rimY, Math.sin(a1) * rimR),
        0.16,
        0.24,
      ),
    );
  }

  // 4. Inner star-collar diagonal struts tying the crown vault together
  const innerR = 1.65;
  const outerR = 3.12;
  const strutY = height - 0.22;
  for (let k = 0; k < octants; k++) {
    const a0 = (k * Math.PI * 2) / octants;
    const aNext = ((k + 1) * Math.PI * 2) / octants + Math.PI / 8;
    const aPrev = ((k - 1) * Math.PI * 2) / octants + Math.PI / 8;
    const pInner = new THREE.Vector3(Math.cos(a0) * innerR, strutY - 0.2, Math.sin(a0) * innerR);
    parts.push(
      createStraightBeam(
        pInner,
        new THREE.Vector3(Math.cos(aNext) * outerR, strutY, Math.sin(aNext) * outerR),
        0.13,
        0.2,
      ),
    );
    parts.push(
      createStraightBeam(
        pInner,
        new THREE.Vector3(Math.cos(aPrev) * outerR, strutY, Math.sin(aPrev) * outerR),
        0.13,
        0.2,
      ),
    );
  }

  const merged = mergeBufferGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}
