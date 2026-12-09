import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useArtistStories } from "@/hooks/useArtistStories";
import { fetchArtistStories } from "@/lib/stories/fetchArtistStories";
import { regenerateArtistStories } from "@/lib/stories/regenerateArtistStories";

jest.mock("@/lib/stories/fetchArtistStories", () => ({ fetchArtistStories: jest.fn() }));
jest.mock("@/lib/stories/regenerateArtistStories", () => ({ regenerateArtistStories: jest.fn() }));
const fetchMock = fetchArtistStories as jest.Mock;
const regenerateMock = regenerateArtistStories as jest.Mock;
const story = { id: "s0", order: 0, kind: "artist", headline: "H", text: "T", source: null, imageUrl: null, cta: null };

const wrapper = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return function Wrapper({ children }: { children: ReactNode }) {
        return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    };
};

describe("useArtistStories", () => {
    beforeEach(() => jest.clearAllMocks());

    it("reads the stories; null until loaded", async () => {
        fetchMock.mockResolvedValue({ stories: [story], regenerating: false });
        const { result } = renderHook(() => useArtistStories("a1"), { wrapper: wrapper() });
        expect(result.current.stories).toBeNull();
        await waitFor(() => expect(result.current.stories).toEqual([story]));
        expect(fetchMock).toHaveBeenCalledWith("a1");
    });

    it("regenerates, then reads again and shows the new set is being made", async () => {
        fetchMock.mockResolvedValueOnce({ stories: [], regenerating: false }).mockResolvedValue({ stories: [], regenerating: true });
        regenerateMock.mockResolvedValue({ success: true, jobId: "j1", alreadyRunning: false });
        const { result } = renderHook(() => useArtistStories("a1"), { wrapper: wrapper() });
        await waitFor(() => expect(result.current.stories).toEqual([]));
        await act(() => result.current.regenerate());
        await waitFor(() => expect(result.current.regenerating).toBe(true));
        expect(regenerateMock).toHaveBeenCalledWith("a1");
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("surfaces a refused regenerate as an error", async () => {
        fetchMock.mockResolvedValue({ stories: [], regenerating: false });
        regenerateMock.mockResolvedValue({ success: false, error: "Not your artist" });
        const { result } = renderHook(() => useArtistStories("a1"), { wrapper: wrapper() });
        await act(() => result.current.regenerate());
        await waitFor(() => expect(result.current.error).toBe("Not your artist"));
        expect(result.current.regenerating).toBe(false);
    });
});
