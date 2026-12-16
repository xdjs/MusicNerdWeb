import { fetchArtistLatest } from '../fetchArtistLatest';

jest.mock('@/lib/musicNerdApi/musicNerdApiUrl', () => ({ musicNerdApiUrl: (path: string) => `https://api.example.test${path}` }));

const card = { id: 'release:1', kind: 'release', title: 'Old', text: 'Single', date: '2026-01-01', imageUrl: null, imageCaption: '', sourceUrl: 'https://www.deezer.com/album/1', sourceLabel: 'Listen' };
const source = (provider: string, status: string) => ({ provider, status, checkedAt: null, lastAttemptAt: null, stale: true });
const reply = (body: object, ok = true) => {
    global.fetch = jest.fn().mockResolvedValue({ ok, json: async () => ({ status: 'ok', items: [], coverage: [], unavailable: false, ...body }) });
};

it('reads the public endpoint without credentials and orders cards newest first', async () => {
    reply({ items: [card, { ...card, id: 'release:2', date: '2026-02-01' }, { ...card, id: 'release:3', date: '2999-01-01' }] });
    const { items } = await fetchArtistLatest('artist-1');
    expect(items.map(item => item.id)).toEqual(['release:2', 'release:1']);
    expect(fetch).toHaveBeenCalledWith('https://api.example.test/api/artist/artist-1/latest', expect.objectContaining({ credentials: 'omit' }));
});

it('reports a source that failed, not one still waiting for its first check', async () => {
    reply({ unavailable: true, coverage: [source('spotify', 'missing'), source('deezer', 'failed'), source('inprocess', 'disconnected')] });
    expect((await fetchArtistLatest('artist-1')).failedSources).toEqual(['Deezer']);
});

it.each([
    ['an error response', {}, false],
    ['a link that is not safe to show', { items: [{ ...card, sourceUrl: 'javascript:alert(1)' }] }, true],
])('throws for %s', async (_name, body, ok) => {
    reply(body, ok);
    await expect(fetchArtistLatest('artist-1')).rejects.toThrow();
});
