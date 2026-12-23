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
 * Minimalist woven white/pearl-grey prayer mat texture with a delicate
 * pointed-arch mihrab outline. Keeps the mosque serene and pure white.
 */
export function createPrayerMatTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Soft warm-white woven textile base
  ctx.fillStyle = '#f2f1ed';
  ctx.fillRect(0, 0, w, h);

  // Subtle woven horizontal threads
  ctx.fillStyle = 'rgba(0,0,0,0.025)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }

  // Outer border frame
  ctx.strokeStyle = '#d4d3cd';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Delicate pointed mihrab arch pointing toward Qibla (top)
  ctx.strokeStyle = '#c4c2ba';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(48, h - 48);
  ctx.lineTo(48, 150);
  ctx.quadraticCurveTo(48, 72, w / 2, 48);
  ctx.quadraticCurveTo(w - 48, 72, w - 48, 150);
  ctx.lineTo(w - 48, h - 48);
  ctx.closePath();
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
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

/**
 * Grayscale roughness map (512x512) matching the marble ashlar tile layout:
 * polished stone interiors (#4a4a4a), slightly rougher mineral veins (#888888),
 * and honed tile joints (#a0a0a0). Linear color space for accurate PBR response.
 */
export function createMarbleRoughnessTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#888888';
  for (let i = 0; i < 22; i++) {
    ctx.globalAlpha = 0.25 + (i % 4) * 0.1;
    ctx.beginPath();
    let x = (i * 67) % size;
    let y = 0;
    ctx.moveTo(x, y);
    ctx.lineWidth = 0.9 + (i % 3) * 0.8;
    while (y < size) {
      y += 18;
      x += Math.sin(y * 0.025 + i * 1.3) * 14 + Math.cos(y * 0.01) * 6;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Slightly rougher ashlar tile joints
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#a0a0a0';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);
  ctx.strokeRect(size / 2, 0, size / 2, size / 2);
  ctx.strokeRect(0, size / 2, size / 2, size / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(18, 24);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Deterministic fine lime-plaster micro-grain bump map (256x256) so pure-white
 * walls, arches, and pillars read as honed architectural stone rather than flat shading.
 */
export function createPlasterBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic LCG hash for repeatable architectural stone grain
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < size * size; i++) {
    const px = i % size;
    const py = Math.floor(i / size);
    const wave =
      Math.sin((px / size) * Math.PI * 6) * 4 +
      Math.cos((py / size) * Math.PI * 6) * 4;
    const grain = (nextRand() - 0.5) * 32;
    const val = Math.max(0, Math.min(255, Math.round(128 + wave + grain)));
    const idx = i * 4;
    data[idx] = val;
    data[idx + 1] = val;
    data[idx + 2] = val;
    data[idx + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  return texture;
}

/**
 * Seamless periodic tangent-space normal map (256x256) for soft wind ripples
 * on the courtyard reflecting pool.
 */
export function createWaterNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const twoPi = Math.PI * 2;
  const strength = 0.22;

  for (let y = 0; y < size; y++) {
    const v = (y / size) * twoPi;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * twoPi;
      // Analytical partial derivatives of periodic wave field (seamless at edges)
      const dhdx =
        Math.cos(u * 2 + v * 1) * 0.45 +
        Math.cos(u * 4 - v * 3) * 0.25 +
        Math.cos(u * 7 + v * 5) * 0.12;
      const dhdy =
        Math.cos(u * 2 + v * 1) * 0.22 -
        Math.cos(u * 4 - v * 3) * 0.2 +
        Math.cos(u * 3 + v * 6) * 0.35;

      const nx = -dhdx * strength;
      const ny = -dhdy * strength;
      const nz = 1;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

/**
 * Draws an 8-fold Islamic star-and-polygon lattice geometry centered at (cx, cy).
 */
function drawMashrabiyaGeometry(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeStyle: string,
  lineScale = 1,
) {
  ctx.strokeStyle = strokeStyle;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Outer perimeter & concentric structural rings
  for (const [rFactor, lw] of [
    [0.98, 12],
    [0.86, 6],
    [0.64, 5],
    [0.42, 4.5],
    [0.2, 4],
  ] as const) {
    ctx.lineWidth = lw * lineScale;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * rFactor, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Primary 8-pointed overlapping Khatam stars at two scales
  for (const [sideFactor, lw] of [
    [0.58, 7],
    [0.39, 5.5],
    [0.78, 5],
  ] as const) {
    ctx.lineWidth = lw * lineScale;
    const half = radius * sideFactor;
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((Math.PI / 4) * i);
      ctx.strokeRect(-half, -half, half * 2, half * 2);
      ctx.restore();
    }
  }

  // 16 radial filigree ribs linking the star rings
  ctx.lineWidth = 4 * lineScale;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const r0 = i % 2 === 0 ? radius * 0.2 : radius * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * radius * 0.98, cy + Math.sin(a) * radius * 0.98);
    ctx.stroke();
  }

  // Secondary rotated petal diamonds around the mid-ring
  ctx.lineWidth = 4.5 * lineScale;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const px = cx + Math.cos(a) * radius * 0.64;
    const py = cy + Math.sin(a) * radius * 0.64;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a + Math.PI / 4);
    const s = radius * 0.14;
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.restore();
  }
}

/**
 * Perforated 8-fold Islamic geometric lattice (512x512) for the dome oculus:
 * white solid ribs (#ffffff) over black open apertures (#000000) for alphaMap / shadow cutout.
 */
export function createMashrabiyaLatticeTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  drawMashrabiyaGeometry(ctx, size / 2, size / 2, size * 0.49, '#ffffff', 1.1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Louvre Abu Dhabi–inspired "Rain of Light" projection texture (512x512):
 * luminous geometric light apertures with soft radial falloff on a black background,
 * suitable for AdditiveBlending on the sanctuary floor.
 */
export function createRainOfLightTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.47;

  // Soft radial light pool base
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const pool = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius);
  pool.addColorStop(0, 'rgba(255,255,255,0.95)');
  pool.addColorStop(0.45, 'rgba(255,255,255,0.68)');
  pool.addColorStop(0.8, 'rgba(255,255,255,0.22)');
  pool.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, size, size);

  // Carve soft-edged lattice ribs out of the light pool to create dappled starlight
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'blur(2.5px)';
  drawMashrabiyaGeometry(ctx, cx, cy, radius * 0.96, 'rgba(0,0,0,0.88)', 1.35);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Matterport / Kunstmatrix-inspired footprint floor walkthrough disc (256x256):
 * translucent teal-slate circle with crisp white two-part shoe/footprints
 * (forefoot sole + rounded heel pad with a clean horizontal arch gap), facing +Y
 * on the texture (so -Z in world space when placed on a horizontal plane rotated -π/2 on X).
 */
