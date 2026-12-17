import type { ArtistPage } from '@/lib/artistPage/types';

export const ARTIST_ID = '00000000-0000-4000-8000-000000000001';

/** A public artist page as MusicNerdAPI returns it. */
export function artistPage(page: Partial<ArtistPage> = {}, artist: Partial<ArtistPage['artist']> = {}): ArtistPage {
    return {
        status: 'ok',
        artist: {
            id: ARTIST_ID, name: 'Test Artist', bio: 'A great artist.', spotify: 'spotify123', deezer: null, customImage: null,
            headerImagePosition: null, linkOrder: null, createdAt: '2026-01-01 00:00:00+00', ...artist,
        },
        claimStatus: null, about: null, imageUrl: 'https://i.scdn.co/image/abc', links: [], sources: [], hiddenLinkSourceIds: [],
        linkRevision: 'revision', ...page,
    };
}

/** An approved public source. */
export function publicSource(source: Partial<ArtistPage['sources'][number]>): ArtistPage['sources'][number] {
    return {
        id: 'source', artistId: ARTIST_ID, url: 'https://example.com', title: null, snippet: null, type: 'article', status: 'approved',
        publication: 'inherit', origin: 'research', activityId: null, fileName: null, fileSize: null, filePath: null, contentType: null,
        extractedText: null, ogImage: null, podcastEpisodeKey: null, podcastShowTitle: null, podcastEpisodeTitle: null, publishedAt: null,
        createdAt: '2026-01-01 00:00:00+00', updatedAt: null, ...source,
    };
}
