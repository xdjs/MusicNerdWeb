"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchArtistStories } from "@/lib/stories/fetchArtistStories";
import { regenerateArtistStories } from "@/lib/stories/regenerateArtistStories";

/** How often to check whether a new set is ready. */
export const STORIES_POLL_MS = 5000;

/**
 * An artist's stories, and regenerating them. Polls while a set is being made; the current set
 * stays until the new one is saved, then swaps in at once.
 *
 * @param artistId - The artist.
 * @returns The stories (null until loaded), whether a set is being made, the last error, and `regenerate`.
 */
export function useArtistStories(artistId: string) {
    const queryClient = useQueryClient();
    const queryKey = ["artist-stories", artistId];
    const query = useQuery({
        queryKey,
        // A failed read throws, so the last set stays on screen rather than vanishing.
        queryFn: async () => {
            const result = await fetchArtistStories(artistId);
            if (!result) throw new Error("Couldn't read stories");
            return result;
        },
        refetchInterval: q => (q.state.data?.regenerating ? STORIES_POLL_MS : false),
    });
    const mutation = useMutation({
        mutationFn: async () => {
            const result = await regenerateArtistStories(artistId);
            if (!result.success) throw new Error(result.error);
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    });
    return {
        stories: query.data?.stories ?? null,
        regenerating: mutation.isPending || !!query.data?.regenerating,
        error: mutation.error?.message ?? null,
        regenerate: () => mutation.mutateAsync().catch(() => undefined),
    };
}
