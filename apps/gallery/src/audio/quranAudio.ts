export type ReciterId = 'alafasy' | 'husary' | 'abdulbasit';

export interface ReciterOption {
  id: ReciterId;
  label: string;
  fullName: string;
  primaryBase: string;
  fallbackBase: string;
}

/** Verified 200 OK HTTPS recitation mirrors for all 114 Surahs (001.mp3..114.mp3). */
export const RECITERS: readonly ReciterOption[] = [
  {
    id: 'alafasy',
    label: 'Alafasy',
    fullName: 'Mishary Rashid Alafasy',
    primaryBase: 'https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee',
    fallbackBase: 'https://server8.mp3quran.net/afs',
  },
  {
    id: 'husary',
    label: 'Al-Husary',
    fullName: 'Mahmoud Khalil Al-Husary',
    primaryBase: 'https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree',
    fallbackBase: 'https://server13.mp3quran.net/husr',
  },
  {
    id: 'abdulbasit',
    label: 'Abdul Basit',
    fullName: 'Abdul Basit Abdul Samad (Murattal)',
    primaryBase: 'https://download.quranicaudio.com/quran/abdul_basit_murattal',
    fallbackBase: 'https://server7.mp3quran.net/basit',
  },
] as const;

export function formatSurahAudioSlug(surahId: number): string {
  const clamped = Math.max(1, Math.min(114, Math.floor(Number.isFinite(surahId) ? surahId : 1)));
  return String(clamped).padStart(3, '0');
}

export function getSurahAudioUrls(reciterId: ReciterId, surahId: number): [string, string] {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  const slug = formatSurahAudioSlug(surahId);
  return [`${reciter.primaryBase}/${slug}.mp3`, `${reciter.fallbackBase}/${slug}.mp3`];
}

let sharedCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function getPaperNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    // Softly smoothed noise for natural parchment texture rather than harsh hiss
    last = last * 0.45 + white * 0.55;
    data[i] = last;
  }
  noiseBufferCache = buffer;
  return buffer;
}

/**
 * Delicate zero-dependency procedural Web Audio parchment page-turn rustle (~165 ms).
 * Safely no-ops in headless/SSR/restricted autoplay environments.
 */
export function playPageFlipSound(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const dur = 0.165;

    const src = ctx.createBufferSource();
    src.buffer = getPaperNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(850, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + dur + 0.02);
  } catch {
    // Ignore audio scheduling errors in restricted contexts
  }
}

/**
 * Soft damped walnut Kursi book-settle thud (~95 ms) when the Mushaf lands on the stand.
 */
export function playBookSettleSound(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const dur = 0.095;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // Ignore audio scheduling errors in restricted contexts
  }
}
