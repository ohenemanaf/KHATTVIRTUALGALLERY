import { ARTWORKS } from '../data/artworks';
import type { ArtworkV1 } from '../contracts/artwork';

interface WebGLFallbackProps {
  onSelectArtwork: (artwork: ArtworkV1) => void;
}

export function WebGLFallback({ onSelectArtwork }: WebGLFallbackProps) {
  return (
    <div style={{ padding: '2.5rem 1.5rem', maxWidth: '1040px', margin: '0 auto', overflowY: 'auto', height: '100%' }}>
      <h1 style={{ fontSize: '2.2rem', fontWeight: 600, letterSpacing: '-0.03em', color: 'var(--apple-ink)' }}>
        KhattVirtualGallery
      </h1>
      <p style={{ marginTop: '0.4rem', color: 'var(--apple-secondary)', fontSize: '0.98rem' }}>
        3D WebGL is unavailable on this device. Explore the curated collection below.
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '1.25rem',
          marginTop: '1.75rem',
        }}
      >
        {ARTWORKS.map((art) => (
          <button
            key={art.id}
            onClick={() => onSelectArtwork(art)}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid var(--apple-border)',
              boxShadow: 'var(--apple-pill-shadow)',
              borderRadius: '20px',
              padding: '1rem',
              textAlign: 'left',
              color: 'var(--apple-ink)',
            }}
          >
            <div style={{ borderRadius: '12px', overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: art.svg }} />
            <div style={{ marginTop: '0.85rem', fontWeight: 600, fontSize: '0.96rem' }}>{art.title.en}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--apple-secondary)', marginTop: '0.15rem' }}>{art.category}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
