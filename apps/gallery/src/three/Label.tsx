import { Suspense, type ComponentProps } from 'react';
import { Text } from '@react-three/drei';
import { ARABIC_FONT_URL, LATIN_FONT_URL } from './fonts';

type LabelProps = ComponentProps<typeof Text> & { arabic?: boolean };

/**
 * In-scene text with its own Suspense boundary, so a slow font never blanks
 * the architecture or artworks around it.
 */
export function Label({ arabic = false, ...props }: LabelProps) {
  return (
    <Suspense fallback={null}>
      <Text
        font={arabic ? ARABIC_FONT_URL : LATIN_FONT_URL}
        direction={arabic ? 'rtl' : 'ltr'}
        {...props}
      />
    </Suspense>
  );
}
