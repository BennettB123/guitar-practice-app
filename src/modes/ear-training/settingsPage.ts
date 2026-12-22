import { SCALE_PRESETS, SIMPLE_INTERVALS, type ScalePreset } from '../../music/earIntervals';
import { navigate, type View } from '../../router';
import { BACK_ICON } from '../../ui/icons';
import { loadEarSettings, saveEarSettings } from './settings';

const PRESETS: [ScalePreset, string][] = [
  ['major', 'Major scale'],
  ['minor', 'Minor scale'],
  ['all', 'All 12'],
];

export const renderEarTrainingSettings: View = (root) => {
  const settings = loadEarSettings();
  const enabled = new Set(settings.enabledIntervals);
  root.innerHTML = `
    <main class="screen settings">
      <header class="topbar">
        <a class="icon-btn" href="#/" aria-label="Back to home">${BACK_ICON}</a>
        <h1>Interval Ear Training</h1>
        <span class="icon-btn spacer"></span>
      </header>

      <section class="card intro">
        <p>You'll hear two notes, one after the other. Tap the interval between them.</p>
      </section>

      <section class="card">
        <h2>Intervals</h2>
        <div class="chip-picker preset-picker" role="group" aria-label="Quick picks">
          ${PRESETS.map(([id, label]) => `<button type="button" class="string-chip quality-chip preset-chip" data-preset="${id}">${label}</button>`).join('')}
        </div>
        <div class="ear-interval-picker" role="group" aria-label="Intervals to include">
          ${SIMPLE_INTERVALS.map(
            (i) =>
              `<button type="button" class="string-chip ear-interval-chip" data-semitones="${i.semitones}" aria-pressed="${enabled.has(i.semitones)}">
                 <span>${i.label[0]}</span>${i.label[1] ? `<span>${i.label[1]}</span>` : ''}</button>`,
          ).join('')}
        </div>
        <p class="toggle-hint">Tap an interval to include or exclude it; at least one must stay on. Major scale and Minor scale (natural minor) pick the intervals from the root to each note of that scale.</p>
      </section>

      <section class="card">
        <h2>Options</h2>
        <label class="toggle-row">
          <span>
            <span class="toggle-label">Upward only</span>
            <span class="toggle-hint">The first note is always the lower one. Off: intervals can go down too.</span>
          </span>
          <input type="checkbox" class="toggle" id="upward-only" ${settings.upwardOnly ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>
            <span class="toggle-label">Up to two octaves</span>
            <span class="toggle-hint">Also play intervals wider than an octave, like a Major 10th. Off: within one octave.</span>
          </span>
          <input type="checkbox" class="toggle" id="two-octaves" ${settings.twoOctaves ? 'checked' : ''} />
        </label>
      </section>

      <button class="btn-primary" id="start">Start</button>
    </main>`;

  const upward = root.querySelector<HTMLInputElement>('#upward-only')!;
  const twoOctaves = root.querySelector<HTMLInputElement>('#two-octaves')!;
  const chips = [...root.querySelectorAll<HTMLButtonElement>('.ear-interval-chip')];
  const presetChips = [...root.querySelectorAll<HTMLButtonElement>('.preset-chip')];

  const save = () =>
    saveEarSettings({
      enabledIntervals: [...enabled].sort((a, b) => a - b),
      upwardOnly: upward.checked,
      twoOctaves: twoOctaves.checked,
    });

  /** Show which interval chips are on, and light up a quick pick when the selection matches it exactly. */
  const refresh = () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(enabled.has(Number(c.dataset.semitones)))));
    presetChips.forEach((c) => {
      const preset: readonly number[] = SCALE_PRESETS[c.dataset.preset as ScalePreset];
      c.setAttribute('aria-pressed', String(preset.length === enabled.size && preset.every((s) => enabled.has(s))));
    });
  };

  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      const semitones = Number(chip.dataset.semitones);
      if (enabled.has(semitones)) {
        if (enabled.size === 1) return; // keep at least one interval on
        enabled.delete(semitones);
      } else {
        enabled.add(semitones);
      }
      refresh();
      save();
    }),
  );
  presetChips.forEach((chip) =>
    chip.addEventListener('click', () => {
      enabled.clear();
      SCALE_PRESETS[chip.dataset.preset as ScalePreset].forEach((s) => enabled.add(s));
      refresh();
      save();
    }),
  );
  upward.addEventListener('change', save);
  twoOctaves.addEventListener('change', save);
  root.querySelector('#start')!.addEventListener('click', () => {
    save();
    navigate('/ear-training/play');
  });
  refresh();
};
