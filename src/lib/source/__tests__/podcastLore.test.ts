import { groupPodcastSources } from "../groupPodcastSources";

const apple = "https://podcasts.apple.com/tw/podcast/episode/id1877956390?i=1000780276007&l=en-GB";
const iheart = "https://www.iheart.com/podcast/269-the-hook-323320053/episode/episode-340460192/";

describe("public podcast cards", () => {
    const source = (id: string, artistId: string, url: string, podcastEpisodeKey: string | null, status = "approved") => ({ id, artistId, url, podcastEpisodeKey, status, type: "audio" });

    it("groups only verified siblings for one artist while preserving each URL", () => {
        const key = "buzzsprout:2596593:19605095";
        const cards = groupPodcastSources([
            source("a", "artist-1", apple, key), source("b", "artist-1", iheart, key),
            source("c", "artist-1", apple.replace("6007", "6008"), "buzzsprout:2596593:19605096"),
            source("d", "artist-2", iheart, key), source("e", "artist-1", iheart + "other", null),
        ]);
        expect(cards.map(card => card.kind)).toEqual(["podcast", "source", "source", "source"]);
        expect(cards[0].kind === "podcast" && cards[0].sources.map(item => item.url)).toEqual([apple, iheart]);
    });

    it("excludes pending or rejected rows when caller supplies approved sources", () => {
        const rows = [source("a", "artist-1", apple, "key"), source("b", "artist-1", iheart, "key", "pending")];
        expect(groupPodcastSources(rows.filter(row => row.status === "approved"))).toHaveLength(1);
        expect(groupPodcastSources(rows.filter(row => row.status === "approved"))[0].kind).toBe("source");
    });
});
