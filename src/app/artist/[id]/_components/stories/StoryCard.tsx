import Image from "next/image";
import type { Story } from "@/lib/stories/types";

const KICKER: Record<Story["kind"], string> = { artist: "THE STORY", discovery: "PLAY NEXT", support: "SUPPORT" };

/** One story, as the viewer shows it: photo fading into the card, label, headline, text, source, button. */
export default function StoryCard({ story, artistName }: { story: Story; artistName: string }) {
    return <div className="relative flex h-full flex-col justify-end bg-[#fff] text-neutral-950 dark:bg-[#160f15] dark:text-white">
        {story.imageUrl && <div className="relative mb-auto h-[62%] min-h-0">
            <Image src={story.imageUrl} alt="" fill unoptimized sizes="420px" className="object-cover" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#fff] dark:to-[#160f15]" />
        </div>}
        <div className="relative shrink-0 space-y-3 px-6 pb-8">
            <p className="font-mono text-xs tracking-[0.2em] text-[#b02a7c] dark:text-[#ff75d8]">{KICKER[story.kind]}</p>
            <h2 className="text-2xl font-bold leading-tight tracking-tight">{story.headline}</h2>
            <p className="text-[15px] leading-relaxed text-neutral-700 dark:text-white/80">{story.text}</p>
            {story.source && <a href={story.source.url} target="_blank" rel="noopener noreferrer"
                className="relative z-20 block truncate text-xs text-neutral-500 underline underline-offset-2 dark:text-white/50">
                Source: {story.source.title || new URL(story.source.url).hostname}</a>}
            {story.cta && <a href={story.cta.url} target="_blank" rel="noopener noreferrer"
                aria-label={`${story.cta.label}${story.kind === "support" ? "" : ` (from ${artistName}'s story)`}`}
                className="relative z-20 flex min-h-11 items-center justify-center rounded-lg bg-highlightpink font-semibold text-black hover:bg-highlightpink/80">
                {story.cta.label}</a>}
        </div>
    </div>;
}
