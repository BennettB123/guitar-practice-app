import { SCALE_PRESETS, type EarSettings } from '../../music/earIntervals';

export const EAR_TRAINING_SETTINGS_KEY = 'guitar-practice.ear-training.settings';

const DEFAULTS: EarSettings = { enabledIntervals: [...SCALE_PRESETS.all], upwardOnly: true, twoOctaves: false };

export function loadEarSettings(): EarSettings {
  try {
    const merged: EarSettings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(EAR_TRAINING_SETTINGS_KEY) ?? '{}') };
    const valid = [...new Set(merged.enabledIntervals)].filter((n) => Number.isInteger(n) && n >= 1 && n <= 12);
    return { ...merged, enabledIntervals: valid.length > 0 ? valid : [...SCALE_PRESETS.all] };
  } catch {
    return { ...DEFAULTS, enabledIntervals: [...SCALE_PRESETS.all] };
  }
}

export function saveEarSettings(settings: EarSettings): void {
  localStorage.setItem(EAR_TRAINING_SETTINGS_KEY, JSON.stringify(settings));
}
