import type { PracticeMode } from '../registry';
import { renderLearnFretboard } from './page';

const icon = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="pick" d="M32 4C17 4 7 11 7 22c0 15 15 31 25 38 10-7 25-23 25-38C57 11 47 4 32 4z"/>
  <g class="fretboard">
    <line x1="15" y1="16" x2="49" y2="16"/><line x1="15" y1="25" x2="49" y2="25"/>
    <line x1="15" y1="34" x2="49" y2="34"/>
    <line x1="24" y1="16" x2="24" y2="34" class="fret"/><line x1="40" y1="16" x2="40" y2="34" class="fret"/>
  </g>
  <circle class="degree-1" cx="19" cy="34" r="4"/><circle class="degree-2" cx="32" cy="34" r="4"/>
  <circle class="degree-3" cx="45" cy="25" r="4"/><circle class="degree-4" cx="19" cy="25" r="4"/>
  <circle class="degree-5" cx="32" cy="16" r="4"/>
</svg>`;

export const learnFretboardMode: PracticeMode = {
  id: 'learn-fretboard',
  section: 'study',
  title: 'Learn the Fretboard',
  tagline: 'See every note on the neck',
  icon,
  entryPath: '/learn-fretboard',
  routes: { '/learn-fretboard': renderLearnFretboard },
};
