/** A corroborated handle is a search hint, never evidence to approve a result. */
export function getShortNameSearchQuery(
  artistName: string,
  accounts: { instagram?: string | null; tiktok?: string | null; x?: string | null },
): string | null {
  const name = artistName.trim().toLowerCase();
  if (!/^[a-z0-9]{1,3}$/.test(name)) return null;
  const seen = new Set<string>();
  for (const account of [accounts.instagram, accounts.tiktok, accounts.x]) {
    const handle = account?.trim().toLowerCase().replace(/^@/, '');
    if (!handle || !/^[a-z0-9_.]{6,30}$/.test(handle) || !handle.startsWith(name)) continue;
    if (seen.has(handle)) return `"${handle}" music interview`;
    seen.add(handle);
  }
  return null;
}
