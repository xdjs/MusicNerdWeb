import type { Metadata } from 'next';
import type { ArtistProfile } from './types';
import { summarizeBio } from './summarizeBio';

/**
 * The artist page's metadata. The description is the artist's own About when
 * there is one: it is what a search result shows and what an assistant quotes.
 *
 * @param artist - The artist, or null when there is none.
 * @param imageOrigin - Where the share image is served from.
 * @returns The page's metadata.
 */
export function buildArtistMetadata(artist: ArtistProfile | null, imageOrigin: string): Metadata {
    if (!artist) {
        return {
            title: 'Artist Not Found | Music Nerd',
            description: 'The requested artist could not be found on Music Nerd.',
        };
    }
    const artistName = artist.name ?? 'Unknown Artist';
    const title = `${artistName} | Music Nerd`;
    const description = artist.bio?.trim()
        ? summarizeBio(artist.bio)
        : `Discover ${artistName}'s social links and streaming profiles on Music Nerd.`;
    const pageUrl = `https://musicnerd.net/artist/${artist.id}`;
    const imageUrl = `${imageOrigin}/artist/${encodeURIComponent(artist.id)}/share-image?v=3`;
    return {
        title,
        description,
        alternates: {
            canonical: pageUrl,
            // The same knowledge as Markdown, with every claim's citation resolved,
            // so a crawler can cite the artist rather than paraphrase the page.
            types: { 'text/markdown': [{ url: `${pageUrl}/llms.txt`, title: `${artistName} — knowledge document` }] },
        },
        openGraph: {
            type: 'profile', title, description, url: pageUrl,
            images: [{ url: imageUrl, width: 1200, height: 630, alt: `${artistName} on Music Nerd` }],
        },
        twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
    };
}
