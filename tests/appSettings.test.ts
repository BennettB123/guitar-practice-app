import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { APP_SETTINGS_KEY, loadAppSettings, saveAppSettings } from '../src/settings/appSettings';

describe('app settings', () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    } as Storage;
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  it('has sound effects on by default', () => {
    expect(loadAppSettings()).toEqual({ soundEffects: true });
  });

  it('remembers sound effects being turned off', () => {
    saveAppSettings({ soundEffects: false });
    expect(loadAppSettings().soundEffects).toBe(false);
  });

  it('falls back to the defaults when the stored value is corrupt', () => {
    store.set(APP_SETTINGS_KEY, '{not json');
    expect(loadAppSettings()).toEqual({ soundEffects: true });
  });
});
