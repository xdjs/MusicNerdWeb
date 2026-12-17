import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';
import { platformArtistSchema } from './platformArtistSchema';
import type { MusicPlatform, MusicPlatformArtist } from './types';

/**
 * Reads an artist from Spotify or Deezer through MusicNerdAPI.
 *
 * @param platform - The platform.
 * @param platformId - The artist's id on it.
 * @returns The artist, or null when the id is bad or the platform has no such artist. Throws when it can't be read.
 */
export async function fetchPlatformArtist(platform: MusicPlatform, platformId: string): Promise<MusicPlatformArtist | null> {
    const response = await fetch(musicNerdApiUrl(`/api/platforms/${platform}/artists/${encodeURIComponent(platformId)}`), {
        credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 400 || response.status === 404) return null;
    if (!response.ok) throw new Error(`Could not read the artist from ${platform} (${response.status})`);
    return platformArtistSchema.parse((await response.json()).artist);
}
