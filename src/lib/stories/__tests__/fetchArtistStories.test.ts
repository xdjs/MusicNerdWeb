import { fetchArtistStories } from "@/lib/stories/fetchArtistStories";

const story = (n: number, extra: object = {}) => ({
    id: `s${n}`, kind: "artist", headline: "H", text: "T",
    source: { url: "https://a.com", title: "A" }, imageUrl: null, cta: null, ...extra,
});
const respond = (body: unknown, ok = true) => {
    global.fetch = jest.fn().mockResolvedValue({ ok, json: async () => body }) as jest.Mock;
};

describe("fetchArtistStories", () => {
    it("keeps the API's order (newest first, display order) and drops a malformed one", async () => {
        respond({ status: "ok", generating: true, stories: [story(1), { id: "bad" }, story(0)] });
        const result = await fetchArtistStories("a 1");
        expect(result?.generating).toBe(true);
        expect(result?.stories.map(s => s.id)).toEqual(["s1", "s0"]);
        expect(result?.stories[0]).not.toHaveProperty("order");
        expect((global.fetch as jest.Mock).mock.calls[0][0]).toMatch(/\/api\/artist\/a%201\/stories$/);
    });

    it("shows every story, ending on one support story", async () => {
        const support = story(9, { kind: "support", source: null, cta: { label: "Buy", url: "https://b.com" } });
        respond({ status: "ok", generating: false, stories: [support, ...[0, 1, 2, 3, 4, 5].map(n => story(n))] });
        expect((await fetchArtistStories("a1"))?.stories.map(s => s.id)).toEqual(["s0", "s1", "s2", "s3", "s4", "s5", "s9"]);
    });

    it("reads only artist context and appends the separate support action", async () => {
        const stories = { track: [story(0)], album: [], artist: [story(1), {}, story(2, { kind: "discovery" })] };
        const support = story(9, { kind: "support", source: null, cta: { label: "Shop", url: "https://b.com" } });
        respond({ artistId: "a1", stories, support, generating: true });
        expect((await fetchArtistStories("a1"))?.stories.map(s => s.id)).toEqual(["s1", "s2", "s9"]);
        expect(await fetchArtistStories("a2")).toBeNull();
        respond({ stories, support: story(3) });
        expect((await fetchArtistStories("a1"))?.stories.map(s => s.id)).toEqual(["s1", "s2"]);
    });

    it("is null when the read fails or the body isn't a stories response", async () => {
        respond({}, false);
        expect(await fetchArtistStories("a1")).toBeNull();
        respond({ status: "ok" });
        expect(await fetchArtistStories("a1")).toBeNull();
        global.fetch = jest.fn().mockRejectedValue(new Error("offline")) as jest.Mock;
        expect(await fetchArtistStories("a1")).toBeNull();
    });
});
