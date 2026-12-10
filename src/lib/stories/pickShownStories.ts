import { MAX_SHOWN_STORIES } from "@/lib/stories/const";
import type { Story } from "@/lib/stories/types";

/**
 * The stories the artist page shows (Sweetman, 2026-12-10): the newest, at most MAX_SHOWN_STORIES,
 * with at least one artist and one discovery story when the artist has them, ending on one support
 * story when the artist has any (the newest), so the viewer always closes on the way to support them.
 *
 * @param stories - Every story, newest first, as the API returns them.
 * @returns The stories to show, newest first, the support story last.
 */
export function pickShownStories(stories: Story[]): Story[] {
    const support = stories.find(story => story.kind === "support");
    const others = stories.filter(story => story.kind !== "support");
    const slots = MAX_SHOWN_STORIES - (support ? 1 : 0);
    const kept = new Set(
        (["artist", "discovery"] as const)
            .map(kind => others.find(story => story.kind === kind))
            .filter((story): story is Story => Boolean(story)),
    );
    for (const story of others) if (kept.size < slots) kept.add(story);
    const shown = others.filter(story => kept.has(story));
    return support ? [...shown, support] : shown;
}
