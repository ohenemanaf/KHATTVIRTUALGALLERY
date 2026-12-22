import * as THREE from 'three';

/**
 * A pointed (ogival) Islamic arch outline, origin at the bottom centre
 * (shifted up by `yOffset`). `springHeight` is where the vertical sides end;
 * `rise` is the height of the curved crown above the spring line.
 */
export function createPointedArchPath<T extends THREE.Path>(
  target: T,
  width: number,
  springHeight: number,
  rise: number,
  yOffset = 0,
): T {
  const half = width / 2;
  const s = yOffset + springHeight;
  target.moveTo(-half, yOffset);
  target.lineTo(-half, s);
  target.quadraticCurveTo(-half, s + rise * 0.82, 0, s + rise);
  target.quadraticCurveTo(half, s + rise * 0.82, half, s);
  target.lineTo(half, yOffset);
  target.closePath();
  return target;
}

export function createPointedArchShape(width: number, springHeight: number, rise: number): THREE.Shape {
  return createPointedArchPath(new THREE.Shape(), width, springHeight, rise);
}

/**
 * Raised arch moulding: an arch outline with a narrower arch cut out of it,
 * leaving a band of roughly `band` thickness and a low sill at the bottom.
 */
export function createArchMouldingShape(
  width: number,
  springHeight: number,
  rise: number,
  band: number,
): THREE.Shape {
  const outer = createPointedArchShape(width, springHeight, rise);
  outer.holes.push(
    createPointedArchPath(new THREE.Path(), width - band * 2, springHeight - band, rise - band, band),
  );
  return outer;
}

/** Eight-pointed Islamic star (khatam): two overlapping squares, as one outline. */
export function createKhatamStarPath<T extends THREE.Path>(target: T, outerRadius: number): T {
  const inner = (outerRadius * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? outerRadius : inner;
    const a = (i * Math.PI) / 8 + Math.PI / 8;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) target.moveTo(x, y);
    else target.lineTo(x, y);
  }
  target.closePath();
  return target;
}
