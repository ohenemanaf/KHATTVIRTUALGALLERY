import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { StudioInspiration } from '../contracts/artwork';

interface CreationStudioModalProps {
  inspiration: StudioInspiration;
  onClose: () => void;
}

/**
 * Creation Studio handoff modal.
 * Transfers inspiration settings (style, weaving style, palette) while requiring
 * the visitor to enter their own English and Arabic text.
 */
export function CreationStudioModal({
  inspiration,
  onClose,
}: CreationStudioModalProps) {
  const [englishText, setEnglishText] = useState('');
  const [arabicText, setArabicText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const canPreview = englishText.trim().length > 0 && arabicText.trim().length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Creation Studio"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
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
          border: '1px solid rgba(201, 162, 77, 0.4)',
          borderRadius: '14px',
          maxWidth: '640px',
          width: '100%',
          padding: '1.75rem',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close creation studio"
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#c9a24d', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          <Sparkles size={14} /> Creation Studio
        </div>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.85rem', marginTop: '0.25rem' }}>
          Compose Your Own Interwoven Artwork
        </h2>
        <p style={{ color: '#cbd5e1', fontSize: '0.9rem', marginTop: '0.35rem', lineHeight: 1.5 }}>
          Inspired by <strong>{inspiration.sourceArtworkTitle}</strong> ({inspiration.designStyle} • {inspiration.weavingStyle}). Enter your own English and Arabic text below to begin.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canPreview) setSubmitted(true);
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}
        >
          <div>
            <label htmlFor="studio-en" style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
              Your English Text
            </label>
            <input
              id="studio-en"
              type="text"
              required
              placeholder="e.g. YOUR NAME"
              value={englishText}
              onChange={(e) => {
                setEnglishText(e.target.value);
                setSubmitted(false);
              }}
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="studio-ar" style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
              Your Arabic Text
            </label>
            <input
              id="studio-ar"
              type="text"
              dir="rtl"
              required
              placeholder="مثال: اسمك"
              value={arabicText}
              onChange={(e) => {
                setArabicText(e.target.value);
                setSubmitted(false);
              }}
              style={{ ...inputStyle, fontFamily: 'var(--font-arabic)', fontSize: '1.25rem' }}
            />
          </div>

          {submitted && canPreview && (
            <div
              style={{
                backgroundColor: inspiration.palette.background,
                border: '1px solid rgba(201, 162, 77, 0.35)',
                borderRadius: '10px',
                padding: '1.5rem',
                textAlign: 'center',
              }}
            >
              <div dir="rtl" style={{ fontFamily: 'var(--font-arabic)', fontSize: '2.5rem', color: inspiration.palette.arabicFill }}>
                {arabicText}
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', letterSpacing: '0.18em', color: inspiration.palette.englishFill, marginTop: '0.25rem' }}>
                {englishText.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.75rem' }}>
                Preview using {inspiration.weavingStyle} • Full vector weaving engine connects in Phase 3
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!canPreview}
            style={{
              backgroundColor: canPreview ? '#c9a24d' : 'rgba(201, 162, 77, 0.3)',
              color: '#101216',
              border: 'none',
              borderRadius: '10px',
              padding: '0.8rem 1.25rem',
              fontWeight: 600,
              fontSize: '0.92rem',
              cursor: canPreview ? 'pointer' : 'not-allowed',
            }}
          >
            Generate Composition Preview
          </button>
        </form>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  backgroundColor: '#0e1015',
  border: '1px solid rgba(255,255,255,0.18)',
  borderRadius: '8px',
  padding: '0.65rem 0.85rem',
  color: '#f8f5ef',
  fontSize: '1rem',
};
