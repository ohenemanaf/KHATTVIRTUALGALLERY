import * as THREE from 'three';

/**
 * Generates a refined, museum-grade veined marble texture (512x512)
 * with soft mineral veining and subtle ashlar tile joints.
 */
export function createMarbleTexture(baseHex: string, veinHex: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Soft, organic mineral veining
  ctx.strokeStyle = veinHex;
  for (let i = 0; i < 22; i++) {
    ctx.globalAlpha = 0.06 + (i % 4) * 0.025;
    ctx.beginPath();
    let x = (i * 67) % size;
    let y = 0;
    ctx.moveTo(x, y);
    ctx.lineWidth = 0.6 + (i % 3) * 0.7;
    while (y < size) {
      y += 18;
      x += Math.sin(y * 0.025 + i * 1.3) * 14 + Math.cos(y * 0.01) * 6;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle architectural stone tile joints
  ctx.globalAlpha = 0.12;
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, size, size);
  ctx.strokeRect(size / 2, 0, size / 2, size / 2);
  ctx.strokeRect(0, size / 2, size / 2, size / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates an Islamic 8-pointed Khatam star geometric medallion texture
 * with balanced proportions and restrained line weight.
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
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2.5;

  // Outer concentric rings
  for (const r of [228, 212, 148]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 8-pointed star (Khatam)
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 2; i++) {
    ctx.rotate((Math.PI / 4) * i);
    ctx.strokeRect(-124, -124, 248, 248);
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
