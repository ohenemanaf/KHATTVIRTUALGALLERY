import { useEffect, useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import type { ArtworkV1 } from '../contracts/artwork';

interface ArtworkInspectorProps {
  artwork: ArtworkV1;
  onClose: () => void;
}

export function ArtworkInspector({ artwork, onClose }: ArtworkInspectorProps) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        backgroundColor: 'rgba(10, 12, 16, 0.86)',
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
          border: '1px solid rgba(201, 162, 77, 0.35)',
          borderRadius: '14px',
          maxWidth: '960px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.5rem',
          padding: '1.5rem',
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

        {/* Artwork Preview with Zoom */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div
            style={{
              backgroundColor: artwork.palette.background,
              borderRadius: '10px',
              overflow: 'hidden',
              border: '1px solid rgba(201, 162, 77, 0.25)',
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
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: '#f8f5ef',
                borderRadius: '6px',
                padding: '0.4rem 0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.85rem',
              }}
            >
              <ZoomOut size={16} /> Zoom Out
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: '#f8f5ef',
                borderRadius: '6px',
                padding: '0.4rem 0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.85rem',
              }}
            >
              <ZoomIn size={16} /> Zoom In
            </button>
          </div>
        </div>

        {/* Metadata & Curatorial Note */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingTop: '0.5rem' }}>
          <span
            style={{
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              letterSpacing: '0.12em',
              color: '#c9a24d',
            }}
          >
            {artwork.category}
          </span>
          <div>
            <h2
              id="inspector-title"
              style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 600 }}
            >
              {artwork.title.en}
            </h2>
            <p
              dir="rtl"
              style={{
                fontFamily: 'var(--font-arabic)',
                fontSize: '1.6rem',
                color: '#c9a24d',
                marginTop: '0.2rem',
              }}
            >
              {artwork.title.ar}
            </p>
          </div>

          <p style={{ lineHeight: 1.6, color: '#d6d1c7', fontSize: '0.95rem' }}>
            {artwork.curatorialNote}
          </p>

          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr',
              gap: '0.5rem 1rem',
              fontSize: '0.85rem',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: '1rem',
            }}
          >
            <dt style={{ color: '#9ca3af' }}>Creator</dt>
            <dd>
              {artwork.creator.name} ({artwork.creator.origin})
            </dd>
            <dt style={{ color: '#9ca3af' }}>Medium</dt>
            <dd>{artwork.metadata.medium}</dd>
            <dt style={{ color: '#9ca3af' }}>Scripts</dt>
            <dd>{artwork.metadata.script}</dd>
            <dt style={{ color: '#9ca3af' }}>Dimensions</dt>
            <dd>{artwork.metadata.dimensionsCm}</dd>
            <dt style={{ color: '#9ca3af' }}>Provenance</dt>
            <dd>{artwork.metadata.provenance}</dd>
          </dl>
        </div>
      </div>
    </div>
  );
}
