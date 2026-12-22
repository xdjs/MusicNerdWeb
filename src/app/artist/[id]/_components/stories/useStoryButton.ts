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
 * @param canGenerate - The claimant or an admin.
 * @returns The state and handlers `StoryButton` renders.
 */
export function useStoryButton(artistId: string, canGenerate: boolean) {
    const { stories, generating, error, generate } = useArtistStories(artistId);
    const [viewing, setViewing] = useState(false);
    const [menu, setMenu] = useState(false);
    const { toast } = useToast();
    const hasStories = !!stories?.length;
    const press = useLongPress(canGenerate ? () => setMenu(true) : null);
    useEffect(() => { if (error) toast({ title: "Couldn't generate stories", description: error }); }, [error, toast]);
    useEffect(() => {
        if (!hasStories) setViewing(false);
        if (!hasStories || !canGenerate) setMenu(false);
    }, [hasStories, canGenerate]);
    return {
        stories,
        hasStories,
        generating,
        generate,
        viewing,
        closeViewer: () => setViewing(false),
        menu,
        closeMenu: () => setMenu(false),
        pressHandlers: press.handlers,
        onClick: () => {
            if (press.consumed()) return;
            if (hasStories) setViewing(true);
            else if (!generating) void generate();
        },
        onContextMenu: (e: React.MouseEvent) => {
            if (!canGenerate || !hasStories) return;
            e.preventDefault();
            setMenu(true);
        },
    };
}
