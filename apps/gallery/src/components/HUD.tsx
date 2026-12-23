import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import {
  BookOpen,
  Compass,
  Droplets,
  Footprints,
  HelpCircle,
  Home,
  Layers,
  Map as MapIcon,
  Menu,
  Moon,
  Orbit,
  Pause,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  X,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  LiquidGlassExpandableSidebar,
  type GlassNavGroup,
  type GlassNavItem,
} from '@/components/ui/liquid-glass-expandable-sidebar';
import { HALLS, HALL_LIST } from '../data/halls';
import type { HallId } from '../contracts/artwork';
import { TIME_OF_DAY_LIST, type TimeOfDay } from '../three/lightingPresets';
import type { MobileMoveInput } from '../three/PlayerController';
import type { RotundaStatus } from '../three/CircularGalleryScene';
import { WelcomeTourModal } from './WelcomeTourModal';

interface HUDProps {
  activeHall: HallId;
  timeOfDay: TimeOfDay;
  onChangeTimeOfDay: (time: TimeOfDay) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isGuidedTour: boolean;
  onToggleGuidedTour: () => void;
  onSelectHall: (hallId: HallId) => void;
  onOpenDirectory: () => void;
  onOpenStudio: () => void;
  showFloorplan?: boolean;
  onToggleFloorplan?: () => void;
  journeyProgress?: number;
  onOpenQuran?: () => void;
  isQuranOpen?: boolean;
  onOpenAsmaModal?: (tab: 'names' | 'verses') => void;
  isAsmaOpen?: boolean;
  onVisitWudu?: () => void;
  buildingMode?: 'mosque' | 'rotunda';
  onChangeBuildingMode?: (mode: 'mosque' | 'rotunda') => void;
  rotundaStatus?: RotundaStatus | null;
  onScrubRotunda?: (s: number) => void;
  hoverHint?: string | null;
  hideDock?: boolean;
  onMobileInputChange: (input: MobileMoveInput) => void;
}

const SHORT_HALL_LABELS: Record<HallId, string> = {
  entrance: 'Courtyard',
  typography: 'Sanctuary',
  'royal-gold': 'Qibla',
  turquoise: 'West Wing',
  'ivory-minimalist': 'East Wing',
  'night-exhibition': 'North Alcoves',
};

const TIME_ICONS: Record<TimeOfDay, typeof Sun> = {
  dawn: Sunrise,
  midday: Sun,
  golden: Sunset,
  night: Moon,
};

const glassPillStyle: React.CSSProperties = {
  backgroundColor: 'var(--apple-glass)',
  backdropFilter: 'blur(24px) saturate(180%)',
  WebkitBackdropFilter: 'blur(24px) saturate(180%)',
  border: '1px solid var(--apple-border)',
  boxShadow: 'var(--apple-pill-shadow)',
  color: 'var(--apple-ink)',
  borderRadius: '9999px',
};

