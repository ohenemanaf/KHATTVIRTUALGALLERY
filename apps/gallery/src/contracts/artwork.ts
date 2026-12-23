export interface ArtworkV1 {
  contractVersion: '1.0';
  id: string;
  slug: string;
  hallId: HallId;
  collection: string;
  title: {
    en: string;
    ar: string;
  };
  sourceText: {
    en: string;
    ar: string;
  };
  designStyle: string;
  styleId: string;
  weavingStyle: string;
  weavingExplanation: string;
  category: string;
  creator: {
    name: string;
    origin: string;
  };
  dimensions: {
    width: number;
    height: number;
    aspectRatio: number;
  };
  svg: string;
  pngPreviewUrl?: string;
  palette: {
    background: string;
    arabicFill: string;
    englishFill: string;
    accent?: string;
  };
  curatorialNote: string;
  metadata: {
    medium: string;
    script: string;
    year: string;
    dimensionsCm: string;
    provenance: string;
  };
  createdAt: string;
}

export type HallId =
  | 'entrance'
  | 'turquoise'
  | 'royal-gold'
  | 'typography'
  | 'ivory-minimalist'
  | 'night-exhibition';

export interface StudioInspiration {
  designStyle: string;
  weavingStyle: string;
  palette: ArtworkV1['palette'];
  sourceArtworkTitle: string;
  initialEnglish?: string;
  initialArabic?: string;
  isSacred?: boolean;
}
