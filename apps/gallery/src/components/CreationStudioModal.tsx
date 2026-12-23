import { useEffect, useMemo, useState } from 'react';
import { Download, Frame, Sparkles, X } from 'lucide-react';
import type { ArtworkV1, HallId, StudioInspiration } from '../contracts/artwork';
import {
  artworkRepository,
  type WeaveResultPayload,
  type WeaveRhythm,
} from '../repositories/artworkRepository';

interface CreationStudioModalProps {
  inspiration: StudioInspiration;
  editingArtwork?: ArtworkV1 | null;
  onClose: () => void;
  onExhibitArtwork: (artwork: ArtworkV1) => void;
}

const WING_OPTIONS: { id: HallId; label: string }[] = [
  { id: 'entrance', label: 'Outer Courtyard' },
  { id: 'turquoise', label: 'West Colonnade' },
  { id: 'ivory-minimalist', label: 'East Colonnade' },
  { id: 'night-exhibition', label: 'Qibla Alcove' },
];

const PALETTE_PRESETS = [
  { name: 'Obsidian & Gold', background: '#12151c', arabicFill: '#d4af37', englishFill: '#f4f1ea', accent: '#167c80' },
  { name: 'Samarkand Teal', background: '#0c282b', arabicFill: '#5eead4', englishFill: '#f8fafc', accent: '#2dd4bf' },
  { name: 'Emerald Ink', background: '#0f2922', arabicFill: '#a7f3d0', englishFill: '#ffffff', accent: '#34d399' },
  { name: 'Alabaster Minimal', background: '#f5f1e8', arabicFill: '#1d1d1f', englishFill: '#6e6e73', accent: '#c9a24d' },
  { name: 'Midnight Celestial', background: '#090e1a', arabicFill: '#7dd3fc', englishFill: '#e2e8f0', accent: '#38bdf8' },
];

