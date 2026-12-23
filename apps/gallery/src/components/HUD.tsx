import { useState } from 'react';
import {
  Compass,
  Footprints,
  HelpCircle,
  Home,
  Layers,
  Map as MapIcon,
  Moon,
  Pause,
  Sparkles,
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
import { HALLS, HALL_LIST } from '../data/halls';
import type { HallId } from '../contracts/artwork';
import { TIME_OF_DAY_LIST, type TimeOfDay } from '../three/lightingPresets';
import type { MobileMoveInput } from '../three/PlayerController';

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
  onMobileInputChange: (input: MobileMoveInput) => void;
}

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
  onMobileInputChange,
}: HUDProps) {
  const [showHelp, setShowHelp] = useState(false);
  const hall = HALLS[activeHall];

  const setMove = (forward: number, strafe: number) => {
    onMobileInputChange({ forward, strafe, lookDeltaX: 0, lookDeltaY: 0 });
  };

  return (
    <>
      {/* Top Floating Bar */}
      <header
        style={{
          position: 'fixed',
          top: '1rem',
          left: '1rem',
          right: '1rem',
          zIndex: 20,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '0.6rem',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', pointerEvents: 'auto' }}>
          <div
            style={{
              ...glassPillStyle,
              borderRadius: '18px',
              padding: '0.5rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.05rem',
            }}
          >
            <span
              style={{
                fontSize: '0.65rem',
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: 'var(--apple-tertiary)',
                textTransform: 'uppercase',
              }}
            >
              KhattVirtualGallery
            </span>
            <span
              style={{
                fontSize: '0.98rem',
                fontWeight: 600,
                letterSpacing: '-0.01em',
                color: 'var(--apple-ink)',
              }}
            >
              {hall.name}
            </span>
          </div>

          {/* Apple-style Time-of-Day Segmented Control */}
          <div
            role="group"
            aria-label="Time of day lighting"
            style={{
              ...glassPillStyle,
              padding: '0.24rem',
              display: 'flex',
              gap: '0.15rem',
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
                    padding: '0.32rem 0.62rem',
                    fontSize: '0.73rem',
                    fontWeight: isActive ? 500 : 400,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Icon size={13} />
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', pointerEvents: 'auto', flexWrap: 'wrap' }}>
          <button
            onClick={onOpenStudio}
            style={{
              ...glassPillStyle,
              backgroundColor: '#1d1d1f',
              color: '#ffffff',
              padding: '0.5rem 0.95rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 500,
            }}
          >
            <Sparkles size={14} /> Create
          </button>

          <button
            onClick={onToggleGuidedTour}
            style={{
              ...glassPillStyle,
              backgroundColor: isGuidedTour ? '#1d1d1f' : 'var(--apple-glass)',
              color: isGuidedTour ? '#ffffff' : 'var(--apple-ink)',
              padding: '0.5rem 0.95rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 500,
            }}
          >
            {isGuidedTour ? <Pause size={14} /> : <Footprints size={14} />}
            {isGuidedTour ? 'Pause Walk' : 'Guided Walk'}
          </button>

          <button
            onClick={onOpenDirectory}
            style={{
              ...glassPillStyle,
              padding: '0.5rem 0.95rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 500,
            }}
          >
            <Layers size={14} /> Directory
          </button>

          {onToggleFloorplan && (
            <button
              onClick={onToggleFloorplan}
              aria-label="Toggle floorplan map"
              aria-pressed={showFloorplan}
              style={{
                ...glassPillStyle,
                backgroundColor: showFloorplan ? '#1d1d1f' : 'var(--apple-glass)',
                color: showFloorplan ? '#ffffff' : 'var(--apple-ink)',
                padding: '0.5rem 0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.82rem',
                fontWeight: 500,
              }}
            >
              <MapIcon size={14} /> Map
            </button>
          )}

          {activeHall !== 'entrance' && (
            <button
              onClick={() => onSelectHall('entrance')}
              style={{
                ...glassPillStyle,
                padding: '0.5rem 0.95rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.82rem',
                fontWeight: 500,
              }}
            >
              <Home size={14} /> Courtyard
            </button>
          )}

          <button
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
            aria-pressed={soundEnabled}
            style={{
              ...glassPillStyle,
              backgroundColor: soundEnabled ? '#1d1d1f' : 'var(--apple-glass)',
              color: soundEnabled ? '#ffffff' : 'var(--apple-ink)',
              padding: '0.5rem 0.72rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>

          <button
            onClick={() => setShowHelp((v) => !v)}
            aria-label="Navigation instructions"
            style={{
              ...glassPillStyle,
              padding: '0.5rem 0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 500,
            }}
          >
            <HelpCircle size={14} /> Controls
          </button>
        </div>
      </header>

      {/* Bottom Floating Apple-Style Segmented Dock */}
      <nav
        aria-label="Mosque Waypoints"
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
              {h.name}
            </button>
          );
        })}
      </nav>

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
                <strong style={{ color: 'var(--apple-ink)' }}>Look Around:</strong> Click and drag anywhere on the scene.
              </li>
              <li>
                <strong style={{ color: 'var(--apple-ink)' }}>Inspect &amp; Download:</strong> Click any framed wall artwork.
              </li>
            </ul>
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
