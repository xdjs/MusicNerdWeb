import type { Story } from "@/lib/stories/types";
import { STORY_MS } from "./useStoryTimer";

// Keep the bars wide enough to read on a phone, even with years of stories.
const GROUP_SIZE = 15;

/** The current group of bars, with the overall position on longer lists. */
export default function StoryProgress({ stories, index }: { stories: Story[]; index: number }) {
    const start = Math.floor(index / GROUP_SIZE) * GROUP_SIZE;
    const group = stories.slice(start, start + GROUP_SIZE);
    return <div className="flex items-center gap-2" aria-hidden="true">
        <div className="flex min-w-0 flex-1 gap-1">
            {group.map((story, i) => <span key={story.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-black/15 dark:bg-white/25">
                {start + i < index && <span className="block h-full w-full bg-neutral-900 dark:bg-white" />}
                {start + i === index && <span data-testid="story-fill" className="block h-full w-full origin-left animate-story-fill bg-neutral-900 dark:bg-white"
                    style={{ animationDuration: `${STORY_MS}ms` }} />}
            </span>)}
        </div>
        {stories.length > GROUP_SIZE && <span className="rounded-full bg-black/60 px-2 py-0.5 font-mono text-xs tabular-nums text-white">
            {index + 1} / {stories.length}
        </span>}
    </div>;
}
