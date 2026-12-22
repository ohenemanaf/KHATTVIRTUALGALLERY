import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { StudioInspiration } from '../contracts/artwork';

interface CreationStudioModalProps {
  inspiration: StudioInspiration;
  onClose: () => void;
}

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
          maxWidth: '580px',
          width: '100%',
          padding: '2rem',
          position: 'relative',
          color: 'var(--apple-ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close creation studio"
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--apple-tertiary)', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          <Sparkles size={13} /> Creation Studio
        </div>
        <h2 style={{ fontSize: '1.7rem', fontWeight: 600, letterSpacing: '-0.025em', marginTop: '0.25rem' }}>
          Compose Your Own Artwork
        </h2>
        <p style={{ color: 'var(--apple-secondary)', fontSize: '0.9rem', marginTop: '0.35rem', lineHeight: 1.5 }}>
          Inspired by <strong style={{ color: 'var(--apple-ink)' }}>{inspiration.sourceArtworkTitle}</strong> ({inspiration.designStyle} · {inspiration.weavingStyle}). Enter your own English and Arabic text below.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canPreview) setSubmitted(true);
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.4rem' }}
        >
          <div>
            <label htmlFor="studio-en" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--apple-secondary)', marginBottom: '0.35rem' }}>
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
            <label htmlFor="studio-ar" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--apple-secondary)', marginBottom: '0.35rem' }}>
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
                borderRadius: '18px',
                padding: '1.75rem',
                textAlign: 'center',
              }}
            >
              <div dir="rtl" style={{ fontFamily: 'var(--font-arabic)', fontSize: '2.5rem', color: inspiration.palette.arabicFill }}>
                {arabicText}
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', letterSpacing: '0.18em', color: inspiration.palette.englishFill, marginTop: '0.25rem' }}>
                {englishText.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)', marginTop: '0.75rem' }}>
                Preview using {inspiration.weavingStyle}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!canPreview}
            style={{
              marginTop: '0.25rem',
              backgroundColor: canPreview ? '#1d1d1f' : '#d2d2d7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '9999px',
              padding: '0.85rem 1.4rem',
              fontWeight: 500,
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
  backgroundColor: '#f5f5f7',
  border: '1px solid rgba(0,0,0,0.08)',
  borderRadius: '12px',
  padding: '0.72rem 0.95rem',
  color: '#1d1d1f',
  fontSize: '0.98rem',
};
