import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import StoryButton from "../StoryButton";
import { useArtistStories } from "@/hooks/useArtistStories";

jest.mock("@/hooks/useArtistStories", () => ({ useArtistStories: jest.fn() }));
jest.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: jest.fn() }) }));
jest.mock("../StoryViewer", () => ({ __esModule: true, default: () => <div>viewer</div> }));

const regenerate = jest.fn();
const state = (stories: unknown[] | null, regenerating = false) =>
    (useArtistStories as jest.Mock).mockReturnValue({ stories, regenerating, error: null, regenerate });
const story = { id: "s0", order: 0, kind: "artist", headline: "H", text: "T", source: null, imageUrl: null, cta: null };

describe("StoryButton", () => {
    afterEach(() => { cleanup(); jest.clearAllMocks(); });

    it("shows nothing to a visitor when there are no stories", () => {
        state([]);
        const { container } = render(<StoryButton artistId="a1" artistName="Bio Ritmo" canRegenerate={false} />);
        expect(container).toBeEmptyDOMElement();
    });

    it("lets the claimant make the first set with +", () => {
        state([]);
        render(<StoryButton artistId="a1" artistName="Bio Ritmo" canRegenerate />);
        fireEvent.click(screen.getByRole("button", { name: "Make stories" }));
        expect(regenerate).toHaveBeenCalled();
    });

    it("opens the stories, and spins the arc while a new set is made", () => {
        state([story], true);
        render(<StoryButton artistId="a1" artistName="Bio Ritmo" canRegenerate={false} />);
        expect(screen.getByTestId("story-arc")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Open Bio Ritmo's stories" }));
        expect(screen.getByText("viewer")).toBeInTheDocument();
    });

    it("offers Regenerate on right-click to the claimant only", () => {
        state([story]);
        const { rerender } = render(<StoryButton artistId="a1" artistName="Bio Ritmo" canRegenerate={false} />);
        fireEvent.contextMenu(screen.getByRole("button"));
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
        rerender(<StoryButton artistId="a1" artistName="Bio Ritmo" canRegenerate />);
        fireEvent.contextMenu(screen.getByRole("button"));
        fireEvent.click(screen.getByRole("menuitem", { name: "Regenerate stories" }));
        expect(regenerate).toHaveBeenCalled();
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("opens the menu on a touch hold, and the hold doesn't also open the stories", () => {
        jest.useFakeTimers();
        state([story]);
        render(<StoryButton artistId="a1" artistName="Bio Ritmo" canRegenerate />);
        const button = screen.getByRole("button", { name: "Open Bio Ritmo's stories" });
        fireEvent.pointerDown(button, { pointerType: "touch" });
        act(() => { jest.advanceTimersByTime(600); });
        fireEvent.pointerUp(button);
        fireEvent.click(button);
        expect(screen.getByRole("menu")).toBeInTheDocument();
        expect(screen.queryByText("viewer")).not.toBeInTheDocument();
        jest.useRealTimers();
    });
});
