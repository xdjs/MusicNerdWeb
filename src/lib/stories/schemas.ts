import { z } from "zod";

/** One story as MusicNerdAPI's `GET /api/artist/{id}/stories` returns it. */
export const storySchema = z.object({
    id: z.string(),
    order: z.number().int(),
    kind: z.enum(["artist", "discovery", "support"]),
    headline: z.string(),
    text: z.string(),
    source: z.object({ url: z.string(), title: z.string().nullable() }).nullable(),
    imageUrl: z.string().nullable(),
    cta: z.object({ label: z.string(), url: z.string() }).nullable(),
});

/** The read endpoint's body. */
export const artistStoriesSchema = z.object({
    stories: z.array(z.unknown()),
    regenerating: z.boolean().catch(false),
});
