import { ARTWORKS } from '../data/artworks';
import type { ArtworkV1 } from '../contracts/artwork';

interface WebGLFallbackProps {
  onSelectArtwork: (artwork: ArtworkV1) => void;
}

export function WebGLFallback({ onSelectArtwork }: WebGLFallbackProps) {
  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto', overflowY: 'auto', height: '100%' }}>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.2rem', color: '#c9a24d' }}>
        KhattVirtualGallery
      </h1>
      <p style={{ marginTop: '0.5rem', color: '#d6d1c7' }}>
        3D WebGL rendering is unavailable on this device. You can still explore the curated
        collection below.
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '1.25rem',
          marginTop: '1.5rem',
        }}
      >
        {ARTWORKS.map((art) => (
          <button
            key={art.id}
            onClick={() => onSelectArtwork(art)}
            style={{
              background: '#161920',
              border: '1px solid rgba(201,162,77,0.3)',
              borderRadius: '10px',
              padding: '1rem',
              textAlign: 'left',
              color: '#f8f5ef',
            }}
          >
            <div dangerouslySetInnerHTML={{ __html: art.svg }} />
            <div style={{ marginTop: '0.75rem', fontWeight: 600 }}>{art.title.en}</div>
            <div style={{ fontSize: '0.85rem', color: '#c9a24d' }}>{art.category}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
