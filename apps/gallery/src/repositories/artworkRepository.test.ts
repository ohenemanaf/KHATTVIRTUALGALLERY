import { describe, expect, it } from 'vitest';
import { ArtworkRepository, isValidArtworkV1 } from './artworkRepository';
import type { ArtworkV1 } from '../contracts/artwork';

describe('Gallery & Typography Engine Integration Workflow', () => {
  it('passes a newly generated Artwork v1 through save, retrieval, and hall placement', async () => {
    const repo = new ArtworkRepository([]);

    // 1 & 2. Simulated payload returned by the future Typography Engine
    const generatedArtwork: ArtworkV1 = {
      contractVersion: '1.0',
      id: 'art_test_integration_01',
      slug: 'salam-peace',
      hallId: 'typography',
      collection: 'Contemporary Typography',
      title: { en: 'Salam — Peace', ar: 'سلام' },
      sourceText: { en: 'SALAM', ar: 'سلام' },
      designStyle: 'Contemporary Typography',
      styleId: 'contemporary-typography',
      weavingStyle: 'Horizon Ribbon Interlock',
      weavingExplanation: 'Interlocking baseline ribbon.',
      category: 'Personal Names',
      creator: { name: 'Visitor Studio', origin: 'User Creation' },
      dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="#0f2922"/></svg>',
      pngPreviewUrl: 'https://cdn.khattvirtualgallery.example/previews/art_test_integration_01.png',
      palette: { background: '#0f2922', arabicFill: '#a7f3d0', englishFill: '#ffffff' },
      curatorialNote: 'Integration test composition.',
      metadata: {
        medium: 'Computational Vector',
        script: 'Modern Naskh / Sans',
        year: '2026',
        dimensionsCm: '100 × 100 cm',
        provenance: 'Created in KhattVirtualGallery Studio',
      },
      createdAt: '2026-12-22T22:05:00Z',
    };

    expect(isValidArtworkV1(generatedArtwork)).toBe(true);

    // 3. Artwork is saved via repository
    const saved = await repo.saveArtwork(generatedArtwork);
    expect(saved.id).toBe('art_test_integration_01');

    // 4. Gallery retrieves artwork metadata and preview
    const fetched = await repo.getArtworkById('art_test_integration_01');
    expect(fetched).toBeDefined();
    expect(fetched?.pngPreviewUrl).toContain('art_test_integration_01.png');

    // 5. Artwork appears in the target exhibition hall
    const hallItems = await repo.listByHall('typography');
    expect(hallItems.map((a) => a.id)).toContain('art_test_integration_01');

    // 6. Edit in place & delete lifecycle
    const updated = { ...generatedArtwork, title: { en: 'Salam — Updated', ar: 'سلام' } };
    await repo.saveArtwork(updated);
    const refetched = await repo.getArtworkById('art_test_integration_01');
    expect(refetched?.title.en).toBe('Salam — Updated');

    await repo.deleteArtwork('art_test_integration_01');
    expect(await repo.getArtworkById('art_test_integration_01')).toBeUndefined();
  });
});
