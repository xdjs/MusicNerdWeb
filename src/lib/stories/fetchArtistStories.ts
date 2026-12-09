import { musicNerdApiUrl } from "@/lib/musicNerdApi/musicNerdApiUrl";
import { artistStoriesSchema, storySchema } from "@/lib/stories/schemas";
import type { ArtistStories, Story } from "@/lib/stories/types";

/**
 * An artist's stories from MusicNerdAPI's public read. Each story is parsed on its own, so a bad
 * one drops only itself.
 *
 * @param artistId - The artist, in this environment's database.
 * @returns The stories in order, or null when the read failed.
 */
export async function fetchArtistStories(artistId: string): Promise<ArtistStories | null> {
    try {
        const response = await fetch(musicNerdApiUrl(`/api/artist/${encodeURIComponent(artistId)}/stories`), {
            credentials: "omit",
            cache: "no-store",
        });
        if (!response.ok) return null;
        const body = artistStoriesSchema.safeParse(await response.json());
        if (!body.success) return null;
        const stories = body.data.stories.flatMap((raw): Story[] => {
            const story = storySchema.safeParse(raw);
            return story.success ? [story.data] : [];
        });
        return { stories: stories.sort((a, b) => a.order - b.order), regenerating: body.data.regenerating };
    } catch {
        return null;
    }
}
