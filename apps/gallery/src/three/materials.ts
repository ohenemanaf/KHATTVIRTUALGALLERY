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
 * Soft radial contact shadow (128x128, alpha only) placed under furniture.
 * A baked stand-in for real-time shadows at a fraction of the cost.
 */
export function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.14)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Soft radial skylight pool (128x128) so floor daylight diffuses naturally
 * instead of casting a hard-edged white disc.
 */
export function createSoftLightTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,254,248,0.55)');
  g.addColorStop(0.5, 'rgba(255,254,248,0.22)');
  g.addColorStop(1, 'rgba(255,254,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Linear ambient-occlusion falloff (dark at v=0, clear at v=1), used as floor
 * strips along wall bases so white walls visibly meet the white floor.
 */
export function createEdgeOcclusionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.22)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.08)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(canvas);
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
