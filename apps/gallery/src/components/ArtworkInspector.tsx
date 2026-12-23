import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ArtworkV1, StudioInspiration } from '../contracts/artwork';
import type { TimeOfDay } from '../three/lightingPresets';
import {
  DEVICE_ORDER,
  DEVICE_PRESETS,
  lookupVerifiedIdentity,
  type DeviceId,
  type ExportFormat,
} from '../data/khattStudioData';
import { exportWallpaper } from '../utils/wallpaperExport';

interface ArtworkInspectorProps {
  artwork: ArtworkV1;
  timeOfDay?: TimeOfDay;
  currentIndex?: number;
  totalCount?: number;
  onNavigate?: (delta: -1 | 1) => void;
  onClose: () => void;
  onCreateSimilar: (inspiration: StudioInspiration) => void;
  onEditArtwork?: (artwork: ArtworkV1) => void;
  onDeleteArtwork?: (artwork: ArtworkV1) => void;
}

const FORMAT_OPTIONS: ExportFormat[] = ['png', 'jpg', 'webp', 'svg', 'pdf'];

/**
 * Apple-style floating frosted side sheet anchored to the right so visitors
 * keep seeing the artwork hanging live on the white mosque wall while reading
 * its verified identity, weaving style, palette, device wallpaper downloads,
 * and creation CTA.
 */
