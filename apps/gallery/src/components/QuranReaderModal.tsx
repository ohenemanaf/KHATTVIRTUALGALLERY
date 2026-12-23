import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CornerUpLeft,
  Eye,
  List,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { spatialAudio } from '../audio/ambientSound';
import {
  RECITERS,
  getSurahAudioUrls,
  playPageFlipSound,
  type ReciterId,
} from '../audio/quranAudio';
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

/** Crisp repeating geometric brown-gold lattice border matching the user's Mushaf reference photo. */
const LATTICE_BORDER_SVG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22' viewBox='0 0 22 22'>
    <rect width='22' height='22' fill='#6a451f'/>
    <polygon points='11,1 21,11 11,21 1,11' fill='#c69856' stroke='#3f250d' stroke-width='1.3'/>
    <polygon points='11,5 17,11 11,17 5,11' fill='#8a5d2a'/>
    <circle cx='11' cy='11' r='2' fill='#f2d59b'/>
  </svg>`,
)}")`;

interface FlipAnim {
  direction: 'next' | 'prev';
  progress: number; // 0..1
  targetSpread: number;
  isSpringBack?: boolean;
}

/** Authentic pale-mint & brown-gold 8-point octagonal star ayah medallion matching the reference photo. */
function AyahStarRosette({ num }: { num: number }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        width: '1.52em',
        height: '1.52em',
        margin: '0 0.22em',
        verticalAlign: 'middle',
        lineHeight: 1,
      }}
    >
      <svg
        viewBox="0 0 40 40"
        width="100%"
        height="100%"
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0 }}
      >
        <rect
          x="6"
          y="6"
          width="28"
          height="28"
          fill="#c4e7dc"
          stroke="#6b4420"
          strokeWidth="2.4"
        />
        <rect
          x="6"
          y="6"
          width="28"
          height="28"
          transform="rotate(45 20 20)"
          fill="#c4e7dc"
          stroke="#6b4420"
          strokeWidth="2.4"
        />
        <circle cx="20" cy="20" r="12.5" fill="#d4efe6" stroke="#8a6234" strokeWidth="1.2" />
      </svg>
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          fontFamily: 'var(--font-arabic)',
          fontSize: '0.62em',
          color: '#1b1a14',
          fontWeight: 700,
          lineHeight: 1,
          transform: 'translateY(1px)',
        }}
      >
        {toArabicDigits(num)}
      </span>
    </span>
  );
}

/** Iconic emerald-green & gold Surah title header banner with twin green circular ornaments. */
function SurahHeaderBanner({ name }: { name: string }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto auto auto 1fr',
        alignItems: 'center',
        border: '1.5px solid #2b4a26',
        backgroundColor: '#1f942c',
        borderRadius: '3px',
        padding: '0.18rem 0.28rem',
        marginBottom: '0.55rem',
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.22)',
      }}
    >
      <div
        style={{
          height: '28px',
          background:
            'repeating-radial-gradient(circle at 8px 14px, #126d1e 0, #126d1e 3px, #25a836 3px, #25a836 6px)',
          borderRadius: '2px',
          marginRight: '4px',
        }}
      />
      <div
        style={{
          width: '26px',
          height: '26px',
          borderRadius: '9999px',
          backgroundColor: '#137c23',
          border: '1.5px solid #c9a148',
          boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.35)',
        }}
      />
      <div
        style={{
          backgroundColor: '#fffee9',
          border: '1.5px solid #2b4a26',
          borderRadius: '4px',
          padding: '0.1rem 1.25rem',
          margin: '0 6px',
          fontFamily: 'var(--font-quran)',
          fontSize: '1.35rem',
          lineHeight: 1.5,
          color: '#171612',
          whiteSpace: 'nowrap',
        }}
      >
        سُورَةُ {name}
      </div>
      <div
        style={{
          width: '26px',
          height: '26px',
          borderRadius: '9999px',
          backgroundColor: '#137c23',
          border: '1.5px solid #c9a148',
          boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.35)',
        }}
      />
      <div
        style={{
          height: '28px',
          background:
            'repeating-radial-gradient(circle at 8px 14px, #126d1e 0, #126d1e 3px, #25a836 3px, #25a836 6px)',
          borderRadius: '2px',
          marginLeft: '4px',
        }}
      />
    </div>
  );
}

