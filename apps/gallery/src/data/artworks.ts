import type { ArtworkV1 } from '../contracts/artwork';

/**
 * Curated original Arabic-English name compositions conforming to Artwork v1.
 * Each piece demonstrates a distinct visual & weaving composition.
 */
export const ARTWORKS: ArtworkV1[] = [
  {
    contractVersion: '1.0',
    id: 'art_entrance_01',
    slug: 'layla-nocturne',
    hallId: 'entrance',
    collection: 'Personal Names',
    title: { en: 'Layla — Night & Grace', ar: 'ليلى' },
    sourceText: { en: 'LAYLA', ar: 'ليلى' },
    designStyle: 'Geometric Interweaving',
    styleId: 'geometric-interweaving',
    weavingStyle: 'Octagonal Halo Braid',
    weavingExplanation:
      'The Arabic baseline arcs gently beneath the Latin capitals, while the ascenders of "L" and "Y" pass alternately over and under the diacritic dots.',
    category: 'Personal Names',
    creator: { name: 'Khatt Studio', origin: 'Permanent Collection' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#12151c', arabicFill: '#d4af37', englishFill: '#f4f1ea', accent: '#167c80' },
    curatorialNote:
      'A signature bilingual name composition welcoming visitors into the museum, balancing classical Naskh fluidity with architectural Latin proportions.',
    metadata: {
      medium: 'Computational Vector & Gilded Pigments',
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
      <text x="500" y="475" text-anchor="middle" font-family="Amiri, serif" font-size="140" fill="#d4af37" font-weight="700">ليلى</text>
      <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="72" letter-spacing="14" fill="#f4f1ea">LAYLA</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_turquoise_01',
    slug: 'tariq-samarkand',
    hallId: 'turquoise',
    collection: 'Traditional-Inspired',
    title: { en: 'Tariq — Morning Star', ar: 'طارق' },
    sourceText: { en: 'TARIQ', ar: 'طارق' },
    designStyle: 'Traditional-Inspired',
    styleId: 'traditional-inspired',
    weavingStyle: 'Kufic Lattice Lock',
    weavingExplanation:
      'Vertical Arabic stems interlock with the crossbar of the Latin "T" and "A" using a rhythmic 2-over-2-under lattice.',
    category: 'Arabic and English Calligraphy',
    creator: { name: 'Layla Al-Mansoor', origin: 'Samarkand / London' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#0c282b', arabicFill: '#5eead4', englishFill: '#f8fafc', accent: '#2dd4bf' },
    curatorialNote:
      'Inspired by Timurid glazed tilework, this personal name composition pairs angular Kufic geometry with crisp geometric Latin letterforms.',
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
      <text x="500" y="465" text-anchor="middle" font-family="Amiri, serif" font-size="136" fill="#5eead4" font-weight="700">طارق</text>
      <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="68" letter-spacing="14" fill="#f8fafc">TARIQ</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_gold_01',
    slug: 'amina-royal-gold',
    hallId: 'royal-gold',
    collection: 'Royal Gold',
    title: { en: 'Amina — Trustworthy', ar: 'أمينة' },
    sourceText: { en: 'AMINA', ar: 'أمينة' },
    designStyle: 'Royal Gold',
    styleId: 'royal-gold',
    weavingStyle: 'Concentric Medallion Weave',
    weavingExplanation:
      'Both scripts orbit a shared golden-ratio center, with sweeping Thuluth terminals crossing over the serif baseline.',
    category: 'Royal Gold',
    creator: { name: 'Tariq Haddad', origin: 'Cairo' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#14120e', arabicFill: '#eab308', englishFill: '#fef3c7', accent: '#ca8a04' },
    curatorialNote:
      'A study in classical calligraphic proportion (Al-Khatt Al-Mansub) celebrating the name Amina in illuminated gold leaf tones.',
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
      <text x="500" y="470" text-anchor="middle" font-family="Amiri, serif" font-size="132" fill="#eab308" font-weight="700">أمينة</text>
      <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="68" letter-spacing="12" fill="#fef3c7">AMINA</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_typography_01',
    slug: 'zayd-living-script',
    hallId: 'typography',
    collection: 'Contemporary Typography',
    title: { en: 'Zayd — Abundance', ar: 'زيد' },
    sourceText: { en: 'ZAYD', ar: 'زيد' },
    designStyle: 'Contemporary Typography',
    styleId: 'contemporary-typography',
    weavingStyle: 'Horizon Ribbon Interlock',
    weavingExplanation:
      'A continuous emerald horizon line threads through the Arabic "Zay" and the diagonal stroke of the Latin "Z".',
    category: 'Contemporary Typography',
    creator: { name: 'Nadia Karam', origin: 'Beirut' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#0f2922', arabicFill: '#a7f3d0', englishFill: '#ffffff', accent: '#34d399' },
    curatorialNote:
      'Explores bidirectional rhythm where Arabic ascenders and English baselines interlock along a shared architectural horizon.',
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
      <text x="500" y="455" text-anchor="middle" font-family="Amiri, serif" font-size="140" fill="#a7f3d0" font-weight="700">زيد</text>
      <text x="500" y="595" text-anchor="middle" font-family="Inter, sans-serif" font-size="68" letter-spacing="16" fill="#ffffff">ZAYD</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_ivory_01',
    slug: 'nour-minimalist',
    hallId: 'ivory-minimalist',
    collection: 'Modern Minimalist',
    title: { en: 'Nour — Radiance', ar: 'نور' },
    sourceText: { en: 'NOUR', ar: 'نور' },
    designStyle: 'Modern Minimalist',
    styleId: 'modern-minimalist',
    weavingStyle: 'Negative-Space Counterpoint',
    weavingExplanation:
      'Wide breathing room separates the two scripts, with a single hairline frame uniting their visual weight.',
    category: 'Modern Minimalist',
    creator: { name: 'Zayd Al-Hashimi', origin: 'Amman' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#f5f1e8', arabicFill: '#2c2822', englishFill: '#8c734b', accent: '#c9a24d' },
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
      <text x="500" y="470" text-anchor="middle" font-family="Amiri, serif" font-size="140" fill="#2c2822">نور</text>
      <text x="500" y="590" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="68" letter-spacing="14" fill="#8c734b">NOUR</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_night_01',
    slug: 'omar-celestial',
    hallId: 'night-exhibition',
    collection: 'Geometric Interweaving',
    title: { en: 'Omar — Flourishing', ar: 'عمر' },
    sourceText: { en: 'OMAR', ar: 'عمر' },
    designStyle: 'Geometric Interweaving',
    styleId: 'geometric-interweaving',
    weavingStyle: 'Astrolabe Arc Cross-Weave',
    weavingExplanation:
      'Circular astrolabe arcs intersect the rounded "O" and Arabic "Ain", creating a nocturnal celestial balance.',
    category: 'Geometric Interweaving',
    creator: { name: 'Salma El-Din', origin: 'Alexandria' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#090e1a', arabicFill: '#7dd3fc', englishFill: '#e2e8f0', accent: '#38bdf8' },
    curatorialNote:
      'Inspired by Islamic astrolabes, this nocturnal work maps celestial arcs onto the interwoven name Omar.',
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
      <text x="500" y="468" text-anchor="middle" font-family="Amiri, serif" font-size="140" fill="#7dd3fc" font-weight="700">عمر</text>
      <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="68" letter-spacing="14" fill="#e2e8f0">OMAR</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_west_02',
    slug: 'salam-harmony',
    hallId: 'turquoise',
    collection: 'Personal Names',
    title: { en: 'Salam — Peace', ar: 'سلام' },
    sourceText: { en: 'SALAM', ar: 'سلام' },
    designStyle: 'Modern Minimalist',
    styleId: 'modern-minimalist',
    weavingStyle: 'Horizon Ribbon Interlock',
    weavingExplanation:
      'The elongated Arabic "Sin" stretches into a serene horizon line that weaves through the Latin capitals.',
    category: 'Arabic and English Calligraphy',
    creator: { name: 'Khatt Studio', origin: 'Permanent Collection' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#111827', arabicFill: '#e5e7eb', englishFill: '#93c5fd', accent: '#60a5fa' },
    curatorialNote:
      'A contemplative composition celebrating stillness and peace through balanced negative space.',
    metadata: {
      medium: 'Computational Vector Print',
      script: 'Modern Naskh / Sans',
      year: '2026',
      dimensionsCm: '130 × 130 cm',
      provenance: 'West Colonnade Commission',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#111827"/>
      <circle cx="500" cy="500" r="320" fill="none" stroke="#60a5fa" stroke-width="2" opacity="0.35"/>
      <line x1="160" y1="505" x2="840" y2="505" stroke="#93c5fd" stroke-width="2.5" opacity="0.5"/>
      <text x="500" y="465" text-anchor="middle" font-family="Amiri, serif" font-size="146" fill="#e5e7eb" font-weight="700">سلام</text>
      <text x="500" y="600" text-anchor="middle" font-family="Inter, sans-serif" font-size="64" letter-spacing="18" fill="#93c5fd">SALAM</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_east_02',
    slug: 'yusuf-architect',
    hallId: 'ivory-minimalist',
    collection: 'Contemporary Typography',
    title: { en: 'Yusuf — Clarity', ar: 'يوسف' },
    sourceText: { en: 'YUSUF', ar: 'يوسف' },
    designStyle: 'Contemporary Typography',
    styleId: 'contemporary-typography',
    weavingStyle: 'Kufic Lattice Lock',
    weavingExplanation:
      'Geometric architectural grid lines anchor both scripts to an identical vertical rhythm.',
    category: 'Personal Names',
    creator: { name: 'Hana Al-Rashid', origin: 'Doha' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#1c1917', arabicFill: '#f5f5f4', englishFill: '#d6d3d1', accent: '#a8a29e' },
    curatorialNote:
      'Monochrome typographic architecture inspired by carved limestone reliefs.',
    metadata: {
      medium: 'Archival Pigment Print',
      script: 'Geometric Kufic / Grotesque',
      year: '2026',
      dimensionsCm: '125 × 125 cm',
      provenance: 'East Colonnade Acquisition',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#1c1917"/>
      <rect x="180" y="180" width="640" height="640" fill="none" stroke="#a8a29e" stroke-width="2" opacity="0.4"/>
      <rect x="260" y="260" width="480" height="480" fill="none" stroke="#a8a29e" stroke-width="1.5" opacity="0.25"/>
      <text x="500" y="470" text-anchor="middle" font-family="Amiri, serif" font-size="140" fill="#f5f5f4" font-weight="700">يوسف</text>
      <text x="500" y="595" text-anchor="middle" font-family="Inter, sans-serif" font-size="64" letter-spacing="16" fill="#d6d3d1">YUSUF</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_courtyard_01',
    slug: 'mariam-courtyard',
    hallId: 'entrance',
    collection: 'Arabic and English Calligraphy',
    title: { en: 'Mariam — Sanctuary', ar: 'مريم' },
    sourceText: { en: 'MARIAM', ar: 'مريم' },
    designStyle: 'Traditional-Inspired',
    styleId: 'traditional-inspired',
    weavingStyle: 'Concentric Medallion Weave',
    weavingExplanation:
      'Twin concentric rings cradle the calligraphic tail of "Mim" as it crosses beneath the Latin baseline.',
    category: 'Personal Names',
    creator: { name: 'Khatt Studio', origin: 'Courtyard Riwaq' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#142621', arabicFill: '#d1fae5', englishFill: '#f8fafc', accent: '#34d399' },
    curatorialNote:
      'Displayed in the shaded West Riwaq colonnade overlooking the courtyard reflecting pool.',
    metadata: {
      medium: 'Computational Vector',
      script: 'Thuluth / Humanist Serif',
      year: '2026',
      dimensionsCm: '135 × 135 cm',
      provenance: 'Outer Courtyard Collection',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#142621"/>
      <circle cx="500" cy="500" r="340" fill="none" stroke="#34d399" stroke-width="2.5" opacity="0.45"/>
      <circle cx="500" cy="500" r="265" fill="none" stroke="#d1fae5" stroke-width="1.5" opacity="0.3"/>
      <text x="500" y="470" text-anchor="middle" font-family="Amiri, serif" font-size="140" fill="#d1fae5" font-weight="700">مريم</text>
      <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="64" letter-spacing="14" fill="#f8fafc">MARIAM</text>
    </svg>`,
  },
  {
    contractVersion: '1.0',
    id: 'art_courtyard_02',
    slug: 'khalid-eternal',
    hallId: 'entrance',
    collection: 'Royal Gold',
    title: { en: 'Khalid — Enduring', ar: 'خالد' },
    sourceText: { en: 'KHALID', ar: 'خالد' },
    designStyle: 'Royal Gold',
    styleId: 'royal-gold',
    weavingStyle: 'Octagonal Halo Braid',
    weavingExplanation:
      'Eight-fold geometric symmetry frames the soaring Alif and vertical Latin stems.',
    category: 'Personal Names',
    creator: { name: 'Khatt Studio', origin: 'Courtyard Riwaq' },
    dimensions: { width: 1000, height: 1000, aspectRatio: 1 },
    palette: { background: '#181512', arabicFill: '#facc15', englishFill: '#fafaf9', accent: '#ca8a04' },
    curatorialNote:
      'Displayed in the shaded East Riwaq colonnade welcoming visitors from the outer plaza.',
    metadata: {
      medium: 'Gilded Vector Edition',
      script: 'Contemporary Thuluth / Serif',
      year: '2026',
      dimensionsCm: '135 × 135 cm',
      provenance: 'Outer Courtyard Collection',
    },
    createdAt: '2026-12-22T00:00:00Z',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
      <rect width="1000" height="1000" fill="#181512"/>
      <g stroke="#facc15" stroke-width="2" fill="none" opacity="0.35">
        <rect x="210" y="210" width="580" height="580"/>
        <rect x="210" y="210" width="580" height="580" transform="rotate(45 500 500)"/>
      </g>
      <text x="500" y="470" text-anchor="middle" font-family="Amiri, serif" font-size="140" fill="#facc15" font-weight="700">خالد</text>
      <text x="500" y="595" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="64" letter-spacing="14" fill="#fafaf9">KHALID</text>
    </svg>`,
  },
];