export function createFootprintDiscTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Translucent teal-slate circular disc with a subtle crisp inner rim
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(64, 146, 152, 0.78)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.435, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(210, 240, 242, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Draw one two-part white shoe print (left or right)
  const drawShoePrint = (ox: number, oy: number, tilt: number, flipX: number) => {
    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    ctx.rotate(tilt);
    ctx.scale(flipX, 1);
    ctx.fillStyle = 'rgba(244, 246, 246, 0.96)';

    // Forefoot sole pad (tapered rounded oval, facing up / forward)
    ctx.beginPath();
    ctx.moveTo(-19, 8);
    ctx.bezierCurveTo(-24, -14, -22, -46, -2, -48);
    ctx.bezierCurveTo(18, -49, 23, -22, 19, 6);
    ctx.bezierCurveTo(17, 12, -16, 13, -19, 8);
    ctx.closePath();
    ctx.fill();

    // Clean arch gap separating sole and heel, then rounded heel pad
    ctx.beginPath();
    ctx.moveTo(-16, 20);
    ctx.bezierCurveTo(-18, 36, -12, 48, 1, 48);
    ctx.bezierCurveTo(14, 48, 18, 35, 16, 20);
    ctx.bezierCurveTo(14, 16, -13, 16, -16, 20);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  // Left foot slightly forward, right foot slightly back (matching reference)
  drawShoePrint(-26, -8, -0.1, 1);
  drawShoePrint(26, 8, 0.1, -1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Serene pale sky-turquoise & warm honey-ochre floral prayer carpet (512x512)
 * matching the reference photograph's alternating horizontal prayer rows.
 */
export function createSanctuaryCarpetTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft pale sky-turquoise woven base
  ctx.fillStyle = '#9bc9cf';
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal & vertical woven textile grain
  ctx.fillStyle = 'rgba(0,0,0,0.028)';
  for (let y = 0; y < size; y += 3) ctx.fillRect(0, y, size, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let x = 0; x < size; x += 5) ctx.fillRect(x, 0, 1, size);

  // Two alternating prayer-row stripes per tile
  for (const rowY of [0, size / 2]) {
    // Warm honey-ochre alignment band
    ctx.fillStyle = '#cfa069';
    ctx.fillRect(0, rowY + 6, size, 32);
    ctx.fillStyle = '#b9834c';
    ctx.fillRect(0, rowY + 6, size, 4);
    ctx.fillRect(0, rowY + 34, size, 4);

    // Repeating geometric botanical motifs inside honey-ochre band
    ctx.fillStyle = '#e7cfa9';
    for (let x = 16; x < size; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, rowY + 13);
      ctx.lineTo(x + 9, rowY + 22);
      ctx.lineTo(x, rowY + 31);
      ctx.lineTo(x - 9, rowY + 22);
      ctx.closePath();
      ctx.fill();
    }

    // Fine cream row divider inside turquoise prayer zone
    ctx.fillStyle = '#d9ecee';
    ctx.fillRect(0, rowY + 46, size, 3);
    ctx.fillRect(0, rowY + size / 2 - 12, size, 3);

    // Subtle honey-ochre crescent/botanical floral scrollwork across turquoise field
    const cols = 4;
    const cw = size / cols;
    for (let i = 0; i < cols; i++) {
      const cx = i * cw + cw / 2;
      const cy = rowY + 136;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(207, 160, 105, 0.58)';
      ctx.fillStyle = 'rgba(207, 160, 105, 0.36)';
      ctx.lineWidth = 2.2;
      // Subtle 8-petal floral motif
      for (let p = 0; p < 8; p++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.ellipse(0, -28, 7, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Small ivory heart center
      ctx.fillStyle = '#e7f2f3';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 6);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Illuminated Islamic Shamsa crest medallion (512x512) for Qibla Quran alcoves
 * and the Imam Mihrab focal crest (المؤمن · السلام · القدوس · الرحمن · الرحيم · الملك · اللَّه):
 * radial metallic-gold outer bezel, 16-lobe scalloped arabesque border with pale
 * turquoise filigree accents, deep emerald-teal core, and luminous gold-leaf Amiri script.
 */
export function createAlcoveCalligraphyCrestTexture(arabicWord: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer sculpted metallic antique-gold bezel
  const goldGrad = ctx.createRadialGradient(cx - 48, cy - 56, 30, cx, cy, size * 0.49);
  goldGrad.addColorStop(0, '#f4dc91');
  goldGrad.addColorStop(0.55, '#c9963a');
  goldGrad.addColorStop(0.88, '#996d22');
  goldGrad.addColorStop(1, '#7d5618');
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.485, 0, Math.PI * 2);
  ctx.fillStyle = goldGrad;
  ctx.fill();

  // Subtle recessed dark-bronze bevel ring
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.448, 0, Math.PI * 2);
  ctx.fillStyle = '#4f3510';
  ctx.fill();

  // 16-lobe scalloped Shamsa arabesque star border + turquoise filigree pearls
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.fillStyle = i % 2 === 0 ? '#e3be68' : '#c9963a';
    ctx.beginPath();
    ctx.moveTo(-14, -184);
    ctx.quadraticCurveTo(0, -228, 14, -184);
    ctx.closePath();
    ctx.fill();

    // Pale ice-turquoise jewel accent dot between lobes
    ctx.fillStyle = '#92d1d7';
    ctx.beginPath();
    ctx.arc(0, -203, 4.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Luminous deep emerald-teal gradient core
  const coreGrad = ctx.createRadialGradient(cx, cy - 30, 18, cx, cy, size * 0.375);
  coreGrad.addColorStop(0, '#14605d');
  coreGrad.addColorStop(0.6, '#0d413f');
  coreGrad.addColorStop(1, '#082928');
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.375, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();

  // Fine double champagne-gold hairline rings
  ctx.strokeStyle = '#ebd08a';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.358, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(235, 208, 138, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.332, 0, Math.PI * 2);
  ctx.stroke();

  // 8 cardinal diamond rosette ornaments along inner ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#f2d991';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.save();
    ctx.translate(0, -177);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5.5, -5.5, 11, 11);
    ctx.restore();
  }
  ctx.restore();

  // Luminous gold-leaf connected Amiri calligraphy with soft relief drop shadow
  ctx.save();
  ctx.font = `700 ${arabicWord.length > 6 ? 114 : 132}px Amiri, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#f9e6ad';
  ctx.fillText(arabicWord, cx, cy + 8);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Recessed warm walnut-wood 3-shelf Quran bookcase back texture (256x512).
 * Top shelf: classic ivory & olive-brown gold-tooled manuscripts.
 * Middle shelf: vibrant turquoise-teal & deep-teal volumes.
 * Bottom shelf: unified serene sky-turquoise bound volumes with silver spine bands.
 */
export function createQuranBookshelfTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark warm interior shadow background
  ctx.fillStyle = '#312116';
  ctx.fillRect(0, 0, w, h);

  const shelfCount = 3;
  const shelfH = h / shelfCount;

  const palettes = [
    // Top: classic cream, ivory, warm olive-brown & dark leather
    ['#d7cbb4', '#c9b492', '#8c7d63', '#5f523e', '#2f3d3f', '#dfd4bf', '#9b8767'],
    // Middle: turquoise-teal & deep-teal bound Quran volumes
    ['#1d7b85', '#2a96a0', '#165f68', '#3da9b2', '#266d74', '#1b4e57', '#48b2ba'],
    // Bottom: unified serene sky-turquoise volumes
    ['#68b9c2', '#7bc4cc', '#58adb7', '#86cbd2', '#62b3bc', '#73bfc7'],
  ];

  for (let s = 0; s < shelfCount; s++) {
    const sy0 = s * shelfH;
    const shelfBottom = sy0 + shelfH - 18;

    // Draw neatly standing books across shelf
    let x = 14;
    let bookIdx = 0;
    const rowColors = palettes[s];
    while (x < w - 22) {
      const bw = 12 + ((s * 7 + bookIdx * 5) % 8);
      if (x + bw > w - 12) break;
      const bh = shelfH * (s === 2 ? 0.62 : 0.64 + ((bookIdx * 3) % 4) * 0.04);
      const by = shelfBottom - bh;

      ctx.fillStyle = rowColors[(bookIdx + s * 2) % rowColors.length];
      ctx.fillRect(x, by, bw - 1.5, bh);

      // Subtle vertical spine shading
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + bw - 3.5, by, 2, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, by, 1.5, bh);

      // Delicate gold/silver horizontal spine bands
      ctx.fillStyle = s === 0 ? 'rgba(222, 190, 120, 0.72)' : 'rgba(235, 245, 246, 0.62)';
      ctx.fillRect(x + 2, by + 12, bw - 5, 2.2);
      ctx.fillRect(x + 2, by + bh * 0.45, bw - 5, 2.2);
      ctx.fillRect(x + 2, shelfBottom - 14, bw - 5, 2.2);

      x += bw;
      bookIdx += 1;
    }

    // Subtle soft ambient shadow cast under upper shelf lip
    const grad = ctx.createLinearGradient(0, sy0, 0, sy0 + 42);
    grad.addColorStop(0, 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, sy0, w, 42);

    // Warm walnut horizontal shelf plank
    ctx.fillStyle = '#6f4725';
    ctx.fillRect(0, shelfBottom, w, 18);
    ctx.fillStyle = '#926237';
    ctx.fillRect(0, shelfBottom, w, 4);
  }

  // Side walnut frame edges
  ctx.fillStyle = '#6f4725';
  ctx.fillRect(0, 0, 12, h);
  ctx.fillRect(w - 12, 0, 12, h);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Ornate royal museum calligraphic Levha medallion (512x512) for the interior
 * South Facade wall (نور · سلام · حكمة · جمال): sculpted metallic-gold outer bezel,
 * 24-petal Shamsa geometric sunburst border, deep royal emerald-slate radial core,
 * twin filigree gold rings with pearl dots, and luminous gold-leaf Amiri script.
 */
export function createCalligraphyMedallionTexture(arabicWord: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Sculpted metallic-gold outer bezel ring
  const bezelGrad = ctx.createRadialGradient(cx - 52, cy - 62, 24, cx, cy, size * 0.49);
  bezelGrad.addColorStop(0, '#f5de98');
  bezelGrad.addColorStop(0.55, '#c9963a');
  bezelGrad.addColorStop(0.9, '#8c611b');
  bezelGrad.addColorStop(1, '#684511');
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.485, 0, Math.PI * 2);
  ctx.fillStyle = bezelGrad;
  ctx.fill();

  // Deep antique recess channel
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.455, 0, Math.PI * 2);
  ctx.fillStyle = '#092326';
  ctx.fill();

  // 24-petal Shamsa geometric sunburst border
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12);
    ctx.fillStyle = i % 2 === 0 ? '#e5c16c' : '#b8862e';
    ctx.beginPath();
    ctx.moveTo(-11, -196);
    ctx.quadraticCurveTo(0, -230, 11, -196);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = i % 2 === 0 ? '#97d3d9' : '#f7e4a8';
    ctx.beginPath();
    ctx.arc(0, -209, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Deep royal emerald-slate radial gradient core
  const coreGrad = ctx.createRadialGradient(cx, cy - 28, 16, cx, cy, size * 0.39);
  coreGrad.addColorStop(0, '#164549');
  coreGrad.addColorStop(0.6, '#0d2b30');
  coreGrad.addColorStop(1, '#081b1f');
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.392, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();

  // Twin fine gold filigree rings
  ctx.strokeStyle = '#ecd088';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.376, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(236, 208, 136, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.348, 0, Math.PI * 2);
  ctx.stroke();

  // Ornamental pearl dots & cardinal diamond flourishes along inner filigree ring
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    if (i % 2 === 0) {
      ctx.save();
      ctx.translate(0, -186);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#f5dea0';
      ctx.fillRect(-5.5, -5.5, 11, 11);
      ctx.restore();
    } else {
      ctx.fillStyle = '#d4af37';
      ctx.beginPath();
      ctx.arc(0, -186, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Subtle decorative horizontal gold flourish underneath the word
  ctx.strokeStyle = 'rgba(236, 208, 136, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 88, cy + 92);
  ctx.quadraticCurveTo(cx, cy + 108, cx + 88, cy + 92);
  ctx.stroke();

  // Luminous embossed gold-leaf Amiri Arabic calligraphy with soft drop shadow
  ctx.save();
  ctx.font = `700 ${arabicWord.length > 3 ? 166 : 184}px Amiri, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#f7e2a4';
  ctx.fillText(arabicWord, cx, cy + 6);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Qibla wall horizontal Arabic calligraphic frieze (1024x192) inspired by the
 * reference wall: deep teal-indigo band with terracotta-gold mosaic border,
 * warm ivory flowing calligraphy, and subtle floral rosette dividers.
 */
export function createQiblaFriezeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Terracotta-gold & white geometric outer mosaic border
  ctx.fillStyle = '#f5f2eb';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c27e4b';
  ctx.lineWidth = 2;
  const step = 16;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 8);
    ctx.lineTo(x + step / 2, 0);
    ctx.lineTo(x + step, 8);
    ctx.lineTo(x + step / 2, 16);
    ctx.closePath();
    ctx.fillStyle = (x / step) % 2 === 0 ? '#c27e4b' : '#8ec4c9';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, h - 8);
    ctx.lineTo(x + step / 2, h - 16);
    ctx.lineTo(x + step, h - 8);
    ctx.lineTo(x + step / 2, h);
    ctx.closePath();
    ctx.fillStyle = (x / step) % 2 === 0 ? '#8ec4c9' : '#c27e4b';
    ctx.fill();
  }

  // Deep teal-indigo calligraphic panel
  ctx.fillStyle = '#0d3b46';
  ctx.fillRect(16, 18, w - 32, h - 36);

  // Inner ivory hairline trim
  ctx.strokeStyle = 'rgba(238, 232, 214, 0.72)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 26, w - 48, h - 52);

  // Flowing Arabic inscription
  ctx.fillStyle = '#f2ead6';
  ctx.font = '700 48px Amiri, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText('نور على نور  ·  سلام وجمال  ·  إبداع وخط', w / 2, h / 2 + 4);

  // Flanking terracotta-gold floral rosette blooms
  const drawRosette = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#d4945a';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.28, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2ead6';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawRosette(68, h / 2, 16);
  drawRosette(w - 68, h / 2, 16);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Horizontal repeating terracotta-ochre & pale ice-turquoise circular rosette
 * frieze band (512x128) crowning the interior sanctuary walls.
 */
