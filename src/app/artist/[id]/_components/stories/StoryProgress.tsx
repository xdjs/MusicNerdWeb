import { STORY_MS } from "./useStoryTimer";

/**
 * The bars along the top: one per story, past ones full, the current one filling at a steady
 * rate for `STORY_MS`. Keyed on the index, so the fill restarts with each story.
 */
export default function StoryProgress({ count, index }: { count: number; index: number }) {
    return <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => <span key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-black/15 dark:bg-white/25">
            {i < index && <span className="block h-full w-full bg-neutral-900 dark:bg-white" />}
            {i === index && <span key={index} data-testid="story-fill" className="block h-full w-full origin-left animate-story-fill bg-neutral-900 dark:bg-white"
                style={{ animationDuration: `${STORY_MS}ms` }} />}
        </span>)}
    </div>;
}
