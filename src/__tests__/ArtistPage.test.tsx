// @ts-nocheck
jest.mock('@/server/utils/bio/getPublicSavedBio', () => ({ getPublicSavedBio: jest.fn(async () => {
 const getArtist = jest.requireMock('@/server/utils/queries/artistQueries').getArtistById;
 const row = await getArtist.mock.results.at(-1)?.value;
 return row?.bio?.trim() || null;
}) }));
jest.mock('@/server/utils/queries/getTrustedLoreSourceIds', () => ({ getTrustedLoreSourceIds: jest.fn().mockResolvedValue(new Set()) }));
jest.mock('@/server/utils/bio/getPublicArtistAbout', () => ({ getPublicArtistAbout: jest.fn().mockResolvedValue(null) }));

jest.mock('@/server/utils/queries/lorePersistence', () => ({ getLoreClaimGeneration: jest.fn().mockResolvedValue('approved-claim') }));
jest.mock('@/server/utils/artistLinkReview/getHiddenLinkSourceIds',()=>({getHiddenLinkSourceIds:jest.fn().mockResolvedValue([])}));
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

// Who is looking is read on the client from MusicNerdAPI. `viewAs` sets it;
// the editor view and onboarding state answer only when the page asks for them.
const mockViewer = { current: { user: null, claimStatus: null, addedByCaller: false } };
const mockEditor = { current: null };
const mockOnboarding = { current: null };
jest.mock('@/hooks/useArtistStories', () => ({ useArtistStories: jest.fn(() => ({ stories: [], regenerating: false, error: null, regenerate: jest.fn() })) }));
jest.mock('@/hooks/useArtistViewer', () => ({ useArtistViewer: jest.fn(() => mockViewer.current) }));
jest.mock('@/hooks/useArtistEditor', () => ({ useArtistEditor: jest.fn((_id, enabled) => enabled ? mockEditor.current : null) }));
jest.mock('@/hooks/useClaimantOnboarding', () => ({ useClaimantOnboarding: jest.fn((_id, enabled) => enabled ? mockOnboarding.current : null) }));

jest.mock('@/server/utils/musicLinks/getConflictingMusicSourceIds', () => ({
    getConflictingMusicSourceIds: jest.fn().mockResolvedValue([]),
}));


jest.mock('@/server/utils/queries/artistQueries', () => ({
    getArtistById: jest.fn(),
    getAllLinks: jest.fn(),
    getArtistLinks: jest.fn().mockResolvedValue([]),
}));

jest.mock('@/server/utils/musicPlatform', () => ({
    musicPlatformData: {
        getArtist: jest.fn(),
        getArtistImage: jest.fn(),
        getArtistPortrait: jest.fn(),
    },
}));

jest.mock('@/server/utils/services', () => ({
    getArtistDetailsText: jest.fn(() => '1,000 monthly listeners'),
}));

