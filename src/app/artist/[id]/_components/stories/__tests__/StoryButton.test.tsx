import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import StoryButton from "../StoryButton";
import { useArtistStories } from "@/hooks/useArtistStories";

jest.mock("@/hooks/useArtistStories", () => ({ useArtistStories: jest.fn() }));
jest.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: jest.fn() }) }));
jest.mock("../StoryViewer", () => ({ __esModule: true, default: () => <div>viewer</div> }));

const generate = jest.fn();
const state = (stories: unknown[] | null, generating = false) =>
    (useArtistStories as jest.Mock).mockReturnValue({ stories, generating, error: null, generate });
const story = { id: "s0", kind: "artist", headline: "H", text: "T", source: null, imageUrl: null, cta: null };

describe("StoryButton", () => {
    afterEach(() => { cleanup(); jest.clearAllMocks(); });

    it("shows nothing to a visitor when there are no stories", () => {
        state([]);
        const { container } = render(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate={false} />);
        expect(container).toBeEmptyDOMElement();
    });

    it("lets the claimant make the first stories with +", () => {
        state([]);
        render(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate />);
        fireEvent.click(screen.getByRole("button", { name: "Make stories" }));
        expect(generate).toHaveBeenCalled();
    });

    it("opens the stories, and spins the arc while more are generated", () => {
        state([story], true);
        render(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate={false} />);
        expect(screen.getByTestId("story-arc")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Open Bio Ritmo's stories" }));
        expect(screen.getByText("viewer")).toBeInTheDocument();
    });

    it("stays closed if the list empties and fills again", () => {
        const button = () => <StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate={false} />;
        state([story]);
        const { rerender } = render(button());
        fireEvent.click(screen.getByRole("button"));
        expect(screen.getByText("viewer")).toBeInTheDocument();
        state([]);
        rerender(button());
        expect(screen.queryByText("viewer")).not.toBeInTheDocument();
        state([story]);
        rerender(button());
        expect(screen.queryByText("viewer")).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button"));
        expect(screen.getByText("viewer")).toBeInTheDocument();
    });

    it("offers Generate on right-click to the claimant only", () => {
        state([story]);
        const { rerender } = render(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate={false} />);
        fireEvent.contextMenu(screen.getByRole("button"));
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
        rerender(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate />);
        fireEvent.contextMenu(screen.getByRole("button"));
        fireEvent.click(screen.getByRole("menuitem", { name: "Generate stories" }));
        expect(generate).toHaveBeenCalled();
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("dismisses a stale Generate menu when the viewer loses edit access", () => {
        state([story]);
        const { rerender } = render(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate />);
        fireEvent.contextMenu(screen.getByRole("button"));
        expect(screen.getByRole("menuitem")).toBeInTheDocument();
        rerender(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate={false} />);
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
        expect(generate).not.toHaveBeenCalled();
    });

    it("opens the menu on a touch hold, and the hold doesn't also open the stories", () => {
        jest.useFakeTimers();
        state([story]);
        render(<StoryButton artistId="a1" artistName="Bio Ritmo" canGenerate />);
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