function MushafPageView({
  page,
  side,
  arabicSize,
  showTranslation,
}: {
  page: MushafPage | null;
  side: 'right' | 'left';
  arabicSize: number;
  showTranslation: boolean;
}) {
  if (!page) {
    return (
      <div
        style={{
          height: '100%',
          padding: '10px',
          backgroundColor: '#fffee9',
          display: 'flex',
        }}
      >
        <div
          style={{
            flex: 1,
            padding: '14px',
            backgroundImage: LATTICE_BORDER_SVG,
            backgroundRepeat: 'repeat',
            backgroundSize: '20px 20px',
            border: '1.5px solid #3f250d',
            display: 'flex',
          }}
        >
          <div
            style={{
              flex: 1,
              backgroundColor: '#fffee9',
              border: '1.5px solid #593818',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              padding: '2rem',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--font-quran)',
                fontSize: '2.5rem',
                color: '#155d20',
                lineHeight: 1.8,
              }}
            >
              صَدَقَ ٱللَّهُ ٱلۡعَظِيمُ
            </div>
            {showTranslation && (
              <div style={{ fontSize: '0.82rem', color: '#6b4420' }}>
                Completion of the Noble Quran · Al-Fatiha to An-Nas
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        height: '100%',
        padding: '10px',
        background:
          side === 'right'
            ? 'linear-gradient(90deg, rgba(96,62,24,0.16) 0%, #fffee9 7%, #fffee9 100%)'
            : 'linear-gradient(270deg, rgba(96,62,24,0.16) 0%, #fffee9 7%, #fffee9 100%)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Continuous Repeating Geometric Brown-Gold Lattice Frame (matches reference photo on all 4 sides) */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          padding: '14px',
          backgroundImage: LATTICE_BORDER_SVG,
          backgroundRepeat: 'repeat',
          backgroundSize: '20px 20px',
          border: '1.5px solid #3f250d',
          display: 'flex',
          overflow: 'hidden',
        }}
      >
        <div
          className={showTranslation ? 'apple-scroll-panel' : undefined}
          style={{
            flex: 1,
            minHeight: 0,
            backgroundColor: '#fffee9',
            border: '1.5px solid #593818',
            padding: '0.6rem 0.95rem 0.45rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: showTranslation ? 'flex-start' : 'space-between',
            overflowY: showTranslation ? 'auto' : 'hidden',
            overflowX: 'hidden',
          }}
        >
        {/* Authentic KFGQPC Uthmanic Arabic Mushaf Content (+ optional English translation) */}
        <div
          dir="rtl"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent:
              !showTranslation && page.blocks.length === 1 && page.primarySurahId === 1
                ? 'center'
                : 'flex-start',
            gap: '0.5rem',
          }}
        >
          {page.blocks.map((block, bIdx) => (
            <section
              key={`${block.surahId}-${bIdx}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.24rem',
              }}
            >
              {block.isSurahStart && (
                <div>
                  <SurahHeaderBanner name={block.surahName} />
                  {showTranslation && (
                    <div
                      dir="ltr"
                      style={{
                        textAlign: 'center',
                        fontSize: '0.68rem',
                        color: '#6b4420',
                        marginTop: '-0.25rem',
                        marginBottom: '0.25rem',
                        letterSpacing: '0.02em',
                      }}
                    >
                      {block.surahId}. {block.surahTransliteration} · {block.surahTranslation} · {block.totalVerses} ayahs
                    </div>
                  )}
                </div>
              )}

              {block.showBismillah && (
                <div
                  style={{
                    fontFamily: 'var(--font-quran)',
                    fontSize: `${Math.max(1.18, arabicSize * 0.92)}rem`,
                    color: '#171512',
                    textAlign: 'center',
                    lineHeight: 1.95,
                    marginBottom: '0.15rem',
                  }}
                >
                  بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                </div>
              )}

              {showTranslation ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {block.verses.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        borderBottom: '1px solid rgba(107, 68, 32, 0.14)',
                        paddingBottom: '0.34rem',
                      }}
                    >
                      <div
                        style={{
                          fontFamily: 'var(--font-quran)',
                          fontSize: `${page.primarySurahId === 1 ? arabicSize * 1.06 : arabicSize}rem`,
                          lineHeight: 1.98,
                          color: '#171512',
                          textAlign: 'right',
                          wordSpacing: '0.06em',
                        }}
                      >
                        {v.text}
                        <AyahStarRosette num={v.id} />
                      </div>
                      {v.translation && (
                        <div
                          dir="ltr"
                          style={{
                            fontSize: '0.78rem',
                            lineHeight: 1.5,
                            color: '#524430',
                            textAlign: 'left',
                            marginTop: '0.16rem',
                          }}
                        >
                          <span style={{ color: '#8b5d2a', fontWeight: 600 }}>{v.id}.</span> {v.translation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p
                  style={{
                    fontFamily: 'var(--font-quran)',
                    fontSize: `${page.primarySurahId === 1 ? arabicSize * 1.12 : arabicSize}rem`,
                    lineHeight: page.primarySurahId === 1 ? 2.55 : 2.32,
                    color: '#171512',
                    textAlign: 'justify',
                    textAlignLast: 'center',
                    wordSpacing: '0.08em',
                    margin: 0,
                  }}
                >
                  {block.verses.map((v) => (
                    <span key={v.id}>
                      {v.text}
                      <AyahStarRosette num={v.id} />{' '}
                    </span>
                  ))}
                </p>
              )}
            </section>
          ))}
        </div>

        {/* Minimal Arabic Page Number */}
        <div
          style={{
            textAlign: 'center',
            fontFamily: 'var(--font-arabic)',
            fontSize: '0.92rem',
            fontWeight: 700,
            color: '#6b4420',
            lineHeight: 1.2,
            paddingTop: '0.3rem',
          }}
        >
          {toArabicDigits(page.pageNumber)}
        </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Reference-exact Madinah Uthmani RTL Mushaf Flipbook (`KFGQPC Uthmanic` ONLY):
 * - Crimson-maroon outer leather binding with gold fillet.
 * - Geometric tan/brown-gold interlocking lattice border & ivory-cream pages.
 * - Emerald-green Surah banners & pale-mint octagonal star ayah medallions.
 * - Silky 1:1 mouse-drag & click 3D page-turning with dynamic fold shading & spring-back.
 */
export function QuranReaderModal({
  surahs,
  pagination,
  spreadIndex,
  onChangeSpread,
  onMinimizeToStand,
  onReturnToShelf,
}: QuranReaderModalProps) {
  const [arabicSize, setArabicSize] = useState(1.24);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showSurahIndex, setShowSurahIndex] = useState(false);
  const [surahQuery, setSurahQuery] = useState('');
  const [flip, setFlip] = useState<FlipAnim | null>(null);
  const [isGrabbing, setIsGrabbing] = useState(false);

  // Recitation streaming & tactile parchment page-flip sound state
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [reciterId, setReciterId] = useState<ReciterId>('alafasy');
  const [flipSoundEnabled, setFlipSoundEnabled] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioAttemptRef = useRef(0);
  const activeSurahIdRef = useRef(1);
  const isPlayingRef = useRef(false);
  const reciterIdRef = useRef<ReciterId>('alafasy');

  const bookRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    width: number;
    direction: 'next' | 'prev';
    moved: boolean;
    cancelledForScroll: boolean;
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
      playPageFlipSound(flipSoundEnabled);
      const startTime = performance.now();
      const duration = Math.max(190, (1 - startProgress) * 440);

      const tick = (now: number) => {
        const raw = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - raw, 3);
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
    [flipSoundEnabled, onChangeSpread],
  );

  const animateSpringBack = useCallback((direction: 'next' | 'prev', targetSpread: number, startProgress: number) => {
    if (animRafRef.current !== null) cancelAnimationFrame(animRafRef.current);
    const startTime = performance.now();
    const duration = Math.max(120, startProgress * 280);

    const tick = (now: number) => {
      const raw = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - raw, 2);
      const progress = startProgress * (1 - eased);
      setFlip({ direction, progress, targetSpread, isSpringBack: true });
      if (raw < 1) {
        animRafRef.current = requestAnimationFrame(tick);
      } else {
        animRafRef.current = null;
        setFlip(null);
      }
    };

    animRafRef.current = requestAnimationFrame(tick);
  }, []);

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
        e.preventDefault();
        triggerStep('next');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerStep('prev');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onMinimizeToStand, showSurahIndex, triggerStep]);

  const handleBookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flip || e.button !== 0) return;
    const rect = bookRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = (e.clientX - rect.left) / rect.width;
    const direction: 'next' | 'prev' = relX < 0.5 ? 'next' : 'prev';
    if (direction === 'next' && !canGoNext) return;
    if (direction === 'prev' && !canGoPrev) return;

    if (!showTranslation) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setIsGrabbing(true);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      width: rect.width / 2,
      direction,
      moved: false,
      cancelledForScroll: false,
    };
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId || d.cancelledForScroll) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        // User is scrolling vertically inside the English+Arabic page
        d.cancelledForScroll = true;
        setIsGrabbing(false);
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        d.moved = true;
      }
    }
    if (!d.moved) return;

    const raw = d.direction === 'next' ? dx / d.width : -dx / d.width;
    const progress = Math.max(0, Math.min(0.98, raw));
    const targetSpread = d.direction === 'next' ? spreadIndex + 1 : spreadIndex - 1;
    setFlip({ direction: d.direction, progress, targetSpread });
  };

  const handleBookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsGrabbing(false);

    if (d.cancelledForScroll) {
      setFlip(null);
      return;
    }

    if (!d.moved) {
      // In translation mode allow clicks anywhere on the outer edges or non-scrolling area to turn;
      // in Arabic-only mode clicking anywhere on left/right page turns that leaf cleanly.
      const rect = bookRef.current?.getBoundingClientRect();
      if (!showTranslation || !rect) {
        triggerStep(d.direction);
      } else {
        const relX = (e.clientX - rect.left) / rect.width;
        if (relX < 0.14 || relX > 0.86) {
          triggerStep(d.direction);
        }
      }
      return;
    }

    const dx = e.clientX - d.startX;
    const raw = d.direction === 'next' ? dx / d.width : -dx / d.width;
    const targetSpread = d.direction === 'next' ? spreadIndex + 1 : spreadIndex - 1;
    if (raw > 0.2) {
      animateFlipTo(d.direction, targetSpread, Math.min(0.98, raw));
    } else if (raw > 0.01) {
      animateSpringBack(d.direction, targetSpread, raw);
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

  const nextRight = flip?.direction === 'next' ? pagination.pages[flip.targetSpread * 2] ?? null : null;
  const nextLeft = flip?.direction === 'next' ? pagination.pages[flip.targetSpread * 2 + 1] ?? null : null;
  const prevRight = flip?.direction === 'prev' ? pagination.pages[flip.targetSpread * 2] ?? null : null;
  const prevLeft = flip?.direction === 'prev' ? pagination.pages[flip.targetSpread * 2 + 1] ?? null : null;

  const baseRight = flip?.direction === 'prev' ? prevRight : rightPage;
  const baseLeft = flip?.direction === 'next' ? nextLeft : leftPage;

  const activeSurahId = rightPage?.primarySurahId ?? leftPage?.primarySurahId ?? 1;
  const activeSurahName = rightPage?.primarySurahName ?? leftPage?.primarySurahName ?? 'الفاتحة';
  const activeSurahTranslit =
    rightPage?.primarySurahTransliteration ?? leftPage?.primarySurahTransliteration ?? 'Al-Fatihah';

  activeSurahIdRef.current = activeSurahId;
  isPlayingRef.current = isPlaying;
  reciterIdRef.current = reciterId;

  const stopRecitation = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setIsPlaying(false);
    setAudioLoading(false);
    spatialAudio.setDucked(false);
  }, []);

  const startRecitation = useCallback(
    (surahId: number, reciter: ReciterId, attempt = 0) => {
      let audio = audioRef.current;
      if (!audio) {
        audio = new Audio();
        audio.preload = 'none';
        audioRef.current = audio;

        audio.onwaiting = () => setAudioLoading(true);
        audio.oncanplay = () => setAudioLoading(false);
        audio.onplaying = () => {
          setAudioLoading(false);
          setAudioError(null);
          setIsPlaying(true);
          spatialAudio.setDucked(true);
        };
        audio.onended = () => {
          setIsPlaying(false);
          setAudioLoading(false);
          spatialAudio.setDucked(false);
        };
        audio.onerror = () => {
          if (!isPlayingRef.current) {
            setAudioLoading(false);
            return;
          }
          const urls = getSurahAudioUrls(reciterIdRef.current, activeSurahIdRef.current);
          if (audioAttemptRef.current < urls.length - 1) {
            audioAttemptRef.current += 1;
            audio!.src = urls[audioAttemptRef.current];
            void audio!.play().catch(() => {
              setAudioLoading(false);
              setIsPlaying(false);
              setAudioError('Audio unavailable offline');
              spatialAudio.setDucked(false);
            });
          } else {
            setAudioLoading(false);
            setIsPlaying(false);
            setAudioError('Audio unavailable offline');
            spatialAudio.setDucked(false);
          }
        };
      }

      const urls = getSurahAudioUrls(reciter, surahId);
      audioAttemptRef.current = attempt;
      setAudioError(null);
      setAudioLoading(true);
      setIsPlaying(true);
      spatialAudio.setDucked(true);
      audio.src = urls[attempt];
      void audio.play().catch(() => {
        setAudioLoading(false);
        setIsPlaying(false);
        setAudioError('Tap Recite again to start audio');
        spatialAudio.setDucked(false);
      });
    },
    [],
  );

  const handleToggleRecite = useCallback(() => {
    if (isPlaying) {
      stopRecitation();
    } else {
      startRecitation(activeSurahId, reciterId, 0);
    }
  }, [activeSurahId, isPlaying, reciterId, startRecitation, stopRecitation]);

  // Seamlessly follow Surah or reciter changes while actively reciting
  useEffect(() => {
    if (isPlayingRef.current) {
      startRecitation(activeSurahId, reciterId, 0);
    }
  }, [activeSurahId, reciterId, startRecitation]);

  // Clean up streaming audio and restore ambient mosque sound on unmount
  useEffect(
    () => () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        audioRef.current = null;
      }
      spatialAudio.setDucked(false);
    },
    [],
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Noble Quran Mushaf Reader"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(18, 12, 10, 0.48)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.8rem 1rem 0.85rem',
        gap: '0.6rem',
      }}
    >
      {/* Clean Minimal Apple Frosted Top Bar */}
      <div
        className="apple-sheet-enter"
        style={{
          width: 'min(1080px, 100%)',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.16)',
          borderRadius: '9999px',
          padding: '0.38rem 0.65rem 0.38rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <BookOpen size={17} color="#8b1520" />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1d1d1f' }}>
              {activeSurahTranslit}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-quran)',
                fontSize: '1.12rem',
                color: '#171512',
              }}
            >
              سُورَةُ {activeSurahName}
            </span>
            <span style={{ fontSize: '0.72rem', fontWeight: 500, color: '#6e6e73', fontVariantNumeric: 'tabular-nums' }}>
              {rightPage?.pageNumber ?? 1}
              {leftPage ? `–${leftPage.pageNumber}` : ''} / {pagination.pages.length}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.32rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleToggleRecite}
            title={audioError ?? (isPlaying ? 'Pause Surah recitation' : `Stream Surah ${activeSurahTranslit} recitation`)}
            style={{
              ...toolbarBtnStyle(isPlaying),
              backgroundColor: isPlaying ? '#8b1520' : 'rgba(139,21,32,0.09)',
              color: isPlaying ? '#ffffff' : '#6c161f',
            }}
          >
            {audioLoading ? (
              <Loader2 size={13} style={{ animation: 'spin 0.9s linear infinite' }} />
            ) : isPlaying ? (
              <Pause size={13} />
            ) : (
              <Play size={13} />
            )}
            {isPlaying ? 'Pause' : 'Recite'}
          </button>

          <select
            aria-label="Select Quran reciter"
            value={reciterId}
            onChange={(e) => setReciterId(e.target.value as ReciterId)}
            style={{
              border: '1px solid rgba(0,0,0,0.08)',
              borderRadius: '9999px',
              padding: '0.31rem 0.55rem',
              fontSize: '0.7rem',
              fontWeight: 500,
              backgroundColor: 'rgba(0,0,0,0.045)',
              color: '#1d1d1f',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label={flipSoundEnabled ? 'Mute page-flip sound' : 'Enable page-flip sound'}
            aria-pressed={flipSoundEnabled}
            title={flipSoundEnabled ? 'Page-flip sound on' : 'Page-flip sound muted'}
            onClick={() => setFlipSoundEnabled((v) => !v)}
            style={{
              ...toolbarBtnStyle(false),
              padding: '0.36rem 0.52rem',
            }}
          >
            {flipSoundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>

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
            title="Toggle English translation alongside the KFGQPC Uthmanic Arabic script"
          >
            {showTranslation ? 'AR + EN' : 'Arabic Only'}
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(0,0,0,0.055)',
              borderRadius: '9999px',
              padding: '0.12rem',
            }}
          >
            <button
              type="button"
              aria-label="Decrease Quran font size"
              onClick={() => setArabicSize((s) => Math.max(1.0, Number((s - 0.1).toFixed(2))))}
              style={iconChipStyle}
            >
              <Minus size={12} />
            </button>
            <span style={{ fontFamily: 'var(--font-quran)', fontSize: '0.9rem', padding: '0 0.25rem', color: '#1d1d1f' }}>
              أ
            </span>
            <button
              type="button"
              aria-label="Increase Quran font size"
              onClick={() => setArabicSize((s) => Math.min(2.0, Number((s + 0.1).toFixed(2))))}
              style={iconChipStyle}
            >
              <Plus size={12} />
            </button>
          </div>

          <button
            type="button"
            onClick={onMinimizeToStand}
            style={toolbarBtnStyle(false)}
          >
            <Eye size={13} /> 3D Stand
          </button>

          <button
            type="button"
            onClick={onReturnToShelf}
            style={{
              ...toolbarBtnStyle(true),
              backgroundColor: '#8b1520',
              color: '#ffffff',
            }}
          >
            <CornerUpLeft size={13} /> Return to Shelf
          </button>
        </div>
      </div>

      {/* Main Crimson-Maroon Bound Open Mushaf */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          width: 'min(1080px, 100%)',
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
        }}
      >
        <button
          type="button"
          onClick={() => triggerStep('next')}
          disabled={!canGoNext}
          aria-label="Next page toward An-Nas"
          title="Next page (←)"
          style={{ ...navArrowBtnStyle, opacity: canGoNext ? 1 : 0.35 }}
        >
          <ChevronLeft size={20} />
        </button>

        {/* Crimson-Maroon Leather Binding */}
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
            maxHeight: '695px',
            background: 'linear-gradient(135deg, #9f1b28 0%, #7d111b 52%, #550911 100%)',
            borderRadius: '12px',
            padding: '10px 12px',
            border: '2px solid #c9a148',
            boxShadow: '0 28px 65px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255,220,145,0.28)',
            perspective: '2400px',
            userSelect: 'none',
            touchAction: showTranslation ? 'pan-y' : 'none',
            cursor: isGrabbing ? 'grabbing' : 'grab',
          }}
        >
          {/* Two-Page Spread */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              backgroundColor: '#fffee9',
              borderRadius: '6px',
              overflow: 'hidden',
              boxShadow: 'inset 0 0 24px rgba(102, 68, 28, 0.14)',
            }}
          >
            {/* LEFT PAGE (Next page in Arabic RTL) */}
            <div style={{ height: '100%', minHeight: 0, overflow: 'hidden' }}>
              <MushafPageView page={baseLeft} side="left" arabicSize={arabicSize} showTranslation={showTranslation} />
            </div>

            {/* RIGHT PAGE (Current page in Arabic RTL — Al-Fatiha starts here) */}
            <div style={{ height: '100%', minHeight: 0, overflow: 'hidden' }}>
              <MushafPageView page={baseRight} side="right" arabicSize={arabicSize} showTranslation={showTranslation} />
            </div>

            {/* Realistic Central Spine Crease */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: '30px',
                background:
                  'linear-gradient(90deg, rgba(66,40,14,0) 0%, rgba(66,40,14,0.2) 45%, rgba(36,20,6,0.42) 50%, rgba(66,40,14,0.2) 55%, rgba(66,40,14,0) 100%)',
                pointerEvents: 'none',
                zIndex: 5,
              }}
            />

            {/* Animated 3D Turning Page Leaf with Dynamic Fold Shading */}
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
                  boxShadow: `0 0 ${Math.sin(flip.progress * Math.PI) * 38}px rgba(0, 0, 0, 0.34)`,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: '#fffee9',
                    backfaceVisibility: 'hidden',
                    overflow: 'hidden',
                  }}
                >
                  <MushafPageView
                    page={flip.direction === 'next' ? leftPage : rightPage}
                    side={flip.direction === 'next' ? 'left' : 'right'}
                    arabicSize={arabicSize}
                    showTranslation={showTranslation}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: `rgba(42, 24, 8, ${Math.sin(flip.progress * Math.PI) * 0.16})`,
                      pointerEvents: 'none',
                    }}
                  />
                </div>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: '#fffee9',
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    overflow: 'hidden',
                  }}
                >
                  <MushafPageView
                    page={flip.direction === 'next' ? nextRight : prevLeft}
                    side={flip.direction === 'next' ? 'right' : 'left'}
                    arabicSize={arabicSize}
                    showTranslation={showTranslation}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: `rgba(42, 24, 8, ${Math.sin(flip.progress * Math.PI) * 0.16})`,
                      pointerEvents: 'none',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => triggerStep('prev')}
          disabled={!canGoPrev}
          aria-label="Previous page toward Al-Fatiha"
          title="Previous page (→)"
          style={{ ...navArrowBtnStyle, opacity: canGoPrev ? 1 : 0.35 }}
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
              width: 'min(340px, calc(100vw - 4rem))',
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
              gap: '0.6rem',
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
                placeholder="Fatiha, Yasin, الناس, 114..."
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
                gap: '0.18rem',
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
                      padding: '0.4rem 0.65rem',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: isActive ? '#8b1520' : 'transparent',
                      color: isActive ? '#ffffff' : '#1d1d1f',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', textAlign: 'left' }}>
                      <span
                        style={{
                          minWidth: '24px',
                          fontSize: '0.72rem',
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
                        fontFamily: 'var(--font-quran)',
                        fontSize: '1.12rem',
                        color: isActive ? '#f5dea0' : '#171512',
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

      {/* Bottom RTL Scrubber & Iconic Quick-Jump Pills */}
      <div
        className="apple-sheet-enter"
        style={{
          width: 'min(1080px, 100%)',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: '18px',
          padding: '0.42rem 0.9rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.32rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#8b1520', whiteSpace: 'nowrap' }}>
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
              accentColor: '#8b1520',
              direction: 'rtl',
              cursor: 'pointer',
            }}
          />
          <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#8b1520', whiteSpace: 'nowrap' }}>
            Al-Fatiha · 1
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.32rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {QUICK_SURAHS.map((item) => {
            const active =
              activeSurahId === item.id ||
              (leftPage?.primarySurahId === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToSurah(item.id)}
                style={{
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '0.2rem 0.68rem',
                  fontWeight: active ? 600 : 500,
                  fontSize: '0.7rem',
                  backgroundColor: active ? '#8b1520' : 'rgba(139,21,32,0.08)',
                  color: active ? '#ffffff' : '#6c161f',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.66rem',
            color: '#6e6e73',
            letterSpacing: '0.01em',
          }}
        >
          Drag pages, click edges, or use ← / → keys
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
  border: '1px solid rgba(255,255,255,0.35)',
  backgroundColor: 'rgba(255,255,255,0.92)',
  color: '#8b1520',
  boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
