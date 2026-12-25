export interface AppSettings {
  soundEffects: boolean;
  /** Put the answer buttons in a new random order for every question. */
  shuffleAnswers: boolean;
}

export const APP_SETTINGS_KEY = 'guitar-practice.app-settings';

const DEFAULTS: AppSettings = { soundEffects: true, shuffleAnswers: false };

/** App-wide options from the Options page, shared by every mode. */
export function loadAppSettings(): AppSettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(APP_SETTINGS_KEY) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveAppSettings(settings: AppSettings): void {
  localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(settings));
}
