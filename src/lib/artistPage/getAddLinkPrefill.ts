import { buildCanonicalArtistUrl, parseSupportedArtistUrl } from '@/lib/artist/artistProfileUrl';

/**
 * The link search hands to the add-link dialog: only a Spotify or Deezer
 * artist URL, in its canonical form.
 *
 * @param addLink - The `addLink` query parameter.
 * @returns The URL to prefill, or undefined.
 */
export function getAddLinkPrefill(addLink: string | string[] | undefined): string | undefined {
    if (typeof addLink !== 'string') return undefined;
    const parsed = parseSupportedArtistUrl(addLink);
    return parsed ? buildCanonicalArtistUrl(parsed.platform, parsed.id) ?? undefined : undefined;
}
