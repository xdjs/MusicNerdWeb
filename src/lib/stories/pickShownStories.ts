import type { Story } from "@/lib/stories/types";

/**
 * The stories the artist page shows: every artist and discovery story, so each fact stays
 * reachable (Pete, 2026-12-18, xdjs/MusicNerdWeb#1724), ending on one support story when the
 * artist has any (the newest), so the viewer always closes on the way to support them.
 *
 * @param stories - Every story, newest first, as the API returns them.
 * @returns The stories to show, newest first, the support story last.
 */
export function pickShownStories(stories: Story[]): Story[] {
    const support = stories.find(story => story.kind === "support");
    const others = stories.filter(story => story.kind !== "support");
    return support ? [...others, support] : others;
}
