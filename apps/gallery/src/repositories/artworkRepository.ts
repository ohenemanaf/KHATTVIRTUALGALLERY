import type { ArtworkV1, HallId } from '../contracts/artwork';
import { ARTWORKS } from '../data/artworks';

export interface ArtworkRepositoryConfig {
  apiBaseUrl?: string;
}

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
 * Repository abstracting artwork loading and persistence.
 * Supports both local structured fixtures and future FastAPI backend endpoints.
 */
export class ArtworkRepository {
  private items: ArtworkV1[];
  private apiBaseUrl?: string;

  constructor(initialItems: ArtworkV1[] = ARTWORKS, config: ArtworkRepositoryConfig = {}) {
    this.items = [...initialItems];
    this.apiBaseUrl = config.apiBaseUrl;
  }

  async listArtworks(): Promise<ArtworkV1[]> {
    if (this.apiBaseUrl) {
      try {
        const res = await fetch(`${this.apiBaseUrl}/api/v1/artworks`);
        if (res.ok) {
          const data: unknown = await res.json();
          if (Array.isArray(data)) {
            return data.filter(isValidArtworkV1);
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

  async saveArtwork(artwork: ArtworkV1): Promise<ArtworkV1> {
    if (!isValidArtworkV1(artwork)) {
      throw new Error('Invalid Artwork v1 payload');
    }

    if (this.apiBaseUrl) {
      try {
        const res = await fetch(`${this.apiBaseUrl}/api/v1/artworks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(artwork),
        });
        if (res.ok) {
          const saved: unknown = await res.json();
          if (isValidArtworkV1(saved)) {
            this.items.push(saved);
            return saved;
          }
        }
      } catch {
        // Fallback to in-memory repository when backend is not running
      }
    }

    this.items.push(artwork);
    return artwork;
  }
}

export const artworkRepository = new ArtworkRepository();
