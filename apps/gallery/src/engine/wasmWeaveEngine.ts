/**
 * Client-side HarfBuzz WASM outline-based Arabic–English weaving engine.
 * Ported from Khatt Studio's js/vector-engine.js so true calligraphic shaping,
 * detached Arabic dots/marks separation, and alternating over/under weaving run
 * 100% locally in the browser even when the Python FastAPI backend is offline.
 */

import type { ArtworkV1, HallId } from '../contracts/artwork';
import {
  applyKashida,
  type EnglishFontId,
  type InkStyle,
  type WatermarkStyle,
} from '../data/khattStudioData';
import type { WeaveResultPayload, WeaveRhythm } from '../repositories/artworkRepository';

export interface BrowserWeaveParams {
  arabicText: string;
  englishText: string;
  weavingStyle: string;
  designStyle: string;
  englishFont?: EnglishFontId;
  kashida?: number;
  inkStyle?: InkStyle;
  watermark?: WatermarkStyle;
  isSacred?: boolean;
  weaveGap: number;
  rhythm: WeaveRhythm;
  palette: ArtworkV1['palette'];
  hallId?: HallId;
}

interface FontSpec {
  file: string;
  weight: number;
  variable: boolean;
  script: 'Arab' | 'Latn';
  label: string;
}

const FONT_SPECS: Record<string, FontSpec> = {
  amiri: { file: 'Amiri-Bold.ttf', weight: 700, variable: false, script: 'Arab', label: 'Amiri Naskh' },
  montserrat: { file: 'Montserrat-VF.ttf', weight: 800, variable: true, script: 'Latn', label: 'Montserrat' },
  'bebas-neue': { file: 'BebasNeue-Regular.ttf', weight: 400, variable: false, script: 'Latn', label: 'Bebas Neue' },
  'playfair-display': { file: 'PlayfairDisplay-VF.ttf', weight: 900, variable: true, script: 'Latn', label: 'Playfair Display' },
};

interface GlyphCommand {
  type: 'M' | 'L' | 'Q' | 'C' | 'Z';
  values: number[];
}

interface GlyphContours {
  body: string;
  marks: string;
  bodyContours: GlyphCommand[][];
}

interface ShapedGlyph {
  id: number;
  x: number;
  y: number;
  advanceX: number;
  contours: GlyphContours;
  extents: { xBearing: number; yBearing: number; width: number; height: number } | null;
}

