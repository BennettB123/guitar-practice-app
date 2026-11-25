export interface PitchResult {
  frequency: number;
  /** 0…1, higher means a more clearly periodic signal. */
  clarity: number;
}

export interface PitchOptions {
  minFrequency?: number;
  maxFrequency?: number;
  /** YIN absolute threshold; lower is stricter. */
  threshold?: number;
  /** Signals quieter than this RMS are treated as silence. */
  rmsThreshold?: number;
}

const DEFAULTS: Required<PitchOptions> = {
  // Low E is ~82 Hz; leave headroom for drop tunings / flat strings.
  minFrequency: 70,
  // 24th fret on the high E is ~1319 Hz.
  maxFrequency: 1400,
  threshold: 0.15,
  rmsThreshold: 0.01,
};

export function rms(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
  return Math.sqrt(sum / buffer.length);
}

/**
 * Estimates the fundamental frequency of `buffer` using the YIN algorithm
 * (de Cheveigné & Kawahara, 2002). Returns null for silence or unpitched input.
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
  options: PitchOptions = {},
): PitchResult | null {
  const opts = { ...DEFAULTS, ...options };
  if (rms(buffer) < opts.rmsThreshold) return null;

  const tauMin = Math.max(2, Math.floor(sampleRate / opts.maxFrequency));
  const tauMax = Math.min(Math.ceil(sampleRate / opts.minFrequency), Math.floor(buffer.length / 2));
  if (tauMax <= tauMin) return null;
  const window = buffer.length - tauMax;

  // Step 2: difference function; Step 3: cumulative mean normalized difference.
  const cmnd = new Float32Array(tauMax + 1);
  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let d = 0;
    for (let j = 0; j < window; j++) {
      const delta = buffer[j] - buffer[j + tau];
      d += delta * delta;
    }
    runningSum += d;
    cmnd[tau] = runningSum === 0 ? 1 : (d * tau) / runningSum;
  }

  // Step 4: first dip below the threshold, then walk down to its local minimum.
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < opts.threshold) {
      while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) return null;

  // Step 5: parabolic interpolation for sub-sample accuracy.
  let betterTau = tau;
  if (tau > 1 && tau < tauMax) {
    const s0 = cmnd[tau - 1];
    const s1 = cmnd[tau];
    const s2 = cmnd[tau + 1];
    const denom = s0 + s2 - 2 * s1;
    if (denom !== 0) betterTau = tau + (s0 - s2) / (2 * denom);
  }

  const frequency = sampleRate / betterTau;
  if (frequency < opts.minFrequency || frequency > opts.maxFrequency) return null;
  return { frequency, clarity: Math.max(0, Math.min(1, 1 - cmnd[tau])) };
}
