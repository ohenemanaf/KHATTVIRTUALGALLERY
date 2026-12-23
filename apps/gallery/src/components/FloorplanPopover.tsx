import { X } from 'lucide-react';
import type { ArtworkV1 } from '../contracts/artwork';
import { INTERIOR_PILLARS, MOSQUE, UMBRELLA_POSITIONS } from '../data/halls';
import type { ArtworkWallSlot } from '../three/artworkSlots';
import {
  ROTUNDA_CENTER_Z,
  ROTUNDA_DOOR_HALF_W,
  ROTUNDA_NORTH_DOOR_Z,
  ROTUNDA_SOUTH_DOOR_Z,
} from '../three/rotundaWorldMath';

interface FloorplanPopoverProps {
  artworks: ArtworkV1[];
  slotMap: Map<string, ArtworkWallSlot>;
  selectedArtworkId?: string | null;
  onFloorSelect: (point: { x: number; z: number }) => void;
  onSelectArtwork: (artwork: ArtworkV1) => void;
  onVisitWudu?: () => void;
  onOpenRotunda?: () => void;
  onClose: () => void;
}

const WORLD_MIN_X = -MOSQUE.halfW; // -26
const WORLD_MAX_X = MOSQUE.halfW;  // +26
const WORLD_MIN_Z = MOSQUE.northZ; // -26 (Qibla / North at top)
const WORLD_MAX_Z = MOSQUE.southZ; // +44 (Courtyard / South at bottom)

const PAD = 16;
const SVG_W = 220;
const SVG_H = 290;
const INNER_W = SVG_W - PAD * 2;
const INNER_H = SVG_H - PAD * 2;

function toSvgX(worldX: number): number {
  return PAD + ((worldX - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X)) * INNER_W;
}

function toSvgY(worldZ: number): number {
  return PAD + ((worldZ - WORLD_MIN_Z) / (WORLD_MAX_Z - WORLD_MIN_Z)) * INNER_H;
}

/**
 * Compact Apple-style interactive architectural floorplan of the 52m × 70m
 * Grand White Mosque. Click any floor area to glide smoothly there, or click
 * any coloured artwork marker to glide straight up to inspect it on the wall.
 */