const WEAVE_STYLES = [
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
  const en = escapeXml(english.trim().toUpperCase() || 'YOUR NAME');
  const ar = escapeXml(arabic.trim() || 'اسمك');

  let geometry = '';
  if (weave === 'Octagonal Halo Braid') {
    geometry = `<g stroke="${accent}" stroke-width="2.2" fill="none" opacity="0.38">
      <rect x="210" y="210" width="580" height="580"/>
      <rect x="210" y="210" width="580" height="580" transform="rotate(45 500 500)"/>
      <circle cx="500" cy="500" r="345"/>
    </g>`;
  } else if (weave === 'Kufic Lattice Lock') {
    geometry = `<g stroke="${accent}" stroke-width="2.5" fill="none" opacity="0.38">
      <polygon points="500,120 880,500 500,880 120,500"/>
      <rect x="240" y="240" width="520" height="520"/>
    </g>`;
  } else if (weave === 'Concentric Medallion Weave') {
    geometry = `<g stroke="${accent}" stroke-width="2.5" fill="none" opacity="0.42">
      <circle cx="500" cy="500" r="360"/>
      <circle cx="500" cy="500" r="275" stroke-width="1.5"/>
    </g>`;
  } else if (weave === 'Horizon Ribbon Interlock') {
    geometry = `<g stroke="${accent}" stroke-width="3" fill="none" opacity="0.5">
      <line x1="120" y1="505" x2="880" y2="505"/>
      <circle cx="500" cy="505" r="290" stroke-width="1.5" opacity="0.5"/>
    </g>`;
  } else {
    geometry = `<g stroke="${accent}" stroke-width="2" fill="none" opacity="0.42">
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
    <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="64" letter-spacing="14" fill="${palette.englishFill}">${en}</text>
  </svg>`;
}

export function CreationStudioModal({
  inspiration,
  editingArtwork,
  onClose,
  onExhibitArtwork,
}: CreationStudioModalProps) {
  const [englishText, setEnglishText] = useState(editingArtwork?.sourceText.en ?? '');
  const [arabicText, setArabicText] = useState(editingArtwork?.sourceText.ar ?? '');
  const [weaveStyle, setWeaveStyle] = useState(
    editingArtwork?.weavingStyle ??
      (WEAVE_STYLES.includes(inspiration.weavingStyle) ? inspiration.weavingStyle : WEAVE_STYLES[0]),
  );
  const [palette, setPalette] = useState<ArtworkV1['palette']>(
    editingArtwork?.palette ?? inspiration.palette,
  );
  const [hallId, setHallId] = useState<HallId>(editingArtwork?.hallId ?? 'entrance');
  const [weaveGap, setWeaveGap] = useState(7);
  const [rhythm, setRhythm] = useState<WeaveRhythm>('alternating');

  const [engineResult, setEngineResult] = useState<WeaveResultPayload | null>(null);
  const [engineStatus, setEngineStatus] = useState<'idle' | 'loading' | 'live' | 'offline'>('idle');

  const canSave = englishText.trim().length > 0 && arabicText.trim().length > 0;

  // Query live Python/HarfBuzz/Shapely typography engine with debounce
  useEffect(() => {
    const en = englishText.trim() || 'SALAM';
    const ar = arabicText.trim() || 'سلام';

    let cancelled = false;
    setEngineStatus('loading');
    const timer = window.setTimeout(async () => {
      const res = await artworkRepository.weaveComposition({
        arabicText: ar,
        englishText: en,
        weavingStyle: weaveStyle,
        designStyle: inspiration.designStyle,
        weaveGap,
        rhythm,
        palette,
        hallId,
      });
      if (cancelled) return;
      if (res) {
        setEngineResult(res);
        setEngineStatus('live');
      } else {
        setEngineResult(null);
        setEngineStatus('offline');
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [englishText, arabicText, weaveStyle, inspiration.designStyle, weaveGap, rhythm, palette, hallId]);

  const fallbackSvg = useMemo(
    () => buildFallbackSvg(englishText, arabicText, weaveStyle, palette),
    [englishText, arabicText, weaveStyle, palette],
  );

  const displayedSvg = engineResult ? engineResult.artwork.svg : fallbackSvg;

  const handleDownloadSvg = () => {
    const slug = (englishText.trim() || 'khatt-artwork').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const blob = new Blob([displayedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const slug = (englishText.trim() || 'khatt-artwork').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1600;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1600, 1600);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `${slug}.png`;
        a.click();
      }
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(displayedSvg)}`;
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
        script: 'Contemporary Naskh / Serif',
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
        padding: '1.25rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--apple-surface)',
          border: '1px solid var(--apple-border)',
          boxShadow: 'var(--apple-shadow)',
          borderRadius: '24px',
          maxWidth: '960px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem',
          padding: '2rem',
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
            top: '1.25rem',
            right: '1.25rem',
            width: '34px',
            height: '34px',
            borderRadius: '9999px',
            backgroundColor: '#f0f0f2',
            border: 'none',
            color: '#6e6e73',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={17} />
        </button>

        {/* Left: Live Woven SVG Preview + Engine Status Pill */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div
            style={{
              backgroundColor: palette.background,
              borderRadius: '18px',
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
              aspectRatio: '1 / 1',
            }}
            dangerouslySetInnerHTML={{
              __html: displayedSvg.replace('<svg ', '<svg style="width:100%;height:100%" '),
            }}
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              backgroundColor: '#f5f5f7',
              borderRadius: '9999px',
              padding: '0.4rem 0.85rem',
              fontSize: '0.74rem',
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
                  engineStatus === 'live'
                    ? '#16a34a'
                    : engineStatus === 'loading'
                      ? '#d97706'
                      : '#9ca3af',
              }}
            />
            {engineStatus === 'live' && engineResult
              ? `HarfBuzz + Shapely · ${engineResult.stats.intersectionCount} Intersections Woven`
              : engineStatus === 'loading'
                ? 'Weaving vector geometry…'
                : 'Local Preview (Start Engine on :8000 for True Interweaving)'}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={handleDownloadPng} style={{ ...secondaryPillStyle, flex: 1, justifyContent: 'center' }}>
              <Download size={14} /> PNG
            </button>
            <button onClick={handleDownloadSvg} style={{ ...secondaryPillStyle, flex: 1, justifyContent: 'center' }}>
              <Download size={14} /> SVG
            </button>
          </div>
        </div>

        {/* Right: Typography & Weaving Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--apple-tertiary)', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <Sparkles size={13} /> Creation Studio
            </div>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 600, letterSpacing: '-0.025em', marginTop: '0.2rem' }}>
              Interweave Your Artwork
            </h2>
            <p style={{ color: 'var(--apple-secondary)', fontSize: '0.84rem', marginTop: '0.25rem' }}>
              Enter your English &amp; Arabic text. HarfBuzz shapes both scripts and Shapely weaves their real stroke intersections.
            </p>
          </div>

          <div>
            <label htmlFor="studio-en" style={labelStyle}>Your English Text</label>
            <input
              id="studio-en"
              type="text"
              placeholder="e.g. AMIRA"
              value={englishText}
              onChange={(e) => setEnglishText(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="studio-ar" style={labelStyle}>Your Arabic Text</label>
            <input
              id="studio-ar"
              type="text"
              dir="rtl"
              placeholder="مثال: أميرة"
              value={arabicText}
              onChange={(e) => setArabicText(e.target.value)}
              style={{ ...inputStyle, fontFamily: 'var(--font-arabic)', fontSize: '1.25rem' }}
            />
          </div>

          {/* Real Computational Weaving Controls */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.75rem', alignItems: 'end' }}>
            <div>
              <label htmlFor="studio-gap" style={labelStyle}>
                Weave Knockout Gap · {weaveGap.toFixed(1)} px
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
              <div style={labelStyle}>Weave Rhythm</div>
              <div style={{ display: 'flex', backgroundColor: '#f5f5f7', borderRadius: '9999px', padding: '0.18rem', gap: '0.12rem' }}>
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
                      padding: '0.28rem 0.58rem',
                      fontSize: '0.7rem',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div style={labelStyle}>Geometric Frame Style</div>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {WEAVE_STYLES.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeaveStyle(w)}
                  style={{
                    backgroundColor: weaveStyle === w ? '#1d1d1f' : '#f5f5f7',
                    color: weaveStyle === w ? '#ffffff' : '#6e6e73',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.34rem 0.7rem',
                    fontSize: '0.73rem',
                    fontWeight: 500,
                  }}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={labelStyle}>Colour Palette</div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {PALETTE_PRESETS.map((p) => {
                const active = p.background === palette.background && p.arabicFill === palette.arabicFill;
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setPalette(p)}
                    title={p.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.32rem',
                      padding: '0.3rem 0.62rem',
                      borderRadius: '9999px',
                      backgroundColor: active ? '#1d1d1f' : '#f5f5f7',
                      color: active ? '#ffffff' : '#1d1d1f',
                      border: 'none',
                      fontSize: '0.73rem',
                      fontWeight: 500,
                    }}
                  >
                    <span
                      style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '9999px',
                        backgroundColor: p.arabicFill,
                        border: '1px solid rgba(0,0,0,0.15)',
                      }}
                    />
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={labelStyle}>Exhibition Wing</div>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {WING_OPTIONS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setHallId(w.id)}
                  style={{
                    backgroundColor: hallId === w.id ? '#1d1d1f' : '#f5f5f7',
                    color: hallId === w.id ? '#ffffff' : '#6e6e73',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.32rem 0.68rem',
                    fontSize: '0.73rem',
                    fontWeight: 500,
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
              marginTop: 'auto',
              backgroundColor: canSave ? '#1d1d1f' : '#d2d2d7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '9999px',
              padding: '0.88rem 1.4rem',
              fontWeight: 500,
              fontSize: '0.92rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              cursor: canSave ? 'pointer' : 'not-allowed',
            }}
          >
            <Frame size={16} />
            {editingArtwork ? 'Update in Mosque' : 'Exhibit in Mosque'}
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.74rem',
  fontWeight: 600,
  color: 'var(--apple-secondary)',
  marginBottom: '0.3rem',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  backgroundColor: '#f5f5f7',
  border: '1px solid rgba(0,0,0,0.08)',
  borderRadius: '12px',
  padding: '0.62rem 0.88rem',
  color: '#1d1d1f',
  fontSize: '0.95rem',
};

const secondaryPillStyle: React.CSSProperties = {
  backgroundColor: '#f5f5f7',
  border: '1px solid rgba(0,0,0,0.06)',
  color: '#1d1d1f',
  borderRadius: '9999px',
  padding: '0.52rem 0.9rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.38rem',
  fontSize: '0.82rem',
  fontWeight: 500,
};
