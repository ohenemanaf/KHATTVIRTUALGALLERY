import { MOSQUE } from '../data/halls';

/**
 * Lightweight, zero-dependency procedural Web Audio API spatial ambient soundscape.
 * Strictly muted until the visitor enables sound via a user click (autoplay-safe).
 * Cross-fades smoothly between:
 *  - Courtyard layer (soft wind + gentle reflecting pool shimmer) outside Z >= 18
 *  - Sanctuary layer (quiet warm architectural stillness) inside Z < 18
 */
class SpatialAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private courtyardGain: GainNode | null = null;
  private sanctuaryGain: GainNode | null = null;
  private enabled = false;
  private ducked = false;
  private lastZone: 'outside' | 'inside' = 'outside';

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    if (this.ctx) return true;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Build reusable 2-second soft pink-ish noise buffer
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.45;
    }

    // Courtyard layer: soft breeze + gentle water shimmer LFO
    const courtGain = ctx.createGain();
    courtGain.gain.value = 0.35;
    courtGain.connect(master);

    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);

    wind.connect(windFilter);
    windFilter.connect(courtGain);
    wind.start();
    lfo.start();

    // Sanctuary layer: serene warm low-passed harmonic resonance
    const sancGain = ctx.createGain();
    sancGain.gain.value = 0.08;
    sancGain.connect(master);

    const sancFilter = ctx.createBiquadFilter();
    sancFilter.type = 'lowpass';
    sancFilter.frequency.value = 260;
    sancFilter.connect(sancGain);

    for (const freq of [110, 164.81, 220]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.value = freq === 110 ? 0.1 : 0.045;
      osc.connect(g);
      g.connect(sancFilter);
      osc.start();
    }

    this.ctx = ctx;
    this.masterGain = master;
    this.courtyardGain = courtGain;
    this.sanctuaryGain = sancGain;
    return true;
  }

  async setEnabled(enabled: boolean): Promise<void> {
    this.enabled = enabled;
    if (!enabled) {
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      }
      return;
    }

    if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return;
      }
    }
    this.masterGain.gain.setTargetAtTime(this.ducked ? 0.05 : 0.32, this.ctx.currentTime, 0.35);
    this.applyZone(this.lastZone);
  }

  /** Softly lowers ambient mosque audio during Quran recitation without toggling user preference. */
  setDucked(ducked: boolean): void {
    this.ducked = ducked;
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(ducked ? 0.05 : 0.32, this.ctx.currentTime, 0.28);
  }

  updateListenerZ(z: number): void {
    const zone: 'outside' | 'inside' = z >= MOSQUE.facadeZ ? 'outside' : 'inside';
    if (zone === this.lastZone) return;
    this.lastZone = zone;
    if (!this.enabled || !this.ctx) return;
    this.applyZone(zone);
  }

  private applyZone(zone: 'outside' | 'inside'): void {
    if (!this.ctx || !this.courtyardGain || !this.sanctuaryGain) return;
    const now = this.ctx.currentTime;
    if (zone === 'outside') {
      this.courtyardGain.gain.setTargetAtTime(0.45, now, 0.45);
      this.sanctuaryGain.gain.setTargetAtTime(0.06, now, 0.45);
    } else {
      this.courtyardGain.gain.setTargetAtTime(0.08, now, 0.45);
      this.sanctuaryGain.gain.setTargetAtTime(0.42, now, 0.45);
    }
  }
}

export const spatialAudio = new SpatialAmbientAudio();
