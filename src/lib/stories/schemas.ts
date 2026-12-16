import { z } from "zod";

/** One story as MusicNerdAPI's `GET /api/artist/{id}/stories` returns it. */
export const storySchema = z.object({
    id: z.string(),
    kind: z.enum(["artist", "discovery", "support"]),
    headline: z.string(),
    text: z.string(),
    source: z.object({ url: z.string(), title: z.string().nullable() }).nullable(),
    imageUrl: z.string().nullable(),
    cta: z.object({ label: z.string(), url: z.string() }).nullable(),
});

/** The read endpoint's body. */
export const artistStoriesSchema = z.object({
    artistId: z.string().optional(),
    stories: z.union([
        z.array(z.unknown()),
        z.object({
            track: z.array(z.unknown()),
            album: z.array(z.unknown()),
            artist: z.array(z.unknown()),
        }),
    ]),
    support: z.unknown().optional(),
    generating: z.boolean().catch(false),
});
