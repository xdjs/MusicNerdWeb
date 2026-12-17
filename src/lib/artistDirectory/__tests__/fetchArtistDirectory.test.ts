/** @jest-environment node */
import { fetchArtistDirectory } from '../fetchArtistDirectory';

const originalFetch = global.fetch;
const answer = (status: number, body: unknown = {}) => { global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })); };
afterEach(() => { global.fetch = originalFetch; });

it('reads one page from MusicNerdAPI, at most once a day', async () => {
    const artists = [{ id: 'a1', updatedAt: '2026-08-20T00:00:00.000Z' }];
    answer(200, { status: 'ok', total: 43_383, artists });
    expect(await fetchArtistDirectory(20_000, 40_000)).toEqual({ total: 43_383, artists });
    expect(fetch).toHaveBeenCalledWith(
        'https://musicnerd-api-staging.vercel.app/api/artists/directory?limit=20000&offset=40000',
        expect.objectContaining({ credentials: 'omit', next: { revalidate: 86_400 } }),
    );
});

it('throws when the list is unavailable or malformed', async () => {
    answer(503);
    await expect(fetchArtistDirectory(1, 0)).rejects.toThrow('503');
    answer(200, { status: 'ok' });
    await expect(fetchArtistDirectory(1, 0)).rejects.toThrow();
});
