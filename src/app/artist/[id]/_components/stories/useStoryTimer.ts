"use client";

import { useEffect, useState } from "react";

/** How long each story shows before moving on. */
export const STORY_MS = 6000;
const TICK_MS = 100;

/**
 * The current story's progress, 0 to 1, calling `onDone` when it's full. Restarts when `index`
 * changes.
 *
 * @param index - The story showing.
 * @param onDone - Moves to the next story.
 * @returns The progress.
 */
export function useStoryTimer(index: number, onDone: () => void) {
    const [elapsed, setElapsed] = useState(0);
    useEffect(() => {
        setElapsed(0);
        const timer = setInterval(() => setElapsed(e => e + TICK_MS), TICK_MS);
        return () => clearInterval(timer);
    }, [index]);
    useEffect(() => { if (elapsed >= STORY_MS) onDone(); }, [elapsed, onDone]);
    return Math.min(elapsed / STORY_MS, 1);
}