interface ShapedRun {
  width: number;
  upem: number;
  glyphs: ShapedGlyph[];
  extents: { ascender: number; descender: number };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HbModule = any;

interface LoadedFontRecord {
  blob: unknown;
  face: HbModule;
  font: HbModule;
  upem: number;
  spec: FontSpec;
  extents: { ascender: number; descender: number };
}

let hbPromise: Promise<HbModule> | null = null;
const fontPromises = new Map<string, Promise<LoadedFontRecord>>();
const loadedFonts = new Map<string, LoadedFontRecord>();
const outlineCache = new Map<string, GlyphContours>();

function getAssetBase(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return base.endsWith('/') ? base : `${base}/`;
}

async function ensureHarfBuzz(): Promise<HbModule> {
  if (!hbPromise) {
    const url = `${getAssetBase()}vendor/harfbuzzjs/index.mjs`;
    hbPromise = import(/* @vite-ignore */ url);
  }
  return hbPromise;
}

async function ensureFont(key: string): Promise<LoadedFontRecord> {
  const existing = loadedFonts.get(key);
  if (existing) return existing;
  const inflight = fontPromises.get(key);
  if (inflight) return inflight;

  const spec = FONT_SPECS[key] ?? FONT_SPECS.montserrat;
  const promise = (async () => {
    const hb = await ensureHarfBuzz();
    const res = await fetch(`${getAssetBase()}fonts/${spec.file}`);
    if (!res.ok) throw new Error(`Failed to fetch font ${spec.file}: ${res.status}`);
    const bytes = await res.arrayBuffer();
    const blob = new hb.Blob(bytes);
    const face = new hb.Face(blob);
    const font = new hb.Font(face);
    font.setScale(face.upem, face.upem);
    if (spec.variable) {
      font.setVariations([hb.Variation.fromString(`wght=${spec.weight}`)]);
    }
    const record: LoadedFontRecord = {
      blob,
      face,
      font,
      upem: face.upem,
      spec,
      extents: font.hExtents(),
    };
    loadedFonts.set(key, record);
    return record;
  })().finally(() => fontPromises.delete(key));

  fontPromises.set(key, promise);
  return promise;
}

function pathData(commands: GlyphCommand[]): string {
  return commands
    .map((c) => `${c.type}${c.values.length ? c.values.join(' ') : ''}`)
    .join('');
}

function measureContour(commands: GlyphCommand[]) {
  const points: [number, number][] = [];
  let current: [number, number] = [0, 0];
  let start: [number, number] = [0, 0];
  const steps = 10;
  for (const command of commands) {
    const v = command.values;
    if (command.type === 'M') {
      current = [v[0], v[1]];
      start = current;
      points.push(current);
    } else if (command.type === 'L') {
      current = [v[0], v[1]];
      points.push(current);
    } else if (command.type === 'Q') {
      const from = current;
      const control: [number, number] = [v[0], v[1]];
      const to: [number, number] = [v[2], v[3]];
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        const mt = 1 - t;
        points.push([
          mt * mt * from[0] + 2 * mt * t * control[0] + t * t * to[0],
          mt * mt * from[1] + 2 * mt * t * control[1] + t * t * to[1],
        ]);
      }
      current = to;
    } else if (command.type === 'C') {
      const from = current;
      const c1: [number, number] = [v[0], v[1]];
      const c2: [number, number] = [v[2], v[3]];
      const to: [number, number] = [v[4], v[5]];
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        const mt = 1 - t;
        points.push([
          mt ** 3 * from[0] + 3 * mt ** 2 * t * c1[0] + 3 * mt * t ** 2 * c2[0] + t ** 3 * to[0],
          mt ** 3 * from[1] + 3 * mt ** 2 * t * c1[1] + 3 * mt * t ** 2 * c2[1] + t ** 3 * to[1],
        ]);
      }
      current = to;
    } else if (command.type === 'Z') {
      current = start;
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let signedArea = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    minX = Math.min(minX, a[0]);
    maxX = Math.max(maxX, a[0]);
    minY = Math.min(minY, a[1]);
    maxY = Math.max(maxY, a[1]);
    signedArea += a[0] * b[1] - b[0] * a[1];
  }
  const width = points.length ? maxX - minX : 0;
  const height = points.length ? maxY - minY : 0;
  return { width, height, bboxArea: width * height, areaSign: Math.sign(signedArea) };
}

function getContourParts(
  hb: HbModule,
  record: LoadedFontRecord,
  glyphId: number,
  extractDetachedMarks: boolean,
): GlyphContours {
  const cacheKey = `${record.spec.file}:${glyphId}`;
  const cached = outlineCache.get(cacheKey);
  if (cached) return cached;

  const commands: GlyphCommand[] = record.font.glyphToJson(glyphId);
  const contours: GlyphCommand[][] = [];
  let contour: GlyphCommand[] = [];
  for (const cmd of commands) {
    if (cmd.type === 'M' && contour.length) {
      contours.push(contour);
      contour = [];
    }
    contour.push(cmd);
  }
  if (contour.length) contours.push(contour);

  const isMarkGlyph = record.face.getGlyphClass(glyphId) === hb.GlyphClass.MARK;
  const metrics = contours.map(measureContour);
  const mainSign = metrics.reduce(
    (best, m) => (m.bboxArea > best.bboxArea ? m : best),
    { bboxArea: 0, areaSign: 0 },
  ).areaSign;

  const bodyContours: GlyphCommand[][] = [];
  const markContours: GlyphCommand[][] = [];
  for (let i = 0; i < contours.length; i++) {
    const part = contours[i];
    const m = metrics[i];
    const isDetachedDot =
      extractDetachedMarks &&
      !isMarkGlyph &&
      mainSign !== 0 &&
      m.areaSign !== 0 &&
      m.width < record.upem * 0.34 &&
      m.height < record.upem * 0.34 &&
      m.bboxArea < record.upem * record.upem * 0.075 &&
      m.areaSign === mainSign;
    if (isMarkGlyph || isDetachedDot) markContours.push(part);
    else bodyContours.push(part);
  }

  const result: GlyphContours = {
    body: pathData(bodyContours.flat()),
    marks: pathData(markContours.flat()),
    bodyContours,
  };
  if (!isMarkGlyph && !result.body) {
    result.body = pathData(commands);
    result.bodyContours = [commands];
  }
  outlineCache.set(cacheKey, result);
  return result;
}

