import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Footprints,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';

interface WelcomeTourModalProps {
  onClose: () => void;
  onStartGuidedTour: () => void;
}

const TOUR_STEPS = [
  {
    icon: Compass,
    eyebrow: 'Step 1 of 4 · Look Around',
    title: 'Explore Freely in 360°',
    body: 'Click and drag anywhere (or drag with one finger on mobile, or press Q / E) to look all the way around in 360°, just like touring a real grand mosque museum.',
    tip: 'Your feet stop naturally right at every wall, pillar, and velvet-rope barrier.',
  },
  {
    icon: Footprints,
    eyebrow: 'Step 2 of 4 · Walk & Scroll',
    title: 'Walk Like You Are There',
    body: 'On PC, scroll smoothly forward or backward, use W A S D / Arrow keys, or click any spot on the marble floor. On a phone, swipe with two fingers or slide the right-side Glide Rail.',
    tip: 'Hold Ctrl + Scroll (or pinch with two fingers) to zoom in and press 0 to reset view.',
  },
  {
    icon: Sparkles,
    eyebrow: 'Step 3 of 4 · 64 Artworks',
    title: 'Inspect, Download & Create',
    body: 'Click any of the 64 framed masterpieces (50 historic CC0 Islamic artworks + 14 interwoven Arabic–English pieces) lining the Mosque walls or inside the see-through East Circular Rotunda.',
    tip: 'Export print-ready 300-DPI PDF / PNG wallpapers or open Create to craft your own name artwork.',
  },
  {
    icon: BookOpen,
    eyebrow: 'Step 4 of 4 · Interactive Mosque',
    title: 'Living Architecture & Mushaf',
    body: 'Click the Qibla bookshelves to open the bilingual Quran on the wooden stand, click the 4 translucent Medina courtyard umbrellas to fold or open them, and switch Dawn / Midday / Golden / Night.',
    tip: 'You can replay this guide anytime from Controls (?) in the top bar.',
  },
] as const;

export function WelcomeTourModal({ onClose, onStartGuidedTour }: WelcomeTourModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const step = TOUR_STEPS[stepIndex];
  const Icon = step.icon;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to KhattVirtualGallery"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        backgroundColor: 'rgba(12, 18, 22, 0.34)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="apple-sheet-enter"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(28px) saturate(180%)',
          WebkitBackdropFilter: 'blur(28px) saturate(180%)',
          border: '1px solid var(--apple-border)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.2)',
          borderRadius: '26px',
          padding: '1.75rem',
          maxWidth: '460px',
          width: '100%',
          position: 'relative',
          color: 'var(--apple-ink)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Skip welcome tour"
          style={{
            position: 'absolute',
            top: '1.1rem',
            right: '1.1rem',
            width: '30px',
            height: '30px',
            borderRadius: '9999px',
            backgroundColor: '#f0f0f2',
            border: 'none',
            color: '#6e6e73',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={15} />
        </button>

        {/* Top Emblem + Step Eyebrow */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              backgroundColor: '#0e4c4b',
              color: '#f8e3a3',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon size={20} />
          </div>
          <div>
            <div
              style={{
                fontSize: '0.66rem',
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: '#0e4c4b',
              }}
            >
              {step.eyebrow}
            </div>
            <h2 style={{ fontSize: '1.28rem', fontWeight: 650, letterSpacing: '-0.02em', marginTop: '0.1rem' }}>
              {step.title}
            </h2>
          </div>
        </div>

        <p style={{ fontSize: '0.92rem', lineHeight: 1.55, color: '#3a3a3c' }}>{step.body}</p>

        <div
          style={{
            backgroundColor: '#f3f7f7',
            border: '1px solid #d5e6e6',
            borderRadius: '14px',
            padding: '0.72rem 0.9rem',
            fontSize: '0.8rem',
            color: '#214d4c',
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
          }}
        >
          <Sun size={15} color="#c9a148" style={{ flexShrink: 0 }} />
          <span>{step.tip}</span>
        </div>

        {/* Step Progress Dots */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Go to step ${idx + 1}`}
              onClick={() => setStepIndex(idx)}
              style={{
                width: idx === stepIndex ? '22px' : '7px',
                height: '7px',
                borderRadius: '9999px',
                border: 'none',
                padding: 0,
                backgroundColor: idx === stepIndex ? '#0e4c4b' : '#d1d1d6',
                transition: 'width 0.2s ease',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>

        {/* Action Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              if (stepIndex === 0) onClose();
              else setStepIndex((i) => i - 1);
            }}
            style={{
              border: '1px solid var(--apple-border)',
              backgroundColor: 'transparent',
              color: 'var(--apple-secondary)',
              borderRadius: '9999px',
              padding: '0.55rem 0.95rem',
              fontSize: '0.82rem',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              cursor: 'pointer',
            }}
          >
            {stepIndex > 0 && <ArrowLeft size={14} />}
            {stepIndex === 0 ? 'Skip' : 'Back'}
          </button>

          <div style={{ display: 'flex', gap: '0.45rem' }}>
            {isLast && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartGuidedTour();
                }}
                style={{
                  border: '1px solid #0e4c4b',
                  backgroundColor: 'rgba(14, 76, 75, 0.08)',
                  color: '#0e4c4b',
                  borderRadius: '9999px',
                  padding: '0.55rem 0.95rem',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Guided Tour
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) onClose();
                else setStepIndex((i) => i + 1);
              }}
              style={{
                border: 'none',
                backgroundColor: '#1d1d1f',
                color: '#ffffff',
                borderRadius: '9999px',
                padding: '0.55rem 1.15rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                cursor: 'pointer',
              }}
            >
              {isLast ? 'Start Exploring' : 'Next'}
              {!isLast && <ArrowRight size={14} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
