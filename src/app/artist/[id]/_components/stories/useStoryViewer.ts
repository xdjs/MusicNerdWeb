"use client";

import { useState } from "react";
import type { Story } from "@/lib/stories/types";
import { useStoryTimer } from "./useStoryTimer";

/**
 * Keep reading the same story across polls. If it was withdrawn, use its last
 * position, clamped to the remaining list. The button closes an empty viewer.
 *
 * @param stories - The latest stories in display order.
 * @param onClose - Closes the viewer after its last story.
 */
export function useStoryViewer(stories: Story[], onClose: () => void) {
    const [cursor, setCursor] = useState({ id: stories[0]?.id, index: 0 });
    const match = stories.findIndex(item => item.id === cursor.id);
    const index = match >= 0 ? match : Math.min(cursor.index, stories.length - 1);
    const story = stories[index];

    // Remember the new position before another poll can replace or move it.
    if (story && (cursor.id !== story.id || cursor.index !== index)) {
        setCursor({ id: story.id, index });
    }

    const move = (to: number) => {
        if (stories[to]) setCursor({ id: stories[to].id, index: to });
        else if (to >= stories.length) onClose();
    };
    const next = () => move(index + 1);
    const previous = () => move(index - 1);
    useStoryTimer(story?.id, next);
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowRight") next();
        if (e.key === "ArrowLeft") previous();
    };
    return { story, index, next, previous, onKeyDown };
}
