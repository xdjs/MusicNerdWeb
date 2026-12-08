"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchArtistStories } from "@/lib/stories/fetchArtistStories";
import { regenerateArtistStories } from "@/lib/stories/regenerateArtistStories";
import type { Story } from "@/lib/stories/types";

/** How often to check whether a new set is ready. */
export const STORIES_POLL_MS = 5000;

/**
 * An artist's stories, and regenerating them. The current set stays until the new one is saved,
 * then swaps in at once.
 *
 * @param artistId - The artist.
 * @returns The stories (null until loaded), whether a set is being made, and `regenerate`.
 */
export function useArtistStories(artistId: string) {
    const [stories, setStories] = useState<Story[] | null>(null);
    const [regenerating, setRegenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        const result = await fetchArtistStories(artistId);
        if (!result) return;
        setStories(result.stories);
        setRegenerating(result.regenerating);
    }, [artistId]);

    useEffect(() => { void load(); }, [load]);

    useEffect(() => {
        if (!regenerating) return;
        const timer = setInterval(() => void load(), STORIES_POLL_MS);
        return () => clearInterval(timer);
    }, [regenerating, load]);

    const regenerate = useCallback(async () => {
        setError(null);
        const result = await regenerateArtistStories(artistId);
        if (result.success) setRegenerating(true);
        else setError(result.error);
    }, [artistId]);

    return { stories, regenerating, error, regenerate };
}
