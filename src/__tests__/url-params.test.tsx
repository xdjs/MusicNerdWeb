// @ts-nocheck
import React from 'react';
import { render, screen } from '@testing-library/react';

jest.mock('@/lib/musicPlatform/fetchPlatformArtist', () => ({ fetchPlatformArtist: jest.fn() }));

const mockRedirect = jest.fn();
jest.mock('next/navigation', () => ({
    redirect: (url: string) => { mockRedirect(url); throw new Error(`NEXT_REDIRECT:${url}`); },
    notFound: jest.fn(() => { throw new Error('NEXT_NOT_FOUND'); }),
    usePathname: () => '/add-artist',
    useRouter: () => ({ push: jest.fn() }),
    useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/app/add-artist/_components/AddArtistContent', () =>
    function MockAddArtistContent({ initialArtist }: { initialArtist: any }) {
        return <div data-testid="add-artist-content">{initialArtist.name}</div>;
    }
);

import AddArtistPage from '@/app/add-artist/page';
import { fetchPlatformArtist } from '@/lib/musicPlatform/fetchPlatformArtist';

const mockPlatformArtist = {
    platform: 'spotify',
    platformId: 'ts-id',
    name: 'Taylor Swift',
    imageUrl: 'https://example.com/ts.jpg',
    followerCount: 1000000,
    albumCount: 10,
    genres: ['pop'],
    profileUrl: 'https://open.spotify.com/artist/ts-id',
    topTrackName: 'Anti-Hero',
};

describe('AddArtistPage URL parameter handling', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(fetchPlatformArtist).mockResolvedValue(mockPlatformArtist);
    });

    it('renders AddArtistContent when spotify param is present', async () => {
        const jsx = await AddArtistPage({ searchParams: Promise.resolve({ spotify: 'ts-id' }) });
        render(jsx as React.ReactElement);
        expect(screen.getByTestId('add-artist-content')).toBeInTheDocument();
        expect(screen.getByText('Taylor Swift')).toBeInTheDocument();
    });

    it('asks Spotify for the artist', async () => {
        await AddArtistPage({ searchParams: Promise.resolve({ spotify: 'ts-id' }) });
        expect(fetchPlatformArtist).toHaveBeenCalledWith('spotify', 'ts-id');
    });

    it('renders AddArtistContent when deezer param is present', async () => {
        const jsx = await AddArtistPage({ searchParams: Promise.resolve({ deezer: '12345' }) });
        render(jsx as React.ReactElement);
        expect(screen.getByTestId('add-artist-content')).toBeInTheDocument();
    });

    it('asks Deezer for the artist', async () => {
        await AddArtistPage({ searchParams: Promise.resolve({ deezer: '12345' }) });
        expect(fetchPlatformArtist).toHaveBeenCalledWith('deezer', '12345');
    });

    it('shows "No artist ID provided" when no platform param is present', async () => {
        const jsx = await AddArtistPage({ searchParams: Promise.resolve({}) });
        render(jsx as React.ReactElement);
        expect(screen.getByText('No artist ID provided')).toBeInTheDocument();
    });

    it('says when the platform has no such artist', async () => {
        jest.mocked(fetchPlatformArtist).mockResolvedValue(null);
        const jsx = await AddArtistPage({ searchParams: Promise.resolve({ spotify: 'bad-id' }) });
        render(jsx as React.ReactElement);
        expect(screen.getByText('Could not find artist on spotify')).toBeInTheDocument();
    });

    it('asks to try later when the platform cannot be reached', async () => {
        const log = jest.spyOn(console, 'error').mockImplementation(() => {});
        jest.mocked(fetchPlatformArtist).mockRejectedValue(new Error('503'));
        render(await AddArtistPage({ searchParams: Promise.resolve({ spotify: 'ts-id' }) }));
        expect(screen.getByText('Could not reach spotify. Please try again later.')).toBeInTheDocument();
        log.mockRestore();
    });

    it('does not ask a platform when no params present', async () => {
        await AddArtistPage({ searchParams: Promise.resolve({}) });
        expect(fetchPlatformArtist).not.toHaveBeenCalled();
    });
});
