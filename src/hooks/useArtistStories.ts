"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchArtistStories } from "@/lib/stories/fetchArtistStories";
import { generateArtistStories } from "@/lib/stories/generateArtistStories";

/** How often to check whether new stories are ready. */
export const STORIES_POLL_MS = 5000;

/**
 * An artist's stories, and generating them. Polls while more are being generated; the current
 * stories stay on screen and new ones join the list when they are saved.
 *
 * @param artistId - The artist.
 * @returns The stories (null until loaded), whether more are being generated, the last error, and `generate`.
 */
export function useArtistStories(artistId: string) {
    const queryClient = useQueryClient();
    const queryKey = ["artist-stories", artistId];
    const query = useQuery({
        queryKey,
        // A failed read throws, so the last stories stay on screen rather than vanishing.
        queryFn: async () => {
            const result = await fetchArtistStories(artistId);
            if (!result) throw new Error("Couldn't read stories");
            return result;
        },
        refetchInterval: q => (q.state.data?.generating ? STORIES_POLL_MS : false),
    });
    const mutation = useMutation({
        mutationFn: async () => {
            const result = await generateArtistStories(artistId);
            if (!result.success) throw new Error(result.error);
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    });
    return {
        stories: query.data?.stories ?? null,
        generating: mutation.isPending || !!query.data?.generating,
        error: mutation.error?.message ?? null,
        generate: () => mutation.mutateAsync().catch(() => undefined),
    };
}
