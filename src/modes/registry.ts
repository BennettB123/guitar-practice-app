import type { Routes } from '../router';
import { clefIdentifierMode } from './clef-identifier';
import { clefPlayerMode } from './clef-player';
import { earTrainingMode } from './ear-training';
import { intervalTrainingMode } from './interval-training';
import { learnFretboardMode } from './learn-fretboard';
import { noteFinderMode } from './note-finder';
import { noteIdentifierMode } from './note-identifier';

export type ModeSection = 'with-guitar' | 'without-guitar' | 'study';

/** Home-screen sections, in display order (top to bottom). */
export const SECTIONS: readonly { id: ModeSection; title: string }[] = [
  { id: 'with-guitar', title: 'With Guitar' },
  { id: 'without-guitar', title: 'Without Guitar' },
  { id: 'study', title: 'Study' },
];

export interface PracticeMode {
  id: string;
  /** Which home-screen section the tile appears in. */
  section: ModeSection;
  title: string;
  tagline: string;
  /** Inline SVG markup shown on the home tile. */
  icon: string;
  /** Route opened when the tile is tapped. */
  entryPath: string;
  routes: Routes;
}

/** Every practice mode/game shown on the home grid. Add new modes here. */
export const MODES: readonly PracticeMode[] = [
  noteFinderMode,
  clefPlayerMode,
  noteIdentifierMode,
  clefIdentifierMode,
  intervalTrainingMode,
  earTrainingMode,
  learnFretboardMode,
];
