import { z } from 'zod';

/** The artist in `GET /api/platforms/{platform}/artists/{platformId}` on MusicNerdAPI. */
export const platformArtistSchema = z.object({
    platform: z.enum(['spotify', 'deezer']),
    platformId: z.string(),
    name: z.string(),
    imageUrl: z.string().nullable(),
    followerCount: z.number().nullable(),
    albumCount: z.number(),
    genres: z.array(z.string()),
    profileUrl: z.string(),
    topTrackName: z.string().nullable(),
});
