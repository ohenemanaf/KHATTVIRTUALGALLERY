import { useEffect, useState } from 'react';
import { Download, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { ArtworkV1, StudioInspiration } from '../contracts/artwork';

interface ArtworkInspectorProps {
  artwork: ArtworkV1;
  onClose: () => void;
  onCreateSimilar: (inspiration: StudioInspiration) => void;
}

export function ArtworkInspector({
  artwork,
  onClose,
  onCreateSimilar,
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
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
          maxWidth: '980px',
          width: '100%',
          maxHeight: '90vh',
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
          aria-label="Close artwork inspector"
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

        {/* Left: Artwork Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div
            style={{
              backgroundColor: artwork.palette.background,
              borderRadius: '18px',
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
              aspectRatio: '1 / 1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                transform: `scale(${zoom})`,
                transition: 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)',
              }}
              dangerouslySetInnerHTML={{ __html: artwork.svg }}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button onClick={() => setZoom((z) => Math.max(1, z - 0.25))} style={secondaryPillStyle}>
              <ZoomOut size={15} /> Zoom Out
            </button>
            <button onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))} style={secondaryPillStyle}>
              <ZoomIn size={15} /> Zoom In
            </button>
          </div>
        </div>

        {/* Right: Details, Download & Create CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', paddingTop: '0.25rem' }}>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <span style={tagStyle}>{artwork.collection}</span>
            <span style={tagStyle}>{artwork.designStyle}</span>
          </div>

          <div>
            <h2
              id="inspector-title"
              style={{ fontSize: '1.85rem', fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.15 }}
            >
              {artwork.title.en}
            </h2>
            <div
              style={{
                display: 'flex',
                gap: '1.25rem',
                alignItems: 'baseline',
                marginTop: '0.45rem',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '0.88rem', color: 'var(--apple-secondary)' }}>
                English <strong style={{ color: 'var(--apple-ink)', fontWeight: 600 }}>{artwork.sourceText.en}</strong>
              </span>
              <span style={{ fontSize: '0.88rem', color: 'var(--apple-secondary)' }}>
                Arabic{' '}
                <strong
                  dir="rtl"
                  style={{ fontFamily: 'var(--font-arabic)', fontSize: '1.35rem', color: 'var(--apple-ink)' }}
                >
                  {artwork.sourceText.ar}
                </strong>
              </span>
            </div>
          </div>

          <p style={{ lineHeight: 1.6, color: 'var(--apple-secondary)', fontSize: '0.94rem' }}>
            {artwork.curatorialNote}
          </p>

          {/* Weaving Style Card */}
          <div
            style={{
              backgroundColor: 'var(--apple-subtle)',
              borderRadius: '14px',
              padding: '0.9rem 1.05rem',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--apple-tertiary)' }}>
              Weaving Style · {artwork.weavingStyle}
            </div>
            <p style={{ marginTop: '0.3rem', fontSize: '0.87rem', color: 'var(--apple-ink)', lineHeight: 1.5 }}>
              {artwork.weavingExplanation}
            </p>
          </div>

          {/* Colour Palette */}
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--apple-tertiary)', marginBottom: '0.45rem' }}>
              Palette
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {swatches.map((s) => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--apple-secondary)' }}>
                  <span
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '9999px',
                      backgroundColor: s.hex,
                      border: '1px solid rgba(0,0,0,0.12)',
                    }}
                  />
                  {s.label}
                </div>
              ))}
            </div>
          </div>

          {/* Metadata Rows */}
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: '96px 1fr',
              gap: '0.45rem 0.75rem',
              fontSize: '0.84rem',
              borderTop: '1px solid var(--apple-border)',
              paddingTop: '0.95rem',
            }}
          >
            <dt style={{ color: 'var(--apple-tertiary)' }}>Creator</dt>
            <dd style={{ color: 'var(--apple-ink)' }}>{artwork.creator.name} ({artwork.creator.origin})</dd>
            <dt style={{ color: 'var(--apple-tertiary)' }}>Scripts</dt>
            <dd style={{ color: 'var(--apple-ink)' }}>{artwork.metadata.script}</dd>
            <dt style={{ color: 'var(--apple-tertiary)' }}>Provenance</dt>
            <dd style={{ color: 'var(--apple-ink)' }}>{artwork.metadata.provenance}</dd>
          </dl>

          {/* Actions: Download + Create Something Similar */}
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
            <button onClick={handleDownloadPng} style={{ ...secondaryPillStyle, flex: 1, minWidth: '135px', justifyContent: 'center', padding: '0.72rem 1rem' }}>
              <Download size={15} /> Download PNG
            </button>
            <button onClick={handleDownloadSvg} style={{ ...secondaryPillStyle, flex: 1, minWidth: '135px', justifyContent: 'center', padding: '0.72rem 1rem' }}>
              <Download size={15} /> Download SVG
            </button>
          </div>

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
              padding: '0.88rem 1.4rem',
              fontWeight: 500,
              fontSize: '0.92rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            <Sparkles size={16} />
            Create Something Similar
          </button>
        </div>
      </div>
    </div>
  );
}

const secondaryPillStyle: React.CSSProperties = {
  backgroundColor: '#f5f5f7',
  border: '1px solid rgba(0,0,0,0.06)',
  color: '#1d1d1f',
  borderRadius: '9999px',
  padding: '0.48rem 0.9rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.38rem',
  fontSize: '0.83rem',
  fontWeight: 500,
};

const tagStyle: React.CSSProperties = {
  fontSize: '0.72rem',
  fontWeight: 500,
  color: '#6e6e73',
  backgroundColor: '#f5f5f7',
  borderRadius: '9999px',
  padding: '0.26rem 0.72rem',
};
