import { fetchArtistStories } from "@/lib/stories/fetchArtistStories";

const story = (order: number, extra: object = {}) => ({
    id: `s${order}`, order, kind: "artist", headline: "H", text: "T",
    source: { url: "https://a.com", title: "A" }, imageUrl: null, cta: null, ...extra,
});
const respond = (body: unknown, ok = true) => {
    global.fetch = jest.fn().mockResolvedValue({ ok, json: async () => body }) as jest.Mock;
};

describe("fetchArtistStories", () => {
    it("returns the stories in order and drops a malformed one", async () => {
        respond({ status: "ok", regenerating: true, stories: [story(1), { id: "bad" }, story(0)] });
        const result = await fetchArtistStories("a 1");
        expect(result?.regenerating).toBe(true);
        expect(result?.stories.map(s => s.id)).toEqual(["s0", "s1"]);
        expect((global.fetch as jest.Mock).mock.calls[0][0]).toMatch(/\/api\/artist\/a%201\/stories$/);
    });

    it("keeps only the newest 5 stories, since regenerating adds to the list", async () => {
        respond({ status: "ok", regenerating: false, stories: [0, 1, 2, 3, 4, 5, 6].map(o => story(o)) });
        expect((await fetchArtistStories("a1"))?.stories.map(s => s.id)).toEqual(["s0", "s1", "s2", "s3", "s4"]);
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
