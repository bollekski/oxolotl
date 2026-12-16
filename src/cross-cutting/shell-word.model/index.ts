/** Keeps simple arguments readable and quotes those with shell syntax. */
export function shellWord(value: string): string {
  return /^[\w./-]+$/.test(value)
    ? value
    : `'${value.replaceAll("'", "'\\''")}'`;
}
