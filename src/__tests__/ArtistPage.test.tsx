import { render } from '@testing-library/react';
import ArtistProfile from '@/app/artist/[id]/page';
import { fetchArtistPage } from '@/lib/artistPage/fetchArtistPage';
import { ARTIST_ID, artistPage, publicSource } from '@/test/artistPageFixture';

const mockView = jest.fn();
jest.mock('@/lib/artistPage/fetchArtistPage', () => ({ fetchArtistPage: jest.fn() }));
jest.mock('next/navigation', () => ({ notFound: () => { throw new Error('NEXT_NOT_FOUND'); } }));
jest.mock('@/app/_components/AutoRefresh', () => () => null);
jest.mock('@/app/artist/[id]/_components/OutboundClickTracker', () => () => null);
jest.mock('@/app/artist/[id]/_components/LatestSection', () => () => null);
// Who is looking, and what they see, is covered by ArtistProfileView and ArtistProfileContent.
jest.mock('@/app/artist/[id]/_components/ArtistProfileView', () => (props: unknown) => { mockView(props); return null; });

type Search = { addLink?: string | string[]; tourPreview?: string };
async function renderPage(page = artistPage(), search: Search = {}) {
    jest.mocked(fetchArtistPage).mockResolvedValue(page);
    const view = render(await ArtistProfile({ params: Promise.resolve({ id: ARTIST_ID }), searchParams: Promise.resolve(search) }));
    return { view, props: mockView.mock.calls.at(-1)[0] };
}
const env = process.env.VERCEL_ENV;
beforeEach(() => jest.clearAllMocks());
afterEach(() => { if (env === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = env; });

it('passes the public page on, and renders its links for search engines', async () => {
    const links = [{ siteName: 'instagram', artistUrl: 'https://instagram.com/test', cardPlatformName: 'Instagram', siteImage: null, isMonetized: false, platformTypeList: null }];
    const sources = [publicSource({ id: 's1' })];
    const { view, props } = await renderPage(artistPage({ links, sources, hiddenLinkSourceIds: ['s1'] }));
    expect(props.content).toMatchObject({
        artist: { name: 'Test Artist', bio: 'A great artist.' }, imageUrl: 'https://i.scdn.co/image/abc', hasPortrait: true,
        approvedSources: sources, blockedMusicSourceIds: ['s1'], isClaimed: false, isPending: false,
    });
    expect(props.researchLinks).toEqual(['spotify', 'instagram']);
    expect(view.getByRole('link', { name: 'Test Artist on Instagram' })).toHaveAttribute('href', 'https://instagram.com/test');
    expect(view.container.querySelector('script')?.innerHTML).toContain('"sameAs":["https://open.spotify.com/artist/spotify123","https://instagram.com/test"]');
});

it('uses the default picture when there is no photo', async () => {
    const { props } = await renderPage(artistPage({ imageUrl: null }));
    expect(props.content).toMatchObject({ imageUrl: '/default_pfp_pink.png', hasPortrait: false });
});

it.each([['approved', true, false], ['pending', false, true], [null, false, false]] as const)('reads claim status %s', async (claimStatus, isClaimed, isPending) => {
    expect((await renderPage(artistPage({ claimStatus }))).props.content).toMatchObject({ isClaimed, isPending });
});

it('watches the directory only for an unclaimed artist added today', async () => {
    const today = { createdAt: new Date().toISOString() };
    expect((await renderPage(artistPage({}, today))).props.watchDirectory).toBe('revision');
    expect((await renderPage(artistPage({ claimStatus: 'pending' }, today))).props.watchDirectory).toBeNull();
    expect((await renderPage()).props.watchDirectory).toBeNull();
});

it.each([
    ['Bandcamp', 'https://artist.bandcamp.com/', [], true],
    ['hidden Bandcamp', 'https://artist.bandcamp.com/', ['s1'], false],
    ['streaming only', 'https://open.spotify.com/artist/5RUy3e0zVDPXCvJCA3TUXi', [], false],
])('knows whether a source gives the artist support links: %s', async (_name, url, hiddenLinkSourceIds, expected) => {
    const page = artistPage({ sources: [publicSource({ id: 's1', url })], hiddenLinkSourceIds });
    expect((await renderPage(page)).props.hasSupportLinks).toBe(expected);
});

it('counts a saved platform link as support', async () => {
    const links = [{ siteName: 'patreon', artistUrl: 'https://patreon.com/a', cardPlatformName: 'Patreon', siteImage: null, isMonetized: true, platformTypeList: null }];
    expect((await renderPage(artistPage({ links }))).props.hasSupportLinks).toBe(true);
});

it('keeps the review-only tour out of production', async () => {
    process.env.VERCEL_ENV = 'production';
    expect((await renderPage(artistPage(), { tourPreview: '1' })).props.tourPreview).toBe(false);
    process.env.VERCEL_ENV = 'preview';
    expect((await renderPage(artistPage(), { tourPreview: '1' })).props.tourPreview).toBe(true);
});

it('hands a supported link from search to the dialog', async () => {
    const { props } = await renderPage(artistPage(), { addLink: 'https://open.spotify.com/artist/2TNJWBi73MnkSRkZRPBqSW?si=x' });
    expect(props.content.addLinkPrefill).toBe('https://open.spotify.com/artist/2TNJWBi73MnkSRkZRPBqSW');
});

it('is a 404 when there is no such artist, and an error when the API is down', async () => {
    jest.mocked(fetchArtistPage).mockResolvedValue(null);
    await expect(ArtistProfile({ params: Promise.resolve({ id: 'SomeName' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    jest.mocked(fetchArtistPage).mockRejectedValue(new Error('503'));
    await expect(ArtistProfile({ params: Promise.resolve({ id: ARTIST_ID }) })).rejects.toThrow('503');
});
