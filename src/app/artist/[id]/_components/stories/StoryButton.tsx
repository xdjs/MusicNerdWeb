"use client";

import { Plus, Zap } from "lucide-react";
import StoryRegenerateMenu from "./StoryRegenerateMenu";
import StoryViewer from "./StoryViewer";
import { useStoryButton } from "./useStoryButton";

/**
 * The artist's one story button. ⚡ opens the stories; right-click, or press and hold, offers
 * Regenerate to the claimant and admins; + makes the first set (claimant and admins only); a pink
 * arc spins while a set is being made. Nothing shows for anyone else when there are no stories.
 */
export default function StoryButton({ artistId, artistName, canRegenerate }: { artistId: string; artistName: string; canRegenerate: boolean }) {
    const s = useStoryButton(artistId, canRegenerate);
    if (s.stories === null || (!s.hasStories && !canRegenerate)) return null;
    const label = s.hasStories ? `Open ${artistName}'s stories` : s.regenerating ? "Making stories" : "Make stories";
    return <div className="relative shrink-0">
        <button type="button" aria-label={label} aria-busy={s.regenerating || undefined} onClick={s.onClick} {...s.pressHandlers}
            onContextMenu={s.onContextMenu}
            className="relative flex h-9 w-9 select-none items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-highlightpink [-webkit-touch-callout:none]">
            {s.hasStories ? <Zap size={17} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
            {s.regenerating && <span data-testid="story-arc" aria-hidden="true" className="absolute -inset-1 animate-spin rounded-full border-2 border-transparent border-t-[#ff75d8]" />}
        </button>
        {s.menu && <StoryRegenerateMenu onRegenerate={() => void s.regenerate()} onClose={s.closeMenu} />}
        {s.viewing && s.hasStories && <StoryViewer stories={s.stories!} artistName={artistName} onClose={s.closeViewer} />}
    </div>;
}
