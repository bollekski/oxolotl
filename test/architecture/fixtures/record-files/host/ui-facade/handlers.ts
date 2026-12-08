export async function openItem(
  open: (file: string) => Promise<void>,
  locationOf: (id: string) => Promise<string>,
  id: string,
): Promise<void> {
  const location = await locationOf(id);
  await open(location);
}
