import { musicNerdApiUrl } from "@/lib/musicNerdApi/musicNerdApiUrl";
import { MAX_SHOWN_STORIES } from "@/lib/stories/const";
import { artistStoriesSchema, storySchema } from "@/lib/stories/schemas";
import type { ArtistStories, Story } from "@/lib/stories/types";

/**
 * An artist's newest stories from MusicNerdAPI's public read, which lists every story newest first,
 * in display order; that order is kept.
 * Each story is parsed on its own, so a bad one drops only itself.
 *
 * @param artistId - The artist, in this environment's database.
 * @returns At most MAX_SHOWN_STORIES stories, newest first, or null when the read failed.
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
        return {
            stories: stories.slice(0, MAX_SHOWN_STORIES),
            generating: body.data.generating,
        };
    } catch {
        return null;
    }
}
