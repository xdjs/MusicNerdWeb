"use client";

import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Story } from "@/lib/stories/types";
import StoryCard from "./StoryCard";
import StoryProgress from "./StoryProgress";
import { useStoryViewer } from "./useStoryViewer";

/** The stories, full screen on a phone and a phone-shaped card over the blurred page on desktop. */
export default function StoryViewer({ stories, artistName, onClose }: { stories: Story[]; artistName: string; onClose: () => void }) {
    const { story, index, next, previous, onKeyDown } = useStoryViewer(stories, onClose);
    if (!story) return null;
    const arrow = "hidden h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-30 sm:flex";
    return <Dialog.Root open onOpenChange={open => !open && onClose()}>
        <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md" />
            <Dialog.Content aria-describedby={undefined}
                onKeyDown={onKeyDown}
                className="fixed inset-0 z-50 flex items-center justify-center gap-4 outline-none">
                <Dialog.Title className="sr-only">{`${artistName}'s stories, ${index + 1} of ${stories.length}`}</Dialog.Title>
                <button type="button" aria-label="Previous story" disabled={index === 0} onClick={previous} className={arrow}><ChevronLeft /></button>
                <div className="relative h-full w-full overflow-hidden sm:aspect-[9/16] sm:h-[min(90vh,760px)] sm:w-auto sm:rounded-2xl sm:ring-2 sm:ring-[#ff75d8]">
                    <StoryCard key={story.id} story={story} artistName={artistName} />
                    <button type="button" tabIndex={-1} aria-label="Previous story" onClick={previous} className="absolute inset-y-0 left-0 z-10 w-1/3 outline-none" />
                    <button type="button" tabIndex={-1} aria-label="Next story" onClick={next} className="absolute inset-y-0 right-0 z-10 w-2/3 outline-none" />
                    <div className="absolute inset-x-0 top-0 z-20 space-y-3 bg-gradient-to-b from-white/95 via-white/50 to-transparent p-4 dark:from-[#160f15]/95 dark:via-[#160f15]/50">
                        <StoryProgress stories={stories} index={index} />
                        <div className="flex items-center justify-between">
                            <Image src="/musicNerdLogo.png" alt="" width={28} height={28} className="h-7 w-7 rounded-full" />
                            <Dialog.Close aria-label="Close stories" className="rounded-full bg-black/60 p-1.5 text-white"><X size={18} /></Dialog.Close>
                        </div>
                    </div>
                </div>
                <button type="button" aria-label="Next story" onClick={next} className={arrow}><ChevronRight /></button>
            </Dialog.Content>
        </Dialog.Portal>
    </Dialog.Root>;
}
