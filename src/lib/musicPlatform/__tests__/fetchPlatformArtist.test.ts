/** @jest-environment node */
import { fetchPlatformArtist } from '../fetchPlatformArtist';

const artist = {
    platform: 'deezer', platformId: '11600', name: 'Example', imageUrl: null, followerCount: 5, albumCount: 1, genres: [],
    profileUrl: 'https://www.deezer.com/artist/11600', topTrackName: null,
};
const originalFetch = global.fetch;
const answer = (status: number, body: unknown = {}) => { global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })); };
afterEach(() => { global.fetch = originalFetch; });

it('reads the artist from MusicNerdAPI', async () => {
    answer(200, { status: 'ok', artist });
    expect(await fetchPlatformArtist('deezer', '11600')).toEqual(artist);
    expect(fetch).toHaveBeenCalledWith('https://musicnerd-api-staging.vercel.app/api/platforms/deezer/artists/11600', expect.objectContaining({ credentials: 'omit' }));
});

it('keeps a hand-typed id inside the path', async () => {
    answer(400);
    expect(await fetchPlatformArtist('spotify', '../x?y')).toBeNull();
    expect(jest.mocked(fetch).mock.calls[0][0]).toMatch(/\/spotify\/artists\/\.\.%2Fx%3Fy$/);
});

it('is null for an unknown artist, and throws while the platform is unavailable', async () => {
    answer(404);
    expect(await fetchPlatformArtist('spotify', 'x')).toBeNull();
    answer(503);
    await expect(fetchPlatformArtist('spotify', 'x')).rejects.toThrow('503');
});
