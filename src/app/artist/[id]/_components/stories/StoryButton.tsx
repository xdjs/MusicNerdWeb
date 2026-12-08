"use client";

import { useEffect, useState } from "react";
import { Plus, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useArtistStories } from "@/hooks/useArtistStories";
import StoryRegenerateMenu from "./StoryRegenerateMenu";
import StoryViewer from "./StoryViewer";
import { useLongPress } from "./useLongPress";

/**
 * The artist's one story button. ⚡ opens the stories; right-click, or press and hold, offers
 * Regenerate to the claimant and admins; + makes the first set (claimant and admins only); a pink
 * arc spins while a set is being made. Nothing shows for anyone else when there are no stories.
 */
export default function StoryButton({ artistId, artistName, canRegenerate }: { artistId: string; artistName: string; canRegenerate: boolean }) {
    const { stories, regenerating, error, regenerate } = useArtistStories(artistId);
    const [viewing, setViewing] = useState(false);
    const [menu, setMenu] = useState(false);
    const { toast } = useToast();
    const press = useLongPress(canRegenerate ? () => setMenu(true) : null);
    useEffect(() => { if (error) toast({ title: "Couldn't regenerate stories", description: error }); }, [error, toast]);
    if (stories === null) return null;
    const hasStories = stories.length > 0;
    if (!hasStories && !canRegenerate) return null;
    const label = hasStories ? `Open ${artistName}'s stories` : regenerating ? "Making stories" : "Make stories";
    const onClick = () => {
        if (press.consumed()) return;
        if (hasStories) setViewing(true);
        else if (!regenerating) void regenerate();
    };
    return <div className="relative shrink-0">
        <button type="button" aria-label={label} aria-busy={regenerating || undefined} onClick={onClick} {...press.handlers}
            onContextMenu={e => { if (!canRegenerate || !hasStories) return; e.preventDefault(); setMenu(true); }}
            className="relative flex h-9 w-9 select-none items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-highlightpink [-webkit-touch-callout:none]">
            {hasStories ? <Zap size={17} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
            {regenerating && <span data-testid="story-arc" aria-hidden="true" className="absolute -inset-1 animate-spin rounded-full border-2 border-transparent border-t-[#ff75d8]" />}
        </button>
        {menu && <StoryRegenerateMenu onRegenerate={() => void regenerate()} onClose={() => setMenu(false)} />}
        {viewing && hasStories && <StoryViewer stories={stories} artistName={artistName} onClose={() => setViewing(false)} />}
    </div>;
}
