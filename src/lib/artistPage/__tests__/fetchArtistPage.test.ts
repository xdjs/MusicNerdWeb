/** @jest-environment node */
import { ARTIST_ID, artistPage, publicSource } from '@/test/artistPageFixture';
import { fetchArtistPage } from '../fetchArtistPage';

const originalFetch = global.fetch;
const answer = (status: number, body: unknown = {}) => { global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })); };
afterEach(() => { global.fetch = originalFetch; });

it('reads the public page from MusicNerdAPI without credentials', async () => {
    const page = artistPage({ claimStatus: 'approved', sources: [publicSource({ id: 's1' })] });
    answer(200, page);
    expect(await fetchArtistPage(ARTIST_ID)).toEqual(page);
    expect(fetch).toHaveBeenCalledWith(`https://musicnerd-api-staging.vercel.app/api/artist/${ARTIST_ID}`, expect.objectContaining({ credentials: 'omit', cache: 'no-store' }));
});

it('is null for a name instead of an id, without a request, and for an unknown artist', async () => {
    answer(404);
    expect(await fetchArtistPage('SomeName')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(await fetchArtistPage(ARTIST_ID)).toBeNull();
});

it('throws when the API is unavailable or answers something else', async () => {
    answer(503);
    await expect(fetchArtistPage(ARTIST_ID)).rejects.toThrow('503');
    answer(200, { status: 'ok' });
    await expect(fetchArtistPage(ARTIST_ID)).rejects.toThrow();
});
