import { cache } from 'react';
import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';
import { artistPageSchema } from './artistPageSchema';
import type { ArtistPage } from './types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMEOUT_MS = 15_000;

/**
 * Reads an artist's public page from MusicNerdAPI, once per request however
 * many server components ask for it.
 *
 * @param id - The artist id from the URL.
 * @returns The page, or null when there is no such artist. Throws when it can't be read.
 */
export const fetchArtistPage = cache(async (id: string): Promise<ArtistPage | null> => {
    if (!UUID.test(id)) return null;
    const response = await fetch(musicNerdApiUrl(`/api/artist/${id}`), {
        credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Could not read the artist (${response.status})`);
    return artistPageSchema.parse(await response.json());
});
