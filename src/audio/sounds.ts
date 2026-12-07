import { loadAppSettings } from '../settings/appSettings';

/** Bright two-note bell "chime" for a correct answer. */
export function playChime(ctx: AudioContext): void {
  if (!loadAppSettings().soundEffects) return;
  const start = ctx.currentTime + 0.01;
  // E6 then B6: a rising fifth.
  [
    [1318.5, 0],
    [1975.5, 0.09],
  ].forEach(([freq, delay]) => {
    const t = start + delay;
    for (const [mult, level] of [
      [1, 0.28],
      [2.76, 0.06], // inharmonic partial gives a bell-like timbre
    ]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(level, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.75);
    }
  });
}

/** Low, buzzy "eghh" for a wrong answer. */
export function playBuzz(ctx: AudioContext): void {
  if (!loadAppSettings().soundEffects) return;
  const t = ctx.currentTime + 0.01;
  const duration = 0.42;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.linearRampToValueAtTime(500, t + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
  gain.gain.setValueAtTime(0.22, t + duration - 0.1);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  filter.connect(gain).connect(ctx.destination);

  for (const freq of [110, 116.5]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.linearRampToValueAtTime(freq * 0.85, t + duration);
    osc.connect(filter);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }
}