const mockNotFound = jest.fn(() => { throw new Error('NEXT_NOT_FOUND'); });
jest.mock('next/navigation', () => ({
    notFound: () => mockNotFound(),
    redirect: jest.fn(),
    usePathname: () => '/artist/123',
    useRouter: () => ({ push: jest.fn() }),
    useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/app/_components/ArtistLinksGrid', () => function ArtistLinksGrid() { return <div data-testid="artist-links" />; });
jest.mock('@/app/_components/EditModeContext', () => ({
    EditModeProvider: function EditModeProvider({ children }: { children: React.ReactNode }) { return <>{children}</>; },
    // A real context, not a stub: KnowledgeSection and VaultSection both call
    // useContext on it, and useContext(undefined) throws on $$typeof. Default is
    // a visitor — not editing — so the owner-only sections render nothing here.
    EditModeContext: require('react').createContext({ canEdit: false, isEditing: false, setIsEditing: () => {} }),
}));
jest.mock('@/app/_components/EditModeToggle', () => function EditModeToggle() { return <button data-testid="edit-mode-toggle">Edit</button>; });
jest.mock('@/app/_components/AutoRefresh', () => function AutoRefresh() { return null; });
jest.mock('@/app/artist/[id]/_components/BlurbSection', () => function BlurbSection() { return <div data-testid="blurb-section" />; });
jest.mock('@/app/artist/[id]/_components/AddArtistData', () => function AddArtistData({ directEdit = false, autoApprove = false, isOpenOnLoad = false, prefillUrl }: { directEdit?: boolean, autoApprove?: boolean, isOpenOnLoad?: boolean, prefillUrl?: string }) {
    return (
        <div
            data-testid="add-artist-data"
            data-direct-edit={String(directEdit)}
            data-auto-approve={String(autoApprove)}
            data-open-on-load={String(isOpenOnLoad)}
            data-prefill-url={prefillUrl ?? ''}
        />
    );
});
jest.mock('@/app/artist/[id]/_components/HeroSection', () => function HeroSection({ artistName, children, statusBadge, hasPortrait, initialPosition, imageUrl, bio }: any) { return <div data-testid="hero-section" data-image={imageUrl} data-portrait={String(hasPortrait)} data-position={initialPosition}><h1>{artistName}</h1><div id="mn-about" data-testid="blurb-section">{bio}</div>{statusBadge}{children}</div>; });
jest.mock('@/app/artist/[id]/_components/GrapevineIframe', () => function GrapevineIframe() { return <div data-testid="grapevine-iframe" />; });
jest.mock('@/app/artist/[id]/_components/SeoArtistLinks', () => function SeoArtistLinks() { return null; });
jest.mock('@/app/artist/[id]/_components/onboarding/ProfileTour', () => ({
    __esModule: true,
    default: function ProfileTour({ hasSupportLinks }: { hasSupportLinks: boolean }) {
        return <div data-testid="profile-tour" data-has-support={String(hasSupportLinks)} />;
    },
}));
// Same reason as SeoArtistLinks: an async server component that reads the link
// table, which this suite does not stand up.
jest.mock('@/app/artist/[id]/_components/ArtistJsonLd', () => function ArtistJsonLd() { return null; });
jest.mock('@/app/artist/[id]/_components/ClaimButton', () => function ClaimButton() { return <div data-testid="claim-button" />; });
jest.mock('@/app/artist/[id]/_components/AskAboutArtist', () => function AskAboutArtist() { return <div data-testid="ask-about-artist" />; });
jest.mock('@/app/artist/[id]/_components/VaultSection', () => function VaultSection({ children, approvedSources = [], pendingSources = [] }: any) { return <div data-testid="vault-section" data-approved={approvedSources.map(s => s.id).join(',')} data-pending={pendingSources.map(s => s.id).join(',')}><div id="mn-sources" />{children}</div>; });
jest.mock('@/server/utils/queries/dashboardQueries', () => ({
    getClaimByArtistId: jest.fn().mockResolvedValue(null),
    getVaultSourcesByArtistId: jest.fn().mockResolvedValue([]),
}));
jest.mock('@/app/artist/[id]/_components/LatestSection', () => function LatestSection() { return <section id="mn-latest"><h2>Latest</h2></section>; });
jest.mock('@/server/utils/queries/onboardingQueries', () => ({ getArtistDoc: jest.fn().mockResolvedValue(null) }));
jest.mock('@/app/artist/[id]/_components/onboarding/OnboardingGate', () => function OnboardingGate({ state, researchItems, children }) {
    return <div data-testid="onboarding-gate" data-step={state.currentStep} data-complete={String(state.complete)} data-sources={researchItems?.sources.join(',')}>{children}</div>;
});

import ArtistProfile, { generateMetadata } from '@/app/artist/[id]/page';
import { useArtistEditor } from '@/hooks/useArtistEditor';
import { useClaimantOnboarding } from '@/hooks/useClaimantOnboarding';
import { mockMusicNerdUser } from '@/test/__mocks__/useMusicNerdUser';
import { getArtistById, getAllLinks, getArtistLinks } from '@/server/utils/queries/artistQueries';
import { musicPlatformData } from '@/server/utils/musicPlatform';
import { getVaultSourcesByArtistId } from '@/server/utils/queries/dashboardQueries';

const mockArtist = {
    id: 'artist-uuid',
    name: 'Test Artist',
    spotify: 'spotify123',
    bio: 'A great artist.',
    bandcamp: null,
    instagram: null,
    twitter: null,
};

const mockPlatformArtist = {
    platform: 'deezer',
    platformId: '12345',
    name: 'Test Artist',
    imageUrl: 'https://cdn.deezer.com/artist.jpg',
    followerCount: 10000,
    albumCount: 5,
    genres: [],
    profileUrl: 'https://www.deezer.com/artist/12345',
    topTrackName: 'Hit Song',
};

/** Sign in as an account with this role and claim on the artist; no arguments for a visitor. */
function viewAs({ isAdmin = false, isWhiteListed = false, claimStatus = null, signedIn = true } = {}) {
    mockViewer.current = signedIn
        ? { user: { ...mockMusicNerdUser, id: 'user-uuid', isAdmin, isWhiteListed }, claimStatus, addedByCaller: false }
        : { user: null, claimStatus: null, addedByCaller: false };
}

function setupMocks({ artist = mockArtist } = {}) {
    viewAs({ signedIn: false });
    mockEditor.current = null;
    mockOnboarding.current = null;
    (getArtistById as jest.Mock).mockResolvedValue(artist);
    (musicPlatformData.getArtist as jest.Mock).mockResolvedValue(mockPlatformArtist);
    (musicPlatformData.getArtistPortrait as jest.Mock).mockResolvedValue('https://cdn.deezer.com/artist.jpg');
    (getAllLinks as jest.Mock).mockResolvedValue([]);
}

async function renderArtistPage(
    id = 'artist-uuid',
    searchParams?: { addLink?: string | string[]; tourPreview?: string },
) {
    const jsx = await ArtistProfile({
        params: Promise.resolve({ id }),
        ...(searchParams ? { searchParams: Promise.resolve(searchParams) } : {}),
    });
    return render(jsx as React.ReactElement);
}

describe('ArtistProfile page', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Visitors no longer consume the editor-only second read. Clear any
        // unused one-shot responses instead of leaking them into the next case.
        (getVaultSourcesByArtistId as jest.Mock).mockReset().mockResolvedValue([]);
        setupMocks();
    });

    describe('Private editor view boundary', () => {
        const approved = { id: 'approved-source', url: 'https://example.com/approved', status: 'approved', type: 'article' };
        const pending = { id: 'pending-source', url: 'https://example.com/pending', status: 'pending', type: 'article' };

        it.each([
            ['visitor', { signedIn: false }, null],
            ['unrelated signed-in user', {}, { userId: 'another-user', status: 'approved' }],
            ['pending claimant', { claimStatus: 'pending' }, { userId: 'user-uuid', status: 'pending' }],
        ])('reads only approved sources on the server and asks no editor view for a %s', async (_label, viewer, claim) => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs(viewer);
            (getClaimByArtistId as jest.Mock).mockResolvedValueOnce(claim);
            (getVaultSourcesByArtistId as jest.Mock).mockResolvedValue([approved]);

            await renderArtistPage();

            expect(screen.getByRole('heading', { name: 'Test Artist' })).toBeInTheDocument();
            expect(getVaultSourcesByArtistId).toHaveBeenCalledTimes(1);
            expect(getVaultSourcesByArtistId).toHaveBeenCalledWith('artist-uuid', 'approved');
            expect(useArtistEditor).not.toHaveBeenCalledWith('artist-uuid', true);
            expect(screen.getByTestId('vault-section')).toHaveAttribute('data-pending', '');
        });

        it.each(['owner', 'admin'])('shows the editor view\'s approved and pending sources to the %s', async role => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs(role === 'owner' ? { claimStatus: 'approved' } : { isAdmin: true });
            (getClaimByArtistId as jest.Mock).mockResolvedValueOnce(role === 'owner'
                ? { userId: 'user-uuid', status: 'approved' } : null);
            (getVaultSourcesByArtistId as jest.Mock).mockResolvedValue([approved]);
            mockEditor.current = { bio: 'Stored About', approvedSources: [{ ...approved, contributorName: 'Contributor' }], pendingSources: [pending] };

            await renderArtistPage();

            expect(useArtistEditor).toHaveBeenCalledWith('artist-uuid', true);
            expect(getVaultSourcesByArtistId).not.toHaveBeenCalledWith('artist-uuid', 'pending');
            expect(screen.getByTestId('vault-section')).toHaveAttribute('data-approved', 'approved-source');
            expect(screen.getByTestId('vault-section')).toHaveAttribute('data-pending', 'pending-source');
        });
    });

    describe('Unauthenticated rendering', () => {
        it('hides claim status and the claim action when the lookup fails', async () => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            (getClaimByArtistId as jest.Mock).mockResolvedValueOnce(undefined);

            await renderArtistPage();

            expect(screen.getByRole('heading', { name: 'Test Artist' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /claimed artist profile/i })).not.toBeInTheDocument();
            expect(screen.queryByTestId('claim-button')).not.toBeInTheDocument();
        });

        it('does not ask for the editor view for visitors', async () => {
            await renderArtistPage();
            expect(useArtistEditor).toHaveBeenCalledWith('artist-uuid', false);
            expect(useArtistEditor).not.toHaveBeenCalledWith('artist-uuid', true);
        });

        it('renders artist name', async () => {
            await renderArtistPage();
            expect(screen.getByText('Test Artist')).toBeInTheDocument();
        });

        it('renders hero section', async () => {
            await renderArtistPage();
            expect(screen.getByTestId('hero-section')).toBeInTheDocument();
        });

        it('uses the current portrait layout for a provider photo before any upload', async () => {
            await renderArtistPage();
            expect(screen.getByTestId('hero-section')).toHaveAttribute('data-portrait', 'true');
        });

        it('uses the preferred provider image in the hero', async () => {
            (musicPlatformData.getArtistPortrait as jest.Mock).mockResolvedValue('https://cdn.spotify.com/artist.jpg');
            await renderArtistPage();
            expect(screen.getByTestId('hero-section')).toHaveAttribute('data-image', 'https://cdn.spotify.com/artist.jpg');
        });

        it('passes saved framing only for the photo it belongs to', async () => {
            (getArtistById as jest.Mock).mockResolvedValue({ ...mockArtist, customImage: '/artist-images/upload.jpg', headerImagePosition: { imageUrl: '/artist-images/upload.jpg', y: 64 } });
            const { unmount } = await renderArtistPage();
            expect(screen.getByTestId('hero-section')).toHaveAttribute('data-position', '64');
            unmount();
            (getArtistById as jest.Mock).mockResolvedValue({ ...mockArtist, customImage: '/artist-images/new.jpg', headerImagePosition: { imageUrl: '/artist-images/upload.jpg', y: 64 } });
            await renderArtistPage();
            expect(screen.getByTestId('hero-section')).toHaveAttribute('data-position', '0');
        });

        it('uses the portrait layout for an uploaded photo without a provider photo', async () => {
            (getArtistById as jest.Mock).mockResolvedValue({ ...mockArtist, customImage: '/artist-images/upload.jpg' });
            (musicPlatformData.getArtistPortrait as jest.Mock).mockResolvedValue(null);
            await renderArtistPage();
            expect(screen.getByTestId('hero-section')).toHaveAttribute('data-portrait', 'true');
        });

        it('keeps the fallback layout when there is no artist photo', async () => {
            (musicPlatformData.getArtistPortrait as jest.Mock).mockResolvedValue(null);
            await renderArtistPage();
            expect(screen.getByTestId('hero-section')).toHaveAttribute('data-portrait', 'false');
        });

        it('renders artist links section', async () => {
            await renderArtistPage();
            expect(screen.getAllByTestId('artist-links').length).toBeGreaterThan(0);
        });

        it('renders the blurb section', async () => {
            await renderArtistPage();
            expect(screen.getByTestId('blurb-section')).toBeInTheDocument();
        });

        it('opens the existing Ask UI from its persistent trigger', async () => {
            await renderArtistPage();
            expect(screen.queryByTestId('ask-about-artist')).not.toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Ask about Test Artist' }));
            expect(screen.getByTestId('ask-about-artist')).toBeVisible();
        });

        it('does not render edit mode toggle when not authenticated', async () => {
            await renderArtistPage();
            expect(screen.queryByTestId('edit-mode-toggle')).not.toBeInTheDocument();
        });

        it('opens only the Social Links dialog with a canonical Spotify URL prefilled', async () => {
            const spotifyUrl = 'https://open.spotify.com/artist/2TNJWBi73MnkSRkZRPBqSW?si=test';
            const canonicalSpotifyUrl = 'https://open.spotify.com/artist/2TNJWBi73MnkSRkZRPBqSW';

            await renderArtistPage('artist-uuid', { addLink: spotifyUrl });

            const dialogs = screen.getAllByTestId('add-artist-data');
            expect(dialogs[0]).toHaveAttribute('data-open-on-load', 'true');
            expect(dialogs[0]).toHaveAttribute('data-prefill-url', canonicalSpotifyUrl);
            expect(dialogs[1]).toHaveAttribute('data-open-on-load', 'false');
            expect(dialogs[1]).toHaveAttribute('data-prefill-url', '');
        });

        it('accepts a regional Deezer artist URL for the Social Links handoff', async () => {
            const deezerUrl = 'http://deezer.com/us/artist/12345?utm_source=test#tracks';

            await renderArtistPage('artist-uuid', { addLink: deezerUrl });

            const dialogs = screen.getAllByTestId('add-artist-data');
            expect(dialogs[0]).toHaveAttribute('data-open-on-load', 'true');
            expect(dialogs[0]).toHaveAttribute('data-prefill-url', 'https://www.deezer.com/artist/12345');
            expect(dialogs[1]).toHaveAttribute('data-open-on-load', 'false');
        });

        it.each([
            ['an unsupported URL', 'https://example.com/artist/123'],
            ['a deceptive Spotify subdomain', 'https://open.spotify.com.evil.example/artist/abc'],
            ['a non-artist Spotify URL', 'https://open.spotify.com/track/123'],
            ['a Deezer URL with an extra path segment', 'https://www.deezer.com/artist/123/tracks'],
            ['multiple addLink values', ['https://open.spotify.com/artist/abc', 'https://www.deezer.com/artist/123']],
        ])('ignores %s instead of opening either dialog', async (_label, addLink) => {
            await renderArtistPage('artist-uuid', { addLink });

            screen.getAllByTestId('add-artist-data').forEach((dialog) => {
                expect(dialog).toHaveAttribute('data-open-on-load', 'false');
                expect(dialog).toHaveAttribute('data-prefill-url', '');
            });
        });
    });

    describe('Authenticated rendering', () => {
        const claim = { id: 'claim-uuid', artistId: 'artist-uuid', userId: 'user-uuid', status: 'approved' };

        it('renders edit mode toggle when admin', async () => {
            viewAs({ isAdmin: true, isWhiteListed: true });
            await renderArtistPage();
            expect(screen.getByTestId('edit-mode-toggle')).toBeInTheDocument();
        });

        it('routes admin link additions through the auto-approved UGC flow', async () => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs({ isAdmin: true, isWhiteListed: true });
            (getClaimByArtistId as jest.Mock).mockResolvedValue(null);

            await renderArtistPage();

            expect(useArtistEditor).toHaveBeenCalledWith('artist-uuid', true);
            expect(screen.getAllByTestId('add-artist-data')).toHaveLength(2);
            screen.getAllByTestId('add-artist-data').forEach((component) => {
                expect(component).toHaveAttribute('data-direct-edit', 'false');
                expect(component).toHaveAttribute('data-auto-approve', 'true');
            });
        });

        it('reads onboarding state for the approved claimant and paints the build in place', async () => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs({ claimStatus: 'approved' });
            (getClaimByArtistId as jest.Mock).mockResolvedValue(claim);
            mockOnboarding.current = { complete: false, currentStep: 'vault', steps: { profiles: 't1', vault: null, interview: null, publish: null } };

            await renderArtistPage();

            expect(useClaimantOnboarding).toHaveBeenCalledWith('artist-uuid', true);
            const gate = screen.getByTestId('onboarding-gate');
            expect(gate).toHaveAttribute('data-step', 'vault');
            expect(gate).toHaveTextContent('Test Artist');
        });

        it('keeps the gate for a completed build, with the sources it counts new against', async () => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs({ claimStatus: 'approved' });
            (getClaimByArtistId as jest.Mock).mockResolvedValue(claim);
            (getVaultSourcesByArtistId as jest.Mock).mockResolvedValueOnce([{ id: 's1', url: 'https://a.example/1', status: 'approved', type: 'article' }]);
            mockOnboarding.current = { complete: true, currentStep: null, steps: { profiles: 'a', vault: 'b', interview: 'c', publish: 'c' } };

            await renderArtistPage();

            const gate = screen.getByTestId('onboarding-gate');
            expect(gate).toHaveAttribute('data-complete', 'true');
            expect(gate).toHaveAttribute('data-sources', 's1');
        });

        it('renders no takeover when the onboarding state is unreadable (fail closed)', async () => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs({ claimStatus: 'approved' });
            (getClaimByArtistId as jest.Mock).mockResolvedValue(claim);

            await renderArtistPage();

            expect(screen.queryByTestId('onboarding-gate')).not.toBeInTheDocument();
        });

        it('does not read onboarding state for anyone but the approved claimant', async () => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs({});
            (getClaimByArtistId as jest.Mock).mockResolvedValue({ ...claim, userId: 'someone-else' });
            await renderArtistPage();
            expect(useClaimantOnboarding).not.toHaveBeenCalledWith('artist-uuid', true);
        });

        it.each([
            ['an approved claimed artist', {}],
            ['an approved claimant who is also an admin', { isAdmin: true, isWhiteListed: true }],
        ])('preserves direct link editing for %s', async (_label, role) => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs({ ...role, claimStatus: 'approved' });
            (getClaimByArtistId as jest.Mock).mockResolvedValue(claim);

            await renderArtistPage();

            expect(useArtistEditor).toHaveBeenCalledWith('artist-uuid', true);
            expect(screen.getAllByTestId('add-artist-data')).toHaveLength(2);
            screen.getAllByTestId('add-artist-data').forEach((component) => {
                expect(component).toHaveAttribute('data-direct-edit', 'true');
            });
        });

        it('renders the VaultSection on the profile', async () => {
            viewAs({ isAdmin: true, isWhiteListed: true });
            await renderArtistPage();
            expect(screen.getByTestId('vault-section')).toBeInTheDocument();
        });
    });

    describe('Missing artist', () => {
        it('calls notFound() when artist does not exist', async () => {
            (getArtistById as jest.Mock).mockResolvedValue(null);
            await expect(renderArtistPage('nonexistent-id')).rejects.toThrow('NEXT_NOT_FOUND');
            expect(mockNotFound).toHaveBeenCalled();
        });
    });

    describe('Completed research tour support links', () => {
        describe.each(['owner', 'preview'])('%s tour source-backed support', (mode) => {
            it.each([
                ['approved Bandcamp', 'https://artist.bandcamp.com/', 'approved', false, true],
                ['approved Subvert', 'https://www.subvert.fm/artist', 'approved', false, true],
                ['approved Supercollector', 'https://release.supercollector.xyz/artist/joey-collins', 'approved', false, true],
                ['pending Bandcamp', 'https://artist.bandcamp.com/', 'pending', false, false],
                ['identity-conflicting Bandcamp', 'https://artist.bandcamp.com/', 'approved', true, false],
                ['streaming-only source', 'https://open.spotify.com/artist/5RUy3e0zVDPXCvJCA3TUXi', 'approved', false, false],
            ])('matches visible Support for %s', async (_name, url, status, blocked, expected) => {
                const { getClaimByArtistId, getVaultSourcesByArtistId } = await import('@/server/utils/queries/dashboardQueries');
                const { getConflictingMusicSourceIds } = await import('@/server/utils/musicLinks/getConflictingMusicSourceIds');
                const source = { id: 'source-support', url, status, type: 'article', title: 'Artist music' };
                (getVaultSourcesByArtistId as jest.Mock).mockResolvedValueOnce(status === 'approved' ? [source] : []);
                (getConflictingMusicSourceIds as jest.Mock).mockResolvedValueOnce(blocked ? [source.id] : []);

                const previousEnv = process.env.VERCEL_ENV;
                try {
                    if (mode === 'owner') {
                        viewAs({ claimStatus: 'approved' });
                        (getClaimByArtistId as jest.Mock).mockResolvedValueOnce({ status: 'approved', userId: 'user-uuid' });
                        mockOnboarding.current = { complete: true };
                    } else {
                        process.env.VERCEL_ENV = 'preview';
                    }
                    await renderArtistPage('artist-uuid', mode === 'preview' ? { tourPreview: '1' } : undefined);
                    expect(screen.getByTestId('profile-tour')).toHaveAttribute('data-has-support', String(expected));
                } finally {
                    if (previousEnv === undefined) delete process.env.VERCEL_ENV;
                    else process.env.VERCEL_ENV = previousEnv;
                }
            });
        });

        it('keeps the review-only tour parameter out of production', async () => {
            const previousEnv = process.env.VERCEL_ENV;
            process.env.VERCEL_ENV = 'production';
            try {
                await renderArtistPage('artist-uuid', { tourPreview: '1' });
                expect(screen.queryByRole('button', { name: 'Start tour preview' })).not.toBeInTheDocument();
                expect(screen.queryByTestId('profile-tour')).not.toBeInTheDocument();
            } finally {
                if (previousEnv === undefined) delete process.env.VERCEL_ENV;
                else process.env.VERCEL_ENV = previousEnv;
            }
        });

        it('lets previews exercise the real saved-data condition without a research run', async () => {
            const previousEnv = process.env.VERCEL_ENV;
            process.env.VERCEL_ENV = 'preview';
            try {
                await renderArtistPage('artist-uuid', { tourPreview: '1' });
                expect(screen.getByRole('button', { name: 'Start tour preview' })).toBeInTheDocument();
                expect(screen.getByTestId('profile-tour')).toHaveAttribute('data-has-support', 'false');
            } finally {
                if (previousEnv === undefined) delete process.env.VERCEL_ENV;
                else process.env.VERCEL_ENV = previousEnv;
            }
        });

        it.each([
            ['no support destination', [], false],
            ['social link only', [{ siteName: 'instagram', artistUrl: 'https://instagram.com/artist', isMonetized: false }], false],
            ['Bandcamp', [{ siteName: 'bandcamp', artistUrl: 'https://artist.bandcamp.com', isMonetized: false }], true],
            ['In Process', [{ siteName: 'inprocess', artistUrl: 'https://inprocess.world/artist', isMonetized: false }], true],
            ['another monetized service', [{ siteName: 'patreon', artistUrl: 'https://patreon.com/artist', isMonetized: true }], true],
        ])('passes the displayed Support state for %s', async (_name, links, expected) => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs({ claimStatus: 'approved' });
            (getClaimByArtistId as jest.Mock).mockResolvedValueOnce({ status: 'approved', userId: 'user-uuid' });
            mockOnboarding.current = { complete: true };
            (getArtistLinks as jest.Mock).mockResolvedValueOnce(links);

            await renderArtistPage();

            expect(screen.getByTestId('profile-tour')).toHaveAttribute('data-has-support', String(expected));
        });

        it.each([
            ['visitor', { signedIn: false }, { complete: true }],
            ['missing onboarding state', { claimStatus: 'approved' }, null],
            ['unfinished research', { claimStatus: 'approved' }, { complete: false }],
        ])('does not offer the tour for %s', async (_name, viewer, state) => {
            const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
            viewAs(viewer);
            (getClaimByArtistId as jest.Mock).mockResolvedValueOnce({ status: 'approved', userId: 'user-uuid' });
            mockOnboarding.current = state;

            await renderArtistPage();

            expect(screen.queryByTestId('profile-tour')).not.toBeInTheDocument();
        });
    });

    describe('generateMetadata', () => {
        it('points preview images at the deployment and keeps canonical URLs stable', async () => {
            const oldEnv = process.env.VERCEL_ENV;
            const oldUrl = process.env.VERCEL_URL;
            process.env.VERCEL_ENV = 'preview';
            process.env.VERCEL_URL = 'proposal.vercel.app';
            try {
                const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
                expect(metadata.openGraph?.images?.[0]).toMatchObject({ url: 'https://proposal.vercel.app/artist/artist-uuid/share-image?v=3' });
                expect(metadata.twitter?.images).toEqual(['https://proposal.vercel.app/artist/artist-uuid/share-image?v=3']);
                expect(metadata.alternates?.canonical).toBe('https://musicnerd.net/artist/artist-uuid');
                expect(musicPlatformData.getArtistPortrait).not.toHaveBeenCalled();
            } finally {
                if (oldEnv === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = oldEnv;
                if (oldUrl === undefined) delete process.env.VERCEL_URL; else process.env.VERCEL_URL = oldUrl;
            }
        });

        it('uses the composite route for social previews', async () => {
            (musicPlatformData.getArtistPortrait as jest.Mock).mockResolvedValue('https://cdn.spotify.com/artist.jpg');
            const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
            expect(metadata.openGraph?.images).toEqual(expect.arrayContaining([
                expect.objectContaining({ url: 'https://musicnerd.net/artist/artist-uuid/share-image?v=3', width: 1200, height: 630 }),
            ]));
        });

        it('returns correct title and description for an existing artist', async () => {
            const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
            expect(metadata.title).toBe('Test Artist | Music Nerd');
            // The fixture has an About, so that is the description now.
            expect(metadata.description).toBe('A great artist.');
            expect(metadata.alternates?.canonical).toBe('https://musicnerd.net/artist/artist-uuid');
        });

        it('describes the artist with their own About when one is written', async () => {
            // "Discover X's social links and streaming profiles on Music Nerd"
            // is the same sentence on every page in the directory. It is what a
            // search result shows and what an assistant quotes, and it says
            // nothing about the artist.
            (getArtistById as jest.Mock).mockResolvedValue({
                id: 'artist-uuid', name: 'Test Artist',
                bio: 'Test Artist is a producer from Bogota who scores documentaries. They started on guitar at nine.',
            });
            const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
            expect(metadata.description).toContain('producer from Bogota');
            expect(metadata.description).not.toContain('social links and streaming profiles');
            expect(metadata.openGraph?.description).toBe(metadata.description);
        });

        it('cuts a long About on a sentence, not mid-clause', async () => {
            const long = `${'Test Artist makes records in a converted water tower. '.repeat(8)}`;
            (getArtistById as jest.Mock).mockResolvedValue({ id: 'artist-uuid', name: 'Test Artist', bio: long });
            const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
            expect(metadata.description!.length).toBeLessThanOrEqual(300);
            expect(metadata.description).toMatch(/\.$/);
        });

        it('falls back to the template when the About is the empty-state placeholder', async () => {
            // isRealBio rejects it. Publishing the placeholder would tell a
            // crawler the artist is "a musician on Music Nerd", forever.
            (getArtistById as jest.Mock).mockResolvedValue({ id: 'artist-uuid', name: 'Test Artist', bio: '   ' });
            const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
            expect(metadata.description).toContain('social links and streaming profiles');
        });

        it('returns not-found metadata when artist does not exist', async () => {
            (getArtistById as jest.Mock).mockResolvedValue(null);

            const metadata = await generateMetadata({ params: Promise.resolve({ id: 'nonexistent' }) });
            expect(metadata.title).toBe('Artist Not Found | Music Nerd');
        });

        it('uses the same composite for OpenGraph and Twitter', async () => {
            const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
            expect(metadata.openGraph?.images?.[0]).toMatchObject({
                url: 'https://musicnerd.net/artist/artist-uuid/share-image?v=3',
            });
        });
    });
});


