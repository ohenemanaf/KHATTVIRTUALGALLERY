import { BadgeCheck, Sparkles } from 'lucide-react';
import { ARTWORKS } from '../data/artworks';
import { lookupVerifiedIdentity } from '../data/khattStudioData';
import type { ArtworkV1 } from '../contracts/artwork';

interface WebGLFallbackProps {
  artworks?: ArtworkV1[];
  onSelectArtwork: (artwork: ArtworkV1) => void;
  onOpenStudio?: () => void;
}

export function WebGLFallback({
  artworks = ARTWORKS,
  onSelectArtwork,
  onOpenStudio,
}: WebGLFallbackProps) {
  const displayArtworks = artworks.length > 0 ? artworks : ARTWORKS;

  return (
    <div style={{ padding: '2.5rem 1.5rem', maxWidth: '1080px', margin: '0 auto', overflowY: 'auto', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 600, letterSpacing: '-0.03em', color: 'var(--apple-ink)' }}>
            KhattVirtualGallery
          </h1>
          <p style={{ marginTop: '0.35rem', color: 'var(--apple-secondary)', fontSize: '0.96rem' }}>
            3D WebGL is unavailable on this device. Explore the curated collection and studio below.
          </p>
        </div>
        {onOpenStudio && (
          <button
            onClick={onOpenStudio}
            style={{
              backgroundColor: '#1d1d1f',
              color: '#ffffff',
              border: 'none',
              borderRadius: '9999px',
              padding: '0.68rem 1.2rem',
              fontSize: '0.88rem',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              cursor: 'pointer',
            }}
          >
            <Sparkles size={15} /> Create Artwork
          </button>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
          gap: '1.25rem',
          marginTop: '1.75rem',
        }}
      >
        {displayArtworks.map((art) => {
          const identity = lookupVerifiedIdentity(art.sourceText.en, art.sourceText.ar);
          const thumbSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.svg)}`;
          return (
            <button
              key={art.id}
              onClick={() => onSelectArtwork(art)}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--apple-border)',
                boxShadow: 'var(--apple-pill-shadow)',
                borderRadius: '20px',
                padding: '0.9rem',
                textAlign: 'left',
                color: 'var(--apple-ink)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  borderRadius: '12px',
                  overflow: 'hidden',
                  aspectRatio: '1 / 1',
                  width: '100%',
                  backgroundColor: art.palette.background,
                }}
              >
                <img
                  src={thumbSrc}
                  alt={art.title.en}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.96rem', marginTop: '0.15rem' }}>{art.title.en}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--apple-secondary)' }}>
                {art.sourceText.en} · <span dir="rtl">{art.sourceText.ar}</span>
              </div>
              {identity && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.72rem', color: '#047857' }}>
                  <BadgeCheck size={12} /> {identity.meaning}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
