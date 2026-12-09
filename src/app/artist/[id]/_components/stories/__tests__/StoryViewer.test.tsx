import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import StoryViewer from "../StoryViewer";
import { STORY_MS } from "../useStoryTimer";

const story = (i: number, extra: object = {}) => ({
    id: `s${i}`, order: i, kind: "artist" as const, headline: `Headline ${i}`, text: "T",
    source: { url: "https://a.com/x", title: "A page" }, imageUrl: null, cta: null, ...extra,
});
const stories = [story(0), story(1, { kind: "support", source: null, cta: { label: "Buy on Bandcamp", url: "https://b.bandcamp.com" } })];

describe("StoryViewer", () => {
    afterEach(() => { cleanup(); jest.useRealTimers(); });

    it("shows the story with its source, and moves next and back", () => {
        render(<StoryViewer stories={stories} artistName="Bio Ritmo" onClose={jest.fn()} />);
        expect(screen.getByText("Headline 0")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Source: A page" })).toHaveAttribute("href", "https://a.com/x");
        fireEvent.click(screen.getAllByRole("button", { name: "Next story" })[0]);
        expect(screen.getByText("Headline 1")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Buy on Bandcamp" })).toHaveAttribute("href", "https://b.bandcamp.com");
        fireEvent.click(screen.getAllByRole("button", { name: "Previous story" })[0]);
        expect(screen.getByText("Headline 0")).toBeInTheDocument();
    });

    it("moves on by itself and closes after the last story", () => {
        jest.useFakeTimers();
        const onClose = jest.fn();
        render(<StoryViewer stories={stories} artistName="Bio Ritmo" onClose={onClose} />);
        act(() => { jest.advanceTimersByTime(STORY_MS + 200); });
        expect(screen.getByText("Headline 1")).toBeInTheDocument();
        act(() => { jest.advanceTimersByTime(STORY_MS + 200); });
        expect(onClose).toHaveBeenCalled();
    });

    it("moves on one story at a time, never skipping one", () => {
        jest.useFakeTimers();
        const three = [...stories, { ...stories[0], id: "s2", order: 2, headline: "Headline 2" }];
        render(<StoryViewer stories={three} artistName="Bio Ritmo" onClose={jest.fn()} />);
        act(() => { jest.advanceTimersByTime(STORY_MS + 200); });
        expect(screen.getByText("Headline 1")).toBeInTheDocument();
        act(() => { jest.advanceTimersByTime(STORY_MS - 400); });
        expect(screen.getByText("Headline 1")).toBeInTheDocument();
        act(() => { jest.advanceTimersByTime(400); });
        expect(screen.getByText("Headline 2")).toBeInTheDocument();
    });

    it("closes with the ✕", () => {
        const onClose = jest.fn();
        render(<StoryViewer stories={stories} artistName="Bio Ritmo" onClose={onClose} />);
        fireEvent.click(screen.getByRole("button", { name: "Close stories" }));
        expect(onClose).toHaveBeenCalled();
    });
});
