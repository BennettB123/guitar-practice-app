export type Cleanup = () => void;
export type View = (root: HTMLElement) => Cleanup | void;
export type Routes = Record<string, View>;

export function navigate(path: string): void {
  location.hash = `#${path}`;
}

export function currentPath(): string {
  return location.hash.slice(1) || '/';
}

/** Minimal hash router: each view renders into `root` and may return a cleanup function. */
export function startRouter(root: HTMLElement, routes: Routes): void {
  let cleanup: Cleanup | void;
  const render = () => {
    cleanup?.();
    cleanup = undefined;
    const view = routes[currentPath()] ?? routes['/'];
    root.replaceChildren();
    window.scrollTo(0, 0);
    cleanup = view(root);
  };
  window.addEventListener('hashchange', render);
  render();
}
