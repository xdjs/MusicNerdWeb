"use client";

import { useEffect, useRef } from "react";

/**
 * A small menu's behaviour: focus its first item, and close on Escape or a press outside it.
 *
 * @param onClose - Closes the menu.
 * @returns The ref for the menu's element.
 */
export function useDismissableMenu(onClose: () => void) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        ref.current?.querySelector("button")?.focus();
        const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
        const escape = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("pointerdown", outside);
        document.addEventListener("keydown", escape);
        return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
    }, [onClose]);
    return ref;
}
