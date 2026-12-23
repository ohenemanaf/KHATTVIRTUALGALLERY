import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CornerUpLeft,
  Eye,
  List,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  getSpreadIndexForSurah,
  toArabicDigits,
  type MushafPage,
  type MushafPagination,
  type QuranSurah,
} from '../data/quranPaginator';

interface QuranReaderModalProps {
  surahs: QuranSurah[];
  pagination: MushafPagination;
  spreadIndex: number;
  onChangeSpread: (nextSpread: number, direction: 'next' | 'prev') => void;
  onMinimizeToStand: () => void;
  onReturnToShelf: () => void;
}

const QUICK_SURAHS: { id: number; label: string }[] = [
  { id: 1, label: 'Al-Fatiha · 1' },
  { id: 18, label: 'Al-Kahf · 18' },
  { id: 36, label: 'Ya-Sin · 36' },
  { id: 55, label: 'Ar-Rahman · 55' },
  { id: 67, label: 'Al-Mulk · 67' },
  { id: 112, label: 'Al-Ikhlas · 112' },
  { id: 114, label: 'An-Nas · 114' },
];

interface FlipAnim {
  direction: 'next' | 'prev';
  progress: number; // 0..1
  targetSpread: number;
}

function MushafPageView({
  page,
  side,
  showTranslation,
  arabicSize,
}: {
  page: MushafPage | null;
  side: 'right' | 'left';
  showTranslation: boolean;
  arabicSize: number;
}) {
  if (!page) {
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.6rem',
          padding: '2rem',
          color: '#7c6b4e',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-arabic)',
            fontSize: '2.1rem',
            color: '#0e4c4b',
            fontWeight: 700,
          }}
        >
          صَدَقَ ٱللَّهُ ٱلْعَظِيمُ
        </div>
        <div style={{ fontSize: '0.82rem', color: '#8b7a5a' }}>
          Completion of the Noble Quran · Al-Fatiha to An-Nas
        </div>
      </div>
    );
  }

  return (
    <div
      className="apple-scroll-panel"
      style={{
        height: '100%',
        overflowY: 'auto',
        padding: '1.15rem 1.35rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background:
          side === 'right'
            ? 'linear-gradient(90deg, rgba(160,128,74,0.14) 0%, rgba(252,246,232,0) 7%, rgba(252,246,232,0) 100%)'
            : 'linear-gradient(270deg, rgba(160,128,74,0.14) 0%, rgba(252,246,232,0) 7%, rgba(252,246,232,0) 100%)',
      }}
    >
      <div
        style={{
          border: '2px solid rgba(59, 140, 145, 0.5)',
          borderRadius: '8px',
          padding: '0.28rem',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            border: '1px solid rgba(201, 161, 72, 0.72)',
            borderRadius: '5px',
            padding: '0.9rem 1rem 0.75rem',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          {/* Running Page Top Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.7rem',
              color: '#8b7340',
              borderBottom: '1px solid rgba(201,161,72,0.28)',
              paddingBottom: '0.32rem',
            }}
          >
            <span>{page.primarySurahTransliteration}</span>
            <span style={{ fontFamily: 'var(--font-arabic)', fontSize: '0.92rem', color: '#0e4c4b', fontWeight: 700 }}>
              سورة {page.primarySurahName}
            </span>
          </div>

          {/* Blocks of Surahs / Verses */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem', flex: 1 }}>
            {page.blocks.map((block, bIdx) => (
              <section key={`${block.surahId}-${bIdx}`} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {block.isSurahStart && (
                  <div
                    style={{
                      background: 'linear-gradient(90deg, rgba(14,76,75,0.08), rgba(201,161,72,0.16), rgba(14,76,75,0.08))',
                      border: '1.5px solid rgba(185, 147, 60, 0.65)',
                      borderRadius: '8px',
                      padding: '0.45rem 0.75rem',
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: 'var(--font-arabic)',
                        fontSize: '1.35rem',
                        fontWeight: 700,
                        color: '#0e4c4b',
                        lineHeight: 1.35,
                      }}
                    >
                      سُورَةُ {block.surahName}
                    </div>
                    <div style={{ fontSize: '0.67rem', color: '#7a6745', letterSpacing: '0.03em' }}>
                      {block.surahId}. {block.surahTransliteration} · {block.surahTranslation} · {block.surahType} ({block.totalVerses} ayahs)
                    </div>
                  </div>
                )}

                {block.showBismillah && (
                  <div
                    dir="rtl"
                    style={{
                      fontFamily: 'var(--font-arabic)',
                      fontSize: `${Math.max(1.1, arabicSize * 0.92)}rem`,
                      color: '#2d2419',
                      textAlign: 'center',
                      padding: '0.12rem 0',
                      lineHeight: 1.7,
                    }}
                  >
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </div>
                )}

                {showTranslation ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.58rem' }}>
                    {block.verses.map((v) => (
                      <div
                        key={v.id}
                        style={{
                          borderBottom: '1px solid rgba(185, 147, 60, 0.16)',
                          paddingBottom: '0.45rem',
                        }}
                      >
                        <div
                          dir="rtl"
                          style={{
                            fontFamily: 'var(--font-arabic)',
                            fontSize: `${arabicSize}rem`,
                            lineHeight: 2.05,
                            color: '#1b1610',
                            textAlign: 'right',
                          }}
                        >
                          {v.text}{' '}
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              minWidth: '1.5em',
                              height: '1.5em',
                              padding: '0 0.2em',
                              borderRadius: '9999px',
                              border: '1px solid rgba(185, 147, 60, 0.72)',
                              backgroundColor: 'rgba(201,161,72,0.1)',
                              color: '#0e4c4b',
                              fontSize: '0.62em',
                              fontWeight: 700,
                              verticalAlign: 'middle',
                              margin: '0 0.18em',
                            }}
                          >
                            {toArabicDigits(v.id)}
                          </span>
                        </div>
                        {v.translation && (
                          <div
                            style={{
                              fontSize: '0.78rem',
                              lineHeight: 1.5,
                              color: '#5a4e3b',
                              marginTop: '0.18rem',
                              direction: 'ltr',
                              textAlign: 'left',
                            }}
                          >
                            <span style={{ color: '#8b7340', fontWeight: 600 }}>{v.id}.</span> {v.translation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p
                    dir="rtl"
                    style={{
                      fontFamily: 'var(--font-arabic)',
                      fontSize: `${arabicSize}rem`,
                      lineHeight: 2.15,
                      color: '#1b1610',
                      textAlign: 'justify',
                      textAlignLast: 'center',
                      wordSpacing: '0.06em',
                    }}
                  >
                    {block.verses.map((v) => (
                      <span key={v.id}>
                        {v.text}{' '}
                        <span
                          style={{
                            color: '#0e4c4b',
                            fontSize: '0.82em',
                            fontWeight: 700,
                            padding: '0 0.12em',
                          }}
                        >
                          ﴿{toArabicDigits(v.id)}﴾
                        </span>{' '}
                      </span>
                    ))}
                  </p>
                )}
              </section>
            ))}
          </div>

          {/* Ornamental Page Footer */}
          <div
            style={{
              textAlign: 'center',
              fontFamily: 'var(--font-arabic)',
              fontSize: '0.92rem',
              color: '#8b7340',
              paddingTop: '0.35rem',
              borderTop: '1px solid rgba(201,161,72,0.25)',
            }}
          >
            — {toArabicDigits(page.pageNumber)} —
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive RTL two-page illuminated Mushaf flipbook:
 * - Authentic Arabic page layout: Right page first (Al-Fatiha -> ... -> An-Nas).
 * - Mouse drag or touch swipe flips a real 3D perspective leaf across the spine.
 * - Click left/right page edge or use ArrowLeft (next) / ArrowRight (prev).
 */
export function QuranReaderModal({
  surahs,
  pagination,
  spreadIndex,
  onChangeSpread,
  onMinimizeToStand,
  onReturnToShelf,
}: QuranReaderModalProps) {
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicSize, setArabicSize] = useState(1.26);
  const [showSurahIndex, setShowSurahIndex] = useState(false);
  const [surahQuery, setSurahQuery] = useState('');
  const [flip, setFlip] = useState<FlipAnim | null>(null);

  const bookRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    width: number;
    direction: 'next' | 'prev';
    moved: boolean;
  } | null>(null);
  const animRafRef = useRef<number | null>(null);

  const maxSpread = Math.max(0, pagination.totalSpreads - 1);
  const rightPage = pagination.pages[spreadIndex * 2] ?? null;
  const leftPage = pagination.pages[spreadIndex * 2 + 1] ?? null;

  const canGoNext = spreadIndex < maxSpread;
  const canGoPrev = spreadIndex > 0;

  useEffect(
    () => () => {
      if (animRafRef.current !== null) cancelAnimationFrame(animRafRef.current);
    },
    [],
  );

  const animateFlipTo = useCallback(
    (direction: 'next' | 'prev', targetSpread: number, startProgress = 0) => {
      if (animRafRef.current !== null) cancelAnimationFrame(animRafRef.current);
      const startTime = performance.now();
      const duration = Math.max(180, (1 - startProgress) * 420);

      const tick = (now: number) => {
        const raw = Math.min(1, (now - startTime) / duration);
        const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
        const progress = startProgress + (1 - startProgress) * eased;
        setFlip({ direction, progress, targetSpread });
        if (raw < 1) {
          animRafRef.current = requestAnimationFrame(tick);
        } else {
          animRafRef.current = null;
          setFlip(null);
          onChangeSpread(targetSpread, direction);
        }
      };

      animRafRef.current = requestAnimationFrame(tick);
    },
    [onChangeSpread],
  );

  const triggerStep = useCallback(
    (direction: 'next' | 'prev') => {
      if (flip) return;
      if (direction === 'next' && canGoNext) {
        animateFlipTo('next', spreadIndex + 1, 0);
      } else if (direction === 'prev' && canGoPrev) {
        animateFlipTo('prev', spreadIndex - 1, 0);
      }
    },
    [animateFlipTo, canGoNext, canGoPrev, flip, spreadIndex],
  );

  const jumpToSurah = useCallback(
    (surahId: number) => {
      const target = getSpreadIndexForSurah(pagination, surahId);
      setShowSurahIndex(false);
      if (target === spreadIndex) return;
      animateFlipTo(target > spreadIndex ? 'next' : 'prev', target, 0);
    },
    [animateFlipTo, pagination, spreadIndex],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        if (showSurahIndex) setShowSurahIndex(false);
        else onMinimizeToStand();
      } else if (e.key === 'ArrowLeft') {
        // Authentic Arabic RTL: Left arrow turns forward toward Surah 114 An-Nas
        e.preventDefault();
        triggerStep('next');
      } else if (e.key === 'ArrowRight') {
        // Right arrow turns backward toward Surah 1 Al-Fatiha
        e.preventDefault();
        triggerStep('prev');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onMinimizeToStand, showSurahIndex, triggerStep]);

  const handleBookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flip || e.button !== 0) return;
    // Allow inner text scrolling / buttons without grabbing drag unless near side or dragging horizontally
    const rect = bookRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = (e.clientX - rect.left) / rect.width;
    const direction: 'next' | 'prev' = relX < 0.5 ? 'next' : 'prev';
    if (direction === 'next' && !canGoNext) return;
    if (direction === 'prev' && !canGoPrev) return;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      width: rect.width / 2,
      direction,
      moved: false,
    };
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 10) {
      d.moved = true;
    }
    if (!d.moved) return;

    // RTL drag: drag left->right flips 'next' leaf over spine; right->left flips 'prev' leaf
    const raw = d.direction === 'next' ? dx / d.width : -dx / d.width;
    const progress = Math.max(0, Math.min(0.98, raw));
    const targetSpread = d.direction === 'next' ? spreadIndex + 1 : spreadIndex - 1;
    setFlip({ direction: d.direction, progress, targetSpread });
  };

  const handleBookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (!d.moved) {
      setFlip(null);
      return;
    }

    const dx = e.clientX - d.startX;
    const raw = d.direction === 'next' ? dx / d.width : -dx / d.width;
    if (raw > 0.22) {
      animateFlipTo(d.direction, d.direction === 'next' ? spreadIndex + 1 : spreadIndex - 1, Math.min(0.98, raw));
    } else {
      setFlip(null);
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        String(s.id) === q ||
        s.transliteration.toLowerCase().includes(q) ||
        s.translation.toLowerCase().includes(q) ||
        s.name.includes(q),
    );
  }, [surahs, surahQuery]);

  // Active turning leaf content for realistic 3D flip animation
  const nextRight = flip?.direction === 'next' ? pagination.pages[flip.targetSpread * 2] ?? null : null;
  const nextLeft = flip?.direction === 'next' ? pagination.pages[flip.targetSpread * 2 + 1] ?? null : null;
  const prevRight = flip?.direction === 'prev' ? pagination.pages[flip.targetSpread * 2] ?? null : null;
  const prevLeft = flip?.direction === 'prev' ? pagination.pages[flip.targetSpread * 2 + 1] ?? null : null;

  const baseRight = flip?.direction === 'prev' ? prevRight : rightPage;
  const baseLeft = flip?.direction === 'next' ? nextLeft : leftPage;

  const activeSurahId = rightPage?.primarySurahId ?? leftPage?.primarySurahId ?? 1;
  const activeSurahName = rightPage?.primarySurahName ?? leftPage?.primarySurahName ?? 'الفاتحة';
  const activeSurahTranslit = rightPage?.primarySurahTransliteration ?? leftPage?.primarySurahTransliteration ?? 'Al-Fatihah';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Noble Quran Mushaf Reader"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(12, 16, 18, 0.42)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.85rem 1rem 0.9rem',
        gap: '0.65rem',
      }}
    >
      {/* Top Apple Frosted Toolbar */}
      <div
        className="apple-sheet-enter"
        style={{
          width: 'min(1100px, 100%)',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.16)',
          borderRadius: '9999px',
          padding: '0.42rem 0.65rem 0.42rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <BookOpen size={17} color="#0e4c4b" />
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1d1d1f' }}>
              {toArabicDigits(activeSurahId)} · {activeSurahTranslit}{' '}
              <span style={{ fontFamily: 'var(--font-arabic)', color: '#0e4c4b', fontSize: '0.96rem' }}>
                (سورة {activeSurahName})
              </span>
            </span>
            <span style={{ fontSize: '0.67rem', color: '#6e6e73' }}>
              Page {rightPage?.pageNumber ?? '—'}
              {leftPage ? `–${leftPage.pageNumber}` : ''} of {pagination.pages.length} · Drag or click pages to flip
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowSurahIndex((v) => !v)}
            style={toolbarBtnStyle(showSurahIndex)}
          >
            <List size={13} /> Surahs (114)
          </button>

          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            style={toolbarBtnStyle(showTranslation)}
          >
            {showTranslation ? 'AR + EN' : 'Arabic Only'}
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(0,0,0,0.05)',
              borderRadius: '9999px',
              padding: '0.12rem',
            }}
          >
            <button
              type="button"
              aria-label="Decrease Arabic font size"
              onClick={() => setArabicSize((s) => Math.max(0.95, Number((s - 0.1).toFixed(2))))}
              style={iconChipStyle}
            >
              <Minus size={12} />
            </button>
            <span style={{ fontSize: '0.68rem', padding: '0 0.3rem', color: '#1d1d1f', fontWeight: 600 }}>A</span>
            <button
              type="button"
              aria-label="Increase Arabic font size"
              onClick={() => setArabicSize((s) => Math.min(1.9, Number((s + 0.1).toFixed(2))))}
              style={iconChipStyle}
            >
              <Plus size={12} />
            </button>
          </div>

          <button
            type="button"
            onClick={onMinimizeToStand}
            style={toolbarBtnStyle(false)}
            title="View the open 3D Quran resting on the Rehal stand"
          >
            <Eye size={13} /> 3D Stand
          </button>

          <button
            type="button"
            onClick={onReturnToShelf}
            style={{
              ...toolbarBtnStyle(true),
              backgroundColor: '#0e4c4b',
              color: '#ffffff',
            }}
          >
            <CornerUpLeft size={13} /> Return to Shelf
          </button>
        </div>
      </div>

      {/* Main Illuminated Two-Page 3D Flipbook Spread */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          width: 'min(1100px, 100%)',
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.55rem',
        }}
      >
        {/* Left Navigation Arrow = NEXT Page (Authentic RTL forward: Al-Fatiha -> An-Nas) */}
        <button
          type="button"
          onClick={() => triggerStep('next')}
          disabled={!canGoNext}
          aria-label="Next page toward An-Nas"
          title="Next page (←)"
          style={{
            ...navArrowBtnStyle,
            opacity: canGoNext ? 1 : 0.35,
          }}
        >
          <ChevronLeft size={20} />
        </button>

        {/* Emerald Leather Book Binding */}
        <div
          ref={bookRef}
          onPointerDown={handleBookPointerDown}
          onPointerMove={handleBookPointerMove}
          onPointerUp={handleBookPointerUp}
          onPointerCancel={handleBookPointerUp}
          style={{
            position: 'relative',
            flex: 1,
            height: '100%',
            maxHeight: '690px',
            background: 'linear-gradient(135deg, #135c5a 0%, #0d4443 50%, #082f2e 100%)',
            borderRadius: '14px',
            padding: '10px 12px',
            border: '2px solid #c9a148',
            boxShadow: '0 28px 65px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255,228,150,0.28)',
            perspective: '2200px',
            userSelect: 'none',
            touchAction: 'pan-y',
            cursor: dragRef.current ? 'grabbing' : 'grab',
          }}
        >
          {/* Open Two-Page Spread Container */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              backgroundColor: '#fcf6e8',
              borderRadius: '8px',
              overflow: 'hidden',
              boxShadow: 'inset 0 0 28px rgba(120, 92, 42, 0.14)',
            }}
          >
            {/* LEFT PAGE (Page N+1 in RTL reading order) */}
            <div style={{ position: 'relative', height: '100%', minHeight: 0, overflow: 'hidden' }}>
              <MushafPageView
                page={baseLeft}
                side="left"
                showTranslation={showTranslation}
                arabicSize={arabicSize}
              />
              {/* Clickable Outer Edge Strip for Next Page */}
              {canGoNext && (
                <button
                  type="button"
                  aria-label="Turn to next page"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerStep('next');
                  }}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: '44px',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                />
              )}
            </div>

            {/* RIGHT PAGE (Page N in RTL reading order — Al-Fatiha starts here!) */}
            <div style={{ position: 'relative', height: '100%', minHeight: 0, overflow: 'hidden' }}>
              <MushafPageView
                page={baseRight}
                side="right"
                showTranslation={showTranslation}
                arabicSize={arabicSize}
              />
              {/* Clickable Outer Edge Strip for Previous Page */}
              {canGoPrev && (
                <button
                  type="button"
                  aria-label="Turn to previous page"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerStep('prev');
                  }}
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 0,
                    bottom: 0,
                    width: '44px',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                />
              )}
            </div>

            {/* Central Book Spine Crease Shadow */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: '28px',
                background:
                  'linear-gradient(90deg, rgba(70,48,22,0) 0%, rgba(70,48,22,0.18) 46%, rgba(45,30,12,0.34) 50%, rgba(70,48,22,0.18) 54%, rgba(70,48,22,0) 100%)',
                pointerEvents: 'none',
                zIndex: 5,
              }}
            />

            {/* Animated 3D Turning Page Leaf */}
            {flip && (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  width: '50%',
                  left: flip.direction === 'next' ? 0 : '50%',
                  transformOrigin: flip.direction === 'next' ? 'right center' : 'left center',
                  transformStyle: 'preserve-3d',
                  transform:
                    flip.direction === 'next'
                      ? `rotateY(${flip.progress * 180}deg)`
                      : `rotateY(${-flip.progress * 180}deg)`,
                  zIndex: 12,
                  pointerEvents: 'none',
                  boxShadow: `0 0 ${Math.sin(flip.progress * Math.PI) * 32}px rgba(0, 0, 0, 0.28)`,
                }}
              >
                {/* Front Face of Turning Leaf */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: '#fcf6e8',
                    backfaceVisibility: 'hidden',
                    overflow: 'hidden',
                  }}
                >
                  <MushafPageView
                    page={flip.direction === 'next' ? leftPage : rightPage}
                    side={flip.direction === 'next' ? 'left' : 'right'}
                    showTranslation={showTranslation}
                    arabicSize={arabicSize}
                  />
                </div>
                {/* Back Face of Turning Leaf */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: '#fcf6e8',
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    overflow: 'hidden',
                  }}
                >
                  <MushafPageView
                    page={flip.direction === 'next' ? nextRight : prevLeft}
                    side={flip.direction === 'next' ? 'right' : 'left'}
                    showTranslation={showTranslation}
                    arabicSize={arabicSize}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Navigation Arrow = PREV Page (Authentic RTL backward: An-Nas -> Al-Fatiha) */}
        <button
          type="button"
          onClick={() => triggerStep('prev')}
          disabled={!canGoPrev}
          aria-label="Previous page toward Al-Fatiha"
          title="Previous page (→)"
          style={{
            ...navArrowBtnStyle,
            opacity: canGoPrev ? 1 : 0.35,
          }}
        >
          <ChevronRight size={20} />
        </button>

        {/* Searchable 114-Surah Index Drawer */}
        {showSurahIndex && (
          <div
            className="apple-scroll-panel apple-sheet-enter"
            style={{
              position: 'absolute',
              top: '0.25rem',
              right: '3.4rem',
              width: 'min(360px, calc(100vw - 4rem))',
              maxHeight: '72vh',
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(0,0,0,0.09)',
              boxShadow: '0 22px 50px rgba(0,0,0,0.22)',
              borderRadius: '20px',
              padding: '1rem',
              zIndex: 25,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#1d1d1f' }}>
                Surah Index (1 – 114)
              </span>
              <button
                type="button"
                aria-label="Close surah index"
                onClick={() => setShowSurahIndex(false)}
                style={iconChipStyle}
              >
                <X size={14} />
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                backgroundColor: '#f2f2f5',
                borderRadius: '10px',
                padding: '0.42rem 0.65rem',
              }}
            >
              <Search size={14} color="#86868b" />
              <input
                type="text"
                value={surahQuery}
                onChange={(e) => setSurahQuery(e.target.value)}
                placeholder="Search Fatiha, Yasin, 114..."
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  fontSize: '0.8rem',
                  width: '100%',
                  color: '#1d1d1f',
                }}
              />
            </div>
            <div
              className="apple-scroll-panel"
              style={{
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.2rem',
                maxHeight: '54vh',
                paddingRight: '0.2rem',
              }}
            >
              {filteredSurahs.map((s) => {
                const isActive = s.id === activeSurahId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => jumpToSurah(s.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: isActive ? '#0e4c4b' : 'transparent',
                      color: isActive ? '#ffffff' : '#1d1d1f',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                      <span
                        style={{
                          minWidth: '24px',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          opacity: isActive ? 0.9 : 0.55,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {s.id}
                      </span>
                      <div>
                        <div style={{ fontSize: '0.79rem', fontWeight: 600 }}>{s.transliteration}</div>
                        <div style={{ fontSize: '0.66rem', opacity: isActive ? 0.85 : 0.6 }}>
                          {s.translation} · {s.total_verses} ayahs
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: 'var(--font-arabic)',
                        fontSize: '1.05rem',
                        color: isActive ? '#f2d98a' : '#0e4c4b',
                        fontWeight: 700,
                      }}
                    >
                      {s.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Scrubber & Quick Iconic Surah Jumps (Al-Fatiha -> An-Nas) */}
      <div
        className="apple-sheet-enter"
        style={{
          width: 'min(1100px, 100%)',
          backgroundColor: 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: '18px',
          padding: '0.45rem 0.9rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <span style={{ fontSize: '0.66rem', fontWeight: 600, color: '#0e4c4b', whiteSpace: 'nowrap' }}>
            114 · An-Nas
          </span>
          <input
            type="range"
            min={0}
            max={maxSpread}
            value={spreadIndex}
            aria-label="Flip through Quran spreads from Al-Fatiha to An-Nas"
            onChange={(e) => {
              const target = Number(e.target.value);
              onChangeSpread(target, target >= spreadIndex ? 'next' : 'prev');
            }}
            style={{
              flex: 1,
              accentColor: '#0e4c4b',
              direction: 'rtl',
              cursor: 'pointer',
            }}
          />
          <span style={{ fontSize: '0.66rem', fontWeight: 600, color: '#0e4c4b', whiteSpace: 'nowrap' }}>
            Al-Fatiha · 1
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.3rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {QUICK_SURAHS.map((item) => {
            const active = activeSurahId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToSurah(item.id)}
                style={{
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.2rem 0.62rem',
                  fontSize: '0.68rem',
                  fontWeight: active ? 600 : 500,
                  backgroundColor: active ? '#0e4c4b' : 'rgba(14,76,75,0.08)',
                  color: active ? '#ffffff' : '#0e4c4b',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const toolbarBtnStyle = (active: boolean): React.CSSProperties => ({
  border: 'none',
  borderRadius: '9999px',
  padding: '0.36rem 0.72rem',
  fontSize: '0.73rem',
  fontWeight: 500,
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.32rem',
  backgroundColor: active ? '#1d1d1f' : 'rgba(0,0,0,0.055)',
  color: active ? '#ffffff' : '#1d1d1f',
  whiteSpace: 'nowrap',
});

const iconChipStyle: React.CSSProperties = {
  border: 'none',
  background: 'transparent',
  width: '24px',
  height: '24px',
  borderRadius: '9999px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#1d1d1f',
};

const navArrowBtnStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  flexShrink: 0,
  borderRadius: '9999px',
  border: '1px solid rgba(255,255,255,0.3)',
  backgroundColor: 'rgba(255,255,255,0.9)',
  color: '#0e4c4b',
  boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