function shapeTextRun(
  hb: HbModule,
  record: LoadedFontRecord,
  text: string,
  direction: 'rtl' | 'ltr',
): ShapedRun {
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.setDirection(direction === 'rtl' ? hb.Direction.RTL : hb.Direction.LTR);
  buffer.setScript(direction === 'rtl' ? 'Arab' : 'Latn');
  buffer.setLanguage(direction === 'rtl' ? 'ar' : 'en');
  buffer.guessSegmentProperties();
  hb.shape(record.font, buffer);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const infos: any[] = buffer.getGlyphInfosAndPositions();
  let penX = 0;
  let penY = 0;
  const raw: ShapedGlyph[] = infos.map((info) => {
    const glyph: ShapedGlyph = {
      id: info.codepoint,
      x: penX + info.xOffset,
      y: penY + info.yOffset,
      advanceX: info.xAdvance,
      contours: getContourParts(hb, record, info.codepoint, direction === 'rtl'),
      extents: record.font.glyphExtents(info.codepoint),
    };
    penX += info.xAdvance;
    penY += info.yAdvance;
    return glyph;
  });
  buffer.destroy?.();

  const minAdvance = Math.min(0, penX);
  const width = Math.abs(penX);
  const glyphs = raw.map((g) => ({ ...g, x: g.x - minAdvance }));
  return { width, upem: record.upem, glyphs, extents: record.extents };
}

function runBounds(run: ShapedRun) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const g of run.glyphs) {
    const ext = g.extents;
    if (!ext) continue;
    const x0 = g.x + ext.xBearing;
    const x1 = x0 + ext.width;
    const y0 = g.y + ext.yBearing;
    const y1 = y0 + ext.height;
    minX = Math.min(minX, x0, x1);
    maxX = Math.max(maxX, x0, x1);
    minY = Math.min(minY, y0, y1);
    maxY = Math.max(maxY, y0, y1);
  }
  if (!Number.isFinite(minY)) {
    return {
      minX: 0,
      maxX: run.width,
      minY: run.extents.descender,
      maxY: run.extents.ascender,
      centerY: (run.extents.ascender + run.extents.descender) / 2,
    };
  }
  return { minX, minY, maxX, maxY, centerY: (minY + maxY) / 2 };
}

function svgGlyphGroup(
  run: ShapedRun,
  originX: number,
  baselineY: number,
  scaleX: number,
  scaleY: number,
  layer: 'body' | 'marks',
): string {
  const paths = run.glyphs
    .map((g) => {
      const d = layer === 'marks' ? g.contours.marks : g.contours.body;
      if (!d) return '';
      return `<path d="${d}" transform="translate(${g.x} ${g.y})"/>`;
    })
    .join('');
  if (!paths) return '';
  return `<g transform="translate(${originX.toFixed(2)} ${baselineY.toFixed(2)}) scale(${scaleX.toFixed(6)} ${(-scaleY).toFixed(6)})">${paths}</g>`;
}

