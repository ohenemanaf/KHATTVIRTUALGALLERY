/**
 * Self-hosted fonts for in-scene 3D text (troika-three-text via drei <Text>).
 * Bundling these avoids drei's default CDN font fetch, which suspends the whole
 * scene and leaves visitors in an empty room when offline or on slow networks.
 * Fonts: Inter & Amiri, SIL Open Font License 1.1 (via @fontsource).
 */
import interUrl from '@fontsource/inter/files/inter-latin-500-normal.woff?url';
import amiriUrl from '@fontsource/amiri/files/amiri-arabic-400-normal.woff?url';

export const LATIN_FONT_URL: string = interUrl;
export const ARABIC_FONT_URL: string = amiriUrl;
