"use client";

import { useCallback, useState } from "react";
import { useStoryTimer } from "./useStoryTimer";

/**
 * Which story is showing, moving between them, and the timer that moves on by itself. Past the
 * last story the viewer closes.
 *
 * @param count - How many stories.
 * @param onClose - Closes the viewer.
 * @returns The index, its progress, `next`, `previous` and a key handler for the arrows.
 */
export function useStoryViewer(count: number, onClose: () => void) {
    const [index, setIndex] = useState(0);
    const next = useCallback(() => (index + 1 < count ? setIndex(index + 1) : onClose()), [index, count, onClose]);
    const previous = () => setIndex(Math.max(0, index - 1));
    const progress = useStoryTimer(index, next);
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowRight") next();
        if (e.key === "ArrowLeft") previous();
    };
    return { index, progress, next, previous, onKeyDown };
}
