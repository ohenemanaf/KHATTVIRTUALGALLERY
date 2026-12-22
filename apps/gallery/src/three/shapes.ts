import * as THREE from 'three';

/**
 * A pointed (ogival) Islamic arch outline, origin at the bottom centre.
 * `springHeight` is where the vertical sides end and the arch curve begins;
 * `rise` is the height of the curved part above the spring line.
 */
export function createPointedArchShape(
  width: number,
  springHeight: number,
  rise: number,
): THREE.Shape {
  const half = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(-half, springHeight);
  shape.quadraticCurveTo(-half, springHeight + rise * 0.82, 0, springHeight + rise);
  shape.quadraticCurveTo(half, springHeight + rise * 0.82, half, springHeight);
  shape.lineTo(half, 0);
  shape.closePath();
  return shape;
}
