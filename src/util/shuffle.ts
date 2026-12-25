/** A shuffled copy (Fisher–Yates). */
export function shuffled<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Puts each group's children (e.g. answer buttons) in a new random order. Moving the
 * existing elements keeps their event listeners and state.
 */
export function shuffleChildren(groups: Iterable<Element>, rng: () => number = Math.random): void {
  for (const group of groups) shuffled([...group.children], rng).forEach((child) => group.append(child));
}
