/** What a thrown value says, for the texts of an error state. */
export function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