export function ArtworkInspector({
  artwork,
  timeOfDay = 'midday',
  currentIndex,
  totalCount,
  onNavigate,
  onClose,
  onCreateSimilar,
  onEditArtwork,
  onDeleteArtwork,
}: ArtworkInspectorProps) {
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const [deviceId, setDeviceId] = useState<DeviceId>('phone');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [isExporting, setIsExporting] = useState(false);

  const handleShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?artwork=${encodeURIComponent(artwork.slug)}&time=${timeOfDay}`;
    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const identity = useMemo(
    () => lookupVerifiedIdentity(artwork.sourceText.en, artwork.sourceText.ar),
    [artwork.sourceText.en, artwork.sourceText.ar],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (onNavigate && e.key === 'ArrowLeft') {
        e.preventDefault();
        onNavigate(-1);
      } else if (onNavigate && e.key === 'ArrowRight') {
        e.preventDefault();
        onNavigate(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onNavigate]);

  const handleDownloadWallpaper = async () => {
    setIsExporting(true);
    try {
      await exportWallpaper(artwork, deviceId, exportFormat);
    } finally {
      setIsExporting(false);
    }
  };

  const swatches = [
    { label: 'Ground', hex: artwork.palette.background },
    { label: 'Arabic', hex: artwork.palette.arabicFill },
    { label: 'English', hex: artwork.palette.englishFill },
    ...(artwork.palette.accent ? [{ label: 'Accent', hex: artwork.palette.accent }] : []),
  ];

  const activeDevice = DEVICE_PRESETS[deviceId];

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="inspector-title"
      className="apple-scroll-panel apple-sheet-enter"
      style={{
        position: 'fixed',
        top: '1rem',
        right: '1rem',
        bottom: '1rem',
        zIndex: 50,
        width: 'min(420px, calc(100vw - 2rem))',
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(28px) saturate(180%)',
        WebkitBackdropFilter: 'blur(28px) saturate(180%)',
        border: '1px solid var(--apple-border)',
        boxShadow: 'var(--apple-shadow)',
        borderRadius: '24px',
        overflowY: 'auto',
        padding: '1.4rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.9rem',
        color: 'var(--apple-ink)',
      }}
    >
      <button
        onClick={onClose}
        aria-label="Close artwork inspector"
        style={{
          position: 'sticky',
          top: 0,
          alignSelf: 'flex-end',
          width: '32px',
          height: '32px',
          marginBottom: '-2.25rem',
          borderRadius: '9999px',
          backgroundColor: '#f0f0f2',
          border: 'none',
          color: '#6e6e73',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
          flexShrink: 0,
        }}
      >
        <X size={16} />
      </button>

      {/* Smooth Gallery Tour Prev / Next Bar */}
      {onNavigate && typeof currentIndex === 'number' && typeof totalCount === 'number' && totalCount > 1 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--apple-subtle)',
            borderRadius: '9999px',
            padding: '0.2rem 0.3rem',
            marginRight: '2.4rem',
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate(-1)}
            aria-label="Previous artwork"
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: 'var(--apple-ink)',
              borderRadius: '9999px',
              padding: '0.24rem 0.55rem',
              fontSize: '0.72rem',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.15rem',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={13} /> Prev
          </button>
          <span style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--apple-secondary)' }}>
            {currentIndex + 1} / {totalCount}
          </span>
          <button
            type="button"
            onClick={() => onNavigate(1)}
            aria-label="Next artwork"
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: 'var(--apple-ink)',
              borderRadius: '9999px',
              padding: '0.24rem 0.55rem',
              fontSize: '0.72rem',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.15rem',
              cursor: 'pointer',
            }}
          >
            Next <ChevronRight size={13} />
          </button>
        </div>
      )}

      {/* Compact Zoomable Artwork Preview */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <div
          style={{
            backgroundColor: artwork.palette.background,
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.08)',
            aspectRatio: '1 / 1',
            maxHeight: '215px',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {artwork.pngPreviewUrl ? (
            <img
              src={artwork.pngPreviewUrl}
              alt={artwork.title.en}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${zoom})`,
                transition: 'transform 0.2s ease',
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${zoom})`,
                transition: 'transform 0.2s ease',
              }}
              dangerouslySetInnerHTML={{
                __html: artwork.svg.replace('<svg ', '<svg style="width:100%;height:100%" '),
              }}
            />
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center' }}>
          <button onClick={() => setZoom((z) => Math.max(1, z - 0.25))} style={secondaryPillStyle}>
            <ZoomOut size={13} /> Out
          </button>
          <button onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))} style={secondaryPillStyle}>
            <ZoomIn size={13} /> Zoom
          </button>
          <button onClick={handleShareLink} style={secondaryPillStyle} aria-label="Copy shareable link to artwork">
            {copied ? <Check size={13} color="#047857" /> : <Share2 size={13} />}
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>
      </div>

      {/* Tags & Title */}
      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
        <span style={tagStyle}>{artwork.collection}</span>
        <span style={tagStyle}>{artwork.designStyle}</span>
      </div>

      <div>
        <h2
          id="inspector-title"
          style={{ fontSize: '1.45rem', fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.15 }}
        >
          {artwork.title.en}
        </h2>
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            alignItems: 'baseline',
            marginTop: '0.35rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--apple-secondary)' }}>
            English <strong style={{ color: 'var(--apple-ink)' }}>{artwork.sourceText.en}</strong>
          </span>
          <span style={{ fontSize: '0.84rem', color: 'var(--apple-secondary)' }}>
            Arabic{' '}
            <strong
              dir="rtl"
              style={{ fontFamily: 'var(--font-arabic)', fontSize: '1.25rem', color: 'var(--apple-ink)' }}
            >
              {artwork.sourceText.ar}
            </strong>
          </span>
        </div>
      </div>

      {/* Verified Identity Card (shown only when matched in Khatt Studio's authentic library) */}
      {identity && (
        <div
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: '14px',
            padding: '0.72rem 0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.2rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.7rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#047857',
            }}
          >
            <BadgeCheck size={13} /> {identity.label}
            {identity.reference ? ` · ${identity.reference}` : ''}
          </div>
          <p style={{ fontSize: '0.84rem', color: '#064e3b', lineHeight: 1.42 }}>
            {identity.meaning}
          </p>
        </div>
      )}

      <p style={{ lineHeight: 1.52, color: 'var(--apple-secondary)', fontSize: '0.85rem' }}>
        {artwork.curatorialNote}
      </p>

      {/* Weaving Style */}
      <div
        style={{
          backgroundColor: 'var(--apple-subtle)',
          borderRadius: '14px',
          padding: '0.7rem 0.88rem',
        }}
      >
        <div style={{ fontSize: '0.67rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--apple-tertiary)' }}>
          Weaving · {artwork.weavingStyle}
        </div>
        <p style={{ marginTop: '0.22rem', fontSize: '0.8rem', color: 'var(--apple-ink)', lineHeight: 1.45 }}>
          {artwork.weavingExplanation}
        </p>
      </div>

      {/* Palette */}
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {swatches.map((s) => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.74rem', color: 'var(--apple-secondary)' }}>
            <span
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '9999px',
                backgroundColor: s.hex,
                border: '1px solid rgba(0,0,0,0.12)',
              }}
            />
            {s.label}
          </div>
        ))}
      </div>

      {/* Metadata */}
      <dl
        style={{
          display: 'grid',
          gridTemplateColumns: '72px 1fr',
          gap: '0.3rem 0.55rem',
          fontSize: '0.78rem',
          borderTop: '1px solid var(--apple-border)',
          paddingTop: '0.65rem',
        }}
      >
        <dt style={{ color: 'var(--apple-tertiary)' }}>Creator</dt>
        <dd>{artwork.creator.name}</dd>
        <dt style={{ color: 'var(--apple-tertiary)' }}>Scripts</dt>
        <dd>{artwork.metadata.script}</dd>
        <dt style={{ color: 'var(--apple-tertiary)' }}>Source</dt>
        <dd>{artwork.metadata.provenance}</dd>
      </dl>

      {/* Device-Sized Wallpaper Exporter */}
      <div
        style={{
          backgroundColor: 'var(--apple-subtle)',
          borderRadius: '16px',
          padding: '0.8rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
          marginTop: 'auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--apple-tertiary)' }}>
            Download Wallpaper
          </span>
          <span style={{ fontSize: '0.7rem', color: 'var(--apple-secondary)', fontWeight: 500 }}>
            {activeDevice.dimensionLabel}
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

        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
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
              padding: '0.46rem 0.9rem',
              fontSize: '0.76rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '0.32rem',
              opacity: isExporting ? 0.65 : 1,
              whiteSpace: 'nowrap',
            }}
          >
            <Download size={13} /> {isExporting ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {artwork.collection === 'Visitor Creations' && (onEditArtwork || onDeleteArtwork) && (
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          {onEditArtwork && (
            <button
              onClick={() => onEditArtwork(artwork)}
              style={{ ...secondaryPillStyle, flex: 1, justifyContent: 'center', padding: '0.58rem 0.75rem' }}
            >
              <Pencil size={13} /> Edit
            </button>
          )}
          {onDeleteArtwork && (
            <button
              onClick={() => onDeleteArtwork(artwork)}
              style={{
                ...secondaryPillStyle,
                flex: 1,
                justifyContent: 'center',
                padding: '0.58rem 0.75rem',
                color: '#b91c1c',
              }}
            >
              <Trash2 size={13} /> Remove
            </button>
          )}
        </div>
      )}

      <button
        onClick={() =>
          onCreateSimilar({
            designStyle: artwork.designStyle,
            weavingStyle: artwork.weavingStyle,
            palette: artwork.palette,
            sourceArtworkTitle: artwork.title.en,
          })
        }
        style={{
          backgroundColor: '#1d1d1f',
          color: '#ffffff',
          border: 'none',
          borderRadius: '9999px',
          padding: '0.8rem 1.2rem',
          fontWeight: 500,
          fontSize: '0.86rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.45rem',
        }}
      >
        <Sparkles size={15} />
        Create Something Similar
      </button>
    </aside>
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
  padding: '0.28rem 0.35rem',
  fontSize: '0.7rem',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 0.15s ease',
};

const secondaryPillStyle: React.CSSProperties = {
  backgroundColor: '#f5f5f7',
  border: '1px solid rgba(0,0,0,0.06)',
  color: '#1d1d1f',
  borderRadius: '9999px',
  padding: '0.36rem 0.78rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.32rem',
  fontSize: '0.78rem',
  fontWeight: 500,
};

const tagStyle: React.CSSProperties = {
  fontSize: '0.68rem',
  fontWeight: 500,
  color: '#6e6e73',
  backgroundColor: '#f5f5f7',
  borderRadius: '9999px',
  padding: '0.2rem 0.6rem',
};
