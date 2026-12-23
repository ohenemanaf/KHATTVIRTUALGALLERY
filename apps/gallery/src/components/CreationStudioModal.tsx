import { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Download, Frame, Lock, Search, Sparkles, X } from 'lucide-react';
import type { ArtworkV1, HallId, StudioInspiration } from '../contracts/artwork';
import {
  DEVICE_ORDER,
  DEVICE_PRESETS,
  ENGLISH_FONTS,
  INK_STYLE_OPTIONS,
  KHATT_PALETTES,
  NAMES99,
  PHRASES,
  QUICK_PRESETS,
  STUDIO_STYLE_PRESETS,
  VERSES,
  WATERMARK_OPTIONS,
  analyzeNameInput,
  applyKashida,
  getHijriDateLabel,
  toArtworkPalette,
  type DeviceId,
  type EnglishFontId,
  type ExportFormat,
  type InkStyle,
  type StudioStylePreset,
  type WatermarkStyle,
} from '../data/khattStudioData';
import { weaveInBrowser } from '../engine/wasmWeaveEngine';
import {
  artworkRepository,
  type WeaveResultPayload,
  type WeaveRhythm,
} from '../repositories/artworkRepository';
import { exportWallpaper } from '../utils/wallpaperExport';

interface CreationStudioModalProps {
  inspiration: StudioInspiration;
  editingArtwork?: ArtworkV1 | null;
  onClose: () => void;
  onExhibitArtwork: (artwork: ArtworkV1) => void;
}

type LibraryTab = 'custom' | 'quick' | 'names99' | 'verses' | 'phrases';

const LIBRARY_TABS: { id: LibraryTab; label: string }[] = [
  { id: 'custom', label: 'Custom' },
  { id: 'quick', label: 'Quick' },
  { id: 'names99', label: '99 Names' },
  { id: 'verses', label: 'Verses' },
  { id: 'phrases', label: 'Phrases' },
];

const WING_OPTIONS: { id: HallId; label: string }[] = [
  { id: 'entrance', label: 'Outer Courtyard' },
  { id: 'turquoise', label: 'West Colonnade' },
  { id: 'ivory-minimalist', label: 'East Colonnade' },
  { id: 'night-exhibition', label: 'Qibla Alcove' },
];

const WEAVE_STYLES = [
  'Clean Wallpaper',
  'Mihrab Arch',
  'Minimal Hairline',
  'Octagonal Halo Braid',
  'Kufic Lattice Lock',
  'Concentric Medallion Weave',
  'Horizon Ribbon Interlock',
  'Astrolabe Arc Cross-Weave',
];

const RHYTHM_OPTIONS: { id: WeaveRhythm; label: string }[] = [
  { id: 'alternating', label: 'Alternating' },
  { id: 'arabic-over', label: 'Arabic Over' },
  { id: 'english-over', label: 'English Over' },
];

