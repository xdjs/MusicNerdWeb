"use client";

import { useEffect, useRef } from "react";
import { RefreshCw } from "lucide-react";

/** The story button's menu: one item, Regenerate stories. Closes on Escape or a tap outside. */
export default function StoryRegenerateMenu({ onRegenerate, onClose }: { onRegenerate: () => void; onClose: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        ref.current?.querySelector("button")?.focus();
        const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
        const escape = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("pointerdown", outside);
        document.addEventListener("keydown", escape);
        return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
    }, [onClose]);
    return <div ref={ref} role="menu" aria-label="Stories"
        className="absolute bottom-full right-0 z-30 mb-2 min-w-48 rounded-lg border border-border bg-background p-1 text-foreground shadow-lg">
        <button type="button" role="menuitem" onClick={() => { onClose(); onRegenerate(); }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
            <RefreshCw size={15} aria-hidden="true" />Regenerate stories</button>
    </div>;
}
