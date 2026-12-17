import { ARTIST_ID, artistPage } from '@/test/artistPageFixture';
import { buildArtistMetadata } from '../buildArtistMetadata';

const build = (artist = {}) => buildArtistMetadata(artistPage({}, artist).artist, 'https://proposal.vercel.app');

it('describes the artist with their own About', () => {
    const metadata = build();
    expect(metadata).toMatchObject({ title: 'Test Artist | Music Nerd', description: 'A great artist.' });
    expect(metadata.openGraph?.description).toBe('A great artist.');
    expect(metadata.alternates?.canonical).toBe(`https://musicnerd.net/artist/${ARTIST_ID}`);
});

it.each([null, '   '])('falls back to the template for an empty About (%j)', bio => {
    expect(build({ bio }).description).toContain('social links and streaming profiles');
});

it('serves one share image from the given origin', () => {
    const url = `https://proposal.vercel.app/artist/${ARTIST_ID}/share-image?v=3`;
    expect(build().openGraph?.images).toEqual([{ url, width: 1200, height: 630, alt: 'Test Artist on Music Nerd' }]);
    expect(build().twitter?.images).toEqual([url]);
});

it('says when there is no such artist', () => {
    expect(buildArtistMetadata(null, 'https://musicnerd.net').title).toBe('Artist Not Found | Music Nerd');
});
