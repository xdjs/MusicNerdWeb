"use client";

import { Plus, Zap } from "lucide-react";
import StoryGenerateMenu from "./StoryGenerateMenu";
import StoryViewer from "./StoryViewer";
import { useStoryButton } from "./useStoryButton";

/**
 * The artist's one story button. ⚡ opens the stories; right-click, or press and hold, offers
 * Generate to the claimant and admins; + makes the first stories (claimant and admins only); a pink
 * arc spins while more are being generated. Nothing shows for anyone else when there are no stories.
 */
export default function StoryButton({ artistId, artistName, canGenerate }: { artistId: string; artistName: string; canGenerate: boolean }) {
    const s = useStoryButton(artistId, canGenerate);
    if (s.stories === null || (!s.hasStories && !canGenerate)) return null;
    const label = s.hasStories ? `Open ${artistName}'s stories` : s.generating ? "Making stories" : "Make stories";
    return <div className="relative shrink-0">
        <button type="button" aria-label={label} aria-busy={s.generating || undefined} onClick={s.onClick} {...s.pressHandlers}
            onContextMenu={s.onContextMenu}
            className="relative flex h-9 w-9 select-none items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-highlightpink [-webkit-touch-callout:none]">
            {s.hasStories ? <Zap size={17} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
            {s.generating && <span data-testid="story-arc" aria-hidden="true" className="absolute -inset-1 animate-spin rounded-full border-2 border-transparent border-t-[#ff75d8]" />}
        </button>
        {s.menu && <StoryGenerateMenu onGenerate={() => void s.generate()} onClose={s.closeMenu} />}
        {s.viewing && s.hasStories && <StoryViewer stories={s.stories!} artistName={artistName} onClose={s.closeViewer} />}
    </div>;
}
