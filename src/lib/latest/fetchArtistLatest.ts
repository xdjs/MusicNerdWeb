import { orderLatestItems, type ArtistLatestItem } from '@/lib/artist/artistLatest';
import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';
import { artistLatestSchema } from './artistLatestSchema';

const SOURCE_NAMES = { spotify: 'Spotify', deezer: 'Deezer', inprocess: 'In Process' };

export interface ArtistLatest {
    items: ArtistLatestItem[];
    /** Names of the connected sources whose last check failed. */
    failedSources: string[];
}

/**
 * Reads an artist's saved Latest cards from MusicNerdAPI. A source that hasn't
 * been checked yet is not a failure: the API checks it in the background.
 *
 * @param artistId - The artist.
 * @param signal - Cancels the request.
 * @returns The cards, newest first, and the sources that failed. Throws when Latest can't be read.
 */
export async function fetchArtistLatest(artistId: string, signal?: AbortSignal): Promise<ArtistLatest> {
    const response = await fetch(musicNerdApiUrl(`/api/artist/${encodeURIComponent(artistId)}/latest`), {
        credentials: 'omit', cache: 'no-store', redirect: 'error', signal,
    });
    if (!response.ok) throw new Error('Latest unavailable');
    const { items, coverage } = artistLatestSchema.parse(await response.json());
    return {
        items: orderLatestItems(items),
        failedSources: coverage.filter(source => source.status === 'failed').map(source => SOURCE_NAMES[source.provider]),
    };
}
