import { pickShownStories } from "@/lib/stories/pickShownStories";
import type { Story } from "@/lib/stories/types";

const s = (id: string, kind: Story["kind"] = "artist") =>
    ({ id, kind, headline: "H", text: "T", source: null, imageUrl: null, cta: null }) as Story;
const ids = (stories: Story[]) => pickShownStories(stories).map(x => x.id);

describe("pickShownStories", () => {
    it("ends on the newest support story, and shows only one", () => {
        expect(ids([s("sup-new", "support"), s("a1"), s("d1", "discovery"), s("sup-old", "support"), s("a2")]))
            .toEqual(["a1", "d1", "a2", "sup-new"]);
    });

    it("keeps at most 5: the newest 4 others, then the support story", () => {
        const list = [s("a1"), s("a2"), s("a3"), s("a4"), s("a5"), s("a6"), s("sup", "support")];
        expect(ids(list)).toEqual(["a1", "a2", "a3", "a4", "sup"]);
    });

    it("shows the newest 5 when there is no support story", () => {
        expect(ids(["a1", "a2", "a3", "a4", "a5", "a6"].map(id => s(id)))).toEqual(["a1", "a2", "a3", "a4", "a5"]);
    });

    it("keeps at least one artist and one discovery story when both exist", () => {
        const list = [s("a1"), s("a2"), s("a3"), s("a4"), s("a5"), s("d-old", "discovery"), s("sup", "support")];
        expect(ids(list)).toEqual(["a1", "a2", "a3", "d-old", "sup"]);
        const discoveries = ["d1", "d2", "d3", "d4", "d5"].map(id => s(id, "discovery"));
        expect(ids([...discoveries, s("a-old")])).toEqual(["d1", "d2", "d3", "d4", "a-old"]);
    });

    it("shows a lone support story", () => {
        expect(ids([s("sup", "support")])).toEqual(["sup"]);
    });
});
