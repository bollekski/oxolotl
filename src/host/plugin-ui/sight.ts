/**
 * Resolves once the editor is on screen: the host keeps the editors of other projects mounted but
 * hidden, and a hidden frame gets no animation frame.
 */
export function seen(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
