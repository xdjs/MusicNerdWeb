import { withQuery } from '@/lib/musicNerdApi/withQuery';

/**
 * The MusicNerdAPI path that lists artists by name for search-as-you-type:
 * read-only, so artists not yet in Music Nerd come back with `id: null` and
 * nothing is saved while someone types.
 *
 * @param name - What the user typed.
 * @returns `/api/artists?name=…&readOnly=true`.
 */
export function searchArtistsPath(name: string): string {
    return withQuery('/api/artists', { name, readOnly: 'true' });
}
