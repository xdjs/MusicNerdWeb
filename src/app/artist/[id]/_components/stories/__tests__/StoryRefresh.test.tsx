import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import StoryViewer from "../StoryViewer";
import { STORY_MS } from "../useStoryTimer";

const story = (i: number) => ({
    id: `s${i}`, kind: "artist" as const, headline: `Headline ${i}`, text: "T",
    source: null, imageUrl: null, cta: null,
});

function setup(...ids: number[]) {
    const close = jest.fn();
    const viewer = (list: number[]) => <StoryViewer stories={list.map(story)} artistName="Bio Ritmo" onClose={close} />;
    const { rerender } = render(viewer(ids));
    return { close, refresh: (...list: number[]) => rerender(viewer(list)) };
}

const tick = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });
const key = (key: string) => fireEvent.keyDown(screen.getByRole("dialog"), { key });
const current = (n: number) => expect(screen.getByRole("heading", { name: `Headline ${n}` })).toBeInTheDocument();

describe("Stories during a refresh", () => {
    beforeEach(() => { jest.useFakeTimers(); });
    afterEach(() => { cleanup(); jest.useRealTimers(); });

    it("keeps the current card, progress and deadline when a new story arrives", () => {
        const { refresh } = setup(1, 2, 3);
        key("ArrowRight");
        const fill = screen.getByTestId("story-fill");
        tick(STORY_MS - 100);
        refresh(0, 1, 2, 3);
        current(2);
        expect(screen.getByRole("dialog")).toHaveAccessibleName("Bio Ritmo's stories, 3 of 4");
        expect(screen.getByTestId("story-fill")).toBe(fill);
        tick(101);
        current(3);
        for (const id of [2, 1, 0]) {
            key("ArrowLeft");
            current(id);
        }
    });

    it("gives a replacement at the same position a full turn and follows its ID thereafter", () => {
        const { refresh } = setup(1, 2, 3);
        key("ArrowRight");
        tick(STORY_MS - 10);
        refresh(1, 3, 4);
        current(3);
        refresh(2, 1, 3, 4);
        tick(STORY_MS - 1);
        current(3);
        tick(1);
        current(4);
    });

    it("falls back to the last remaining card when the list shrinks", () => {
        const { refresh, close } = setup(1, 2, 3);
        key("ArrowRight");
        key("ArrowRight");
        refresh(1);
        current(1);
        tick(STORY_MS);
        expect(close).toHaveBeenCalledTimes(1);
    });

    it("keeps long feeds readable and traverses every progress group in both directions", () => {
        const { close } = setup(...Array.from({ length: 121 }, (_, i) => i + 1));
        const bars = () => screen.getByTestId("story-fill").parentElement!.parentElement!.childElementCount;
        expect(bars()).toBe(30);
        tick(STORY_MS);
        current(2);
        for (let i = 2; i < 30; i++) key("ArrowRight");
        current(30);
        tick(STORY_MS);
        current(31);
        expect(screen.getByText("31 / 121")).toBeInTheDocument();
        key("ArrowLeft");
        current(30);
        for (let i = 30; i < 121; i++) key("ArrowRight");
        current(121);
        expect(bars()).toBe(1);
        expect(screen.getByText("121 / 121")).toBeInTheDocument();
        key("ArrowRight");
        expect(close).toHaveBeenCalledTimes(1);
    });
});
