export async function requireCommitted(
  checkouts: { uncommitted(files: unknown[]): Promise<string[]> },
  items: { readonly [key: string]: string }[],
): Promise<string[]> {
  // The location is the record's file only for the adapter.
  return checkouts.uncommitted(items.map((item) => item.location));
}
