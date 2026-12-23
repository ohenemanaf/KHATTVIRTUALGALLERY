import { useEffect, useState } from 'react';
import { Download, Pencil, Sparkles, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { ArtworkV1, StudioInspiration } from '../contracts/artwork';

interface ArtworkInspectorProps {
  artwork: ArtworkV1;
  onClose: () => void;
  onCreateSimilar: (inspiration: StudioInspiration) => void;
  onEditArtwork?: (artwork: ArtworkV1) => void;
  onDeleteArtwork?: (artwork: ArtworkV1) => void;
}

/**
 * Apple-style floating frosted side sheet anchored to the right so visitors
 * keep seeing the artwork hanging live on the white mosque wall while reading
 * its identity, weaving style, palette, downloads, and creation CTA.
 */
export function ArtworkInspector({
  artwork,
  onClose,
  onCreateSimilar,
  onEditArtwork,
  onDeleteArtwork,
}: ArtworkInspectorProps) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownloadSvg = () => {
    const blob = new Blob([artwork.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${artwork.slug}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const img = new Image();
    const sizedSvg = artwork.svg.includes('width=')
      ? artwork.svg
      : artwork.svg.replace('<svg ', '<svg width="1600" height="1600" ');
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1600;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1600, 1600);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${artwork.slug}.png`;
        a.click();
      }
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sizedSvg)}`;
  };

  const swatches = [
    { label: 'Ground', hex: artwork.palette.background },
    { label: 'Arabic', hex: artwork.palette.arabicFill },
    { label: 'English', hex: artwork.palette.englishFill },
    ...(artwork.palette.accent ? [{ label: 'Accent', hex: artwork.palette.accent }] : []),
  ];

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="inspector-title"
      style={{
        position: 'fixed',
        top: '1rem',
        right: '1rem',
        bottom: '1rem',
        zIndex: 50,
        width: 'min(410px, calc(100vw - 2rem))',
        backgroundColor: 'rgba(255, 255, 255, 0.86)',
        backdropFilter: 'blur(28px) saturate(180%)',
        WebkitBackdropFilter: 'blur(28px) saturate(180%)',
        border: '1px solid var(--apple-border)',
        boxShadow: 'var(--apple-shadow)',
        borderRadius: '24px',
        overflowY: 'auto',
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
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

      {/* Compact Zoomable Artwork Preview */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        <div
          style={{
            backgroundColor: artwork.palette.background,
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.08)',
            aspectRatio: '1 / 1',
            maxHeight: '220px',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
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
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center' }}>
          <button onClick={() => setZoom((z) => Math.max(1, z - 0.25))} style={secondaryPillStyle}>
            <ZoomOut size={13} /> Out
          </button>
          <button onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))} style={secondaryPillStyle}>
            <ZoomIn size={13} /> Zoom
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
          style={{ fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.15 }}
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

      <p style={{ lineHeight: 1.55, color: 'var(--apple-secondary)', fontSize: '0.88rem' }}>
        {artwork.curatorialNote}
      </p>

      {/* Weaving Style */}
      <div
        style={{
          backgroundColor: 'var(--apple-subtle)',
          borderRadius: '14px',
          padding: '0.75rem 0.9rem',
        }}
      >
        <div style={{ fontSize: '0.68rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--apple-tertiary)' }}>
          Weaving · {artwork.weavingStyle}
        </div>
        <p style={{ marginTop: '0.25rem', fontSize: '0.82rem', color: 'var(--apple-ink)', lineHeight: 1.48 }}>
          {artwork.weavingExplanation}
        </p>
      </div>

      {/* Palette */}
      <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {swatches.map((s) => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.32rem', fontSize: '0.76rem', color: 'var(--apple-secondary)' }}>
            <span
              style={{
                width: '15px',
                height: '15px',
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
          gridTemplateColumns: '80px 1fr',
          gap: '0.35rem 0.6rem',
          fontSize: '0.8rem',
          borderTop: '1px solid var(--apple-border)',
          paddingTop: '0.75rem',
        }}
      >
        <dt style={{ color: 'var(--apple-tertiary)' }}>Creator</dt>
        <dd>{artwork.creator.name}</dd>
        <dt style={{ color: 'var(--apple-tertiary)' }}>Scripts</dt>
        <dd>{artwork.metadata.script}</dd>
        <dt style={{ color: 'var(--apple-tertiary)' }}>Source</dt>
        <dd>{artwork.metadata.provenance}</dd>
      </dl>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '0.45rem', marginTop: 'auto', paddingTop: '0.25rem' }}>
        <button onClick={handleDownloadPng} style={{ ...secondaryPillStyle, flex: 1, justifyContent: 'center', padding: '0.65rem 0.75rem' }}>
          <Download size={14} /> PNG
        </button>
        <button onClick={handleDownloadSvg} style={{ ...secondaryPillStyle, flex: 1, justifyContent: 'center', padding: '0.65rem 0.75rem' }}>
          <Download size={14} /> SVG
        </button>
      </div>

      {artwork.collection === 'Visitor Creations' && (onEditArtwork || onDeleteArtwork) && (
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          {onEditArtwork && (
            <button
              onClick={() => onEditArtwork(artwork)}
              style={{ ...secondaryPillStyle, flex: 1, justifyContent: 'center', padding: '0.6rem 0.75rem' }}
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
                padding: '0.6rem 0.75rem',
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
          padding: '0.82rem 1.2rem',
          fontWeight: 500,
          fontSize: '0.88rem',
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

const secondaryPillStyle: React.CSSProperties = {
  backgroundColor: '#f5f5f7',
  border: '1px solid rgba(0,0,0,0.06)',
  color: '#1d1d1f',
  borderRadius: '9999px',
  padding: '0.38rem 0.78rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.32rem',
  fontSize: '0.78rem',
  fontWeight: 500,
};

const tagStyle: React.CSSProperties = {
  fontSize: '0.7rem',
  fontWeight: 500,
  color: '#6e6e73',
  backgroundColor: '#f5f5f7',
  borderRadius: '9999px',
  padding: '0.22rem 0.65rem',
};
