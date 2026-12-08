/** The bars along the top: one per story, past ones full, the current one filling. */
export default function StoryProgress({ count, index, progress }: { count: number; index: number; progress: number }) {
    return <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => <span key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-black/15 dark:bg-white/25">
            <span className="block h-full bg-neutral-900 dark:bg-white" style={{ width: `${i < index ? 100 : i === index ? progress * 100 : 0}%` }} />
        </span>)}
    </div>;
}
