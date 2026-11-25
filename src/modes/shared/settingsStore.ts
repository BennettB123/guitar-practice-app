export interface NoteSettings {
  naturalsOnly: boolean;
}

const DEFAULTS: NoteSettings = { naturalsOnly: true };

export function loadSettings(storageKey: string): NoteSettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(storageKey) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(storageKey: string, settings: NoteSettings): void {
  localStorage.setItem(storageKey, JSON.stringify(settings));
}
