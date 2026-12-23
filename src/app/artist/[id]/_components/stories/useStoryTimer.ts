"use client";

import { useEffect, useRef } from "react";

/** How long each story shows before moving on. */
export const STORY_MS = 6000;

/**
 * Calls `onDone` once the current story has shown for `STORY_MS`, and starts over when `storyId`
 * changes. One timeout per story, so a story can't be skipped by a late re-render; the progress
 * bar is a CSS animation of the same length (`StoryProgress`), so it fills smoothly.
 *
 * @param storyId - The visible story, independent of its position.
 * @param onDone - Moves to the next story.
 */
export function useStoryTimer(storyId: string | undefined, onDone: () => void) {
    const done = useRef(onDone);
    done.current = onDone;
    useEffect(() => {
        if (storyId === undefined) return;
        const timer = setTimeout(() => done.current(), STORY_MS);
        return () => clearTimeout(timer);
    }, [storyId]);
}