describe('Museum page composition', () => {
    beforeEach(() => { jest.clearAllMocks(); setupMocks(); });
    it('renders no standalone Timeline section even for artists with an In Process link (moments live in Latest)', async () => {
        const inprocess = '0x1f8dadb40c2cdb0d6d281add31c76e14f8ba6a91'; // the column stores the bare address
        setupMocks({ artist: { ...mockArtist, inprocess } });
        const { container } = await renderArtistPage();
        expect(container.querySelector('#mn-timeline')).toBeNull();
        expect(container.querySelectorAll('#mn-latest')).toHaveLength(1);
    });

    it('orders Latest, Links and Lore with About only in the hero', async () => {
        const { container } = await renderArtistPage();
        const latest = container.querySelector('#mn-latest');
        const lore = container.querySelector('#mn-lore');
        const links = container.querySelector('#mn-links');
        expect(latest.compareDocumentPosition(links) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(links.compareDocumentPosition(lore) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(lore.querySelector('#mn-about')).not.toBeInTheDocument();
        expect(container.querySelectorAll('#mn-about')).toHaveLength(1);
        expect(screen.getByTestId('hero-section').querySelector('#mn-about')).toBeInTheDocument();
        expect(container.querySelectorAll('#mn-latest')).toHaveLength(1);
        expect(container.querySelector('#mn-timeline')).not.toBeInTheDocument();
        for (const id of ['mn-about', 'mn-sources', 'mn-links', 'mn-ask']) expect(container.querySelector(`#${id}`)).toBeInTheDocument();
        for (const a of screen.getByRole('navigation', { name: 'Explore artist profile' }).querySelectorAll('a')) expect(container.querySelector(a.getAttribute('href'))).toBeInTheDocument();
    });
});

it('does not expose an unclaimed About in public metadata', async () => {
  const { getPublicSavedBio } = await import('@/server/utils/bio/getPublicSavedBio');
  const { getArtistById } = await import('@/server/utils/queries/artistQueries');
  const { generateMetadata } = await import('@/app/artist/[id]/page');
  getPublicSavedBio.mockResolvedValueOnce(null);
  getArtistById.mockResolvedValueOnce({ id: 'artist-uuid', name: 'Artist', bio: 'Private prepared About' });
  const metadata = await generateMetadata({ params: Promise.resolve({ id: 'artist-uuid' }) });
  expect(JSON.stringify(metadata)).not.toContain('Private prepared About');
});

describe('generated About evidence projection', () => {
  beforeEach(() => { jest.clearAllMocks(); setupMocks(); (getVaultSourcesByArtistId as jest.Mock).mockReset().mockResolvedValue([]); });
  it('shows safe unclaimed generated prose without serializing evidence metadata', async () => {
    const { getPublicSavedBio } = await import('@/server/utils/bio/getPublicSavedBio');
    const { getClaimByArtistId } = await import('@/server/utils/queries/dashboardQueries');
    (getClaimByArtistId as jest.Mock).mockResolvedValue(null);
    (getArtistById as jest.Mock).mockResolvedValue({ ...mockArtist, bio:'PRIVATE OLD TEXT', bioProvenance:{ secret:'PRIVATE MANIFEST' } });
    getPublicSavedBio.mockResolvedValueOnce('Current eligible biography.');
    const view = await renderArtistPage();
    expect(view.container.innerHTML).toContain('Current eligible biography.');
    expect(view.container.innerHTML).not.toContain('PRIVATE OLD TEXT');
    expect(view.container.innerHTML).not.toContain('PRIVATE MANIFEST');
  });
  it('hides claimed generated prose in metadata when evidence is no longer public', async () => {
    const { getPublicSavedBio } = await import('@/server/utils/bio/getPublicSavedBio');
    (getArtistById as jest.Mock).mockResolvedValue({ ...mockArtist, bio:'PRIVATE GENERATED TEXT' });
    getPublicSavedBio.mockResolvedValueOnce(null);
    const metadata = await generateMetadata({params:Promise.resolve({id:'artist-uuid'})});
    expect(JSON.stringify(metadata)).not.toContain('PRIVATE GENERATED TEXT');
  });
});

describe('legacy About public boundary', () => {
 beforeEach(() => {jest.clearAllMocks();getVaultSourcesByArtistId.mockReset().mockResolvedValue([]);});
 it.each([false,true])('withholds claimed legacy text from visitors and metadata (signed in: %j)',async signedIn=>{
  setupMocks({artist:{...mockArtist,bio:'LEGACY PRIVATE ABOUT'}});
  viewAs({signedIn});
  const {getClaimByArtistId}=await import('@/server/utils/queries/dashboardQueries');
  getClaimByArtistId.mockResolvedValue({id:'claim',userId:'owner',status:'approved'});
  const {getPublicSavedBio}=await import('@/server/utils/bio/getPublicSavedBio');
  getPublicSavedBio.mockResolvedValueOnce(null);
  const view=await renderArtistPage();expect(view.container.innerHTML).not.toContain('LEGACY PRIVATE ABOUT');
  expect(useArtistEditor).not.toHaveBeenCalledWith('artist-uuid', true);
  getPublicSavedBio.mockResolvedValueOnce(null);
  const metadata=await generateMetadata({params:Promise.resolve({id:'artist-uuid'})});
  expect(JSON.stringify(metadata)).not.toContain('LEGACY PRIVATE ABOUT');
  expect(metadata.description).toContain('social links and streaming profiles');
 });
 it('rechecks the public projection for a later render and metadata after a legacy allowance is consumed',async()=>{
  setupMocks({artist:{...mockArtist,bio:'EXACT LEGACY ALLOWANCE'}});
  const {getClaimByArtistId}=await import('@/server/utils/queries/dashboardQueries');
  getClaimByArtistId.mockResolvedValue({id:'claim',userId:'owner',status:'approved'});
  const {getPublicSavedBio}=await import('@/server/utils/bio/getPublicSavedBio');
  getPublicSavedBio.mockResolvedValueOnce('EXACT LEGACY ALLOWANCE');
  const first=await renderArtistPage();expect(first.container.innerHTML).toContain('EXACT LEGACY ALLOWANCE');first.unmount();
  getPublicSavedBio.mockResolvedValueOnce(null);
  const next=await renderArtistPage();expect(next.container.innerHTML).not.toContain('EXACT LEGACY ALLOWANCE');
  getPublicSavedBio.mockResolvedValueOnce(null);
  expect(JSON.stringify(await generateMetadata({params:Promise.resolve({id:'artist-uuid'})}))).not.toContain('EXACT LEGACY ALLOWANCE');
 });
 it('preserves raw claimed legacy text for its authorized owner only',async()=>{
  setupMocks({artist:{...mockArtist,bio:'LEGACY OWNER EDITOR ABOUT'}});
  viewAs({claimStatus:'approved'});
  mockEditor.current={bio:'LEGACY OWNER EDITOR ABOUT',approvedSources:[],pendingSources:[]};
  const {getClaimByArtistId}=await import('@/server/utils/queries/dashboardQueries');
  getClaimByArtistId.mockResolvedValue({id:'claim',userId:'owner',status:'approved'});
  const {getPublicSavedBio}=await import('@/server/utils/bio/getPublicSavedBio');
  getPublicSavedBio.mockResolvedValueOnce(null);
  const view=await renderArtistPage();
  expect(useArtistEditor).toHaveBeenCalledWith('artist-uuid', true);
  expect(view.container.innerHTML).toContain('LEGACY OWNER EDITOR ABOUT');
 });
});
