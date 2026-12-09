"use client";

import { useRef } from "react";

const HOLD_MS = 500;

/**
 * Press-and-hold for touch, the phone's right-click. Returns pointer handlers, and `consumed()`
 * tells the click that follows a hold not to act as a tap.
 *
 * @param onHold - What a hold does; null to do nothing.
 * @returns Handlers for the button, and `consumed`.
 */
export function useLongPress(onHold: (() => void) | null) {
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const held = useRef(false);
    const cancel = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
    return {
        handlers: {
            onPointerDown: (e: React.PointerEvent) => {
                held.current = false;
                if (!onHold || e.pointerType === "mouse") return;
                timer.current = setTimeout(() => { held.current = true; onHold(); }, HOLD_MS);
            },
            onPointerUp: cancel,
            onPointerLeave: cancel,
            onPointerCancel: cancel,
        },
        consumed: () => { const was = held.current; held.current = false; return was; },
    };
}
