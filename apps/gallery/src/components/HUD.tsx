import { useState } from 'react';
import { Compass, Footprints, HelpCircle, Home, Layers, Pause, X, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { HALLS, HALL_LIST } from '../data/halls';
import type { HallId } from '../contracts/artwork';
import type { MobileMoveInput } from '../three/PlayerController';

interface HUDProps {
  activeHall: HallId;
  isGuidedTour: boolean;
  onToggleGuidedTour: () => void;
  onSelectHall: (hallId: HallId) => void;
  onOpenDirectory: () => void;
  onMobileInputChange: (input: MobileMoveInput) => void;
}

export function HUD({
  activeHall,
  isGuidedTour,
  onToggleGuidedTour,
  onSelectHall,
  onOpenDirectory,
  onMobileInputChange,
}: HUDProps) {
  const [showHelp, setShowHelp] = useState(false);
  const hall = HALLS[activeHall];

  const setMove = (forward: number, strafe: number) => {
    onMobileInputChange({ forward, strafe, lookDeltaX: 0, lookDeltaY: 0 });
  };

  return (
    <>
      {/* Top Bar: Hall Indicator + Return to Lobby + Help */}
      <header
        style={{
          position: 'fixed',
          top: '0.85rem',
          left: '0.85rem',
          right: '0.85rem',
          zIndex: 20,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            backgroundColor: 'var(--glass-bg)',
            backdropFilter: 'blur(10px)',
            border: '1px solid var(--glass-border)',
            borderRadius: '10px',
            padding: '0.45rem 0.75rem',
          }}
        >
          <div style={{ fontSize: '0.65rem', letterSpacing: '0.1em', color: '#c9a24d', textTransform: 'uppercase' }}>
            KhattVirtualGallery
          </div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem', fontWeight: 600 }}>
            {hall.name}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', pointerEvents: 'auto' }}>
          <button
            onClick={onToggleGuidedTour}
            style={{
              backgroundColor: isGuidedTour ? 'rgba(201, 162, 77, 0.28)' : 'var(--glass-bg)',
              backdropFilter: 'blur(10px)',
              border: isGuidedTour ? '1px solid #c9a24d' : '1px solid var(--glass-border)',
              color: '#f8f5ef',
              borderRadius: '10px',
              padding: '0.45rem 0.7rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.8rem',
            }}
          >
            {isGuidedTour ? <Pause size={15} /> : <Footprints size={15} />}
            {isGuidedTour ? 'Pause Walk' : 'Guided Walk'}
          </button>
          <button
            onClick={onOpenDirectory}
            style={{
              backgroundColor: 'var(--glass-bg)',
              backdropFilter: 'blur(10px)',
              border: '1px solid var(--glass-border)',
              color: '#f8f5ef',
              borderRadius: '10px',
              padding: '0.45rem 0.7rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.8rem',
            }}
          >
            <Layers size={15} /> Directory
          </button>
          {activeHall !== 'entrance' && (
            <button
              onClick={() => onSelectHall('entrance')}
              style={{
                backgroundColor: 'var(--glass-bg)',
                backdropFilter: 'blur(10px)',
                border: '1px solid var(--glass-border)',
                color: '#f8f5ef',
                borderRadius: '10px',
                padding: '0.55rem 0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.85rem',
              }}
            >
              <Home size={16} /> Return to Lobby
            </button>
          )}
          <button
            onClick={() => setShowHelp((v) => !v)}
            aria-label="Navigation instructions"
            style={{
              backgroundColor: 'var(--glass-bg)',
              backdropFilter: 'blur(10px)',
              border: '1px solid var(--glass-border)',
              color: '#f8f5ef',
              borderRadius: '10px',
              padding: '0.55rem 0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.85rem',
            }}
          >
            <HelpCircle size={16} /> Controls
          </button>
        </div>
      </header>

      {/* Bottom Hall Switcher */}
      <nav
        aria-label="Museum Halls"
        style={{
          position: 'fixed',
          bottom: '0.85rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          backgroundColor: 'var(--glass-bg)',
          backdropFilter: 'blur(10px)',
          border: '1px solid var(--glass-border)',
          borderRadius: '12px',
          padding: '0.4rem',
          display: 'flex',
          gap: '0.35rem',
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
                backgroundColor: isActive ? 'rgba(201, 162, 77, 0.25)' : 'transparent',
                border: isActive ? '1px solid #c9a24d' : '1px solid transparent',
                color: isActive ? '#f8f5ef' : '#cbd5e1',
                borderRadius: '8px',
                padding: '0.4rem 0.7rem',
                fontSize: '0.78rem',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <Compass size={13} />
              {h.name.replace(' Collection', '').replace(' Hall', '')}
            </button>
          );
        })}
      </nav>

      {/* Touch-friendly Mobile D-Pad (shown on small/touch screens) */}
      <div
        className="mobile-dpad"
        aria-label="Touch navigation controls"
        style={{
          position: 'fixed',
          bottom: '4.5rem',
          left: '1rem',
          zIndex: 20,
          gridTemplateColumns: 'repeat(3, 40px)',
          gridTemplateRows: 'repeat(3, 40px)',
          gap: '4px',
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

      {/* Navigation Instructions Modal */}
      {showHelp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Instructions"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 40,
            backgroundColor: 'rgba(10, 12, 16, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setShowHelp(false)}
        >
          <div
            style={{
              backgroundColor: '#14171d',
              border: '1px solid var(--glass-border)',
              borderRadius: '12px',
              padding: '1.5rem',
              maxWidth: '420px',
              width: '100%',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowHelp(false)}
              aria-label="Close instructions"
              style={{
                position: 'absolute',
                top: '0.85rem',
                right: '0.85rem',
                background: 'transparent',
                border: 'none',
                color: '#f8f5ef',
              }}
            >
              <X size={18} />
            </button>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: '#c9a24d' }}>
              Museum Navigation
            </h2>
            <ul style={{ marginTop: '0.75rem', paddingLeft: '1.2rem', lineHeight: 1.7, fontSize: '0.9rem', color: '#d6d1c7' }}>
              <li><strong>Click to Walk:</strong> Click anywhere on the marble floor to walk there smoothly</li>
              <li><strong>Guided Walkthrough:</strong> Click &ldquo;Guided Walk&rdquo; to tour the courtyard, pillars, Mihrab &amp; galleries</li>
              <li><strong>Manual Walk:</strong> W A S D or Arrow Keys (or touch D-pad)</li>
              <li><strong>Look Around:</strong> Click and drag anywhere on the scene</li>
              <li><strong>Inspect &amp; Download:</strong> Click any framed artwork on the wall</li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

const dpadBtnStyle: React.CSSProperties = {
  backgroundColor: 'rgba(16, 18, 22, 0.65)',
  border: '1px solid rgba(201, 162, 77, 0.35)',
  color: '#f8f5ef',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  touchAction: 'none',
};