function hexLuminance(hex: string): number {
  let clean = (hex || '#ffffff').trim().replace(/^#/, '');
  if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
  if (clean.length !== 6) return 1;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function inkDefsAndFill(inkStyle: InkStyle | undefined, arabicFill: string): [string, string] {
  let stops = '';
  if (inkStyle === 'gold-leaf') {
    stops =
      '<stop offset="0%" stop-color="#F5DF89"/><stop offset="28%" stop-color="#C8922A"/>' +
      '<stop offset="52%" stop-color="#7B520E"/><stop offset="76%" stop-color="#E4BE55"/><stop offset="100%" stop-color="#986917"/>';
  } else if (inkStyle === 'rose-gold') {
    stops =
      '<stop offset="0%" stop-color="#F7D2C8"/><stop offset="30%" stop-color="#D58C7D"/>' +
      '<stop offset="56%" stop-color="#8D4942"/><stop offset="80%" stop-color="#ECC0B4"/><stop offset="100%" stop-color="#A65B52"/>';
  } else if (inkStyle === 'silver-foil') {
    stops =
      '<stop offset="0%" stop-color="#F8FAFC"/><stop offset="28%" stop-color="#CBD5E1"/>' +
      '<stop offset="52%" stop-color="#64748B"/><stop offset="76%" stop-color="#E2E8F0"/><stop offset="100%" stop-color="#94A3B8"/>';
  } else {
    return ['', arabicFill];
  }
  return [
    `<linearGradient id="arabic-ink-grad" x1="15%" y1="10%" x2="85%" y2="90%">${stops}</linearGradient>`,
    'url(#arabic-ink-grad)',
  ];
}

function watermarkDefsAndRect(watermark: WatermarkStyle | undefined, background: string): [string, string] {
  if (!watermark || watermark === 'none') return ['', ''];
  const isLight = hexLuminance(background) > 0.55;
  const stroke = isLight ? 'rgba(15,23,42,0.055)' : 'rgba(255,255,255,0.075)';
  const fillDot = isLight ? 'rgba(15,23,42,0.04)' : 'rgba(255,255,255,0.055)';
  let tileBody = '';
  if (watermark === 'arabesque') {
    tileBody =
      `<polygon points="70,31 76,54 98,42 86,64 109,70 86,76 98,98 76,86 70,109 64,86 42,98 54,76 31,70 54,64 42,42 64,54" fill="none" stroke="${stroke}" stroke-width="1.4"/>` +
      `<circle cx="70" cy="70" r="8" fill="none" stroke="${stroke}" stroke-width="1.2"/>`;
  } else if (watermark === 'islamic') {
    tileBody =
      `<rect x="42" y="42" width="56" height="56" fill="none" stroke="${stroke}" stroke-width="1.4"/>` +
      `<rect x="42" y="42" width="56" height="56" transform="rotate(45 70 70)" fill="none" stroke="${stroke}" stroke-width="1.4"/>` +
      `<circle cx="70" cy="70" r="56" fill="none" stroke="${stroke}" stroke-width="1.1"/>`;
  } else if (watermark === 'starfield') {
    tileBody =
      `<path d="M70,46 L73,67 L94,70 L73,73 L70,94 L67,73 L46,70 L67,67 Z" fill="none" stroke="${stroke}" stroke-width="1.3"/>` +
      `<circle cx="70" cy="70" r="2.2" fill="${fillDot}"/>` +
      `<path d="M0,0 L2,10 L12,12 M140,0 L138,10 L128,12 M0,140 L2,130 L12,128 M140,140 L138,130 L128,128" fill="none" stroke="${stroke}" stroke-width="1"/>`;
  } else {
    return ['', ''];
  }
  return [
    `<pattern id="bg-watermark" width="140" height="140" patternUnits="userSpaceOnUse">${tileBody}</pattern>`,
    '<rect width="1000" height="1000" fill="url(#bg-watermark)"/>',
  ];
}

function geometricFrameSvg(weavingStyle: string, accent: string): string {
  const key = weavingStyle.toLowerCase().trim();
  if (key === 'none' || key.includes('clean') || key === 'wallpaper') return '';
  if (key.includes('mihrab')) {
    return (
      `<g fill="none" stroke="${accent}" stroke-linejoin="round">` +
      `<path d="M75,925 L75,390 Q75,180 500,72 Q925,180 925,390 L925,925 Z" stroke-width="2.4" opacity="0.34"/>` +
      `<path d="M98,902 L98,398 Q98,204 500,100 Q902,204 902,398 L902,902 Z" stroke-width="1.4" opacity="0.2"/>` +
      `<polygon points="500,56 510,72 500,88 490,72" fill="${accent}" stroke="none" opacity="0.34"/>` +
      `</g>`
    );
  }
  if (key.includes('hairline')) {
    return (
      `<g fill="none" stroke="${accent}">` +
      `<rect x="65" y="65" width="870" height="870" stroke-width="2.2" opacity="0.3"/>` +
      `<rect x="85" y="85" width="830" height="830" stroke-width="1.3" opacity="0.18"/>` +
      `<polygon points="65,55 75,65 65,75 55,65" fill="${accent}" stroke="none" opacity="0.32"/>` +
      `<polygon points="935,55 945,65 935,75 925,65" fill="${accent}" stroke="none" opacity="0.32"/>` +
      `<polygon points="65,925 75,935 65,945 55,935" fill="${accent}" stroke="none" opacity="0.32"/>` +
      `<polygon points="935,925 945,935 935,945 925,935" fill="${accent}" stroke="none" opacity="0.32"/>` +
      `</g>`
    );
  }
  if (key.includes('kufic')) {
    return `<g stroke="${accent}" stroke-width="2.5" fill="none" opacity="0.34"><polygon points="500,115 885,500 500,885 115,500"/><rect x="235" y="235" width="530" height="530"/></g>`;
  }
  if (key.includes('concentric')) {
    return `<g stroke="${accent}" stroke-width="2.5" fill="none" opacity="0.38"><circle cx="500" cy="500" r="375"/><circle cx="500" cy="500" r="300" stroke-width="1.4"/></g>`;
  }
  if (key.includes('horizon')) {
    return `<g stroke="${accent}" stroke-width="2.6" fill="none" opacity="0.38"><line x1="110" y1="500" x2="890" y2="500"/><circle cx="500" cy="500" r="335" stroke-width="1.5"/></g>`;
  }
  if (key.includes('astrolabe')) {
    return `<g stroke="${accent}" stroke-width="2" fill="none" opacity="0.38"><circle cx="500" cy="500" r="375"/><circle cx="500" cy="500" r="265"/><line x1="125" y1="500" x2="875" y2="500"/><line x1="500" y1="125" x2="500" y2="875"/></g>`;
  }
  return `<g stroke="${accent}" stroke-width="2.2" fill="none" opacity="0.34"><rect x="195" y="195" width="610" height="610"/><rect x="195" y="195" width="610" height="610" transform="rotate(45 500 500)"/><circle cx="500" cy="500" r="365"/></g>`;
}

function drawRunCanvas(
  ctx: CanvasRenderingContext2D,
  run: ShapedRun,
  originX: number,
  baselineY: number,
  scaleX: number,
  scaleY: number,
  fill: string,
  layer: 'body' | 'marks',
) {
  ctx.save();
  ctx.translate(originX, baselineY);
  ctx.scale(scaleX, -scaleY);
  ctx.fillStyle = fill;
  for (const g of run.glyphs) {
    const d = layer === 'marks' ? g.contours.marks : g.contours.body;
    if (!d) continue;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.fill(new Path2D(d));
    ctx.restore();
  }
  ctx.restore();
}

interface CrossingBox {
  centerX: number;
  centerY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  letterRun: ShapedRun;
  letterX: number;
}

/**
 * Generates a real HarfBuzz-shaped, detached-dot, over/under interwoven SVG
 * entirely in the browser. Returns null only if WASM/canvas is unavailable.
 */
export async function weaveInBrowser(
  params: BrowserWeaveParams,
): Promise<WeaveResultPayload | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  try {
    const enKey = params.englishFont ?? 'montserrat';
    const [hb, arRecord, enRecord] = await Promise.all([
      ensureHarfBuzz(),
      ensureFont('amiri'),
      ensureFont(enKey),
    ]);

    const enClean = params.englishText.trim().toUpperCase() || 'NOOR';
    const arRaw = params.arabicText.trim() || 'نور';
    const arShapedText = applyKashida(arRaw, params.kashida ?? 0, params.isSacred ?? false);

    const arRun = shapeTextRun(hb, arRecord, arShapedText, 'rtl');
    const enFullRun = shapeTextRun(hb, enRecord, enClean, 'ltr');

    // Individual English letters for per-letter crossing detection
    const chars = Array.from(enClean);
    const letterRuns = chars.map((ch) => ({
      ch,
      isSpace: /^\s+$/.test(ch),
      run: shapeTextRun(hb, enRecord, ch, 'ltr'),
    }));

    const W = 1000;
    const H = 1000;
    const cx = 500;
    const cy = 500;

    // Fit English full run to 720px wide, max 190px tall
    const enBounds = runBounds(enFullRun);
    const enNatW = Math.max(1, enFullRun.width);
    const enNatH = Math.max(1, enBounds.maxY - enBounds.minY);
    const enScale = Math.min(720 / enNatW, 190 / enNatH);
    const enBaseline = cy + 20 + enBounds.centerY * enScale;

    // Position individual letters across the fitted English width with light tracking
    const tracking = enScale * enRecord.upem * 0.03;
    const totalLetterW =
      letterRuns.reduce((sum, l) => sum + (l.isSpace ? enRecord.upem * 0.25 : l.run.width) * enScale, 0) +
      Math.max(0, letterRuns.length - 1) * tracking;
    let cursorX = cx - totalLetterW / 2;
    const placedLetters = letterRuns
      .map((l) => {
        const w = (l.isSpace ? enRecord.upem * 0.25 : l.run.width) * enScale;
        const x = cursorX;
        cursorX += w + tracking;
        return { ...l, x, w };
      })
      .filter((l) => !l.isSpace);

    // Fit Arabic run to 700px wide, max 320px tall
    const arBounds = runBounds(arRun);
    const arNatW = Math.max(1, arRun.width);
    const arNatH = Math.max(1, arBounds.maxY - arBounds.minY);
    const arScale = Math.min(700 / arNatW, 320 / arNatH);
    const arX = cx - (arRun.width * arScale) / 2;
    const arBaseline = cy - 16 + arBounds.centerY * arScale;

    // Detect real crossing zones via offscreen canvas mask comparison
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = W;
    maskCanvas.height = H;
    const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    if (!mCtx) return null;

    drawRunCanvas(mCtx, arRun, arX, arBaseline, arScale, arScale, '#fff', 'body');
    const arPixels = mCtx.getImageData(0, 0, W, H).data;

    const crossings: CrossingBox[] = [];
    for (const letter of placedLetters) {
      mCtx.clearRect(0, 0, W, H);
      drawRunCanvas(mCtx, letter.run, letter.x, enBaseline, enScale, enScale, '#fff', 'body');
      const left = Math.max(0, Math.floor(letter.x - 10));
      const right = Math.min(W, Math.ceil(letter.x + letter.w + 10));
      const top = Math.max(0, Math.floor(cy - 220));
      const bottom = Math.min(H, Math.ceil(cy + 240));
      const cw = right - left;
      const ch = bottom - top;
      if (cw <= 0 || ch <= 0) continue;

      const enPixels = mCtx.getImageData(left, top, cw, ch).data;
      const overlap = new Uint8Array(cw * ch);
      let count = 0;
      for (let row = 0; row < ch; row++) {
        const gRow = (top + row) * W;
        const lRow = row * cw;
        for (let col = 0; col < cw; col++) {
          const ga = (gRow + left + col) * 4 + 3;
          const la = (lRow + col) * 4 + 3;
          if (arPixels[ga] > 80 && enPixels[la] > 80) {
            overlap[lRow + col] = 1;
            count++;
          }
        }
      }
      if (count < 24) continue;

      // Connected components inside this letter
      const visited = new Uint8Array(cw * ch);
      for (let start = 0; start < overlap.length; start++) {
        if (!overlap[start] || visited[start]) continue;
        const stack = [start];
        visited[start] = 1;
        let minX = cw;
        let maxX = 0;
        let minY = ch;
        let maxY = 0;
        let area = 0;
        let sx = 0;
        let sy = 0;
        while (stack.length) {
          const p = stack.pop()!;
          const px = p % cw;
          const py = Math.floor(p / cw);
          area++;
          sx += px;
          sy += py;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          const nbs = [
            px > 0 ? p - 1 : -1,
            px + 1 < cw ? p + 1 : -1,
            py > 0 ? p - cw : -1,
            py + 1 < ch ? p + cw : -1,
          ];
          for (const n of nbs) {
            if (n >= 0 && overlap[n] && !visited[n]) {
              visited[n] = 1;
              stack.push(n);
            }
          }
        }
        if (area < 36) continue;
        crossings.push({
          centerX: left + sx / area,
          centerY: top + sy / area,
          x: left + minX,
          y: top + minY,
          width: maxX - minX + 1,
          height: maxY - minY + 1,
          letterRun: letter.run,
          letterX: letter.x,
        });
      }
    }

    // Sort RTL for alternating calligraphic weave
    crossings.sort((a, b) => b.centerX - a.centerX || a.centerY - b.centerY);

    const isFront = (idx: number) => {
      if (params.rhythm === 'arabic-over') return true;
      if (params.rhythm === 'english-over') return false;
      return idx % 2 === 0;
    };

    const frontCrossings = crossings.filter((_, i) => isFront(i));
    const backCrossings = crossings.filter((_, i) => !isFront(i));
    const pad = Math.max(4, params.weaveGap * 1.1);

    const arBodyGroup = svgGlyphGroup(arRun, arX, arBaseline, arScale, arScale, 'body');
    const arMarksGroup = svgGlyphGroup(arRun, arX, arBaseline, arScale, arScale, 'marks');
    const enPaths = placedLetters
      .map((l) => svgGlyphGroup(l.run, l.x, enBaseline, enScale, enScale, 'body'))
      .join('');

    const frontDefs = frontCrossings
      .map((c, i) => {
        const lClip = svgGlyphGroup(c.letterRun, c.letterX, enBaseline, enScale, enScale, 'body');
        const rect = `<rect x="${(c.x - 2).toFixed(1)}" y="${(c.y - 2).toFixed(1)}" width="${(c.width + 4).toFixed(1)}" height="${(c.height + 4).toFixed(1)}"/>`;
        const hRect = `<rect x="${(c.x - pad).toFixed(1)}" y="${(c.y - pad).toFixed(1)}" width="${(c.width + pad * 2).toFixed(1)}" height="${(c.height + pad * 2).toFixed(1)}"/>`;
        return `<clipPath id="wfl-${i}" clipPathUnits="userSpaceOnUse">${lClip}</clipPath><clipPath id="wfw-${i}" clipPathUnits="userSpaceOnUse">${rect}</clipPath><clipPath id="wfkw-${i}" clipPathUnits="userSpaceOnUse">${hRect}</clipPath>`;
      })
      .join('');

    const backDefs = backCrossings
      .map(
        (c, i) =>
          `<clipPath id="wbw-${i}" clipPathUnits="userSpaceOnUse"><rect x="${(c.x - pad).toFixed(1)}" y="${(c.y - pad).toFixed(1)}" width="${(c.width + pad * 2).toFixed(1)}" height="${(c.height + pad * 2).toFixed(1)}"/></clipPath>`,
      )
      .join('');

    const backCutouts = backCrossings
      .map((c, i) => {
        const strokeW = (params.weaveGap * 2.0) / Math.max(0.001, enScale);
        const lPaths = svgGlyphGroup(c.letterRun, c.letterX, enBaseline, enScale, enScale, 'body');
        return `<g clip-path="url(#wbw-${i})" fill="black" stroke="black" stroke-width="${strokeW.toFixed(1)}" stroke-linejoin="round">${lPaths}</g>`;
      })
      .join('');

    const underpassMask = `<mask id="arabic-underpass-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" style="mask-type:luminance"><rect width="${W}" height="${H}" fill="white"/>${backCutouts}</mask>`;

    const keylineStrokeW = (params.weaveGap * 1.9) / Math.max(0.001, arScale);
    const frontKeyline = frontCrossings
      .map((_, i) => `<g clip-path="url(#wfl-${i})"><g clip-path="url(#wfkw-${i})">${arBodyGroup}</g></g>`)
      .join('');
    const frontArabic = frontCrossings
      .map((_, i) => `<g clip-path="url(#wfl-${i})"><g clip-path="url(#wfw-${i})">${arBodyGroup}</g></g>`)
      .join('');

    const [inkDef, resolvedArFill] = inkDefsAndFill(params.inkStyle, params.palette.arabicFill);
    const [wmDef, wmRect] = watermarkDefsAndRect(params.watermark, params.palette.background);

    const frame = geometricFrameSvg(params.weavingStyle, params.palette.accent ?? params.palette.arabicFill);
    const marksLayer = arMarksGroup
      ? `<g id="arabic-dots-and-marks" fill="${resolvedArFill}">${arMarksGroup}</g>`
      : '';

    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
      `<defs>${inkDef}${wmDef}${frontDefs}${backDefs}${underpassMask}</defs>` +
      `<g id="background-layer"><rect width="${W}" height="${H}" fill="${params.palette.background}"/>${wmRect}</g>` +
      `<g id="geometry-layer">${frame}</g>` +
      `<g id="arabic-strokes" fill="${resolvedArFill}" mask="url(#arabic-underpass-mask)">${arBodyGroup}</g>` +
      `<g id="english-letterforms" fill="${params.palette.englishFill}">${enPaths}</g>` +
      `<g id="arabic-front-keyline" fill="none" stroke="${params.palette.background}" stroke-width="${keylineStrokeW.toFixed(1)}" stroke-linejoin="round">${frontKeyline}</g>` +
      `<g id="arabic-front-layer" fill="${resolvedArFill}">${frontArabic}</g>` +
      marksLayer +
      `</svg>`;

    const now = new Date();
    const slug = `${enClean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const artwork: ArtworkV1 = {
      contractVersion: '1.0',
      id: `art_wasm_${Date.now()}`,
      slug,
      hallId: params.hallId ?? 'entrance',
      collection: 'Visitor Creations',
      title: { en: params.englishText.trim(), ar: arRaw },
      sourceText: { en: enClean, ar: arRaw },
      designStyle: params.designStyle,
      styleId: params.weavingStyle.toLowerCase().replace(/\s+/g, '-'),
      weavingStyle: params.weavingStyle,
      weavingExplanation: `Shaped live in browser via HarfBuzz WASM across ${crossings.length} geometric crossings (${params.rhythm}, ${params.weaveGap.toFixed(1)}px gap). Detached Arabic dots are protected on top.`,
      category: 'Personal Names',
      creator: { name: 'Khatt WASM Studio', origin: 'Browser Vector Engine' },
      dimensions: { width: W, height: H, aspectRatio: 1 },
      svg,
      palette: params.palette,
      curatorialNote: `Personal Arabic–English interwoven artwork pairing "${params.englishText.trim()}" with "${arRaw}" using HarfBuzz WASM outline weaving.`,
      metadata: {
        medium: 'Browser Interwoven Vector (HarfBuzz WASM)',
        script: `Amiri Naskh / ${enRecord.spec.label}`,
        year: now.getFullYear().toString(),
        dimensionsCm: '130 × 130 cm',
        provenance: 'Created in KhattVirtualGallery Studio (HarfBuzz WASM)',
      },
      createdAt: now.toISOString(),
    };

    return {
      artwork,
      stats: {
        engine: 'harfbuzz-wasm',
        arabicGlyphCount: arRun.glyphs.length,
        englishGlyphCount: enFullRun.glyphs.length,
        intersectionCount: crossings.length,
        rawIntersectionArea: crossings.length,
        wovenIntersectionArea: 0,
        weaveGap: params.weaveGap,
        rhythm: params.rhythm,
      },
    };
  } catch (err) {
    console.warn('HarfBuzz WASM weaving unavailable; using fallback preview.', err);
    return null;
  }
}