export function FloorplanPopover({
  artworks,
  slotMap,
  selectedArtworkId,
  onFloorSelect,
  onSelectArtwork,
  onVisitWudu,
  onOpenRotunda,
  onClose,
}: FloorplanPopoverProps) {
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * SVG_W;
    const py = ((e.clientY - rect.top) / rect.height) * SVG_H;
    const worldX = WORLD_MIN_X + ((px - PAD) / INNER_W) * (WORLD_MAX_X - WORLD_MIN_X);
    const worldZ = WORLD_MIN_Z + ((py - PAD) / INNER_H) * (WORLD_MAX_Z - WORLD_MIN_Z);
    if (
      worldX < WORLD_MIN_X + 1.5 ||
      worldX > WORLD_MAX_X - 1.5 ||
      worldZ < WORLD_MIN_Z + 1.5 ||
      worldZ > WORLD_MAX_Z - 1.5
    ) {
      return;
    }
    onFloorSelect({ x: worldX, z: worldZ });
  };

  const facadeY = toSvgY(MOSQUE.facadeZ);
  const poolX = toSvgX(MOSQUE.courtyardPool.minX);
  const poolY = toSvgY(MOSQUE.courtyardPool.minZ);
  const poolW = toSvgX(MOSQUE.courtyardPool.maxX) - poolX;
  const poolH = toSvgY(MOSQUE.courtyardPool.maxZ) - poolY;
  const domeCx = toSvgX(0);
  const domeCy = toSvgY(MOSQUE.domeCenterZ);
  const domeR = (MOSQUE.domeRadius / (WORLD_MAX_X - WORLD_MIN_X)) * INNER_W;
  const wuduX = toSvgX(MOSQUE.wuduAlcove.minX);
  const wuduY = toSvgY(MOSQUE.wuduAlcove.minZ);
  const wuduW = toSvgX(MOSQUE.wuduAlcove.maxX) - wuduX;
  const wuduH = toSvgY(MOSQUE.wuduAlcove.maxZ) - wuduY;
  const mihrabX = toSvgX(MOSQUE.mihrabApse.minX);
  const mihrabW = toSvgX(MOSQUE.mihrabApse.maxX) - mihrabX;
  const mihrabY = toSvgY(MOSQUE.mihrabApse.minZ);
  const mihrabH = PAD - mihrabY;

  return (
    <aside
      role="dialog"
      aria-label="Mosque floorplan map"
      style={{
        position: 'fixed',
        right: '1rem',
        bottom: '4.6rem',
        zIndex: 28,
        width: '248px',
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(26px) saturate(180%)',
        WebkitBackdropFilter: 'blur(26px) saturate(180%)',
        border: '1px solid var(--apple-border)',
        boxShadow: 'var(--apple-shadow)',
        borderRadius: '20px',
        padding: '0.85rem',
        color: 'var(--apple-ink)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '0.62rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--apple-tertiary)' }}>
            Interactive Map
          </div>
          <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Grand Mosque Plan</div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close floorplan"
          style={{
            width: '26px',
            height: '26px',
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
          <X size={13} />
        </button>
      </div>

      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        onClick={handleSvgClick}
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          cursor: 'crosshair',
          borderRadius: '12px',
          backgroundColor: '#f7f7f5',
        }}
      >
        {/* Outer Mosque Footprint */}
        <rect
          x={PAD}
          y={PAD}
          width={INNER_W}
          height={facadeY - PAD}
          fill="#ffffff"
          stroke="#1d1d1f"
          strokeWidth={1.6}
          strokeOpacity={0.65}
        />
        <rect
          x={PAD}
          y={facadeY}
          width={INNER_W}
          height={SVG_H - PAD - facadeY}
          fill="#f1f5f9"
          stroke="#1d1d1f"
          strokeWidth={1.2}
          strokeOpacity={0.45}
        />

        {/* Open Facade Portal Gaps */}
        {MOSQUE.portals.map((p, idx) => (
          <line
            key={idx}
            x1={toSvgX(p.minX)}
            y1={facadeY}
            x2={toSvgX(p.maxX)}
            y2={facadeY}
            stroke="#f7f7f5"
            strokeWidth={3.5}
          />
        ))}

        {/* Central Dome Ring */}
        <circle
          cx={domeCx}
          cy={domeCy}
          r={domeR}
          fill="none"
          stroke="#86868b"
          strokeWidth={1}
          strokeDasharray="3 3"
          opacity={0.75}
        />

        {/* Recessed Walk-In Imam Mihrab Apse at North Qibla */}
        <g
          onClick={(e) => {
            e.stopPropagation();
            onFloorSelect({ x: 0, z: -42.1 });
          }}
          style={{ cursor: 'pointer' }}
        >
          <title>Imam Mihrab Apse (walk-in recessed sanctuary)</title>
          <rect
            x={mihrabX}
            y={mihrabY}
            width={mihrabW}
            height={mihrabH + 2}
            rx={2}
            fill="#e6f3f4"
            stroke="#0e4c4b"
            strokeWidth={1.1}
          />
          <text
            x={domeCx}
            y={mihrabY + mihrabH / 2 + 2}
            textAnchor="middle"
            fontSize="4.6"
            fontWeight="700"
            fill="#0e4c4b"
            letterSpacing="0.3"
          >
            MIHRAB
          </text>
        </g>

        {/* Live Attached East Circular Exhibition Rotunda Loop */}
        <g
          onClick={(e) => {
            e.stopPropagation();
            onOpenRotunda?.();
          }}
          style={{ cursor: 'pointer' }}
        >
          <title>Circular Exhibition Rotunda (live open walk-through on East wall)</title>
          <path
            d={`M ${PAD + INNER_W} ${toSvgY(ROTUNDA_SOUTH_DOOR_Z)} C ${SVG_W - 2} ${toSvgY(ROTUNDA_SOUTH_DOOR_Z)}, ${SVG_W - 2} ${toSvgY(ROTUNDA_NORTH_DOOR_Z)}, ${PAD + INNER_W} ${toSvgY(ROTUNDA_NORTH_DOOR_Z)}`}
            fill="none"
            stroke="#0e4c4b"
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.22}
          />
          <path
            d={`M ${PAD + INNER_W} ${toSvgY(ROTUNDA_SOUTH_DOOR_Z)} C ${SVG_W - 2} ${toSvgY(ROTUNDA_SOUTH_DOOR_Z)}, ${SVG_W - 2} ${toSvgY(ROTUNDA_NORTH_DOOR_Z)}, ${PAD + INNER_W} ${toSvgY(ROTUNDA_NORTH_DOOR_Z)}`}
            fill="none"
            stroke="#0e4c4b"
            strokeWidth={2.2}
            strokeDasharray="4 2"
            opacity={0.85}
          />
          <line
            x1={PAD + INNER_W}
            y1={toSvgY(ROTUNDA_SOUTH_DOOR_Z - ROTUNDA_DOOR_HALF_W)}
            x2={PAD + INNER_W}
            y2={toSvgY(ROTUNDA_SOUTH_DOOR_Z + ROTUNDA_DOOR_HALF_W)}
            stroke="#f7f7f5"
            strokeWidth={3.5}
          />
          <line
            x1={PAD + INNER_W}
            y1={toSvgY(ROTUNDA_NORTH_DOOR_Z - ROTUNDA_DOOR_HALF_W)}
            x2={PAD + INNER_W}
            y2={toSvgY(ROTUNDA_NORTH_DOOR_Z + ROTUNDA_DOOR_HALF_W)}
            stroke="#f7f7f5"
            strokeWidth={3.5}
          />
          <text
            x={SVG_W - 6}
            y={toSvgY(ROTUNDA_CENTER_Z)}
            textAnchor="middle"
            fontSize="4.6"
            fontWeight="700"
            fill="#0e4c4b"
            letterSpacing="0.4"
            transform={`rotate(-90 ${SVG_W - 6} ${toSvgY(ROTUNDA_CENTER_Z)})`}
          >
            ROTUNDA
          </text>
        </g>

        {/* 4 Full-Span Translucent Medina Shading Canopies */}
        {UMBRELLA_POSITIONS.map(([ux, uz], idx) => (
          <g key={`umb-${idx}`}>
            <rect
              x={toSvgX(ux - 18.75)}
              y={toSvgY(uz - 12.25)}
              width={toSvgX(ux + 18.75) - toSvgX(ux - 18.75)}
              height={toSvgY(uz + 12.25) - toSvgY(uz - 12.25)}
              rx={2}
              fill="rgba(253, 250, 242, 0.55)"
              stroke="#c9a148"
              strokeWidth={0.8}
              strokeDasharray="2 2"
            />
            <circle cx={toSvgX(ux)} cy={toSvgY(uz)} r={2.2} fill="#5fa3aa" stroke="#c9a148" strokeWidth={0.7} />
          </g>
        ))}

        {/* Courtyard Reflecting Pool */}
        <rect
          x={poolX}
          y={poolY}
          width={poolW}
          height={poolH}
          rx={3}
          fill="#bae6fd"
          stroke="#38bdf8"
          strokeWidth={1}
        />

        {/* South-East Courtyard Riwaq Wudu Ablution Alcove */}
        <g
          onClick={(e) => {
            e.stopPropagation();
            if (onVisitWudu) onVisitWudu();
            else onFloorSelect({ x: 20, z: 67.5 });
          }}
          style={{ cursor: 'pointer' }}
        >
          <title>Ablution Wing (Wudu · الميضأة)</title>
          <rect
            x={wuduX}
            y={wuduY}
            width={wuduW}
            height={wuduH}
            rx={2}
            fill="#a7d8de"
            stroke="#0e4c4b"
            strokeWidth={0.9}
          />
          <text
            x={wuduX + wuduW / 2}
            y={wuduY - 3}
            textAnchor="middle"
            fontSize="6"
            fontWeight="700"
            fill="#0e4c4b"
            letterSpacing="0.5"
          >
            WUDU
          </text>
        </g>

        {/* 20 Interior Marble Pillars */}
        {INTERIOR_PILLARS.map(([px, pz], idx) => (
          <circle
            key={idx}
            cx={toSvgX(px)}
            cy={toSvgY(pz)}
            r={2.4}
            fill="#9ca3af"
          />
        ))}

        {/* Subtle Zone Labels */}
        <text
          x={domeCx}
          y={PAD + 16}
          textAnchor="middle"
          fontSize="7"
          fontWeight="600"
          fill="#86868b"
          letterSpacing="0.8"
        >
          QIBLA · MIHRAB
        </text>
        <text
          x={domeCx}
          y={SVG_H - PAD - 8}
          textAnchor="middle"
          fontSize="7"
          fontWeight="600"
          fill="#86868b"
          letterSpacing="0.8"
        >
          COURTYARD
        </text>

        {/* Interactive Artwork Pins */}
        {artworks.map((art) => {
          const slot = slotMap.get(art.id);
          if (!slot) return null;
          const isSelected = art.id === selectedArtworkId;
          const cx = toSvgX(slot.pos[0]);
          const cy = toSvgY(slot.pos[2]);
          return (
            <g
              key={art.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectArtwork(art);
              }}
              style={{ cursor: 'pointer' }}
            >
              <title>{`${art.title.en} (${art.sourceText.ar})`}</title>
              {isSelected && (
                <circle cx={cx} cy={cy} r={6.8} fill="none" stroke="#1d1d1f" strokeWidth={1.4} opacity={0.85} />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 4.4 : 2.9}
                fill={art.palette.arabicFill}
                stroke="#1d1d1f"
                strokeWidth={0.75}
              />
            </g>
          );
        })}
      </svg>

      <div style={{ fontSize: '0.68rem', color: 'var(--apple-secondary)', textAlign: 'center' }}>
        Click floor to walk · Click dot to inspect
      </div>
    </aside>
  );
}
