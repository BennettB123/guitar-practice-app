import type { KeySignatureStyle } from '../../music/keySignature';
import { GUITAR_STRINGS } from '../../music/notes';

export interface NoteSettings {
  naturalsOnly: boolean;
  /** Indices into GUITAR_STRINGS (0 = low E) that the string-based games may use. Omitted = all. */
  enabledStrings?: number[];
  /** Interval Training: ask with qualities (Minor 3rd) instead of generic sizes (3rd). */
  specificIntervals?: boolean;
  /** Interval Training: which qualities (Minor, Major, …) specific mode asks about. Omitted = all. */
  enabledQualities?: string[];
  /** Identify Note on Fretboard: show only the string and fret as text, no fretboard drawing. */
  hideFretboard?: boolean;
  /** Identify Note on Clef: how sharps and flats are shown in the key signature. Omitted = single. */
  keySignatureStyle?: KeySignatureStyle;
}

const ALL_STRINGS = GUITAR_STRINGS.map((_, i) => i);

const DEFAULTS: NoteSettings = { naturalsOnly: true, enabledStrings: ALL_STRINGS, specificIntervals: false };

/** The strings a game may pick from; never empty (falls back to every string). */
export function activeStrings(settings: NoteSettings): number[] {
  const valid = (settings.enabledStrings ?? ALL_STRINGS).filter((i) => ALL_STRINGS.includes(i));
  return valid.length > 0 ? valid : ALL_STRINGS;
}

export function loadSettings(storageKey: string): NoteSettings {
  try {
    const merged = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(storageKey) ?? '{}') };
    return { ...merged, enabledStrings: activeStrings(merged) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(storageKey: string, settings: NoteSettings): void {
  localStorage.setItem(storageKey, JSON.stringify(settings));
}
