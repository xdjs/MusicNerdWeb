const DAY_MS = 24 * 60 * 60_000;

/**
 * Whether an artist was added in the last day, while their directory research
 * may still be adding links.
 *
 * @param createdAt - When the artist was added, or null when unknown.
 * @param now - The current time, in epoch milliseconds.
 * @returns True within a day of being added.
 */
export function isNewArtist(createdAt: string | null, now = Date.now()): boolean {
    const added = createdAt ? Date.parse(createdAt) : NaN;
    return added <= now && now - added < DAY_MS;
}
