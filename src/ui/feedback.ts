export type FeedbackKind = 'correct' | 'wrong';

/** Full-screen green ✓ / red ✗ flash shown after an answer. */
export class FeedbackOverlay {
  private readonly el: HTMLDivElement;
  private timer: number | undefined;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'feedback';
    this.el.setAttribute('aria-hidden', 'true');
    parent.append(this.el);
  }

  show(kind: FeedbackKind, ms: number): void {
    window.clearTimeout(this.timer);
    this.el.className = 'feedback';
    void this.el.offsetWidth; // restart the animation when shown twice in a row
    this.el.className = `feedback show ${kind}`;
    this.el.textContent = kind === 'correct' ? '✓' : '✗';
    this.timer = window.setTimeout(() => (this.el.className = 'feedback'), ms);
  }

  dispose(): void {
    window.clearTimeout(this.timer);
  }
}
