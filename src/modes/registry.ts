import type { Routes } from '../router';
import { noteFinderMode } from './note-finder';
import { noteIdentifierMode } from './note-identifier';

export interface PracticeMode {
  id: string;
  title: string;
  tagline: string;
  /** Inline SVG markup shown on the home tile. */
  icon: string;
  /** Route opened when the tile is tapped. */
  entryPath: string;
  routes: Routes;
}

/** Every practice mode/game shown on the home grid. Add new modes here. */
export const MODES: readonly PracticeMode[] = [noteFinderMode, noteIdentifierMode];
