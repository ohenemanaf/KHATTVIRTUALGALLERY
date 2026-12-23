import * as THREE from 'three';

/**
 * Pure Three.js non-indexed buffer merger for combining small architectural
 * sub-parts (e.g. gold finial + alam spheres + spire + crescent moon).
 */
function mergeParts(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  let total = 0;
  for (const g of nonIndexed) total += g.getAttribute('position').count;

  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  let offset = 0;

  for (const g of nonIndexed) {
    const pos = g.getAttribute('position');
    let norm = g.getAttribute('normal');
    if (!norm) {
      g.computeVertexNormals();
      norm = g.getAttribute('normal');
    }
    for (let i = 0; i < pos.count; i++) {
      const idx = (offset + i) * 3;
      positions[idx] = pos.getX(i);
      positions[idx + 1] = pos.getY(i);
      positions[idx + 2] = pos.getZ(i);
      normals[idx] = norm.getX(i);
      normals[idx + 1] = norm.getY(i);
      normals[idx + 2] = norm.getZ(i);
    }
    offset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Smooth bulbous onion dome (Sheikh Zayed Grand Mosque profile).
 * Starts slightly inset at y = 0, swells gracefully at ~34% height, and rises
 * to a refined pointed ogival apex at y = height.
 */
export function createOnionDomeGeometry(
  radius = 2.35,
  height = 3.15,
  radialSegments = 28,
): THREE.LatheGeometry {
  const profile: [number, number][] = [
    [0.91, 0.0],
    [0.96, 0.12],
    [1.0, 0.3],
    [0.98, 0.44],
    [0.88, 0.58],
    [0.69, 0.72],
    [0.44, 0.84],
    [0.2, 0.93],
    [0.05, 0.98],
    [0.0, 1.0],
  ];
  const pts = profile.map(([rf, yf]) => new THREE.Vector2(rf * radius, yf * height));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

/**
 * Gilded finial (`alam`) with pedestal collar, 3 graduated spheres, vertical
 * spire, and a crisp crescent moon (`Hilal`) merged into one BufferGeometry.
 */
export function createGoldFinialCrescentGeometry(scale = 1): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const pedestal = new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 0.24 * scale, 12);
  pedestal.translate(0, 0.12 * scale, 0);
  parts.push(pedestal);

  const spire = new THREE.CylinderGeometry(0.025 * scale, 0.055 * scale, 1.48 * scale, 10);
  spire.translate(0, 0.96 * scale, 0);
  parts.push(spire);

  // 3 graduated alam spheres
  const s1 = new THREE.SphereGeometry(0.19 * scale, 14, 10);
  s1.translate(0, 0.48 * scale, 0);
  parts.push(s1);

  const s2 = new THREE.SphereGeometry(0.14 * scale, 14, 10);
  s2.translate(0, 0.82 * scale, 0);
  parts.push(s2);

  const s3 = new THREE.SphereGeometry(0.1 * scale, 12, 8);
  s3.translate(0, 1.08 * scale, 0);
  parts.push(s3);

  // Crescent moon (`Hilal`) opening upward
  const crescent = new THREE.TorusGeometry(0.24 * scale, 0.042 * scale, 8, 18, Math.PI * 1.42);
  crescent.rotateZ(Math.PI * 0.79);
  crescent.translate(0, 1.82 * scale, 0);
  parts.push(crescent);

  const merged = mergeParts(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * Single closed horseshoe-pointed Islamic arch spandrel contour (no hole
 * touching y = 0, eliminating phantom horizontal bottom bars).
 */
export function createHorseshoeArchSpandrelGeometry(
  span = 6,
  height = 2.75,
  depth = 0.62,
): THREE.ExtrudeGeometry {
  const hw = span / 2;
  const openBase = hw * 0.72; // pinched inward slightly at springing base
  const swell = hw * 0.86;    // curves gently outward before converging at crown

  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(-openBase, 0);
  // Left horseshoe curve: swell outward then sweep smoothly to pointed crown
  s.bezierCurveTo(-swell, height * 0.25, -swell * 0.92, height * 0.68, 0, height * 0.84);
  // Right horseshoe curve: mirror back down to base
  s.bezierCurveTo(swell * 0.92, height * 0.68, swell, height * 0.25, openBase, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, height);
  s.lineTo(-hw, height);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: false,
    curveSegments: 20,
  });
  geo.computeBoundingBox();
  return geo;
}

/**
 * Sculpted trefoil / stepped pointed white stone roof parapet merlon
 * (~0.44m wide × 0.64m tall × 0.16m thick) for single-draw-call instancing.
 */
export function createMerlonGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.22, 0);
  s.lineTo(-0.22, 0.22);
  s.quadraticCurveTo(-0.24, 0.34, -0.11, 0.42);
  s.quadraticCurveTo(-0.08, 0.56, 0, 0.64);
  s.quadraticCurveTo(0.08, 0.56, 0.11, 0.42);
  s.quadraticCurveTo(0.24, 0.34, 0.22, 0.22);
  s.lineTo(0.22, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.08);
  geo.computeBoundingBox();
  return geo;
}
