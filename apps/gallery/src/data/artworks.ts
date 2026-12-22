import type { ArtworkV1 } from '../contracts/artwork';

/**
 * Curated original Arabic-English interwoven SVG artworks conforming to Artwork v1.
 * Provenance: Original compositions created for KhattVirtualGallery (CC-BY-4.0).
 */
export const ARTWORKS: ArtworkV1[] = [
  {
    contractVersion: '1.0',
    id: 'art_entrance_01',
    slug: 'light-upon-light',
    hallId: 'entrance',
    title: { en: 'Light Upon Light', ar: 'نور على نور' },
    category: 'Interwoven Calligraphy',
    creator: { name: 'Khatt Studio', origin: 'Original Collection' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#12151c', arabicFill: '#d4af37', englishFill: '#f4f1ea' },
    curatorialNote:
      'An octagonal geometric study intertwining the Arabic phrase "Noor ala Noor" with its English translation through alternating over-and-under strokes.',
    metadata: {
      medium: 'Digital Vector & Gilded Pigments',
      script: 'Contemporary Naskh / Humanist Sans',
      year: '2026',
      dimensionsCm: '140 × 140 cm',
      provenance: 'KhattVirtualGallery Permanent Collection',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#12151c"/>
      <g stroke="#d4af37" stroke-width="2" fill="none" opacity="0.28">
        <rect x="220" y="220" width="560" height="560"/>
        <rect x="220" y="220" width="560" height="560" transform="rotate(45 500 500)"/>
        <circle cx="500" cy="500" r="340"/>
      </g>
      <path d="M180 500 C320 340, 680 340, 820 500 C680 660, 320 660, 180 500 Z" fill="none" stroke="#167c80" stroke-width="14" opacity="0.65"/>
      <text x="500" y="475" text-anchor="middle" font-family="Amiri, serif" font-size="112" fill="#d4af37" font-weight="700">نور على نور</text>
      <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="62" letter-spacing="8" fill="#f4f1ea">LIGHT UPON LIGHT</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_turquoise_01',
    slug: 'samarkand-echo',
    hallId: 'turquoise',
    title: { en: 'Samarkand Echo', ar: 'صدى سمرقند' },
    category: 'Turquoise Collection',
    creator: { name: 'Layla Al-Mansoor', origin: 'Samarkand / London' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#0c282b', arabicFill: '#5eead4', englishFill: '#f8fafc' },
    curatorialNote:
      'Inspired by Timurid glazed tilework, this piece weaves angular Kufic geometry with vertical Latin letterforms.',
    metadata: {
      medium: 'Archival Vector Print',
      script: 'Square Kufic / Geometric Sans',
      year: '2026',
      dimensionsCm: '120 × 120 cm',
      provenance: 'Turquoise Collection Acquisition',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#0c282b"/>
      <g stroke="#2dd4bf" stroke-width="3" fill="none" opacity="0.35">
        <polygon points="500,120 880,500 500,880 120,500"/>
        <circle cx="500" cy="500" r="240"/>
      </g>
      <text x="500" y="465" text-anchor="middle" font-family="Amiri, serif" font-size="116" fill="#5eead4" font-weight="700">صدى سمرقند</text>
      <text x="500" y="590" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="56" letter-spacing="10" fill="#f8fafc">SAMARKAND ECHO</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_gold_01',
    slug: 'golden-proportion',
    hallId: 'royal-gold',
    title: { en: 'Golden Proportion', ar: 'النسبة الذهبية' },
    category: 'Royal Gold Collection',
    creator: { name: 'Tariq Haddad', origin: 'Cairo' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#14120e', arabicFill: '#eab308', englishFill: '#fef3c7' },
    curatorialNote:
      'A study in classical calligraphic proportion (Al-Khatt Al-Mansub) paired with golden-ratio typographic spacing.',
    metadata: {
      medium: 'Gold Leaf & Digital Vector',
      script: 'Thuluth / Classical Serif',
      year: '2026',
      dimensionsCm: '150 × 150 cm',
      provenance: 'Royal Gold Collection',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#14120e"/>
      <circle cx="500" cy="500" r="360" fill="none" stroke="#eab308" stroke-width="4" opacity="0.5"/>
      <circle cx="500" cy="500" r="260" fill="none" stroke="#eab308" stroke-width="1.5" opacity="0.35"/>
      <text x="500" y="470" text-anchor="middle" font-family="Amiri, serif" font-size="112" fill="#eab308" font-weight="700">النسبة الذهبية</text>
      <text x="500" y="590" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="54" letter-spacing="8" fill="#fef3c7">GOLDEN PROPORTION</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_typography_01',
    slug: 'living-script',
    hallId: 'typography',
    title: { en: 'Living Script', ar: 'الخط الحي' },
    category: 'Contemporary Arabic Typography',
    creator: { name: 'Nadia Karam', origin: 'Beirut' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#0f2922', arabicFill: '#a7f3d0', englishFill: '#ffffff' },
    curatorialNote:
      'Explores bidirectional rhythm where Arabic ascenders and English baselines interlock along a shared horizon.',
    metadata: {
      medium: 'Computational Typography',
      script: 'Modern Naskh / Neo-Grotesque',
      year: '2026',
      dimensionsCm: '130 × 130 cm',
      provenance: 'Typography Hall Commission',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#0f2922"/>
      <line x1="120" y1="500" x2="880" y2="500" stroke="#34d399" stroke-width="3" opacity="0.5"/>
      <text x="500" y="455" text-anchor="middle" font-family="Amiri, serif" font-size="124" fill="#a7f3d0" font-weight="700">الخط الحي</text>
      <text x="500" y="590" text-anchor="middle" font-family="Inter, sans-serif" font-size="56" letter-spacing="12" fill="#ffffff">LIVING SCRIPT</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_ivory_01',
    slug: 'silence-and-form',
    hallId: 'ivory-minimalist',
    title: { en: 'Silence & Form', ar: 'السكون والشكل' },
    category: 'Ivory Minimalist Collection',
    creator: { name: 'Zayd Al-Hashimi', origin: 'Amman' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#f5f1e8', arabicFill: '#2c2822', englishFill: '#8c734b' },
    curatorialNote:
      'Minimalist dialogue between negative space and restrained calligraphic strokes on warm alabaster ground.',
    metadata: {
      medium: 'Embossed Cotton Rag & Ink',
      script: 'Minimalist Diwani / Serif',
      year: '2026',
      dimensionsCm: '110 × 110 cm',
      provenance: 'Ivory Minimalist Collection',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#f5f1e8"/>
      <rect x="140" y="140" width="720" height="720" fill="none" stroke="#c9a24d" stroke-width="2" opacity="0.5"/>
      <text x="500" y="470" text-anchor="middle" font-family="Amiri, serif" font-size="112" fill="#2c2822">السكون والشكل</text>
      <text x="500" y="585" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="52" letter-spacing="9" fill="#8c734b">SILENCE &amp; FORM</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_night_01',
    slug: 'celestial-compass',
    hallId: 'night-exhibition',
    title: { en: 'Celestial Compass', ar: 'بوصلة السماء' },
    category: 'Night Exhibition Hall',
    creator: { name: 'Salma El-Din', origin: 'Alexandria' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#090e1a', arabicFill: '#7dd3fc', englishFill: '#e2e8f0' },
    curatorialNote:
      'Inspired by Islamic astrolabes, this nocturnal work maps celestial arcs onto interwoven Arabic and English script.',
    metadata: {
      medium: 'Luminescent Pigment & Vector',
      script: 'Maghribi / Sans',
      year: '2026',
      dimensionsCm: '140 × 140 cm',
      provenance: 'Night Exhibition Commission',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#090e1a"/>
      <g stroke="#38bdf8" stroke-width="1.8" fill="none" opacity="0.4">
        <circle cx="500" cy="500" r="350"/>
        <circle cx="500" cy="500" r="240"/>
        <line x1="150" y1="500" x2="850" y2="500"/>
        <line x1="500" y1="150" x2="500" y2="850"/>
      </g>
      <text x="500" y="468" text-anchor="middle" font-family="Amiri, serif" font-size="112" fill="#7dd3fc" font-weight="700">بوصلة السماء</text>
      <text x="500" y="590" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="52" letter-spacing="8" fill="#e2e8f0">CELESTIAL COMPASS</text>
    </svg>`,
  },
];
