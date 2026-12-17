import { z } from 'zod';
import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';

const DAY_SECONDS = 86_400;
const schema = z.object({
    status: z.literal('ok'),
    total: z.number().int().nonnegative(),
    artists: z.array(z.object({ id: z.string(), updatedAt: z.string() })),
});

/**
 * One page of every artist's id from MusicNerdAPI, in id order so a page stays
 * the same window while artists are edited. Reused for a day.
 *
 * @param limit - Artists per page, from 1 to 20,000.
 * @param offset - Artists to skip.
 * @returns How many artists there are, and the page. Throws when it can't be read.
 */
export async function fetchArtistDirectory(limit: number, offset: number) {
    const response = await fetch(musicNerdApiUrl(`/api/artists/directory?limit=${limit}&offset=${offset}`), {
        credentials: 'omit', redirect: 'error', next: { revalidate: DAY_SECONDS },
    });
    if (!response.ok) throw new Error(`Could not list artists (${response.status})`);
    const { total, artists } = schema.parse(await response.json());
    return { total, artists };
}
