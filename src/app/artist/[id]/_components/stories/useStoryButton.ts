"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useArtistStories } from "@/hooks/useArtistStories";
import { useLongPress } from "./useLongPress";

/**
 * Everything the story button decides: the artist's stories, the viewer and menu being open, and
 * what a tap, right-click or press-and-hold does.
 *
 * @param artistId - The artist.
 * @param canRegenerate - The claimant or an admin.
 * @returns The state and handlers `StoryButton` renders.
 */
export function useStoryButton(artistId: string, canRegenerate: boolean) {
    const { stories, regenerating, error, regenerate } = useArtistStories(artistId);
    const [viewing, setViewing] = useState(false);
    const [menu, setMenu] = useState(false);
    const { toast } = useToast();
    const press = useLongPress(canRegenerate ? () => setMenu(true) : null);
    useEffect(() => { if (error) toast({ title: "Couldn't regenerate stories", description: error }); }, [error, toast]);
    const hasStories = !!stories?.length;
    return {
        stories,
        hasStories,
        regenerating,
        regenerate,
        viewing,
        closeViewer: () => setViewing(false),
        menu,
        closeMenu: () => setMenu(false),
        pressHandlers: press.handlers,
        onClick: () => {
            if (press.consumed()) return;
            if (hasStories) setViewing(true);
            else if (!regenerating) void regenerate();
        },
        onContextMenu: (e: React.MouseEvent) => {
            if (!canRegenerate || !hasStories) return;
            e.preventDefault();
            setMenu(true);
        },
    };
}
