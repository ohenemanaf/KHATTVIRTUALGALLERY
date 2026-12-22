import { useState } from 'react';
import { Compass, Eye, Info, X } from 'lucide-react';
import { HALL_LIST } from '../data/halls';
import { ARTWORKS } from '../data/artworks';
import type { ArtworkV1, HallId } from '../contracts/artwork';

interface HallDirectoryModalProps {
  activeHall: HallId;
  onClose: () => void;
  onSelectHall: (hallId: HallId) => void;
  onInspectArtwork: (artwork: ArtworkV1) => void;
}

export function HallDirectoryModal({
  activeHall,
  onClose,
  onSelectHall,
  onInspectArtwork,
}: HallDirectoryModalProps) {
  const [selectedCollection, setSelectedCollection] = useState<string>('All');
  const collections = ['All', ...Array.from(new Set(ARTWORKS.map((a) => a.collection)))];

  const filteredArtworks =
    selectedCollection === 'All'
      ? ARTWORKS
      : ARTWORKS.filter((a) => a.collection === selectedCollection);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Exhibition Directory"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
        backgroundColor: 'rgba(10, 12, 16, 0.85)',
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
          padding: '1.75rem',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close exhibition directory"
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

        {/* Exhibition Information */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#c9a24d', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            <Info size={14} /> Exhibition Directory &amp; Curatorial Guide
          </div>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginTop: '0.25rem' }}>
            Arabic–English Interwoven Typography
          </h2>
          <p style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.55, marginTop: '0.4rem', maxWidth: '72ch' }}>
            Explore six architectural halls showcasing original bilingual name compositions. Visit any hall in 3D or browse by collection below to inspect weaving techniques and launch your own creation.
          </p>
        </div>

        {/* Hall Directory */}
        <h3 style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#9ca3af', marginBottom: '0.65rem' }}>
          Museum Halls
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '0.75rem',
            marginBottom: '1.75rem',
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
                  backgroundColor: isCurrent ? 'rgba(201, 162, 77, 0.16)' : 'rgba(255,255,255,0.03)',
                  border: isCurrent ? '1px solid #c9a24d' : '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  textAlign: 'left',
                  color: '#f8f5ef',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{h.name}</span>
                  <Compass size={15} color="#c9a24d" />
                </div>
                <span dir="rtl" style={{ fontFamily: 'var(--font-arabic)', color: '#c9a24d', fontSize: '0.95rem' }}>
                  {h.arabicName}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{h.subtitle}</span>
              </button>
            );
          })}
        </div>

        {/* Collection Filter & Artwork Browsing */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <h3 style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#9ca3af' }}>
            Browse by Collection
          </h3>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {collections.map((col) => (
              <button
                key={col}
                onClick={() => setSelectedCollection(col)}
                style={{
                  backgroundColor: selectedCollection === col ? '#c9a24d' : 'rgba(255,255,255,0.06)',
                  color: selectedCollection === col ? '#101216' : '#cbd5e1',
                  border: 'none',
                  borderRadius: '999px',
                  padding: '0.3rem 0.75rem',
                  fontSize: '0.78rem',
                  fontWeight: selectedCollection === col ? 600 : 400,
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
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '0.85rem',
          }}
        >
          {filteredArtworks.map((art) => (
            <div
              key={art.id}
              style={{
                backgroundColor: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px',
                padding: '0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{art.title.en}</div>
              <div style={{ fontSize: '0.8rem', color: '#c9a24d' }}>{art.weavingStyle}</div>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                {art.sourceText.en} • <span dir="rtl">{art.sourceText.ar}</span>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onInspectArtwork(art);
                }}
                style={{
                  marginTop: 'auto',
                  backgroundColor: 'rgba(201, 162, 77, 0.15)',
                  border: '1px solid rgba(201, 162, 77, 0.4)',
                  color: '#f8f5ef',
                  borderRadius: '6px',
                  padding: '0.4rem 0.65rem',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                }}
              >
                <Eye size={14} /> Inspect
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
