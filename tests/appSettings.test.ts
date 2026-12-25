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
    expect(loadAppSettings()).toEqual({ soundEffects: true, shuffleAnswers: false });
  });

  it('remembers sound effects being turned off', () => {
    saveAppSettings({ soundEffects: false, shuffleAnswers: false });
    expect(loadAppSettings().soundEffects).toBe(false);
  });

  it('remembers answer shuffling being turned on', () => {
    saveAppSettings({ soundEffects: true, shuffleAnswers: true });
    expect(loadAppSettings().shuffleAnswers).toBe(true);
  });

  it('keeps shuffling off for settings saved before the option existed', () => {
    store.set(APP_SETTINGS_KEY, '{"soundEffects":false}');
    expect(loadAppSettings()).toEqual({ soundEffects: false, shuffleAnswers: false });
  });

  it('falls back to the defaults when the stored value is corrupt', () => {
    store.set(APP_SETTINGS_KEY, '{not json');
    expect(loadAppSettings()).toEqual({ soundEffects: true, shuffleAnswers: false });
  });
});
