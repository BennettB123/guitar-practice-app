import type { PitchClass } from '../music/notes';

export interface ListenerFrame {
  /**
   * Detected note, or null for silence / unpitched input. Usually a pitch class; pass a
   * MIDI note number instead when the octave matters — the listener only compares values.
   */
  pitchClass: PitchClass | null;
  rms: number;
  /** Timestamp in milliseconds. */
  time: number;
}

export interface NoteListenerOptions {
  /** How long a pitch class must be held steadily before it counts as a played note. */
  holdMs?: number;
  /** How long silence must last before the same note may be judged again. */
  releaseMs?: number;
  /** A level jump by this factor over the quietest level since the last note counts as a re-pluck. */
  onsetRatio?: number;
  /** Minimum time after a note before a re-pluck can be detected. */
  onsetMinGapMs?: number;
}

/**
 * Turns a stream of per-frame pitch estimates into discrete "note played" events.
 * A note is reported once it is held steadily; it is not reported again while it
 * keeps ringing, but will be after silence, a re-pluck, or a change of note.
 */
export class NoteListener {
  private readonly holdMs: number;
  private readonly releaseMs: number;
  private readonly onsetRatio: number;
  private readonly onsetMinGapMs: number;

  private candidate: PitchClass | null = null;
  private candidateSince = 0;
  private lastEmitted: PitchClass | null = null;
  private lastEmitTime = -Infinity;
  private silenceSince: number | null = null;
  private minRmsSinceEmit = Infinity;
  private suppressedUntil = -Infinity;

  constructor(options: NoteListenerOptions = {}) {
    this.holdMs = options.holdMs ?? 120;
    this.releaseMs = options.releaseMs ?? 80;
    this.onsetRatio = options.onsetRatio ?? 2.5;
    this.onsetMinGapMs = options.onsetMinGapMs ?? 150;
  }

  /** Ignore all input until `time` (e.g. while feedback sounds play) and require a fresh note afterwards. */
  suppressUntil(time: number): void {
    this.suppressedUntil = time;
    this.candidate = null;
    this.lastEmitted = null;
    this.silenceSince = null;
    this.minRmsSinceEmit = Infinity;
  }

  reset(): void {
    this.suppressUntil(-Infinity);
    this.lastEmitTime = -Infinity;
  }

  /** Feeds one analysis frame; returns the pitch class when a new note is recognised. */
  push(frame: ListenerFrame): PitchClass | null {
    if (frame.time < this.suppressedUntil) return null;

    if (frame.pitchClass === null) {
      this.candidate = null;
      this.silenceSince ??= frame.time;
      if (frame.time - this.silenceSince >= this.releaseMs) this.lastEmitted = null;
      return null;
    }
    this.silenceSince = null;

    if (this.lastEmitted !== null) {
      const isOnset =
        frame.time - this.lastEmitTime >= this.onsetMinGapMs &&
        frame.rms > this.minRmsSinceEmit * this.onsetRatio;
      if (isOnset) {
        this.lastEmitted = null;
        this.candidate = null;
      } else {
        this.minRmsSinceEmit = Math.min(this.minRmsSinceEmit, frame.rms);
      }
    }

    if (frame.pitchClass !== this.candidate) {
      this.candidate = frame.pitchClass;
      this.candidateSince = frame.time;
      return null;
    }

    if (frame.time - this.candidateSince >= this.holdMs && frame.pitchClass !== this.lastEmitted) {
      this.lastEmitted = frame.pitchClass;
      this.lastEmitTime = frame.time;
      this.minRmsSinceEmit = frame.rms;
      return frame.pitchClass;
    }
    return null;
  }
}