export function createWallRosetteFriezeTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm ivory carved plaster base
  ctx.fillStyle = '#ebe5dc';
  ctx.fillRect(0, 0, w, h);

  // Top & bottom subtle white moulding stripes
  ctx.fillStyle = '#fbf9f5';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);
  ctx.fillStyle = '#c5bdb0';
  ctx.fillRect(0, 10, w, 2);
  ctx.fillRect(0, h - 12, w, 2);

  const count = 4;
  const cell = w / count;
  for (let i = 0; i < count; i++) {
    const cx = i * cell + cell / 2;
    const cy = h / 2;
    const outerR = 46;

    // Subtle square cell divider
    ctx.strokeStyle = 'rgba(130, 118, 104, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(i * cell + 3, 14, cell - 6, h - 28);

    // Outer circular ring
    ctx.fillStyle = i % 2 === 0 ? '#be7c4e' : '#96c2c7';
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Inner white scalloped ring
    ctx.strokeStyle = '#f8f5ef';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 6, 0, Math.PI * 2);
    ctx.stroke();

    // 8-fold geometric rosette petals
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#f8f5ef';
    ctx.lineWidth = 2.2;
    for (let p = 0; p < 8; p++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(10, -24, 0, -37);
      ctx.quadraticCurveTo(-10, -24, 0, -10);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8f5ef';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Vertical carved terracotta rosette & pale ice-turquoise pilaster band (128x512)
 * framing major sanctuary wall bays cleanly without crowding the artwork zones.
 */
export function createWallPilasterTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Terracotta-and-ivory rosette main field
  ctx.fillStyle = '#ede6dc';
  ctx.fillRect(0, 0, w, h);

  // Flanking pale ice-turquoise carved plaster inner borders
  ctx.fillStyle = '#cfe5e8';
  ctx.fillRect(0, 0, 18, h);
  ctx.fillRect(w - 18, 0, 18, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 1.6;
  for (let y = 0; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(4, y + 12);
    ctx.lineTo(14, y + 4);
    ctx.lineTo(14, y + 20);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w - 4, y + 12);
    ctx.lineTo(w - 14, y + 4);
    ctx.lineTo(w - 14, y + 20);
    ctx.closePath();
    ctx.stroke();
  }

  // Stacked circular rosette tiles in center column
  const tiles = 4;
  const cellH = h / tiles;
  const cx = w / 2;
  for (let i = 0; i < tiles; i++) {
    const cy = i * cellH + cellH / 2;
    ctx.strokeStyle = 'rgba(130, 118, 104, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(21, i * cellH + 6, w - 42, cellH - 12);

    ctx.fillStyle = i % 2 === 0 ? '#be7c4e' : '#96c2c7';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f8f5ef';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    for (let p = 0; p < 8; p++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(0, -25);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8f5ef';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Procedural pale European spruce / larch glulam laminated timber texture (512x512).
 * Inspired by Cambridge Central Mosque's warm, sunlit curved timber tree-columns.
 */
export function createGlulamTimberTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm pale spruce base
  ctx.fillStyle = '#d8ad78';
  ctx.fillRect(0, 0, size, size);

  // Laminated longitudinal lamella strips with natural plank-to-plank variation
  const strips = 8;
  const stripW = size / strips;
  const tones = ['#d2a46d', '#dfb784', '#c9975e', '#e2bc8b', '#d5a871', '#dcb27d', '#cfa068', '#e4be8d'];
  for (let s = 0; s < strips; s++) {
    const x0 = s * stripW;
    ctx.fillStyle = tones[s % tones.length];
    ctx.fillRect(x0, 0, stripW, size);

    // Subtle organic longitudinal grain fibers
    for (let g = 0; g < 18; g++) {
      const gx = x0 + ((g + 0.5) / 18) * stripW;
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(130, 82, 34, 0.09)' : 'rgba(255, 236, 206, 0.09)';
      ctx.lineWidth = 0.8 + (g % 3) * 0.4;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= size; y += 32) {
        const wave = Math.sin(y * 0.015 + s * 2.1 + g * 0.6) * 2.2;
        ctx.lineTo(gx + wave, y);
      }
      ctx.stroke();
    }

    // Subtle lamella glue seam between strips
    ctx.fillStyle = 'rgba(112, 68, 28, 0.24)';
    ctx.fillRect(x0, 0, 1.4, size);
  }

  // Deterministic small spruce knots
  const knots = [
    [92, 130, 5, 11],
    [220, 310, 4, 9],
    [352, 85, 4.5, 10],
    [418, 390, 5.5, 12],
    [156, 440, 3.8, 8],
    [290, 210, 4.2, 9],
  ];
  for (const [kx, ky, rx, ry] of knots) {
    ctx.save();
    ctx.translate(kx, ky);
    ctx.fillStyle = 'rgba(118, 72, 32, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(136, 86, 40, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx + 3, ry + 5, 0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Deterministic grayscale longitudinal wood-grain bump map (256x256) so natural
 * daylight and golden hour graze realistically across the curved glulam ribs.
 */
export function createGlulamTimberBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const strips = 8;
  const stripW = size / strips;
  for (let s = 0; s < strips; s++) {
    const x0 = s * stripW;
    // Slight height offset at glue seams
    ctx.fillStyle = '#505050';
    ctx.fillRect(x0, 0, 1.5, size);

    for (let g = 0; g < 16; g++) {
      const gx = x0 + ((g + 0.5) / 16) * stripW;
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(65,65,65,0.45)' : 'rgba(195,195,195,0.38)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= size; y += 24) {
        ctx.lineTo(gx + Math.sin(y * 0.025 + s * 1.9 + g * 0.7) * 1.6, y);
      }
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Diagonal cross-hatched diamond carved stone bump map (256x256) inspired by
 * Sheikh Zayed Grand Mosque's minaret upper shafts and Riwaq arch spandrels.
 */
export function createDiamondStoneBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#929292';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 2.4;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  // Soft beveled highlight edges inside diamond cells
  ctx.strokeStyle = 'rgba(240, 240, 240, 0.55)';
  ctx.lineWidth = 1.2;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 2.5, 0);
    ctx.lineTo(i + size + 2.5, size);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 5);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Repeating arched clerestory window band texture (512x64) wrapped around the
 * cylindrical drum collar beneath each Sheikh Zayed–inspired onion dome.
 */
export function createDomeDrumWindowTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8f8f5';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal stone cornices
  ctx.fillStyle = '#e0e0da';
  ctx.fillRect(0, 0, w, 6);
  ctx.fillRect(0, h - 6, w, 6);

  const count = 16;
  const cell = w / count;
  for (let i = 0; i < count; i++) {
    const cx = i * cell + cell / 2;
    ctx.fillStyle = '#c8c8c0';
    ctx.beginPath();
    ctx.moveTo(cx - 8, h - 10);
    ctx.lineTo(cx - 8, 28);
    ctx.quadraticCurveTo(cx - 8, 12, cx, 10);
    ctx.quadraticCurveTo(cx + 8, 12, cx + 8, 28);
    ctx.lineTo(cx + 8, h - 10);
    ctx.closePath();
    ctx.fill();

    // Recessed darker arched niche shadow
    ctx.fillStyle = '#737982';
    ctx.beginPath();
    ctx.moveTo(cx - 5.5, h - 12);
    ctx.lineTo(cx - 5.5, 29);
    ctx.quadraticCurveTo(cx - 5.5, 16, cx, 14);
    ctx.quadraticCurveTo(cx + 5.5, 16, cx + 5.5, 29);
    ctx.lineTo(cx + 5.5, h - 12);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}


/**
 * Seamless white-dominant interior carved rosette stucco wall texture (512x512)
 * inspired by `inspo/mosquegrapher-uouvblwaQs4-unsplash.jpg`. Keeps walls luminous
 * white while embossing subtle alternating terracotta-ochre and pale ice-turquoise
 * 8-petal circular rosettes inside delicate geometric plaster grid frames.
 */
export function createMosqueInteriorTileWallTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Bright luminous warm-white stucco base
  ctx.fillStyle = '#faf8f5';
  ctx.fillRect(0, 0, size, size);

  const cells = 4;
  const step = size / cells;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step;
      const y = row * step;
      const cx = x + step / 2;
      const cy = y + step / 2;
      const isTerracotta = (row + col) % 2 === 0;

      // Delicate carved plaster square cell border
      ctx.strokeStyle = 'rgba(154, 140, 124, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, step - 8, step - 8);

      // Subtle inner corner diamond dots
      ctx.fillStyle = isTerracotta
        ? 'rgba(190, 124, 78, 0.24)'
        : 'rgba(130, 188, 196, 0.26)';
      for (const [dx, dy] of [
        [10, 10],
        [step - 10, 10],
        [10, step - 10],
        [step - 10, step - 10],
      ]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer circular rosette disc (subtle white-first saturation)
      ctx.fillStyle = isTerracotta
        ? 'rgba(190, 124, 78, 0.24)'
        : 'rgba(130, 188, 196, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.fill();

      // Inner sculpted white ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, Math.PI * 2);
      ctx.stroke();

      // 8-petal geometric rosette scrollwork
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 2.4;
      for (let p = 0; p < 8; p++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.quadraticCurveTo(10, -24, 0, -36);
        ctx.quadraticCurveTo(-10, -24, 0, -10);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(250, 248, 245, 0.95)';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Horizontal deep emerald-teal & terracotta-gold Arabic calligraphy side plaque
 * (512x128) echoing the side-wall plaque in `inspo/mosquegrapher-uouvblwaQs4-unsplash.jpg`.
 */
export function createSideWallCalligraphyPlaqueTexture(arabicText: string): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e4c4b';
  ctx.fillRect(0, 0, w, h);

  // Double terracotta-gold geometric frame
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = 'rgba(222, 165, 114, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#f8ecd0';
  ctx.font = '400 54px Amiri, "KFGQPC Uthmanic", serif';
  ctx.fillText(arabicText, w / 2, h / 2 + 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Sculpted white stepped dome ceiling cornice ring with pale ice-turquoise &
 * blush-ivory chevron frieze (`inspo/mosquegrapher-uouvblwaQs4-unsplash.jpg`).
 */
export function createDomeCofferRingTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f9f7f3';
  ctx.fillRect(0, 0, w, h);

  // Top & bottom crisp stepped white bands
  ctx.fillStyle = '#e5e0d8';
  ctx.fillRect(0, 14, w, 4);
  ctx.fillRect(0, h - 18, w, 4);

  // Subtle pale ice-turquoise & blush-ivory geometric chevron band
  const step = 64;
  for (let x = 0; x < w; x += step) {
    ctx.fillStyle = '#c9e3e7';
    ctx.beginPath();
    ctx.moveTo(x, h - 22);
    ctx.lineTo(x + step / 2, 24);
    ctx.lineTo(x + step, h - 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f1dfd0';
    ctx.beginPath();
    ctx.moveTo(x + 12, h - 22);
    ctx.lineTo(x + step / 2, 46);
    ctx.lineTo(x + step - 12, h - 22);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Woven deep-emerald & antique-gold pointed-arch Imam Mihrab prayer rug (256x512).
 */
export function createImamSajjadahTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d4746';
  ctx.fillRect(0, 0, w, h);

  // Double gold woven border
  ctx.strokeStyle = '#c9a148';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#e7cf96';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Subtle woven inner pointed-arch Mihrab niche facing Qibla (top = -Z)
  ctx.fillStyle = '#135c5a';
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(46, h - 46);
  ctx.lineTo(46, 155);
  ctx.quadraticCurveTo(46, 78, w / 2, 54);
  ctx.quadraticCurveTo(w - 46, 78, w - 46, 155);
  ctx.lineTo(w - 46, h - 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Central gold lantern rosette motif
  ctx.fillStyle = '#d4af37';
  ctx.beginPath();
  ctx.arc(w / 2, 138, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d4746';
  ctx.beginPath();
  ctx.arc(w / 2, 138, 10, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}


/**
 * Luminous Islamic Mashrabiya / Qamariya stained-glass pointed-arch window texture
 * (256x512): carved white-plaster frame, dark bronze mullions, 8-point geometric
 * star filigree, and sunlit sky-blue, turquoise, pearl, and amber-gold glass panes.
 */
export function createIslamicStainedWindowTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Luminous sky-to-turquoise radial stained-glass ground
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#9bd8f2');
  bg.addColorStop(0.32, '#d6f0f7');
  bg.addColorStop(0.68, '#9fd4da');
  bg.addColorStop(1, '#f4e3b8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle colored diamond stained-glass lattice grid
  const step = 42;
  for (let y = 0; y < h + step; y += step) {
    for (let x = 0; x < w + step; x += step) {
      const idx = (Math.floor(x / step) + Math.floor(y / step)) % 4;
      ctx.fillStyle =
        idx === 0
          ? 'rgba(116, 198, 224, 0.55)'
          : idx === 1
            ? 'rgba(244, 212, 134, 0.52)'
            : idx === 2
              ? 'rgba(255, 255, 255, 0.48)'
              : 'rgba(62, 152, 162, 0.42)';
      ctx.beginPath();
      ctx.moveTo(x, y - step / 2);
      ctx.lineTo(x + step / 2, y);
      ctx.lineTo(x, y + step / 2);
      ctx.lineTo(x - step / 2, y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(62, 54, 44, 0.72)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Ornate upper 8-point amber-gold & turquoise star medallion (Qamariya rosette)
  const cx = w / 2;
  const cy = 152;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#0e4c4b';
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 === 0 ? '#f6df98' : '#8ed6dc';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(12, -16);
    ctx.lineTo(0, 0);
    ctx.lineTo(-12, -16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#3b3328';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff5cf';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Horizontal carved transom bars & outer dark-bronze window frame
  ctx.fillStyle = '#3d342b';
  ctx.fillRect(0, 232, w, 10);
  ctx.fillRect(0, 372, w, 8);
  ctx.fillRect(w / 2 - 4, 232, 8, h - 232);

  ctx.strokeStyle = '#ebe6dc';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  ctx.strokeStyle = '#3d342b';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Shared helper to trace an N-pointed Islamic star polygon centered at (0, 0). */
function traceIslamicStarPath(
  ctx: CanvasRenderingContext2D,
  points: number,
  outerR: number,
  innerR: number,
  rotation = 0,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = rotation + (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** Draw an 8-pointed star pocket with inner carved golden rosette. */
function drawStarRosettePocket(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  isBump: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer carved golden strapwork halo
  traceIslamicStarPath(ctx, 8, r * 1.18, r * 0.84, Math.PI / 8);
  ctx.fillStyle = isBump ? '#dcdcdc' : '#e6b45a';
  ctx.fill();
  ctx.strokeStyle = isBump ? '#363636' : '#6c3812';
  ctx.lineWidth = r * 0.08;
  ctx.stroke();

  // Deep dark-mahogany / ebony star recess
  traceIslamicStarPath(ctx, 8, r * 0.94, r * 0.67, Math.PI / 8);
  ctx.fillStyle = isBump ? '#242424' : '#2d0c07';
  ctx.fill();
  ctx.strokeStyle = isBump ? '#e6e6e6' : '#f4cf7a';
  ctx.lineWidth = r * 0.06;
  ctx.stroke();

  // Inner radiant 8-petal golden carved rosette
  traceIslamicStarPath(ctx, 8, r * 0.62, r * 0.37, 0);
  ctx.fillStyle = isBump ? '#efefef' : '#e9b75b';
  ctx.fill();
  ctx.strokeStyle = isBump ? '#404040' : '#7b4316';
  ctx.lineWidth = r * 0.05;
  ctx.stroke();

  // Tiny sculpted inner octagonal boss
  traceIslamicStarPath(ctx, 8, r * 0.28, r * 0.19, Math.PI / 8);
  ctx.fillStyle = isBump ? '#ffffff' : '#f8dc91';
  ctx.fill();
  ctx.fillStyle = isBump ? '#505050' : '#8a4c18';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Shared geometric drawer for both diffuse royal cedar door & matching relief bump map. */
function paintRoyalMosqueGateCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBump: boolean,
): void {
  const s = w / 1024;

  // 1. Warm honey-gold carved cedar base (or mid-gray neutral bump base)
  if (isBump) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
  } else {
    const wood = ctx.createLinearGradient(0, 0, w, h);
    wood.addColorStop(0, '#eab964');
    wood.addColorStop(0.28, '#dda048');
    wood.addColorStop(0.58, '#cb8933');
    wood.addColorStop(1, '#b67326');
    ctx.fillStyle = wood;
    ctx.fillRect(0, 0, w, h);

    // Subtle sunlit vertical glow across center seam
    const sheen = ctx.createRadialGradient(w * 0.5, h * 0.34, 20 * s, w * 0.5, h * 0.4, 580 * s);
    sheen.addColorStop(0, 'rgba(255, 232, 168, 0.28)');
    sheen.addColorStop(0.55, 'rgba(255, 210, 128, 0.08)');
    sheen.addColorStop(1, 'rgba(92, 42, 12, 0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Fine vertical cedar wood micro-grain
    for (let i = 0; i < 128; i++) {
      const gx = (i / 128) * w;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 235, 185, 0.045)' : 'rgba(72, 34, 8, 0.045)';
      ctx.fillRect(gx, 0, 3 * s, h);
    }
  }

  // 2. Lower interlocking geometric strapwork & 8-pointed star grid (y = 735..1446)
  const gridTop = 736 * s;
  const gridBot = 1444 * s;
  const stepX = 166 * s;
  const stepY = 138 * s;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, gridTop, w, gridBot - gridTop);
  ctx.clip();

  // Subtle carved diagonal cedar background lattice
  for (let row = -1; row <= 6; row++) {
    for (let col = -1; col <= 7; col++) {
      const cx = (col + (row % 2 === 0 ? 0.5 : 0)) * stepX + 12 * s;
      const cy = gridTop + row * stepY + 46 * s;

      // Golden diamond strapwork connecting star cells
      ctx.strokeStyle = isBump ? '#3c3c3c' : '#6c3812';
      ctx.lineWidth = 10 * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy - stepY);
      ctx.lineTo(cx + stepX, cy);
      ctx.lineTo(cx, cy + stepY);
      ctx.lineTo(cx - stepX, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = isBump ? '#e0e0e0' : '#f7d581';
      ctx.lineWidth = 4.5 * s;
      ctx.stroke();

      // Delicate filigree cross-tile inside honey-gold cells
      if ((row + col) % 2 === 0) {
        traceIslamicStarPath(ctx, 8, 36 * s, 21 * s, 0);
        ctx.strokeStyle = isBump ? '#505050' : '#854918';
        ctx.lineWidth = 3 * s;
        ctx.stroke();
        ctx.fillStyle = isBump ? '#c8c8c8' : '#e8b85e';
        ctx.fill();
      }
    }
  }

  // Alternating dark-mahogany & gold 8-pointed star rosette pockets
  for (let row = 0; row <= 5; row++) {
    const isEvenRow = row % 2 === 0;
    const cols = isEvenRow ? [-0.02, 1, 2, 3, 4, 5, 6.02] : [0.5, 1.5, 2.5, 3.5, 4.5, 5.5];
    for (const colFrac of cols) {
      const cx = w * 0.5 + (colFrac - 3) * stepX;
      const cy = gridTop + row * stepY + 42 * s;
      // Alternating mahogany outer star & bright honey-gold rosette star rhythm
      if (Math.abs(cx - 28 * s) < 28 * s || Math.abs(cx - (w - 28 * s)) < 28 * s) {
        // Outer notched chevron half-star pockets
        ctx.save();
        ctx.translate(cx, cy);
        traceIslamicStarPath(ctx, 8, 54 * s, 32 * s, Math.PI / 8);
        ctx.fillStyle = isBump ? '#262626' : '#350e08';
        ctx.fill();
        ctx.strokeStyle = isBump ? '#e6e6e6' : '#f5d282';
        ctx.lineWidth = 5 * s;
        ctx.stroke();
        ctx.restore();
      } else {
        drawStarRosettePocket(ctx, cx, cy, 48 * s, isBump);
      }
    }
  }
  ctx.restore();

  // Horizontal divider molding separating lower star grid and upper sunburst
  ctx.fillStyle = isBump ? '#363636' : '#581f10';
  ctx.fillRect(0, gridTop - 10 * s, w, 14 * s);
  ctx.fillStyle = isBump ? '#ececec' : '#f7d88a';
  ctx.fillRect(0, gridTop - 6 * s, w, 5 * s);

  // 3. Upper Monumental 16-Pointed Radiant Shamsa Sunburst (cx = w/2, cy = 540 * s)
  const sunX = w * 0.5;
  const sunY = 532 * s;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, gridTop - 8 * s);
  ctx.clip();

  ctx.translate(sunX, sunY);

  // Outer carved filigree halo ring
  ctx.beginPath();
  ctx.arc(0, 0, 442 * s, 0, Math.PI * 2);
  ctx.fillStyle = isBump ? '#6e6e6e' : 'rgba(138, 76, 22, 0.24)';
  ctx.fill();

  // Subtle radial filigree stipple rays
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI * 2) / 64;
    ctx.strokeStyle = isBump
      ? i % 2 === 0 ? '#a8a8a8' : '#5a5a5a'
      : i % 2 === 0 ? 'rgba(255, 228, 154, 0.28)' : 'rgba(104, 48, 14, 0.16)';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 60 * s, Math.sin(a) * 60 * s);
    ctx.lineTo(Math.cos(a) * 455 * s, Math.sin(a) * 455 * s);
    ctx.stroke();
  }

  // Outer 16-pointed interlaced golden kite petals
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 16);

    ctx.beginPath();
    ctx.moveTo(0, -425 * s);
    ctx.lineTo(42 * s, -225 * s);
    ctx.lineTo(0, -140 * s);
    ctx.lineTo(-42 * s, -225 * s);
    ctx.closePath();
    ctx.fillStyle = isBump ? (i % 2 === 0 ? '#e4e4e4' : '#c4c4c4') : i % 2 === 0 ? '#f0c56c' : '#d89b3f';
    ctx.fill();
    ctx.strokeStyle = isBump ? '#323232' : '#733b11';
    ctx.lineWidth = 6 * s;
    ctx.stroke();

    // Inner bevel linework inside each kite petal
    ctx.beginPath();
    ctx.moveTo(0, -395 * s);
    ctx.lineTo(24 * s, -225 * s);
    ctx.lineTo(0, -168 * s);
    ctx.lineTo(-24 * s, -225 * s);
    ctx.closePath();
    ctx.strokeStyle = isBump ? '#f6f6f6' : '#fae09a';
    ctx.lineWidth = 3 * s;
    ctx.stroke();

    ctx.restore();
  }

  // Interlaced mid-ring 16-fold geometric strapwork star
  traceIslamicStarPath(ctx, 16, 265 * s, 178 * s, Math.PI / 16);
  ctx.fillStyle = isBump ? '#d4d4d4' : '#e4af52';
  ctx.fill();
  ctx.strokeStyle = isBump ? '#2e2e2e' : '#6c3610';
  ctx.lineWidth = 9 * s;
  ctx.stroke();
  ctx.strokeStyle = isBump ? '#f4f4f4' : '#fce49e';
  ctx.lineWidth = 4 * s;
  ctx.stroke();

  // Inner 16-pointed radiant Shamsa star core
  traceIslamicStarPath(ctx, 16, 172 * s, 98 * s, 0);
  ctx.fillStyle = isBump ? '#ededed' : '#f4cb70';
  ctx.fill();
  ctx.strokeStyle = isBump ? '#363636' : '#6b3711';
  ctx.lineWidth = 7 * s;
  ctx.stroke();

  // Center filigree boss rosette
  traceIslamicStarPath(ctx, 16, 92 * s, 54 * s, Math.PI / 16);
  ctx.fillStyle = isBump ? '#ffffff' : '#fbe096';
  ctx.fill();
  ctx.strokeStyle = isBump ? '#404040' : '#7b4114';
  ctx.lineWidth = 5 * s;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 32 * s, 0, Math.PI * 2);
  ctx.fillStyle = isBump ? '#303030' : '#43140b';
  ctx.fill();
  ctx.strokeStyle = isBump ? '#f4f4f4' : '#f5d27b';
  ctx.lineWidth = 5 * s;
  ctx.stroke();

  // Ring of 10 small dark-ebony & ivory 8-pointed accent medallions orbiting sunburst
  const orbitCount = 10;
  const orbitR = 300 * s;
  for (let i = 0; i < orbitCount; i++) {
    const a = (i * Math.PI * 2) / orbitCount + Math.PI / 10;
    const mx = Math.cos(a) * orbitR;
    const my = Math.sin(a) * orbitR;
    ctx.save();
    ctx.translate(mx, my);

    traceIslamicStarPath(ctx, 8, 36 * s, 25 * s, Math.PI / 8);
    ctx.fillStyle = isBump ? '#eaeaea' : '#f5ead2';
    ctx.fill();
    ctx.strokeStyle = isBump ? '#383838' : '#6e3a12';
    ctx.lineWidth = 4 * s;
    ctx.stroke();

    traceIslamicStarPath(ctx, 8, 26 * s, 16 * s, 0);
    ctx.fillStyle = isBump ? '#222222' : '#2b0b07';
    ctx.fill();

    ctx.fillStyle = isBump ? '#ffffff' : '#f6d584';
    ctx.beginPath();
    ctx.arc(0, 0, 7 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();

  // 4. Bottom Deep Reddish-Mahogany Plinth Band (y = 1446..1536)
  const plinthY = 1446 * s;
  if (isBump) {
    ctx.fillStyle = '#484848';
  } else {
    const plinthGrad = ctx.createLinearGradient(0, plinthY, 0, h);
    plinthGrad.addColorStop(0, '#5a1910');
    plinthGrad.addColorStop(0.55, '#46120b');
    plinthGrad.addColorStop(1, '#2f0a06');
    ctx.fillStyle = plinthGrad;
  }
  ctx.fillRect(0, plinthY, w, h - plinthY);

  // Double golden pinlines across plinth
  ctx.strokeStyle = isBump ? '#e8e8e8' : '#e6be6c';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, plinthY + 8 * s);
  ctx.lineTo(w, plinthY + 8 * s);
  ctx.moveTo(0, h - 14 * s);
  ctx.lineTo(w, h - 14 * s);
  ctx.stroke();

  // Repeating small gold diamond inlays & top rail nail-stud dots
  for (let x = 44 * s; x < w - 24 * s; x += 64 * s) {
    ctx.fillStyle = isBump ? '#f4f4f4' : '#f3cf7c';
    ctx.beginPath();
    ctx.arc(x, plinthY + 24 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x + 32 * s, plinthY + 56 * s);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = isBump ? '#dcdcdc' : '#d6a44e';
    ctx.fillRect(-10 * s, -10 * s, 20 * s, 20 * s);
    ctx.restore();
  }

  // 5. Crisp Vertical Outer Stile Borders & Center Meeting Seam (x = w/2)
  ctx.fillStyle = isBump ? '#444444' : '#4a150c';
  ctx.fillRect(0, 0, 26 * s, h);
  ctx.fillRect(w - 26 * s, 0, 26 * s, h);

  // Center meeting double mahogany-and-gold seam line
  ctx.fillStyle = isBump ? '#222222' : '#3d1008';
  ctx.fillRect(w * 0.5 - 8 * s, 0, 16 * s, h);
  ctx.fillStyle = isBump ? '#f4f4f4' : '#f1cc75';
  ctx.fillRect(w * 0.5 - 12 * s, 0, 3 * s, h);
  ctx.fillRect(w * 0.5 + 9 * s, 0, 3 * s, h);

  // Subtle brass bead dots flanking center meeting seam
  ctx.fillStyle = isBump ? '#ffffff' : '#f8dc94';
  for (let y = 64 * s; y < h - 30 * s; y += 44 * s) {
    ctx.beginPath();
    ctx.arc(w * 0.5 - 20 * s, y, 3.6 * s, 0, Math.PI * 2);
    ctx.arc(w * 0.5 + 20 * s, y, 3.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Royal Moroccan/Mamluk carved golden-cedar & deep-mahogany double-leaf mosque
 * gate texture (1024x1536): unified artwork where u ∈ [0, 0.5] maps to the Left
 * Leaf and u ∈ [0.5, 1.0] maps to the Right Leaf.
 */
export function createMosqueGateDoorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;
  paintRoyalMosqueGateCanvas(ctx, canvas.width, canvas.height, false);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** Matching grayscale carved relief bump map (512x768) for the royal mosque gates. */
export function createMosqueGateBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  paintRoyalMosqueGateCanvas(ctx, canvas.width, canvas.height, true);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Seamless pierced golden-wood Mashrabiya/Khatam star lattice texture for gate spandrels. */
export function createGateSpandrelLatticeTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep espresso / near-black shadow cavity behind pierced lattice
  ctx.fillStyle = '#140906';
  ctx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 4;
  const cellW = w / cols;
  const cellH = h / rows;

  // Interlocking golden strapwork connecting star cells
  ctx.lineCap = 'square';
  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const cx = (c + 0.5) * cellW;
      const cy = (r + 0.5) * cellH;

      // Diagonal diamond ribs
      ctx.strokeStyle = '#d9a44b';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.5);
      ctx.lineTo(cx + cellW * 0.5, cy);
      ctx.lineTo(cx, cy + cellH * 0.5);
      ctx.lineTo(cx - cellW * 0.5, cy);
      ctx.closePath();
      ctx.stroke();

      // Secondary highlight linework
      ctx.strokeStyle = '#f6d88c';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Orthogonal tie bars
      ctx.strokeStyle = '#c8923e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - cellW * 0.5, cy);
      ctx.lineTo(cx + cellW * 0.5, cy);
      ctx.moveTo(cx, cy - cellH * 0.5);
      ctx.lineTo(cx, cy + cellH * 0.5);
      ctx.stroke();

      // Crisp 8-pointed golden star frame with hollow dark center
      ctx.save();
      ctx.translate(cx, cy);
      traceIslamicStarPath(ctx, 8, cellW * 0.42, cellW * 0.25, Math.PI / 8);
      ctx.fillStyle = '#120705';
      ctx.fill();
      ctx.strokeStyle = '#e8ba62';
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = '#7d4a18';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
