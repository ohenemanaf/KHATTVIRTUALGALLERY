export interface ArtworkV1 {
  contractVersion: '1.0';
  id: string;
  slug: string;
  hallId: HallId;
  title: {
    en: string;
    ar: string;
  };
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
  palette: {
    background: string;
    arabicFill: string;
    englishFill: string;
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
