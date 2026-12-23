import { useState } from 'react';
import { BadgeCheck, Compass, Eye, X } from 'lucide-react';
import { HALL_LIST } from '../data/halls';
import { ARTWORKS } from '../data/artworks';
import { lookupVerifiedIdentity } from '../data/khattStudioData';
import type { ArtworkV1, HallId } from '../contracts/artwork';

interface HallDirectoryModalProps {
  activeHall: HallId;
  artworks?: ArtworkV1[];
  onClose: () => void;
  onSelectHall: (hallId: HallId) => void;
  onInspectArtwork: (artwork: ArtworkV1) => void;
  onOpenFullRotunda?: () => void;
}

export function HallDirectoryModal({
  activeHall,
  artworks = ARTWORKS,
  onClose,
  onSelectHall,
  onInspectArtwork,
  onOpenFullRotunda,
}: HallDirectoryModalProps) {
  const [selectedCollection, setSelectedCollection] = useState<string>('All');
  const displayArtworks = artworks.length > 0 ? artworks : ARTWORKS;
  const collections = ['All', ...Array.from(new Set(displayArtworks.map((a) => a.collection)))];

  const filteredArtworks =
    selectedCollection === 'All'
      ? displayArtworks
      : displayArtworks.filter((a) => a.collection === selectedCollection);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Exhibition Directory"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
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
        className="apple-scroll-panel apple-sheet-enter"
        style={{
          backgroundColor: 'var(--apple-surface)',
          border: '1px solid var(--apple-border)',
          boxShadow: 'var(--apple-shadow)',
          borderRadius: '24px',
          maxWidth: '960px',
          width: '100%',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '2rem',
          position: 'relative',
          color: 'var(--apple-ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close exhibition directory"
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

        <div style={{ marginBottom: '1.75rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--apple-tertiary)' }}>
            Directory
          </div>
          <h2 style={{ fontSize: '1.85rem', fontWeight: 600, letterSpacing: '-0.025em', marginTop: '0.2rem' }}>
            Grand Mosque &amp; Exhibition Guide
          </h2>
          <p style={{ color: 'var(--apple-secondary)', fontSize: '0.92rem', lineHeight: 1.55, marginTop: '0.35rem', maxWidth: '64ch' }}>
            Walk smoothly to any area of the mosque or browse curated Islamic heritage masterpieces and Arabic–English interwoven artworks below.
          </p>
          {onOpenFullRotunda && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullRotunda();
              }}
              style={{
                marginTop: '0.85rem',
                backgroundColor: '#0e4c4b',
                color: '#ffffff',
                border: 'none',
                borderRadius: '9999px',
                padding: '0.52rem 1.05rem',
                fontSize: '0.8rem',
                fontWeight: 500,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                cursor: 'pointer',
              }}
            >
              <Compass size={14} /> Explore All {displayArtworks.length} Works in Grand Circular Rotunda
            </button>
          )}
        </div>

        <h3 style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--apple-tertiary)', marginBottom: '0.7rem' }}>
          Walkthrough Landmarks
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '0.75rem',
            marginBottom: '2rem',
          }}
        >
          {HALL_LIST.map((h) => {
            const isCurrent = h.id === activeHall;
            return (
              <button
                key={h.id}
                onClick={() => {
                  onSelectHall(h.id);
                  onClose();
                }}
                style={{
                  backgroundColor: isCurrent ? '#1d1d1f' : 'var(--apple-subtle)',
                  color: isCurrent ? '#ffffff' : 'var(--apple-ink)',
                  border: '1px solid var(--apple-border)',
                  borderRadius: '16px',
                  padding: '1rem 1.1rem',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.94rem' }}>{h.name}</span>
                  <Compass size={15} opacity={0.7} />
                </div>
                <span dir="rtl" style={{ fontFamily: 'var(--font-arabic)', fontSize: '0.98rem', opacity: 0.75 }}>
                  {h.arabicName}
                </span>
                <span style={{ fontSize: '0.8rem', opacity: 0.65 }}>{h.subtitle}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem' }}>
          <h3 style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--apple-tertiary)' }}>
            Artworks by Collection ({filteredArtworks.length})
          </h3>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {collections.map((col) => (
              <button
                key={col}
                onClick={() => setSelectedCollection(col)}
                style={{
                  backgroundColor: selectedCollection === col ? '#1d1d1f' : '#f5f5f7',
                  color: selectedCollection === col ? '#ffffff' : '#6e6e73',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.36rem 0.8rem',
                  fontSize: '0.78rem',
                  fontWeight: 500,
                }}
              >
                {col}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '0.9rem',
          }}
        >
          {filteredArtworks.map((art) => {
            const identity = lookupVerifiedIdentity(art.sourceText.en, art.sourceText.ar);
            const thumbSrc = art.pngPreviewUrl
              ? art.pngPreviewUrl
              : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.svg)}`;
            return (
              <div
                key={art.id}
                style={{
                  backgroundColor: 'var(--apple-subtle)',
                  borderRadius: '18px',
                  padding: '0.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    aspectRatio: '1 / 1',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    backgroundColor: art.palette.background,
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.06)',
                  }}
                >
                  <img
                    src={thumbSrc}
                    alt={art.title.en}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', lineHeight: 1.25 }}>{art.title.en}</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--apple-secondary)' }}>
                  {art.sourceText.en} · <span dir="rtl">{art.sourceText.ar}</span>
                </div>
                {identity && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.68rem',
                      color: '#047857',
                      lineHeight: 1.25,
                    }}
                  >
                    <BadgeCheck size={11} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {identity.meaning}
                    </span>
                  </div>
                )}
                <button
                  onClick={() => {
                    onClose();
                    onInspectArtwork(art);
                  }}
                  style={{
                    marginTop: 'auto',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--apple-border)',
                    color: 'var(--apple-ink)',
                    borderRadius: '9999px',
                    padding: '0.42rem 0.78rem',
                    fontSize: '0.78rem',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.32rem',
                  }}
                >
                  <Eye size={13} /> Inspect
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
