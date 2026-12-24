import type { GameOptions } from '../shared/gameOptions';
import { createNoteOptions } from '../shared/noteOptions';

export const INTERVAL_TRAINING_SETTINGS_KEY = 'guitar-practice.interval-training.settings';

export const intervalTrainingOptions: GameOptions = {
  mount: createNoteOptions({
    storageKey: INTERVAL_TRAINING_SETTINGS_KEY,
    intervalOptions: true,
    naturalsHint: 'Starting notes are only A, B, C, D, E, F, G (no sharps or flats)',
  }),
  answerButtons: true,
};
