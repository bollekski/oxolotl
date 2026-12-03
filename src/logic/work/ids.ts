export function isNumbered(id: string): boolean {
  return /^#[1-9]\d*$/.test(id);
}

export function compareIds(a: string, b: string): number {
  if (isNumbered(a) && isNumbered(b) && a.length !== b.length) {
    return a.length - b.length;
  }
  return a === b ? 0 : a < b ? -1 : 1;
}
