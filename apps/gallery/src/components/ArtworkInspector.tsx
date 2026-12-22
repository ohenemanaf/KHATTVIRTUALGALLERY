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
        backgroundColor: 'rgba(10, 12, 16, 0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#14171d',
          border: '1px solid rgba(201, 162, 77, 0.38)',
          borderRadius: '14px',
          maxWidth: '1020px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.75rem',
          padding: '1.75rem',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close artwork inspector"
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.15)',
            color: '#f8f5ef',
            borderRadius: '8px',
            padding: '0.4rem',
            display: 'flex',
          }}
        >
          <X size={20} />
        </button>

        {/* Left: Large Artwork Preview with Zoom */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div
            style={{
              backgroundColor: artwork.palette.background,
              borderRadius: '10px',
              overflow: 'hidden',
              border: '1px solid rgba(201, 162, 77, 0.28)',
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
                transition: 'transform 0.2s ease',
              }}
              dangerouslySetInnerHTML={{ __html: artwork.svg }}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button
              onClick={() => setZoom((z) => Math.max(1, z - 0.25))}
              style={zoomBtnStyle}
            >
              <ZoomOut size={16} /> Zoom Out
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
              style={zoomBtnStyle}
            >
              <ZoomIn size={16} /> Zoom In
            </button>
          </div>
        </div>

        {/* Right: Exhibition Details & CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingTop: '0.25rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={badgeStyle}>{artwork.collection}</span>
            <span style={{ ...badgeStyle, borderColor: 'rgba(255,255,255,0.2)', color: '#cbd5e1' }}>
              {artwork.designStyle}
            </span>
          </div>

          <div>
            <h2
              id="inspector-title"
              style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 600 }}
            >
              {artwork.title.en}
            </h2>
            <div
              style={{
                display: 'flex',
                gap: '1.25rem',
                alignItems: 'baseline',
                marginTop: '0.35rem',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '0.9rem', color: '#9ca3af' }}>
                English: <strong style={{ color: '#f8f5ef' }}>{artwork.sourceText.en}</strong>
              </span>
              <span style={{ fontSize: '0.9rem', color: '#9ca3af' }}>
                Arabic:{' '}
                <strong
                  dir="rtl"
                  style={{ fontFamily: 'var(--font-arabic)', fontSize: '1.35rem', color: '#c9a24d' }}
                >
                  {artwork.sourceText.ar}
                </strong>
              </span>
            </div>
          </div>

          <p style={{ lineHeight: 1.6, color: '#d6d1c7', fontSize: '0.95rem' }}>
            {artwork.curatorialNote}
          </p>

          {/* Weaving Style Explanation */}
          <div
            style={{
              backgroundColor: 'rgba(201, 162, 77, 0.08)',
              border: '1px solid rgba(201, 162, 77, 0.25)',
              borderRadius: '8px',
              padding: '0.75rem 0.9rem',
            }}
          >
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#c9a24d' }}>
              Weaving Style — {artwork.weavingStyle}
            </div>
            <p style={{ marginTop: '0.3rem', fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.5 }}>
              {artwork.weavingExplanation}
            </p>
          </div>

          {/* Colour Palette */}
          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#9ca3af', marginBottom: '0.4rem' }}>
              Colour Palette
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              {swatches.map((s) => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem' }}>
                  <span
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '4px',
                      backgroundColor: s.hex,
                      border: '1px solid rgba(255,255,255,0.25)',
                    }}
                  />
                  <span style={{ color: '#cbd5e1' }}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Creator & Source Metadata */}
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr',
              gap: '0.4rem 1rem',
              fontSize: '0.85rem',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: '0.85rem',
            }}
          >
            <dt style={{ color: '#9ca3af' }}>Creator</dt>
            <dd>{artwork.creator.name} ({artwork.creator.origin})</dd>
            <dt style={{ color: '#9ca3af' }}>Scripts</dt>
            <dd>{artwork.metadata.script}</dd>
            <dt style={{ color: '#9ca3af' }}>Provenance</dt>
            <dd>{artwork.metadata.provenance}</dd>
          </dl>

          {/* Download & Create Actions */}
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
            <button
              onClick={handleDownloadPng}
              style={{
                flex: 1,
                minWidth: '140px',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#f8f5ef',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '10px',
                padding: '0.75rem 1rem',
                fontWeight: 500,
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
              }}
            >
              <Download size={16} />
              Download PNG
            </button>
            <button
              onClick={handleDownloadSvg}
              style={{
                flex: 1,
                minWidth: '140px',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#f8f5ef',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '10px',
                padding: '0.75rem 1rem',
                fontWeight: 500,
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
              }}
            >
              <Download size={16} />
              Download SVG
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
              backgroundColor: '#c9a24d',
              color: '#101216',
              border: 'none',
              borderRadius: '10px',
              padding: '0.85rem 1.25rem',
              fontWeight: 600,
              fontSize: '0.95rem',
              letterSpacing: '0.06em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            <Sparkles size={18} />
            CREATE SOMETHING SIMILAR
          </button>
        </div>
      </div>
    </div>
  );
}

const zoomBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.08)',
  border: '1px solid rgba(255,255,255,0.15)',
  color: '#f8f5ef',
  borderRadius: '6px',
  padding: '0.4rem 0.75rem',
  display: 'flex',
  alignItems: 'center',
  gap: '0.35rem',
  fontSize: '0.85rem',
};

const badgeStyle: React.CSSProperties = {
  fontSize: '0.72rem',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: '#c9a24d',
  border: '1px solid rgba(201, 162, 77, 0.35)',
  borderRadius: '999px',
  padding: '0.2rem 0.65rem',
};