export function HUD({
  activeHall,
  timeOfDay,
  onChangeTimeOfDay,
  soundEnabled,
  onToggleSound,
  isGuidedTour,
  onToggleGuidedTour,
  onSelectHall,
  onOpenDirectory,
  onOpenStudio,
  showFloorplan = false,
  onToggleFloorplan,
  journeyProgress = 0,
  onOpenQuran,
  isQuranOpen = false,
  onOpenAsmaModal,
  isAsmaOpen = false,
  onVisitWudu,
  buildingMode = 'mosque',
  onChangeBuildingMode,
  rotundaStatus = null,
  onScrubRotunda,
  hoverHint = null,
  hideDock = false,
  onMobileInputChange,
}: HUDProps) {
  const [showHelp, setShowHelp] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [glideThumbY, setGlideThumbY] = useState(0);
  const [showOnboardingTour, setShowOnboardingTour] = useState(() => {
    try {
      if (typeof window === 'undefined') return false;
      const params = new URLSearchParams(window.location.search);
      // Keep deep links & screenshot URLs clean; auto-open on bare first visits
      if (params.has('hall') || params.has('view') || params.get('tour') === '0') return false;
      return !window.localStorage.getItem('khatt_onboarding_v1');
    } catch {
      return false;
    }
  });
  const [showWelcome, setShowWelcome] = useState(() => {
    try {
      return typeof window !== 'undefined' && !window.sessionStorage.getItem('khatt_welcome_seen');
    } catch {
      return false;
    }
  });

  const dismissOnboardingTour = () => {
    setShowOnboardingTour(false);
    try {
      window.localStorage.setItem('khatt_onboarding_v1', '1');
    } catch {
      // ignore storage errors
    }
  };
  const [initialSidebarExpanded] = useState(() =>
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('sidebar') === 'open',
  );
  const hall = HALLS[activeHall];

  const dismissWelcome = () => {
    setShowWelcome(false);
    try {
      window.sessionStorage.setItem('khatt_welcome_seen', '1');
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!showWelcome) return;
    const timer = window.setTimeout(() => {
      dismissWelcome();
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [showWelcome]);

  const sidebarGroups: GlassNavGroup[] = useMemo(
    () => [
      {
        label: 'Grand Mosque',
        items: [
          {
            id: 'entrance',
            label: 'Outer Courtyard',
            href: '#entrance',
            icon: <Home />,
          },
          {
            id: 'typography',
            label: 'Grand Sanctuary',
            href: '#typography',
            icon: <Compass />,
            children: [
              { id: 'royal-gold', label: 'Qibla Sanctuary', href: '#royal-gold', icon: <Compass /> },
              { id: 'turquoise', label: 'West Colonnade', href: '#turquoise', icon: <Compass /> },
              { id: 'ivory-minimalist', label: 'East Colonnade', href: '#ivory-minimalist', icon: <Compass /> },
              { id: 'night-exhibition', label: 'North Qibla Alcoves', href: '#night-exhibition', icon: <Compass /> },
            ],
          },
          {
            id: 'quran',
            label: 'Noble Quran',
            href: '#quran',
            icon: <BookOpen />,
            badge: 'Al-Fatiha – An-Nas',
          },
          {
            id: 'asma',
            label: '99 Names & Verses',
            href: '#asma',
            icon: <Star />,
            badge: '99 Names',
          },
          {
            id: 'wudu',
            label: 'Ablution (Wudu)',
            href: '#wudu',
            icon: <Droplets />,
          },
        ],
      },
      {
        label: 'Studio & Tools',
        items: [
          { id: 'studio', label: 'Create Artwork', href: '#studio', icon: <Sparkles /> },
          {
            id: 'tour',
            label: isGuidedTour ? 'Pause Walk' : 'Guided Walk',
            href: '#tour',
            icon: isGuidedTour ? <Pause /> : <Footprints />,
            badge: isGuidedTour ? 'Active tour' : undefined,
          },
          { id: 'directory', label: 'Exhibition Directory', href: '#directory', icon: <Layers /> },
          { id: 'map', label: 'Floorplan Map', href: '#map', icon: <MapIcon /> },
        ],
      },
    ],
    [isGuidedTour],
  );

  const sidebarActiveId = isAsmaOpen
    ? 'asma'
    : isQuranOpen
      ? 'quran'
      : showFloorplan
        ? 'map'
        : isGuidedTour
          ? 'tour'
          : activeHall;

  const handleSidebarNavigate = (item: GlassNavItem, event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (item.id === 'asma') {
      onOpenAsmaModal?.('names');
      return;
    }
    if (item.id === 'wudu') {
      onVisitWudu?.();
      return;
    }
    if (item.id === 'quran') {
      onOpenQuran?.();
      return;
    }
    if (item.id === 'studio') {
      onOpenStudio();
      return;
    }
    if (item.id === 'tour') {
      onToggleGuidedTour();
      return;
    }
    if (item.id === 'directory') {
      onOpenDirectory();
      return;
    }
    if (item.id === 'map') {
      onToggleFloorplan?.();
      return;
    }
    if (item.id === 'controls') {
      setShowHelp((v) => !v);
      return;
    }
    if (item.id in HALLS) {
      onSelectHall(item.id as HallId);
    }
  };

  const setMove = (forward: number, strafe: number) => {
    onMobileInputChange({ forward, strafe, lookDeltaX: 0, lookDeltaY: 0 });
  };

  return (
    <>
      {/* Top Floating Bar */}
      <header
        style={{
          position: 'fixed',
          top: '0.85rem',
          left: '0.85rem',
          right: '0.85rem',
          zIndex: 20,
          display: 'flex',
          flexWrap: 'nowrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '0.5rem',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '0.45rem',
            pointerEvents: 'auto',
            minWidth: 0,
            flex: '0 1 auto',
            maxWidth: 'calc(100% - 140px)',
          }}
        >
          <div
            style={{
              ...glassPillStyle,
              borderRadius: '18px',
              padding: '0.46rem 0.9rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.05rem',
              maxWidth: '100%',
            }}
          >
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: 'var(--apple-tertiary)',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              KhattVirtualGallery
            </span>
            <span
              style={{
                fontSize: '0.92rem',
                fontWeight: 600,
                letterSpacing: '-0.01em',
                color: 'var(--apple-ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {buildingMode === 'rotunda' ? 'Circular Exhibition Rotunda' : hall.name}
            </span>
          </div>

          {/* Apple-style Time-of-Day Segmented Control */}
          <div
            role="group"
            aria-label="Time of day lighting"
            style={{
              ...glassPillStyle,
              padding: '0.22rem',
              display: 'inline-flex',
              alignSelf: 'flex-start',
              gap: '0.12rem',
              alignItems: 'center',
            }}
          >
            {TIME_OF_DAY_LIST.map((preset) => {
              const Icon = TIME_ICONS[preset.id];
              const isActive = preset.id === timeOfDay;
              return (
                <button
                  key={preset.id}
                  onClick={() => onChangeTimeOfDay(preset.id)}
                  aria-pressed={isActive}
                  title={`${preset.label} (${preset.arabicLabel})`}
                  style={{
                    backgroundColor: isActive ? '#1d1d1f' : 'transparent',
                    color: isActive ? '#ffffff' : 'var(--apple-secondary)',
                    border: 'none',
                    borderRadius: '9999px',
                    padding: '0.32rem 0.56rem',
                    fontSize: '0.73rem',
                    fontWeight: isActive ? 500 : 400,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Icon size={13} />
                  <span className="desktop-only">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', pointerEvents: 'auto', flexWrap: 'nowrap', alignItems: 'center', flexShrink: 0 }}>
          <button
            onClick={onOpenStudio}
            aria-label="Create artwork"
            style={{
              ...glassPillStyle,
              backgroundColor: '#1d1d1f',
              color: '#ffffff',
              padding: '0.5rem 0.72rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.38rem',
              fontSize: '0.82rem',
              fontWeight: 500,
              whiteSpace: 'nowrap',
            }}
          >
            <Sparkles size={14} /> <span className="desktop-only">Create</span>
          </button>

          <button
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
            aria-pressed={soundEnabled}
            style={{
              ...glassPillStyle,
              backgroundColor: soundEnabled ? '#1d1d1f' : 'var(--apple-glass)',
              color: soundEnabled ? '#ffffff' : 'var(--apple-ink)',
              padding: '0.5rem 0.68rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>

          <button
            className="desktop-only"
            onClick={() => setShowHelp((v) => !v)}
            aria-label="Navigation instructions"
            style={{
              ...glassPillStyle,
              padding: '0.5rem 0.9rem',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 500,
              whiteSpace: 'nowrap',
            }}
          >
            <HelpCircle size={14} /> Controls
          </button>

          <button
            className="mobile-only"
            onClick={() => setShowMobileMenu((v) => !v)}
            aria-label="Open gallery menu"
            aria-expanded={showMobileMenu}
            style={{
              ...glassPillStyle,
              padding: '0.5rem 0.68rem',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.78rem',
              fontWeight: 500,
              whiteSpace: 'nowrap',
            }}
          >
            <Menu size={15} />
          </button>
        </div>
      </header>

      {/* Liquid Glass Expandable Sidebar (Desktop) */}
      <div
        className="desktop-scroll-rail"
        style={{
          position: 'fixed',
          left: '1rem',
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 24,
          pointerEvents: 'auto',
          marginTop: '24px',
        }}
      >
        <LiquidGlassExpandableSidebar
          groups={sidebarGroups}
          activeId={sidebarActiveId}
          brand="Khatt Gallery"
          brandDetail={`${Math.max(0, Math.min(100, journeyProgress))}% · ${hall.arabicName}`}
          brandIcon={<Sparkles size={17} />}
          theme={timeOfDay === 'night' ? 'dark' : 'light'}
          accent={timeOfDay === 'night' ? '#d4af37' : '#0e4c4b'}
          glass={{ blur: 18, opacity: 0.22, saturation: 1.65, edge: 0.9, distortion: 0 }}
          selectionLight={0.9}
          defaultExpanded={initialSidebarExpanded}
          onNavigate={handleSidebarNavigate}
          style={{ '--gn-sidebar-inset': '112px' } as React.CSSProperties}
        />
      </div>

      {/* Contextual Hover Hint Pill */}
      {hoverHint && !hideDock && (
        <div
          style={{
            position: 'fixed',
            bottom: '4.5rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 21,
            maxWidth: '92vw',
            pointerEvents: 'none',
          }}
        >
          <div
            className="apple-sheet-enter"
            style={{
              ...glassPillStyle,
              padding: '0.42rem 0.95rem',
              fontSize: '0.78rem',
              fontWeight: 500,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {hoverHint}
          </div>
        </div>
      )}

      {/* Dismissible First-Visit Welcome Hint (desktop; mobile shows touch D-pad) */}
      {showWelcome && !hoverHint && !hideDock && (
        <div
          className="desktop-only"
          style={{
            position: 'fixed',
            bottom: '4.5rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 21,
            maxWidth: '92vw',
          }}
        >
          <div
            role="status"
            className="apple-sheet-enter"
            onClick={dismissWelcome}
            style={{
              ...glassPillStyle,
              padding: '0.4rem 0.9rem',
              fontSize: '0.76rem',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Drag to look · Scroll or click floor to walk · Click artworks &amp; Quran shelves
            </span>
            <X size={13} style={{ flexShrink: 0, opacity: 0.6 }} />
          </div>
        </div>
      )}

      {/* Bottom Floating Apple-Style Segmented Dock / Circular Rotunda Bar */}
      {!hideDock && buildingMode === 'rotunda' && (
        <nav
          aria-label="Circular Exhibition Rotunda Controls"
          style={{
            ...glassPillStyle,
            position: 'fixed',
            bottom: '1.1rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            padding: '0.36rem 0.7rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            width: 'min(680px, 94vw)',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeBuildingMode?.('mosque')}
            style={{
              backgroundColor: '#1d1d1f',
              border: 'none',
              color: '#ffffff',
              borderRadius: '9999px',
              padding: '0.4rem 0.85rem',
              fontSize: '0.76rem',
              fontWeight: 500,
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <Home size={13} /> Mosque
          </button>

          <input
            type="range"
            min={1.8}
            max={Math.max(3.8, (rotundaStatus?.totalArc ?? 40) - 2.4)}
            step={0.5}
            value={rotundaStatus?.currentS ?? 2.4}
            aria-label="Scroll through the circular exhibition rotunda"
            onChange={(e) => onScrubRotunda?.(Number(e.target.value))}
            style={{ flex: 1, accentColor: '#0e4c4b', cursor: 'pointer', minWidth: '80px' }}
          />

          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 600,
              color: 'var(--apple-ink)',
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {rotundaStatus
              ? `Bay ${rotundaStatus.currentPair} / ${rotundaStatus.totalPairs} · ${rotundaStatus.leftCount}L · ${rotundaStatus.rightCount}R`
              : 'Loading…'}
          </span>
        </nav>
      )}

      {!hideDock && buildingMode === 'mosque' && (
        <nav
          aria-label="Mosque Waypoints"
          className="no-scrollbar"
          style={{
            ...glassPillStyle,
            position: 'fixed',
            bottom: '1.1rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            padding: '0.32rem',
            display: 'flex',
            gap: '0.2rem',
            maxWidth: '94vw',
            overflowX: 'auto',
          }}
        >
          {HALL_LIST.map((h) => {
            const isActive = h.id === activeHall;
            return (
              <button
                key={h.id}
                onClick={() => onSelectHall(h.id)}
                aria-current={isActive ? 'page' : undefined}
                title={h.name}
                style={{
                  backgroundColor: isActive ? '#1d1d1f' : 'transparent',
                  border: 'none',
                  color: isActive ? '#ffffff' : 'var(--apple-secondary)',
                  borderRadius: '9999px',
                  padding: '0.45rem 0.85rem',
                  fontSize: '0.78rem',
                  fontWeight: isActive ? 500 : 400,
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <Compass size={13} />
                {SHORT_HALL_LABELS[h.id]}
              </button>
            );
          })}
          {onChangeBuildingMode && (
            <button
              type="button"
              onClick={() => onChangeBuildingMode('rotunda')}
              title="Open Circular Exhibition Rotunda"
              style={{
                backgroundColor: '#0e4c4b',
                border: 'none',
                color: '#f8e3a3',
                borderRadius: '9999px',
                padding: '0.45rem 0.88rem',
                fontSize: '0.78rem',
                fontWeight: 500,
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <Orbit size={13} />
              Rotunda
            </button>
          )}
        </nav>
      )}

      {/* Frosted Mobile Menu Drawer */}
      {showMobileMenu && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery Menu"
          onClick={() => setShowMobileMenu(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 45,
            backgroundColor: 'rgba(0, 0, 0, 0.28)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'flex-end',
            padding: '4.5rem 1rem 1rem',
          }}
        >
          <div
            className="apple-sheet-enter"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--apple-surface)',
              border: '1px solid var(--apple-border)',
              boxShadow: 'var(--apple-shadow)',
              borderRadius: '20px',
              padding: '0.85rem',
              width: 'min(270px, calc(100vw - 2rem))',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.2rem 0.4rem 0.45rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--apple-ink)' }}>
                Explore Mosque
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setShowMobileMenu(false)}
                style={{
                  border: 'none',
                  backgroundColor: '#f0f0f2',
                  color: '#6e6e73',
                  width: '26px',
                  height: '26px',
                  borderRadius: '9999px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={14} />
              </button>
            </div>
            {[
              { icon: BookOpen, label: 'Noble Quran', action: () => onOpenQuran?.() },
              { icon: Star, label: '99 Names & Verses', action: () => onOpenAsmaModal?.('names') },
              { icon: Droplets, label: 'Ablution Wing (Wudu)', action: () => onVisitWudu?.() },
              ...(onChangeBuildingMode
                ? [{
                    icon: Orbit,
                    label: buildingMode === 'rotunda' ? 'Grand Mosque' : 'Circular Rotunda',
                    action: () => onChangeBuildingMode(buildingMode === 'rotunda' ? 'mosque' : 'rotunda'),
                  }]
                : []),
              { icon: isGuidedTour ? Pause : Footprints, label: isGuidedTour ? 'Pause Walk' : 'Guided Walk', action: onToggleGuidedTour },
              { icon: Layers, label: 'Exhibition Directory', action: onOpenDirectory },
              ...(onToggleFloorplan ? [{ icon: MapIcon, label: 'Floorplan Map', action: onToggleFloorplan }] : []),
              { icon: HelpCircle, label: 'Interactive Guide', action: () => setShowOnboardingTour(true) },
              { icon: HelpCircle, label: 'Controls & Help', action: () => setShowHelp(true) },
            ].map((item) => {
              const ItemIcon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    item.action();
                  }}
                  style={{
                    border: 'none',
                    borderRadius: '12px',
                    backgroundColor: 'transparent',
                    color: 'var(--apple-ink)',
                    padding: '0.62rem 0.7rem',
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    textAlign: 'left',
                  }}
                >
                  <ItemIcon size={16} color="var(--apple-secondary)" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Touch-friendly Mobile D-Pad */}
      <div
        className="mobile-dpad"
        aria-label="Touch navigation controls"
        style={{
          position: 'fixed',
          bottom: '5rem',
          left: '1rem',
          zIndex: 20,
          gridTemplateColumns: 'repeat(3, 42px)',
          gridTemplateRows: 'repeat(3, 42px)',
          gap: '5px',
        }}
      >
        <div />
        <button
          aria-label="Move forward"
          onPointerDown={() => setMove(1, 0)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          style={dpadBtnStyle}
        >
          <ArrowUp size={16} />
        </button>
        <div />
        <button
          aria-label="Strafe left"
          onPointerDown={() => setMove(0, -1)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          style={dpadBtnStyle}
        >
          <ArrowLeft size={16} />
        </button>
        <div />
        <button
          aria-label="Strafe right"
          onPointerDown={() => setMove(0, 1)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          style={dpadBtnStyle}
        >
          <ArrowRight size={16} />
        </button>
        <div />
        <button
          aria-label="Move backward"
          onPointerDown={() => setMove(-1, 0)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          style={dpadBtnStyle}
        >
          <ArrowDown size={16} />
        </button>
        <div />
      </div>

      {/* Mobile One-Handed Touch Glide Rail (scroll forward/backward smoothly with your thumb) */}
      <div
        className="mobile-glide-rail"
        aria-label="Touch glide scroll rail"
        style={{
          position: 'fixed',
          bottom: '5rem',
          right: '1rem',
          zIndex: 20,
          width: '44px',
          height: '132px',
          borderRadius: '9999px',
          backgroundColor: 'var(--apple-glass)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--apple-border)',
          boxShadow: 'var(--apple-pill-shadow)',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          touchAction: 'none',
          padding: '6px 0',
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const rect = e.currentTarget.getBoundingClientRect();
          const norm = Math.max(-1, Math.min(1, ((rect.top + rect.height / 2) - e.clientY) / (rect.height * 0.42)));
          setGlideThumbY(-norm * 40);
          setMove(norm * 1.15, 0);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0 && e.pointerType === 'mouse') return;
          const rect = e.currentTarget.getBoundingClientRect();
          const norm = Math.max(-1, Math.min(1, ((rect.top + rect.height / 2) - e.clientY) / (rect.height * 0.42)));
          setGlideThumbY(-norm * 40);
          setMove(norm * 1.15, 0);
        }}
        onPointerUp={() => {
          setGlideThumbY(0);
          setMove(0, 0);
        }}
        onPointerCancel={() => {
          setGlideThumbY(0);
          setMove(0, 0);
        }}
      >
        <ArrowUp size={12} color="var(--apple-tertiary)" style={{ position: 'absolute', top: '8px', pointerEvents: 'none' }} />
        <div
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '9999px',
            backgroundColor: '#0e4c4b',
            color: '#f8e3a3',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateY(${glideThumbY}px)`,
            transition: glideThumbY === 0 ? 'transform 0.18s ease-out' : 'none',
            pointerEvents: 'none',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          }}
        >
          <Footprints size={13} />
        </div>
        <ArrowDown size={12} color="var(--apple-tertiary)" style={{ position: 'absolute', bottom: '8px', pointerEvents: 'none' }} />
      </div>

      {/* First-Visit Interactive Welcome & Onboarding Tour */}
      {showOnboardingTour && !hideDock && (
        <WelcomeTourModal
          onClose={dismissOnboardingTour}
          onStartGuidedTour={() => {
            if (!isGuidedTour) onToggleGuidedTour();
          }}
        />
      )}

      {/* Controls Sheet */}
      {showHelp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Instructions"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 40,
            backgroundColor: 'rgba(0, 0, 0, 0.25)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setShowHelp(false)}
        >
          <div
            style={{
              backgroundColor: 'var(--apple-surface)',
              border: '1px solid var(--apple-border)',
              boxShadow: 'var(--apple-shadow)',
              borderRadius: '22px',
              padding: '1.75rem',
              maxWidth: '420px',
              width: '100%',
              position: 'relative',
              color: 'var(--apple-ink)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowHelp(false)}
              aria-label="Close instructions"
              style={closeCircleBtnStyle}
            >
              <X size={16} />
            </button>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 600, letterSpacing: '-0.02em' }}>
              Walkthrough Controls
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--apple-secondary)', marginTop: '0.25rem' }}>
              Explore the courtyard, marble pillars, and wall calligraphy freely.
            </p>
            <ul
              style={{
                marginTop: '1rem',
                listStyle: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
                fontSize: '0.88rem',
                color: 'var(--apple-secondary)',
              }}
            >
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Footprint Walk:</strong> Hover the marble floor to aim the footprints, then click any spot or teal footprint marker to glide there.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Inspect Live:</strong> Click any wall artwork to glide right up to it and open its identity &amp; download sheet.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Guided Walk:</strong> Start an automatic tour through the courtyard, pillars, Mihrab &amp; galleries.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Manual Walk:</strong> Use W A S D or Arrow Keys (or touch D-pad).
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Scroll Walkthrough:</strong> Scroll down/up to glide smoothly forward or backward through the mosque; swipe horizontally on a trackpad to turn.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Pinch / Camera Zoom:</strong> Hold Ctrl + Scroll (or pinch on a trackpad) to zoom smoothly, and press 0 to reset view.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Look Around:</strong> Click and drag anywhere on the scene.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Quran Stand &amp; Mushaf:</strong> Click any of the 3 Qibla bookshelves (or the carved walnut Rehal stand) to bring the Mushaf forward, then drag or click pages from Al-Fatiha to An-Nas.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Inspect &amp; Download:</strong> Click any framed wall artwork.
              </li>
            </ul>
            <button
              type="button"
              onClick={() => {
                setShowHelp(false);
                setShowOnboardingTour(true);
              }}
              style={{
                marginTop: '1.15rem',
                width: '100%',
                border: 'none',
                borderRadius: '9999px',
                backgroundColor: '#0e4c4b',
                color: '#f8e3a3',
                padding: '0.62rem 1rem',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Replay Interactive Guide
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const dpadBtnStyle: React.CSSProperties = {
  backgroundColor: 'var(--apple-glass)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid var(--apple-border)',
  boxShadow: 'var(--apple-pill-shadow)',
  color: 'var(--apple-ink)',
  borderRadius: '12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  touchAction: 'none',
};

const closeCircleBtnStyle: React.CSSProperties = {
  position: 'absolute',
  top: '1.1rem',
  right: '1.1rem',
  width: '32px',
  height: '32px',
  borderRadius: '9999px',
  backgroundColor: '#f0f0f2',
  border: 'none',
  color: '#6e6e73',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
