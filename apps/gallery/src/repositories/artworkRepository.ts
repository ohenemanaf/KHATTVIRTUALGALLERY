import type { ArtworkV1, HallId } from '../contracts/artwork';
import { ARTWORKS } from '../data/artworks';

export interface ArtworkRepositoryConfig {
  apiBaseUrl?: string;
}

export type WeaveRhythm = 'alternating' | 'arabic-over' | 'english-over';

export interface WeaveParams {
  arabicText: string;
  englishText: string;
  weavingStyle: string;
  designStyle: string;
  englishFont?: string;
  kashida?: number;
  inkStyle?: string;
  watermark?: string;
  weaveGap: number;
  rhythm: WeaveRhythm;
  palette: ArtworkV1['palette'];
  hallId?: HallId;
}

export interface WeaveStats {
  engine: string;
  arabicGlyphCount: number;
  englishGlyphCount: number;
  intersectionCount: number;
  rawIntersectionArea: number;
  wovenIntersectionArea: number;
  weaveGap: number;
  rhythm: WeaveRhythm;
}

export interface WeaveResultPayload {
  artwork: ArtworkV1;
  stats: WeaveStats;
}

export const DEFAULT_API_BASE_URL: string =
  import.meta.env?.VITE_API_BASE_URL !== undefined
    ? String(import.meta.env.VITE_API_BASE_URL)
    : 'http://localhost:8000';

/**
 * Validates that an unknown payload conforms to the Artwork v1 contract.
 */
export function isValidArtworkV1(data: unknown): data is ArtworkV1 {
  if (!data || typeof data !== 'object') return false;
  const a = data as Partial<ArtworkV1>;
  return (
    a.contractVersion === '1.0' &&
    typeof a.id === 'string' &&
    a.id.length > 0 &&
    typeof a.svg === 'string' &&
    a.svg.includes('<svg') &&
    typeof a.styleId === 'string' &&
    typeof a.title?.en === 'string' &&
    typeof a.title?.ar === 'string' &&
    typeof a.sourceText?.en === 'string' &&
    typeof a.sourceText?.ar === 'string' &&
    typeof a.createdAt === 'string'
  );
}

/**
 * Repository abstracting artwork loading, persistence, and live typography weaving.
 * Supports both local structured fixtures and the FastAPI HarfBuzz + Shapely backend.
 */
export class ArtworkRepository {
  private items: ArtworkV1[];
  private apiBaseUrl?: string;
  private mergeWithLocal: boolean;

  constructor(
    initialItems: ArtworkV1[] = ARTWORKS,
    config: ArtworkRepositoryConfig & { mergeWithLocal?: boolean } = {},
  ) {
    this.items = [...initialItems];
    this.apiBaseUrl = config.apiBaseUrl;
    this.mergeWithLocal = config.mergeWithLocal ?? false;
  }

  async listArtworks(): Promise<ArtworkV1[]> {
    if (this.apiBaseUrl !== undefined) {
      try {
        const res = await fetch(`${this.apiBaseUrl}/api/v1/artworks`);
        if (res.ok) {
          const data: unknown = await res.json();
          if (Array.isArray(data)) {
            const remote = data.filter(isValidArtworkV1);
            if (!this.mergeWithLocal) {
              return remote;
            }
            const seen = new Set(this.items.map((a) => a.id));
            return [...this.items, ...remote.filter((a) => !seen.has(a.id))];
          }
        }
      } catch {
        // Graceful fallback to structured local data when backend is offline
      }
    }
    return [...this.items];
  }

  async listByHall(hallId: HallId): Promise<ArtworkV1[]> {
    const all = await this.listArtworks();
    return all.filter((a) => a.hallId === hallId);
  }

  async getArtworkById(id: string): Promise<ArtworkV1 | undefined> {
    const all = await this.listArtworks();
    return all.find((a) => a.id === id);
  }

  async weaveComposition(params: WeaveParams): Promise<WeaveResultPayload | null> {
    if (this.apiBaseUrl === undefined) return null;
    try {
      const res = await fetch(`${this.apiBaseUrl}/api/v1/weave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          arabicText: params.arabicText,
          englishText: params.englishText,
          weavingStyle: params.weavingStyle,
          designStyle: params.designStyle,
          englishFont: params.englishFont ?? 'montserrat',
          kashida: params.kashida ?? 0,
          inkStyle: params.inkStyle ?? 'flat',
          watermark: params.watermark ?? 'none',
          weaveGap: params.weaveGap,
          rhythm: params.rhythm,
          palette: params.palette,
          hallId: params.hallId ?? 'entrance',
        }),
      });
      if (!res.ok) return null;
      const payload: unknown = await res.json();
      if (
        payload &&
        typeof payload === 'object' &&
        'artwork' in payload &&
        'stats' in payload &&
        isValidArtworkV1((payload as WeaveResultPayload).artwork)
      ) {
        return payload as WeaveResultPayload;
      }
      return null;
    } catch {
      return null;
    }
  }

  async saveArtwork(artwork: ArtworkV1): Promise<ArtworkV1> {
    if (!isValidArtworkV1(artwork)) {
      throw new Error('Invalid Artwork v1 payload');
    }

    const upsertLocal = (item: ArtworkV1) => {
      const idx = this.items.findIndex((i) => i.id === item.id);
      if (idx >= 0) this.items[idx] = item;
      else this.items.push(item);
    };

    if (this.apiBaseUrl !== undefined) {
      try {
        const res = await fetch(`${this.apiBaseUrl}/api/v1/artworks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(artwork),
        });
        if (res.ok) {
          const saved: unknown = await res.json();
          if (isValidArtworkV1(saved)) {
            upsertLocal(saved);
            return saved;
          }
        }
      } catch {
        // Fallback to in-memory repository when backend is not running
      }
    }

    upsertLocal(artwork);
    return artwork;
  }

  async deleteArtwork(id: string): Promise<void> {
    if (this.apiBaseUrl !== undefined) {
      try {
        await fetch(`${this.apiBaseUrl}/api/v1/artworks/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      } catch {
        // Graceful fallback when backend is offline
      }
    }
    this.items = this.items.filter((i) => i.id !== id);
  }
}

export const artworkRepository = new ArtworkRepository(ARTWORKS, {
  apiBaseUrl: DEFAULT_API_BASE_URL,
  mergeWithLocal: true,
});
