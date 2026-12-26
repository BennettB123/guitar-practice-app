import { mountAppOptions } from '../../settings/appOptions';
import { GEAR_ICON } from '../../ui/icons';

/** Everything that can be changed for one game. Shown before the game and in its gear menu. */
export interface GameOptions {
  /** Renders the game's own option cards into `root`; each change is saved right away. */
  mount: (root: HTMLElement) => void;
  /** False for the microphone games, which have no answer buttons to shuffle. */
  answerButtons: boolean;
  /** False for study pages, where none of the app-wide options do anything. */
  appOptions?: boolean;
}

/** Renders a game's own options followed by the app-wide ones. */
export function mountGameOptions(root: HTMLElement, options: GameOptions): void {
  const own = document.createElement('div');
  const app = document.createElement('div');
  own.className = app.className = 'options-group';
  root.replaceChildren(own, ...(options.appOptions === false ? [] : [app]));
  options.mount(own);
  if (options.appOptions !== false) mountAppOptions(app, { answerButtons: options.answerButtons });
}

export const OPTIONS_BUTTON = `<button class="icon-btn" id="options-btn" aria-label="Options" aria-haspopup="dialog">${GEAR_ICON}</button>`;

/** Right side of a game's top bar: the gear that opens the options, and the score. */
export const GAME_ACTIONS = `
  <span class="topbar-actions">
    ${OPTIONS_BUTTON}
    <span class="score" aria-live="polite"><span id="score">0</span>/<span id="attempts">0</span></span>
  </span>`;

export interface OptionsMenu {
  readonly isOpen: boolean;
  dispose(): void;
}

/** Wires the gear button to a menu holding all of the game's options. `onClose` should apply whatever changed. */
export function attachOptionsMenu(
  main: HTMLElement,
  options: GameOptions,
  { onOpen, onClose }: { onOpen?: () => void; onClose: () => void },
): OptionsMenu {
  const gear = main.querySelector<HTMLButtonElement>('#options-btn')!;
  const overlay = document.createElement('div');
  overlay.className = 'overlay options-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="options-sheet" role="dialog" aria-modal="true" aria-labelledby="options-title">
      <h2 id="options-title">Options</h2>
      <div class="options-body"></div>
      <button class="btn-primary" id="options-done">Done</button>
    </div>`;
  main.append(overlay);
  const body = overlay.querySelector<HTMLElement>('.options-body')!;
  const done = overlay.querySelector<HTMLButtonElement>('#options-done')!;

  const open = () => {
    onOpen?.();
    mountGameOptions(body, options);
    overlay.hidden = false;
    body.scrollTop = 0;
    done.focus({ preventScroll: true });
  };
  const close = () => {
    if (overlay.hidden) return;
    overlay.hidden = true;
    gear.focus({ preventScroll: true });
    onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  gear.addEventListener('click', open);
  done.addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close(); // tap outside the menu
  });
  document.addEventListener('keydown', onKey);

  return {
    get isOpen() {
      return !overlay.hidden;
    },
    dispose: () => document.removeEventListener('keydown', onKey),
  };
}

/** True when any of the listed settings differ. */
export function settingsDiffer<T>(a: T, b: T, keys: (keyof T)[]): boolean {
  return keys.some((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}