const FORMAT_OPTIONS: ExportFormat[] = ['png', 'jpg', 'webp', 'svg', 'pdf'];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildFallbackSvg(
  english: string,
  arabic: string,
  weave: string,
  palette: ArtworkV1['palette'],
): string {
  const accent = palette.accent ?? palette.arabicFill;
  const en = escapeXml(english.trim().toUpperCase() || 'NOOR');
  const ar = escapeXml(arabic.trim() || 'نور');

  let geometry = '';
  if (weave === 'Octagonal Halo Braid') {
    geometry = `<g stroke="${accent}" stroke-width="2.2" fill="none" opacity="0.34">
      <rect x="210" y="210" width="580" height="580"/>
      <rect x="210" y="210" width="580" height="580" transform="rotate(45 500 500)"/>
      <circle cx="500" cy="500" r="345"/>
    </g>`;
  } else if (weave === 'Kufic Lattice Lock') {
    geometry = `<g stroke="${accent}" stroke-width="2.5" fill="none" opacity="0.34">
      <polygon points="500,120 880,500 500,880 120,500"/>
      <rect x="240" y="240" width="520" height="520"/>
    </g>`;
  } else if (weave === 'Concentric Medallion Weave') {
    geometry = `<g stroke="${accent}" stroke-width="2.5" fill="none" opacity="0.38">
      <circle cx="500" cy="500" r="360"/>
      <circle cx="500" cy="500" r="275" stroke-width="1.5"/>
    </g>`;
  } else if (weave === 'Horizon Ribbon Interlock') {
    geometry = `<g stroke="${accent}" stroke-width="2.8" fill="none" opacity="0.38">
      <line x1="120" y1="505" x2="880" y2="505"/>
      <circle cx="500" cy="505" r="290" stroke-width="1.5"/>
    </g>`;
  } else if (weave === 'Astrolabe Arc Cross-Weave') {
    geometry = `<g stroke="${accent}" stroke-width="2" fill="none" opacity="0.38">
      <circle cx="500" cy="500" r="350"/>
      <circle cx="500" cy="500" r="240"/>
      <line x1="150" y1="500" x2="850" y2="500"/>
      <line x1="500" y1="150" x2="500" y2="850"/>
    </g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
    <rect width="1000" height="1000" fill="${palette.background}"/>
    ${geometry}
    <text x="500" y="468" text-anchor="middle" font-family="Amiri, serif" font-size="136" fill="${palette.arabicFill}" font-weight="700">${ar}</text>
    <text x="500" y="595" text-anchor="middle" font-family="Montserrat, sans-serif" font-size="64" letter-spacing="10" fill="${palette.englishFill}" font-weight="800">${en}</text>
  </svg>`;
}

export function CreationStudioModal({
  inspiration,
  editingArtwork,
  onClose,
  onExhibitArtwork,
}: CreationStudioModalProps) {
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('custom');
  const [searchQuery, setSearchQuery] = useState('');

  const [englishText, setEnglishText] = useState(
    editingArtwork?.sourceText.en ?? inspiration.initialEnglish ?? '',
  );
  const [arabicText, setArabicText] = useState(
    editingArtwork?.sourceText.ar ?? inspiration.initialArabic ?? '',
  );
  const [arabicManualOverride, setArabicManualOverride] = useState(
    Boolean(editingArtwork || inspiration.initialArabic),
  );
  const [isSacred, setIsSacred] = useState(Boolean(inspiration.isSacred));

  const [englishFont, setEnglishFont] = useState<EnglishFontId>('montserrat');
  const [kashida, setKashida] = useState(40);
  const [inkStyle, setInkStyle] = useState<InkStyle>('flat');
  const [watermark, setWatermark] = useState<WatermarkStyle>('none');
  const [previewMode, setPreviewMode] = useState<'canvas' | 'lockscreen'>('canvas');
  const [weaveStyle, setWeaveStyle] = useState(
    editingArtwork?.weavingStyle ??
      (WEAVE_STYLES.includes(inspiration.weavingStyle) ? inspiration.weavingStyle : 'Clean Wallpaper'),
  );
  const [palette, setPalette] = useState<ArtworkV1['palette']>(
    editingArtwork?.palette ?? inspiration.palette,
  );
  const [hallId, setHallId] = useState<HallId>(editingArtwork?.hallId ?? 'entrance');
  const [weaveGap, setWeaveGap] = useState(7);
  const [rhythm, setRhythm] = useState<WeaveRhythm>('alternating');

  const [deviceId, setDeviceId] = useState<DeviceId>('phone');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [isExporting, setIsExporting] = useState(false);

  const [engineResult, setEngineResult] = useState<WeaveResultPayload | null>(null);
  const [engineStatus, setEngineStatus] = useState<'idle' | 'loading' | 'api' | 'wasm' | 'fallback'>('idle');

  const nameAnalysis = useMemo(
    () => analyzeNameInput(englishText || arabicText),
    [englishText, arabicText],
  );

  // Auto-sync Arabic text from Khatt Studio's 140+ name dictionary when typing English
  const handleEnglishChange = (val: string) => {
    setEnglishText(val);
    setIsSacred(false);
    if (!arabicManualOverride) {
      const analysis = analyzeNameInput(val);
      setArabicText(val.trim() ? analysis.arabic : '');
    }
  };

  const handleArabicChange = (val: string) => {
    setArabicManualOverride(val.trim().length > 0);
    setArabicText(val);
  };

  const handleSelectQuick = (preset: (typeof QUICK_PRESETS)[number]) => {
    setEnglishText(preset.en);
    setArabicText(preset.ar);
    setArabicManualOverride(false);
    setIsSacred(false);
    setKashida(preset.kashida);
    setEnglishFont(preset.englishFont);
    const pal = KHATT_PALETTES.find((p) => p.id === preset.paletteId);
    if (pal) setPalette(toArtworkPalette(pal));
  };

  const handleSelectName99 = (entry: (typeof NAMES99)[number]) => {
    setEnglishText(entry.en);
    setArabicText(entry.ar);
    setArabicManualOverride(true);
    setIsSacred(true);
    setKashida(0);
  };

  const handleSelectVerse = (entry: (typeof VERSES)[number]) => {
    setEnglishText(entry.ref);
    setArabicText(entry.ar);
    setArabicManualOverride(true);
    setIsSacred(true);
    setKashida(0);
  };

  const handleSelectPhrase = (entry: (typeof PHRASES)[number]) => {
    setEnglishText(entry.en);
    setArabicText(entry.ar);
    setArabicManualOverride(true);
    setIsSacred(false);
  };

  const effectiveKashida = isSacred ? 0 : kashida;
  const canSave = englishText.trim().length > 0 && arabicText.trim().length > 0;

  // Dual vector weaving pipeline: Python HarfBuzz+Shapely API → Browser HarfBuzz WASM → Fallback SVG
  useEffect(() => {
    const en = englishText.trim() || 'NOOR';
    const ar = arabicText.trim() || 'نور';

    let cancelled = false;
    setEngineStatus('loading');
    const timer = window.setTimeout(async () => {
      const apiRes = await artworkRepository.weaveComposition({
        arabicText: isSacred ? ar : applyKashida(ar, effectiveKashida, false),
        englishText: en,
        weavingStyle: weaveStyle,
        designStyle: inspiration.designStyle,
        englishFont,
        kashida: 0, // already applied above consistently for sacred lock
        inkStyle,
        watermark,
        weaveGap,
        rhythm,
        palette,
        hallId,
      });
      if (cancelled) return;
      if (apiRes) {
        setEngineResult(apiRes);
        setEngineStatus('api');
        return;
      }

      // Seamless offline fallback: real client-side HarfBuzz WASM outline weaving
      const wasmRes = await weaveInBrowser({
        arabicText: ar,
        englishText: en,
        weavingStyle: weaveStyle,
        designStyle: inspiration.designStyle,
        englishFont,
        kashida: effectiveKashida,
        inkStyle,
        watermark,
        isSacred,
        weaveGap,
        rhythm,
        palette,
        hallId,
      });
      if (cancelled) return;
      if (wasmRes) {
        setEngineResult(wasmRes);
        setEngineStatus('wasm');
      } else {
        setEngineResult(null);
        setEngineStatus('fallback');
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    englishText,
    arabicText,
    englishFont,
    effectiveKashida,
    inkStyle,
    watermark,
    isSacred,
    weaveStyle,
    inspiration.designStyle,
    weaveGap,
    rhythm,
    palette,
    hallId,
  ]);

  const fallbackSvg = useMemo(
    () => buildFallbackSvg(englishText, applyKashida(arabicText || 'نور', effectiveKashida, isSacred), weaveStyle, palette),
    [englishText, arabicText, effectiveKashida, isSacred, weaveStyle, palette],
  );

  const displayedSvg = engineResult ? engineResult.artwork.svg : fallbackSvg;

  const activePaletteName = useMemo(() => {
    const match = KHATT_PALETTES.find(
      (p) =>
        p.background.toLowerCase() === palette.background.toLowerCase() &&
        p.arabicFill.toLowerCase() === palette.arabicFill.toLowerCase(),
    );
    return match?.name ?? 'Custom Palette';
  }, [palette]);

  const nowTime = useMemo(() => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }, []);
  const hijriLabel = useMemo(() => getHijriDateLabel(), []);
  const isDarkBg = useMemo(() => {
    const clean = palette.background.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.52;
  }, [palette.background]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (libraryTab === 'quick') {
      return QUICK_PRESETS.filter(
        (p) => !q || p.en.toLowerCase().includes(q) || p.ar.includes(q),
      );
    }
    if (libraryTab === 'names99') {
      return NAMES99.filter(
        (n) =>
          !q ||
          n.en.toLowerCase().includes(q) ||
          n.meaning.toLowerCase().includes(q) ||
          n.ar.includes(q),
      );
    }
    if (libraryTab === 'verses') {
      return VERSES.filter(
        (v) =>
          !q ||
          v.en.toLowerCase().includes(q) ||
          v.ref.toLowerCase().includes(q) ||
          v.ar.includes(q),
      );
    }
    if (libraryTab === 'phrases') {
      return PHRASES.filter(
        (p) =>
          !q ||
          p.en.toLowerCase().includes(q) ||
          p.meaning.toLowerCase().includes(q) ||
          p.ar.includes(q),
      );
    }
    return [];
  }, [libraryTab, searchQuery]);

  const handleDownloadWallpaper = async () => {
    const slug = (englishText.trim() || 'khatt-artwork').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setIsExporting(true);
    try {
      await exportWallpaper({ slug, svg: displayedSvg, palette }, deviceId, exportFormat);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExhibit = () => {
    if (!canSave) return;
    if (engineResult) {
      const payload = editingArtwork
        ? {
            ...engineResult.artwork,
            id: editingArtwork.id,
            slug: editingArtwork.slug,
            hallId,
          }
        : { ...engineResult.artwork, hallId };
      onExhibitArtwork(payload);
      return;
    }

    const enClean = englishText.trim();
    const arClean = arabicText.trim();
    const slug =
      editingArtwork?.slug ??
      `${enClean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const newArtwork: ArtworkV1 = {
      contractVersion: '1.0',
      id: editingArtwork?.id ?? `art_studio_${Date.now()}`,
      slug,
      hallId,
      collection: 'Visitor Creations',
      title: { en: enClean, ar: arClean },
      sourceText: { en: enClean.toUpperCase(), ar: arClean },
      designStyle: inspiration.designStyle,
      styleId: weaveStyle.toLowerCase().replace(/\s+/g, '-'),
      weavingStyle: weaveStyle,
      weavingExplanation: `Original visitor composition crafted using ${weaveStyle}.`,
      category: 'Personal Names',
      creator: { name: 'Visitor Studio', origin: 'Original Creation' },
      dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
      svg: fallbackSvg,
      palette,
      curatorialNote: `Personal Arabic–English interwoven artwork pairing "${enClean}" with "${arClean}".`,
      metadata: {
        medium: 'Interactive Vector Studio',
        script: `Amiri Naskh / ${ENGLISH_FONTS.find((f) => f.id === englishFont)?.label ?? 'Montserrat'}`,
        year: new Date().getFullYear().toString(),
        dimensionsCm: '130 × 130 cm',
        provenance: 'Created in KhattVirtualGallery Studio',
      },
      createdAt: new Date().toISOString(),
    };
    onExhibitArtwork(newArtwork);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Creation Studio"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        backgroundColor: 'rgba(0, 0, 0, 0.28)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="apple-scroll-panel apple-sheet-enter"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          border: '1px solid var(--apple-border)',
          boxShadow: 'var(--apple-shadow)',
          borderRadius: '26px',
          maxWidth: '1040px',
          width: '100%',
          maxHeight: '95vh',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.35rem',
          padding: '1.2rem 1.4rem',
          position: 'relative',
          color: 'var(--apple-ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close creation studio"
          style={{
            position: 'absolute',
            top: '1.1rem',
            right: '1.1rem',
            width: '32px',
            height: '32px',
            borderRadius: '9999px',
            backgroundColor: '#f0f0f2',
            border: 'none',
            color: '#6e6e73',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 3,
          }}
        >
          <X size={16} />
        </button>

        {/* Left Column: Preview Toggle + Live Preview + Engine Pill + Device Wallpaper Exporter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'inline-flex', backgroundColor: '#f5f5f7', borderRadius: '9999px', padding: '0.18rem', gap: '0.14rem' }}>
              {(['canvas', 'lockscreen'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPreviewMode(mode)}
                  style={{
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.26rem 0.78rem',
                    fontSize: '0.72rem',
                    fontWeight: 500,
                    backgroundColor: previewMode === mode ? '#1d1d1f' : 'transparent',
                    color: previewMode === mode ? '#ffffff' : '#6e6e73',
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'canvas' ? 'Canvas' : 'Phone Lockscreen'}
                </button>
              ))}
            </div>
          </div>

          {previewMode === 'canvas' ? (
            <div
              style={{
                backgroundColor: palette.background,
                borderRadius: '20px',
                overflow: 'hidden',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.09)',
                aspectRatio: '1 / 1',
                width: '100%',
                maxWidth: '390px',
                margin: '0 auto',
              }}
              dangerouslySetInnerHTML={{
                __html: displayedSvg.replace('<svg ', '<svg style="width:100%;height:100%" '),
              }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.5rem 0',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: '225px',
                  aspectRatio: '9 / 19.5',
                  borderRadius: '34px',
                  backgroundColor: palette.background,
                  border: '7px solid #1d1d1f',
                  boxShadow: '0 18px 40px rgba(0, 0, 0, 0.22)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {/* Dynamic Island */}
                <div
                  style={{
                    position: 'absolute',
                    top: '9px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '64px',
                    height: '18px',
                    borderRadius: '9999px',
                    backgroundColor: '#111111',
                    zIndex: 3,
                  }}
                />
                {/* Clock + Hijri Date */}
                <div
                  style={{
                    position: 'absolute',
                    top: '38px',
                    left: 0,
                    right: 0,
                    textAlign: 'center',
                    zIndex: 2,
                    color: isDarkBg ? 'rgba(255,255,255,0.92)' : 'rgba(29,29,31,0.88)',
                  }}
                >
                  <div style={{ fontSize: '0.6rem', fontWeight: 500, letterSpacing: '0.02em', opacity: 0.78 }}>
                    {hijriLabel}
                  </div>
                  <div style={{ fontSize: '2.25rem', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.05, marginTop: '2px' }}>
                    {nowTime}
                  </div>
                </div>
                {/* Woven SVG Centered */}
                <div
                  style={{
                    width: '96%',
                    aspectRatio: '1 / 1',
                    marginTop: '34px',
                    zIndex: 1,
                  }}
                  dangerouslySetInnerHTML={{
                    __html: displayedSvg.replace('<svg ', '<svg style="width:100%;height:100%" '),
                  }}
                />
                {/* Home Indicator */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: '7px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '74px',
                    height: '3.5px',
                    borderRadius: '9999px',
                    backgroundColor: isDarkBg ? 'rgba(255,255,255,0.45)' : 'rgba(29,29,31,0.3)',
                    zIndex: 3,
                  }}
                />
              </div>
            </div>
          )}

          {/* Live Engine Telemetry Pill */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              backgroundColor: '#f5f5f7',
              borderRadius: '9999px',
              padding: '0.38rem 0.85rem',
              fontSize: '0.73rem',
              fontWeight: 500,
              color: 'var(--apple-secondary)',
            }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '9999px',
                backgroundColor:
                  engineStatus === 'api'
                    ? '#16a34a'
                    : engineStatus === 'wasm'
                      ? '#0284c7'
                      : engineStatus === 'loading'
                        ? '#d97706'
                        : '#9ca3af',
              }}
            />
            {engineStatus === 'api' && engineResult
              ? `HarfBuzz + Shapely · ${engineResult.stats.intersectionCount} Intersections`
              : engineStatus === 'wasm' && engineResult
                ? `HarfBuzz WASM · ${engineResult.stats.intersectionCount} Intersections`
                : engineStatus === 'loading'
                  ? 'Weaving vector outlines…'
                  : 'Local Preview'}
          </div>

          {/* Device-Sized Wallpaper Export Bar */}
          <div
            style={{
              backgroundColor: '#f5f5f7',
              borderRadius: '16px',
              padding: '0.75rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ ...labelStyle, marginBottom: 0 }}>Wallpaper Export</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--apple-secondary)' }}>
                {DEVICE_PRESETS[deviceId].dimensionLabel}
              </span>
            </div>
            <div style={segmentedBarStyle}>
              {DEVICE_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDeviceId(id)}
                  style={{
                    ...segmentedBtnStyle,
                    backgroundColor: deviceId === id ? '#1d1d1f' : 'transparent',
                    color: deviceId === id ? '#ffffff' : '#6e6e73',
                  }}
                >
                  {DEVICE_PRESETS[id].shortLabel}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <div style={{ ...segmentedBarStyle, flex: 1 }}>
                {FORMAT_OPTIONS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    style={{
                      ...segmentedBtnStyle,
                      backgroundColor: exportFormat === fmt ? '#ffffff' : 'transparent',
                      color: exportFormat === fmt ? '#1d1d1f' : '#6e6e73',
                      boxShadow: exportFormat === fmt ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    {fmt.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleDownloadWallpaper}
                style={{
                  backgroundColor: '#1d1d1f',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.44rem 0.9rem',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  opacity: isExporting ? 0.65 : 1,
                }}
              >
                <Download size={13} /> {isExporting ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Library Packs, Dictionary Sync, Fonts, Kashida, Weave, 12 Palettes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.78rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--apple-tertiary)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <Sparkles size={12} /> Khatt Studio
            </div>
            <h2 style={{ fontSize: '1.52rem', fontWeight: 600, letterSpacing: '-0.025em', marginTop: '0.15rem' }}>
              Interweave Your Artwork
            </h2>
          </div>

          {/* Content Library Tabs */}
          <div style={{ display: 'flex', gap: '0.28rem', flexWrap: 'wrap' }}>
            {LIBRARY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setLibraryTab(tab.id);
                  setSearchQuery('');
                }}
                style={{
                  backgroundColor: libraryTab === tab.id ? '#1d1d1f' : '#f5f5f7',
                  color: libraryTab === tab.id ? '#ffffff' : '#6e6e73',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.32rem 0.72rem',
                  fontSize: '0.72rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Searchable Content Library Drawer */}
          {libraryTab !== 'custom' && (
            <div
              style={{
                backgroundColor: '#f5f5f7',
                borderRadius: '14px',
                padding: '0.6rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              <div style={{ position: 'relative' }}>
                <Search
                  size={13}
                  style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)', color: '#86868b' }}
                />
                <input
                  id="studio-library-search"
                  name="studioLibrarySearch"
                  type="text"
                  placeholder={`Search ${LIBRARY_TABS.find((t) => t.id === libraryTab)?.label}…`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: '#ffffff',
                    border: '1px solid rgba(0,0,0,0.06)',
                    borderRadius: '10px',
                    padding: '0.38rem 0.65rem 0.38rem 1.85rem',
                    fontSize: '0.78rem',
                    color: '#1d1d1f',
                  }}
                />
              </div>
              <div
                style={{
                  maxHeight: '126px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.32rem',
                }}
              >
                {libraryTab === 'quick' &&
                  (filteredItems as typeof QUICK_PRESETS).map((p) => (
                    <button key={p.en} type="button" onClick={() => handleSelectQuick(p)} style={packChipStyle}>
                      <span>{p.en}</span>
                      <span dir="rtl" style={{ fontFamily: 'var(--font-arabic)', fontSize: '0.92rem' }}>{p.ar}</span>
                    </button>
                  ))}
                {libraryTab === 'names99' &&
                  (filteredItems as typeof NAMES99).map((n) => (
                    <button key={`${n.en}-${n.ar}`} type="button" onClick={() => handleSelectName99(n)} style={packChipStyle}>
                      <span dir="rtl" style={{ fontFamily: 'var(--font-arabic)', fontSize: '0.95rem' }}>{n.ar}</span>
                      <span style={{ color: '#6e6e73' }}>{n.en}</span>
                    </button>
                  ))}
                {libraryTab === 'verses' &&
                  (filteredItems as typeof VERSES).map((v) => (
                    <button
                      key={v.ref}
                      type="button"
                      onClick={() => handleSelectVerse(v)}
                      style={{ ...packChipStyle, width: '100%', justifyContent: 'space-between', textAlign: 'left' }}
                    >
                      <span style={{ color: '#6e6e73', fontSize: '0.68rem' }}>{v.ref}</span>
                      <span dir="rtl" style={{ fontFamily: 'var(--font-arabic)', fontSize: '0.96rem' }}>{v.ar}</span>
                    </button>
                  ))}
                {libraryTab === 'phrases' &&
                  (filteredItems as typeof PHRASES).map((p) => (
                    <button key={p.en} type="button" onClick={() => handleSelectPhrase(p)} style={packChipStyle}>
                      <span dir="rtl" style={{ fontFamily: 'var(--font-arabic)', fontSize: '0.92rem' }}>{p.ar}</span>
                      <span style={{ color: '#6e6e73' }}>{p.en}</span>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* English & Arabic Inputs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
            <div>
              <label htmlFor="studio-en" style={labelStyle}>English Text</label>
              <input
                id="studio-en"
                type="text"
                placeholder="e.g. MANAF"
                value={englishText}
                onChange={(e) => handleEnglishChange(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label htmlFor="studio-ar" style={labelStyle}>Arabic Script</label>
              <input
                id="studio-ar"
                type="text"
                dir="rtl"
                placeholder="مثال: مناف"
                value={arabicText}
                onChange={(e) => handleArabicChange(e.target.value)}
                style={{ ...inputStyle, fontFamily: 'var(--font-arabic)', fontSize: '1.18rem', padding: '0.45rem 0.78rem' }}
              />
            </div>
          </div>

          {/* Authentic Name Validator Status Pill */}
          {(englishText.trim() || arabicText.trim()) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.72rem',
                color:
                  nameAnalysis.status === 'verified'
                    ? '#047857'
                    : nameAnalysis.status === 'warning'
                      ? '#b45309'
                      : '#6e6e73',
                backgroundColor:
                  nameAnalysis.status === 'verified'
                    ? 'rgba(16, 185, 129, 0.08)'
                    : nameAnalysis.status === 'warning'
                      ? 'rgba(245, 158, 11, 0.1)'
                      : '#f5f5f7',
                borderRadius: '9999px',
                padding: '0.28rem 0.72rem',
                width: 'fit-content',
                maxWidth: '100%',
              }}
            >
              {nameAnalysis.status === 'verified' && <BadgeCheck size={12} />}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {nameAnalysis.pill}
              </span>
            </div>
          )}

          {/* One-Click Calligraphic Style Presets */}
          <div>
            <div style={labelStyle}>Calligraphic Style Presets</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.32rem' }}>
              {STUDIO_STYLE_PRESETS.map((preset: StudioStylePreset) => {
                const matchPalette = KHATT_PALETTES.find((p) => p.id === preset.paletteId);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      if (matchPalette) setPalette(toArtworkPalette(matchPalette));
                      setEnglishFont(preset.englishFont);
                      setInkStyle(preset.inkStyle);
                      setWatermark(preset.watermark);
                      setWeaveStyle(preset.weaveStyle);
                      setRhythm(preset.rhythm);
                      setWeaveGap(preset.weaveGap);
                      if (!isSacred) setKashida(preset.kashida);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.32rem',
                      border: '1px solid rgba(0,0,0,0.08)',
                      borderRadius: '9999px',
                      padding: '0.24rem 0.62rem',
                      fontSize: '0.68rem',
                      fontWeight: 500,
                      backgroundColor: '#ffffff',
                      color: '#1d1d1f',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '9999px',
                        backgroundColor: matchPalette?.arabicFill ?? '#c9a148',
                      }}
                    />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Pairing + Kashida Elongation */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', alignItems: 'end' }}>
            <div>
              <div style={labelStyle}>English Typeface</div>
              <div style={{ display: 'flex', backgroundColor: '#f5f5f7', borderRadius: '9999px', padding: '0.16rem', gap: '0.1rem' }}>
                {ENGLISH_FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEnglishFont(f.id)}
                    style={{
                      flex: 1,
                      border: 'none',
                      borderRadius: '9999px',
                      padding: '0.26rem 0.35rem',
                      fontSize: '0.67rem',
                      fontWeight: 500,
                      backgroundColor: englishFont === f.id ? '#1d1d1f' : 'transparent',
                      color: englishFont === f.id ? '#ffffff' : '#6e6e73',
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                    }}
                  >
                    {f.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="studio-kashida" style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                {isSacred ? (
                  <>
                    <Lock size={10} /> Kashida locked (sacred)
                  </>
                ) : (
                  `Kashida · ${kashida}%`
                )}
              </label>
              <input
                id="studio-kashida"
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={isSacred}
                value={effectiveKashida}
                onChange={(e) => setKashida(parseInt(e.target.value, 10))}
                style={{ width: '100%', accentColor: '#1d1d1f', opacity: isSacred ? 0.35 : 1 }}
              />
            </div>
          </div>

          {/* Weave Gap + Rhythm */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.75rem', alignItems: 'end' }}>
            <div>
              <label htmlFor="studio-gap" style={labelStyle}>
                Weave Gap · {weaveGap.toFixed(1)} px
              </label>
              <input
                id="studio-gap"
                type="range"
                min={3}
                max={14}
                step={0.5}
                value={weaveGap}
                onChange={(e) => setWeaveGap(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#1d1d1f' }}
              />
            </div>
            <div>
              <div style={labelStyle}>Rhythm</div>
              <div style={{ display: 'flex', backgroundColor: '#f5f5f7', borderRadius: '9999px', padding: '0.16rem', gap: '0.1rem' }}>
                {RHYTHM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRhythm(opt.id)}
                    style={{
                      backgroundColor: rhythm === opt.id ? '#1d1d1f' : 'transparent',
                      color: rhythm === opt.id ? '#ffffff' : '#6e6e73',
                      border: 'none',
                      borderRadius: '9999px',
                      padding: '0.26rem 0.52rem',
                      fontSize: '0.67rem',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Arabic Ink Finish + Background Pattern Watermark */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <div style={labelStyle}>Arabic Ink</div>
              <div style={{ display: 'flex', backgroundColor: '#f5f5f7', borderRadius: '9999px', padding: '0.16rem', gap: '0.08rem' }}>
                {INK_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInkStyle(opt.id)}
                    style={{
                      flex: 1,
                      border: 'none',
                      borderRadius: '9999px',
                      padding: '0.26rem 0.25rem',
                      fontSize: '0.66rem',
                      fontWeight: 500,
                      backgroundColor: inkStyle === opt.id ? '#1d1d1f' : 'transparent',
                      color: inkStyle === opt.id ? '#ffffff' : '#6e6e73',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div style={labelStyle}>Pattern</div>
              <div style={{ display: 'flex', backgroundColor: '#f5f5f7', borderRadius: '9999px', padding: '0.16rem', gap: '0.08rem' }}>
                {WATERMARK_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWatermark(opt.id)}
                    style={{
                      flex: 1,
                      border: 'none',
                      borderRadius: '9999px',
                      padding: '0.26rem 0.22rem',
                      fontSize: '0.65rem',
                      fontWeight: 500,
                      backgroundColor: watermark === opt.id ? '#1d1d1f' : 'transparent',
                      color: watermark === opt.id ? '#ffffff' : '#6e6e73',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Frame Style */}
          <div>
            <div style={labelStyle}>Frame Geometry</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
              {WEAVE_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setWeaveStyle(style)}
                  style={{
                    backgroundColor: weaveStyle === style ? '#1d1d1f' : '#f5f5f7',
                    color: weaveStyle === style ? '#ffffff' : '#1d1d1f',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.28rem 0.64rem',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* All 12 Khatt Studio Signature Palettes */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.28rem' }}>
              <span style={{ ...labelStyle, marginBottom: 0 }}>Palette</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--apple-secondary)', fontWeight: 500 }}>
                {activePaletteName}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.42rem', flexWrap: 'wrap' }}>
              {KHATT_PALETTES.map((preset) => {
                const active =
                  palette.background.toLowerCase() === preset.background.toLowerCase() &&
                  palette.arabicFill.toLowerCase() === preset.arabicFill.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.name}
                    aria-label={preset.name}
                    onClick={() => setPalette(toArtworkPalette(preset))}
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '9999px',
                      backgroundColor: preset.background,
                      border: active ? '2.5px solid #1d1d1f' : '1px solid rgba(0,0,0,0.16)',
                      boxShadow: active ? '0 0 0 2px #ffffff inset' : 'none',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '9999px',
                        backgroundColor: preset.arabicFill,
                        border: '1px solid rgba(0,0,0,0.08)',
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mosque Exhibition Wing */}
          <div>
            <div style={labelStyle}>Exhibit Wing</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
              {WING_OPTIONS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setHallId(w.id)}
                  style={{
                    backgroundColor: hallId === w.id ? '#1d1d1f' : '#f5f5f7',
                    color: hallId === w.id ? '#ffffff' : '#1d1d1f',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.28rem 0.68rem',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={!canSave}
            onClick={handleExhibit}
            style={{
              marginTop: '0.2rem',
              backgroundColor: canSave ? '#1d1d1f' : '#e5e5ea',
              color: canSave ? '#ffffff' : '#86868b',
              border: 'none',
              borderRadius: '9999px',
              padding: '0.84rem 1.25rem',
              fontWeight: 500,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              cursor: canSave ? 'pointer' : 'not-allowed',
            }}
          >
            <Frame size={15} />
            {editingArtwork ? 'Update Mosque Exhibition' : 'Exhibit in Mosque'}
          </button>
        </div>
      </div>
    </div>
  );
}

const segmentedBarStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  backgroundColor: 'rgba(0, 0, 0, 0.05)',
  borderRadius: '9999px',
  padding: '0.16rem',
  gap: '0.1rem',
};

const segmentedBtnStyle: React.CSSProperties = {
  border: 'none',
  borderRadius: '9999px',
  padding: '0.26rem 0.35rem',
  fontSize: '0.68rem',
  fontWeight: 500,
  cursor: 'pointer',
};

const packChipStyle: React.CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid rgba(0, 0, 0, 0.06)',
  borderRadius: '10px',
  padding: '0.28rem 0.58rem',
  fontSize: '0.72rem',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.35rem',
  color: '#1d1d1f',
  cursor: 'pointer',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.67rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--apple-tertiary)',
  marginBottom: '0.26rem',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  backgroundColor: '#f5f5f7',
  border: '1px solid rgba(0, 0, 0, 0.06)',
  borderRadius: '12px',
  padding: '0.58rem 0.78rem',
  color: 'var(--apple-ink)',
  fontSize: '0.9rem',
};
