import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Sparkles, Star, X } from 'lucide-react';
import { NAMES99, VERSES, parseSurahFromRef } from '../data/khattStudioData';
import { toArabicDigits } from '../data/quranPaginator';

interface AsmaAndVersesModalProps {
  initialTab: 'names' | 'verses';
  onClose: () => void;
  onOpenQuranAtSurah: (surahId: number) => void;
  onCreateSacredWallpaper: (en: string, ar: string, title: string) => void;
}

/**
 * Interactive Apple frosted-white explorer for all 99 Names of Allah (أسماء الله الحسنى)
 * and 17 curated Key Quranic Verses (آيات مختارة), with one-click sacred wallpaper creation
 * and direct jump-to-Surah Mushaf opening.
 */
export function AsmaAndVersesModal({
  initialTab,
  onClose,
  onOpenQuranAtSurah,
  onCreateSacredWallpaper,
}: AsmaAndVersesModalProps) {
  const [tab, setTab] = useState<'names' | 'verses'>(initialTab);
  const [query, setQuery] = useState('');
  const [selectedNameIdx, setSelectedNameIdx] = useState(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const filteredNames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NAMES99.map((entry, idx) => ({ ...entry, number: idx + 1, idx })).filter((item) => {
      if (!q) return true;
      return (
        String(item.number) === q ||
        item.en.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.ar.includes(q)
      );
    });
  }, [query]);

  const filteredVerses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return VERSES;
    return VERSES.filter(
      (v) =>
        v.en.toLowerCase().includes(q) ||
        v.ref.toLowerCase().includes(q) ||
        v.ar.includes(q),
    );
  }, [query]);

  const spotlight = NAMES99[selectedNameIdx] ?? NAMES99[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="99 Names of Allah and Key Quranic Verses"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 56,
        backgroundColor: 'rgba(10, 14, 15, 0.38)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="apple-scroll-panel apple-sheet-enter"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          border: '1px solid var(--apple-border)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.2)',
          borderRadius: '26px',
          width: 'min(1040px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
          color: 'var(--apple-ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          style={{
            padding: '1.35rem 1.6rem 1rem',
            borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#0e4c4b' }}>
              <Star size={12} fill="#c9a148" color="#c9a148" />
              Sacred Gallery Collection
            </div>
            <h2 style={{ fontSize: '1.55rem', fontWeight: 600, letterSpacing: '-0.025em', marginTop: '0.12rem' }}>
              {tab === 'names' ? '99 Names of Allah' : 'Key Quranic Verses'}{' '}
              <span style={{ fontFamily: 'var(--font-quran)', color: '#0e4c4b', fontWeight: 400, marginLeft: '0.35rem' }}>
                {tab === 'names' ? 'أسماء الله الحسنى' : 'آيات مختارة'}
              </span>
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {/* Segmented Tab Control */}
            <div
              role="tablist"
              aria-label="Collection switcher"
              style={{
                backgroundColor: '#f1f1f4',
                borderRadius: '9999px',
                padding: '0.2rem',
                display: 'flex',
                gap: '0.15rem',
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'names'}
                onClick={() => {
                  setTab('names');
                  setQuery('');
                }}
                style={{
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.36rem 0.9rem',
                  fontSize: '0.78rem',
                  fontWeight: tab === 'names' ? 600 : 500,
                  backgroundColor: tab === 'names' ? '#0e4c4b' : 'transparent',
                  color: tab === 'names' ? '#ffffff' : 'var(--apple-secondary)',
                }}
              >
                99 Names
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'verses'}
                onClick={() => {
                  setTab('verses');
                  setQuery('');
                }}
                style={{
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.36rem 0.9rem',
                  fontSize: '0.78rem',
                  fontWeight: tab === 'verses' ? 600 : 500,
                  backgroundColor: tab === 'verses' ? '#8b1520' : 'transparent',
                  color: tab === 'verses' ? '#ffffff' : 'var(--apple-secondary)',
                }}
              >
                Key Verses ({VERSES.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close 99 Names and Key Verses explorer"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: '#f0f0f2',
                color: '#6e6e73',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Search Input Strip */}
        <div style={{ padding: '0.85rem 1.6rem 0.25rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: '#f3f3f6',
              borderRadius: '12px',
              padding: '0.55rem 0.85rem',
            }}
          >
            <Search size={15} color="#86868b" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'names'
                  ? 'Search by number (1–99), Arabic, Ar-Rahman, mercy…'
                  : 'Search verses by meaning, Arabic, or ref (2:255, 94:5)…'
              }
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                width: '100%',
                fontSize: '0.86rem',
                color: 'var(--apple-ink)',
              }}
            />
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div
          className="apple-scroll-panel"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '1rem 1.6rem 1.6rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
          }}
        >
          {tab === 'names' ? (
            <>
              {/* Featured Selected Name Spotlight */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #0d4544 0%, #082e2e 100%)',
                  border: '1.5px solid #c9a148',
                  borderRadius: '20px',
                  padding: '1.35rem 1.6rem',
                  color: '#f8f4e8',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '9999px',
                      border: '1.5px solid #dfbe64',
                      backgroundColor: 'rgba(201, 161, 72, 0.16)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--font-arabic)',
                      fontSize: '1.35rem',
                      fontWeight: 700,
                      color: '#f5dea0',
                      flexShrink: 0,
                    }}
                  >
                    {toArabicDigits(selectedNameIdx + 1)}
                  </div>
                  <div>
                    <div
                      dir="rtl"
                      style={{
                        fontFamily: 'var(--font-quran)',
                        fontSize: '2.3rem',
                        lineHeight: 1.3,
                        color: '#f6df9b',
                      }}
                    >
                      {spotlight.ar}
                    </div>
                    <div style={{ fontSize: '0.96rem', fontWeight: 600, marginTop: '0.15rem' }}>
                      {spotlight.en}{' '}
                      <span style={{ color: '#c4dfdd', fontWeight: 400 }}>— {spotlight.meaning}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onCreateSacredWallpaper(spotlight.en, spotlight.ar, `${spotlight.en} (${spotlight.ar})`)
                  }
                  style={{
                    border: 'none',
                    borderRadius: '9999px',
                    backgroundColor: '#d4af37',
                    color: '#1a160c',
                    padding: '0.62rem 1.2rem',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Sparkles size={14} /> Create Wallpaper
                </button>
              </div>

              {/* Responsive 99 Names Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                  gap: '0.65rem',
                }}
              >
                {filteredNames.map((item) => {
                  const isSelected = item.idx === selectedNameIdx;
                  return (
                    <button
                      key={item.number}
                      type="button"
                      onClick={() => setSelectedNameIdx(item.idx)}
                      style={{
                        border: isSelected ? '1.5px solid #0e4c4b' : '1px solid rgba(0, 0, 0, 0.08)',
                        backgroundColor: isSelected ? 'rgba(14, 76, 75, 0.08)' : '#fcfaf4',
                        borderRadius: '14px',
                        padding: '0.72rem 0.65rem',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.2rem',
                        textAlign: 'center',
                      }}
                    >
                      <span style={{ fontSize: '0.64rem', fontWeight: 600, color: '#8f6b24', fontVariantNumeric: 'tabular-nums' }}>
                        {item.number} · {toArabicDigits(item.number)}
                      </span>
                      <span
                        dir="rtl"
                        style={{
                          fontFamily: 'var(--font-quran)',
                          fontSize: '1.42rem',
                          lineHeight: 1.5,
                          color: '#0e4c4b',
                        }}
                      >
                        {item.ar}
                      </span>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#1d1d1f' }}>
                        {item.en}
                      </span>
                      <span style={{ fontSize: '0.66rem', color: '#6e6e73', lineHeight: 1.25 }}>
                        {item.meaning}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {filteredVerses.map((v) => (
                <article
                  key={v.ref}
                  style={{
                    backgroundColor: '#fffdf6',
                    border: '1px solid rgba(201, 161, 72, 0.42)',
                    borderRadius: '18px',
                    padding: '1.15rem 1.2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.8rem',
                  }}
                >
                  <div>
                    <div
                      dir="rtl"
                      style={{
                        fontFamily: 'var(--font-quran)',
                        fontSize: '1.55rem',
                        lineHeight: 2.0,
                        color: '#152221',
                        textAlign: 'right',
                      }}
                    >
                      {v.ar}
                    </div>
                    <p style={{ fontSize: '0.84rem', color: '#534737', lineHeight: 1.5, marginTop: '0.45rem' }}>
                      “{v.en}”
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        color: '#8b1520',
                        backgroundColor: 'rgba(139, 21, 32, 0.08)',
                        padding: '0.24rem 0.62rem',
                        borderRadius: '9999px',
                      }}
                    >
                      {v.ref}
                    </span>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        onClick={() => onOpenQuranAtSurah(parseSurahFromRef(v.ref))}
                        style={{
                          border: '1px solid rgba(14,76,75,0.2)',
                          borderRadius: '9999px',
                          backgroundColor: '#ffffff',
                          color: '#0e4c4b',
                          padding: '0.32rem 0.72rem',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        <BookOpen size={12} /> Open in Mushaf
                      </button>
                      <button
                        type="button"
                        onClick={() => onCreateSacredWallpaper(v.ref, v.ar, v.ref)}
                        style={{
                          border: 'none',
                          borderRadius: '9999px',
                          backgroundColor: '#0e4c4b',
                          color: '#ffffff',
                          padding: '0.32rem 0.75rem',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        <Sparkles size={12} /> Wallpaper
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
