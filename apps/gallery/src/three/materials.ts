import * as THREE from 'three';

/**
 * Generates a lightweight procedural veined marble texture on an offscreen canvas.
 * Keeps texture memory small (512x512) while providing rich museum flooring.
 */
export function createMarbleTexture(baseHex: string, veinHex: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle marble veining
  ctx.strokeStyle = veinHex;
  ctx.globalAlpha = 0.14;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    let x = (i * 53) % size;
    let y = 0;
    ctx.moveTo(x, y);
    ctx.lineWidth = 0.8 + (i % 3) * 0.6;
    while (y < size) {
      y += 24;
      x += Math.sin(y * 0.03 + i) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Geometric tile grid lines
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0, 0, size, size);
  ctx.strokeRect(size / 2, 0, size / 2, size / 2);
  ctx.strokeRect(0, size / 2, size / 2, size / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates an Islamic 8-pointed star geometric medallion texture for hall centers.
 */
export function createGeometricMedallionTexture(
  bgHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;

  // Outer concentric rings
  for (const r of [220, 200, 140]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 8-pointed star (Khatam)
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 2; i++) {
    ctx.rotate((Math.PI / 4) * i);
    ctx.strokeRect(-125, -125, 250, 250);
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
